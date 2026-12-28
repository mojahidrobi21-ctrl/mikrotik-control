const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
const demo=fs.readFileSync(__dirname+'/../../openwrt-control-10-demos/demo.html','utf8');
const names=['Aurora Glass','Ivory Gold','Neon Terminal','Sunset Royal','Ocean Clean','Violet Gaming','Forest Earth','Crimson Sport','Mono Editorial','Pastel Clay'];
const ids=['aurora','ivory','neon','sunset','ocean','violet','forest','crimson','mono','clay'];
names.forEach((n,i)=>{
  assert(demo.includes(n),'demo theme '+(i+1)+' '+n);
  assert(html.includes("'"+(i+1)+'. '+n+"'"),'app picker theme '+(i+1));
  assert(html.includes('body[data-theme='+ids[i]+']{--bg:'),'app palette '+ids[i]);
  assert(html.includes('body[data-theme='+ids[i]+'] .nav'),'app nav layout '+ids[i]);
  assert(html.includes('body[data-theme='+ids[i]+'] #login')||html.includes('body[data-theme='+ids[i]+'] .login'),'login layout '+ids[i]);
});
const finalCss=html.slice(html.indexOf('v2.43 FINAL'));assert.strictEqual((finalCss.match(/body\[data-theme=(aurora|ivory|neon|sunset|ocean|violet|forest|crimson|mono|clay)\]\{--bg:/g)||[]).length,10,'exact 10 demo palettes');
// Full-layout proof: distinct nav + section order/card arrangement, not color only.
[
 'body[data-theme=aurora] .nav{left:16px;right:16px;bottom:16px;border-radius:26px',
 'body[data-theme=ivory] .nav{top:0;bottom:auto',
 'body[data-theme=neon] .nav{left:auto;right:10px;top:50%',
 'body[data-theme=sunset] .nav{left:16px;right:16px;bottom:16px;border-radius:999px',
 'body[data-theme=ocean] .homeLines{order:1}',
 'body[data-theme=violet] #users,body[data-theme=violet] #allUsers',
 'body[data-theme=forest] .panel{border-radius:17px 36px 17px 36px',
 'body[data-theme=crimson] .panel{border-left:7px solid #dc2626',
 'body[data-theme=mono] .panel{border:2px solid #111;box-shadow:5px 5px 0 #111',
 'body[data-theme=clay] .homeUsers{order:2}',
 "localStorage.setItem('mcTheme',n)","localStorage.getItem('mcTheme')",'id="themeGrid"',
 "sapphire:'neon'","rgb:'clay'"
].forEach(x=>assert(html.includes(x),'missing layout marker: '+x));
// Settings + update check + live 1s
['id="setUpdStatus"','↻ Update check করো','id="setAnim"','id="setCompact"','id="setLarge"','id="setAutoUpdate"','id="setConfirm"',
 "localStorage.setItem('mcSettings'","S.timer=setInterval(refresh,1000)"].forEach(x=>assert(html.includes(x),'missing settings/live: '+x));
assert(!html.includes('setInterval(refresh,2500)'),'live refresh must be 1s');
assert(html.includes("APP_VERSION='2.43'")&&html.includes('APP_CODE=44'));
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,'2.42','not published until Allow');
['id="loginThemePicker"','id="loginThemeName"','class="loginHero"','class="panel loginPanel loginForm"','id="profilesPanel"','id="addr" value="10.10.10.1"','id="user" value="mojahid"','id="pass" type="password"','onclick="doLogin()"','onclick="demo()"','onclick="checkUpdate(true)"','connectProfile(${i})','delProfile(${i})','Bridge.saveSecret','Bridge.loadSecret'].forEach(x=>assert(html.includes(x),'login preserved: '+x));
console.log('themes.test.js PASS: exact 10 demos Theme1-10, full layouts, themed login, settings, live 1s, unpublished');
