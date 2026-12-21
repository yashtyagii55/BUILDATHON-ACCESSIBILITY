const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();
for (const f of process.argv.slice(2)){
 for (const rm of ['no-preference','reduce']){
  const c=await b.newContext({reducedMotion:rm,viewport:{width:1440,height:900}});const p=await c.newPage();await p.goto('file://'+path.resolve(f));
  console.log(f.split('/')[0],rm,'scroll-behavior=',await p.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior));
  await c.close();}}
await b.close()})();
