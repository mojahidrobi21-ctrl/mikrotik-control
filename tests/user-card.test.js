// v2.24 line-mode semantics: wanmode=isp|sim|allow, carrying truth, dedupe.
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

// --- mode derivation (router storage format) ---
const tok = eval('(' + extract('tok').replace(/^function tok/, 'function') + ')');
const wanMode = eval('(' + extract('wanMode').replace(/^function wanMode/, 'function') + ')');
const hsModeOf = eval('(' + extract('hsModeOf').replace(/^function hsModeOf/, 'function') + ')');
const modePref = eval('(' + extract('modePref').replace(/^function modePref/, 'function') + ')');
// wanmode token wins
assert.strictEqual(wanMode({ comment: ';wanmode=sim;wan=sim', pref: 'sim' }), 'sim');
assert.strictEqual(wanMode({ comment: ';wanmode=allow;wan=isp', pref: 'isp' }), 'allow');
assert.strictEqual(wanMode({ comment: ';wanmode=isp;wan=isp', pref: 'isp' }), 'isp');
// v2.23 wanmode=both migrates to allow
assert.strictEqual(wanMode({ comment: ';wan=isp;wanmode=both', pref: 'isp' }), 'allow');
// legacy fallback: wan=sim => sim, wan=isp/none => ISP-only (new default)
assert.strictEqual(wanMode({ comment: ';wan=sim', pref: 'sim' }), 'sim');
assert.strictEqual(wanMode({ comment: ';wan=isp', pref: 'isp' }), 'isp');
assert.strictEqual(wanMode({ comment: '', pref: '' }), 'isp');
assert.strictEqual(wanMode({ comment: ';wan=isp;wanmode=xyz', pref: 'isp' }), 'isp');
// preference: isp for isp/allow, sim for sim
assert.strictEqual(modePref('allow'), 'isp');
assert.strictEqual(modePref('sim'), 'sim');
// hotspot: wanmode > hswan > wan; owbot no-token = isp, trial = allow
assert.strictEqual(hsModeOf({ comment: 'owbot;wanmode=allow;wan=isp;hswan=both;speedK=1000/1000' }), 'allow');
assert.strictEqual(hsModeOf({ comment: 'owbot;hswan=both' }), 'allow');
assert.strictEqual(hsModeOf({ comment: 'owbot;hswan=sim' }), 'sim');
assert.strictEqual(hsModeOf({ comment: 'owbot;speedK=1000/1000' }), 'isp');
assert.strictEqual(hsModeOf({ comment: '' }), 'allow');
// tok anchoring: wan must not read hswan, exp must not read pexp
assert.strictEqual(tok('owbot;hswan=both', 'wan'), '');
assert.strictEqual(tok(';pexp=2027-01-01', 'exp'), '');

// --- setTok round-trip (wanmode) ---
const setTok = eval('(' + extract('setTok').replace(/^function setTok/, 'function') + ')');
assert.strictEqual(tok(setTok(';wan=sim', 'wanmode', 'sim'), 'wanmode'), 'sim');
assert.strictEqual(tok(setTok(';wan=sim;wanmode=both', 'wanmode', 'allow'), 'wanmode'), 'allow');
assert.strictEqual(tok(setTok(';wan=sim;wanmode=isp', 'wan', 'sim'), 'wan'), 'sim');
// setTok wan must not clobber hswan
assert.strictEqual(setTok('owbot;hswan=both', 'wan', 'isp'), 'owbot;hswan=both;wan=isp');

// --- exact comment write preserves other tokens ---
const lineCap = eval('(' + extract('lineCap').replace(/^function lineCap/, 'function') + ')');
const modeComment = eval('(' + extract('modeComment').replace(/^function modeComment/, 'function') + ')');
const u1 = { comment: ';ispK=16000/16000;simK=40000/40000;wan=isp;pexp=2027-01-05 23:59:00', pref: 'isp', capUp: 16000, capDown: 16000 };
const c1 = modeComment(u1.comment, 'allow', u1);
assert.strictEqual(tok(c1, 'wanmode'), 'allow');
assert.strictEqual(tok(c1, 'wan'), 'isp');
assert.strictEqual(tok(c1, 'ispK'), '16000/16000');
assert.strictEqual(tok(c1, 'simK'), '40000/40000');
assert.strictEqual(tok(c1, 'pexp'), '2027-01-05 23:59:00');
const c2 = modeComment(';wan=sim;pexp=2027-01-01 00:00:00', 'sim',
  { comment: ';isp=5/5;sim=10/10;wan=sim', pref: 'sim', capUp: 10000, capDown: 10000 });
assert.strictEqual(tok(c2, 'wanmode'), 'sim');
assert.strictEqual(tok(c2, 'pexp'), '2027-01-01 00:00:00');

// --- carrying-line truth ---
const carryOf = eval('(' + extract('carryOf').replace(/^function carryOf/, 'function') + ')');
const base = { act: true, liveIsp: false, liveSim: false, hasLive: false,
  linemodeLive: true, simMember: false, simEgress: null, ispOk: true, simOk: true };
// allow in both live lists => both; one list => that line
assert.strictEqual(carryOf('allow', { ...base, liveIsp: true, liveSim: true, hasLive: true }), 'both');
assert.strictEqual(carryOf('allow', { ...base, liveSim: true, hasLive: true }), 'sim');
// isp-only stuck on SIM live list (Hridoy): never displays SIM
assert.strictEqual(carryOf('isp', { ...base, liveSim: true, simMember: true, hasLive: true }), 'isp');
assert.strictEqual(carryOf('isp', { ...base, liveSim: true, simMember: true, hasLive: true, ispOk: false }), 'none');
assert(html.includes('repairIspOnly'), 'auto-repair present');
// isp-only: ISP route gone => none (never SIM); stale live list alone is not proof
assert.strictEqual(carryOf('isp', { ...base, hasLive: true, ispOk: false }), 'none');
assert.strictEqual(carryOf('isp', { ...base, hasLive: true }), 'isp');
assert.strictEqual(carryOf('isp', base), 'isp');
// sim: SIM present => sim, SIM gone (egress ISP) => isp fallback
assert.strictEqual(carryOf('sim', { ...base, simMember: true, simEgress: 'sim' }), 'sim');
assert.strictEqual(carryOf('sim', { ...base, simMember: true, simEgress: 'isp' }), 'isp');
assert.strictEqual(carryOf('sim', base), 'isp');
// allow before router installer: single carrying line, no fake both
assert.strictEqual(carryOf('allow', { ...base, linemodeLive: false }), 'isp');
assert.strictEqual(carryOf('allow', { ...base, ispOk: false }), 'sim');
assert.strictEqual(carryOf('allow', { ...base, ispOk: false, simOk: false }), 'none');

// --- Internet নেই badge + dedupe counts ---
const carryDead = eval('(' + extract('carryDead').replace(/^function carryDead/, 'function') + ')');
assert.strictEqual(carryDead('isp', true, false, true), true);   // ISP-only, ISP down
assert.strictEqual(carryDead('none', true, false, true), true);
assert.strictEqual(carryDead('both', true, false, true), false); // allow survives one down
assert.strictEqual(carryDead('isp', false, false, true), false); // offline: no badge
const lineCounts = eval('(' + extract('lineCounts').replace(/^function lineCounts/, 'function') + ')');
const counts = lineCounts([
  { act: 1, carry: 'both' }, { act: 1, carry: 'sim' }, { act: 1, carry: 'isp' },
  { act: 1, carry: 'none' }, { act: null, carry: 'isp' }]);
assert.deepStrictEqual(counts, { online: 4, allow: 1, sim: 1, isp: 1, none: 1 });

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
assert(html.includes("APP_VERSION='2.25'") && html.includes('APP_CODE=26'));
assert(html.includes('ISP+SIM allow') && html.includes('wanmode'));
assert(html.includes('SIM (ISP backup)') && !html.includes('SIM-only'), 'SIM-only renamed');
assert(html.includes('🔴 Internet নেই'));
assert(!/setMode\('[^']*','both'\)/.test(html) && !html.includes("mode==='both'"), 'no both mode write');
assert(!html.includes('SIM-এ দাও</button>`'), 'always-visible row removed');

console.log('user-card.test.js: all assertions passed');
