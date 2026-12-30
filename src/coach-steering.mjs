import * as T from 'three';
import {V,Pen,group,mix} from './coach-kit.mjs';
import {axle,hub,tau,rad,sides} from './coach-shape.mjs';

// Equivalent teaching linkage, not a steering ratio or rack specification for a VIN.
export const steering={king:.638,reach:.146,offset:.034,inner:.363,fore:.174,slope:.46,cut:-.216,stroke:.054,rotation:2.1*Math.PI};
export const handCenter=[.397,.961,-.415],handSlope=.388;
const k=steering,alongX=[0,Math.PI/2,0],unitX=V([1,0,0]);
const radius=k.stroke/k.rotation,count=18,toothPitch=tau*radius/count,pitchY=-.012;

// In the normal (Y,Z) section, +Y points from the pinion to the rack and
// +Z is the direction of travel. Construct both profiles at the same pitch.
function cutTeeth(){
  const m=2*radius/count,pressure=20*rad,base=radius*Math.cos(pressure),gap=.049*m;
  const involute=a=>Math.tan(a)-a,root=radius-1.25*m;
  const profile=[],rack=[];
  for(let i=0;i<count;i++){
    const center=i*tau/count;
    for(const s of sides){
      const flank=(r,d=r)=>{
        const a=Math.acos(base/r),half=(toothPitch/4-gap)/radius+involute(pressure)-involute(a);
        const t=center+s*half;profile.push([d*Math.cos(t),d*Math.sin(t)]);
      };
      if(s===-1)flank(base,root);
      for(let j=0;j<=9;j++)flank(mix(base,radius+m,s===-1?j/9:1-j/9));
      if(s===1)flank(base,root);
    }
  }
  const tip=toothPitch*.25+gap+m*Math.tan(pressure),foot=toothPitch*.25+gap-m*1.25*Math.tan(pressure);
  for(let i=-25;i<=25;i++){
    const z=toothPitch*i;
    rack.push([pitchY-m,z-tip],[pitchY+1.25*m,z-foot],[pitchY+1.25*m,z+foot],[pitchY-m,z+tip]);
  }
  return {rack,profile};
}
function section(points,width){
  const shape=new T.Shape(points.map(([y,z])=>new T.Vector2(y,z)));
  const solid=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false});
  return solid.translate(0,0,-width/2).rotateZ(Math.PI/2).rotateY(Math.PI/2);
}
function shaft(parent,m,a,b,index){
  const mount=group(parent,'轴线'),spin=group(mount,index?'中间轴':'转向柱');
  const vector=b.clone().sub(a),length=vector.length(),r=index?.013:.019;
  mount.position.copy(a);mount.quaternion.setFromUnitVectors(unitX,vector.normalize());
  const p=new Pen(spin,m,index?'joint-steer':'column');
  p.cyl(index?'steel':'graphite',[0,0,0],[index===2?length-.026:length,0,0],r,r,24);
  if(index===2)p.cyl('steel',[length-.026,0,0],[length,0,0],.005,.005,18);
  for(const t of [.09,.36,.68,.88])p.ring('alloy',[length*t,0,0],r,.0028,alongX,24);
  p.edge('copper',30,t=>[length*(.079+.829*t),r*Math.cos(t*tau),r*Math.sin(t*tau)],.0024);
  if(index===0){p.id='angle';p.cyl('trim',[.075,0,0],[.142,0,0],.037);p.ring('teal',[.129,0,0],.037,.003,alongX,32);}
  if(index<2){
    p.id='joint-steer';p.ball('graphite',[length,0,0],[.03,.03,.03]);
    for(const s of sides)p.box('alloy',[length-.017,s*.023,0],[.054,.01,.026],.004);
    p.cyl('copper',[length,-.033,0],[length,.033,0],.009,.009,12);
  }else{
    p.id='torque';p.cyl('trim',[length-.1,0,0],[length-.058,0,0],.028);
    p.ring('teal',[length-.072,0,0],.028,.003,alongX,24);
  }
  p.join();return {mount,spin,length};
}
export function makeSteering(parent,m){
  const root=group(parent,'转向传动'),box=group(parent,'助力电机与剖开壳体'),rack=group(parent,'齿条');
  const {rack:points,profile}=cutTeeth();
  const R=new T.Quaternion().setFromAxisAngle(V([0,0,1]),-k.slope);
  rack.position.set(axle+k.fore,hub,0);
  const pin=group(root,'小齿轮轴线'),axis=group(pin,'转向小齿轮');
  pin.position.set(0,pitchY-radius,k.cut).applyQuaternion(R).add(rack.position);pin.quaternion.copy(R);
  const start=V(handCenter),A=start.clone().addScaledVector(V([Math.cos(handSlope),-Math.sin(handSlope),0]),.445);
  const end=pin.position.clone().addScaledVector(V([1,0,0]).applyQuaternion(R),-.449);
  const shafts=[shaft(root,m,start,A,0),shaft(root,m,A,end,1),shaft(root,m,end,pin.position,2)];
  const p=new Pen(axis,m,'rack-pinion');
  p.add('honey',section(profile,.016),[.008,0,0]);
  p.cyl('steel',[.016,0,0],[.0185,0,0],.0047,.0043,20);
  p.box('teal',[.0164,.0053,0],[.0008,.0028,.001]);
  for(let i=0;i<6;i++){
    const a=(i+.5)*tau/6,y=.00575*Math.cos(a),z=.00575*Math.sin(a);
    p.cyl('graphite',[.016,y,z],[.0164,y,z],.00055,.00055,10);
  }
  p.cyl('smoke',[.0184,0,0],[.0193,0,0],.0029,.0027,6);p.join();
  const bar=new Pen(rack,m,'rack'),left=points[0][1],right=points.at(-1)[1];
  const foot=[...points,[.012,right],[.012,left]];
  // Centre the extrusion along the inclined pinion, not the vehicle's X axis.
  // A world-X offset here lifts the complete rack away from the pitch circle.
  bar.add('steel',section(foot,.02),V([.008,0,k.cut]).applyQuaternion(R).toArray(),R);
  for(const s of sides){
    const z=k.cut+(s>0?right:left),edge=s*k.inner;
    bar.cyl('copper',[.007,0,z],[.007,0,edge],.0135,.0135,24);
    bar.ball('steel',[0,0,edge],[.027,.027,.027]);
    for(let i=0;i<3;i++)bar.ring('graphite',[.007,0,edge-s*(.027+.007*i)],.0135,.0015,null,18);
  }
  bar.join();
  const casing=new Pen(box,m,'rack');
  casing.cyl('graphite',[.007,0,-.088],[.007,0,.256],.031);
  for(const z of [-.088,.226,.256])casing.ring('alloy',[.007,0,z],.032,.005,null,28);
  casing.id='eps';casing.cyl('steel',[.068,.022,-.073],[.068,.022,.126],.048);
  casing.cyl('graphite',[.068,.022,.126],[.068,.022,.148],.048,.04);
  casing.box('steel',[.04,.014,.164],[.135,.085,.044],.021);
  for(let j=0;j<6;j++)casing.ring('alloy',[.068,.022,-.043+.023*j],.048,.002,null,30);
  casing.join();box.position.copy(rack.position);
  const column={root,axis,shafts,radius,pitchY,toothPitch,profile,rack:points,
    turn(angle){for(const {spin} of shafts)spin.rotation.x=angle;axis.rotation.x=angle;}};
  return {rack,steeringBox:box,column};
}
