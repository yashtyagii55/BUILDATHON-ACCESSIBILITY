// Buildathon accessibility checks (Playwright + Chromium). NOT axe-core / Lighthouse.
// Usage: node audit-checks.js <html-file> <out-prefix> <screens-dir>
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const [file, outPrefix, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });

const pageChecks = () => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0,0,1,1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0,0,1,1);
    const d = cv.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; };
  const over = (f,b) => { const a=f[3]; return [0,1,2].map(i=>f[i]*a+b[i]*(1-a)).concat([1]); };
  const lum = (c) => { const [r,g,b]=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}); return 0.2126*r+0.7152*g+0.0722*b; };
  const ratio = (a,b) => { const x=lum(a),y=lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const bgOf = (el) => { const stack=[]; for (let e=el;e;e=e.parentElement){ const c=rgba(getComputedStyle(e).backgroundColor); if(c[3]>0){stack.push(c); if(c[3]>=1)break;} }
    let base=[255,255,255,1]; for(let i=stack.length-1;i>=0;i--) base=over(stack[i],base); return base; };
  const sel = (el) => el.tagName.toLowerCase() + (el.id?'#'+el.id:'') + (el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).join('.'):'');
  const out = { contrast: [], dom: {} };

  // text contrast
  const seen = new Set();
  document.querySelectorAll('body *').forEach(el => {
    const own = [...el.childNodes].filter(n=>n.nodeType===3 && n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');
    if (!own) return; const cs = getComputedStyle(el); if (cs.visibility==='hidden'||cs.display==='none') return;
    const bg = bgOf(el); const fg = over(rgba(cs.color), bg);
    const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight)>=700;
    const large = size>=24 || (size>=18.66 && bold);
    const r = ratio(fg,bg); const need = large?3:4.5;
    out.contrast.push({ el: sel(el), text: own.slice(0,40), ratio: +r.toFixed(2), need, pass: r>=need, fg: fg.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(',') });
  });
  // generated content (pseudo-elements)
  out.dom.pseudoContent = [];
  document.querySelectorAll('*').forEach(el => { ['::before','::after'].forEach(p => { const c=getComputedStyle(el,p).content;
    if (c && c!=='none' && c!=='normal' && c!=='""') out.dom.pseudoContent.push({el: sel(el), pseudo:p, content:c}); }); });

  // semantics
  out.dom.lang = document.documentElement.lang; out.dom.title = document.title;
  out.dom.viewport = document.querySelector('meta[name=viewport]')?.content;
  out.dom.h1 = [...document.querySelectorAll('h1')].map(h=>h.textContent.trim());
  out.dom.headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>h.tagName+': '+h.textContent.trim().replace(/\s+/g,' '));
  out.dom.landmarks = [...document.querySelectorAll('header,nav,main,footer,aside,section,[role=banner],[role=navigation],[role=main],[role=contentinfo],[role=region]')].map(e=>({tag:e.tagName.toLowerCase(), label: e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby'))?.textContent.trim())||null }));
  out.dom.unnamedSections = out.dom.landmarks.filter(l=>l.tag==='section' && !l.label).length;
  out.dom.images = [...document.images].map(i=>({src:i.getAttribute('src'),alt:i.getAttribute('alt')}));
  out.dom.svgCount = document.querySelectorAll('svg').length;
  out.dom.formControls = document.querySelectorAll('input,select,textarea').length;
  out.dom.clickableNonSemantic = [...document.querySelectorAll('[onclick],[role=button],div[tabindex],span[tabindex]')].map(sel);
  out.dom.buttons = document.querySelectorAll('button').length;
  out.dom.skipLink = !!document.querySelector('a[href^="#"]:first-of-type') && [...document.querySelectorAll('a')].some(a=>/skip/i.test(a.textContent));
  out.dom.targetBlank = [...document.querySelectorAll('a[target=_blank]')].map(a=>({text:a.textContent.trim(), rel:a.rel, warnsNewTab: /new (tab|window)/i.test(a.textContent) || !!a.querySelector('.visually-hidden,.sr-only')}));
  out.dom.ulWithListStyleNone = [...document.querySelectorAll('ul')].map(u=>({el:sel(u), listStyle:getComputedStyle(u).listStyleType, hasRoleList:u.getAttribute('role')==='list'}));
  out.dom.linksToSelfSection = [...document.querySelectorAll('a[href^="#"]')].map(a=>({text:a.textContent.trim(), href:a.getAttribute('href'), insideTarget: !!a.closest(a.getAttribute('href'))})).filter(x=>x.insideTarget);
  out.dom.ariaLabelMismatch = [...document.querySelectorAll('a[aria-label],button[aria-label]')].map(a=>({label:a.getAttribute('aria-label'), visible:a.textContent.trim().replace(/\s+/g,' '), contains: a.getAttribute('aria-label').toLowerCase().includes(a.textContent.trim().replace(/\s+/g,' ').toLowerCase())}));
  out.dom.paragraphsStyledAsHeadings = [...document.querySelectorAll('p')].filter(p=>/rank|title|label/.test(p.className)).map(p=>p.className+': '+p.textContent.trim());
  out.dom.reducedMotionRule = [...document.styleSheets].some(s=>{try{return [...s.cssRules].some(r=>r.conditionText&&r.conditionText.includes('prefers-reduced-motion'))}catch(e){return false}});
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const result = { file, browser: 'Chromium ' + browser.version() };
  // ---------- static checks at 1440 ----------
  let ctx = await browser.newContext({ viewport:{width:1440,height:900} });
  let page = await ctx.newPage(); await page.goto('file://' + path.resolve(file));
  result.static = await page.evaluate(pageChecks);
  result.a11yTree = await page.locator('body').ariaSnapshot();
  // ---------- keyboard walk ----------
  const stops = [];
  await page.evaluate(()=>{document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0);});
  const total = await page.evaluate(()=>document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]').length);
  const seenKeys = new Set();
  for (let i=0;i<total+4;i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(80);
    const info = await page.evaluate(()=>{ const e=document.activeElement; if(!e||e===document.body) return null;
      const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
      const hdr=document.querySelector('header'); const hb=hdr?hdr.getBoundingClientRect():{bottom:0};
      const sticky = hdr && getComputedStyle(hdr).position==='sticky';
      return { tag:e.tagName.toLowerCase(), name:(e.getAttribute('aria-label')||e.textContent).trim().replace(/\s+/g,' '), href:e.getAttribute('href'),
        outlineStyle:cs.outlineStyle, outlineWidth:cs.outlineWidth, outlineColor:cs.outlineColor, outlineOffset:cs.outlineOffset,
        matchesFocusVisible:e.matches(':focus-visible'), w:Math.round(r.width), h:Math.round(r.height),
        coveredByStickyHeader: sticky && e.closest('header')==null && r.top < hb.bottom,
        rect:{x:r.x,y:r.y,w:r.width,h:r.height} }; });
    if (!info) { stops.push({ note:'focus left document (browser chrome / body)' }); break; }
    const key = info.tag+info.name+info.href+Math.round(await page.evaluate(()=>document.activeElement.getBoundingClientRect().top+window.scrollY)); if (seenKeys.has(key)) { stops.push({note:'wrapped to first element: '+info.name}); break; } seenKeys.add(key);
    const hasOutline = info.outlineStyle!=='none' && parseFloat(info.outlineWidth)>0;
    info.focusIndicatorPresent = hasOutline;
    const idx = stops.length+1;
    await page.waitForTimeout(700); const el = await page.evaluate(()=>{const e=document.activeElement;const r=e.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height}});
    const clip = { x:Math.max(0,el.x-40), y:Math.max(0,el.y-30), width:Math.min(1440,el.w+80), height:el.h+60 };
    info.shot = `${shotDir}/stop-${String(idx).padStart(2,'0')}.png`;
    await page.screenshot({ path: info.shot, clip, fullPage:true });
    // focus indicator contrast vs adjacent background
    info.focusContrast = await page.evaluate(()=>{ const e=document.activeElement; const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      const rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
      const over=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3])).concat([1]);
      const L=c=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
      let stack=[];for(let x=e.parentElement;x;x=x.parentElement){const c=rgba(getComputedStyle(x).backgroundColor);if(c[3]>0){stack.push(c);if(c[3]>=1)break}}
      let bg=[255,255,255,1];for(let i=stack.length-1;i>=0;i--)bg=over(stack[i],bg);
      const oc=rgba(getComputedStyle(e).outlineColor); const o=over(oc,bg);
      const a=L(o),b=L(bg);return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)});
    stops.push(info);
  }
  result.keyboard = stops;
  // Space / Enter activation on first link (links activate on Enter only, Space is not expected for links)
  // ---------- reflow / overflow ----------
  result.reflow = {};
  for (const w of [320,360,768,1440]) {
    const c2 = await browser.newContext({ viewport:{width:w,height:800} }); const p2 = await c2.newPage(); await p2.goto('file://'+path.resolve(file));
    result.reflow[w] = await p2.evaluate(()=>({ docScrollWidth:document.documentElement.scrollWidth, innerWidth:window.innerWidth,
      overflowingEls:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>window.innerWidth+1).map(e=>e.tagName+'.'+e.className).slice(0,8) }));
    if (w===360) await p2.screenshot({ path: `${shotDir}/page-360.png`, fullPage:true });
    if (w===1440) await p2.screenshot({ path: `${shotDir}/page-1440.png`, fullPage:true });
    await c2.close();
  }
  // text-spacing stress (WCAG 1.4.12)
  await page.addStyleTag({content:'*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important} p{margin-bottom:2em!important}'});
  result.textSpacing = await page.evaluate(()=>({ docScrollWidth:document.documentElement.scrollWidth, innerWidth:window.innerWidth }));
  // touch/pointer target sizes of links
  result.targetSizes = await page.evaluate(()=>[...document.querySelectorAll('a,button')].map(a=>{const r=a.getBoundingClientRect();return {text:a.textContent.trim().replace(/\s+/g,' ').slice(0,30),w:Math.round(r.width),h:Math.round(r.height)}}));
  fs.writeFileSync(outPrefix + '.json', JSON.stringify(result, null, 2));
  await browser.close();
  console.log('written', outPrefix + '.json');
})();
