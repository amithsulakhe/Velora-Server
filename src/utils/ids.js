export function isObjectId(value) {
  if (value && value._bsontype === 'ObjectId') return true;
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

export function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
