const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch(); const bad=[];
for(let w=320;w<=1440;w+=8){const p=await b.newPage({viewport:{width:w,height:800}});await p.goto('file://'+path.resolve(process.argv[2]));
const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if(o>1)bad.push(w+'px(+'+o+')'); await p.close();}
console.log('overflow widths:',bad.length?bad.join(' '):'none (320-1440 step 8)');
// Enter / Space activation + focus movement
const p=await b.newPage({viewport:{width:1440,height:900}});await p.goto('file://'+path.resolve(process.argv[2]));
await p.keyboard.press('Tab');await p.keyboard.press('Tab');
const n=await p.evaluate(()=>document.activeElement.textContent.trim());
await p.keyboard.press('Enter');await p.waitForTimeout(900);
console.log('Enter on',JSON.stringify(n),'-> hash',await p.evaluate(()=>location.hash),'activeElement:',await p.evaluate(()=>document.activeElement.tagName+'#'+document.activeElement.id),'scrollY>0:',await p.evaluate(()=>scrollY>0));
await b.close()})();
