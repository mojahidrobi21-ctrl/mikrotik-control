// Renew (previous expiry) vs New Meyad (now), side by side, hotspot + PPPoE.
const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
function extract(name){const i=html.indexOf('function '+name+'(');assert(i>=0,name);
 let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'&&--d===0)return html.slice(i,k+1)}throw Error(name)}
const bnNum=eval('('+extract('bnNum').replace(/^function bnNum/,'function')+')');
const parseValiditySecs=eval('('+extract('parseValiditySecs').replace(/^function parseValiditySecs/,'function')+')');
const validityExpiry=eval('('+extract('validityExpiry').replace(/^function validityExpiry/,'function')+')');
// units, Bengali digits + words
assert.strictEqual(parseValiditySecs('২ মিনিট'),120);
assert.strictEqual(parseValiditySecs('১২ ঘণ্টা'),43200);
assert.strictEqual(parseValiditySecs('31d'),31*86400);
assert.strictEqual(parseValiditySecs('১ মাস'),2592000);
assert.strictEqual(parseValiditySecs('1mo'),2592000);
assert.strictEqual(parseValiditySecs('১ বছর'),31536000);
assert.strictEqual(parseValiditySecs('30'),30*86400);
assert.strictEqual(parseValiditySecs('abc'),0);
// Renew adds after previous expiry; New counts from now (screenshot case)
const now=Date.parse('2026-12-30T11:16:00'),old='2026-12-30 12:41:03';
assert.strictEqual(validityExpiry('r',old,86400,now).getTime(),Date.parse('2026-12-31T12:41:03'));
assert.strictEqual(validityExpiry('n',old,86400,now).getTime(),Date.parse('2026-12-31T11:16:00'));
// already expired: Renew does not lose days vs now base (max), New from now
assert.strictEqual(validityExpiry('r','2026-12-20 00:00:00',86400,now).getTime(),now+86400000);
assert.strictEqual(validityExpiry('n','',86400,now).getTime(),now+86400000);
// side-by-side buttons on both cards
assert(html.includes("renewUser('${esc(u.name)}','r')\">🔄 Renew</button><button")&&html.includes("renewUser('${esc(u.name)}','n')\">🆕 নতুন মেয়াদ</button>"),'PPPoE side by side');
assert(html.includes("hsRenew('${esc(u.name)}','r')\">🔄 Renew</button><button")&&html.includes("hsRenew('${esc(u.name)}','n')\">🆕 নতুন মেয়াদ</button>"),'hotspot side by side');
assert(!html.includes("= r 31d"),'no r/n typing needed');
console.log('renew-new-meyad OK');
