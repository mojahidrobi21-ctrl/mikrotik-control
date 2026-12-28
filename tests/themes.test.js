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
assert(html.includes("APP_VERSION='2.46'")&&html.includes('APP_CODE=47'));
['class="statusbar"','class="batt"','dpClock','THEME ${n}','DEMO_SUBS','9:41'].forEach(x=>assert(!html.includes(x),'unwanted demo decoration removed: '+x));
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,'2.44','not published until Allow');
['id="loginThemePicker"','id="loginThemeName"','class="loginHero"','class="panel loginPanel loginForm"','id="profilesPanel"','id="addr" value="10.10.10.1"','id="user" value="mojahid"','id="pass" type="password"','onclick="doLogin()"','onclick="demo()"','onclick="checkUpdate(true)"','connectProfile(${i})','delProfile(${i})','Bridge.saveSecret','Bridge.loadSecret'].forEach(x=>assert(html.includes(x),'login preserved: '+x));
['id="themeFab"','id="themeFabNum"','id="themeSheet"','id="quickThemeGrid"','function openThemeSheet()','function closeThemeSheet()',"onclick=\"openThemeSheet()\"","$('themeFab').style.display='inline-flex'",'Theme 1–10 · tap'].forEach(x=>assert(html.includes(x),'quick theme picker: '+x));
console.log('themes.test.js PASS: exact demo HTML/CSS ported (.dp scoped), 10 themes, real-data paint, settings, live 1s, unpublished');
