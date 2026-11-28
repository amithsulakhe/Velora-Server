import OpenAI from 'openai';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { isObjectId } from '../utils/ids.js';
import { logger } from '../utils/logger.js';
import { defaultAddress } from '../services/userService.js';
import { SYSTEM_INSTRUCTIONS, buildContextMessage } from './prompts/system.js';
import { agentTools } from './tools/definitions.js';
import {
  describeEnd, describeStart, modelPayload, parseArguments, runToolCall,
} from './toolRunner.js';

const MAX_ITERATIONS = 8;

export function createOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw new AppError(
      'The shopping assistant is not configured yet. Add OPENAI_API_KEY to the server environment.',
      503,
      'ASSISTANT_UNAVAILABLE',
    );
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function appendOutput(input, response) {
  for (const item of response.output || []) {
    if (item.type === 'function_call') {
      input.push({
        type: 'function_call',
        call_id: item.call_id,
        name: item.name,
        arguments: item.arguments || '{}',
      });
    } else if (item.type === 'message' && item.content) {
      input.push({
        type: 'message',
        role: 'assistant',
        content: item.content,
      });
    }
  }
}

async function createModelResponse(openai, body, onDelta, stream) {
  if (!stream) {
    const created = await openai.responses.create(body);
    if (created?.output_text) onDelta?.(created.output_text);
    return created;
  }
  const created = await openai.responses.create({ ...body, stream: true });
  if (!created || typeof created[Symbol.asyncIterator] !== 'function') {
    return created;
  }
  let completed = null;
  const output = [];
  let outputText = '';
  for await (const event of created) {
    if (event.type === 'response.output_text.delta') {
      const delta = event.delta || '';
      outputText += delta;
      onDelta?.(delta);
    } else if (event.type === 'response.output_item.done' && event.item) {
      output.push(event.item);
    } else if (event.type === 'response.completed' && event.response) {
      completed = event.response;
    } else if (event.type === 'response.failed') {
      throw new AppError(event.response?.error?.message || 'The assistant could not complete that.', 502, 'MODEL_ERROR');
    }
  }
  if (completed) {
    if (!outputText && completed.output_text) onDelta?.(completed.output_text);
    return completed;
  }
  if (output.length || outputText) return { output, output_text: outputText };
  throw new AppError('The assistant response ended unexpectedly.', 502, 'MODEL_ERROR');
}

export async function loadConversation({ user, conversationId, guestKey }) {
  if (conversationId && isObjectId(conversationId)) {
    const existing = await Conversation.findById(conversationId);
    const owns = existing && (
      (user && existing.user && String(existing.user) === String(user._id))
      || (!user && !existing.user && guestKey && existing.guestKey === guestKey)
    );
    if (owns) return existing;
  }
  if (user) {
    const latest = await Conversation.findOne({ user: user._id }).sort({ updatedAt: -1 });
    if (latest) return latest;
    return Conversation.create({ user: user._id, title: 'Shopping chat' });
  }
  if (guestKey) {
    const latest = await Conversation.findOne({ guestKey, user: null }).sort({ updatedAt: -1 });
    if (latest) return latest;
    return Conversation.create({ guestKey, title: 'Shopping chat' });
  }
  return Conversation.create({ title: 'Shopping chat' });
}

function textFrom(blocks) {
  return blocks.filter((block) => block.type === 'text').map((block) => block.text).join('\n').trim();
}

function pushText(blocks, delta) {
  const last = blocks[blocks.length - 1];
  if (!last || last.type !== 'text') blocks.push({ type: 'text', text: delta });
  else last.text += delta;
}

function uiBlocks(ui) {
  const list = Array.isArray(ui) ? ui : [ui];
  return list.filter(Boolean).map((event) => {
    if (event.type === 'product_results') return { type: 'products', products: event.products || [] };
    if (event.type === 'orders') return { type: 'orders', orders: event.orders || [] };
    if (event.type === 'order') return { type: 'order', order: event.order };
    if (event.type === 'confirmation') return { type: 'confirmation', ...event };
    return null;
  }).filter(Boolean);
}

export async function runAgent({
  user,
  message,
  pageContext,
  conversationId,
  guestKey,
  onEvent,
  openai,
  stream = true,
  shouldStop = () => false,
  turnStartedAt = new Date(),
}) {
  const started = Date.now();
  const emit = (event) => onEvent?.(event);
  const conversation = await loadConversation({ user, conversationId, guestKey });
  emit({ type: 'conversation', conversationId: String(conversation._id) });

  const history = await Message.find({ conversation: conversation._id }).sort({ createdAt: -1 }).limit(12);
  history.reverse();

  let session = { authenticated: Boolean(user), name: user?.name?.split(' ')[0] || '' };
  if (user) {
    const full = await User.findById(user._id);
    const address = defaultAddress(full);
    if (address) {
      session = { ...session, defaultPincode: address.pincode, defaultCity: address.city };
    }
  }

  const input = [
    {
      role: 'system',
      content: buildContextMessage({
        pageContext,
        memory: conversation.workingMemory || {},
        session,
      }),
    },
    ...history
      .filter((item) => item.content)
      .map((item) => ({ role: item.role, content: item.content.slice(0, 1500) })),
    { role: 'user', content: message },
  ];

  await Message.create({
    conversation: conversation._id,
    user: user?._id || null,
    role: 'user',
    content: message,
    blocks: [{ type: 'text', text: message }],
  });

  const client = openai || createOpenAI();
  const blocks = [];
  const toolCalls = [];
  const toolResults = [];

  /*
    Step timeline shown in the "Thinking" panel. Every step is an `activity` block with a
    stable id. The same object is persisted with the message and streamed to the browser on
    each change (start, then end), so the client can upsert by id.
  */
  const stepStarts = new Map();
  const beginStep = ({ id, kind, label, detail = null }) => {
    stepStarts.set(id, Date.now());
    const step = {
      type: 'activity', id, kind, state: 'running', label, detail, outcome: null, note: null, ms: null,
    };
    blocks.push(step);
    emit({ ...step });
    return id;
  };
  const endStep = (id, { state = 'done', outcome, note } = {}) => {
    const step = blocks.find((block) => block.type === 'activity' && block.id === id);
    if (!step || step.state !== 'running') return;
    step.state = state;
    step.ms = Date.now() - (stepStarts.get(id) ?? Date.now());
    if (outcome !== undefined) step.outcome = outcome;
    if (note !== undefined) step.note = note;
    emit({ ...step });
  };
  const closeOpenSteps = (state, outcome) => {
    for (const block of blocks) {
      if (block.type === 'activity' && block.state === 'running') endStep(block.id, { state, outcome });
    }
  };

  const ctx = {
    user: user ? { id: String(user._id), name: user.name } : null,
    pageContext,
    userMessage: message,
    turnStartedAt,
    memoryUpdates: {},
  };

  logger.info('agent.request', {
    userId: user ? String(user._id) : null,
    conversationId: String(conversation._id),
    pageType: pageContext?.pageType || 'unknown',
    messageLength: message.length,
  });

  let iterations = 0;
  for (; iterations < MAX_ITERATIONS; iterations += 1) {
    if (shouldStop()) break;
    const body = {
      model: process.env.OPENAI_MODEL || 'gpt-5.4-mini',
      instructions: SYSTEM_INSTRUCTIONS,
      tools: agentTools,
      input,
    };
    if (process.env.OPENAI_REASONING_EFFORT) {
      body.reasoning = { effort: process.env.OPENAI_REASONING_EFFORT };
    }
    const modelStep = beginStep({
      id: `model-${iterations}`,
      kind: 'model',
      label: iterations === 0 ? 'Understanding your request' : 'Reviewing what I found',
    });
    let writeStep = null;
    let response;
    try {
      response = await createModelResponse(client, body, (delta) => {
        if (!delta) return;
        if (!writeStep) {
          endStep(modelStep);
          writeStep = beginStep({ id: `write-${iterations}`, kind: 'model', label: 'Writing the answer' });
        }
        pushText(blocks, delta);
        emit({ type: 'delta', text: delta });
      }, stream);
    } catch (error) {
      closeOpenSteps('error', 'The assistant could not finish this step');
      throw error;
    }
    endStep(modelStep);
    if (writeStep) endStep(writeStep);
    appendOutput(input, response);
    const calls = (response.output || []).filter((item) => item.type === 'function_call');
    if (!calls.length) break;

    logger.info('agent.tools.selected', {
      conversationId: String(conversation._id),
      iteration: iterations + 1,
      tools: calls.map((call) => call.name),
    });

    for (const call of calls) {
      if (shouldStop()) break;
      const { args, error: parseError } = parseArguments(call.arguments);
      beginStep({ id: call.call_id, kind: 'tool', ...describeStart(call.name, args) });
      const toolStarted = Date.now();
      const outcome = await runToolCall(call.name, args, ctx, parseError);
      endStep(call.call_id, describeEnd(call.name, outcome));

      for (const event of [].concat(outcome.ui || [])) {
        if (!event) continue;
        emit({ type: 'ui', event });
        blocks.push(...uiBlocks(event));
      }

      const output = modelPayload(outcome);
      input.push({ type: 'function_call_output', call_id: call.call_id, output });
      toolCalls.push({
        name: call.name, callId: call.call_id, ok: Boolean(outcome.ok), ms: Date.now() - toolStarted,
      });
      toolResults.push({
        name: call.name,
        callId: call.call_id,
        ok: Boolean(outcome.ok),
        result: outcome.ok ? { ok: true, result: outcome.result } : { ok: false, error: outcome.error },
      });
    }
  }

  closeOpenSteps('error', 'Stopped');

  let content = textFrom(blocks);
  if (!content) {
    if (shouldStop()) content = 'Stopped before I could finish.';
    else if (iterations >= MAX_ITERATIONS) content = 'I could not finish that request. Please try again with a bit more detail.';
    else content = 'I could not complete that. Please try again.';
    pushText(blocks, content);
    emit({ type: 'delta', text: content });
  }

  const memory = conversation.workingMemory || {};
  conversation.workingMemory = {
    lastResults: ctx.memoryUpdates.lastResults || memory.lastResults || [],
    lastFocusedProductId: ctx.memoryUpdates.lastFocusedProductId ?? memory.lastFocusedProductId ?? null,
    lastFocusedName: ctx.memoryUpdates.lastFocusedName ?? memory.lastFocusedName ?? null,
  };
  conversation.markModified('workingMemory');
  if (!conversation.title || conversation.title === 'Shopping chat') {
    conversation.title = message.slice(0, 80);
  }
  await conversation.save();

  const saved = await Message.create({
    conversation: conversation._id,
    user: user?._id || null,
    role: 'assistant',
    content,
    blocks,
    toolCalls,
    toolResults,
    durationMs: Date.now() - started,
  });

  logger.info('agent.response', {
    conversationId: String(conversation._id),
    iterations,
    tools: toolCalls.length,
    ms: Date.now() - started,
  });

  emit({
    type: 'done',
    messageId: String(saved._id),
    conversationId: String(conversation._id),
    ms: saved.durationMs,
  });
  return {
    conversationId: String(conversation._id),
    messageId: String(saved._id),
    text: content,
    blocks,
    toolCalls,
  };
}

export async function getConversation({ user, conversationId, guestKey }) {
  if (conversationId && isObjectId(conversationId)) {
    const existing = await Conversation.findById(conversationId);
    const owns = existing && (
      (user && String(existing.user) === String(user._id))
      || (!user && !existing.user && guestKey && existing.guestKey === guestKey)
    );
    if (!owns) return null;
    const messages = await Message.find({ conversation: existing._id }).sort({ createdAt: 1 }).limit(80).lean();
    return { conversationId: String(existing._id), messages: messages.map(publicMessage) };
  }
  const query = user ? { user: user._id } : (guestKey ? { guestKey, user: null } : null);
  if (!query) return { conversationId: null, messages: [] };
  const existing = await Conversation.findOne(query).sort({ updatedAt: -1 });
  if (!existing) return { conversationId: null, messages: [] };
  const messages = await Message.find({ conversation: existing._id }).sort({ createdAt: 1 }).limit(80).lean();
  return { conversationId: String(existing._id), messages: messages.map(publicMessage) };
}

function publicMessage(message) {
  return {
    id: String(message._id),
    role: message.role,
    content: message.content,
    blocks: message.blocks || [],
    durationMs: message.durationMs || null,
    createdAt: message.createdAt,
  };
}
