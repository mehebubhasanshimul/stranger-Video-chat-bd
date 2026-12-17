'use strict';
const assert = require('assert');
const { compatible, effectiveMode, findMatch } = require('../lib/matcher');

const base = { id: '1', clientId: 'a', gender: 'male', want: 'any', country: 'BD', scope: 'bd', specific: 'BD', mode: 'text', blocked: [] };
const mk = (o) => Object.assign({}, base, o);

// BD-only matches BD
assert.strictEqual(compatible(base, mk({ id: '2', clientId: 'b', gender: 'female' })), true);
// BD-only rejects foreign
assert.strictEqual(compatible(base, mk({ id: '2', clientId: 'b', country: 'IN', scope: 'worldwide' })), false);
// worldwide + worldwide ok
assert.strictEqual(compatible(mk({ scope: 'worldwide' }), mk({ id: '2', clientId: 'b', country: 'US', scope: 'worldwide' })), true);
// gender want both ways
assert.strictEqual(compatible(mk({ want: 'female' }), mk({ id: '2', clientId: 'b', gender: 'male' })), false);
assert.strictEqual(compatible(mk({ want: 'female' }), mk({ id: '2', clientId: 'b', gender: 'female', want: 'male' })), true);
assert.strictEqual(compatible(mk({ want: 'female' }), mk({ id: '2', clientId: 'b', gender: 'female', want: 'female' })), false);
// specific country
assert.strictEqual(compatible(mk({ scope: 'specific', specific: 'IN' }), mk({ id: '2', clientId: 'b', country: 'IN', scope: 'worldwide' })), true);
assert.strictEqual(compatible(mk({ scope: 'specific', specific: 'IN' }), mk({ id: '2', clientId: 'b', country: 'PK', scope: 'worldwide' })), false);
// mode
assert.strictEqual(compatible(mk({ mode: 'video' }), mk({ id: '2', clientId: 'b', mode: 'text' })), false);
assert.strictEqual(compatible(mk({ mode: 'video' }), mk({ id: '2', clientId: 'b', mode: 'any' })), true);
assert.strictEqual(effectiveMode(mk({ mode: 'any' }), mk({ mode: 'video' })), 'video');
assert.strictEqual(effectiveMode(mk({ mode: 'any' }), mk({ mode: 'any' })), 'text');
// blocked + same client
assert.strictEqual(compatible(mk({ blocked: ['b'] }), mk({ id: '2', clientId: 'b' })), false);
assert.strictEqual(compatible(base, mk({ id: '2', clientId: 'a' })), false);
// queue findMatch removes matched
const q = [mk({ id: 'x', clientId: 'x', country: 'IN', scope: 'worldwide' }), mk({ id: 'y', clientId: 'y', gender: 'female' })];
const m = findMatch(q, base);
assert.strictEqual(m.id, 'y');
assert.strictEqual(q.length, 1);

console.log('matching tests: all passed');

// avoid (Next/report/block) + interest preference
const { commonInterests } = require('../lib/matcher');
assert.strictEqual(compatible(mk({ avoid: 'b', avoidUntil: Date.now() + 60000 }), mk({ id: '2', clientId: 'b' })), false);
assert.strictEqual(compatible(mk({ avoid: 'b', avoidUntil: Date.now() - 1000 }), mk({ id: '2', clientId: 'b' })), true);
assert.deepStrictEqual(commonInterests({ interests: ['Music', 'code'] }, { interests: ['music', 'football'] }), ['music']);
const q2 = [mk({ id: 'p', clientId: 'p', interests: ['football'] }), mk({ id: 'r', clientId: 'r', interests: ['music'] })];
assert.strictEqual(findMatch(q2, mk({ interests: ['music'] })).id, 'r');
console.log('avoid + interests tests: passed');
