import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Box3} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {updateMeters} from '../src/show-ui.mjs';
import {axle,hub,track} from '../src/coach-shape.mjs';

const car=buildCoach(),rig=exhibition(car);
const at=(g,...p)=>g.localToWorld(p.length?new Vector3(...p):new Vector3());
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const same=(a,b)=>near(a.distanceTo(b),0);

test('右前四连杆：固定内支点，量实际外端到转向节铰点的距离与轮端的外倾，横拉杆不伸缩',()=>{
  const start=rig.motion('susp',0),s=car.internals.susp;
  const starts=s.links.map(k=>at(k.body,...k.a)),ends=s.links.map(k=>at(k.body,...k.b));
  assert.equal(s.links.length,5);assert.equal(new Set(s.links.map(k=>k.body)).size,4);
  same(at(s.corner),new Vector3(axle,hub,track[0]));near(start.travel,0);near(start.stroke,0);
  const top=at(s.top),rest=s.strut.position.distanceTo(s.root.worldToLocal(top.clone()));
  for(let a=0;a<=360;a+=3){
    const info=rig.motion('susp',a);
    const wheel=at(s.corner),normal=at(s.corner,0,0,1).sub(wheel);
    near(wheel.y,hub+.06*Math.sin(a*Math.PI/180));near(info.travel,wheel.y-hub);
    near(info.camber,-Math.asin(normal.y)*180/Math.PI);
    if(a===90)assert.ok(info.camber<-.4&&info.camber>-3);
    for(const [j,k] of s.links.entries()){
      const inner=at(k.body,...k.a),outer=at(k.body,...k.b);
      same(inner,starts[j]);near(inner.distanceTo(outer),starts[j].distanceTo(ends[j]));
      same(outer,at(s.corner,...k.joint));
    }
    same(at(s.top),top);
    const length=at(s.strut).distanceTo(top);
    near(rest-length,info.stroke);near(at(s.rod).distanceTo(top),.392);
    near(at(s.spring).distanceTo(top),length-.252);
    if(Math.abs(info.travel)>.005)assert.ok(info.stroke/info.travel>.43&&info.stroke/info.travel<.61);
    const nodes=[{},{},{}];updateMeters(nodes,'susp',info,a);
    near(parseFloat(nodes[0].textContent),Math.round(info.travel*1000));
    near(parseFloat(nodes[1].textContent),Math.round(info.stroke*1000));
    near(parseFloat(nodes[2].textContent),Math.round(info.camber*100)/100);
  }
});

test('剖开减振器：压缩时油向上、回弹时向下，活塞不冲出工作缸；显示整轮不会改变右前轮原位',()=>{
  const w=car.wheels[1];rig.free({});const wheel=at(w.base);
  for(const amp of [20,40,60]){
    for(const phase of [0,90,180,270]){
      rig.motion('susp',phase,0,6,{amplitude:amp,detail:true});
      const {rod,oil,corner,coil,barrel,tyre}=car.internals.susp;
      assert.ok(!tyre.visible&&!corner.visible&&!coil.visible&&barrel.visible&&rod.visible);
      assert.ok(rod.position.y>.154&&rod.position.y<.25);
      near(1000*(at(corner).y-hub),amp*Math.sin(phase*Math.PI/180));
      if(phase%180)continue;
      const before=oil.map(dot=>dot.position.y);
      rig.motion('susp',phase+1,0,6,{amplitude:amp,detail:true});
      const dy=oil.map((dot,i)=>dot.position.y-before[i]).filter(x=>Math.abs(x)<.02);
      assert.ok(dy.length>=oil.length-2&&dy.every(x=>phase===0?x>0:x<0));
    }
  }
  rig.motion('susp',90,0,6,{tyre:true});
  const {tyre,corner}=car.internals.susp;
  assert.ok(tyre.visible&&corner.visible&&new Box3().setFromObject(tyre,true).getSize(new Vector3()).y>.72);
  rig.free({});same(wheel,at(w.base));assert.ok(w.wheel.visible&&!car.internals.susp.root.visible);
});
