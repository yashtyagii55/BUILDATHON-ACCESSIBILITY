const { chromium } = require('playwright'); const fs=require('fs');
const [bj,aj,out,which]=process.argv.slice(2); const r=JSON.parse(fs.readFileSync(which==='before'?bj:aj)); const s=r.static,d=s.dom;
const minC=Math.min(...s.contrast.map(c=>c.ratio)); const fails=s.contrast.filter(c=>!c.pass).length;
const overflow=Object.entries(r.reflow).filter(([w,v])=>v.docScrollWidth>v.innerWidth).map(([w,v])=>w+'px (+'+(v.docScrollWidth-v.innerWidth)+')').join(', ')||'none';
const tree=r.a11yTree; const rows=[
['Text contrast (WCAG 1.4.3), '+s.contrast.length+' text elements', fails?`${fails} FAIL`:`0 fail (lowest ${minC}:1)`],
['Page language / title / viewport', `${d.lang} / ${d.title?'present':'missing'} / ${d.viewport?'present':'missing'}`],
['H1 count', d.h1.length],
['Headings for prize tiers (h3 First/Second/Third Prize)', /heading "First Prize"/.test(tree)?'present':'MISSING (paragraphs)'],
['Sections exposed as named landmarks', `${7-d.unnamedSections} of 7`],
['Skip link', d.skipLink?'present':'MISSING'],
['Decorative sponsor initials hidden from AT', /text: "?N"?\n/.test(tree)?'NO – announced':'yes'],
['Decorative ✓ / → glyphs in accessible names', /✓|→/.test(tree)?'YES – in names':'no'],
['External links warn "opens in new tab"', d.targetBlank.every(t=>t.warnsNewTab)?'yes':'NO'],
['aria-label contains visible label (WCAG 2.5.3)', d.ariaLabelMismatch.every(a=>a.contains)?'yes':'NO'],
['&lt;ul&gt; with list-style:none have role="list"', d.ulWithListStyleNone.every(u=>u.hasRoleList)?'yes':'NO'],
['Horizontal overflow at 320/360/768/1440', overflow],
['Keyboard: stops reached / all show outline', `${r.keyboard.filter(k=>k.shot).length} / ${r.keyboard.filter(k=>k.shot).every(k=>k.focusIndicatorPresent)?'yes':'no'}`],
['Form controls / images in page', `${d.formControls} / ${d.images.length}`],
['Link whose target is its own section', d.linksToSelfSection.length?`${d.linksToSelfSection.length} (Register Now → #registration)`:'0'],
];
const html=`<html><body style="font:15px system-ui;margin:0;padding:24px;width:1000px"><h2 style="margin:0 0 4px">${which.toUpperCase()} fixes — scripted automated checks</h2>
<p style="margin:0 0 14px;color:#444">${r.browser} + Playwright (evidence/audit-checks.js). <b>Not Lighthouse and not axe</b> — neither could be installed or downloaded in the test sandbox. Raw data: ${which}-results.json</p>
<table style="border-collapse:collapse;width:100%">${rows.map(([a,b])=>`<tr><td style="border:1px solid #bbb;padding:7px 10px">${a}</td><td style="border:1px solid #bbb;padding:7px 10px;font-weight:600">${b}</td></tr>`).join('')}</table></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1050,height:400}});await p.setContent(html);await p.screenshot({path:out,fullPage:true});await b.close()})();
