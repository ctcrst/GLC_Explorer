import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCoach} from '../src/coach.mjs';
import {axle,hub,track,rad} from '../src/coach-shape.mjs';
import {steering as k} from '../src/coach-road.mjs';
import {strokeAt,gearAt,planetaryAt} from '../src/physics.mjs';
import {planetPose} from '../src/planetary.mjs';
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
const kit=()=>import('../src/coach-motion.mjs');
const chassis=buildCoach();

test('前轮联动：横拉杆刚性、球头闭链、绕主销转动、内大外小，后轮保持不动',async()=>{
  const {steer}=await kit();
  const L=Math.hypot(k.fore-k.reach,k.king+k.offset-k.inner);
  for(let j=-30;j<=30;j++){
    const {rack,ties}=chassis.road;
    const {angles}=steer(chassis,j/30);
    if(j)assert.ok(Math.abs(angles[j>0?0:1])>Math.abs(angles[j>0?1:0]),j);
    for(const [i,s] of [-1,1].entries()){
      const pivot=new T.Vector3(axle,hub,s*k.king),base=chassis.wheels[i].base;
      const spigot=new T.Vector3(0,0,s*(k.king-track[0]));
      near(pivot.distanceTo(base.localToWorld(spigot.clone())),0);
      const arm=base.localToWorld(spigot.add(new T.Vector3(k.reach,0,k.offset*s)));
      const inner=rack.localToWorld(new T.Vector3(0,0,k.inner*s));
      near(inner.distanceTo(arm),L);near(ties[i].position.distanceTo(inner),0);
      near(ties[i].localToWorld(new T.Vector3(0,0,L)).distanceTo(arm),0);
      near(chassis.wheels[i+2].base.rotation.y,0);
    }
  }
  steer(chassis,0);near(chassis.cabin.hand.rotation.x,0);
});

test('真实四缸连杆、16 个气门、两根凸轮轴及燃烧室：720° 同步，压缩和做功关闭且不穿活塞',async()=>{
  const {createMotor}=await kit();const m=createMotor(chassis.materials);
  assert.equal(m.valves.length,16);assert.equal(m.cams.length,2);
  for(let a=0;a<=1440;a+=3){
    m.setAngle(a);
    for(const cam of m.cams)near(cam.rotation.x,-a*rad/2);
    near(m.train.rotor.rotation.x,-a*rad);
    for(const v of m.valves){
      const state=strokeAt(a,v.cylinder);
      const shouldLift=state.phase===v.phase&&state.angle%180!==0;
      assert.equal(v.lift>1e-9,shouldLift);
      const top=m.train.cylinders[v.cylinder-1].piston.position.y+.0317;
      assert.ok(top<v.head.position.y-.002);
      near(m.charges[v.cylinder-1].position.y-m.charges[v.cylinder-1].scale.y/2,top,.0005);
      near(v.retainer.position.y-v.spring.position.y,v.spring.scale.y);
    }
  }
});

test('实际凸轮轮廓与滚子相切，轴心间的间隙不随播放、回退而漂移',async()=>{
  const {createMotor,roller}=await kit();const m=createMotor(chassis.materials);
  for(let a=720;a>=0;a-=6){
    m.setAngle(a);
    for(const v of m.valves){
      const alpha=v.cam.rotation.x;
      let dist=Infinity;
      for(const [y,z] of v.profile){
        const dy=v.cam.position.y+y*Math.cos(alpha)-z*Math.sin(alpha)-v.follower.position.y;
        dist=Math.min(dist,Math.hypot(dy,y*Math.sin(alpha)+z*Math.cos(alpha)));
      }
      near(dist,roller,.00002);
    }
  }
});

test('行星运动相位复用已验证齿廓：行星绕转、自转、架销与芯孔同轴且方向正确',async()=>{
  const {createGear}=await kit();const set=createGear(chassis.materials);
  for(let mode=0;mode<=3;mode++)for(let a=-720;a<=2160;a+=11){
    const r=set.setAngle(a,mode);const pose=planetPose(a,mode);
    near(r.output,planetaryAt(a,mode).output);near(set.ring.rotation.z,pose.ring*rad);near(set.sun.rotation.z,pose.sun*rad);
    set.root.updateMatrixWorld(true);
    for(const [i,g] of set.planets.entries()){
      const [,x,y,phase]=pose.bodies[2+i];
      near(g.position.x,x*set.scale);near(g.position.y,y*set.scale);near(g.rotation.z,phase*rad);
      const at=o=>o.getWorldPosition(new T.Vector3());near(at(g).distanceTo(at(set.pins[i])),0);
    }
  }
});

test('直行传动演示逐挡核对角速度：变矩器锁止、两根纵轴、半轴、轮毂同步，卡钳不跟转',async()=>{
  const {driveAt}=await kit();
  for(let gear=1;gear<=9;gear++)for(let a of [0,32,376,2800]){
    const {axleRatio}=driveAt(chassis,a,gear);
    const angle=gearAt(gear,a).output*rad;
    const {converter}=chassis.road;
    near(converter.rotation.x,-a*rad);
    near(chassis.road.output.rotation.x,-angle);near(chassis.road.gearbox.rotation.x,0);
    const index=converter.children.find(o=>o.userData.part==='converter'&&o.userData.finish==='honey');
    converter.updateWorldMatrix(true,true);
    const marker=new T.Box3().setFromObject(index).getCenter(new T.Vector3());
    near(marker.y,.463+.216*Math.cos(a*rad),.01);near(marker.z,-.216*Math.sin(a*rad),.01);
    // All converter children (incl. the flexplate) orbit the crank axis.
    for(const mesh of converter.children.filter(o=>o!==index)){
      const center=new T.Box3().setFromObject(mesh).getCenter(new T.Vector3());
      near(center.y,.463,.002);near(center.z,0,.002);
    }
    for(const shaft of chassis.road.shafts)near(shaft.rotation.x,-angle);
    for(const shaft of chassis.road.halves)near(shaft.rotation.z,-angle/axleRatio);
    for(const w of chassis.wheels){near(w.spin.rotation.z,-angle/axleRatio);near(w.caliper.rotation.z,0);}
  }
});

test('换挡连续基准：换挡瞬间曲轴和车轮的姿态不跳变，随后只改变传动比例',async()=>{
  const {driveAt,shiftOffset}=await kit();let old=6,bias=0;
  for(const [angle,next] of [[367,1],[1510,3],[2733,9],[8530,5],[9865,6]]){
    const a=driveAt(chassis,angle,old,bias),wheel=chassis.wheels[0].spin.rotation.z;
    bias=shiftOffset(angle,old,next,bias);
    const b=driveAt(chassis,angle,next,bias);
    near(a.output,b.output);near(wheel,chassis.wheels[0].spin.rotation.z);
    near(driveAt(chassis,angle+75,next,bias).output-b.output,gearAt(next,75).output);
    old=next;
  }
});

test('进排气流迹沿开启侧穿过气门，随曲轴角度可逆，关闭和拆装时不悬浮',async()=>{
  const {createMotor}=await kit();const motor=createMotor(chassis.materials);
  const particles=()=>motor.streams.flatMap(s=>s.dots.filter(d=>d.parent.visible));
  for(let angle=0;angle<=720;angle+=3){
    motor.setAngle(angle,true);
    for(const {root,dots,phase} of motor.streams){
      if(!root.visible)continue;
      const v=motor.valves.find(o=>o.phase===phase&&Math.abs(o.head.position.x-root.position.x)<.0001);
      assert.ok(v&&v.lift>.0008);
      const cap=motor.train.cylinders[v.cylinder-1].piston.position.y+.0317;
      for(const dot of dots){
        assert.ok(dot.position.y>=cap+dot.scale.x*.002);
        if(dot.position.y<=.239)assert.ok(Math.hypot(.01725,dot.position.z)+.0021<.0416);
      }
    }
    if(angle%180===0)assert.equal(particles().length,0);
  }
  motor.setAngle(90,true);const a=particles().map(p=>p.position.clone());assert.ok(a.length>=20);
  motor.setAngle(91,true);
  for(const [i,p] of particles().entries())if(p.position.distanceTo(a[i])<.01){
    assert.ok((p.position.y-a[i].y)*(p.position.z<0?-1:1)>0);
  }
  motor.setAngle(90,true);particles().forEach((p,i)=>near(p.position.distanceTo(a[i]),0));
  motor.setAngle(90);assert.equal(particles().length,0);
});
