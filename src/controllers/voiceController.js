import { z } from 'zod';
import { loadConversation } from '../agent/agent.js';
import { cleanGuestKey, pageContextSchema, sanitizeContext } from '../agent/pageContext.js';
import { SYSTEM_INSTRUCTIONS, buildContextMessage } from '../agent/prompts/system.js';
import { VOICE_INSTRUCTIONS } from '../agent/prompts/voice.js';
import { agentTools } from '../agent/tools/definitions.js';
import {
  describeEnd, describeStart, modelPayload, parseArguments, runToolCall,
} from '../agent/toolRunner.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { defaultAddress } from '../services/userService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const CLIENT_SECRETS_URL = 'https://api.openai.com/v1/realtime/client_secrets';
const TOOL_NAMES = new Set(agentTools.map((tool) => tool.name));

// The Realtime API takes the same flat function schema as the Responses API, minus `strict`.
const realtimeTools = agentTools.map(({ strict, ...tool }) => tool);

const sessionSchema = z.object({ pageContext: pageContextSchema.optional() });

const toolSchema = z.object({
  name: z.string().min(1).max(64),
  arguments: z.union([z.string().max(4000), z.record(z.any())]).optional(),
  pageContext: pageContextSchema.optional(),
  userMessage: z.string().max(500).optional(),
  turnStartedAt: z.number().optional(),
});

const turnsSchema = z.object({
  conversationId: z.string().optional().nullable(),
  guestKey: z.string().optional().nullable(),
  durationMs: z.number().optional(),
  turns: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    text: z.string().trim().min(1).max(2000),
  })).min(1).max(4),
});

function voiceConfig() {
  return {
    model: process.env.OPENAI_REALTIME_MODEL || 'gpt-realtime-mini',
    voice: process.env.OPENAI_REALTIME_VOICE || 'marin',
    transcribeModel: process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe',
  };
}

/**
 * Mints a short-lived Realtime client secret. The browser uses it to open a WebRTC call straight
 * to OpenAI for audio. OPENAI_API_KEY never leaves the server, and the session is created with
 * the instructions and tools below, so the browser does not choose them.
 */
export const createVoiceSession = asyncHandler(async (req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    throw new AppError('Voice is not configured yet. Add OPENAI_API_KEY to the server environment.', 503, 'VOICE_UNAVAILABLE');
  }
  const parsed = sessionSchema.safeParse(req.body || {});
  const pageContext = sanitizeContext(parsed.success ? parsed.data.pageContext || {} : {});

  const user = req.user;
  let session = { authenticated: Boolean(user), name: user?.name?.split(' ')[0] || '' };
  if (user) {
    const address = defaultAddress(await User.findById(user._id));
    if (address) session = { ...session, defaultPincode: address.pincode, defaultCity: address.city };
  }

  const { model, voice, transcribeModel } = voiceConfig();
  const body = {
    session: {
      type: 'realtime',
      model,
      instructions: [SYSTEM_INSTRUCTIONS, VOICE_INSTRUCTIONS, buildContextMessage({ pageContext, memory: {}, session })].join('\n\n'),
      output_modalities: ['audio'],
      max_output_tokens: 700,
      tool_choice: 'auto',
      tools: realtimeTools,
      audio: {
        input: {
          transcription: { model: transcribeModel },
          noise_reduction: { type: 'near_field' },
          turn_detection: {
            type: 'server_vad', silence_duration_ms: 650, create_response: true, interrupt_response: true,
          },
        },
        output: { voice },
      },
    },
  };

  let response;
  try {
    response = await fetch(CLIENT_SECRETS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    logger.error('voice.session.network', { message: error.message });
    throw new AppError('Voice could not start. Check your connection and try again.', 502, 'VOICE_UNAVAILABLE');
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    logger.error('voice.session.rejected', { status: response.status, detail: detail.slice(0, 300), model, voice });
    throw new AppError('Voice is unavailable right now. Please use text chat.', 502, 'VOICE_UNAVAILABLE');
  }
  const data = await response.json();
  logger.info('voice.session.created', { userId: user ? String(user._id) : null, model, voice });
  return res.json({
    clientSecret: data.value,
    expiresAt: data.expires_at,
    model,
    serverTime: Date.now(),
  });
});

/**
 * Runs one tool call the voice model asked for. Identity comes from the JWT, never from the model,
 * and the same confirmation gate as text chat applies: placing or cancelling an order needs a
 * pending prepare step created before the shopper's current spoken turn, plus a spoken yes.
 */
export const runVoiceTool = asyncHandler(async (req, res) => {
  const parsed = toolSchema.safeParse(req.body || {});
  if (!parsed.success || !TOOL_NAMES.has(parsed.data.name)) {
    throw new AppError('That action is not available.', 400, 'UNKNOWN_TOOL');
  }
  const { name, arguments: rawArguments, userMessage } = parsed.data;
  const now = Date.now();
  // The browser reports when the current spoken turn started. Clamp it so a stale or forged
  // timestamp cannot reach back past a pending confirmation.
  const requested = Number.isFinite(parsed.data.turnStartedAt) ? parsed.data.turnStartedAt : now;
  const turnStartedAt = new Date(Math.min(now, Math.max(now - 5 * 60 * 1000, requested)));

  const ctx = {
    user: req.user ? { id: String(req.user._id), name: req.user.name } : null,
    pageContext: sanitizeContext(parsed.data.pageContext || {}),
    userMessage: userMessage || '',
    turnStartedAt,
    memoryUpdates: {},
  };

  const { args, error } = parseArguments(rawArguments);
  const start = describeStart(name, args);
  const outcome = await runToolCall(name, args, ctx, error);
  const end = describeEnd(name, outcome);
  return res.json({
    output: modelPayload(outcome),
    ui: [].concat(outcome.ui || []).filter(Boolean),
    step: { ...start, ...end },
  });
});

/** Saves finished spoken turns as chat messages so the conversation carries over to text. */
export const saveVoiceTurns = asyncHandler(async (req, res) => {
  const parsed = turnsSchema.safeParse(req.body || {});
  if (!parsed.success) throw new AppError('Nothing to save.', 400, 'INVALID_INPUT');
  const { turns, conversationId, durationMs } = parsed.data;
  const conversation = await loadConversation({
    user: req.user,
    conversationId: conversationId || null,
    guestKey: cleanGuestKey(parsed.data.guestKey),
  });
  const base = Date.now();
  await Message.insertMany(turns.map((turn, index) => ({
    conversation: conversation._id,
    user: req.user?._id || null,
    role: turn.role,
    content: turn.text,
    blocks: [{ type: 'text', text: turn.text }],
    durationMs: turn.role === 'assistant' ? durationMs || null : null,
    createdAt: new Date(base + index),
  })));
  if (!conversation.title || conversation.title === 'Shopping chat') {
    const first = turns.find((turn) => turn.role === 'user');
    if (first) {
      conversation.title = first.text.slice(0, 80);
      await conversation.save();
    }
  }
  return res.json({ ok: true, conversationId: String(conversation._id) });
});
