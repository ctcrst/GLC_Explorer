import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {makeCrankTrain} from '../src/crank.mjs';
import {strokeAt} from '../src/physics.mjs';
import {vehicle as v} from '../src/vehicle.mjs';
import {partById} from '../src/catalog.mjs';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} ≠ ${expected}`);
test('三维曲柄连杆：全周期销轴重合、连杆刚性、曲柄半径和各缸行程约束',()=>{
  const {root,setAngle,cylinders,rotor}=makeCrankTrain();
  assert.equal(cylinders.length,4);
  const tags=new Set();
  root.traverse(o=>{if(o.isMesh){assert.ok(partById.has(o.userData.part),o.userData.part);tags.add(o.userData.part);}});
  for(const key of ['piston','rod','pin','crank','crankpin','rings','oilring','counter','main-bearing','rod-bearing'])assert.ok(tags.has(key),key);
  for(let a=0;a<=720;a+=2){
    setAngle(a);root.updateMatrixWorld(true);
    cylinders.forEach(({x,offset,piston,rod},i)=>{
      const s=strokeAt(a,i+1),p=piston.getWorldPosition(new Vector3());
      const top=rod.localToWorld(new Vector3(0,s.length/1000,0)),base=rod.getWorldPosition(new Vector3());
      const crankpin=rotor.localToWorld(new Vector3(x,offset,0));
      near(base.distanceTo(crankpin),0);near(top.distanceTo(p),0);near(p.x,x);near(p.z,0);
      near(base.distanceTo(p)*1000,s.length);near(Math.hypot(base.y,base.z)*1000,v.stroke/2);
      near((s.length+v.stroke/2)-p.y*1000,s.travel);
    });
  }
});
