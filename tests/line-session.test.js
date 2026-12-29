// Line-session segment: time/usage reset when carrying line changes
// (SIM off -> ISP rescue, manual ISP/SIM, Allow leg both<->single).
// Extracts real functions from assets/index.html.
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync(__dirname + '/../assets/index.html', 'utf8');
function extract(name) {
  const i = html.indexOf('function ' + name + '(');
  assert(i >= 0, name + ' not found');
  let depth = 0; const j = html.indexOf('{', i);
  for (let k = j; k < html.length; k++) {
    if (html[k] === '{') depth++;
    if (html[k] === '}' && --depth === 0) return html.slice(i, k + 1);
  }
  throw new Error('unbalanced ' + name);
}
const ev = n => eval('(' + extract(n).replace(new RegExp('^function ' + n), 'function') + ')');
const parseDurSec = ev('parseDurSec'), fmtDurSec = ev('fmtDurSec');
const parseLineSess = ev('parseLineSess'), segmentCalc = ev('segmentCalc');

assert.strictEqual(parseDurSec('22h32m41s'), 22 * 3600 + 32 * 60 + 41);
assert.strictEqual(parseDurSec('2d14h'), 2 * 86400 + 14 * 3600);
assert.strictEqual(fmtDurSec(22 * 3600 + 32 * 60 + 41), '22h32m41s');
assert.strictEqual(fmtDurSec(312), '5m12s');

// router state v2 + old 6-field migration shape
const st = parseLineSess({ lineSess: [{ contents:
  'ppp|somon=isp,100000,1000,2000,10.10.10.252,80000,3000,4000,5000000,90000000,sim\n' +
  'ppp|tp=sim,90000,7000,8000,10.10.10.254,70000' }] });
assert.strictEqual(st['ppp|somon'].line, 'isp');
assert.strictEqual(st['ppp|somon'].baseSessDown, 90000000);
assert.strictEqual(st['ppp|tp'].old, true);
assert.strictEqual(st['ppp|tp'].baseSimDown, 8000);

// Screenshot case: connected 22h32m, raw session 24.53GB, but SIM
// router was turned off 5m ago and user rescued to ISP: segment is
// only the ISP part since then.
let seg = segmentCalc({ carry: 'isp', addr: '10.10.10.252',
  actUptimeSec: 22 * 3600 + 32 * 60, rawDown: 24530000000, rawUp: 2000000000,
  acct: { ispUp: 0, ispDown: 0, simUp: 0, simDown: 0 },
  routerSeg: { line: 'isp', since: 100000, addr: '10.10.10.252',
    baseIspUp: 0, baseIspDown: 0, baseSimUp: 0, baseSimDown: 0,
    baseSessUp: 1990000000, baseSessDown: 24400000000 },
  routerUptimeSec: 100300, local: null, nowMs: 1000000 });
assert.strictEqual(seg.secs, 300);
assert.strictEqual(seg.down, 130000000);
assert.strictEqual(seg.source, 'router');

// Shift just happened, router script has not recorded it yet:
// local tracker resets at first observation, then grows.
seg = segmentCalc({ carry: 'isp', addr: '10.10.10.252', actUptimeSec: 81000,
  rawDown: 24530000000, rawUp: 2000000000, acct: null,
  routerSeg: { line: 'sim', since: 20000, addr: '10.10.10.252' },
  routerUptimeSec: 100000, local: null, nowMs: 5000000 });
assert.strictEqual(seg.secs, 0); assert.strictEqual(seg.down, 0);
seg = segmentCalc({ carry: 'isp', addr: '10.10.10.252', actUptimeSec: 81060,
  rawDown: 24560000000, rawUp: 2001000000, acct: null,
  routerSeg: { line: 'sim', since: 20000, addr: '10.10.10.252' },
  routerUptimeSec: 100060, local: seg.local, nowMs: 5060000 });
assert.strictEqual(seg.secs, 60); assert.strictEqual(seg.down, 30000000);

// Allow both legs: total from session delta, split by acct legs.
seg = segmentCalc({ carry: 'both', addr: '10.10.10.252', actUptimeSec: 3600,
  rawDown: 1000000000, rawUp: 100000000,
  acct: { ispUp: 60000000, ispDown: 600000000, simUp: 40000000, simDown: 400000000 },
  routerSeg: { line: 'both', since: 50000, addr: '10.10.10.252',
    baseIspUp: 0, baseIspDown: 0, baseSimUp: 0, baseSimDown: 0,
    baseSessUp: 0, baseSessDown: 0 },
  routerUptimeSec: 53600, local: null, nowMs: 1 });
assert.strictEqual(seg.secs, 3600);
assert.strictEqual(seg.ispDown, 600000000);
assert.strictEqual(seg.simDown, 400000000);

// Allow leg lost (both -> isp) is a new segment via local tracker.
seg = segmentCalc({ carry: 'isp', addr: '10.10.10.252', actUptimeSec: 3660,
  rawDown: 1010000000, rawUp: 101000000, acct: null,
  routerSeg: { line: 'both', since: 50000, addr: '10.10.10.252' },
  routerUptimeSec: 53660, local: null, nowMs: 9000000 });
assert.strictEqual(seg.down, 0); assert.strictEqual(seg.secs, 0);

// Reconnect breaks local continuity (uptime goes backwards).
const L = { carry: 'isp', addr: '10.10.10.252', at: 9000000, actUp: 3660,
  baseDown: 1010000000, baseUp: 101000000 };
seg = segmentCalc({ carry: 'isp', addr: '10.10.10.252', actUptimeSec: 30,
  rawDown: 5000000, rawUp: 500000, acct: null, routerSeg: null,
  routerUptimeSec: 54000, local: L, nowMs: 9060000 });
assert.strictEqual(seg.down, 0); assert.strictEqual(seg.secs, 0);

// Old router row: acct delta, capped at raw session.
seg = segmentCalc({ carry: 'sim', addr: '10.10.10.254', actUptimeSec: 7200,
  rawDown: 900000000, rawUp: 90000000,
  acct: { ispUp: 0, ispDown: 0, simUp: 500000000, simDown: 5000000000 },
  routerSeg: st['ppp|tp'], routerUptimeSec: 93600, local: null, nowMs: 1 });
assert.strictEqual(seg.secs, 3600);
assert.strictEqual(seg.down, 900000000); // capped, never above raw

// App surfaces use segment, fetch shared router state.
assert(html.includes("cachedGet('lineSess','file?name=flash/owbot-linesess.txt'"));
assert(html.includes('dualSessHtml(u.connSecs'));
assert(html.includes('hsSeg.secs,hsSeg.down,hsSeg.up'));
console.log('line-session.test.js OK');

// Dual session: connected total + line segment both shown.
const dualSessHtml = (()=>{ const fmtBytes=v=>Math.round(v/1e6)+' MB';
  return eval('(' + extract('dualSessHtml').replace(/^function dualSessHtml/,'function') + ')'); })();
const dh = dualSessHtml(22*3600+32*60, 5240000000, 510000000, 'sim', 720, 820000000, 84000000);
assert(dh.includes('🔗 Router connected 22h32m0s'));
assert(dh.includes('🟠 SIM session 12m0s'));
assert(html.includes('dualSessHtml(u.connSecs,u.rawSessDown'));
console.log('dual-session OK');
