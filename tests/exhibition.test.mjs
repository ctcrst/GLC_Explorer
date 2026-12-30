import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCoach} from '../src/coach.mjs';
import {partById} from '../src/catalog.mjs';
const car=buildCoach();
const kit=()=>import('../src/coach-sequence.mjs');
const position=o=>o.getWorldPosition(new T.Vector3());
const visible=g=>{let n=0;g.traverseVisible(o=>{if(o.isMesh)n++;});return n};
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);

test('机油泵单独接收泵轴转速，改变流量而不改变几何排量',async()=>{
  const {oilAt}=await import('../src/circuits.mjs');
  const rig=(await kit()).exhibition(car);
  for(const rpm of [undefined,0,750,3000]){
    const m=rig.motion('oil',90,0,6,{eccentric:4,rpm});
    const expected=oilAt(90,4,rpm??1500);
    near(m.flow,expected.flow);near(m.displacement,expected.displacement);
  }
  rig.free({});
});

test('反复切换透视层，复用材质仍跟随车漆和车灯',async()=>{
  const {finishPaint}=await import('../src/coach-paint.mjs');
  const rig=(await kit()).exhibition(car),m=car.materials,initial=m.dayLed.emissiveIntensity;
  try{
    for(const index of [0,4,2]){
      finishPaint(m,index);m.dayLed.emissiveIntensity=index?3.7:initial;rig.free({},'glass');
      const seen=new Set();
      car.root.traverseVisible(o=>{
        const faded=o.material;
        if(!faded?.transparent||!['paint','dayLed'].includes(faded.name))return;
        seen.add(faded.name);const original=m[faded.name];
        assert.notEqual(faded,original);assert.ok(faded.color.equals(original.color));
        for(const k of ['metalness','roughness','emissiveIntensity'])near(faded[k],original[k]);
        assert.equal(faded.depthWrite,false);assert.ok(faded.opacity<original.opacity);
      });
      assert.deepEqual(seen,new Set(['paint','dayLed']));
    }
  }finally{finishPaint(m,0);m.dayLed.emissiveIntensity=initial;rig.free({});}
});

test('拆到单排时齿轮取代遮挡它的机舱，往返后机舱恢复；抽出活塞组不留下悬空缸套',async()=>{
  const {exhibition}=await kit();const rig=exhibition(car);
  const ids=()=>{const visible=new Set();car.root.traverseVisible(o=>{if(o.isMesh)visible.add(o.userData.part);});return visible;};
  for(const i of [16,17,18,17,16,23,24,25,24,23]){
    rig.step(i);const live=ids();
    if(i===17){assert.ok(['sun','annulus','planet','carrier'].every(k=>live.has(k)));assert.ok(!live.has('radiator')&&!live.has('tower'));}
    if(i===16||i===18)assert.ok(live.has('radiator'));
    if(i>=24)assert.ok(!live.has('liner'));
    if(i===23)assert.ok(live.has('liner'));
  }
  rig.free({});
});

test('逐层拆解不是静态切图：每站有标题、原理、可见的运动件、图鉴编号及目标视角',async()=>{
  const {exhibition,sequence}=await kit();const rig=exhibition(car);
  assert.ok(sequence.length>=20);
  for(const [i,step] of sequence.entries()){
    assert.ok(partById.has(step.part),step.part);assert.ok(step.title&&step.detail.length>=24);
    const focus=rig.step(i);
    assert.ok(focus.length&&visible(car.root)>0,step.title);
    assert.ok(focus.every(g=>visible(g)>0&&g.parent),step.title);
    const p=focus.map(position);
    if(!i)continue;
    rig.step(i-.6);
    assert.ok(p.some((pt,j)=>pt.distanceTo(position(focus[j]))>.006),step.title);
    const q=rig.step(i);p.forEach((pt,j)=>near(pt.distanceTo(position(q[j])),0));
  }
});

test('从深层拆解跳至任一运动演示、全爆炸再复装，所有可见关节精确回到整车位置',async()=>{
  const {exhibition,sequence}=await kit();const rig=exhibition(car);
  rig.free({});car.root.updateMatrixWorld(true);
  const snapshot=[];car.root.traverseVisible(o=>{if(o.isMesh)snapshot.push([o,o.matrixWorld.clone()]);});
  for(let i=0;i<sequence.length;i+=.33)rig.step(i);
  for(const k of ['engine','gear','steer','drive']){
    rig.motion(k,427,0,4);car.root.updateMatrixWorld(true);assert.ok(visible(car.root)>8,k);
    assert.ok(!car.fixed.visible);
  }
  rig.explode(1);assert.ok(car.fixed.visible&&car.fixed.position.y>1);
  assert.ok(Math.abs(position(car.wheels[0].wheel).z)>1.1);
  rig.free({fl:1,hood:1});assert.ok(car.leaves.fl.rotation.y<-.3&&car.leaves.hood.rotation.z>.8);
  rig.free({});car.root.updateMatrixWorld(true);assert.equal(snapshot.length,visible(car.root));
  for(const [o,mtx] of snapshot)o.matrixWorld.elements.forEach((v,i)=>near(v,mtx.elements[i]));
});

test('拆解站都能单独取件，重新进入完整展台不会留下不可见件、半透明材质或活动状态',async()=>{
  const {exhibition,sequence}=await kit();const rig=exhibition(car);
  const standard=visible(car.root);
  for(let i=1;i<sequence.length;i++){
    const focus=rig.step(i,true),all=visible(car.root);
    assert.ok(all>0&&all<standard,sequence[i].title);
    assert.equal(all,focus.reduce((sum,g)=>sum+visible(g),0),sequence[i].title);
  }
  rig.free({});assert.equal(visible(car.root),standard);
  car.root.traverseVisible(o=>{if(o.isMesh)assert.ok(o.material.opacity>.18,o.name);});
});

test('只看本件时，同型四轮与成对车门只显示一个近侧工位，而完整步骤保留左右对比',async()=>{
  const rig=(await kit()).exhibition(car);
  for(const i of [3,4,9,10,11]){
    const stations=rig.step(i);
    assert.equal(stations.length,i<=4?2:4);
    const solo=rig.step(i,true);
    assert.equal(solo.length,1);assert.ok(solo[0]===stations[1]);
    assert.ok(visible(car.root)>0);
  }
  rig.free({});
});

test('四驱透视只叠加车身参考层，动力件仍然不透明、转速和刚体位姿保持不变',async()=>{
  const rig=(await kit()).exhibition(car);
  const data=rig.motion('drive',854,0,2,{bias:119}),parts=[];
  car.root.updateWorldMatrix(true,true);
  car.root.traverseVisible(o=>{if(o.isMesh)parts.push([o,o.matrixWorld.clone(),o.material]);});
  const overlay=rig.motion('drive',854,0,2,{shell:true,bias:119});
  near(data.wheel,overlay.wheel);near(data.output,854/data.ratio+119);assert.ok(car.fixed.visible);
  let n=0;car.fixed.traverseVisible(o=>{if(o.isMesh){assert.ok(o.material.transparent&&o.material.opacity<.18);n++;}});
  assert.ok(n>10);
  car.root.updateWorldMatrix(true,true);
  for(const [o,m,mat] of parts){assert.ok(o.matrixWorld.equals(m));assert.equal(o.material,mat);}
  rig.free({});car.fixed.traverseVisible(o=>{if(o.userData.finish==='paint')assert.equal(o.material.opacity,1);});
});

test('四排联动按需加载，隔离 P2 不改变其余排相位，切到分步拆解再返场可还原',async()=>{
  const {exhibition}=await kit(),car=buildCoach(),rig=exhibition(car);
  rig.free({});const n=visible(car.root);
  assert.ok(!car.internals?.nine);
  rig.motion('nine',43,0,3,{single:2});
  const {nine}=car.internals;assert.ok(nine.root.visible);
  assert.deepEqual(nine.rows.map(r=>r.root.visible),[false,true,false,false]);
  const pose=nine.rows.map(r=>r.ring.rotation.z);
  rig.step(17,true);assert.ok(!nine.root.visible);
  rig.motion('nine',43,0,3);
  assert.deepEqual(nine.rows.map(r=>r.ring.rotation.z),pose);
  assert.ok(nine.rows.every(r=>r.root.visible));
  rig.free({});assert.equal(visible(car.root),n);rig.dispose();
});
