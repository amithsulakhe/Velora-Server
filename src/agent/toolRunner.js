import { AppError } from '../utils/errors.js';
import { TOOL_ACTIVITY, TOOL_DETAIL, TOOL_OUTCOME_DETAIL } from './tools/definitions.js';
import { executeTool } from './tools/handlers.js';

/*
  Shared by the text agent (SSE) and the voice agent (Realtime tool endpoint), so both run
  every tool through the same timeout, error shaping, and user-facing step descriptions.
*/

export const TOOL_TIMEOUT_MS = 12000;
const MODEL_OUTPUT_LIMIT = 14000;

export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new AppError('That step took too long. Please try again.', 504, 'TOOL_TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function safely(fn, ...args) {
  try {
    return fn ? fn(...args) ?? null : null;
  } catch {
    return null;
  }
}

/** Model tool arguments arrive as a JSON string (text agent) or an object (already parsed). */
export function parseArguments(raw) {
  if (raw && typeof raw === 'object') return { args: raw, error: null };
  try {
    return { args: raw ? JSON.parse(raw) : {}, error: null };
  } catch (error) {
    return { args: {}, error };
  }
}

/** What the shopper sees while a tool runs. Safe by construction: no tool names, ids, or reasoning. */
export function describeStart(name, args) {
  const activity = TOOL_ACTIVITY[name] || ['Working...', () => 'Done'];
  return {
    label: activity[0].replace(/\.{3}$/, ''),
    detail: safely(TOOL_DETAIL[name], args),
  };
}

export function describeEnd(name, outcome) {
  const activity = TOOL_ACTIVITY[name] || ['Working...', () => 'Done'];
  if (!outcome.ok) return { state: 'error', outcome: outcome.error.message };
  return {
    state: 'done',
    outcome: safely(activity[1], outcome.result) || 'Done',
    note: safely(TOOL_OUTCOME_DETAIL[name], outcome.result),
  };
}

/** Runs one tool with the shared timeout. Always resolves to { ok, result | error, ui }. */
export async function runToolCall(name, args, ctx, parseError = null) {
  try {
    if (parseError) throw parseError;
    return await withTimeout(executeTool(name, args, ctx), TOOL_TIMEOUT_MS);
  } catch (error) {
    return {
      ok: false,
      error: {
        code: error.code || 'TOOL_FAILED',
        message: error instanceof AppError ? error.message : 'That step could not be completed.',
      },
    };
  }
}

/** The JSON string handed back to the model. */
export function modelPayload(outcome) {
  const payload = outcome.ok ? { ok: true, result: outcome.result } : { ok: false, error: outcome.error };
  return JSON.stringify(payload).slice(0, MODEL_OUTPUT_LIMIT);
}
