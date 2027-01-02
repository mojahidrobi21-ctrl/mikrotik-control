const fs=require('fs'),assert=require('assert');
const s=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
const java=fs.readFileSync(__dirname+'/../android/src/com/mojahid/mikrotikcontrol/MainActivity.java','utf8');
const man=fs.readFileSync(__dirname+'/../android/AndroidManifest.xml','utf8');
// instant enter + cached first paint (password never snapshotted)
assert(s.includes('function doLogin()')&&!s.includes("await api('GET','system/resource');saveProfile();enter()"),'no sequential login wait');
assert(s.includes('snapLoad()')&&s.includes("k==='password'?undefined:v"),'snapshot paint, no password');
assert(s.includes('আগের data · live আসছে'),'stale labelled');
// core awaited, slow extras deferred; no 1s rate wait before paint
assert(s.includes('Promise.allSettled(defer)'),'deferred extras');
assert(!s.includes('await new Promise(r=>setTimeout(r,1000))'),'no 1s paint wait');
assert(s.includes("setTimeout(()=>{pingLines();checkUpdate(false)},2500)"),'ping/update deferred');
// hotspot without internet: router calls bound to WiFi network
assert(java.includes('TRANSPORT_WIFI')&&java.includes('n.openConnection'),'wifi-bound router calls');
assert(man.includes('ACCESS_NETWORK_STATE'),'network state permission');
assert(s.includes("APP_VERSION='2.62'")&&s.includes('APP_CODE=63'),'v2.58');
console.log('fast-load ok');
