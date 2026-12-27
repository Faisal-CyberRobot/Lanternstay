import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
import fs from 'fs';const [,,dir,...only]=process.argv;
const b=await chromium.launch();const out={};const errs=[];
await Promise.all(fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&(!only.length||only.some(o=>f.startsWith(o)))).map(async f=>{
 const m=f.startsWith('m-');const p=await b.newPage({viewport:{width:m?390:1280,height:800}});
 p.on('console',x=>x.type()=='error'&&errs.push(f+x.text()));
 await p.goto('file://'+dir+'/'+f);await p.evaluate(()=>document.fonts.ready);
 out[f]=await p.evaluate(()=>{const W=innerWidth;const over=[...document.querySelectorAll('body *')].filter(e=>!e.closest('svg')&&!e.closest('.scrollx')&&e.getBoundingClientRect().right>W+1).slice(0,3).map(e=>e.className||e.tagName);
  const clip=[...document.querySelectorAll('button,a,h1,h2,h3,p,span,input')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).display!='inline').slice(0,3).map(e=>(e.textContent||e.value).slice(0,30));
  const small=[...document.querySelectorAll('button,input,select,.btn')].filter(e=>{const r=e.getBoundingClientRect();return r.height>0&&r.height<44&&!/checkbox|radio/.test(e.type)}).slice(0,3).map(e=>(e.className||e.tagName)+Math.round(e.getBoundingClientRect().height));
  return {h:document.documentElement.scrollHeight,over,clip,small}});
 await p.setViewportSize({width:m?390:1280,height:out[f].h});out[f].h=await p.evaluate(()=>document.body.scrollHeight);await p.screenshot({path:dir+'/'+f.replace('.html','.png'),fullPage:true});await p.close()}));
await b.close();fs.writeFileSync(dir+'/heights.json',JSON.stringify(out));
for(const [k,v] of Object.entries(out).sort())console.log(k,JSON.stringify(v));if(errs.length)console.log(errs.slice(0,5));
