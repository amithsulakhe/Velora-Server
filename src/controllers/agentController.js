import { z } from 'zod';
import { getConversation, runAgent } from '../agent/agent.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { cleanGuestKey, pageContextSchema, sanitizeContext } from '../agent/pageContext.js';

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().optional().nullable(),
  guestKey: z.string().trim().min(8).max(80).optional().nullable(),
  pageContext: pageContextSchema.optional(),
});

const HEARTBEAT_MS = 15000;

function parseChat(body) {
  const parsed = chatSchema.safeParse(body || {});
  if (!parsed.success) {
    throw new AppError('Write a message before asking the assistant.', 400, 'INVALID_INPUT');
  }
  return {
    message: parsed.data.message,
    conversationId: parsed.data.conversationId || null,
    guestKey: cleanGuestKey(parsed.data.guestKey),
    pageContext: sanitizeContext(parsed.data.pageContext || {}),
  };
}

export const streamChat = asyncHandler(async (req, res) => {
  const input = parseChat(req.body);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  let closed = false;
  res.on('close', () => { if (!res.writableEnded) closed = true; });
  const send = (event) => {
    if (!closed && !res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };
  // Comment lines keep proxies and load balancers from closing a quiet connection.
  const heartbeat = setInterval(() => {
    if (!closed && !res.writableEnded) res.write(': ping\n\n');
  }, HEARTBEAT_MS);
  try {
    await runAgent({
      user: req.user,
      ...input,
      onEvent: send,
      shouldStop: () => closed,
      turnStartedAt: new Date(),
    });
  } catch (error) {
    const message = error instanceof AppError
      ? error.message
      : 'The assistant could not answer just now. Please try again.';
    send({ type: 'error', message });
  } finally {
    clearInterval(heartbeat);
    if (!res.writableEnded) res.end();
  }
});

export const chat = asyncHandler(async (req, res) => {
  const input = parseChat(req.body);
  const events = [];
  const result = await runAgent({
    user: req.user,
    ...input,
    stream: false,
    onEvent: (event) => events.push(event),
    turnStartedAt: new Date(),
  });
  res.json({ ...result, events });
});

export const currentConversation = asyncHandler(async (req, res) => {
  const guestKey = typeof req.query.guestKey === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(req.query.guestKey)
    ? req.query.guestKey
    : null;
  const conversationId = typeof req.query.conversationId === 'string' ? req.query.conversationId : null;
  const data = await getConversation({
    user: req.user,
    guestKey,
    conversationId,
  });
  res.json(data || { conversationId: null, messages: [] });
});
