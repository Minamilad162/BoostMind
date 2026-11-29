import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, copyFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const port=4178;
const origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'inherit'});
let browser;
try {
  let ready=false;
  for(let i=0;i<80;i++){
    try {const res=await fetch(origin+'/bussinescard/'); if(res.ok){ready=true;break;}} catch{}
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.ok(ready,'Local site did not start');
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({
    viewport:{width:390,height:668},
    deviceScaleFactor:3,
    isMobile:true,hasTouch:true,reducedMotion:'reduce'
  });
  await page.goto(origin+'/bussinescard/',{waitUntil:'networkidle'});
  const card=page.locator('.business-card');
  await card.waitFor({state:'visible'});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('.business-card img')].map(img=>img.decode()));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await page.waitForFunction(()=>document.querySelector('.card-shell').classList.contains('fit-ready'));
  const info=await card.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const toolbar=document.querySelector('.card-toolbar').getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,toolbarTop:toolbar.top,
      name:el.querySelector('h2').textContent,scrollWidth:document.documentElement.scrollWidth,viewport:window.innerWidth};
  });
  assert.equal(info.name,'Bishoy Samuel');
  assert.ok(info.width>250&&info.height>420,'Unexpected card dimensions');
  assert.ok(info.bottom<=info.toolbarTop+1,'Download toolbar overlaps card');
  assert.ok(info.scrollWidth<=info.viewport+1,'Horizontal overflow');
  await mkdir('public/bussinescard',{recursive:true});
  const path='public/bussinescard/BoostMind-Bishoy-Samuel.png';
  await card.screenshot({path,type:'png',animations:'disabled',scale:'device'});
  const png=await readFile(path);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.ok(png.readUInt32BE(16)>=750&&png.readUInt32BE(20)>=1260,'PNG resolution too small');
  await mkdir('dist/bussinescard',{recursive:true});
  await copyFile(path,'dist/bussinescard/BoostMind-Bishoy-Samuel.png');
  console.log('Browser screenshot generated:',png.readUInt32BE(16),png.readUInt32BE(20),png.length,'bytes',info);
} finally {
  if(browser) await browser.close();
  server.kill();
}
