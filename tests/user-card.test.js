// v2.23 expandable PPPoE user card: mode derivation + one-open logic.
// Extracts the real functions from assets/index.html (no copies to drift).
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync(__dirname + '/../assets/index.html', 'utf8');

function extract(name) {
  const i = html.indexOf('function ' + name + '(');
  assert(i >= 0, name + ' not found');
  let depth = 0, j = html.indexOf('{', i);
  for (let k = j; k < html.length; k++) {
    if (html[k] === '{') depth++;
    if (html[k] === '}' && --depth === 0) return html.slice(i, k + 1);
  }
  throw new Error('unbalanced ' + name);
}

// --- mode derivation ---
const tok = eval('(' + extract('tok').replace(/^function tok/, 'function') + ')');
const wanMode = eval('(' + extract('wanMode').replace(/^function wanMode/, 'function') + ')');
// token wins
assert.strictEqual(wanMode({ comment: ';wan=sim;wanmode=sim', pref: 'sim' }), 'sim');
assert.strictEqual(wanMode({ comment: ';wan=isp;wanmode=both', pref: 'isp' }), 'both');
assert.strictEqual(wanMode({ comment: ';wan=sim;wanmode=isp', pref: 'sim' }), 'isp');
// defaults from existing asymmetric strict rule
assert.strictEqual(wanMode({ comment: ';wan=isp', pref: 'isp' }), 'isp');   // strict, no rescue
assert.strictEqual(wanMode({ comment: ';wan=sim', pref: 'sim' }), 'both');  // SIM + ISP rescue
assert.strictEqual(wanMode({ comment: '', pref: '' }), 'both');
// junk token falls back to default
assert.strictEqual(wanMode({ comment: ';wan=isp;wanmode=xyz', pref: 'isp' }), 'isp');

// --- setTok round-trip (wanmode) ---
const setTok = eval('(' + extract('setTok').replace(/^function setTok/, 'function') + ')');
assert.strictEqual(tok(setTok(';wan=sim', 'wanmode', 'sim'), 'wanmode'), 'sim');
assert.strictEqual(tok(setTok(';wan=sim;wanmode=both', 'wanmode', 'isp'), 'wanmode'), 'isp');
assert.strictEqual(tok(setTok(';wan=sim;wanmode=isp', 'wan', 'sim'), 'wan'), 'sim');

// --- one card open at a time across scopes ---
let S = { open: { sim: true } }; // SIM line card must stay untouched
const els = [];
function fakeEl(key) {
  const el = { dataset: { detkey: key, userkey: key }, _cls: new Set(),
    classList: { toggle(c, on) { on ? el._cls.add(c) : el._cls.delete(c); } },
    querySelector() { return el._chev; },
    _chev: null };
  const chev = { _cls: new Set(), innerHTML: '' };
  chev.classList = { toggle(c, on) { on ? chev._cls.add(c) : chev._cls.delete(c); } };
  el._chev = chev;
  els.push(el); return el;
}
const detEls = [fakeEl('home:tp'), fakeEl('all:somon'), fakeEl('home:somon')];
global.document = { querySelectorAll(sel) { return sel.includes('detkey') ? detEls : detEls; } };
global.$ = () => null;
const toggleDetail = eval('(' + extract('toggleDetail').replace(/^function toggleDetail/, 'function') + ')');
toggleDetail('home:tp');
assert.deepStrictEqual(S.open, { sim: true, 'home:tp': true });
toggleDetail('all:somon'); // opening another closes the first, across lists
assert.deepStrictEqual(S.open, { sim: true, 'all:somon': true });
assert(detEls[1]._cls.has('open') && !detEls[0]._cls.has('open'));
toggleDetail('all:somon'); // tap again closes
assert.deepStrictEqual(S.open, { sim: true });

// --- static guards ---
assert(!/disconnect/i.test(html), 'no Disconnect option/word');
assert(!/(^|[^a-zA-Z])confirm\(/.test(html), 'no native confirm()');
assert(!/(^|[^a-zA-Z])prompt\(/.test(html), 'no native prompt()');
assert(html.includes("APP_VERSION='2.23'") && html.includes('APP_CODE=24'));
assert(html.includes('ISP+SIM allow') && html.includes('wanmode'));
assert(!html.includes('SIM-এ দাও</button>`'), 'always-visible row removed');

console.log('user-card.test.js: all assertions passed');
