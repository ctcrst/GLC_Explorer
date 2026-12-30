// Full offline raster check. Separate from the fast browser suite: render every
// close-up, not just a mesh inventory or the contents of a <select>.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {makeChassis} from '../src/model.mjs';
import {posterLocations} from '../src/framing.mjs';

const expected=Object.keys(posterLocations(makeChassis())).sort();
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
const errors=[];
async function model(gl){
  const p=await browser.newPage({viewport:gl?{width:1440,height:950}:{width:320,height:760},offline:true,reducedMotion:'reduce'});
  if(Number(process.env.ATLAS_TEST_TIMEOUT)>0)p.setDefaultTimeout(Number(process.env.ATLAS_TEST_TIMEOUT));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180));});
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url());});
  await p.addInitScript(useGL=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,options){
      if(type!=='webgl2')return get.call(this,type,options);
      return useGL?get.call(this,type,{...options,preserveDrawingBuffer:true}):null;
    };
  },gl);
  await p.goto(new URL('../index.html#home/model',import.meta.url).href);
  await p.waitForSelector(gl?'canvas[data-ready]':'.static-map img',{timeout:Number(process.env.ATLAS_TEST_TIMEOUT)||16000});
  return p;
}

try{
  const p=await model(true);
  const result=await p.evaluate(async()=>{
    const canvas=document.querySelector('canvas[data-ready]'),chooser=document.querySelector('[data-model-part]');
    const raster=document.createElement('canvas');raster.width=540;raster.height=270;
    const ctx=raster.getContext('2d',{willReadFrequently:true});
    const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    async function orange(){
      await tick();
      const {width:w,height:h}=raster;
      ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);
      const data=ctx.getImageData(0,0,w,h).data;
      let n=0,central=0,edge=0,left=0;
      for(let i=0;i<data.length;i+=4){
        const r=data[i],g=data[i+1],b=data[i+2];
        if(r<=155||g<=55||r<=g+25||g<=b+20||data[i+3]<=120)continue;
        const x=(i/4)%w,y=Math.floor(i/4/w);n++;
        if(x<w*.5)left++;
        if(Math.abs(x/w-.5)<.35&&Math.abs(y/h-.5)<.4)central++;
        if(x<2||x>=w-2||y<2||y>=h-2)edge++;
      }
      return {n,central,edge,left};
    }
    const stops=[],rows=[];
    document.querySelector('[data-view="top"]').click();
    document.querySelector('[data-model="power"]').click();
    for(const btn of document.querySelectorAll('[data-drive]')){
      btn.click();
      const {drive,axle}=btn.dataset;
      if(chooser.value!==drive||btn.getAttribute('aria-pressed')!=='true')throw Error('Disconnected stop: '+drive);
      stops.push({drive,axle,...await orange()});
    }
    document.querySelector('[data-model="power"]').click();
    document.querySelector('[data-view="iso"]').click();
    for(const {value:id} of chooser.options){
      if(!id)continue;
      chooser.value=id;chooser.dispatchEvent(new Event('change',{bubbles:true}));
      const link=document.querySelector('.model-info a');
      if(link?.hash!=='#part/'+id||location.hash!=='#home/model/'+id)throw Error('Link: '+id);
      const close=document.querySelector('[data-model="focus"]');close.click();
      if(close.getAttribute('aria-pressed')!=='true')throw Error('Zoom: '+id);
      rows.push({id,...await orange()});
    }
    return {rows,stops};
  });
  assert.equal(result.stops.length,12);
  for(const stop of result.stops){
    assert.ok(stop.n>4,JSON.stringify(stop));
    // Looking down, the front points right. A half-shaft / hub must not light up at both ends.
    if(stop.axle==='front')assert.equal(stop.left,0,JSON.stringify(stop));
    if(stop.axle==='rear')assert.equal(stop.left,stop.n,JSON.stringify(stop));
  }
  assert.deepEqual(result.rows.map(r=>r.id).sort(),expected);
  assert.deepEqual(result.rows.filter(r=>r.n<=50||r.central<=20||r.edge>12),[]);
  console.log(`${result.stops.length} drive stops; ${result.rows.length} visible, centered, linked WebGL close-ups; smallest highlight ${Math.min(...result.rows.map(r=>r.n))} pixels`);
  await p.close();
  const fallback=await model(false);
  const pins=await fallback.evaluate(async()=>{
    const ids=Array.from(document.querySelectorAll('[data-model-part] optgroup option'),o=>o.value);
    const issues=[];
    for(const id of ids){
      const select=document.querySelector('[data-model-part]');
      select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}));
      const a=document.querySelector('.location-ring'),img=document.querySelector('.static-map img');await img.decode();
      const r=a.getBoundingClientRect(),box=img.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      if(location.hash!=='#home/model/'+id||a.hash!=='#part/'+id||x<box.x||x>box.right||y<box.y||y>box.bottom||
         document.elementFromPoint(x,y)?.closest('a')!==a||document.documentElement.scrollWidth>innerWidth)issues.push(id);
    }
    return {ids,issues};
  });
  assert.deepEqual(pins.ids.sort(),expected);assert.deepEqual(pins.issues,[]);
  assert.deepEqual(errors,[]);
  console.log(`${pins.ids.length} static pins hit-tested at 320 px, no remote requests or console errors`);
}finally{
  await browser.close();
}
