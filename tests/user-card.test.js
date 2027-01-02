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
assert.strictEqual(hsModeOf({ comment: '' }), 'isp');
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
assert.strictEqual(carryOf('isp', { ...base, liveSim: true, simMember: true, hasLive: true }), 'isp'); // ISP-only NEVER SIM (owner 2026-12-28)
assert.strictEqual(carryOf('isp', { ...base, liveSim: true, simMember: true, hasLive: true, ispOk: false }), 'isp');
assert.strictEqual(carryOf('isp', { ...base, mainEgress: 'sim' }), 'isp');
assert.strictEqual(carryOf('isp', { ...base, liveIsp: true, hasLive: true }), 'isp');
assert(!html.includes('await repairLineModes'), 'v2.32 refresh read-only, no auto-repair');
assert(html.includes('<title>OpenWRT Control</title>') && !html.includes('MikroTik Control'), 'app name OpenWRT Control');
assert(html.includes('ISP+SIM Allow'), 'v2.34 allow button');
// isp-only: ISP route gone/unknown still carries on ISP (never SIM,
 // never 'none'); Internet নেই comes only from ping via carryDead
assert.strictEqual(carryOf('isp', { ...base, hasLive: true, ispOk: false }), 'isp');
assert.strictEqual(carryOf('isp', { ...base, hasLive: true }), 'isp');
assert.strictEqual(carryOf('isp', base), 'isp');
// sim: SIM present => sim, SIM gone (egress ISP) => isp fallback
assert.strictEqual(carryOf('sim', { ...base, simMember: true, simEgress: 'sim' }), 'sim');
assert.strictEqual(carryOf('sim', { ...base, simMember: true, simEgress: 'isp' }), 'isp');
assert.strictEqual(carryOf('sim', base), 'sim'); // SIM user stays SIM; rescue only when egress proves ISP
// allow before router installer: single carrying line, no fake both
assert.strictEqual(carryOf('allow', { ...base, linemodeLive: false }), 'isp');
assert.strictEqual(carryOf('allow', { ...base, ispOk: false }), 'both');
assert.strictEqual(carryOf('allow', { ...base, ispOk: false, simOk: false }), 'both');

// --- Internet নেই badge + dedupe counts ---
const carryDead = eval('(' + extract('carryDead').replace(/^function carryDead/, 'function') + ')');
assert.strictEqual(carryDead('isp', true, false, true), true);   // ISP-only, ISP down
assert.strictEqual(carryDead('none', true, false, true), false); // legacy none + SIM alive != dead
assert.strictEqual(carryDead('none', true, false, false), true);
assert.strictEqual(carryDead('both', true, false, true), false); // allow survives one down
assert.strictEqual(carryDead('isp', false, false, true), false); // offline: no badge
const lineCounts = eval('(' + extract('lineCounts').replace(/^function lineCounts/, 'function') + ')');
const counts = lineCounts([
  { act: 1, carry: 'both' }, { act: 1, carry: 'sim' }, { act: 1, carry: 'isp' },
  { act: 1, carry: 'none' }, { act: null, carry: 'isp' }]);
assert.deepStrictEqual(counts, { online: 4, allow: 1, sim: 2, isp: 2, none: 1 }); // allow counts on both lines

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
assert(html.includes("APP_VERSION='2.62'") && html.includes('APP_CODE=63'));
assert(html.includes('<title>OpenWRT Control</title>') && !html.includes('MikroTik Control'), 'app name OpenWRT Control');
assert(html.includes('ISP+SIM Allow') && html.includes('wanmode'), 'v2.34 allow restored');
assert(html.includes('SIM-only') && html.includes('ISP-only'), 'v2.34 mode labels');
assert(html.includes('🔴 Internet নেই'));
assert(!/setMode\('[^']*','both'\)/.test(html) && !html.includes("mode==='both'"), 'no both mode write');
assert(!html.includes('SIM-এ দাও</button>`'), 'always-visible row removed');

// --- regression: screenshot 2026-12-28 02:08 ---
// ISP ping 6ms + SIM ping 58ms (internet আছে), ISP traffic flowing,
// 5 PPPoE online, but route reply empty => cards said Internet নেই
// and both lines showed 0 users. That state must now show ISP + 5.
const routeEgress = eval('(' + extract('routeEgress').replace(/^function routeEgress/, 'function') + ')');
const mergeRoutes = eval('(' + extract('mergeRoutes').replace(/^function mergeRoutes/, 'function') + ')');
assert.strictEqual(routeEgress([], 'main'), null); // unknown, not dead
assert.strictEqual(routeEgress([{ 'dst-address': '0.0.0.0/0', gateway: '192.168.1.1', active: 'true' }], 'main'), 'isp');
assert.strictEqual(routeEgress([{ 'dst-address': '0.0.0.0/0', gateway: 'ether1', active: true }], 'main'), 'isp');
assert.strictEqual(routeEgress([{ 'dst-address': '0.0.0.0/0', 'immediate-gw': '192.168.0.1%ether2', active: 'true', 'routing-table': 'ow-sim' }], 'ow-sim'), 'sim');
assert.strictEqual(routeEgress([{ 'dst-address': '0.0.0.0/0', gateway: '192.168.1.1', active: 'false' }], 'main'), null);
assert.strictEqual(mergeRoutes({ defaultRoutes: [], routes: [{ x: 1 }] }).length, 1); // empty filter reply hides nothing
assert(html.includes("encodeURIComponent('0.0.0.0/0')"), 'route query encoded');
{
  const shot = ['liton', 'tp', 'somon', 'abulhosen', 'Ripon'].map(name => ({
    name, act: 1,
    carry: carryOf('isp', { act: true, liveIsp: false, liveSim: false, hasLive: false,
      linemodeLive: false, simMember: false, simEgress: routeEgress([], 'ow-sim'),
      ispOk: routeEgress([], 'main') === 'isp', simOk: false }),
  }));
  assert(shot.every(u => u.carry === 'isp'), 'screenshot users carry ISP, not none');
  assert.deepStrictEqual(lineCounts(shot), { online: 5, allow: 0, sim: 0, isp: 5, none: 0 });
  // ping ok (6ms/58ms) => no Internet নেই badge; traffic also proves it
  assert.strictEqual(carryDead('isp', true, true, true, 72), false);
  assert.strictEqual(carryDead('isp', true, false, true, 800), false); // user traffic proof
  assert.strictEqual(carryDead('isp', true, false, true, 0), true);    // truly dead ISP still badges
  assert.strictEqual(carryDead('both', true, false, false, 0), true);
}

console.log('user-card.test.js: all assertions passed');

// --- regression: screenshot 2026-12-28 10:03 live traffic 0 ---
// Phone status 3.32 MB/s, 5 PPPoE online on SIM, ISP 0 users, but app
// Live traffic 0.0 KB/s, abulhosen/litton 0.0 KB/s, session total 0 B
// after Refresh. Queue rate/bytes were 0; interface counters are truth.
const ifaceBytes = eval('(' + extract('ifaceBytes').replace(/^function ifaceBytes/, 'function') + ')');
const counterRate = eval('(' + extract('counterRate').replace(/^function counterRate/, 'function') + ')');
const trafficModel = eval('(' + extract('trafficModel').replace(/^function trafficModel/, 'function') + ')');
const profileCap = eval('(' + extract('profileCap').replace(/^function profileCap/, 'function') + ')');
assert.deepStrictEqual(ifaceBytes({ 'rx-byte': '123', 'tx-byte': '456' }), { rx: 123, tx: 456 });
assert.deepStrictEqual(ifaceBytes({ 'rx-bytes': '7', 'tx-bytes': '8' }), { rx: 7, tx: 8 });
assert.strictEqual(ifaceBytes({ name: 'ether1' }), null);
assert.deepStrictEqual(profileCap('ISP-1000KB-s'), [8000, 8000]);
assert.deepStrictEqual(profileCap('SIM-Up625-Down1250KB-s'), [5000, 10000]);
assert(html.includes("cachedGet('allIfaces','interface',[])"), 'fast refresh fetches interface counters');
assert(!html.includes("e1['rx-bytes']") && !html.includes("e2['rx-bytes']"), 'ether counters singular rx-byte');
{
  const names = ['abulhosen', 'liton', 'tp', 'somon', 'Ripon'];
  const t0 = 1000000, t1 = t0 + 2500; // 2.5s refresh
  // abulhosen pulls 3.32 MB/s down = 8.3 MB in 2.5s, 0.25 MB up
  const mk = (downMB, upMB) => names.map((name, i) => ({
    name: '<pppoe-' + name + '>', running: 'true',
    'rx-byte': String(1000000 + i * 1000 + (i === 0 ? upMB * 1e6 : 0)),
    'tx-byte': String(50000000 + i * 1000 + (i === 0 ? downMB * 1e6 : 0)),
  }));
  const d0 = { active: names.map(name => ({ name, address: '10.10.10.25' + names.indexOf(name), uptime: '19m25s' })),
    allIfaces: [{ name: 'ether1', 'rx-byte': '100000000', 'tx-byte': '10000000' },
      { name: 'ether2', 'rx-byte': '200000000', 'tx-byte': '20000000' }, ...mk(0, 0)] };
  const m0 = trafficModel(d0, {}, t0);
  assert.strictEqual(m0.hasRate, false); // first sample: session known, rate not yet
  assert(m0.users.abulhosen.sessDown > 0 && m0.users.abulhosen.sessUp > 0, 'session total not 0 B');
  const d1 = JSON.parse(JSON.stringify(d0));
  d1.allIfaces = [{ name: 'ether1', 'rx-byte': '100012500', 'tx-byte': '10006250' },
    { name: 'ether2', 'rx-byte': '208300000', 'tx-byte': '20250000' }, ...mk(8.3, 0.25)];
  const m1 = trafficModel(d1, m0.next, t1);
  assert.strictEqual(m1.hasRate, true);
  // 8.3 MB / 2.5 s = 3.32 MB/s = 26560 kbit/s download for abulhosen
  assert(Math.abs(m1.users.abulhosen.down - 26560) < 1, 'abulhosen live down ' + m1.users.abulhosen.down);
  assert(Math.abs(m1.users.abulhosen.up - 800) < 1);
  assert(m1.lines.sim.total > 26000, 'SIM line traffic not 0: ' + m1.lines.sim.total);
  assert(m1.lines.isp.total < 100, 'ISP line near 0 as screenshot: ' + m1.lines.isp.total);
  // counter reset / reconnect: no fake spike, session from new counter
  const d2 = JSON.parse(JSON.stringify(d1));
  d2.allIfaces = d2.allIfaces.map(x => x.name.includes('abulhosen') ? { ...x, 'rx-byte': '5000', 'tx-byte': '9000' } : x);
  const m2 = trafficModel(d2, m1.next, t1 + 2500);
  assert.strictEqual(m2.users.abulhosen.down, null);
  assert.strictEqual(m2.users.abulhosen.sessDown, 9000);
  // stale live SIM list must not override ow-sim egress via ISP
  assert.strictEqual(carryOf('sim', { ...base, liveSim: true, hasLive: true, simMember: true, simEgress: 'isp' }), 'isp');
  assert.strictEqual(carryOf('sim', { ...base, liveIsp: true, hasLive: true, simMember: true, simEgress: 'sim' }), 'sim');
}
console.log('live-traffic regression passed');

// --- regression: video 2026-12-28 10:38 ISP graph/card 0 ---
// somon ISP-only pulling 1,191 KB/s down / 52.9 up, 4 SIM users,
// but ISP POE1 card/graph 0.0 and SIM POE2 graph 1,658 KB/s (all
// users), SIM card big number 89.7 KB/s (upload, down/up swapped).
const lineTraffic = eval('(' + extract('lineTraffic').replace(/^function lineTraffic/, 'function') + ')');
{
  // ether orientation: rx=download. ether2 rx +1,568.3 KB/s worth,
  // tx +89.7 KB/s worth in 2.5s; ether1 ~0. Lines down must be rx.
  const t0 = 2000000, t1 = t0 + 2500;
  const d0 = { active: [{ name: 'somon', address: '10.10.10.252', uptime: '54m' }],
    allIfaces: [{ name: 'ether1', 'rx-byte': '14000000000', 'tx-byte': '1000000000' },
      { name: 'ether2', 'rx-byte': '30000000000', 'tx-byte': '3000000000' },
      { name: '<pppoe-somon>', 'rx-byte': '97800000', 'tx-byte': '1650000000' }] };
  const m0 = trafficModel(d0, {}, t0);
  const d1 = JSON.parse(JSON.stringify(d0));
  d1.allIfaces[0]['rx-byte'] = String(14000000000 + 625);        // ether1 ~0.2 KB/s
  d1.allIfaces[0]['tx-byte'] = String(1000000000 + 250);
  d1.allIfaces[1]['rx-byte'] = String(30000000000 + 1568300 * 2.5); // SIM ether counted all down
  d1.allIfaces[1]['tx-byte'] = String(3000000000 + 89700 * 2.5);    // upload 89.7 KB/s
  d1.allIfaces[2]['rx-byte'] = String(97800000 + 52900 * 2.5);      // somon up 52.9 KB/s
  d1.allIfaces[2]['tx-byte'] = String(1650000000 + 1191000 * 2.5);  // somon down 1,191 KB/s
  const m1 = trafficModel(d1, m0.next, t1);
  // down/up not swapped: SIM line down is rx rate, up is tx rate
  assert(Math.abs(m1.lines.sim.down - 1568.3 * 8) < 8, 'sim down=rx ' + m1.lines.sim.down);
  assert(Math.abs(m1.lines.sim.up - 89.7 * 8) < 8, 'sim up=tx ' + m1.lines.sim.up);
  assert(Math.abs(m1.users.somon.down - 1191 * 8) < 8, 'somon down ' + m1.users.somon.down);
  // legs: ISP = somon 1191+52.9 KB/s, SIM users = rest ~414 KB/s
  const legs = { isp: (1191 + 52.9) * 8, ispDown: 1191 * 8,
    sim: 414 * 8, simDown: 377.3 * 8 };
  const lt = lineTraffic({ sim: m1.lines.sim.total, isp: m1.lines.isp.total,
    simDown: m1.lines.sim.down, ispDown: m1.lines.isp.down }, legs);
  assert.strictEqual(lt.misrouted, 'isp-on-sim');
  assert(Math.abs(lt.ispDown / 8 - 1191) < 1, 'ISP card down shows somon: ' + lt.ispDown / 8);
  assert(Math.abs(lt.isp / 8 - 1243.9) < 1, 'ISP graph not 0: ' + lt.isp / 8);
  assert(Math.abs(lt.sim / 8 - 414) < 2, 'SIM graph only SIM users: ' + lt.sim / 8);
  assert(Math.abs((lt.sim + lt.isp) / 8 - 1657.9) < 2, 'total preserved, no double count');
  // normal state: ether and legs agree => ether totals kept (hotspot incl.)
  const ok = lineTraffic({ sim: 500 * 8, isp: 1300 * 8, simDown: 450 * 8, ispDown: 1200 * 8 },
    { sim: 414 * 8, simDown: 377 * 8, isp: 1244 * 8, ispDown: 1191 * 8 });
  assert.strictEqual(ok.misrouted, null);
  assert.strictEqual(ok.isp, 1300 * 8); assert.strictEqual(ok.simDown, 450 * 8);
  // mirror: SIM legs counted on ISP ether
  const mir = lineTraffic({ sim: 0, isp: 1658 * 8, simDown: 0, ispDown: 1568 * 8 }, legs);
  assert.strictEqual(mir.misrouted, 'sim-on-isp');
  assert(Math.abs(mir.sim / 8 - 414) < 1 && Math.abs(mir.isp / 8 - 1244) < 2);
  // idle ISP (no ISP legs) stays 0, no false misroute
  const idle = lineTraffic({ sim: 414 * 8, isp: 0, simDown: 377 * 8, ispDown: 0 },
    { sim: 414 * 8, simDown: 377 * 8, isp: 0, ispDown: 0 });
  assert.strictEqual(idle.misrouted, null); assert.strictEqual(idle.isp, 0);
}
console.log('isp-graph attribution regression passed');
// v2.33 ISP-present-but-SIM-carrying restore: banner + gated mass move
{
  assert(html.includes('সবাইকে ISP-তে দাও'), 'restore button present');
  assert(html.includes('const showRestore=false'), 'no mass-move banner: manual SIM users stay');
  assert(html.includes("const ms=await pingOne('ether1')"), 're-proves ISP before moving');
  assert(html.includes('কাউকে সরানো হয়নি'), 'aborts when ISP not proven');
  assert(html.includes("modeComment(u.comment,'isp',u)"), 'mode token set ISP, speed tokens preserved');
  console.log('isp-restore regression passed');
}

// --- v2.37 live speed queue-only (400 cap must never show 1050 spike) ---
assert(!html.includes('Math.max(qRate'), 'live speed must not max(queue, interface model)');
assert(html.includes('const rate=qRate;'), 'live speed must be queue rate only');
