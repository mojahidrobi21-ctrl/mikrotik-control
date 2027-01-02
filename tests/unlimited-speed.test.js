const fs=require('fs'),assert=require('assert'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/../assets/index.html','utf8');
['♾️ Unlimited','async function askSpeed(','fmtCap','fmtBothCap','ISP-','Unlimited','lineSpeedTest','owbot-speed-app','oSpAppWhich','Line Speed Test'].forEach(x=>assert(html.includes(x),'missing '+x));
// parseSpeedKB behaviour
const m=html.match(/function bnNum[^\n]*\n[\s\S]*?return downK>0&&upK>0\?\[upK,downK\]:null\}/);
assert(m,'parseSpeedKB extract');
const ctx={};vm.createContext(ctx);vm.runInContext(m[0],ctx);
assert.deepStrictEqual([...ctx.parseSpeedKB('unlimited')],[0,0]);
assert.deepStrictEqual([...ctx.parseSpeedKB('0')],[0,0]);
assert.deepStrictEqual([...ctx.parseSpeedKB('0/0')],[0,0]);
assert.deepStrictEqual([...ctx.parseSpeedKB('১২৫০/৬২৫')],[5000,10000]);
assert.strictEqual(ctx.parseSpeedKB('1250/0'),null);
assert.strictEqual(ctx.parseSpeedKB('-5'),null);
// every speed entry point offers unlimited via askSpeed
['editSpeed','hsSpeed','bulkSpeed','createPppUser','createHsUser'].forEach(fn=>{
 const i=html.indexOf('async function '+fn);assert(i>=0,fn);
 assert(html.slice(i,i+900).includes('askSpeed('),fn+' uses askSpeed')});
console.log('unlimited-speed.test.js PASS');
