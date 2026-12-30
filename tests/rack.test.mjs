import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {axle,hub} from '../src/coach-shape.mjs';
import {steering} from '../src/coach-road.mjs';

const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
const at=(o,x)=>o.localToWorld(new Vector3(x,0,0));
const car=buildCoach(),rig=exhibition(car);
test('检查挤出后的实物：齿条顶面和齿根到斜置小齿轮轴线的距离正确，端面覆盖齿宽',()=>{
  const {rack,column:{radius,axis,toothPitch}}=car.road;
  const solid=rack.children.find(o=>o.userData.finish==='steel');
  const pos=solid.geometry.attributes.position,m=toothPitch/Math.PI;
  const v=new Vector3();
  for(const deg of [0,13,90,180,241,270,343]){
    rig.motion('steer',deg);car.root.updateMatrixWorld(true);
    const frame=axis.parent.matrixWorld.clone().invert().multiply(solid.matrixWorld);
    let top=Infinity,base=-Infinity,front=-Infinity,back=Infinity;
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(frame);
      if(Math.abs(v.z)>toothPitch*2)continue;
      top=Math.min(top,v.y);base=Math.max(base,v.y);
      front=Math.max(front,v.x);back=Math.min(back,v.x);
    }
    near(top,radius-m);near(base,radius+1.25*m);
    assert.ok(back<=0&&front>=.016);
  }
});

test('方向盘轮心至小齿轮连续：三段轴端在往复运动中对齐，齿条位移等于节圆滚动距离',()=>{
  const {shafts,axis,pitchY,radius}=car.road.column;
  for(let deg=0;deg<=360;deg+=6){
    const {travel}=rig.motion('steer',deg);car.root.updateMatrixWorld(true);
    let point=at(car.cabin.hand,0);
    for(const {spin,length} of shafts){
      near(point.distanceTo(at(spin,0)),0);point=at(spin,length);
      near(spin.rotation.x,car.cabin.hand.rotation.x);
    }
    near(point.distanceTo(at(axis,0)),0);
    near(travel,axis.rotation.x*radius*1000);
    const top=axis.parent.localToWorld(new Vector3(0,radius,0));
    const rack=new Vector3(0,pitchY,0).applyAxisAngle(new Vector3(0,0,1),-steering.slope);
    rack.add(new Vector3(axle+steering.fore,hub,steering.cut));near(rack.distanceTo(top),0);
    const ids=new Set();car.root.traverseVisible(o=>ids.add(o.userData.part));
    for(const k of ['wheel-steer','column','joint-steer','rack-pinion','rack','trackrod','knuckle'])assert.ok(ids.has(k),k);
  }
  rig.free({});for(const {spin} of shafts)near(spin.rotation.x,0);near(axis.rotation.x,0);
});

test('齿条与小齿轮：实际截面逐齿采样，正转反转两侧均留有小间隙；错半齿会相撞',()=>{
  const {profile,radius,pitchY,toothPitch,rack}=car.road.column;
  const section=p=>{
    let a=0,b=rack.length-1;
    while(a+1<b){const i=(a+b)>>1;if(rack[i][1]<=p)a=i;else b=i;}
    const [ya,za]=rack[a],[yb,zb]=rack[b];return ya+(yb-ya)*(p-za)/(zb-za);
  };
  // Cross-section of both displayed solids in (height above pinion, Z).
  function distance(angle,dz){
    const c=Math.cos(angle),s=Math.sin(angle);let min=Infinity;
    for(let i=0;i<profile.length;i++){
      const [y,z]=profile[i],[a,b]=profile[(i+1)%profile.length];
      for(let k=0;k<9;k++){
        const h=y+(a-y)*k/9,w=z+(b-z)*k/9;
        const Y=h*c-w*s+pitchY-radius,Z=h*s+w*c-dz;
        min=Math.min(min,section(Z)-Y);
      }
    }
    return min;
  }
  for(let i=-20;i<=20;i++){
    const d=toothPitch*i/20,gap=distance(d/radius,d);
    assert.ok(gap>0&&gap<.00046,`bad gap at phase ${i}: ${gap}`);
  }
  assert.ok(distance(0,toothPitch/2)<-.001);
});
