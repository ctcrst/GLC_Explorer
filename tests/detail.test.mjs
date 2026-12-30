import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partById,parts} from '../src/catalog.mjs';
import {lessons} from '../src/learning.mjs';
import {readingHint,readingPaths} from '../src/paths.mjs';
import {drawing} from '../src/plates.mjs';
import {makeChassis} from '../src/model.mjs';
import {cylinderPitch} from '../src/crank.mjs';
import {vehicle} from '../src/vehicle.mjs';
import {Box3,Vector3,Raycaster} from 'three';

test('253 乘用车的中冷液路与发动机水套分图表示，不把气流引入水泵',()=>{
  const {anchors,art}=drawing('air');
  for(const id of ['lt-pump','lt-rad','intercooler','lt-hose']){
    const part=partById.get(id);
    assert.ok(part?.refs.includes(68),id);
    assert.ok(anchors[id],id);
    assert.match(part.how+part.where,/冷却液/);
    assert.ok(!drawing('cool').anchors[id]);
  }
  assert.match(art,/低温液路/);
  assert.ok(drawing('cool').anchors.pump && drawing('cool').anchors.radiator);
});
test('踏板发出信号，真空泵供负压，制动助力器不是发动机上的真空泵',()=>{
  assert.deepEqual(lessons[0].steps.slice(0,2),['accelerator','piston']);
  assert.ok(partById.get('accelerator')?.refs.includes(68));
  for(const id of ['vacpump','booster','hpfp'])assert.ok(partById.get(id)?.refs.includes(69),id);
  assert.equal(readingHint(9,'engine','vacpump')[0],28);
  assert.equal(readingHint(9,'fuel','accelerator')[0],31);
});
test('三维定位覆盖图鉴内全部实体构造，不将控制策略画成单独的零件',()=>{
  const {root}=makeChassis(),located=new Set();
  root.traverse(o=>{if(o.isMesh && !o.userData.guide)located.add(o.userData.part)});
  const functions=['ets','esp','bas','dsr','hold','eco'];
  assert.deepEqual(parts.filter(p=>!located.has(p.id)).map(p=>p.id),functions);
});

test('内部部件按需揭示，四角轮胎结构与轮圈一同移走，制动传感器留在车桥上',()=>{
  const {root,wheels}=makeChassis(),pieces=new Map();root.updateMatrixWorld();
  root.traverse(o=>{
    if(!o.isMesh||!o.userData.detail)return;
    assert.equal(o.visible,false,o.name);
    if(!pieces.has(o.name))pieces.set(o.name,[]);
    pieces.get(o.name).push(o);
  });
  for(const id of ['tyre-belt','carcass','runflat','bead','tpms']){
    const parents=new Set(pieces.get(id)?.map(o=>o.parent));
    assert.ok(wheels.every(w=>parents.has(w)),id);
  }
  for(const id of ['speed','epb']){
    assert.ok(pieces.get(id).every(o=>o.parent===root),id);
    assert.equal(new Set(pieces.get(id).map(o=>o.userData.station)).size,id==='speed'?4:2,id);
  }
  const center=id=>{
    const box=new Box3();for(const o of pieces.get(id))box.expandByObject(o,true);
    return box.getCenter(new Vector3());
  };
  assert.ok(center('pedal').z<center('accelerator').z && center('accelerator').z<0);
  assert.ok(center('o2front').x>center('o2rear').x);
  assert.ok(center('lt-rad').x>center('intercooler').x);
  assert.ok(center('atpump').y<center('runner').y);
  assert.ok(center('inlet').z<0 && center('outlet').z>0);
  assert.ok(center('sun').x>0 && center('sun').x<center('runner').x);
});

test('低温泵、散热器与连接管路可分别观察，近看泵体不会因长管偏离中心',()=>{
  const {root}=makeChassis();root.updateMatrixWorld();
  const bounds=id=>new Box3().setFromObject(root.getObjectByName(id),true);
  const pump=bounds('lt-pump'),rad=bounds('lt-rad'),lines=bounds('lt-hose');
  assert.ok(pump.getSize(new Vector3()).x<.2);
  assert.ok(rad.getSize(new Vector3()).x<.1);
  for(const part of [pump,rad,bounds('intercooler')])assert.ok(lines.intersectsBox(part));
});

test('低压供油管通向高压泵入口，泵出口经另一段高压管接油轨',()=>{
  const {root}=makeChassis();root.updateMatrixWorld();
  assert.deepEqual(readingPaths.fuel.steps,'tank lowpump fuelfilter lp-line hpfp hp-line rail injector'.split(' '));
  const box=id=>new Box3().setFromObject(root.getObjectByName(id),true);
  for(const [pipe,other,page] of [['lp-line','fuelfilter',39],['hp-line','rail',35]]){
    assert.ok(drawing('fuel').anchors[pipe]);
    assert.equal(readingHint(9,'fuel',pipe)[0],page);
    assert.ok(box(pipe).intersectsBox(box('hpfp'))&&box(pipe).intersectsBox(box(other)),pipe);
  }
});

test('沿四条缸轴可以透过气缸套、水套、气环和油环的内孔，冷却通道不伸进缸壁',()=>{
  const {root}=makeChassis();root.updateMatrixWorld();
  const byName=new Map(['liner','jacket','rings','oilring'].map(id=>[id,[]]));
  root.traverse(o=>{if(o.isMesh)byName.get(o.name)?.push(o);});
  const bore=vehicle.bore/2000;
  for(let i=0;i<4;i++){
    const x=1.39+(1.5-i)*cylinderPitch;
    const down=(objects,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObjects(objects,false);
    for(const [part,objects] of byName){
      assert.equal(down(objects,0).length,0,part);
      const edge=part==='liner'?bore+.002:part==='jacket'?.05:bore-.001;
      assert.ok(down(objects,edge).length,part);
    }
    assert.equal(down(byName.get('jacket'),bore+.003).length,0);
  }
});
