'use strict';

function countryOk(a, b) {
  if (a.scope === 'worldwide') return true;
  if (a.scope === 'bd') return b.country === 'BD';
  if (a.scope === 'specific') return b.country === a.specific;
  return true;
}

const idOf = (e) => e.clientHash || e.clientId;

function compatible(a, b) {
  if (!a || !b || a.id === b.id) return false;
  if (idOf(a) && idOf(a) === idOf(b)) return false;
  if (Array.isArray(a.blocked) && a.blocked.includes(idOf(b))) return false;
  if (Array.isArray(b.blocked) && b.blocked.includes(idOf(a))) return false;
  const now = Date.now();
  if (a.avoid && a.avoid === idOf(b) && (!a.avoidUntil || a.avoidUntil > now)) return false;
  if (b.avoid && b.avoid === idOf(a) && (!b.avoidUntil || b.avoidUntil > now)) return false;
  if (!(a.mode === 'any' || b.mode === 'any' || a.mode === b.mode)) return false;
  if (!(a.want === 'any' || a.want === b.gender)) return false;
  if (!(b.want === 'any' || b.want === a.gender)) return false;
  if (!countryOk(a, b) || !countryOk(b, a)) return false;
  return true;
}

function effectiveMode(a, b) {
  if (a.mode === 'video' || b.mode === 'video') return 'video';
  return 'text';
}

function commonInterests(a, b) {
  const mine = new Set((a.interests || []).map((x) => String(x).toLowerCase()));
  return (b.interests || []).filter((x) => mine.has(String(x).toLowerCase()));
}
function findMatch(queue, entry) {
  let idx = queue.findIndex((other) => compatible(entry, other) && commonInterests(entry, other).length);
  if (idx === -1) idx = queue.findIndex((other) => compatible(entry, other));
  return idx === -1 ? null : queue.splice(idx, 1)[0];
}

module.exports = { compatible, effectiveMode, findMatch, countryOk, commonInterests };
