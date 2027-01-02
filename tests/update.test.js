const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
const java=fs.readFileSync(__dirname+'/../android/src/com/mojahid/mikrotikcontrol/MainActivity.java','utf8');
const manifest=fs.readFileSync(__dirname+'/../android/AndroidManifest.xml','utf8');
assert(html.includes("APP_VERSION='2.57'")&&html.includes('APP_CODE=58'));
assert(manifest.includes('versionCode="58"')&&manifest.includes('versionName="2.57"'));
// check: 8s abort + in-flight guard, status always cleared in finally
assert(html.includes('setTimeout(()=>ctl.abort(),8000)'));
assert(html.includes('if(UPD_CHECKING)return')&&html.includes('UPD_CHECKING=false'));
// download: duplicate guard, watchdog, byte progress even when total unknown
assert(html.includes('if(UPD_DOWNLOADING)return')&&html.includes('onUpdateBytes'));
assert(html.includes("total>0")&&html.includes('KB'));
// native: dedicated thread (not router pool), short timeouts, identity encoding for length, status check
assert(java.includes('updatePool=Executors.newSingleThreadExecutor()'));
assert(java.includes('setConnectTimeout(8000)')&&java.includes('setReadTimeout(15000)'));
assert(java.includes('Accept-Encoding","identity'));
assert(java.includes('getResponseCode()')&&java.includes('SocketTimeoutException'));
assert(java.includes('updating.set(false)'));
// no publish: live manifest stays previous version until Allow-ready
const upd=JSON.parse(fs.readFileSync(__dirname+'/../update.json','utf8'));
assert.strictEqual(upd.version,"2.56");
console.log('update.test.js PASS');
// v2.52 loop fix: unique installer URI per update + sha/size/code verify
assert(java.includes('OpenWRTControl-v"+expectedCode+"-"+System.currentTimeMillis()'));
assert(java.includes('expectedSha')&&java.includes('SHA-256')&&java.includes('pi.versionCode!=expectedCode'));
assert(html.includes('refreshNativeVersion'));
console.log('update loop fix PASS');
