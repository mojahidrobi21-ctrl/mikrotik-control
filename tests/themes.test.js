const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
const demo=fs.readFileSync(__dirname+'/../../openwrt-control-best-10/demo.html','utf8');
const names=['Aurora Glass','Ivory Gold','Sunset Warm','Ocean Clean','Violet Gaming','Liquid Sapphire','Champagne Noir','Pearl Bento','Quantum Prism','RGB Overdrive'];
const ids=['aurora','ivory','sunset','ocean','violet','sapphire','champagne','pearl','prism','rgb'];
names.forEach((n,i)=>{
  assert(demo.includes((i+1)+'. '+n),'demo theme '+(i+1));
  assert(html.includes("'"+(i+1)+'. '+n+"'"),'app picker theme '+(i+1));
  assert(html.includes('body[data-theme='+ids[i]+']'),'app layout css '+ids[i]);
});
assert.strictEqual((html.match(/body\[data-theme=(aurora|ivory|sunset|ocean|violet|sapphire|champagne|pearl|prism|rgb)\]\{--bg:/g)||[]).length,10,'exact 10 theme palettes');
// Full-layout proof: distinct nav placement + section order/card arrangement, not color only.
[
 'body[data-theme=aurora] .nav{left:14px;right:14px',
 'body[data-theme=ivory] .homeUsers{order:1}',
 'body[data-theme=sunset] .nav{left:auto;right:10px;top:50%',
 'body[data-theme=ocean] .nav{left:14px;right:14px;top:12px',
 'body[data-theme=violet] #users,body[data-theme=violet] #allUsers',
 'body[data-theme=sapphire] #health{order:1}',
 'body[data-theme=champagne] .panel{border-radius:42px 42px 12px 12px}',
 'body[data-theme=pearl] #scr-home.on{display:grid;grid-template-columns:1fr 1fr',
 'body[data-theme=prism] #users,body[data-theme=prism] #allUsers',
 'body[data-theme=rgb] .nav{left:auto;right:0;top:0;bottom:0',
 "localStorage.setItem('mcTheme',n)",
 "localStorage.getItem('mcTheme')",
 'id="themeGrid"'
].forEach(x=>assert(html.includes(x),'missing layout marker: '+x));
assert(html.includes("APP_VERSION='2.42'")&&html.includes('APP_CODE=43'));
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,'2.39','not published until Allow');
// v2.42 login follows selected theme with distinct layout per theme; saved login preserved.
ids.forEach(id=>assert(html.includes('body[data-theme='+id+'] #login')||html.includes('body[data-theme='+id+'] .login'),'login layout '+id));
['id="loginThemePicker"','id="loginThemeName"','class="loginHero"','class="panel loginPanel loginForm"','id="profilesPanel"','id="addr" value="10.10.10.1"','id="user" value="mojahid"','id="pass" type="password"','onclick="doLogin()"','onclick="demo()"','onclick="checkUpdate(true)"','connectProfile(${i})','delProfile(${i})','Bridge.saveSecret','Bridge.loadSecret'].forEach(x=>assert(html.includes(x),'login preserved: '+x));
console.log('themes.test.js PASS: exact Best-10, full layouts, themed login, saved picker/login, unpublished');
