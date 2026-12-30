import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {partById} from '../src/catalog.mjs';

const car=buildCoach(),rig=exhibition(car);
const visible=()=>{const result=[];car.root.traverseVisible(o=>{if(o.isMesh)result.push(o);});return result;};
const box=g=>{g.updateWorldMatrix(true,true);return new Box3().setFromObject(g,true);};
const pose=()=>{car.root.updateMatrixWorld(true);return visible().map(o=>[o,o.matrixWorld.clone(),o.material]);};
const verify=before=>{
  assert.equal(visible().length,before.length);car.root.updateMatrixWorld(true);
  for(const [o,m,mat] of before){
    assert.equal(o.material,mat,o.name);
    for(let i=0;i<16;i++)assert.ok(Math.abs(o.matrixWorld.elements[i]-m.elements[i])<1e-6,o.name);
  }
};

test('自由取件按装配位置区分，每个可见网格恰好属于一个可拆总成，取下后可单看并原位装回',()=>{
  rig.free({});const home=pose();
  for(const scope of ['car','wheel','engine','gear','boost','brake','fluid','susp','diff','timing','accessory','oil','fuel','lifter','tail','wiper']){
    const pieces=rig.bench(scope),start=pose(),nodes=visible();
    assert.ok(pieces.length>=5);assert.equal(new Set(pieces.map(p=>p.key)).size,pieces.length);
    assert.equal(new Set(pieces.map(p=>p.name)).size,pieces.length);
    const member=new Map();
    for(const p of pieces){
      assert.ok(p.name&&partById.has(p.part),p.key);
      const group=[];
      for(const body of p.bodies)body.traverseVisible(o=>{if(o.isMesh)group.push(o);});
      assert.ok(group.length,'empty: '+p.name);
      for(const mesh of group){assert.ok(!member.has(mesh),p.name);member.set(mesh,p.key);}
      assert.equal(rig.pieceAt(group[0]),p);
    }
    assert.equal(member.size,nodes.length,scope);
    for(const node of nodes)assert.ok(member.has(node),node.name);
    for(const p of pieces){
      const removed={[p.key]:1};
      rig.bench(scope,removed);
      assert.ok(visible().length>0&&visible().length<nodes.length,p.name);
      for(const mesh of visible())assert.notEqual(member.get(mesh),p.key);
      rig.bench(scope,removed,p.key);
      assert.ok(visible().length>0,p.name);
      for(const mesh of visible())assert.equal(member.get(mesh),p.key,p.name);
      rig.bench(scope);verify(start);
    }
    rig.free({});verify(home);
  }
});

test('任意顺序拆两个轮端、随时反向：螺栓随轮走，卡钳和对侧车轮留在原地，手动与自动拆装不串状态',()=>{
  rig.free({});const before=pose();
  const [left,right]=car.wheels,mid=o=>box(o).getCenter(new Vector3());
  const a=mid(right.wheel),b=mid(right.caliper),c=mid(left.wheel);
  rig.bench('car',{wheel1:.5});
  assert.ok(mid(right.wheel).z>a.z+.14);
  assert.ok(mid(left.wheel).distanceTo(c)<1e-6&&mid(right.caliper).distanceTo(b)<1e-6);
  rig.bench('car',{wheel1:1,caliper1:1});
  assert.ok(!right.wheel.visible&&!right.caliper.visible&&right.rotor.visible&&left.wheel.visible);
  rig.bench('car',{caliper1:1});assert.ok(!right.caliper.visible&&right.wheel.visible);
  assert.ok(mid(right.wheel).distanceTo(a)<1e-6);
  rig.bench('car',{wheel1:1},'wheel1');
  rig.step(17,true);rig.motion('brake',83);rig.bench('engine',{piston0:.31});
  rig.motion('steer',88);rig.bench('gear',{ring:1},'planet2');rig.explode(1);rig.free({});verify(before);
});

test('四个气缸、三颗行星和两侧摩擦片可逐一辨识；单件轮廓不会被同类件拉小',()=>{
  for(const [scope,prefix,n] of [['engine','piston',4],['engine','rod',4],['gear','planet',3],['brake','pad',2],['car','wheel',4],['car','seat',5]]){
    const items=rig.bench(scope).filter(x=>x.key.startsWith(prefix));assert.equal(items.length,n,prefix);
    const points=items.map(p=>box(p.bodies[0]).getCenter(new Vector3()));
    for(const [i,p] of points.entries())for(const q of points.slice(i+1))assert.ok(p.distanceTo(q)>.01);
  }
  rig.free({});
});

test('从展车点选总成不移动模型，部件身份与同一零件在拆装台上的实体一致',()=>{
  rig.free({fl:1,hood:.59});const before=pose();
  for(const [node,key] of [[car.wheels[1].wheel,'wheel1'],[car.leaves.fl,'fl'],[car.leaves.hood,'hood'],[car.wheels[0].rotor,'rotor0']]){
    node.traverseVisible(o=>{if(o.isMesh)assert.equal(rig.unitAt(o,'car')?.key,key);});
  }
  verify(before);
  for(const scope of ['engine','boost','brake','gear','fluid','susp','diff','timing','accessory','oil','fuel','lifter','tail','wiper']){
    rig.motion(scope,82,0,6,{detail:scope==='tail'});const motion=pose();
    const hits=visible().map(m=>[m,rig.unitAt(m,scope)?.key]).filter(([,key])=>key);
    assert.ok(hits.length>=5);verify(motion);
    rig.bench(scope);
    for(const [m,key] of hits)assert.equal(rig.pieceAt(m)?.key,key);
  }
});

test('连续取件时，使用相同金属的两件可具有独立的淡出进度',()=>{
  rig.free({});const before=pose();
  rig.bench('car',{wheel0:.5,wheel1:.91});
  const alpha=car.wheels.slice(0,2).map(({alloy})=>alloy.children.find(o=>o.userData.finish==='alloy').material.opacity);
  assert.ok(alpha[0]>.85&&alpha[1]<.14,alpha);
  rig.free({});verify(before);
});

test('局部爆炸视图：展开后各组有可见间距，中途取件不改变邻件，收回可逆',()=>{
  const at=p=>{
    const b=new Box3();
    for(const g of p.bodies){g.updateWorldMatrix(true,true);b.expandByObject(g,true);}
    return b;
  };
  const center=p=>at(p).getCenter(new Vector3());
  rig.free({});const initial=pose();
  for(const scope of ['wheel','gear','brake','boost','engine','fluid','susp','diff','timing','accessory','oil','fuel','lifter','tail','wiper']){
    const ps=rig.bench(scope),start=pose(),home=ps.map(center);
    rig.bench(scope,{},'',1);
    const boxes=ps.map(at),last=ps.map(center);
    for(const [i,p] of ps.entries()){
      const b=boxes[i].clone().expandByScalar(.0008);
      for(let j=i+1;j<ps.length;j++)assert.ok(!b.intersectsBox(boxes[j]),`${scope}: ${p.key} × ${ps[j].key}`);
    }
    rig.bench(scope,{},'',.5);
    const middle=ps.map(center);
    assert.ok(middle.some((v,i)=>v.distanceTo(home[i])>.033));
    assert.ok(middle.some((v,i)=>v.distanceTo(last[i])>.033));
    rig.bench(scope,{[ps[0].key]:.75},'',.5);
    for(let i=1;i<ps.length;i++)assert.ok(center(ps[i]).distanceTo(middle[i])<1e-8);
    rig.bench(scope,{},ps[0].key,1);assert.ok(center(ps[0]).distanceTo(home[0])<1e-8);
    rig.bench(scope);verify(start);
    rig.free({});verify(initial);
  }
});

test('展开多楔带时，六个带轮与背面的支座成对对齐，导向座不与发电机遮挡',async()=>{
  const {direction}=await import('../src/show-camera.mjs');
  const {pulleys}=await import('../src/poly-v.mjs');
  const pieces=rig.bench('accessory',{},'',1),positions=new Map();
  for(const p of pieces)positions.set(p.key,p.bodies[0].getWorldPosition(new Vector3()));
  const ex=direction(115,0),ey=direction(25,8).cross(ex);
  for(const [i,w] of pulleys.entries()){
    const a=positions.get(w.id),support=positions.get(w.id+'Body');
    assert.ok(Math.hypot(a.y-support.y,a.z-support.z)<1e-7);
    for(const other of pulleys.slice(i+1)){
      const delta=a.clone().sub(positions.get(other.id));
      const distance=Math.hypot(delta.dot(ex),delta.dot(ey));
      const min=w.r+other.r+.012;
      assert.ok(distance>min,`${w.id} × ${other.id} : ${distance} <= ${min}`);
    }
  }
  const delta=positions.get('guideRollerBody').clone().sub(positions.get('alternatorBody'));
  assert.ok(Math.hypot(delta.dot(ex),delta.dot(ey))>.126);
});
