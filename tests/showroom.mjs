// Exercise the packaged file through its public controls. No WebGL test hooks
// in the exhibit: preserve and sample the actual back buffer in this test only.
import {chromium} from 'playwright';
import {checkLinks} from './link-trips.mjs';
import assert from 'node:assert/strict';
import {demos,last} from '../src/show-ui.mjs';
import {sequence} from '../src/coach-sequence.mjs';
import {guideFields,driveStops} from '../src/show-pins.mjs';

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[],viewport={width:1440,height:950};
const page=await browser.newPage({offline:true,reducedMotion:'reduce',hasTouch:true,viewport});
page.setDefaultTimeout(Number(process.env.ATLAS_TEST_TIMEOUT)||14000);
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,options){
    return get.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options);
  };
});
const room=page.locator('.showroom'),q=s=>room.locator(s),canvas=q('.room-film canvas');
const button=(key,type='act')=>q(`button[data-${type}="${key}"]`);
const click=(key,type)=>button(key,type).click();
const pressed=async(key,type)=>await button(key,type).getAttribute('aria-pressed')==='true';
const sel=key=>q(`select[data-${key}]`);
const select=(key,value)=>sel(key).selectOption(String(value));
const scrub=(name,value)=>q(`input[data-scrub="${name}"]`).evaluate((el,n)=>{
  el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));
},value);
async function settled(){
  await page.waitForSelector('.showroom[data-busy="no"]');
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
}
async function pixels(label,minVisible=120){
  await settled();
  const sample=await canvas.evaluate(el=>{
    const w=280,h=150,buffer=document.createElement('canvas');buffer.width=w;buffer.height=h;
    const ctx=buffer.getContext('2d',{willReadFrequently:true});ctx.drawImage(el,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h).data,prev=window.lastPixels;
    let n=0,border=0,diff=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]>30){
        n++;const x=i/4%w,y=Math.floor(i/(4*w));
        if(x===0||x===w-1||y===0||y===h-1)border++;
      }
      if(prev&&Math.abs(prev[i]-pixels[i])+Math.abs(prev[i+1]-pixels[i+1])+Math.abs(prev[i+2]-pixels[i+2])+Math.abs(prev[i+3]-pixels[i+3])>24)diff++;
    }
    window.lastPixels=pixels;
    return {n,border,diff};
  });
  assert.ok(sample.n>=minVisible,`${label}: empty frame ${JSON.stringify(sample)}`);
  return sample;
}
async function changed(label,threshold=10){
  const {diff}=await pixels(label);
  assert.ok(diff>threshold,`${label}: only ${diff} changed pixels`);
}
const tapAt=async(x,y)=>{
  const b=await canvas.boundingBox();return page.mouse.click(b.x+b.width*x,b.y+b.height*y);
};
async function guides(scope){
  await settled();
  const pins=q('[data-pin]:visible'),expected=guideFields[scope].map(o=>o.key);
  assert.deepEqual(await pins.evaluateAll(buttons=>buttons.map(b=>b.dataset.pin)),expected,scope);
  const bad=await pins.evaluateAll(nodes=>nodes.flatMap((b,i)=>{
    const r=b.getBoundingClientRect(),frame=b.parentElement.getBoundingClientRect();
    if(r.left<frame.left||r.right>frame.right||r.height<26)return [b.dataset.pin+' outside'];
    return nodes.slice(i+1).filter(o=>{
      const t=o.getBoundingClientRect();return t.right>r.left&&t.left<r.right&&t.top<r.bottom&&t.bottom>r.top;
    }).map(o=>b.dataset.pin+' × '+o.dataset.pin);
  }));
  assert.deepEqual(bad,[],scope+' labels');
}
async function layout(name){
  const overflow=await room.evaluate(host=>{
    const issues=[],max=document.documentElement.clientWidth;
    if(document.documentElement.scrollWidth>max)issues.push('page');
    for(const el of host.querySelectorAll('select,button,input,a')){
      const r=el.getBoundingClientRect();
      if(r.width&&(r.x<-.5||r.right>max+.5))issues.push(el.outerHTML.slice(0,60));
      if(r.width&&el.hasAttribute('data-demo')&&el.scrollWidth>el.clientWidth+1)issues.push(el.textContent);
    }
    return issues;
  });
  assert.deepEqual(overflow,[],name);
}

try{
  await page.goto(new URL('../index.html',import.meta.url).href);
  await pixels('首页',5000);assert.ok(await pressed('free','room-mode'));
  const b=await canvas.boundingBox(),x=b.x+.33*b.width,y=b.y+.50*b.height;
  await page.mouse.move(x,y);await q('.room-hover').waitFor();
  assert.match(await q('.room-hover').innerText(),/右前门/);
  await page.mouse.down();await page.mouse.move(x+112,y-22,{steps:5});await page.mouse.up();
  await changed('拖动',1000);assert.equal(await pressed('fr','leaf'),false);
  await page.mouse.wheel(0,-180);await changed('滚轮',300);
  await canvas.press('ArrowLeft');await changed('方向键',300);
  await canvas.press('+');await changed('加号',300);await canvas.press('Home');await settled();
  await tapAt(.33,.50);await changed('点右前门');assert.ok(await pressed('fr','leaf'));
  assert.equal(await q('.room-spot [data-tray]').getAttribute('data-tool'),'fr');
  await click('dismiss');await click('fr','leaf');await pixels('关门');
  await tapAt(.315,.22);await changed('直接点侧窗');assert.ok(await pressed('windows'));
  assert.ok(await q('.room-spot [data-watch=lifter]').isVisible());
  assert.equal(await pressed('fr','leaf'),false);
  await click('windows');await changed('升窗');
  for(const key of ['fl','fr','rl','rr','hood','hatch']){
    for(const state of [true,false]){
      await click(key,'leaf');await changed(`${key}: ${state}`);
      assert.equal(await pressed(key,'leaf'),state);
      assert.equal(await q('[data-leaf][aria-pressed=true]').count(),+state);
    }
  }
  await click('all');await changed('六处全开');assert.equal(await q('[data-leaf][aria-pressed=true]').count(),6);
  await click('all');await changed('六处全闭');
  for(const key of ['lamp','windows','roof']){
    await click(key);await changed(key);assert.ok(await pressed(key));await click(key);await changed(key+' off');
  }
  for(const [attr,keys] of [['paint',[1,2,3,4,0]],['skin',['glass','bare','full']],['place',['bay','cab','boot']]]){
    for(const key of keys){await click(key,attr);await changed(attr+key,200);assert.ok(await pressed(key,attr));}
  }
  await click('all');if(await q('[data-leaf][aria-pressed=true]').count())await click('all');
  await select('viewpoint','side');await pixels('左侧视');
  await tapAt(.4,.5);await changed('直接点左前门');assert.ok(await pressed('fl','leaf'));
  assert.equal(await sel('viewpoint').inputValue(),'side');
  for(const size of [{width:560,height:840},viewport]){
    await page.setViewportSize(size);
    assert.equal((await pixels('左侧视自适应')).border,0);
    assert.equal(await sel('viewpoint').inputValue(),'side');
  }
  await click('fl','leaf');await settled();assert.equal(await sel('viewpoint').inputValue(),'auto');
  for(const name of ['rear','side','left','top','bottom','hero']){await select('viewpoint',name);await changed(name,500);}
  await click('wide');await settled();assert.ok(await room.evaluate(h=>h.classList.contains('room-wide')));
  await page.keyboard.press('Escape');await settled();assert.ok(!await room.evaluate(h=>h.classList.contains('room-wide')));
  await click('spin');await page.waitForTimeout(340);await click('spin');await changed('环绕',100);
  console.log('Orbit, wheel, keyboard, drag vs click, six hinges, windows, roof, lamps, paint, layers, interior and fullscreen OK');

  await click('steps','room-mode');await settled();
  assert.equal(await sel('room-step').locator('option').count(),sequence.length);
  await click('next');await click('prev');assert.ok(await button('prev').isDisabled());
  for(const step of sequence){
    await select('room-step',step.i);await pixels('拆解 '+step.i);
    assert.equal(await q('.room-step .room-guide h3').innerText(),step.title);
    assert.equal(await q('.room-step a').first().getAttribute('href'),'#part/'+step.part);
    if(step.i){await click('solo');await pixels('单独看 '+step.i);await click('solo');}
  }
  assert.ok(await button('next').isDisabled());await click('reverse');await click('stepPlay');
  await page.waitForFunction(n=>+document.querySelector('[data-room-step]').value===n-1,last);
  await click('stepPlay');await click('start');await click('spread');await pixels('全展开');
  await scrub('spread',45);await changed('45% 分解',300);await click('fold');await changed('合拢',300);
  await click('unfold');await changed('展开',300);
  console.log(`All ${last} disassembly steps, isolates, sources, reverse playback and continuous explosion OK`);

  await click('bench');await select('piece','wheel1');await pixels('选中右前轮');
  await click('take');await changed('取下右前轮',40);assert.equal(await button('take').innerText(),'装回');
  await q('.room-bench a').first().click();await page.waitForURL(/#part\/rim$/);await page.goBack();await settled();
  assert.equal(await sel('piece').inputValue(),'wheel1');assert.equal(await button('take').innerText(),'装回');
  await q('.room-bench [data-tray=wheel]').click();await select('piece','bolt0');await click('take');
  await q('.room-bench [data-tray=car]').click();assert.equal(await sel('piece').inputValue(),'wheel1');
  await click('undo');assert.equal(await button('take').innerText(),'取下');
  let total=0,checked=0,smallest=Infinity;
  for(const scope of ['car','wheel','engine','gear','brake','boost','fluid','susp','diff','timing','accessory','oil','fuel','lifter','tail','wiper']){
    await select('scope',scope);if(await button('restore').isEnabled())await click('restore');
    const keys=await sel('piece').evaluate(el=>Array.from(el.options,o=>o.value).filter(Boolean));
    assert.equal(new Set(keys).size,keys.length);total+=keys.length;
    assert.equal(await button('separate').isVisible(),scope!=='car');
    if(scope!=='car'){
      await pixels(scope+' assembled');await scrub('separate',40);await changed(scope+' partial',250);
      await click('separate');await changed(scope+' split',250);
      assert.equal(await q('[data-gap]').innerText(),'100%');await guides(scope);
      const pin=guideFields[scope][0].key;
      await click(pin,'pin');assert.equal(await sel('piece').inputValue(),pin);
      await click('take');await settled();assert.ok(!await button(pin,'pin').isVisible());
      await click('undo');await guides(scope);
    }
    await select('piece',keys[0]);await click('inspect');
    assert.ok(!await button('separate').isVisible());
    for(const key of process.env.DEEP||process.argv.includes('--deep')?keys:[keys[0],keys.at(-1)]){
      await select('piece',key);const {n,border}=await pixels(`${scope}/${key}`,20);
      assert.ok(border<12,`${scope}/${key} cropped: ${border}`);
      assert.match(await q('.room-bench a').first().getAttribute('href'),/^#part\//);
      smallest=Math.min(smallest,n);checked++;
    }
    await click('take');await settled();assert.match(await q('[data-taken]').innerText(),/已取下 1 /);
    if(scope==='boost'){
      for(const key of keys.slice(0,-1)){await select('piece',key);await click('take');}
      assert.ok(await q('.room-empty').isVisible());
    }
    await click('restore');await pixels(scope+' reset');assert.ok(await button('undo').isDisabled());
    assert.equal(await q('[data-scrub=separate]').inputValue(),'0');
  }
  console.log(`Bench: ${checked}/${total} solo views pixel-checked; smallest ${smallest} pixels; remove, undo, restore and history OK`);

  await click('motion','room-mode');
  for(const [key,d] of Object.entries(demos)){
    await click(key,'demo');await pixels(key);assert.equal(await q('[data-motion-heading]').innerText(),d.title);
    await scrub('angle',137);await changed(key+' phase',12);
    assert.match(await q('[data-room-angle]').innerText(),/137°/);
    await click('macro');await changed(key+' macro',200);await click('macro');
    if(key==='engine'){
      const expected=['进气','压缩','做功','排气'];
      for(const id of [1,2,3,4]){
        await click(id,'chamber');await settled();assert.ok(await pressed(id,'cylinder'));
        await click(id%4+1,'cylinder');assert.ok(await pressed(id%4+1,'cylinder'));
        // 1 缸排气中点恰好也是 2 缸进气中点；每次都从死点开始比较画面。
        await click(id,'cylinder');await scrub('angle',0);await pixels('近看 '+id+' 缸');
        for(let i=0;i<4;i++){
          await click(i,'stroke');await changed(`${id} 缸 ${expected[i]}`,64);
          assert.ok(await pressed(i,'stroke'));
          assert.equal(await q('[data-cylinder][aria-pressed=true] b').innerText(),expected[i]);
          assert.equal(await q('[data-valve]').innerText(),i===0?'进气门开 6.8 mm':i===3?'排气门开 6.8 mm':'进排气门关闭');
          assert.equal(await q('[data-stroke-title]').innerText(),`${id} 缸 · 距上止点 53.2 mm`);
        }
        await click('macro');await settled();
      }
      await click('play');await click(2,'stroke');assert.equal(await button('play').getAttribute('aria-label'),'播放');
    }
    if(key==='accessory'){
      await guides('belt');await scrub('rpm',1200);
      assert.deepEqual(await q('.room-meters b').allTextContents(),['9.30','27','3289']);
      for(const id of ['pulley','tensioner','pump','guideRoller','alternator','acpump']){
        await click(id,'pin');await pixels('belt '+id);assert.ok(await pressed('macro'));
        assert.equal(await sel('belt-wheel').inputValue(),id);await click('macro');await guides('belt');
      }
      await select('belt-wheel','pump');
      assert.deepEqual(await q('.room-meters b').allTextContents(),['9.30','34','2612']);
      await scrub('rpm',1800);await scrub('angle',123);
      await q('.room-explain [data-watch=timing]').click();await pixels('正时曲轴端');
      assert.equal(await sel('chain-look').inputValue(),'drive');
      assert.equal(await q('[data-scrub=angle]').inputValue(),'123');
      await q('.room-explain [data-watch=accessory]').click();await pixels('曲轴带轮');
      assert.equal(await sel('belt-wheel').inputValue(),'pulley');
      assert.equal(await q('[data-scrub=angle]').inputValue(),'123');
      assert.equal(await button('play').getAttribute('aria-label'),'播放');
      await select('belt-wheel','tensioner');await q('.room-explain [data-tray=accessory]').click();
      assert.equal(await sel('piece').inputValue(),'tensioner');
      await select('piece','guideRollerBody');await q('.room-bench [data-watch=accessory]').click();
      await pixels('导向轮');assert.equal(await sel('belt-wheel').inputValue(),'guideRoller');
      await q('.room-explain [data-tray=accessory]').click();
      assert.equal(await sel('piece').inputValue(),'guideRollerBody');
      await select('scope','engine');await select('piece','valve13');
      await q('.room-bench [data-watch=engine]').click();await pixels('第 3 缸排气门');
      assert.ok(await pressed(3,'cylinder'));assert.equal(await q('[data-valve]').innerText(),'排气门开 6.8 mm');
      await click(4,'chamber');await q('.room-explain [data-tray=engine]').click();
      assert.equal(await sel('piece').inputValue(),'valve15');
      await click('motion','room-mode');
    }
    if(key==='timing'){
      await guides('chains');await scrub('angle',360);await scrub('advance',20);await settled();
      assert.equal(await sel('chain-look').inputValue(),'pair');
      await pixels('双凸轮基准');await scrub('retard',14);await changed('排气滞后',80);
      assert.deepEqual(await q('.room-meters b').allTextContents(),['180°','190°','173°']);
      assert.equal(await q('[data-value=advance]').innerText(),'20°');
      assert.match(await q('[data-overlap]').innerText(),/34°/);
      await click('exchange');await settled();assert.equal(await q('[data-scrub=angle]').inputValue(),'0');
      await click('sameAngle');await settled();assert.ok(await pressed('engine','demo'));
      assert.match(await q('[data-valve]').innerText(),/进 0.8.*排 0.4 mm/);
      assert.match(await q('[data-stroke-note]').innerText(),/重叠/);
      await click('baseline');await settled();assert.equal(await q('[data-valve]').innerText(),'进排气门关闭');
      await scrub('angle',290);await click('sameAngle');await settled();
      assert.equal(await q('[data-scrub=angle]').inputValue(),'290');assert.ok(await pressed('timing','demo'));
      assert.match(await q('[data-overlap]').innerText(),/0°/);
      await select('chain-look','');await guides('chains');
      for(const {key} of guideFields.chains){
        await click(key,'pin');await pixels(key+' 链传动');assert.ok(await pressed('macro'));
        assert.equal(await sel('chain-look').inputValue(),key);
        assert.equal(await q('.room-vvt').isVisible(),['inGear','outGear'].includes(key));
        await click('macro');await guides('chains');
      }
      await click('play');await scrub('retard',0);
      assert.equal(await button('play').getAttribute('aria-label'),'播放');
    }
    if(key==='diff'){
      await guides('axle');
      for(const [pin,part,tool] of [['leftAxle','halfshaft','leftAxle'],['rightAxle','halfshaft','rightAxle'],['pinion','pinion','pinion'],['crown','crown','crown']]){
        await click(pin,'pin');await settled();
        assert.equal(await q('.room-spot a').getAttribute('href'),'#part/'+part);
        assert.equal(await q('.room-spot [data-tray]').getAttribute('data-tool'),tool);
        await click('dismiss');await guides('axle');
      }
      const outputs=[['60','60','60'],['47.9','60','72.1'],['72.1','60','47.9'],['0','60','120'],['120','60','0'],['−60','0','60']];
      for(const [i,rates] of outputs.entries()){
        await select('corner',i);await settled();
        assert.deepEqual(await q('.room-meters b').allTextContents(),rates);
        assert.match(await q('[data-room-angle]').innerText(),/137°/);
      }
      await select('corner',0);await click('macro');await pixels('直行随壳观察');
      assert.match(await q('.room-explain').innerText(),/随壳/);
      await scrub('angle',212);assert.ok((await pixels('直行小齿轮不自转')).diff<10);
      await select('corner',1);await scrub('angle',260);await changed('转弯小齿轮开始自转',200);
      await click('macro');await settled();
    }
    if(key==='susp'){
      await click('rubber');await changed('带轮悬架',300);
      for(const amp of [20,40,60]){
        await select('amplitude',amp);await scrub('angle',90);await pixels('压缩');
        assert.equal(await q('.room-meters b').first().innerText(),amp+' mm');
        await scrub('angle',270);await changed('回弹',140);
        assert.equal(await q('.room-meters b').first().innerText(),'-'+amp+' mm');
      }
      await click('macro');await changed('剖视',240);assert.match(await q('.room-explain').innerText(),/节流孔/);
      await scrub('angle',90);await changed('示意油流',100);
      await click('macro');await settled();assert.ok(await pressed('rubber'));
    }
    if(key==='fluid'){
      await click('macro');await pixels('片组间隙');
      for(const [i,speed] of [[3,'1800'],[0,'0'],[1,'972'],[2,'1602']]){
        await select('coupling',i);await settled();
        assert.deepEqual(await q('.room-meters b').allTextContents(),['1800',speed,String(1800-speed)]);
        if(i===3||i===0)await changed('锁止或分离 '+i,150);
      }
      await click('macro');await settled();
    }
    if(key==='nine'){
      await guides('nine');
      for(const id of [1,2,3,4]){
        await pixels('四排联动全景');await click('P'+id,'pin');await changed('行星排 P'+id,200);assert.ok(await pressed(id,'row'));
        assert.ok((await q('[data-row-note]').innerText()).startsWith('P'+id+' ·'));
        await click('macro');await settled();
      }
      const output=q('[data-row="3"] span').nth(1);
      for(const [i,rpm] of ['327','540','778','1084','1487','1800','2081','2512','2993','−365'].entries()){
        await select('gear9',i+1);await settled();assert.equal(await output.innerText(),rpm);
        assert.match(await q('[data-room-angle]').innerText(),/137°/);
        if(i===5)assert.deepEqual(await q('.room-rows button span').allTextContents(),Array(12).fill('1800'));
      }
      assert.match(await q('.room-explain').innerText(),/倒挡接合推演/);
      await scrub('angle',195);await changed('倒挡',70);
      await click(3,'row');await settled();assert.ok(await pressed(3,'row'));
      await click(3,'row');await guides('nine');
    }
    if(key==='drive'){
      await click('labels');await settled();assert.equal(await q('[data-pin]:visible').count(),0);
      await click('labels');await guides('drive');
      await canvas.focus();await page.keyboard.press('ArrowLeft');await guides('drive');
      await click('reset');await settled();
      await click('shell');await changed('车身参照',300);await guides('drive');
      await click('macro');await settled();assert.ok(!await pressed('shell'));
      await click('macro');await settled();assert.ok(await pressed('shell'));
      await click('shell');await changed('移开车身参照',300);
      for(const id of Object.keys(driveStops)){
        await click(id,'pin');await settled();assert.equal(await sel('station').inputValue(),id);
        assert.equal(await q('.room-explain p').innerText(),driveStops[id].text);
        await click('macro');await changed('动力特写 '+id,300);await click('macro');await settled();
      }
      await click('traceOff');await settled();assert.equal(await sel('station').inputValue(),'');
      await select('ratio',2);assert.match(await q('[data-room-angle]').innerText(),/137°/);
      assert.deepEqual(await q('.room-meters b').allTextContents(),['1800','540','180']);
    }
    if(key==='oil'||key==='fuel'){
      const oil=key==='oil',field=oil?'eccentric':'cutoff';
      await scrub('angle',90);await pixels('泵工作相位 '+key);
      await scrub(field,oil?0:80);await changed('改变排量 '+key,50);
      assert.deepEqual((await q('.room-meters b').allTextContents()).slice(0,1),[oil?'不变':'回流']);
      await scrub(field,oil?5.5:20);await changed('高供油量 '+key,50);
      const meters=await q('.room-meters b').allTextContents();
      if(oil)assert.equal(meters[0],'排油');else assert.deepEqual(meters,['压送','20%','30%']);
      await q(`.room-explain [data-tray="${key}"]`).click();await settled();
      const part=oil?'blade6':'check';await select('piece',part);
      await q(`.room-bench [data-watch="${key}"]`).click();await settled();
      await q(`.room-explain [data-tray="${key}"]`).click();await settled();
      assert.equal(await sel('piece').inputValue(),part);await click('motion','room-mode');
    }
    if(['lifter','tail','wiper'].includes(key)){
      await scrub('angle',180);await settled();
      const out=await q('.room-meters b').allTextContents();
      if(key==='lifter')assert.deepEqual(out,['400 mm','1.52','2.45']);
      if(key==='tail'){
        assert.deepEqual(out.slice(0,2),['84°','552 mm']);
        await click('macro');await pixels('尾门丝杠');await click('followNut');await changed('跟随螺母',150);
        assert.ok(await pressed('followNut'));
        for(const v of [100,4,180]){await scrub('angle',v);await pixels('跟随螺母 '+v);}
        await click('followNut');await changed('回到丝杠全长',150);await click('macro');
      }
      if(key!=='tail'){
        const readout=await q('.room-meters b').allTextContents();
        await click('onCar');await changed('装车 '+key,500);
        assert.ok(await pressed('onCar'));
        assert.deepEqual(await q('.room-meters b').allTextContents(),readout);
        await scrub('angle',25);await changed('装车运动 '+key,220);
        await click('onCar');await changed('返回机构 '+key,500);
        assert.equal(await pressed('onCar'),false);
        assert.match(await q('[data-room-angle]').textContent(),/25°/);
        await click('onCar');await click('macro');await changed('切到机构特写 '+key,500);
        assert.ok(await pressed('macro'));assert.equal(await pressed('onCar'),false);
        await click('macro');await settled();
      }
      if(key==='wiper'){
        assert.equal(out[2],'回刮');await scrub('angle',90);await settled();
        assert.equal((await q('.room-meters b').allTextContents())[2],'去程');
      }
      await q(`.room-explain [data-tray="${key}"]`).click();await settled();
      assert.equal(await sel('scope').inputValue(),key);
      const part=({lifter:'drum',tail:'nut',wiper:'crank'})[key];
      await select('piece',part);await q(`.room-bench [data-watch="${key}"]`).click();await settled();
      await q(`.room-explain [data-tray="${key}"]`).click();await settled();
      assert.equal(await sel('piece').inputValue(),part);
      await click('motion','room-mode');
    }
    if(key==='gear'||key==='drive'){
      const tab=key==='gear'?'trans':'ratio',options=await sel(tab).evaluate(el=>Array.from(el.options,o=>o.value));
      assert.equal(options.length,key==='gear'?4:9);
      for(const value of options){
        await select(tab,value);await scrub('angle',111);await pixels(tab+' '+value);
        assert.doesNotMatch(await q('.room-meters').innerText(),/NaN|undefined|Infinity/);
      }
    }
  }
  await select('tempo',.5);await click('rewind');await pixels('rewind');
  await click('play');await page.waitForFunction(()=>+document.querySelector('[data-scrub=angle]').value>3);
  await click('play');await changed('real time');const paused=await q('[data-scrub=angle]').inputValue();
  await page.waitForTimeout(180);assert.equal(await q('[data-scrub=angle]').inputValue(),paused);
  await q('.room-explain [data-tray=brake]').click();await select('piece','disc');
  await q('.room-bench [data-watch=brake]').click();assert.ok(await pressed('brake','demo'));
  console.log('All motion scenes, angle scrubbing, macros, 4 planetary modes, 4 linked rows × 10 gears, 9 drive ratios, play/pause and bench links OK');

  // Long linked lessons on short laptops must not scroll the actual
  // mechanism or its controls off screen while the lower panel is read.
  await page.setViewportSize({width:1140,height:630});
  await click('timing','demo');await scrub('advance',19);await click('exchange');
  await click('sameAngle');await settled();
  for(const block of ['start','end']){
    await room.evaluate((el,block)=>el.scrollIntoView({block}),block);
    const deck=await q('.room-view').boundingBox();
    assert.ok(deck.y>=-1&&deck.y+deck.height<=631,'sticky mechanism '+JSON.stringify(deck));
  }
  await click('baseline');await click('brake','demo');
  for(const [width,height] of [[1024,768],[768,1024],[568,320],[390,844],[320,720]]){
    await page.setViewportSize({width,height});
    for(const mode of ['steps','motion','free']){
      await click(mode,'room-mode');await canvas.scrollIntoViewIfNeeded();await pixels(width+' '+mode);await layout(width+' '+mode);
    }
    if(width===320||width===768){
      await click('motion','room-mode');await click('engine','demo');await settled();
      assert.equal(await q('[data-chamber]:visible').count(),4);await layout(width+' 逐缸');
      await click('accessory','demo');await guides('belt');await layout(width+' 附件带');
      await click('timing','demo');await guides('chains');await layout(width+' 双链');
      await click('diff','demo');await guides('axle');await layout(width+' 后桥');
      await click('nine','demo');await guides('nine');await layout(width+' 9G');
      await q('.room-rows [data-row="4"]').evaluate(el=>el.scrollIntoView({block:'end'}));
      const rect=await canvas.boundingBox();assert.ok(rect.y>=0&&rect.y+rect.height<height,'deck should stay visible above the controls');
      await click('drive','demo');await guides('drive');
      await click('steps','room-mode');
      for(const scope of ['wheel','engine','gear','brake','boost','fluid','susp','diff','timing','accessory','oil','fuel','lifter','tail','wiper']){
        await select('scope',scope);await click('separate');await guides(scope);await layout(width+' '+scope);await click('separate');
      }
      await click('free','room-mode');
    }
    if(width===390){
      const cdp=await page.context().newCDPSession(page),bb=await canvas.boundingBox();
      const touch=(type,dist)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dist?[-1,1].map((v,id)=>({id,x:bb.x+bb.width/2+dist*v,y:bb.y+bb.height/2})):[]});
      await touch('touchStart',35);await touch('touchMove',46);await touch('touchMove',65);await touch('touchEnd');
      await changed('双指缩放',400);await cdp.detach();
    }
  }
  await page.setViewportSize(viewport);await click('reset');await canvas.scrollIntoViewIfNeeded();await pixels('原位');
  await page.emulateMedia({reducedMotion:'no-preference'});await click('hood','leaf');
  await page.waitForSelector('.showroom[data-busy=yes]');await page.waitForTimeout(180);await click('hood','leaf');
  await settled();assert.equal(await pressed('hood','leaf'),false);
  const residual=await pixels('反向开合');assert.ok(residual.diff<10,`residual: ${residual.diff}`);
  await page.emulateMedia({reducedMotion:'reduce'});
  // Interrupt a preset in the same task, before the 580 ms flight can finish.
  // Keep focus on the cabin button: Enter in search must not click it again.
  await click('cab','place');await settled();await button('cab','place').focus();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await sel('viewpoint').evaluate(el=>{
    el.value='top';el.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('[data-search]').click();
  });
  assert.equal(await room.getAttribute('data-busy'),'yes');
  await page.locator('dialog input').fill('曲轴');await page.locator('dialog input').press('Enter');
  await page.waitForSelector('.part-card');await page.goBack();
  await pixels('搜索后返回俯视');assert.equal(await sel('viewpoint').inputValue(),'top');
  await page.emulateMedia({reducedMotion:'reduce'});
  await select('viewpoint','side');await settled();await select('viewpoint','top');
  const topAgain=await pixels('重新选择俯视');
  assert.ok(topAgain.diff<10,`restored preset differs by ${topAgain.diff} pixels`);
  for(const [how,id,scope,key] of [
    ['watch','damper','susp','macro'],['watch','rack-pinion','steer','macro'],['watch','inlet','engine','macro'],
    ['watch','runner','fluid'],['watch','spider','diff','macro'],['watch','rear-shaft','drive','rear-shaft'],
    ['bench','washer','car','washer'],['bench','lockup','fluid','plate1'],['bench','bolts','wheel','bolt0'],
    ['watch','oilchain','timing','macro'],['watch','phaser','timing','macro'],['bench','chain','timing','main'],
    ['watch','meter','fuel','macro'],['watch','oilpump','oil'],
    ['bench','hpfp','fuel','plunger'],['bench','oilvalve','oil','pilot'],
    ['watch','pump','accessory','macro'],['bench','belt','accessory','belt'],
    ['watch','lift-motor','tail','macro'],['bench','lift-motor','tail','nut'],
    ['watch','wipermotor','wiper','macro'],['bench','wiperlink','wiper','link'],
    ['watch','windowmotor','lifter','macro'],['bench','guide-window','lifter','railL'],
    ['bench','crown','diff','crown'],['bench','outlet','engine','valve8']
  ]){
    await page.evaluate(id=>{location.hash='part/'+id;},id);
    await page.locator(`.part-card a[href="#home/${how}/${id}"]`).click();
    await pixels(how+': '+id);
    assert.ok(await page.locator(`.home-caption a[href="#part/${id}"]`).isVisible());
    if(how==='watch'){
      assert.ok(await pressed(scope,'demo'),id);
      if(key==='macro')assert.ok(await pressed('macro'));
      else if(key)assert.equal(await sel('station').inputValue(),key);
    }else{
      assert.equal(await sel('scope').inputValue(),scope);assert.equal(await sel('piece').inputValue(),key);
      assert.equal(await pressed('inspect'),scope==='car');
      if(scope!=='car')assert.equal(await q('[data-scrub=separate]').inputValue(),'100');
    }
  }
  await q('.room-bench .room-guide a[href="#part/outlet"]').click();await page.waitForSelector('.part-card');
  await page.goBack();await pixels('词条历史恢复');
  assert.equal(await sel('piece').inputValue(),'valve8');assert.equal(await q('[data-scrub=separate]').inputValue(),'100');
  console.log('26 part → live mechanism / selected piece journeys plus return to exploded tray OK');
  await checkLinks({page,pixels,scrub,click,select});
  await page.goto(new URL('../index.html#home/spread',import.meta.url).href);
  await q('[data-act=spread][aria-pressed=true]').waitFor();
  await pixels('README 整车爆炸图');
  assert.equal(await q('[data-scrub=spread]').inputValue(),'100');
  await click('fold');await changed('从分享入口复装整车',300);
  async function returnFromPart(link,rotate=false){
    await click('spreadPlay');
    await page.waitForFunction(()=>{
      const v=Number(document.querySelector('[data-scrub=spread]').value);return v>25&&v<72;
    });
    await click('spreadPlay');await pixels('暂停拆解');
    const value=await q('[data-scrub=spread]').inputValue();
    assert.ok(+value>0&&+value<100);
    await link.click();await page.waitForSelector('.part-card');
    await page.goBack();const restored=await pixels('暂停后从词条返回整车');
    assert.equal(await q('[data-scrub=spread]').inputValue(),value);
    assert.match(await button('spreadPlay').innerText(),/继续/);
    assert.ok(restored.diff<10,`restored ${value}% frame changed: ${restored.diff}`);
    if(rotate){
      await page.goForward();await page.waitForSelector('.part-card');
      await page.setViewportSize({width:390,height:844});await page.goBack();
      assert.equal((await pixels('竖屏返回暂停画面')).border,0);
      await page.setViewportSize({width:844,height:390});await settled();
      await button('spreadPlay').evaluate(el=>el.scrollIntoView({block:'center'}));await settled();
      const box=await canvas.boundingBox();
      assert.ok(box.y>=-1&&box.y+box.height<=391,`横屏操作时看不到整车：${JSON.stringify(box)}`);
      assert.equal(await q('[data-scrub=spread]').inputValue(),value);
      await layout('横屏继续拆解');
    }
    await click('spreadPlay');await settled();
    assert.equal(await q('[data-scrub=spread]').inputValue(),'100');
    if(rotate){
      assert.equal((await pixels('转屏后展开至终点')).border,0);
      await click('spreadPlay');
      await page.waitForFunction(()=>{
        const v=Number(document.querySelector('[data-scrub=spread]').value);return v>35&&v<85;
      });
      await click('spreadPlay');
      assert.equal((await pixels('自动复装中途也能看全车')).border,0);
      assert.match(await button('spreadPlay').innerText(),/继续/);
      await click('spreadPlay');await settled();
      assert.equal(await q('[data-scrub=spread]').inputValue(),'0');
      await page.setViewportSize(viewport);await settled();
    }
  }
  await returnFromPart(q('.room-explode a[href="#part/unibody"]'));
  await page.goto(new URL('../index.html#home/watch/piston',import.meta.url).href);
  await q('[data-demo=engine][aria-pressed=true]').waitFor();await settled();
  await click('steps','room-mode');await settled();
  await click('spread');await settled();await click('fold');await settled();
  await returnFromPart(page.locator('.home-caption a[href="#part/piston"]'),true);
  await page.goto(new URL('../index.html#home/watch/oilchain',import.meta.url).href);
  await q('[data-demo=timing][aria-pressed=true]').waitFor();await settled();
  await scrub('angle',710);await click('play');
  await page.waitForFunction(()=>Number(document.querySelector('[data-scrub=angle]').value)<200);
  await click('play');await scrub('angle',0);await settled();
  assert.equal(await q('[data-scrub=angle]').inputValue(),'0');
  assert.equal(await q('.room-meters b').first().textContent(),'0°');
  await scrub('angle',720);await settled();
  assert.equal(await q('[data-scrub=angle]').inputValue(),'720');
  assert.equal(await q('.room-meters b').first().textContent(),'360°');
  console.log('Restored paused explosion and second-turn slider endpoints OK');
  assert.deepEqual(errors,[]);console.log(`${browser.version()} offline: touch zoom, responsive controls and interruption OK; zero remote requests or errors`);
}finally{
  if(errors.length)console.error(errors);
  await browser.close();
}
