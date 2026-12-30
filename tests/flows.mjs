// Exercise the single-file app through actual links, dialogs, downloads and controls.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessons,media,quiz} from '../src/learning.mjs';
import {parts,partById} from '../src/catalog.mjs';
import {references} from '../src/vehicle.mjs';
import {studyFile} from '../src/export.mjs';

async function walkthrough(p,nav){
  let count=0;
  for(const [i,lesson] of lessons.entries()){
    await nav(p,`learn/${i}/0`);
    for(const [j,key] of lesson.steps.entries()){
      await p.waitForSelector(`[data-pin="${key}"].on`);
      assert.equal(await p.locator('.lesson-cue p').innerText(),lesson.cues[j]);
      assert.equal(await p.locator('.chain [aria-current]').getAttribute('href'),`#learn/${i}/${j}`);
      assert.equal(await p.locator('.part-name h2').innerText(),partById.get(key).name);
      if(!j){
        await p.click('.part-nav [aria-label="下一个零件"]');
        await p.click('[data-back-step]');
        assert.equal(await p.locator('[data-back-step]').isVisible(),false);
        assert.ok(await p.locator(`[data-pin="${key}"].on`).isVisible());
      }
      count++;
      await p.click('[data-lesson-next]');
    }
    await p.waitForSelector('.lab-controls');
    assert.equal(new URL(p.url()).hash,'#lab/'+lesson.lab);
  }
  console.log('Guided steps, return from neighbouring entries, final experiment links:',count);
}

async function quizRuns(p,nav){
  await nav(p,'quiz');
  for(const wrong of [true,false]){
    for(const [i,q] of quiz.entries()){
      const answer=wrong&&i===0?(q.answer+1)%q.choices.length:q.answer;
      await p.click(`[data-answer="${answer}"]`);
      assert.equal(await p.locator('[data-answer]:disabled').count(),q.choices.length);
      assert.equal(await p.locator('[data-answer].correct').getAttribute('data-answer'),String(q.answer));
      assert.equal(await p.locator('[data-answer].wrong').count(),Number(answer!==q.answer));
      assert.ok((await p.locator('.feedback').innerText()).includes(q.why));
      assert.equal(await p.locator('.question-actions a').getAttribute('href'),'#part/'+q.id);
      await p.click('[data-next-question]');
    }
    assert.equal(await p.locator('.quiz-finish h2').innerText(),`${quiz.length-Number(wrong)} / ${quiz.length}`);
    assert.equal(await p.locator('.quiz-finish .related a').count(),Number(wrong));
    if(wrong)await p.click('[data-restart]');
  }
  await p.reload();
  assert.ok((await p.locator('.page-title').innerText()).includes(`历史最高 ${quiz.length} 题正确`));
  console.log('Quiz: incorrect answer + review, restart + perfect result, reload:',quiz.length);
}

export async function recallRuns(p,nav){
  await nav(p,'part/thermostat');
  const entry=p.locator('.work-path [href="#quiz/name/cool"]');
  assert.equal(await entry.count(),1,'missing chapter exercise link');await entry.click();
  await p.waitForSelector('[data-recall-system]');
  const chapter=parts.filter(x=>x.system==='cool'),seen=new Set();let first;
  const choices=()=>p.locator('[data-response]').evaluateAll(list=>list.map(el=>el.dataset.response));
  for(const [i] of chapter.entries()){
    const hint=await p.locator('.recall-hint').innerText(),part=chapter.find(x=>`用途：${x.role}。`===hint);
    assert.ok(part);seen.add(part.id);
    const order=await choices();assert.ok(order.includes(part.id));
    if(!i){
      first=part.id;
      await p.reload();await p.waitForSelector('[data-recall-prompt]');
      assert.deepEqual(await choices(),order);
      assert.ok(await p.locator('svg .recall-cover text').first().isHidden());
      const picture=p.locator('.recall-art>svg'),box=()=>picture.getAttribute('viewBox');
      const full=await box();await p.click('[data-detail-view=aim]');
      assert.notEqual(await box(),full);assert.deepEqual(await choices(),order);
      await p.click(`[data-response="${order.find(a=>a!==part.id)}"]`);
      assert.ok(await p.locator('[data-mistake]').isVisible());assert.equal(await box(),full);
      for(const mark of ['aim','mistake']){
        await p.click(`[data-detail-view="${mark}"]`);
        assert.notEqual(await box(),full);
        assert.ok(await picture.evaluate((svg,key)=>{
          const rect=svg.getBoundingClientRect(),pos=svg.querySelector(`[data-${key}]`).getBoundingClientRect();
          return pos.left>rect.left&&pos.right<rect.right&&pos.top>rect.top&&pos.bottom<rect.bottom;
        },mark));
      }
      await p.click('[data-detail-view=full]');assert.equal(await box(),full);
      await p.click('[data-recall-feedback] [data-ref]');await p.waitForSelector('dialog .source-row');await p.keyboard.press('Escape');
      await p.click('.recall-links a:first-child');await p.waitForSelector(`[data-done="${part.id}"]`);
      await p.goBack();await p.waitForSelector('[data-mistake]');
    }else await p.click(`[data-response="${part.id}"]`);
    assert.ok((await p.innerText('[data-recall-feedback]')).includes(part.how));
    await p.click('[data-recall-next]');
  }
  assert.equal(seen.size,chapter.length);
  assert.equal(await p.innerText('.quiz-finish h2'),`${chapter.length-1} / ${chapter.length}`);
  await p.click('[data-recall-retry]');assert.ok((await choices()).includes(first));
  await p.focus(`[data-response="${first}"]`);await p.keyboard.press('Enter');
  assert.equal(await p.locator('[data-mistake]').count(),0);
  await p.click('[data-recall-next]');assert.equal(await p.innerText('.quiz-finish h2'),'1 / 1');
  await p.click('.recall-tabs a[href="#quiz/use/cool"]');
  await p.waitForSelector('[data-response]');await p.selectOption('[data-recall-system]','brakes');
  await p.waitForSelector('body[data-route="quiz/use/brakes"] [data-recall-system]');
  const prompt=await p.innerText('[data-recall-prompt]'),part=parts.find(x=>prompt===x.name+'的主要用途是什么？');
  assert.equal(part.system,'brakes');
  const correct=p.locator(`[data-response="${part.id}"]`);
  assert.ok((await correct.innerText()).includes(part.role));await correct.click();
  await p.reload();await p.waitForSelector('[data-recall-feedback]');
  assert.equal(await p.getAttribute('[data-recall-feedback]','data-part'),part.id);
  await nav(p,'quiz/name/cool');assert.equal(await p.innerText('.quiz-finish h2'),'1 / 1');
  await p.click('[data-recall-reset]');assert.equal(await p.locator('.meter span').count(),chapter.length);
  await p.click('.recall-tabs a[href="#quiz"]');await p.waitForSelector('.self-test');
  assert.ok(await p.locator('.recall-tabs a[href^="#quiz/name/"]').isVisible());
  console.log('Visual recall: chapter, wrong marker, cite/return, retry, uses, change system and reload OK');
}

async function sourcesAndFiles(p,nav){
  await nav(p,'sources');
  for(const filter of [...new Set(Object.values(references).map(r=>r.type))]){
    await p.selectOption('#source-filter',filter);
    assert.equal(await p.locator('.source-list .source-row').count(),Object.values(references).filter(r=>r.type===filter).length);
  }
  for(const kind of ['csv','json']){
    const [file]=await Promise.all([p.waitForEvent('download'),p.click(`[data-export="${kind}"]`)]);
    const expected=studyFile(kind);
    assert.equal(file.suggestedFilename(),expected.filename);
    assert.ok((await readFile(await file.path(),'utf8'))===expected.text,kind);
    await file.delete();
  }
  await p.click('.gallery summary');
  for(const [key,image] of Object.entries(media)){
    const tile=p.locator(`.gallery button[data-photo="${key}"]`);
    await tile.scrollIntoViewIfNeeded();
    assert.ok(await tile.locator('img').evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.alt.length>0;}));
    await tile.click();
    const credit=p.locator('dialog .credit');
    assert.ok((await credit.innerText()).includes(image.author));
    assert.equal(await credit.locator('a').last().getAttribute('href'),image.licenseURL);
    await p.keyboard.press('Escape');
  }
  await p.click('.trim-compare a[href="#part/kick"]');
  await p.waitForSelector('[data-pin="kick"].on');
  await p.click('.part-citations [data-ref="3"]');
  assert.equal(await p.locator('dialog .jump-page').getAttribute('href'),references[3].url+'#page=98');
  await p.keyboard.press('Escape');
  console.log('Downloads byte-verified; all image credits, filters, trim links and manual page OK');
}

async function planetary(p,nav){
  await nav(p,'part/planet');
  await p.click('.part-card [href="#lab/gears/planetary"]');
  await p.waitForSelector('.gear-live');
  await p.locator('#range0').evaluate(el=>{el.value=360;el.dispatchEvent(new Event('input'));});
  for(const [mode,value] of [102.9,257.1,-144,360].entries()){
    await p.click(`[data-option="1:${mode}"]`);
    assert.equal(await p.locator('.measurement b').nth(1).innerText(),value+'°');
    assert.equal(await p.locator('svg [data-piece="planet"]').count(),3);
  }
  await p.click('[data-reset-lab]');
  assert.equal(await p.locator('#range0').inputValue(),'45');
  await p.click('[data-play]');
  await p.waitForFunction(()=>Number(document.querySelector('#range0').value)>49);
  await p.click('[data-play]');
  await p.click('.lab-side [data-ref="12"]');
  assert.match(await p.locator('dialog .jump-page').getAttribute('href'),/#page=33$/);
  await p.keyboard.press('Escape');
  await p.click('.gear-switch a[href="#lab/gears"]');
  await p.waitForSelector('.gear-switch a[aria-current][href="#lab/gears"]');
}

async function restrictedStorage(p,nav){
  await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}});});
  await p.reload();
  await nav(p,'part/piston');
  await p.click('[data-bookmark="piston"]');
  await p.click('[data-done="piston"]');
  await p.click('.library-btn');
  assert.match(await p.locator('.record-info').innerText(),/浏览器限制了本地存储/);
  await p.click('[data-library-tab="done"]');
  assert.equal(await p.locator('dialog .result-item').count(),1);
  await p.keyboard.press('Escape');
  await nav(p,'index');
  await p.selectOption('#filter-system','engine');
  for(const filter of ['saved','known']){
    await p.selectOption('#filter-state',filter);
    assert.equal(await p.locator('.result-item').count(),1);
    assert.equal(await p.locator('.result-item').getAttribute('href'),'#part/piston');
  }
  await p.selectOption('#filter-system','brakes');await p.waitForSelector('.no-results');
  await p.click('[data-clear-filters]');
  assert.equal(await p.locator('.result-item').count(),parts.length);
  await nav(p,'quiz/name/engine');await p.locator('[data-response]').first().click();
  await p.click('[data-recall-next]');assert.equal(await p.locator('.meter .correct,.meter .wrong').count(),1);
  console.log('Browser with denied storage: bookmarks, progress, recall and index filters OK');
}

// WebKit limits replaceState during rapid keyboard/diagram navigation. A
// location.replace fallback must not replace the dialog or the model as well.
export async function limitedHistory(p,nav){
  await nav(p,'part/pcv-part');
  await p.evaluate(()=>{history.replaceState=()=>{throw new DOMException('Rate limited','SecurityError');};});
  await p.click('[data-enlarge]');await p.keyboard.press('ArrowRight');
  const settled=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await settled();
  assert.equal(new URL(p.url()).hash,'#part/pcv-full');
  assert.ok(await p.locator('dialog[open] [data-pin="pcv-full"].on').isVisible(),'hash update dismissed the enlarged drawing');
  await p.keyboard.press('Escape');
  await nav(p,'home/model/piston');
  await p.waitForSelector('.viewer canvas[data-ready],.no-gl .static-map');
  const viewer=await p.locator('.viewer').elementHandle();
  await p.selectOption('[data-model-part]','crank');await settled();
  assert.equal(new URL(p.url()).hash,'#home/model/crank');
  assert.equal(await p.getAttribute('body','data-route'),'home/model/crank');
  assert.ok(await viewer.evaluate(el=>el.isConnected),'hash update replaced the viewer');
  await p.click('.model-reading a[href="#part/crank"]');
  await p.waitForSelector('[data-pin="crank"].on');
  await p.goBack();await p.waitForSelector('body[data-route="home/model/crank"] .model-reading[data-part="crank"]');
  assert.equal(await p.locator('[data-model-part]').inputValue(),'crank');
  console.log('Rate-limited history: enlarged diagram, model selection and back navigation OK');
}

// The initial frame must be useful even when GPU setup is slow. Follow the
// search result while assembly is in progress, rather than waiting a fixed delay.
export async function interruptAssembly(p,nav){
  await nav(p,'part/crank');
  const first=await p.evaluate(()=>new Promise(resolve=>{
    const get=HTMLCanvasElement.prototype.getContext;
    let opened=false;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(type==='webgl2')opened=true;
      return get.call(this,type,...args);
    };
    addEventListener('hashchange',()=>requestAnimationFrame(()=>{
      HTMLCanvasElement.prototype.getContext=get;
      const image=document.querySelector('.showroom .room-film img');
      resolve([opened,image?.src.startsWith('data:image/webp;'),image?.clientWidth>210,
        !!document.querySelector('.showroom [role=status]')]);
    }),{once:true});
    location.hash='home';
  }));
  assert.deepEqual(first,[false,true,true,true],'show the offline preview and navigation before starting WebGL');
  await p.waitForSelector('.showroom[data-busy=no],.room-static');
  if(!await p.locator('.showroom canvas').count())return;
  assert.equal(await p.locator('.showroom .room-film img').count(),0);
  await nav(p,'part/crank');
  const interrupted=await p.evaluate(timeout=>new Promise((resolve,reject)=>{
    function finish(value,error){
      clearTimeout(timer);observer.disconnect();
      if(error)reject(error);else resolve(value);
    }
    const observer=new MutationObserver(()=>{
      try{
        const room=document.querySelector('.showroom');
        if(!room)return;
        if(room.querySelector('canvas,.room-static')){finish('no progress');return;}
        const label=room.querySelector('[data-assembly]');
        if(!label?.textContent.includes('车轮'))return;
        const search=document.querySelector('[data-search]');
        if(!search)throw new Error('Missing search button during assembly');
        search.click();
        const link=document.querySelector('dialog[open] a[href="#part/piston"]');
        link?.click();finish(link?'search':'no link');
      }catch(error){finish(null,error);}
    });
    const timer=setTimeout(()=>finish(null,new Error('Timed out waiting for wheel assembly')),timeout);
    observer.observe(document.querySelector('#content'),{subtree:true,childList:true,characterData:true});
    location.hash='home';
  }),Number(process.env.ATLAS_TEST_TIMEOUT)||14000);
  assert.equal(interrupted,'search');
  await p.waitForSelector('.part-card [data-done=piston]');
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  assert.equal(new URL(p.url()).hash,'#part/piston');
  assert.equal(await p.locator('.showroom').count(),0);
  console.log('First frame before WebGL, interrupted assembly → search → piston OK');
}

export async function verifyFlows(p,nav){
  await nav(p,'content');await p.reload();await p.waitForSelector('.showroom canvas,.room-static');
  await nav(p,'part/pcv-part');
  await p.locator('.skip').focus();await p.keyboard.press('Enter');
  assert.equal(new URL(p.url()).hash,'#part/pcv-part');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'content');
  await p.click('[data-enlarge]');await p.keyboard.press('ArrowRight');
  assert.match(await p.locator('dialog .zoom-desc').innerText(),/全负荷通风阀/);
  await p.keyboard.press('Escape');await p.waitForSelector('main [data-pin="pcv-full"].on');
  await p.click('.part-citations [data-ref="66"]');
  assert.match(await p.locator('dialog .jump-page').getAttribute('href'),/#page=1$/);
  await p.keyboard.press('Escape');
  await walkthrough(p,nav);
  await planetary(p,nav);
  await quizRuns(p,nav);
  await recallRuns(p,nav);
  await sourcesAndFiles(p,nav);
  await interruptAssembly(p,nav);
  await restrictedStorage(p,nav);
  await limitedHistory(p,nav);
}
