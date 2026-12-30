import {Vector3,Matrix4} from 'three';
import {rad} from './coach-shape.mjs';
import {byWheel} from './poly-v.mjs';
import {driveStops} from './show-pins.mjs';

export const fov=19;
export function direction(az,el){
  const a=az*rad,h=el*rad;
  return new Vector3(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h));
}
export function readPose(cam,target){
  const v=cam.position.clone().sub(target);
  return {target:target.clone(),az:Math.atan2(v.x,v.z)/rad,el:Math.atan2(v.y,Math.hypot(v.x,v.z))/rad,distance:v.length()};
}
export function poseBetween(a,b,t){
  const dy=(b.az-a.az)*rad;
  return {target:a.target.clone().lerp(b.target,t),az:a.az+Math.atan2(Math.sin(dy),Math.cos(dy))*t/rad,
    el:a.el+(b.el-a.el)*t,distance:a.distance*(b.distance/a.distance)**t};
}

// Find the four supporting planes of a perspective frustum, instead of
// fitting a world-space box. In camera axes: |x - cx| <= (D - z) tan(fovX/2).
// Blanking the collapsed part of a disassembly must change its framing too.
export function fit(root,az,el,aspect,fillX=.91,fillY=.865){
  const n=direction(az,el),ex=direction(az+90,0),ey=n.clone().cross(ex);
  const projection=new Matrix4().makeBasis(ex,ey,n).transpose(),matrix=new Matrix4();
  const tan=Math.tan(fov*rad/2),sx=tan*aspect*fillX,sy=tan*fillY;
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity,back=Infinity,front=-Infinity;
  root.updateWorldMatrix(true,true);
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.material.visible||mesh.material.opacity===0)return;
    const p=mesh.geometry.attributes.position,m=matrix.multiplyMatrices(projection,mesh.matrixWorld).elements;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const x=a*m[0]+b*m[4]+c*m[8]+m[12],y=a*m[1]+b*m[5]+c*m[9]+m[13],z=a*m[2]+b*m[6]+c*m[10]+m[14];
      left=Math.min(left,x-z*sx);right=Math.max(right,x+z*sx);
      bottom=Math.min(bottom,y-z*sy);top=Math.max(top,y+z*sy);
      back=Math.min(back,z);front=Math.max(front,z);
    }
  });
  if(!isFinite(front))return {az,el,distance:11,target:new Vector3(0,.8,0)};
  const z=(front+back)/2;
  const target=ex.multiplyScalar((left+right)/2).addScaledVector(ey,(bottom+top)/2).addScaledVector(n,z);
  return {az,el,target,distance:Math.max((right-left)*.5/sx,(top-bottom)*.5/sy,front+.032)-z};
}

// Close-ups are shot through real openings. Move back on a narrow screen,
// while keeping the eye on the correct side of the open leaf.
export const viewpoints={
  hero:[47.45,6.33],side:[180,4],left:[141,18],rear:[-48,14],roof:[27,52],top:[0,89.95],bottom:[0,-89.95],
  bay:[89,48,4.36,[1.46,1.007,0]],cab:[-148,20.7,3.05,[.434,.912,-.137]],boot:[-75.4,8.25,4.89,[-1.91,.968,0]]
};
export function preset(root,name,aspect){
  const [az,el,distance,focus]=viewpoints[name];
  if(focus)return {az,el,distance:distance*Math.max(1,1.48/aspect),target:new Vector3(...focus)};
  return fit(root,az,el,aspect);
}

// Keep a constant dolly distance while orbiting. Every vertex sweeps a circle
// about the target; maximize its projection onto each frustum plane over yaw.
export function orbitFrame(root,az,el,aspect){
  const {target}=fit(root,0,0,aspect),v=new Vector3();
  const c=Math.cos(el*rad),s=Math.sin(el*rad),tan=Math.tan(fov*rad/2);
  const kx=Math.hypot(c,1/(tan*aspect*.914)),ky=1/(tan*.87);
  const top=Math.abs(c-s*ky),bottom=Math.abs(c+s*ky);
  let distance=.048;
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.material.visible||!mesh.material.opacity)return;
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(target);
      const r=Math.sqrt(v.x*v.x+v.z*v.z);
      distance=Math.max(distance,r*kx+v.y*s,r*top+v.y*(s+c*ky),r*bottom+v.y*(s-c*ky));
    }
  });
  return {az,el,distance,target};
}

// Hold a local, oblique view of the installed linkage output. Frame the
// travel, not the current fraction of exposed glass.
export function installedPose(demo,aspect){
  return demo==='lifter'?
    {target:new Vector3(.184,1.269,.82),az:13,el:6,distance:Math.max(2.57,4.38/aspect)}:
    {target:new Vector3(.671,1.374,0),az:84,el:30,distance:Math.max(3.32,5.65/aspect)};
}

export function macroPose(car,demo,aspect,station='',cylinder=1,row=1){
  const zoom=(target,az,el,d)=>({target,az,el,distance:d*Math.max(1,1.28/aspect)});
  if(demo==='oil')return zoom(new Vector3(.017,1,.023),0,0,1.146);
  if(demo==='fuel')return zoom(new Vector3(0,1.147,.012),-4,4,.784);
  if(demo==='lifter')return zoom(new Vector3(-.079,1,.006),-34,21,.719);
  if(demo==='wiper')return zoom(new Vector3(-.461,.925,-.045),-4,-16,1.21);
  if(demo==='tail'&&station==='nut')return zoom(car.internals.tail.nut.getWorldPosition(new Vector3()),8,6,.182);
  if(demo==='tail')return {target:new Vector3(.276,1,0),az:7,el:24,distance:Math.max(.57,1.984/aspect)};
  if(demo==='steer'){
    const pin=car.road.column.axis.parent;
    const target=pin.localToWorld(new Vector3(.008,.004,0));
    const axis=new Vector3(1,0,0).transformDirection(pin.matrixWorld);
    return zoom(target,Math.atan2(axis.x,axis.z)/rad,Math.asin(axis.y)/rad,.129);
  }
  const {motor,gear}=car.internals;
  if(demo==='nine')return zoom(car.internals.nine.rows[row-1].root.getWorldPosition(new Vector3()),104,9,1.027);
  if(demo==='accessory'){
    const w=byWheel[station]||byWheel.alternator;
    return zoom(car.internals.accessory[w.id].getWorldPosition(new Vector3()),w.u>.1?113:69,11,Math.max(.379,9.1*w.r));
  }
  if(demo==='timing'){
    const t=car.internals.timing,h=t.inGear.position.y;
    const [x,y,z,az,el,d]=({
      inGear:[.061,h,.016,82,5,.437],outGear:[-.061,h,.016,98,5,.437],
      drive:[0,0,.006,58,7,.332],tension:[t.tension.position.x,t.tension.position.y,0,79,8,.379],
      pumpGear:[.021,-.072,-.014,116,8,.67],main:[-.057,h+.043,.012,78,22,.164]
    })[station]||[0,h,.016,90,4,.623];
    return zoom(t.root.localToWorld(new Vector3(x,y,z)),az,el,d);
  }
  if(demo==='diff')return zoom(car.internals.diff.root.getWorldPosition(new Vector3()),-78,13,.495);
  if(demo==='susp')return zoom(new Vector3(car.internals.susp.root.position.x+.045,.465,.492),168,5,.81);
  if(demo==='fluid')return zoom(car.internals.fluid.root.localToWorld(new Vector3(.207,.078,0)),10,6,.476);
  if(demo==='boost')return zoom(car.internals.turbo.root.localToWorld(new Vector3(.06,0,0)),74,12,.435);
  if(demo==='brake')return zoom(car.wheels[1].base.localToWorld(new Vector3(-.149,-.008,.015)),-89,-9,.55);
  if(demo==='engine')return zoom(motor.root.localToWorld(new Vector3(motor.train.cylinders[cylinder-1].x,.242,0)),17,9,.927);
  if(demo==='gear')return zoom(gear.root.getWorldPosition(new Vector3()),90,0,1.002);
  const [x,y,z,az,el,d]=(driveStops[station]||driveStops.transfer).view;
  return zoom(new Vector3(x,y,z),az,el,d);
}
