// Shared fixture: run these trips through native links in the actual offline
// application. No direct scene hooks or artificial hash redirects on return.
import assert from 'node:assert/strict';

export async function checkLinks({page,pixels,scrub,click,select}){
  const lab=page.locator('.lab-controls input');
  const values=()=>lab.evaluateAll(els=>els.map(x=>Number(x.value)));
  const set=async(key,settings)=>{
    await page.evaluate(key=>{location.hash='lab/'+key;},key);
    await page.waitForFunction(key=>document.body.dataset.route==='lab/'+key,key);
    await lab.evaluateAll((els,values)=>{
      els.forEach((input,i)=>input.value=values[i]);
      els[0].dispatchEvent(new Event('input',{bubbles:true}));
    },settings);
  };
  const read=kind=>page.inputValue(`.showroom [data-scrub="${kind}"]`);
  const toRoom=async(part,angle)=>{
    await page.click(`.lab-links a[href="#home/watch/${part}"]`);
    await pixels('实验到三维 '+part);
    assert.equal(await page.getAttribute('.showroom [data-act=play]','aria-label'),'播放');
    if(angle!==null)assert.equal(await read('angle'),String(angle));
    const fits=await page.locator('[data-viewpoint]').evaluate(el=>{
      const s=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');
      ctx.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      return ctx.measureText(el.selectedOptions[0].text).width<=el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1;
    });
    assert.ok(fits,part+' 视角文字截断');
  };
  const toLab=async(key,expected)=>{
    await page.click(`.room-explain a[href="#lab/${key}"]`);
    await lab.first().waitFor();assert.deepEqual(await values(),expected);
  };
  // Even with normal motion preferences, the compared pose must stay still.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await set('vvt',[-5,19,12]);await toRoom('phaser',715);
  assert.equal(await read('advance'),'19');assert.equal(await read('retard'),'12');
  await page.emulateMedia({reducedMotion:'reduce'});
  await click('sameAngle');await pixels('正时链 → 进排气门');
  await click('3','cylinder');await scrub('angle',186);await scrub('retard',17);
  await toLab('vvt',[6,19,17]);
  assert.match(await page.innerText('[data-match-label]'),/3 缸/);
  await toRoom('inlet',186);
  assert.match(await page.innerText('[data-overlap]'),/3 缸.*36°/);
  await scrub('angle',400);await toLab('vvt',[0,19,17]);
  await page.goBack();await pixels('浏览器后退，恢复到选中缸原转角');
  assert.equal(await read('angle'),'400');
  await set('cycle',[720]);await toRoom('piston',720);
  await scrub('angle',312);await toLab('cycle',[312]);
  await set('gears/planetary',[525,2]);await toRoom('planet',525);
  assert.equal(await page.inputValue('[data-trans]'),'2');
  await select('trans',1);await scrub('angle',719);await toLab('gears/planetary',[719,1]);
  await set('gears',[8,3100]);await toRoom('clutches',null);
  assert.equal(await page.inputValue('[data-gear9]'),'8');
  await select('gear9',2);await toLab('gears',[2,3100]);
  await set('closures',[173]);
  for(const [i,part] of ['wiperlink','tailgate','regulator-door'].entries()){
    await toRoom(part,173+i);await scrub('angle',174+i);await toLab('closures',[174+i]);
  }
  await set('oil',[260,5.5,2100]);await toRoom('oilpump',260);
  assert.equal(await read('eccentric'),'5.5');await scrub('eccentric',2.5);
  await toLab('oil',[260,2.5,2100]);
  await set('fuel',[115,85]);await toRoom('hpfp',115);
  assert.equal(await read('cutoff'),'85');await scrub('cutoff',10);
  await scrub('angle',360);await toLab('fuel',[360,10]);
  console.log('10 linked 2D ↔ 3D trips: valve timing, cylinder 3, cycle, two gear rigs, wiper, hatch, window, both pumps and browser back OK');
}
