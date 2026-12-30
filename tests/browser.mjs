import {chromium,webkit} from 'playwright';
import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {systems,parts} from '../src/catalog.mjs';
import {experiments} from '../src/labs.mjs';
import {references} from '../src/vehicle.mjs';
import {readingPaths} from '../src/paths.mjs';
import {makeChassis} from '../src/model.mjs';
import {verifyFlows} from './flows.mjs';

const url=new URL('../index.html',import.meta.url);
const html=await readFile(url,'utf8');
assert.match(html,/<!doctype html>/);
for(const file of ['LICENSE','THIRD_PARTY_NOTICES.md']){
  const text=await readFile(new URL('../'+file,import.meta.url),'utf8');
  assert.ok(html.includes(text),`offline build missing ${file}`);
}
assert.ok(!/<script[^>]+src=|<link[^>]+stylesheet|@import\s|<iframe\s/i.test(html));
const engine=process.env.WEBKIT?webkit:chromium;
const browser=await engine.launch(process.env.WEBKIT?{}:{channel:process.env.BROWSER_CHANNEL||'chrome'});
const errors=[],remote=[];
async function init(width,height,noGL=false){
  // WebKit's offline flag prevents even the initial file: navigation; reject all HTTP(S) at the route layer instead.
  const page=await browser.newPage({viewport:{width,height},offline:engine===chromium,reducedMotion:'reduce'});
  if(engine===webkit)await page.route(/^https?:/,route=>route.abort('internetdisconnected'));
  page.setDefaultTimeout(Number(process.env.ATLAS_TEST_TIMEOUT)||5500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  if(noGL)await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};});
  await page.goto(url.href);await page.waitForSelector('.showroom canvas,.room-static');
  return page;
}
async function nav(page,path){
  await page.evaluate(p=>{location.hash=p;},path);
  await page.waitForFunction(p=>document.body.dataset.route===p,path);
}
async function fits(page){
  const w=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
  assert.ok(w[0]<=w[1]+1,`${page.url()}: body overflow ${w}`);
}
// Check the actual text boxes: font metrics differ between browser engines.
function interferingNotes(svg){
  const bounds=svg.getBoundingClientRect(),u=svg.viewBox.baseVal.width/bounds.width;
  const labels=[...svg.querySelectorAll('text')].map(t=>({label:t.textContent,r:t.getBoundingClientRect()}));
  const problems=[];
  for(const [i,{label,r}] of labels.entries()){
    if(!r.width||!r.height||r.left<bounds.left-.5||r.right>bounds.right+.5||r.top<bounds.top-1.5||r.bottom>bounds.bottom+1.5)problems.push(label);
    for(const b of labels.slice(0,i)){
      const dx=Math.min(b.r.right,r.right)-Math.max(b.r.left,r.left),dy=Math.min(b.r.bottom,r.bottom)-Math.max(b.r.top,r.top);
      if(dx*u>2&&dy*u>3)problems.push([label,b.label]);
    }
  }
  return problems;
}
function blockedLeaders(svg){
  const box=svg.getBoundingClientRect(),scale=box.width/svg.viewBox.baseVal.width;
  const notes=[...svg.querySelectorAll('text')].filter(t=>!t.closest('.plate-label')).map(t=>t.getBoundingClientRect());
  const targets=[...svg.querySelectorAll('[data-pin]')].map(el=>{
    const b=el.getBoundingClientRect();
    return [el.dataset.pin,b.x+b.width/2,b.y+b.height/2];
  });
  const blocked=[];
  for(const wire of svg.querySelectorAll('[data-wire]')){
    const path=wire.querySelector('path'),length=path.getTotalLength(),id=wire.dataset.wire;
    for(let i=22;i<length;i+=2){
      const p=path.getPointAtLength(i),x=box.x+p.x*scale,y=box.y+p.y*scale;
      if(notes.some(r=>x>=r.left-scale&&x<=r.right+scale&&y>=r.top-scale&&y<=r.bottom+scale)||
        targets.some(([k,u,v])=>k!==id&&Math.hypot(x-u,y-v)<12*scale)){
        blocked.push(id);break;
      }
    }
  }
  return blocked;
}
try{
  const p=await init(1440,950);
  await fits(p);await nav(p,'home/photo');
  await fits(p);assert.equal(await p.locator('.locator a').count(),8);
  await p.locator('.locator a[href="#part/piston"] .map-dot').click();
  await p.waitForSelector('.plate');
  assert.match(await p.locator('.part-card').innerText(),/活塞/);
  await p.click('.part-card [data-ref="9"]');
  assert.match(await p.locator('dialog .jump-page').getAttribute('href'),/#page=22$/);
  await p.keyboard.press('Escape');
  await p.locator('[data-label="crank"]').click();
  assert.equal(await p.locator('.path-list a[aria-current]').getAttribute('href'),'#part/crank');
  await p.locator('[data-bookmark="crank"]').click();
  await p.locator('[data-done="crank"]').click();
  await p.reload();await p.waitForSelector('.plate');
  assert.equal(await p.locator('[data-bookmark="crank"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('[data-done="crank"]').getAttribute('aria-pressed'),'true');
  if(engine===chromium){
    // Each tab has its own JS heap, but both open the same local document.
    const [other]=await Promise.all([p.waitForEvent('popup'),p.evaluate(()=>{window.open('#part/piston','_blank');})]);
    try{
      await other.waitForSelector('[data-done=piston]');
      await p.click('[data-bookmark=crank]');
      await other.click('[data-bookmark=piston]');
      await nav(other,'part/crank');
      assert.equal(await other.getAttribute('[data-bookmark=crank]','aria-pressed'),'false');
      await other.click('[data-done=crank]');
      await p.waitForSelector('[data-done=crank][aria-pressed=false]');
      await p.click('[data-bookmark=crank]');await p.click('[data-done=crank]');
      await other.reload();await other.waitForSelector('[data-bookmark=crank][aria-pressed=true]');
      await p.click('.library-btn');await p.waitForSelector('dialog .continue[href="#part/crank"]');
      await nav(other,'part/piston');await other.waitForSelector('[data-bookmark=piston][aria-pressed=true]');
      await p.waitForSelector('dialog .continue[href="#part/piston"]');
      await p.keyboard.press('Escape');
      await other.click('[data-bookmark=piston]');
    }finally{await other.close();}
    console.log('Two tabs: bookmarks, removal, progress and reload OK');
  }
  await p.keyboard.press('/');await p.fill('dialog input[type=search]','ABS');await p.keyboard.press('Enter');
  await p.waitForSelector('[data-pin="abs"].on');
  await p.locator('[data-photo="disc"]').first().click();
  await p.waitForSelector('dialog[open] img');assert.ok(await p.locator('dialog[open]').innerText().then(t=>t.includes('Atharv Chandel')));
  await p.keyboard.press('Escape');
  let count=0;
  for(const s of systems){
    await nav(p,'part/'+s.parts[0].id);await fits(p);
    assert.equal(await p.locator('.plate [data-pin]').count(),s.parts.length);
    assert.deepEqual(await p.locator('.plate svg').evaluate(blockedLeaders),[],s.key+' 引线遮挡注释或经过其他定位点');
    assert.deepEqual(await p.locator('.path-list a').evaluateAll(els=>els.map(a=>a.hash)),readingPaths[s.key].steps.map(k=>'#part/'+k));
    const checked=await p.evaluate(ids=>ids.map(id=>{
      const el=document.querySelector(`[data-pin="${id}"]`);
      el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      const box=el.getBoundingClientRect();
      return el.classList.contains('on') && document.querySelector(`[data-done="${id}"]`)!==null && box.width>0;
    }),s.parts.map(p=>p.id));
    assert.ok(checked.every(Boolean),s.key);count+=checked.length;
  }
  assert.equal(count,parts.length);
  console.log('All diagrams and connected entries:',count);
  await nav(p,'part/piston');await p.click('.path-list [data-step="converter"]');
  await p.waitForSelector('[data-pin="converter"].on');
  await nav(p,'index');assert.equal(await p.locator('.result-item').count(),count);
  await p.fill('main input[type=search]','<img>');await p.waitForSelector('.no-results');
  await p.fill('main input[type=search]','转向外球头');assert.match(await p.locator('.result-item').first().innerText(),/拉杆外球头/);
  for(const [key,e] of Object.entries(experiments)){
    await nav(p,'lab/'+key);await fits(p);
    const inputs=p.locator('.lab-controls input[type=range]');
    assert.equal(await inputs.count(),e.controls.length);
    const chart=p.locator('.lab-graphic svg');
    assert.deepEqual(await chart.evaluate(interferingNotes),[],key+' 初态标注');
    const before=await p.locator('.lab-graphic').innerHTML();
    await inputs.first().press('End');
    const after=await p.locator('.lab-graphic').innerHTML();
    assert.deepEqual(await chart.evaluate(interferingNotes),[],key+' 终态标注');
    assert.ok(before!==after,`实验图未随参数变化：${key}`);
    assert.doesNotMatch(await p.locator('main').innerText(),/NaN|undefined/);
    assert.equal(await p.locator('[data-switch-lab]').inputValue(),key);
    assert.equal(await p.locator('.measurement b').count(),3);
    if(key==='vvt'){
      // Negative angles must play from the beginning rather than jumping to 0.
      await inputs.first().press('Home');await p.click('[data-play]');
      await p.waitForFunction(()=>Number(document.querySelector('#range0').value)>-180);
      assert.ok(Number(await inputs.first().inputValue())<0);
      await p.click('[data-play]');await p.click('[data-reset-lab]');
      assert.equal(await inputs.first().inputValue(),'0');
    }
    if(key==='oil'){
      await p.click('.related [href="#part/oilpump"]');await p.waitForSelector('[data-pin="oilpump"].on');
      await p.goBack();await inputs.first().waitFor();
      assert.equal(await inputs.first().inputValue(),'360');
    }
    if(key==='cycle'&&!process.env.WEBKIT){
      await p.click('[data-engine-mode="3d"]');
      const model=p.locator('.motor-stage canvas[data-ready]');
      await model.waitFor();await p.click('[data-reset-lab]');
      const a=await model.screenshot();await inputs.first().press('Home');
      await p.waitForFunction(()=>document.querySelector('.motor-stage canvas').dataset.angle==='0');
      const b=await model.screenshot();assert.ok(!a.equals(b));
      await p.click('[data-play]');
      await p.waitForFunction(()=>Number(document.querySelector('.motor-stage canvas').dataset.angle)>20);
      await p.click('[data-play]');assert.equal(await p.locator('[data-play]').getAttribute('aria-label'),'播放慢动作');
      await p.click('[data-engine-mode="2d"]');await p.waitForSelector('.lab-graphic svg');
    }
    if(key==='gears'){
      await p.click('.lab-side [data-ref="12"]');
      assert.match(await p.locator('dialog .jump-page').getAttribute('href'),/#page=11$/);
      await p.keyboard.press('Escape');
    }
  }
  await nav(p,'sources');
  const links=await p.locator('.source-list a').evaluateAll(els=>els.map(a=>a.getAttribute('href')));
  assert.deepEqual(links.sort(),Object.values(references).map(v=>v.url).sort());
  await nav(p,'home/model');
  if(!process.env.WEBKIT){
    const canvas=p.locator('canvas[data-ready]');await canvas.waitFor();
    await p.click('[data-view="iso"]');
    await canvas.click();
    assert.equal(await p.getAttribute('[data-view=iso]','aria-pressed'),'true','a click does not rotate the preset');
    await p.click('[data-model=power]');
    assert.equal(await p.getAttribute('[data-view=top]','aria-pressed'),'true');
    await p.click('[data-model=power]');assert.equal(await p.inputValue('[data-model-part]'),'');
    await p.click('[data-view=iso]');await canvas.press('ArrowLeft');
    assert.equal(await p.getAttribute('[data-view=iso]','aria-pressed'),'false');
    await p.click('[data-model="body"]');
    await p.waitForSelector('.body-caption:visible');
    await p.click('[data-view="side"]');
    const area=await canvas.boundingBox();
    const scale=Math.min(area.width/5.27,area.height/2.26);
    const x=area.x+area.width/2-.309*scale,y=area.y+area.height/2-(.83-.79)*scale;
    // Side projection of the near B pillar. Its ghost window must not block the ray.
    await p.mouse.move(x,y);await p.waitForSelector('.model-tip:visible');
    assert.equal(await p.locator('.model-tip').innerText(),'B 柱');
    await p.mouse.click(x,y);
    assert.equal(await p.locator('[data-model-part]').inputValue(),'pillar-b');
    assert.equal(await p.locator('.body-caption').isVisible(),false);
    await p.click('[data-model="body"]');
    await p.mouse.click(x,y);
    assert.notEqual(await p.locator('[data-model-part]').inputValue(),'pillar-b');
    await p.selectOption('[data-model-part]','sidebag');
    assert.equal(await p.locator('[data-model="body"]').getAttribute('aria-pressed'),'true');
    await p.click('.model-info a');await p.waitForSelector('[data-pin="sidebag"].on');
    await p.click('.part-card .model-link');await canvas.waitFor();
    assert.equal(await p.locator('[data-model-part]').inputValue(),'sidebag');
    assert.equal(await p.locator('[data-model="body"]').getAttribute('aria-pressed'),'true');
    await p.click('[data-model="clear"]');await p.click('[data-model="body"]');
    await p.click('[data-view="top"]');await p.click('[data-model="expand"]');
    assert.equal(await p.locator('[data-model="expand"]').getAttribute('aria-pressed'),'true');
    await p.click('[data-model="power"]');
    const track=p.locator('.drive-track');
    assert.equal(await p.locator('[data-model="expand"]').getAttribute('aria-pressed'),'false');
    assert.equal(await track.locator('a').getAttribute('href'),'#lab/split');
    assert.equal(await track.locator('button').count(),12);
    for(const [axle,id] of [['','converter'],['','transfer'],['front','halfshaft'],['rear','halfshaft'],['rear','hub']]){
      const stop=track.locator(`[data-drive="${id}"][data-axle="${axle}"]`);
      await stop.click();
      assert.equal(await stop.getAttribute('aria-pressed'),'true');
      assert.equal(await track.locator('[aria-pressed="true"]').count(),1);
      assert.equal(await p.locator('[data-model-part]').inputValue(),id);
      assert.equal(await p.locator('.model-info a').getAttribute('href'),'#part/'+id);
    }
    await p.click('[data-model="focus"]');
    await p.click('[data-drive="hub"][data-axle="front"]');
    assert.equal(await p.locator('[data-model="focus"]').getAttribute('aria-pressed'),'true');
    await p.click('[data-view="iso"]');
    const ids=new Set();makeChassis().root.traverse(o=>{if(o.isMesh)ids.add(o.userData.part);});
    const actual=await p.locator('[data-model-part] optgroup option').evaluateAll(els=>els.map(el=>el.value));
    assert.deepEqual(actual.sort(),[...ids].sort());
    await p.selectOption('[data-model-part]','rear-shaft');
    assert.equal(await p.locator('[data-model="power"]').getAttribute('aria-pressed'),'false');
    assert.equal(await track.isVisible(),false);
    await p.click('.model-info a[href="#part/rear-shaft"]');
    await p.click('.model-link');await p.waitForSelector('canvas[data-ready]');
    assert.equal(await p.locator('[data-model-part]').inputValue(),'rear-shaft');
    await p.click('[data-enlarge-model]');await p.waitForSelector('dialog canvas[data-ready]');
    await p.click('[data-model="focus"]');
    assert.ok(Number(await p.locator('dialog canvas').getAttribute('data-zoom'))>1.1);
    await p.keyboard.press('Escape');await p.waitForSelector('main .viewer canvas[data-ready]');
    await p.click('[data-model="clear"]');assert.equal(await p.locator('[data-model-part]').inputValue(),'');
    await p.selectOption('[data-model-part]','lt-pump');
    await p.waitForSelector('.model-mark:visible');
    const inspector=p.locator('.model-reading');
    const checkReading=async id=>{
      const q=parts.find(p=>p.id===id);
      assert.equal(await inspector.locator('h2').innerText(),q.name);
      for(const text of [q.where,q.role,q.how])assert.ok((await inspector.innerText()).includes(text),id);
      assert.equal(await inspector.locator('[aria-pressed="true"]').getAttribute('data-model-jump'),id);
      assert.equal(await p.locator('.directory').isVisible(),false);
    };
    await checkReading('lt-pump');
    await p.click('[data-model="focus"]');
    const small=await canvas.boundingBox();
    await p.mouse.move(small.x+small.width/2,small.y+small.height/2);
    await p.waitForSelector('.model-tip:visible');
    assert.equal(await p.locator('.model-tip').innerText(),'低温循环泵');
    await p.click('[data-view="front"]');
    await p.waitForSelector('.model-heading:has-text("正对车头")');
    assert.ok(Number(await canvas.getAttribute('data-zoom'))>5);
    await p.click('[data-model-jump="lt-hose"]');
    await checkReading('lt-hose');
    assert.equal(await p.locator('[data-model="focus"]').getAttribute('aria-pressed'),'true');
    await p.click('[data-model="system"]');
    await p.waitForSelector('[data-model="system"][aria-pressed="true"]');
    assert.equal(await p.locator('[data-model="focus"]').getAttribute('aria-pressed'),'false');
    assert.match(await p.locator('.assembly-caption').innerText(),/进气、增压与排气/);
    await p.selectOption('[data-model-part]','chain');
    assert.match(await p.locator('.assembly-caption').innerText(),/配气与正时/);
    await p.click('[data-model-jump="inlet"]');
    await checkReading('inlet');
    assert.equal(await p.locator('[data-model="system"]').getAttribute('aria-pressed'),'true');
    await p.click('[data-model-jump=""]');
    assert.ok(await p.locator('.directory').isVisible());
    assert.ok(!await inspector.isVisible());
    assert.equal(await p.locator('.assembly-caption').isVisible(),false);
    await p.selectOption('[data-model-part]','tower');
    await p.click('[data-model="focus"]');
    await p.click('[data-model-jump="pillar-b"]');
    await checkReading('pillar-b');
    assert.equal(await p.locator('[data-model="body"]').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('[data-model="focus"]').getAttribute('aria-pressed'),'true');
    await nav(p,'part/ets');await p.click('.part-card .model-link');
    await p.waitForSelector('.model-info a[href="#part/abs"]');
    console.log('Direct 3D selection and two-way links:',actual.length);
  }
  await nav(p,'home/dimensions');assert.match(await p.locator('main').innerText(),/2873/);
  await verifyFlows(p,nav);
  console.log('Navigation, progress, photo credits, search, diagrams, experiments, citations and lessons OK');
  await p.close();
  for(const [w,h] of [[320,720],[390,844],[768,1024],[1024,768],[1280,720]]){
    const page=await init(w,h,true);await fits(page);
    assert.equal(await page.locator('.room-static .locator a').count(),8);
    await nav(page,'lab/oil');
    if(w<=1070){
      await page.selectOption('[data-switch-lab]','fuel');
      await page.waitForFunction(()=>document.body.dataset.route==='lab/fuel');
    }else{
      await page.click('.lab-tabs [href="#lab/fuel"]');await page.waitForSelector('.lab-tabs [href="#lab/fuel"][aria-current]');
    }
    await page.click('[data-zoom-lab]');await fits(page);
    const sheet=page.locator('.lab-graphic');
    const width=await sheet.evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.ok(width>70,'Expanded sheet must allow panning');
    await sheet.evaluate(el=>el.scrollLeft=42);await page.locator('#range0').press('Home');
    assert.ok(Math.abs(42-await sheet.evaluate(el=>el.scrollLeft))<1,'Slider input lost the magnified region');
    await page.click('[data-zoom-lab]');await fits(page);
    assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    for(const route of ['part/piston','part/converter','learn/3/2',...Object.keys(experiments).map(k=>'lab/'+k),'lab/gears/planetary','quiz','quiz/name/wheel','quiz/use/gearbox','index','sources','home/dimensions','home/model']){
      await nav(page,route);await fits(page);
    }
    await page.waitForSelector('.no-gl img');
    assert.ok(await page.locator('.no-gl img').evaluate(async img=>{await img.decode();return img.naturalWidth>=900;}));
    const bare=await page.locator('.no-gl img').getAttribute('src');
    await page.click('[data-static-layer="structure"]');
    const body=await page.locator('.no-gl img').getAttribute('src');
    assert.ok(body!==bare && await page.locator('.no-gl img').evaluate(async img=>{await img.decode();return img.naturalWidth>=900;}));
    await page.click('[data-static-layer="chassis"]');
    await nav(page,'home/model/curtain');await page.waitForSelector('.no-gl .location-ring');
    assert.ok(await page.locator('.no-gl img').getAttribute('src')===body);
    await page.waitForSelector('.no-gl div a[href="#part/curtain"]');
    await page.click('[data-model-jump="sidebag"]');await fits(page);
    assert.equal(await page.locator('.no-gl [data-model-part]').inputValue(),'sidebag');
    assert.equal(await page.locator('.model-reading h2').innerText(),parts.find(p=>p.id==='sidebag').name);
    await page.selectOption('.no-gl [data-model-part]','crank');
    await page.waitForSelector('.no-gl div a[href="#part/crank"]');
    assert.ok(await page.locator('.no-gl img').getAttribute('src')===bare);
    const pin=await page.locator('.no-gl .location-ring').boundingBox(),picture=await page.locator('.no-gl img').boundingBox();
    assert.ok(pin.x>picture.x+picture.width/2 && pin.x+pin.width<picture.x+picture.width && pin.y>picture.y && pin.y+pin.height<picture.y+picture.height);
    await fits(page);await page.click('.location-ring[href="#part/crank"]');await page.waitForSelector('[data-pin="crank"].on');
    await page.click('.part-card a[href="#home/watch/crank"]');
    await page.waitForSelector('.room-static [href="#lab/cycle"]');await fits(page);
    await page.click('.room-static [href="#home/model/crank"]');
    await page.click('.model-reading [href="#home/bench/crank"]');
    await page.waitForSelector('.room-static [href="#part/crank"]');await fits(page);
    await nav(page,'lab/vvt');await page.locator('#range0').press('Home');
    await page.click('.lab-links [href="#home/watch/inlet"]');
    await page.click('.room-static [href="#lab/vvt"]');
    assert.equal(await page.inputValue('#range0'),'-180');
    await nav(page,'lab/cycle');await page.click('[data-engine-mode="3d"]');
    await page.waitForSelector('[data-engine-mode="3d"]:disabled');
    await page.waitForSelector('.lab-graphic svg');
    await page.close();
    console.log('Responsive & no WebGL:',w,h);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  console.log(engine.name(),browser.version(),'offline: zero remote requests; zero page or console errors');
}finally{await browser.close();if(errors.length)console.log(errors.slice(0,4));}
