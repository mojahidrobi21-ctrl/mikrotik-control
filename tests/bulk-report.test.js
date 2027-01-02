const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
// v2.49 Telegram parity bulk line/speed UI
['id="bulkList"','সবাইকে একসাথে Line / Speed',"onclick=\"bulkLine('isp')\"","onclick=\"bulkLine('sim')\"",
 "onclick=\"bulkLine('allow')\"",'onclick="bulkSpeed()"','onclick="bulkSelectAll()"','onclick="bulkClear()"',
 'function bulkUsers()','function renderBulk()','async function bulkLine(mode)','async function bulkSpeed()',
 'async function applyPppSpeedBulk(','async function applyHsSpeedBulk('].forEach(x=>
 assert(html.includes(x),'bulk parity: '+x));
// same storage/scripts as single-user + Telegram (same-to-same)
['modeComment(x.u.comment,mode,x.u)','hsModeComment(x.u.comment,mode,x.u)',
 'owbot-wan','owbot-hsline','owbot-wanmode','respeed-all'].forEach(x=>
 assert(html.includes(x),'bulk same-to-same: '+x));
// 0/8 allow bug: bulkLine must restore mode tokens after owbot-wan rewrite,
// before respeed-all applies them
const bulkFn=html.match(/async function bulkLine\(mode\)[\s\S]*?async function applyPppSpeedBulk/)[0];
assert(bulkFn.indexOf('restore exact mode tokens')>bulkFn.indexOf('owbot-wan'),'bulk restore after wan exec');
assert(bulkFn.indexOf('restore exact mode tokens')<bulkFn.indexOf('respeed-all'),'bulk restore before respeed');
assert((bulkFn.match(/modeComment\(x\.u\.comment,mode,x\.u\)/g)||[]).length>=2,'bulk patches comment twice (set + restore)');
// confirm with names + readback verify count/fail names
assert(html.includes("sel.map(x=>(x.kind==='p'?'👤 ':'📶 ')+x.name).join(', ')"),'bulk confirm lists names');
assert(html.includes("জন এখন '+label+' ✓")&&html.includes("হয়নি: '+bad.join(', ')"),'bulk verify report');
// bulk speed scope choices + exact KB/s parse
['শুধু ISP speed','শুধু SIM speed','দুটো line-এর speed','parseSpeedKB(v)'].forEach(x=>
 assert(html.includes(x),'bulk speed: '+x));
// Reports relaxed: snapshot freeze + manual refresh only
['Reports — relaxed','id="reportRefreshBtn"','onclick="reportRefresh()"','id="reportAt"',
 'function writeReportCache()','async function reportRefresh()','S.reportFrozen=true',
 'if(!S.reportFrozen)writeReportCache()','S.reportCache={poe:_poeHtml'].forEach(x=>
 assert(html.includes(x),'reports relaxed: '+x));
assert(!html.includes("setHTML('poeReport',["),'report DOM must not repaint every refresh');
assert(!html.includes("setHTML('report',users.map"),'user report must not repaint every refresh');
// v2.48 graph/total fix preserved
['ISP+SIM · LIVE','S.histSim.push(sDn);S.histIsp.push(iDn)','Mbps · ISP+SIM মোট'].forEach(x=>
 assert(html.includes(x),'v2.48 fix preserved: '+x));
assert(html.includes("APP_VERSION='2.63'")&&html.includes('APP_CODE=64'));
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,"2.62",'v2.52 published after Allow');
console.log('bulk-report.test.js PASS: bulk line/speed parity, reports relaxed, unpublished');
// simulation: selection + report freeze behaviour
const vm=require('vm');
const src=html.match(/function writeReportCache\(\)[\s\S]*?function bulkSelected\(\)\{[^}]*\}/)[0];
const els={};const ctx={console,
 S:{users:[{name:'abulhosen',comment:';wanmode=isp'},{name:'somon',comment:';wanmode=allow'}],
    data:{hsUsers:[{'.id':'*1',name:'Hamza',comment:'owbot;wanmode=sim'},{'.id':'*2',name:'default-trial',comment:''}]},
    bulkSel:{},reportFrozen:true,reportCache:{poe:'P1',report:'R1',alerts:'A1',at:new Date()}},
 $:id=>els[id]||(els[id]={textContent:'',_h:''}),
 setHTML:(id,v)=>{els[id]=els[id]||{};els[id]._h=v},
 esc:s=>String(s),wanMode:u=>(u.comment.match(/wanmode=(\w+)/)||[])[1]||'isp',
 hsMode:u=>(u.comment.match(/wanmode=(\w+)/)||[])[1]||'isp',
 modeLabel:m=>m.toUpperCase()};
vm.createContext(ctx);vm.runInContext(src,ctx);
assert.strictEqual(ctx.bulkUsers().length,3,'bulk list = 2 PPPoE + 1 hotspot (trial excluded)');
ctx.bulkSelectAll();assert.strictEqual(ctx.bulkSelected().length,3);
ctx.bulkClear();ctx.bulkToggle('p:somon',true);
assert.deepStrictEqual(ctx.bulkSelected().map(x=>x.name),['somon']);
// frozen: cache updates in background, DOM snapshot stays until manual write
ctx.writeReportCache();assert.strictEqual(els.poeReport._h,'P1');
ctx.S.reportCache={poe:'P2',report:'R2',alerts:'A2',at:new Date()};
assert.strictEqual(els.poeReport._h,'P1','frozen report DOM unchanged');
ctx.writeReportCache();assert.strictEqual(els.poeReport._h,'P2','manual refresh writes new snapshot');
console.log('bulk-report simulation PASS: selection, trial excluded, report freeze');
