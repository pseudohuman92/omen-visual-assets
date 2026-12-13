const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const out=process.env.WEBSITE_REPORT;
if(!out)throw Error('WEBSITE_REPORT required');
fs.mkdirSync(path.join(out,'screenshots'),{recursive:true});
const routes=fs.readdirSync('_site').filter(n=>n.endsWith('.html')).sort();
const results=[];
(async()=>{const browser=await chromium.launch();try{
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
for(const route of routes){
const page=await browser.newPage({viewport});
const r={route,viewport,runtimeErrors:[],consoleErrors:[],failedRequests:[],httpErrors:[]};results.push(r);
page.on('pageerror',e=>r.runtimeErrors.push(e.message));
page.on('console',m=>{if(m.type()==='error')r.consoleErrors.push(m.text())});
page.on('requestfailed',q=>r.failedRequests.push({url:q.url(),error:q.failure()?.errorText}));
page.on('response',q=>{if(q.status()>=400)r.httpErrors.push({url:q.url(),status:q.status()})});
try{
await page.goto('http://127.0.0.1:8765/'+route,{waitUntil:'load',timeout:30000});
if(route==='cards.html')await page.locator('[data-card-id]').first().waitFor({timeout:15000});
await page.evaluate(async()=>{await document.fonts.ready});
r.performance=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,ttfbMs:n.responseStart,transferBytes:n.transferSize,resourceCount:performance.getEntriesByType('resource').length,resourceTransferBytes:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0),horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1}});
await page.screenshot({path:path.join(out,'screenshots',viewport.width+'-'+route.replace('.html','.jpg')),type:'jpeg',quality:70,animations:'disabled'});
await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
r.accessibility=await page.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return {passes:a.passes.length,incomplete:a.incomplete.map(v=>({id:v.id,description:v.description,nodes:v.nodes.map(n=>n.target)})),violations:a.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))}});
}catch(e){r.error=e.message}finally{await page.close();fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(results,null,2));}
console.log(viewport.width,route,JSON.stringify({error:r.error,runtimeErrors:r.runtimeErrors.length,violations:r.accessibility?.violations.length,overflow:r.performance?.horizontalOverflow}));
}
}
}finally{await browser.close()}if(results.some(r=>r.error||r.runtimeErrors.length||r.performance?.horizontalOverflow))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
