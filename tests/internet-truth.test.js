const fs=require('fs'),assert=require('assert');
const s=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
// probe leaves via that line only: interface + own src-address, host verified
assert(s.includes("body['src-address']=src"),'src-address probe');
assert(s.includes("x.host===addr"),'reply host verified');
assert(s.includes('function lineSrc(iface)'),'dynamic line src');
// first full failure clears stale green ping; second = red
assert(s.includes('S.ping[k]=S.pingFail[k]>=2?null:undefined'),'stale ping cleared');
assert(s.includes('setInterval(pingLines,10000)'),'10s probe');
// traffic override retained, version bumped
assert(s.includes('t>=400'),'traffic override');
assert(s.includes("APP_VERSION='2.57'")&&s.includes('APP_CODE=58'),'v2.56');
console.log('internet-truth ok');
