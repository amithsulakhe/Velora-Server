const SENSITIVE = /password|authorization|api[-_]?key|secret|token|jwt|cvv|card|pan|connectionstring|mongodb_uri/i;

function sanitize(fields) {
  const safe = {};
  for (const [key, value] of Object.entries(fields || {})) {
    if (SENSITIVE.test(key)) continue;
    if (typeof value === 'string' && value.length > 500) {
      safe[key] = `${value.slice(0, 500)}…`;
      continue;
    }
    safe[key] = value;
  }
  return safe;
}

function write(level, event, fields) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...sanitize(fields),
  });
  if (level === 'error') console.error(line);
  else console.log(line);
}

export const logger = {
  info(event, fields) { write('info', event, fields); },
  warn(event, fields) { write('warn', event, fields); },
  error(event, fields) { write('error', event, fields); },
};
