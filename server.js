'use strict';
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { findMatch, effectiveMode, commonInterests } = require('./lib/matcher');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 1e5 });

app.use((req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); next(); });
app.use(express.static(path.join(__dirname, 'public')));
setInterval(() => { for (let i = queue.length - 1; i >= 0; i--) if (!io.sockets.sockets.get(queue[i].id)) queue.splice(i, 1); }, 30000).unref();
app.get('/health', (req, res) => res.json({ ok: true, online: io.engine.clientsCount, waiting: queue.length }));

const queue = [];               // waiting entries (memory only, nothing stored)
const partners = new Map();     // socketId -> socketId
const entries = new Map();      // socketId -> entry
const reportCount = new Map();  // clientId -> count (memory only)

const GENDERS = ['male', 'female', 'other'];
const WANTS = ['male', 'female', 'any'];
const MODES = ['text', 'video', 'any'];
const SCOPES = ['bd', 'worldwide', 'specific'];

function cleanName(v) {
  const s = String(v || '').replace(/[<>"'`]/g, '').trim().slice(0, 24);
  return s || 'Stranger';
}
function cleanCode(v) {
  const s = String(v || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  return s.length === 2 ? s : 'BD';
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
      a.avoid = b.clientId; a.avoidUntil = Date.now() + avoidMs;
      b.avoid = a.clientId; b.avoidUntil = Date.now() + avoidMs;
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
    partnerClientId: other.clientId, mode, initiator: true, commonInterests: commonInterests(entry, other)
  });
  otherSocket.emit('matched', {
    partnerName: entry.name, partnerGender: entry.gender, partnerCountry: entry.country,
    partnerClientId: entry.clientId, mode, initiator: false, commonInterests: commonInterests(entry, other)
  });
}

io.on('connection', (socket) => {
  broadcastOnline();
  let msgTimes = [];

  socket.on('join', (raw) => {
    const d = raw && typeof raw === 'object' ? raw : {};
    if (d.adult !== true) { socket.emit('joinError', 'adult'); return; }
    endPair(socket, 'left');
    const entry = {
      id: socket.id,
      clientId: String(d.clientId || socket.id).slice(0, 64),
      name: cleanName(d.name),
      gender: GENDERS.includes(d.gender) ? d.gender : 'other',
      want: WANTS.includes(d.want) ? d.want : 'any',
      country: cleanCode(d.country),
      scope: SCOPES.includes(d.scope) ? d.scope : 'worldwide',
      specific: cleanCode(d.specific),
      mode: MODES.includes(d.mode) ? d.mode : 'text',
      blocked: Array.isArray(d.blocked) ? d.blocked.slice(0, 200).map(String) : [],
      interests: Array.isArray(d.interests) ? d.interests.slice(0, 8).map((x) => String(x).replace(/[<>"'`]/g, '').trim().slice(0, 24)).filter(Boolean) : [],
      avoid: null, avoidUntil: 0
    };
    entries.set(socket.id, entry);
    tryMatch(socket, entry);
  });

  socket.on('message', (raw) => {
    const partnerId = partners.get(socket.id);
    if (!partnerId) return;
    const text = String((raw && raw.text) || '').slice(0, 1000).trim();
    if (!text) return;
    const now = Date.now();
    msgTimes = msgTimes.filter((t) => now - t < 10000);
    if (msgTimes.length >= 25) { socket.emit('rateLimited'); return; }
    msgTimes.push(now);
    io.to(partnerId).emit('message', { text, at: now });
    socket.emit('delivered', { at: now });
  });

  socket.on('typing', (on) => {
    const partnerId = partners.get(socket.id);
    if (partnerId) io.to(partnerId).emit('typing', !!on);
  });

  // WebRTC signaling relay (offer / answer / ice / ready) — paired sockets only
  socket.on('signal', (data) => {
    const partnerId = partners.get(socket.id);
    if (!partnerId || !data || typeof data !== 'object') return;
    if (!['ready', 'offer', 'answer', 'ice', 'novideo'].includes(data.type)) return;
    io.to(partnerId).emit('signal', data);
  });

  socket.on('next', () => {
    const partnerEntry = entries.get(partners.get(socket.id));
    const myEntry = entries.get(socket.id);
    if (myEntry && partnerEntry) { myEntry.avoid = partnerEntry.clientId; myEntry.avoidUntil = Date.now() + 30000; }
    endPair(socket, 'next', 30000);
    const entry = entries.get(socket.id);
    if (entry) tryMatch(socket, entry);
  });

  socket.on('end', () => { endPair(socket, 'ended'); });

  socket.on('report', () => {
    const partnerId = partners.get(socket.id);
    const partnerEntry = partnerId ? entries.get(partnerId) : null;
    if (partnerEntry) {
      const my = entries.get(socket.id);
      if (my) { my.avoid = partnerEntry.clientId; my.avoidUntil = Date.now() + 3600000; }
      const n = (reportCount.get(partnerEntry.clientId) || 0) + 1;
      reportCount.set(partnerEntry.clientId, n);
    }
    endPair(socket, 'reported', 3600000);
    socket.emit('reported');
  });

  socket.on('block', () => {
    const partnerEntry = entries.get(partners.get(socket.id));
    const my = entries.get(socket.id);
    if (my && partnerEntry) { my.avoid = partnerEntry.clientId; my.avoidUntil = Date.now() + 86400000; if (!my.blocked.includes(partnerEntry.clientId)) my.blocked.push(partnerEntry.clientId); }
    endPair(socket, 'blocked', 86400000); socket.emit('blockedDone');
  });

  socket.on('disconnect', () => {
    endPair(socket, 'left');
    entries.delete(socket.id);
    broadcastOnline();
  });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  server.listen(PORT, () => console.log('Stranger Video Chat BD running on port ' + PORT));
}
module.exports = { app, server, io };
