import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {partById} from '../src/catalog.mjs';

const car=buildCoach(),rig=exhibition(car);
const visible=()=>{const list=[];car.root.traverseVisible(o=>{if(o.isMesh)list.push(o);});return list;};

test('整车、底盘、曲柄共用的选件手势：第二指、拖动折返、丢失捕获及非主键均不触发选件',async()=>{
  const {tapTracker}=await import('../src/studio.mjs');
  const tap=tapTracker();
  const point=(pointerId,x=0,button=0)=>({pointerId,button,clientX:x,clientY:5});
  const a=point(1),b=point(2,10);
  tap.down(a);assert.ok(tap.active());assert.ok(tap.up(point(1,3)));assert.ok(!tap.active());
  for(const move of [false,true])for(const [first,last] of [[a,b],[b,a]]){
    tap.down(a);tap.down(b);if(move)tap.move(point(1,17));
    assert.equal(tap.up(first),false);assert.ok(tap.active());assert.equal(tap.up(last),false);
    assert.ok(!tap.active());
  }
  tap.down(a);tap.move(point(1,7));tap.move(a);assert.equal(tap.up(a),false);
  tap.down(a);tap.cancel(a);assert.equal(tap.up(a),false);
  tap.down(point(1,0,2));assert.equal(tap.up(a),false);
  tap.down(a);assert.equal(tap.up(a),true);
});

test('雨刮、格栅和铰链各有所属：固定盖板另取，后窗刮臂随尾门且不冒充前窗连杆',async()=>{
  const {featureOf}=await import('../src/coach-features.mjs');
  const {spotHTML}=await import('../src/show-ui.mjs');
  rig.free({});
  const find=(root,key)=>root.children.find(m=>m.userData.feature===key);
  const deck=find(car.fixed,'cowl'),front=find(car.fixed,'blade'),rear=find(car.leaves.hatch,'rearBlade');
  const pin=find(car.leaves.hood,'hoodHinge');
  assert.ok(deck&&front&&rear&&pin);
  const pos=o=>new Box3().setFromObject(o,true).getCenter(new Vector3());
  const before=[deck,front,rear,pin].map(pos);
  rig.free({hood:1,hatch:1});car.root.updateWorldMatrix(true,true);
  for(const [i,o] of [deck,front].entries())assert.ok(pos(o).distanceTo(before[i])<1e-8);
  assert.ok(pos(rear).distanceTo(before[2])>.3);assert.ok(pos(pin).distanceTo(before[3])>.04);
  const info=spotHTML(partById.get('blade'),'后备厢',featureOf(rear),null,true);
  assert.match(info,/后窗/);assert.match(info,/对照前雨刮/);
  rig.bench('car',{cowl:1});assert.equal(deck.visible,false);assert.equal(front.visible,true);
  assert.equal(rig.pieceAt(front)?.key,'blade');
  rig.free({});
});

test('点车灯、格栅、仪表或座椅，显示对应实物而不把它说成碰撞横梁、转向柱或气囊',async()=>{
  rig.free({});
  const tags=new Map();
  for(const o of visible())if(o.userData.feature)tags.set(o.userData.feature,o);
  for(const name of ['headlampL','headlampR','grille','dashboard','cluster','display','console','driver','frontPassenger','seatBackL','seatBackM','seatBackR','windscreen','gearcase','cover','rearBumper','frontBumper','mirrorL','mirrorR','doorRelease','doorSwitch','doorAudio','undertray'])assert.ok(tags.has(name),name);
  const {features}=await import('../src/coach-features.mjs');
  const {spotHTML}=await import('../src/show-ui.mjs');
  for(const [tag,mesh] of tags){
    const f=features[tag];assert.ok(f?.name&&f?.role,tag);
    const item=partById.get(mesh.userData.part);
    const text=spotHTML(item,null,f);
    assert.ok(text.includes(f.name)&&text.includes(f.role)&&text.includes('#part/'+item.id),tag);
  }
  assert.deepEqual([...Object.keys(features)].sort(),[...tags.keys()].sort());
});

test('自由取件不把前后保险杠、座舱显示屏或机舱滤清器焊到整个车身上，取走后无悬空副本',()=>{
  const all=rig.bench('car');
  for(const key of ['frontBumper','rearBumper','windscreen','headlampR','headlampL','cluster','display','hand','filter','suction','fan','coil','rail','washer','acpump','alternator','sump','muffler','tank','subfront','subrear','coil-spring','damper']){
    const p=all.find(p=>p.key===key);assert.ok(p,key);
    rig.bench('car',{[key]:1});
    for(const o of visible())assert.notEqual(rig.pieceAt(o)?.key,key);
  }
  rig.free({});
});

test('右前车轮可沿轴线依次拆下五根螺栓、轮心盖、轮辋与轮胎；零件不与其它轮共用位置',()=>{
  const pieces=rig.bench('wheel');
  assert.equal(pieces.filter(p=>p.part==='bolts').length,5);
  for(const key of ['cap','rim','tyre','valve'])assert.ok(pieces.some(p=>p.key===key),key);
  const centres=[];
  for(const p of pieces){
    rig.bench('wheel',{},p.key);car.root.updateMatrixWorld(true);
    const list=visible();assert.ok(list.length,p.key);
    const box=new Box3();for(const o of list){box.expandByObject(o,true);assert.equal(rig.pieceAt(o),p);}
    const centre=box.getCenter(new Vector3());assert.ok(centre.z>.7&&centre.x>1,p.name);
    if(p.part==='bolts')centres.push(centre);
  }
  for(const [i,c] of centres.entries())for(const d of centres.slice(i+1))assert.ok(c.distanceTo(d)>.052);
  rig.free({});
});
