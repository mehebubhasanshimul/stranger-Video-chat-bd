'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { findMatch, effectiveMode, commonInterests } = require('./lib/matcher');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render proxy: real client IP in X-Forwarded-For
const server = http.createServer(app);

// CORS: only our own site (and localhost for dev). Any other website
// embedding/connecting to this chat server is rejected.
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://stranger-video-chat-bd.onrender.com')
    .split(',').map((s) => s.trim()).filter(Boolean)
);
function originOk(origin) {
  if (!origin) return true; // same-origin / non-browser clients send no Origin
  if (ALLOWED_ORIGINS.has(origin)) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
const io = new Server(server, {
  cors: { origin: (origin, cb) => cb(originOk(origin) ? null : new Error('origin not allowed'), originOk(origin)) },
  maxHttpBufferSize: 1e5
});

// Security headers
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data:; media-src 'self' blob:; connect-src 'self' ws: wss:; " +
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { dotfiles: 'deny', index: 'index.html' }));
setInterval(() => { for (let i = queue.length - 1; i >= 0; i--) if (!io.sockets.sockets.get(queue[i].id)) queue.splice(i, 1); }, 30000).unref();
app.get('/health', (req, res) => res.json({ ok: true, online: io.engine.clientsCount }));

const queue = [];               // waiting entries (memory only, nothing stored)
const partners = new Map();     // socketId -> socketId
const entries = new Map();      // socketId -> entry
const reports = new Map();      // clientHash -> { reporters:Set, until } (memory only)
const ipConns = new Map();      // ip -> concurrent socket count

const GENDERS = ['male', 'female', 'other'];
const WANTS = ['male', 'female', 'any'];
const MODES = ['text', 'video', 'any'];
const SCOPES = ['bd', 'worldwide', 'specific'];
const HASH_RE = /^[a-f0-9]{32}$/;

// Partner never sees the raw clientId (it would let them track/replay it);
// only a one-way hash is shared, and block lists store that hash.
function clientHash(rawClientId, socketId) {
  const id = typeof rawClientId === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(rawClientId)
    ? rawClientId : socketId;
  return crypto.createHash('sha256').update('svcb:' + id).digest('hex').slice(0, 32);
}
function cleanName(v) {
  const s = (typeof v === 'string' ? v : '').replace(/[<>"'`\u0000-\u001f\u007f]/g, '').trim().slice(0, 24);
  return s || 'Stranger';
}
function cleanCode(v) {
  const s = (typeof v === 'string' ? v : '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  return s.length === 2 ? s : 'BD';
}
function cleanBlocked(v) {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x) => typeof x === 'string' && HASH_RE.test(x)))].slice(0, 200);
}
function cleanInterests(v) {
  if (!Array.isArray(v)) return [];
  return v.filter((x) => typeof x === 'string')
    .map((x) => x.replace(/[<>"'`\u0000-\u001f\u007f]/g, '').trim().slice(0, 24))
    .filter(Boolean).slice(0, 8);
}

// WebRTC signaling: rebuild a clean object, drop anything unexpected/oversized.
function cleanSignal(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.type === 'ready' || data.type === 'novideo') return { type: data.type };
  if (data.type === 'offer' || data.type === 'answer') {
    const sdp = data.sdp;
    if (!sdp || typeof sdp !== 'object' || sdp.type !== data.type ||
        typeof sdp.sdp !== 'string' || sdp.sdp.length > 30000) return null;
    return { type: data.type, sdp: { type: sdp.type, sdp: sdp.sdp } };
  }
  if (data.type === 'ice') {
    const c = data.candidate;
    if (!c || typeof c !== 'object' || typeof c.candidate !== 'string' || c.candidate.length > 1000) return null;
    return { type: 'ice', candidate: {
      candidate: c.candidate,
      sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid.slice(0, 32) : null,
      sdpMLineIndex: Number.isInteger(c.sdpMLineIndex) ? c.sdpMLineIndex : null,
      usernameFragment: typeof c.usernameFragment === 'string' ? c.usernameFragment.slice(0, 64) : null
    } };
  }
  return null;
}

function broadcastOnline() { io.emit('online', io.engine.clientsCount); }

function removeFromQueue(socketId) {
  const i = queue.findIndex((e) => e.id === socketId);
  if (i !== -1) queue.splice(i, 1);
}

function endPair(socket, reason, avoidMs) {
  const partnerId = partners.get(socket.id);
  if (partnerId && avoidMs) {
    const a = entries.get(socket.id), b = entries.get(partnerId);
    if (a && b) {
      a.avoid = b.clientHash; a.avoidUntil = Date.now() + avoidMs;
      b.avoid = a.clientHash; b.avoidUntil = Date.now() + avoidMs;
    }
  }
  if (partnerId) {
    partners.delete(socket.id);
    partners.delete(partnerId);
    io.to(partnerId).emit('partnerLeft', { reason: reason || 'left' });
  }
  removeFromQueue(socket.id);
}

function tryMatch(socket, entry) {
  removeFromQueue(socket.id);
  let other = findMatch(queue, entry);
  while (other && !io.sockets.sockets.get(other.id)) other = findMatch(queue, entry);
  if (!other) { queue.push(entry); socket.emit('waiting'); return; }
  const otherSocket = io.sockets.sockets.get(other.id);
  entry.avoid = null; other.avoid = null;
  partners.set(socket.id, other.id);
  partners.set(other.id, socket.id);
  const mode = effectiveMode(entry, other);
  socket.emit('matched', {
    partnerName: other.name, partnerGender: other.gender, partnerCountry: other.country,
    partnerClientId: other.clientHash, mode, initiator: true, commonInterests: commonInterests(entry, other)
  });
  otherSocket.emit('matched', {
    partnerName: entry.name, partnerGender: entry.gender, partnerCountry: entry.country,
    partnerClientId: entry.clientHash, mode, initiator: false, commonInterests: commonInterests(entry, other)
  });
}

// Per-socket sliding-window rate limiter
function makeLimiter() {
  const hits = new Map();
  return (key, max, windowMs) => {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) { hits.set(key, arr); return false; }
    arr.push(now); hits.set(key, arr); return true;
  };
}

io.on('connection', (socket) => {
  // Concurrent-connection cap per IP (generous: BD mobile networks share IPs)
  const ip = String(socket.handshake.headers['x-forwarded-for'] || socket.handshake.address || '')
    .split(',')[0].trim();
  const conns = (ipConns.get(ip) || 0) + 1;
  if (conns > 50) { socket.disconnect(true); return; }
  ipConns.set(ip, conns);

  broadcastOnline();
  const allow = makeLimiter();

  socket.on('join', (raw) => {
    if (!allow('join', 15, 60000)) { socket.emit('rateLimited'); return; }
    const d = raw && typeof raw === 'object' ? raw : {};
    if (d.adult !== true) { socket.emit('joinError', 'adult'); return; }
    const hash = clientHash(d.clientId, socket.id);
    const rep = reports.get(hash);
    if (rep && rep.bannedUntil && rep.bannedUntil > Date.now()) { socket.emit('joinError', 'reported'); return; }
    endPair(socket, 'left');
    const entry = {
      id: socket.id,
      clientHash: hash,
      name: cleanName(d.name),
      gender: GENDERS.includes(d.gender) ? d.gender : 'other',
      want: WANTS.includes(d.want) ? d.want : 'any',
      country: cleanCode(d.country),
      scope: SCOPES.includes(d.scope) ? d.scope : 'worldwide',
      specific: cleanCode(d.specific),
      mode: MODES.includes(d.mode) ? d.mode : 'text',
      blocked: cleanBlocked(d.blocked),
      interests: cleanInterests(d.interests),
      avoid: null, avoidUntil: 0
    };
    entries.set(socket.id, entry);
    tryMatch(socket, entry);
  });

  socket.on('message', (raw) => {
    const partnerId = partners.get(socket.id); // server-side pairing only: no spoofing a target
    if (!partnerId) return;
    if (!raw || typeof raw.text !== 'string') return;
    const text = raw.text.replace(/\u0000/g, '').slice(0, 1000).trim();
    if (!text) return;
    if (!allow('message', 25, 10000)) { socket.emit('rateLimited'); return; }
    const now = Date.now();
    io.to(partnerId).emit('message', { text, at: now });
    socket.emit('delivered', { at: now });
  });

  socket.on('typing', (on) => {
    if (!allow('typing', 40, 10000)) return;
    const partnerId = partners.get(socket.id);
    if (partnerId) io.to(partnerId).emit('typing', on === true);
  });

  // WebRTC signaling relay (offer / answer / ice / ready) — paired sockets only
  socket.on('signal', (data) => {
    const partnerId = partners.get(socket.id);
    if (!partnerId) return;
    if (!allow('signal', 120, 60000)) return;
    const clean = cleanSignal(data);
    if (clean) io.to(partnerId).emit('signal', clean);
  });

  socket.on('next', () => {
    if (!allow('next', 30, 60000)) { socket.emit('rateLimited'); return; }
    const entry = entries.get(socket.id);
    if (!entry) return;
    endPair(socket, 'next', 30000);
    tryMatch(socket, entry);
  });

  socket.on('end', () => { endPair(socket, 'ended'); });

  socket.on('report', () => {
    if (!allow('report', 10, 3600000)) return;
    const partnerId = partners.get(socket.id);
    const partnerEntry = partnerId ? entries.get(partnerId) : null;
    const my = entries.get(socket.id);
    if (!partnerEntry || !my) return; // can only report an actual current partner
    my.avoid = partnerEntry.clientHash; my.avoidUntil = Date.now() + 3600000;
    // Count distinct reporters; 5+ within an hour = 1h join ban (memory only)
    let rep = reports.get(partnerEntry.clientHash);
    if (!rep || rep.until < Date.now()) { rep = { reporters: new Set(), until: Date.now() + 3600000, bannedUntil: 0 }; }
    rep.reporters.add(my.clientHash);
    if (rep.reporters.size >= 5) rep.bannedUntil = Date.now() + 3600000;
    if (reports.size > 5000) reports.clear(); // memory bound
    reports.set(partnerEntry.clientHash, rep);
    endPair(socket, 'reported', 3600000);
    socket.emit('reported');
  });

  socket.on('block', () => {
    if (!allow('block', 30, 3600000)) return;
    const partnerEntry = entries.get(partners.get(socket.id));
    const my = entries.get(socket.id);
    if (!my || !partnerEntry) return;
    my.avoid = partnerEntry.clientHash; my.avoidUntil = Date.now() + 86400000;
    if (!my.blocked.includes(partnerEntry.clientHash)) my.blocked.push(partnerEntry.clientHash);
    endPair(socket, 'blocked', 86400000); socket.emit('blockedDone');
  });

  socket.on('disconnect', () => {
    endPair(socket, 'left');
    entries.delete(socket.id);
    const left = (ipConns.get(ip) || 1) - 1;
    if (left <= 0) ipConns.delete(ip); else ipConns.set(ip, left);
    broadcastOnline();
  });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  server.listen(PORT, () => console.log('Stranger Video Chat BD running on port ' + PORT));
}
module.exports = { app, server, io, cleanSignal, clientHash };
