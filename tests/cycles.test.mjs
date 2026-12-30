import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Raycaster} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {partById} from '../src/catalog.mjs';
import {macroPose,direction,fov} from '../src/show-camera.mjs';
import {pickAt} from '../src/show-stage.mjs';
import {PerspectiveCamera} from 'three';
import {brakeCycle} from '../src/coach-cycles.mjs';

const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
const car=buildCoach(),rig=exhibition(car);
const at=o=>o.localToWorld(new Vector3(.02,.02,.02));
const count=g=>{let n=0;g.traverseVisible(o=>{if(o.isMesh)n++;});return n;};
const initial=count(car.root);

test('盘速、累计转角与剩余动能一致；松开摩擦片不会自动加速，另有驱动才会再起步',()=>{
  const rad=Math.PI/180,top=2*Math.PI*2/195;
  for(let a=.5;a<720;a+=1){
    const now=brakeCycle(a);
    const speed=(brakeCycle(a+.01).turn-brakeCycle(a-.01).turn)/.02;
    near(speed,top*now.speed);near(now.energy,now.speed**2);
    assert.ok(now.gap>=0&&now.speed>=0&&now.speed<=1);
    if(a%360>75&&a%360<240)near(now.gap,0);
    if(a%360>195&&a%360<270)near(now.speed,0);
  }
  near(brakeCycle(720).turn,1440*rad);
  near(brakeCycle(0).gap,brakeCycle(360).gap);
  assert.ok(brakeCycle(23).gap>0);
});

test('取真实盘面射线测量两片与盘面距离，卡钳不随盘旋转，复装还原常态间隙',()=>{
  const w=car.wheels[1],mounted=at(w.caliper),rest=w.pads.map(p=>p.position.z);
  for(const t of [0,45,53,60,75,160,195,239,250,268,320,360,789]){
    const state=rig.motion('brake',t);car.root.updateMatrixWorld(true);
    near(w.spin.rotation.z,-state.turn);near(at(w.caliper).distanceTo(mounted),0);
    assert.equal(count(w.wheel),0);assert.ok(w.pads.every(p=>count(p)>0));
    for(const [i,pad] of w.pads.entries()){
      const s=i?1:-1;
      const start=w.base.localToWorld(new Vector3(-.136,.016,s*.15));
      const ray=new Raycaster(start,new Vector3(0,0,-s));
      const disc=ray.intersectObject(w.rotor,true)[0].point.z;
      const box=new Box3().setFromObject(pad,true);
      const padFace=i?box.min.z:box.max.z;
      near((padFace-disc)*s,state.gap,1e-5);
    }
  }
  rig.free({});assert.equal(count(car.root),initial);near(w.spin.rotation.z,0);
  w.pads.forEach((p,i)=>near(p.position.z,rest[i]));
});

test('涡轮和压气轮共用一个刚体，蜗壳不转，两股流在轴的不同端且随相位移动',()=>{
  rig.motion('boost',0);
  const {rotor,casing,flows,hot,cold}=car.internals.turbo;
  const c=at(casing),a=at(hot),b=at(cold),start=flows.map(f=>at(f.particles[0]));
  assert.ok(hot.parent===rotor&&cold.parent===rotor);
  assert.ok(count(hot)>1&&count(cold)>1&&count(casing)>2);
  for(let t=0;t<=360;t+=6){
    rig.motion('boost',t);car.root.updateMatrixWorld(true);
    near(rotor.rotation.x,t*Math.PI/180);near(at(casing).distanceTo(c),0);
    near(at(cold).distanceTo(at(hot)),a.distanceTo(b));
    for(const [i,f] of flows.entries()){
      for(const p of f.particles)assert.ok(f.side*p.position.x>.03&&p.position.toArray().every(Number.isFinite));
      if(t===90){assert.ok(at(f.particles[0]).distanceTo(start[i])>.01);assert.ok(at(hot).distanceTo(a)>.01);}
      if(t===360)near(at(f.particles[0]).distanceTo(start[i]),0);
    }
  }
  const ids=new Set();car.root.traverseVisible(o=>{
    if(!o.isMesh)return;
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(partById.has(o.userData.part),o.name);ids.add(o.userData.part);
  });
  for(const id of ['compressor','turbine','turbo-shaft','turbobearing'])assert.ok(ids.has(id),id);
  rig.free({});assert.equal(count(car.root),initial);
});

test('特写中央点得到的是正在讲解的实物，切模式后不残留剖面或变色',()=>{
  for(const [demo,ids] of [['brake',['pads','disc','caliper']],['boost',['compressor','turbo-shaft']]]){
    for(const aspect of [1.1,2]){
      rig.motion(demo,115);
      const {target,az,el,distance}=macroPose(car,demo,aspect);
      const cam=new PerspectiveCamera(fov,aspect,.008,140);
      cam.position.copy(target).addScaledVector(direction(az,el),distance);cam.lookAt(target);
      const hits=new Set();
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)hits.add(pickAt(car.root,cam,i*.14,j*.2)?.part.id);
      assert.ok(ids.some(id=>hits.has(id)),`${demo}: ${[...hits]}`);
    }
    rig.step(17);rig.explode(1);rig.free({});assert.equal(count(car.root),initial);
  }
});
