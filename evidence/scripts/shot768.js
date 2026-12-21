const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:768,height:900}});
await p.goto('file://'+path.resolve(process.argv[2]));
const el=await p.evaluate(()=>{const r=document.querySelector(".prizes").getBoundingClientRect();return {y:r.top+scrollY,height:r.height}});
await p.screenshot({fullPage:true,path:process.argv[3],clip:{x:0,y:el.y,width:768,height:el.height}});
console.log(await p.evaluate(()=>[...document.querySelectorAll('.prize-card')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right)]})));
await b.close()})();
