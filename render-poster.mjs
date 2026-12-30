// Regenerate offline previews from the actual teaching models, not external images.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {posterSize} from './src/framing.mjs';

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
try{
  const coach=process.argv.includes('--coach');
  const viewport=coach?{width:1440,height:950}:{width:1650,height:1150};
  const p=await browser.newPage({viewport,deviceScaleFactor:coach?1.5:2,offline:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(Number(process.env.ATLAS_TEST_TIMEOUT)||30000);
  // Read the WebGL canvas itself: a locator screenshot rounds fractional CSS offsets outwards.
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,options){
      return get.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options);
    };
  });
  await p.goto(new URL(coach?'./index.html':'./index.html#home/model',import.meta.url).href);
  const canvas=p.locator(coach?'.showroom[data-busy=no] .room-film canvas':'canvas[data-ready]');
  await canvas.waitFor();
  // Keep the entire fixed viewport, including transparent margins, for the projected pins.
  if(!coach)await p.addStyleTag({content:`.viewer .canvas-host{align-self:center;width:${posterSize[0]}px;height:${posterSize[1]}px;flex:none}`});
  for(const name of coach?['coach']:['chassis','structure']){
    if(name==='structure')await p.click('[data-model="body"]');
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const {w,h,l,t,r,b,url}=await canvas.evaluate((image,preview)=>{
      const src=document.createElement('canvas'),ctx=src.getContext('2d');
      const w=src.width=image.width,h=src.height=image.height;
      ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,w,h).data;
      let l=w,t=h,r=0,b=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>(preview?150:12)){l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);}
      return {w,h,l,t,r,b,url:src.toDataURL('image/webp',preview ? .9 : .94)};
    },coach);
    if(coach)assert.ok(w>1150&&h>530);
    else assert.deepEqual([w,h],posterSize.map(n=>2*n));
    assert.ok(l>0&&t>0&&r<w-1&&b<h-1&&r-l>w*.6&&b-t>h*.55,JSON.stringify({w,h,l,t,r,b}));
    assert.match(url,/^data:image\/webp;base64,/);
    const buffer=Buffer.from(url.split(',')[1],'base64');
    await writeFile(new URL(`./media/${name}.webp`,import.meta.url),buffer);
    console.log(`media/${name}.webp: ${w} × ${h}, ${buffer.length} bytes`);
  }
}finally{await browser.close();}
