'use strict';
const assert = require('assert');
process.env.PORT = '3457';
const { server, cleanSignal } = require('../server.js');
const { io } = require('socket.io-client');
const http = require('http');

// unit: signal validation
assert.strictEqual(cleanSignal({type:'offer', sdp:{type:'offer', sdp:'x'.repeat(40000)}}), null, 'oversized sdp dropped');
assert.strictEqual(cleanSignal({type:'evil', payload:'x'}), null);
assert.deepStrictEqual(cleanSignal({type:'ready', extra:'<script>'}), {type:'ready'}, 'extra fields stripped');
assert.strictEqual(cleanSignal({type:'ice', candidate:{candidate:'x'.repeat(2000)}}), null);

server.listen(3457, async () => {
  // headers
  const h = await new Promise(r => http.get('http://127.0.0.1:3457/', res => { res.resume(); r(res.headers); }));
  assert.ok(h['content-security-policy'].includes("default-src 'self'"), 'CSP');
  assert.strictEqual(h['x-frame-options'], 'DENY');
  assert.strictEqual(h['x-content-type-options'], 'nosniff');
  assert.ok(!h['x-powered-by'], 'no powered-by');
  console.log('headers ok');

  const mk = (opts) => io('http://127.0.0.1:3457', opts);
  const join = (s, name, cid) => s.emit('join', {adult:true, name, clientId:cid, gender:'male', want:'any', country:'BD', scope:'bd', mode:'text', blocked:[], interests:['<img src=x onerror=alert(1)>']});
  const a = mk(), b = mk(), c = mk();
  const matched = {};
  for (const [k,s] of [['a',a],['b',b],['c',c]]) s.on('matched', d => matched[k]=d);
  await new Promise(r => setTimeout(r, 300));
  join(a, '<script>alert(1)</script>Evil', 'client-aaa-123');
  join(b, 'Bob', 'client-bbb-456');
  await new Promise(r => setTimeout(r, 500));
  assert.ok(matched.a && matched.b, 'a-b matched');
  assert.ok(!matched.a.partnerName.includes('<'), 'name stripped: '+matched.a.partnerName);
  assert.ok(/^[a-f0-9]{32}$/.test(matched.a.partnerClientId), 'partner id is hash');
  assert.notStrictEqual(matched.a.partnerClientId, 'client-bbb-456', 'raw clientId not leaked');
  console.log('match + name/id ok', matched.b.partnerName);

  // XSS payload relayed as plain text (client renders via textContent)
  const got = new Promise(r => b.once('message', r));
  a.emit('message', {text:'<img src=x onerror=alert(1)>'});
  const m = await got; assert.strictEqual(m.text, '<img src=x onerror=alert(1)>');
  // non-string message dropped
  let bad=false; b.on('message', d => { if (String(d.text).includes('object')) bad=true; });
  a.emit('message', {text:{toString:()=>'x'}});
  // unpaired c cannot message/signal anyone (IDOR/spoof)
  let cGot=false; a.on('message', ()=>cGot=true); b.on('signal', ()=>cGot=true);
  c.emit('message', {text:'spoof'}); c.emit('signal', {type:'ready'});
  c.emit('report'); c.emit('block'); // no partner: must be no-ops
  await new Promise(r => setTimeout(r, 500));
  assert.strictEqual(bad,false); assert.strictEqual(cGot,false,'unpaired spoof blocked');
  console.log('xss-text + spoof ok');

  // oversized signal dropped, valid signal relayed clean
  let sigs=[]; b.on('signal', d=>sigs.push(d));
  a.emit('signal', {type:'offer', sdp:{type:'offer', sdp:'x'.repeat(40000)}, evil:1});
  a.emit('signal', {type:'ready', evil:'<script>'});
  await new Promise(r => setTimeout(r, 400));
  assert.deepStrictEqual(sigs, [{type:'ready'}], 'signal cleaned');
  console.log('signal ok');

  // rate limit: flood messages
  let delivered=0, limited=false;
  a.on('delivered', ()=>delivered++); a.on('rateLimited', ()=>limited=true);
  for (let i=0;i<40;i++) a.emit('message',{text:'spam'+i});
  await new Promise(r => setTimeout(r, 600));
  assert.ok(limited && delivered<=25, 'rate limit delivered='+delivered);
  console.log('rate limit ok delivered='+delivered);

  // CORS: foreign origin rejected
  const evil = io('http://127.0.0.1:3457', {extraHeaders:{Origin:'https://evil.example.com'}, transports:['polling']});
  const corsResult = await new Promise(r => { evil.on('connect',()=>r('connected')); evil.on('connect_error',()=>r('rejected')); setTimeout(()=>r('timeout'),3000); });
  console.log('cors foreign origin:', corsResult);
  assert.strictEqual(corsResult,'rejected');

  console.log('ALL SECURITY TESTS PASSED');
  process.exit(0);
});
