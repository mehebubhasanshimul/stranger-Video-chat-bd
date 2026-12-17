'use strict';
const $ = (id) => document.getElementById(id);

const COUNTRIES = [
  ['BD','🇧🇩 বাংলাদেশ'],['IN','🇮🇳 India'],['PK','🇵🇰 Pakistan'],['NP','🇳🇵 Nepal'],['LK','🇱🇰 Sri Lanka'],
  ['US','🇺🇸 USA'],['GB','🇬🇧 UK'],['CA','🇨🇦 Canada'],['AU','🇦🇺 Australia'],['AE','🇦🇪 UAE'],
  ['SA','🇸🇦 Saudi Arabia'],['QA','🇶🇦 Qatar'],['KW','🇰🇼 Kuwait'],['OM','🇴🇲 Oman'],['MY','🇲🇾 Malaysia'],
  ['SG','🇸🇬 Singapore'],['ID','🇮🇩 Indonesia'],['TH','🇹🇭 Thailand'],['JP','🇯🇵 Japan'],['KR','🇰🇷 South Korea'],
  ['CN','🇨🇳 China'],['DE','🇩🇪 Germany'],['FR','🇫🇷 France'],['IT','🇮🇹 Italy'],['ES','🇪🇸 Spain'],
  ['NL','🇳🇱 Netherlands'],['SE','🇸🇪 Sweden'],['NO','🇳🇴 Norway'],['CH','🇨🇭 Switzerland'],['BR','🇧🇷 Brazil'],
  ['MX','🇲🇽 Mexico'],['AR','🇦🇷 Argentina'],['EG','🇪🇬 Egypt'],['NG','🇳🇬 Nigeria'],['ZA','🇿🇦 South Africa'],
  ['TR','🇹🇷 Türkiye'],['RU','🇷🇺 Russia'],['PH','🇵🇭 Philippines'],['VN','🇻🇳 Vietnam'],['MM','🇲🇲 Myanmar']
];
const countryName = (code) => (COUNTRIES.find((c) => c[0] === code) || [code, code])[1];

const I18N = {
  bn: { online:'অনলাইন', heroTitle:'অপরিচিত কারো সাথে আড্ডা দাও', heroSub:'নাম ছাড়া, সাইন-আপ ছাড়া। চ্যাট সংরক্ষণ করা হয় না।',
    yourName:'তোমার নাম / ডাকনাম (ঐচ্ছিক)', iAm:'আমি', male:'ছেলে', female:'মেয়ে', other:'অন্য',
    talkWith:'কার সাথে কথা বলতে চাও', anyone:'যে কেউ', myCountry:'আমার দেশ', partnerCountry:'পার্টনারের দেশ',
    onlyBd:'শুধু বাংলাদেশ', worldwide:'সারা বিশ্ব', specific:'নির্দিষ্ট দেশ', mode:'চ্যাটের ধরন',
    textChat:'টেক্সট', videoChat:'ভিডিও', anyMode:'যেকোনো', adult:'আমার বয়স ১৮+ এবং নিয়ম মেনে চলবো',
    rules:'নিয়ম দেখো', start:'চ্যাট শুরু করো →', f1:'সম্পূর্ণ অ্যানোনিমাস', f1s:'সাইন-আপ নেই, চ্যাট সেভ হয় না',
    f2:'ভিডিও চ্যাট', f2s:'WebRTC সরাসরি পিয়ার-টু-পিয়ার', f3:'রিপোর্ট ও ব্লক', f3s:'খারাপ আচরণে এক ট্যাপে ব্লক',
    report:'রিপোর্ট', block:'ব্লক', end:'শেষ', searching:'পার্টনার খুঁজছি…', cancel:'বাতিল',
    next:'পরের জন →', typeHere:'মেসেজ লেখো…', rulesTitle:'নিয়ম', ok:'বুঝেছি',
    r1:'বয়স ১৮+ হতে হবে।', r2:'হয়রানি, ঘৃণা, স্প্যাম, প্রতারণা নিষেধ।',
    r3:'নিজের ফোন নম্বর, ঠিকানা, পাসওয়ার্ড কাউকে দিও না।', r4:'অশ্লীল আচরণে রিপোর্ট/ব্লক করো।',
    r5:'চ্যাট সার্ভারে সংরক্ষণ করা হয় না; ভিডিও সরাসরি দুই ডিভাইসের মধ্যে যায়।',
    needAdult:'আগে ১৮+ বক্সে টিক দাও।', connected:'যুক্ত হয়েছো! হাই বলো 👋', partnerLeft:'পার্টনার চলে গেছে।',
    reported:'রিপোর্ট করা হয়েছে।', blockedMsg:'ব্লক করা হয়েছে, আর ম্যাচ হবে না।',
    camDenied:'ক্যামেরা/মাইক অনুমতি পাওয়া যায়নি, টেক্সটে কথা বলো।', videoWait:'ভিডিও যুক্ত হচ্ছে…', interests:'আগ্রহ (কমা দিয়ে, ঐচ্ছিক)', common:'মিলেছে', partnerNoVideo:'পার্টনারের ক্যামেরা নেই, টেক্সটে কথা বলো।', reconnecting:'সংযোগ ছিন্ন, আবার যুক্ত হচ্ছি…' },
  en: { online:'online', heroTitle:'Chat with a random stranger', heroSub:'No sign-up. Chats are not stored.',
    yourName:'Your name / nickname (optional)', iAm:'I am', male:'Male', female:'Female', other:'Other',
    talkWith:'I want to talk with', anyone:'Anyone', myCountry:'My country', partnerCountry:"Partner's country",
    onlyBd:'Only Bangladesh', worldwide:'Worldwide', specific:'Specific country', mode:'Chat type',
    textChat:'Text', videoChat:'Video', anyMode:'Any', adult:'I am 18+ and agree to the rules',
    rules:'See rules', start:'Start chatting →', f1:'Fully anonymous', f1s:'No sign-up, chats not saved',
    f2:'Video chat', f2s:'WebRTC peer-to-peer', f3:'Report & block', f3s:'One-tap block for bad behaviour',
    report:'Report', block:'Block', end:'End', searching:'Finding a partner…', cancel:'Cancel',
    next:'Next →', typeHere:'Type a message…', rulesTitle:'Rules', ok:'Got it',
    r1:'You must be 18+.', r2:'No harassment, hate, spam or scams.',
    r3:'Never share your phone, address or password.', r4:'Report/block abusive behaviour.',
    r5:'Chats are not stored on the server; video goes device-to-device.',
    needAdult:'Please tick the 18+ box first.', connected:'Connected! Say hi 👋', partnerLeft:'Partner left.',
    reported:'Reported.', blockedMsg:'Blocked — you will not match again.',
    camDenied:'Camera/mic permission denied, text only.', videoWait:'Connecting video…', interests:'Interests (comma separated, optional)', common:'Common', partnerNoVideo:'Partner has no camera, text only.', reconnecting:'Disconnected, reconnecting…' }
};
let lang = localStorage.getItem('cth-lang') || 'bn';
const t = (k) => I18N[lang][k] || k;
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('msgInput').placeholder = t('typeHere');
  $('langBtn').textContent = lang === 'bn' ? 'EN' : 'বাংলা';
}
$('langBtn').onclick = () => { lang = lang === 'bn' ? 'en' : 'bn'; localStorage.setItem('cth-lang', lang); ['😊','😂','❤️','👍','🔥','😮','🙏','🎵'].forEach((e) => {
  const b = document.createElement('button'); b.textContent = e; b.className = 'emoji-btn';
  b.onclick = () => { $('msgInput').value += e; $('msgInput').focus(); };
  $('emojiRow').appendChild(b);
});
applyLang(); };

// country selects
for (const sel of [$('countrySel'), $('specificSel')]) {
  sel.innerHTML = COUNTRIES.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
}
$('countrySel').value = localStorage.getItem('cth-country') || 'BD';

// segmented controls
const prefs = { gender: 'male', want: 'any', scope: 'bd', mode: 'text' };
function seg(id, key, onChange) {
  $(id).querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      $(id).querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on'); prefs[key] = b.dataset.val;
      if (onChange) onChange(b.dataset.val);
    };
  });
}
seg('genderSeg', 'gender'); seg('wantSeg', 'want'); seg('modeSeg', 'mode');
seg('scopeSeg', 'scope', (v) => $('specificSel').classList.toggle('hidden', v !== 'specific'));

$('rulesBtn').onclick = () => $('rulesModal').classList.remove('hidden');
$('rulesClose').onclick = () => $('rulesModal').classList.add('hidden');

// identity + block list (local only)
let clientId = localStorage.getItem('cth-client-id');
if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('cth-client-id', clientId); }
const getBlocked = () => { try { return JSON.parse(localStorage.getItem('cth-blocked') || '[]'); } catch { return []; } };

const socket = io();
let state = 'home'; // home | searching | chatting
let partnerClientId = null;
let pc = null, localStream = null, isInitiator = false, partnerReady = false, localReady = false;
let pendingSignals = [], pendingIce = [], wantVideo = false;

socket.on('online', (n) => { $('onlineCount').textContent = n; });
socket.on('disconnect', () => { if (state !== 'home') sysMsg(t('reconnecting')); });
socket.on('connect', () => { if (state === 'searching' || state === 'chatting') join(); });

function showChat() { $('homeView').classList.add('hidden'); $('chatView').classList.remove('hidden'); }
function showHome() { $('chatView').classList.add('hidden'); $('homeView').classList.remove('hidden'); state = 'home'; stopVideo(); }
function sysMsg(text) {
  const d = document.createElement('div'); d.className = 'msg sys'; d.textContent = text;
  $('messages').appendChild(d); scrollMsgs();
}
function addMsg(text, who) {
  const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = text;
  $('messages').appendChild(d); scrollMsgs();
}
function scrollMsgs() { const m = $('messages'); m.scrollTop = m.scrollHeight; }

function join() {
  state = 'searching';
  showChat();
  $('messages').innerHTML = '';
  $('searching').classList.remove('hidden');
  $('partnerTitle').textContent = '…'; $('partnerSub').textContent = '';
  stopVideo();
  localStorage.setItem('cth-country', $('countrySel').value);
  socket.emit('join', {
    adult: $('adultCheck').checked,
    name: $('nameInput').value.trim(),
    gender: prefs.gender, want: prefs.want,
    country: $('countrySel').value, scope: prefs.scope, specific: $('specificSel').value,
    mode: prefs.mode, clientId, blocked: getBlocked(), interests: $('interestInput').value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8)
  });
}

$('startBtn').onclick = () => {
  if (!$('adultCheck').checked) {
    $('homeErr').textContent = t('needAdult'); $('homeErr').classList.remove('hidden'); return;
  }
  $('homeErr').classList.add('hidden');
  join();
};
$('cancelSearch').onclick = () => { socket.emit('end'); showHome(); };

socket.on('waiting', () => { state = 'searching'; $('searching').classList.remove('hidden'); });
socket.on('joinError', () => { showHome(); $('homeErr').textContent = t('needAdult'); $('homeErr').classList.remove('hidden'); });

socket.on('matched', async (d) => {
  state = 'chatting';
  partnerClientId = d.partnerClientId;
  isInitiator = d.initiator; partnerReady = false; localReady = false;
  $('searching').classList.add('hidden');
  $('messages').innerHTML = '';
  const g = d.partnerGender === 'male' ? '👨' : d.partnerGender === 'female' ? '👩' : '🧑';
  $('partnerTitle').textContent = `${g} ${d.partnerName}`;
  $('partnerSub').textContent = countryName(d.partnerCountry) + (d.mode === 'video' ? ' · 📹' : ' · 💬');
  sysMsg(t('connected'));
  if (d.commonInterests && d.commonInterests.length) sysMsg(t('common') + ': ' + d.commonInterests.join(', '));
  wantVideo = d.mode === 'video';
  if (wantVideo) startVideo();
});

socket.on('partnerLeft', () => {
  if (state === 'home') return;
  stopVideo();
  sysMsg(t('partnerLeft'));
  $('typing').classList.add('hidden');
  partnerClientId = null;
  state = 'searching';
  $('searching').classList.remove('hidden');
  socket.emit('next');
});
socket.on('reported', () => { sysMsg(t('reported')); partnerClientId = null; state = 'searching'; $('searching').classList.remove('hidden'); socket.emit('next'); });
socket.on('blockedDone', () => { sysMsg(t('blockedMsg')); partnerClientId = null; state = 'searching'; $('searching').classList.remove('hidden'); socket.emit('next'); });

function send() {
  const v = $('msgInput').value.trim();
  if (!v || state !== 'chatting') return;
  socket.emit('message', { text: v });
  addMsg(v, 'me');
  $('msgInput').value = '';
  socket.emit('typing', false);
}
$('sendBtn').onclick = send;
$('msgInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
let typingTimer = null;
$('msgInput').addEventListener('input', () => {
  socket.emit('typing', true);
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => socket.emit('typing', false), 1200);
});
socket.on('message', (d) => { addMsg(d.text, 'them'); $('typing').classList.add('hidden'); });
socket.on('typing', (on) => $('typing').classList.toggle('hidden', !on));

$('nextBtn').onclick = () => { stopVideo(); socket.emit('next'); state = 'searching'; $('messages').innerHTML = ''; $('searching').classList.remove('hidden'); };
$('endBtn').onclick = () => { socket.emit('end'); showHome(); };
$('reportBtn').onclick = () => { if (state === 'chatting') { stopVideo(); socket.emit('report'); } };
$('blockBtn').onclick = () => {
  if (partnerClientId) {
    const b = getBlocked(); if (!b.includes(partnerClientId)) b.push(partnerClientId);
    localStorage.setItem('cth-blocked', JSON.stringify(b));
  }
  stopVideo(); socket.emit('block');
};

/* ---------- WebRTC video ---------- */
async function startVideo() {
  $('videoWrap').classList.remove('hidden');
  $('videoNote').textContent = t('videoWait'); $('videoNote').classList.remove('hidden');
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  } catch {
    $('videoNote').textContent = t('camDenied');
    socket.emit('signal', { type: 'novideo' });
    return;
  }
  $('localVideo').srcObject = localStream;
  pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
  pc.ontrack = (e) => { $('remoteVideo').srcObject = e.streams[0]; $('videoNote').classList.add('hidden'); };
  pc.onicecandidate = (e) => { if (e.candidate) socket.emit('signal', { type: 'ice', candidate: e.candidate }); };
  localReady = true;
  socket.emit('signal', { type: 'ready' });
  const queued = pendingSignals; pendingSignals = [];
  for (const d of queued) handleSignal(d);
  maybeOffer();
}
async function maybeOffer() {
  if (!isInitiator || !pc || !localReady || !partnerReady) return;
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  socket.emit('signal', { type: 'offer', sdp: pc.localDescription });
}
socket.on('signal', (d) => {
  if (d.type === 'novideo') { $('videoNote').textContent = t('partnerNoVideo'); $('videoNote').classList.remove('hidden'); return; }
  if (d.type === 'ready') { partnerReady = true; maybeOffer(); return; }
  if (!pc) { pendingSignals.push(d); return; }
  handleSignal(d);
});
async function handleSignal(d) {
  if (!pc) { pendingSignals.push(d); return; }
  try {
    if (d.type === 'offer') {
      await pc.setRemoteDescription(d.sdp);
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      socket.emit('signal', { type: 'answer', sdp: pc.localDescription });
      for (const c of pendingIce) { try { await pc.addIceCandidate(c); } catch {} } pendingIce = [];
    } else if (d.type === 'answer') {
      await pc.setRemoteDescription(d.sdp);
      for (const c of pendingIce) { try { await pc.addIceCandidate(c); } catch {} } pendingIce = [];
    } else if (d.type === 'ice' && d.candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(d.candidate);
      else pendingIce.push(d.candidate);
    }
  } catch (e) { console.warn('signal', e); }
}
function stopVideo() {
  if (pc) { pc.close(); pc = null; }
  if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
  $('remoteVideo').srcObject = null; $('localVideo').srcObject = null;
  $('videoWrap').classList.add('hidden');
  localReady = false; partnerReady = false; pendingSignals = []; pendingIce = [];
}
$('muteBtn').onclick = () => {
  if (!localStream) return;
  const tr = localStream.getAudioTracks()[0];
  if (tr) { tr.enabled = !tr.enabled; $('muteBtn').textContent = tr.enabled ? '🎤' : '🔇'; }
};
$('camBtn').onclick = () => {
  if (!localStream) return;
  const tr = localStream.getVideoTracks()[0];
  if (tr) { tr.enabled = !tr.enabled; $('camBtn').textContent = tr.enabled ? '📷' : '🚫'; }
};

applyLang();

// share / invite
(function(){
  const url='https://stranger-video-chat-bd.onrender.com/';
  const text='অপরিচিতের সাথে ফ্রি টেক্সট ও ভিডিও আড্ডা, সাইন-আপ ছাড়া! Stranger Video Chat BD: ';
  const set=(id,href)=>{const el=document.getElementById(id); if(el) el.href=href;};
  set('shareWa','https://wa.me/?text='+encodeURIComponent(text+url));
  set('shareFb','https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url));
  set('shareTg','https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text));
  const btn=document.getElementById('copyLink');
  if(btn) btn.onclick=async()=>{ try{ await navigator.clipboard.writeText(url); }catch(e){ prompt('লিংক কপি করো:',url); return; }
    const m=document.getElementById('copyMsg'); if(m){m.classList.remove('hidden'); setTimeout(()=>m.classList.add('hidden'),2500);} };
})();
