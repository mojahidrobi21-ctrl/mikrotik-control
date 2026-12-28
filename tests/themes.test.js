const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
const demo=fs.readFileSync(__dirname+'/../../openwrt-control-10-demos/demo.html','utf8');
const names=['Aurora Glass','Ivory Gold','Neon Terminal','Sunset Royal','Ocean Clean','Violet Gaming','Forest Earth','Crimson Sport','Mono Editorial','Pastel Clay'];
const ids=['aurora','ivory','neon','sunset','ocean','violet','forest','crimson','mono','clay'];
names.forEach((n,i)=>{
  assert(demo.includes(n),'demo theme '+(i+1)+' '+n);
  assert(html.includes("'"+(i+1)+'. '+n+"'"),'app picker theme '+(i+1));
  // exact demo CSS ported, scoped under .dp
  assert(html.includes('.dp.d'+(i+1)+'{'),'demo css .d'+(i+1));
});
// demo CSS verbatim markers (scoped)
['/*DEMO-PORT-CSS-START*/','.dp .hero{','.dp .st,.dp .panel{','.dp .u{','.dp .quick button{','.dp .nav{',
 '.dp.d2 .nav{top:112px','.dp.d3 .nav{left:auto;right:10px;top:270px','.dp.d4 .donut{','.dp.d6 .gauge{',
 '.dp.d8 .rings{','.dp.d9 .dots{','.dp.d10 .nav{'].forEach(x=>assert(html.includes(x),'demo css marker: '+x));
// demo markup ported + real data wiring
['id="demoHome"','function renderHome()','function paintDemo(','function paintGraph(','DEMO_GRAPHS','DEMO_ICONS',
'class="hero"','class="status"','PPPoE Users','Line বাছো','paintDemo({users,counts,poe',
 "class=\"u${isOpen?' open':''}\"",'· Set ${fmtKBs(cap)}','↓ LIVE',"'Session '+fmtBytes(u.sessDown+u.sessUp)",
 "w.className='wrap dp phone d'+THEME_IDX[n]"].forEach(x=>assert(html.includes(x),'demo port wiring: '+x));
// graph variants per theme
const graphs=JSON.parse(html.match(/const DEMO_GRAPHS=(\[.*?\]);\nconst DEMO_ICONS/s)[1]);
assert.strictEqual(graphs.length,10,'10 graph templates');
assert(graphs[1].includes('class="bars"')&&graphs[3].includes('class="donut"')&&graphs[5].includes('class="gauge"')&&graphs[7].includes('class="rings"')&&graphs[8].includes('class="dots"'),'graph variants');
// settings + update check + live 1s preserved
['id="setUpdStatus"','↻ Update check করো','id="setAnim"','id="setCompact"','id="setLarge"','id="setAutoUpdate"','id="setConfirm"',
 "localStorage.setItem('mcSettings'","S.timer=setInterval(refresh,1000)"].forEach(x=>assert(html.includes(x),'missing settings/live: '+x));
assert(!html.includes('setInterval(refresh,2500)'),'live refresh must be 1s');
assert(html.includes("APP_VERSION='2.49'")&&html.includes('APP_CODE=50'));
['class="statusbar"','class="batt"','dpClock','THEME ${n}','DEMO_SUBS','9:41'].forEach(x=>assert(!html.includes(x),'unwanted demo decoration removed: '+x));
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,'2.47','v2.49 not published until Allow');
['id="loginThemePicker"','id="loginThemeName"','class="loginHero"','class="panel loginPanel loginForm"','id="profilesPanel"','id="addr" value="10.10.10.1"','id="user" value="mojahid"','id="pass" type="password"','onclick="doLogin()"','onclick="demo()"','onclick="checkUpdate(true)"','connectProfile(${i})','delProfile(${i})','Bridge.saveSecret','Bridge.loadSecret'].forEach(x=>assert(html.includes(x),'login preserved: '+x));
['id="themeFab"','id="themeFabNum"','id="themeSheet"','id="quickThemeGrid"','function openThemeSheet()','function closeThemeSheet()',"onclick=\"openThemeSheet()\"","$('themeFab').style.display='inline-flex'",'Theme 1–10 · tap'].forEach(x=>assert(html.includes(x),'quick theme picker: '+x));
// v2.48 approved demo: ISP+SIM total, POE running-session small lines, bottom 5 tabs all themes
['id="heroTotal"','id="ispSess"','id="simSess"','ISP+SIM মোট ↓','function sessionTotals(','sess:sessionTotals(users)',
 '.dp .mini{font-size:11px','.dp.d2,.dp.d7,.dp.d9{padding-top:18px}',
 '.dp.d3 .nav span em{display:block}','<em>Home</em>','<em>Users</em>','<em>Hotspot</em>','<em>Reports</em>','<em>Settings</em>',
 "data-scr=\"more\" onclick=\"go('more',this)\""].forEach(x=>assert(html.includes(x),'v2.48 approved demo: '+x));
assert(html.indexOf('.dp.d2 .nav{top:112px')<html.indexOf('tab/section nav always at bottom'),'bottom-nav override must come after theme nav');
// running-session sums reconcile with demo example (ISP 1277/127.2, SIM 356/40 MB)
const sessSrc=html.match(/function sessionTotals\(users\)\{[\s\S]*?\n return t\}/)[0];
const sessionTotals=eval('('+sessSrc.replace('function sessionTotals','function')+')');
const demoUsers=[['isp',820,84],['isp',310,28],['isp',130,14],['isp',17,1.2],['sim',356,40]]
 .map(a=>({act:{},carry:a[0],sessDown:a[1]*1e6,sessUp:a[2]*1e6,rateIsp:[0,0],rateSim:[0,0]}));
const st=sessionTotals(demoUsers);
assert.strictEqual(Math.round(st.isp.down/1e6),1277);assert.strictEqual(Math.round(st.isp.up/1e5)/10,127.2);
assert.strictEqual(Math.round(st.sim.down/1e6),356);assert.strictEqual(Math.round(st.sim.up/1e6),40);
['.spDn{color:#0ea5e9','.spUp{color:#f97316','.spTot{color:#a855f7','class="spDn">↓','class="spUp">↑','class="spTot">মোট'].forEach(x=>assert(html.includes(x),'speed colour: '+x));
// v2.48 graph + hero actual ISP+SIM total
['ISP+SIM · LIVE',"$('heroMbps').textContent=(tDn/1000).toFixed(1)","const tDn=(p.iDn||0)+(p.sDn||0),tUp=(p.iUp||0)+(p.sUp||0)",
 'S.histSim.push(sDn);S.histIsp.push(iDn)','S.cacheAt.allIfaces','cacheStale.allIfaces',
 "legend.innerHTML='<i class=\"b\"></i>ISP ↓'",'৩০s আগে','Mbps · ISP+SIM মোট'].forEach(x=>assert(html.includes(x),'v2.48 graph/total: '+x));
assert(!html.includes('S.histSim.push(sDown)'),'graph must not mix upload into download');
console.log('themes.test.js PASS: exact demo HTML/CSS ported (.dp scoped), 10 themes, real-data paint, settings, live 1s, unpublished');
