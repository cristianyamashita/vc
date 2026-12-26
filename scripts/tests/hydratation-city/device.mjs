// Phones and tablets are turned away before the game downloads. Computers never
// are, with a touch screen or without.
import assert from 'node:assert/strict';
import { handheld, modelOf } from '../../../page/game/hydratation-city/device.js';
const webkit = 'AppleWebKit/605.1.15 (KHTML, like Gecko)', chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0';
const ask = (userAgent, { fingers = 5, finger = true, size = 400, ...nav } = {}) =>
  handheld({ userAgent, maxTouchPoints: fingers, ...nav }, { touchOnly: finger, size });

const turnedAway = [
  ['iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${webkit} Version/18.5 Mobile/15E148 Safari/604.1`, 'phone', 'iPhone'],
  ['Chrome on an iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${webkit} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, 'phone', 'iPhone'],
  ['old iPad', `Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) ${webkit} Version/12.1 Mobile/15E148 Safari/604.1`, 'tablet', 'iPad'],
  ['iPad', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${webkit} Version/18.5 Safari/605.1.15`, 'tablet', 'iPad'],
  ['iPad with a trackpad', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${webkit} Version/18.5 Safari/605.1.15`, 'tablet', 'iPad', { finger: false, standalone: false }],
  ['Chrome on Android', `Mozilla/5.0 (Linux; Android 10; K) ${chrome} Mobile Safari/537.36`, 'phone', ''],
  ['Android that tells its model', `Mozilla/5.0 (Linux; Android 13; SM-A536B Build/TP1A.220624.014; wv) ${chrome} Mobile Safari/537.36`, 'phone', 'Samsung SM-A536B'],
  ['Pixel', `Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) ${chrome} Mobile Safari/537.36`, 'phone', 'Pixel 9 Pro'],
  ['Firefox on Android', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', 'phone', ''],
  ['Android tablet', `Mozilla/5.0 (Linux; Android 14; SM-X710) ${chrome} Safari/537.36`, 'tablet', 'Samsung SM-X710'],
  ['Firefox on a tablet', 'Mozilla/5.0 (Android 15; Tablet; rv:146.0) Gecko/146.0 Firefox/146.0', 'tablet', ''],
  ['phone that asks for the desktop site', `Mozilla/5.0 (X11; Linux x86_64) ${chrome} Safari/537.36`, 'phone', ''],
  ['tablet that asks for the desktop site', `Mozilla/5.0 (X11; Linux x86_64) ${chrome} Safari/537.36`, 'tablet', '', { size: 800 }],
  ['Windows tablet without a keyboard', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36`, 'tablet', '', { fingers: 10, size: 912 }],
];
for (const [name, ua, kind, model, options] of turnedAway) assert.deepEqual(ask(ua, options), { kind, model }, name);

const mac = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${chrome} Safari/537.36`;
const welcome = [
  ['Mac', mac, { fingers: 0, finger: false }],
  ['Safari on a Mac', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${webkit} Version/18.5 Safari/605.1.15`, { fingers: 0, finger: false }],
  ['Mac with a touch screen', mac, { fingers: 10, finger: false }],
  ['Windows', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36`, { fingers: 0, finger: false }],
  ['Windows laptop with a touch screen', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36 Edg/143.0.0.0`, { fingers: 10, finger: false }],
  ['Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', { fingers: 0, finger: false }],
  ['Chromebook with a touch screen', `Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) ${chrome} Safari/537.36`, { fingers: 10, finger: false }],
];
for (const [name, ua, options] of welcome) assert.equal(ask(ua, { size: 900, ...options }), null, name);
assert.equal(handheld({}), null);

// Chrome gives the model only on request. It may refuse, or not know the question.
const hints = (answer) => ({ userAgentData: { mobile: true, getHighEntropyValues: () => answer } });
const phone = { kind: 'phone', model: '' };
assert.equal(await modelOf(hints(Promise.resolve({ model: 'SM-S918B' })), phone), 'Samsung SM-S918B');
assert.equal(await modelOf(hints(Promise.resolve({ model: 'moto g(60)' })), phone), 'moto g(60)');
assert.equal(await modelOf(hints(Promise.resolve({ model: '' })), phone), '');
assert.equal(await modelOf(hints(Promise.reject(new Error('refused'))), phone), '');
assert.equal(await modelOf({}, phone), '');
assert.equal(await modelOf({}, { kind: 'tablet', model: 'iPad' }), 'iPad');
console.log(`PASS devices: ${turnedAway.length} phones and tablets turned away, ${welcome.length} computers welcome, models by name`);
