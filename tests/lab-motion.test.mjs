import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partById,actuators} from '../src/catalog.mjs';
import {resolveRoute} from '../src/learning.mjs';
import {exhibitEntry} from '../src/show-topics.mjs';
import {labPage} from '../src/pages.mjs';
import {experiments,frame} from '../src/labs.mjs';
import {strokeAt} from '../src/physics.mjs';
import {demos,updateMeters} from '../src/show-ui.mjs';
import {planetary,planetPose} from '../src/planetary.mjs';
import {comparisons,roomInput,labInput} from '../src/lab-motion.mjs';

const room=(part,state)=>({...exhibitEntry({part,entry:'watch'}),...state});
test('滑块左右端点要保留圈次；相同的绝对角对应本轮起点或上一轮终点',async()=>{
  const {dialAt,seek,phaseTarget,exchangeAngle}=await import('../src/show-ui.mjs');
  for(const period of [360,720]){
    const base=period*3;
    assert.equal(dialAt(base,period,base),0);assert.equal(dialAt(base,period,base-period),period);
    assert.equal(dialAt(base+period+.3,period,base).toFixed(1),'0.3');
    assert.equal(seek(base,period,21,base),base+21);
    assert.equal(seek(base+period,period,21,base),base+21);
  }
  assert.equal(phaseTarget(720,1,0,720),810);assert.equal(exchangeAngle(720,1,720),720);
  for(const v of [0,1,719,720]){
    const state={values:[v,2],base:720},s=room('planet',roomInput('planetary','planet',state));
    assert.deepEqual(labInput('planetary',s),state);
    const meters=[{},{},{},{}];
    updateMeters(meters,'gear',planetPose(s.angle,2),s.angle,undefined,s.dialBase);
    assert.equal(meters[0].textContent,`${v}°`);
  }
  for(const [key,part,period] of [['cycle','piston',720],['closures','tailgate',360],['fuel','hpfp',360],['oil','oilpump',360]]){
    for(const t of [0,.15,period-.1,period]){
      const s=room(part,{angle:period+t,dialBase:period});
      assert.equal(labInput(key,s).values[0],Math.round(t));
    }
  }
  const cams=[{},{},{}];
  updateMeters(cams,'timing',{intake:375,exhaust:358},720,undefined,720);
  assert.deepEqual(cams.map(n=>n.textContent),['0°','15°','-2°']);
});

test('三维泵与原理图共用工作相位、偏心量或计量阀关闭点，不把转角传给驱动链',()=>{
  for(const [key,part,field,stops] of [['oil','oilpump','eccentric',[0,.5,3.5,6]],['fuel','hpfp','cutoff',[0,15,75,100]]]){
    for(const setting of stops)for(const a of [0,135,360,511,720,1200]){
      const values=[a===0?0:a%360||360,setting];
      const match=labInput(key,room(part,{angle:a,[field]:setting}));
      assert.deepEqual(match?.values,values);
      assert.deepEqual(roomInput(key,part,{values:[...values,2400]}),{angle:values[0],[field]:setting});
    }
  }
  assert.equal(roomInput('oil','oilchain',{values:[37,3,1500]}),undefined);
  assert.equal(labInput('oil',room('oilchain',{angle:8})),undefined);
});

test('每张二维实验图都有可达的具体实物或拆解工位，不把电子控制逻辑当成零件',()=>{
  const sheets={...experiments,planetary};
  assert.deepEqual(new Set(Object.keys(comparisons)),new Set(Object.keys(sheets)));
  for(const [key,opts] of Object.entries(comparisons)){
    const html=key==='planetary'?labPage('gears',key):labPage(key);
    assert.ok(opts.length>0,key);
    for(const {part,href,label} of opts){
      assert.ok(partById.has(part)&&!actuators[part],part);
      assert.ok(label&&html.includes(`href="${href}"`)&&html.includes(label),key+' '+part);
      const route=resolveRoute(href);assert.equal(route.part,part);
      assert.ok(route.entry==='watch'||route.entry==='bench'||route.id==='model');
    }
  }
});

test('四个缸的相对换气角逐度往返：三维使用全局曲轴角，二维用选中缸的上止点',()=>{
  for(let cylinder=1;cylinder<=4;cylinder++)for(let t=-180;t<=180;t++){
    const values=[t,19,12];
    for(const part of ['phaser','inlet']){
      const s=room(part,roomInput('vvt',part,{values,cylinder}));
      assert.equal(s.cylinder,cylinder);assert.equal(s.linked,true);
      assert.equal(strokeAt(s.angle,cylinder).angle,(t+720)%720);
      s.angle+=5*720;
      const match=labInput('vvt',s);
      assert.equal(match.cylinder,cylinder);assert.deepEqual(match.values,values);
    }
  }
  const reset=labInput('vvt',room('phaser',{angle:366,cylinder:1,advance:3,retard:17}));
  assert.deepEqual(reset.values,[0,3,17]);assert.match(reset.note,/上止点/);
  assert.equal(roomInput('vvt','phaser',{values:[-5,19,12]}).angle,715);
  assert.equal(roomInput('vvt','inlet',{values:[5,19,12]}).angle,5);
});

test('带回同一相位或挡位：保留终点和已选气缸，不将倒挡映射成第九挡',()=>{
  for(const [key,period,parts] of [['cycle',720,['piston']],['closures',360,['regulator-door','tailgate','wiperlink']]]){
    for(const part of parts)for(const angle of [0,1,154,period-1,period,period*3,period*4+113.4]){
      const match=labInput(key,room(part,{angle,cylinder:3}));
      assert.equal(match.values[0],angle===0?0:Math.round(angle%period||period));
      const next=roomInput(key,part,match);
      assert.equal(next.angle,match.values[0]);
      if(key==='cycle')assert.equal(next.cylinder,3);
    }
  }
  for(let gear=1;gear<=9;gear++){
    const next=room('clutches',roomInput('gears','clutches',{values:[gear,3100]}));
    assert.equal(next.gear9,gear);assert.equal(next.rpm,undefined);
    assert.deepEqual(labInput('gears',next).values,[gear]);
  }
  assert.equal(labInput('gears',room('clutches',{gear9:10})).values,undefined);
  assert.equal(roomInput('gears','converter',{values:[2,1800]}),undefined);
  assert.equal(roomInput('cycle','phaser',{values:[62]}),undefined);
  assert.equal(labInput('vvt',{mode:'free',demo:'engine'}),undefined);
  assert.equal(labInput('cycle',room('pump',{angle:56})),undefined);
});

test('单排行星在第 N 圈往返：白点用累计相位，读数用本次双圈输入，换接法重置基准',()=>{
  assert.equal(demos.gear.period,planetary.controls[0].max);
  for(const trans of [0,1,2,3])for(const angle of [0,45,360,542,720,1777,2160,8239]){
    const m=labInput('planetary',room('planet',{angle,trans}));
    const q=roomInput('planetary','planet',m);
    assert.equal(q.angle,angle);assert.equal(q.trans,trans);
    const raw=frame('gears',[angle,trans],'planetary'),shown=frame('gears',m.values,'planetary',m.base);
    const bodies=s=>[...s.svg.matchAll(/data-piece="[^"]+" transform="([^"]+)"/g)].map(x=>x[1]);
    assert.ok(bodies(raw).length>4);assert.deepEqual(bodies(raw),bodies(shown));
    assert.deepEqual(frame('gears',m.values,'planetary').metrics,shown.metrics);
    const meters=[{},{},{},{}];updateMeters(meters,'gear',planetPose(angle,trans),angle);
    const p=planetPose(m.values[0],trans);
    assert.deepEqual(meters.slice(0,3).map(x=>parseFloat(x.textContent)),[p.sun,p.carrier,p.ring].map(v=>Number((Math.round(v*10)/10).toString())));
  }
});
