import * as T from 'three';
import {group,Pen,pts,offset,mix} from './coach-kit.mjs';
import {sides,hub,axle,track,tau,rad} from './coach-shape.mjs';
import {steering as k} from './coach-road.mjs';
import {strokeAt,gearAt,cycleAngle as turns,maxLift as travel,valveLift} from './physics.mjs';
export {valveLift};
import {makeCrankTrain,sleeve} from './crank.mjs';
import {planetPose} from './planetary.mjs';
import {makeProfile} from './transmission-detail.mjs';

const alongX=[0,Math.PI/2,0],level=[Math.PI/2,0,0];
// Normalized steering travel. Solve the actual linkage rather than rotating
// both front meshes through one arbitrary angle and stretching the tie rods.
export function steer(car,value){
  const {rack,ties,column}=car.road,angles=[];
  const L=Math.hypot(k.reach-k.fore,k.king+k.offset-k.inner);
  rack.position.z=-value*k.stroke;
  car.cabin.hand.rotation.x=-value*k.rotation;
  column.turn(car.cabin.hand.rotation.x);
  for(let j=0;j<2;j++){
    const s=sides[j],pivotZ=k.king*s,rod=ties[j],base=car.wheels[j].base;
    rod.position.z=rack.position.z+k.inner*s;
    let lo=-.85,hi=.85,angle,x,z;
    for(let i=0;i<40;i++){
      angle=(lo+hi)/2;
      x=k.reach*Math.cos(angle)+s*k.offset*Math.sin(angle)-k.fore;
      z=pivotZ+s*k.offset*Math.cos(angle)-k.reach*Math.sin(angle)-rod.position.z;
      if((Math.hypot(x,z)-L)*s>0)lo=angle;else hi=angle;
    }
    if(!value)angle=0;
    angles.push(angle/rad);rod.rotation.y=Math.atan2(x,z);
    const d=s*(track[0]-k.king);
    base.rotation.y=angle;base.position.set(axle+Math.sin(angle)*d,hub,pivotZ+Math.cos(angle)*d);
  }
  return {angles,travel:rack.position.z*1000};
}

// Match the previous output phase at a change of ratio. Shift transients
// and clutch slip are not modelled: the speed alone changes instantaneously.
export function shiftOffset(degrees,from,to,bias=0){
  return bias+gearAt(from,degrees).output-gearAt(to,degrees).output;
}
export function driveAt(car,degrees,gear=6,bias=0){
  const {ratio,output:phase}=gearAt(gear,degrees),output=phase+bias,axleRatio=3;
  // This lesson assumes the converter clutch locked. The case stays fixed;
  // the flexplate, converter and input turn with the crank, not the props.
  // As on the timing fixture: positive dial travel is clockwise seen from +X.
  car.road.converter.rotation.x=-degrees*rad;
  for(const g of [car.road.output,...car.road.shafts])g.rotation.x=-output*rad;
  for(const g of car.road.halves)g.rotation.z=-output*rad/axleRatio;
  for(const w of car.wheels)w.spin.rotation.z=-output*rad/axleRatio;
  return {output,axleRatio,ratio,wheel:output/axleRatio};
}

// Idealized cam with a radial roller follower. For a roller-centre pitch
// curve c(a), offset inward along its normal by the roller radius. This
// avoids a generic ellipse that moves independently of the drawn valves.
export const roller=.005;
const basic=.016,camHeight=.346,seat=.239,foot=.262,top=.311;
export function camEdge(cylinder,phase){
  const delta=strokeAt(0,cylinder).angle;
  return pts(240,u=>{
    const a=u*tau,t=turns(u*720+delta)-180*phase;
    const r=basic+valveLift(u*720+delta,phase);
    const dr=t>0&&t<180?2*travel*Math.sin(2*t*rad):0;
    const s=Math.sin(a),c=Math.cos(a),dy=r*s-dr*c,dz=r*c+dr*s;
    const scale=roller/Math.hypot(dy,dz);
    return [-r*c+dz*scale,dy*scale-r*s];
  });
}
function camLobe(p,x,profile,finish){
  const edge=(t,j)=>[x+j*.005,...profile[Math.round(t*(profile.length-1))]];
  p.strip(finish,profile.length-1,t=>edge(t,-1),t=>edge(t,1));
  for(const j of sides)p.strip('alloy',profile.length-1,t=>edge(t,j),t=>{
    const [x,y,z]=edge(t,j),ratio=.0061/Math.hypot(y,z);return [x,y*ratio,z*ratio];
  });
}
function valvetrain(root,m,cylinders){
  const cams=[],valves=[];
  const springs=new T.TubeGeometry(new T.CatmullRomCurve3(pts(58,t=>[.008*Math.cos(t*tau*6),t,.008*Math.sin(t*tau*6)].map((v,i)=>i===1?v*.049:v)).map(v=>new T.Vector3(...v))),84,.00146,6).scale(1,1/.049,1);
  for(const s of sides){
    const inlet=s<0,phase=inlet?0:3,part=inlet?'inlet':'outlet',id=inlet?'intake-cam':'exhaust-cam';
    const cam=group(root,inlet?'进气凸轮轴':'排气凸轮轴');cams.push(cam);
    const z=s*.018;cam.position.set(0,camHeight,z);
    const pen=new Pen(cam,m,id);pen.cyl('steel',[-.224,0,0],[.224,0,0],.0063,.0063,28);
    const mounting=new Pen(root,m,'seat');
    for(let i=0;i<cylinders.length;i++){
      const profile=camEdge(i+1,phase);
      for(const j of sides){
        const x=cylinders[i].x+.01725*j;
        camLobe(pen,x,profile,inlet?'teal':'copper');
        const head=group(root,inlet?'进气门':'排气门');head.position.set(x,seat,z);
        const v=new Pen(head,m,part);
        v.cyl(inlet?'teal':'copper',[0,-.0022,0],[0,.001,0],.014,.0126,28);
        v.cyl('alloy',[0,.001,0],[0,.007,0],.013,.003,22);
        v.cyl('chrome',[0,.006,0],[0,.087,0],.0028,.0028,12);v.join();
        mounting.add('steel',sleeve(.0131,.0156,.002),[x,seat+.001,z]);
        mounting.cyl('graphite',[x,foot-.004,z],[x,foot,z],.011,.011,18);
        const retainer=group(root,'气门弹簧上座'),r=new Pen(retainer,m,'spring-v');
        r.cyl('graphite',[0,-.001,0],[0,.003,0],.0105,.0105,18);r.join();retainer.position.set(x,top,z);
        const spring=new T.Mesh(springs,m.steel);spring.userData.part='spring-v';spring.position.set(x,foot,z);root.add(spring);
        const follower=group(root,'滚子 · 等效直动'),q=new Pen(follower,m,'follower');
        q.cyl('alloy',[-.006,0,0],[.006,0,0],roller,roller,24);q.cyl('smoke',[-.0062,0,0],[.0062,0,0],.002,.002,12);
        for(const sign of sides)q.box('steel',[sign*.0065,-.007,0],[.001,.017,.006]);
        q.box('steel',[0,-.014,0],[.014,.0025,.007]);q.join();follower.position.set(x,camHeight-basic,z);
        valves.push({phase,cylinder:i+1,profile,cam,head,retainer,follower,spring,lift:0});
      }
    }
    mounting.join();pen.join();
  }
  return {cams,valves};
}
export const stages=['进气','压缩','做功','排气'];
export const stageColors=[0x229fc5,0xd48b29,0xf64e11,0x786f9c];
// Two inlet and two exhaust valves are active at most. Reuse four sets of
// tracers. The route is a teaching aid, not a gas-dynamics calculation.
function gasStreams(parent){
  const ball=new T.SphereGeometry(.002,10,7);
  return [0,3].flatMap(phase=>{
    const material=new T.MeshBasicMaterial({color:phase?0xf68124:0x0088ca,toneMapped:false,transparent:true,depthWrite:false});
    return sides.map(j=>{
      const root=group(parent,phase?'排气流向':'进气流向');
      const dots=Array.from({length:9},()=>{
        const dot=new T.Mesh(ball,material);dot.renderOrder=4;root.add(dot);return dot;
      });
      function trace(valves,states){
        const valve=valves?.find(v=>v.phase===phase&&v.lift>.0009);
        root.visible=!!valve;
        if(!valve)return;
        const i=valve.cylinder-1,h=valve.lift,{angle,travel}=states[i];
        const x=valve.head.position.x+.01725*(j+1);
        root.position.set(x,0,0);
        // Cross the seat, turn around the moving valve head and keep the
        // in-cylinder end above the moving crown even near dead centre.
        const end=Math.max(.17,.236-travel/1000);
        const route=[[.273,.082],[.266,.057],[.26,.039],[.25,.03],[seat,.027],
          [seat-h*.24,.030],[seat-h*.33,.0335],[seat-.004-h,.034],
          [mix(seat-.004-h,end,.39),.028],[mix(seat-.004-h,end,.74),.019],[end,.009]];
        dots.forEach((dot,n)=>{
          const u=(n/dots.length+angle/72)%1;
          const t=(phase?1-u:u)*(route.length-1),k=Math.min(route.length-2,Math.floor(t)),f=t-k;
          const [y,z]=route[k],[y1,z1]=route[k+1];
          dot.position.set(0,mix(y,y1,f),(phase?1:-1)*mix(z,z1,f));
          const scale=Math.min(1,h*220,Math.abs(t-5)*.66+h*95,15*u,15*(1-u));
          dot.scale.setScalar(scale);
        });
      }
      return {root,dots,phase,trace};
    });
  });
}
export function createMotor(m){
  const train=makeCrankTrain(),root=new T.Group();root.add(train.root);root.name='M274 · 四冲程剖视';
  root.position.set(1.39,.463,0);
  const mechanism=group(root,'缸盖配气机构'),charges=[],flashes=[];
  const {valves,cams}=valvetrain(mechanism,m,train.cylinders);
  const liners=group(root,'缸套轮廓');
  const p=new Pen(liners,m,'liner'),plugs=new Pen(mechanism,m,'plug');
  const glass=new T.MeshPhysicalMaterial({color:0x99bcca,metalness:.3,roughness:.28,opacity:.124,transparent:true,depthWrite:false});
  const bore=sleeve(.0416,.0432,.144);
  const phaseVolume=new T.CylinderGeometry(.04055,.04055,1,46);
  for(const {x} of train.cylinders){
    const wall=new T.Mesh(bore,glass);wall.position.set(x,.166,0);wall.userData.part='liner';liners.add(wall);
    for(const y of [.094,.238])p.ring('steel',[x,y,0],.0429,.0012,level,44);
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});
    const charge=new T.Mesh(phaseVolume,mat);charge.renderOrder=2;charge.userData.part='piston';root.add(charge);charges.push(charge);
    const flash=new T.Mesh(new T.SphereGeometry(.01,16,10),new T.MeshBasicMaterial({color:0xffeca4,toneMapped:false,transparent:true,depthWrite:false}));
    flash.position.set(x,seat-.005,0);flash.renderOrder=3;flash.userData.part='plug';root.add(flash);flashes.push(flash);
    plugs.cyl('ceramic',[x,seat+.004,0],[x,.283,0],.005,.007,14);
    plugs.cyl('alloy',[x,.235,0],[x,.256,0],.0028,.005,14);
    plugs.cyl('steel',[x,.258,0],[x,.27,0],.008,.008,6);
  }
  p.join();plugs.join();
  const streams=gasStreams(root);
  function setAngle(degrees,air=false,advance=0,retard=0){
    // Longitudinal front view: -X angular velocity. Retain the positive
    // cycle angle for combustion, independent of the mesh's handedness.
    train.setAngle(-degrees);
    cams[0].rotation.x=-(degrees+advance)*rad/2;
    cams[1].rotation.x=-(degrees-retard)*rad/2;
    const states=train.cylinders.map(({piston,x},i)=>{
      const a=strokeAt(degrees,i+1),cap=piston.position.y+.0317;
      const gas=charges[i],fire=flashes[i];
      gas.scale.y=seat-cap;gas.position.set(x,(cap+seat)/2,0);
      gas.material.color.setHex(stageColors[a.phase]);gas.material.opacity=[.405,.578,.672,.372][a.phase];
      const burn=Math.max(0,1-Math.abs(a.angle-366)/26);
      fire.visible=burn>0;fire.material.opacity=burn;fire.scale.set(1+2.37*burn,.34+.41*burn,1+2.37*burn);
      return a;
    });
    for(const v of valves){
      const shift=v.phase?-retard:advance;
      const h=v.lift=valveLift(states[v.cylinder-1].angle+shift,v.phase);
      v.head.position.y=seat-h;v.follower.position.y=camHeight-basic-h;
      v.spring.scale.y=top-foot-h;v.retainer.position.y=top-h;
    }
    // Geometric overlap alone cannot predict flow direction. Only show
    // nominal flow arrows on the unshifted ideal cycle.
    for(const flow of streams)flow.trace(air&&!advance&&!retard?valves:null,states);
    return states;
  }
  setAngle(65);return {root,train,mechanism,cams,valves,charges,flashes,liners,streams,setAngle};
}

export function createGear(m){
  const root=new T.Group(),scale=.148/179;
  root.name='9G · 单排运动原理';root.position.set(.725,.463,0);root.rotation.y=Math.PI/2;
  function gear(parent,id,mat,r,hub,depth,holes){
    const part=id==='ring'?'annulus':id;
    const g=group(parent,part),p=new Pen(g,m,part);
    p.add(mat,makeProfile(id).clone().scale(scale,scale,depth));
    const d=depth/2;
    if(id==='ring'){
      for(const k of sides)p.ring('steel',[0,0,k*d],.145,.0029,null,86);
    }else{
      p.add(mat,sleeve(hub,r+.0002,depth*.935).rotateX(Math.PI/2));
      p.ring('chrome',[0,0,d],r-.0005,.0009,null,40);
    }
    for(let i=0;i<holes;i++){
      const a=tau*i/holes,z=(r+hub)/2,x=z*Math.cos(a),y=z*Math.sin(a),k=id==='ring'?.0029:.0046;
      p.cyl(!i?'ceramic':'graphite',[x,y,d-.003],[x,y,d+.001],k,k,16);
      if(!i)p.ring('amber',[x,y,d+.002],k,.0012,null,22);
    }
    p.join();return g;
  }
  const ring=gear(root,'ring','teal',.145,.128,.058,16);
  const sun=gear(root,'sun','copper',.039,.012,.043,6);
  const one=gear(root,'planet','alloy',.024,.0124,.043,6);
  const planets=[one,one.clone(),one.clone()];root.add(planets[1],planets[2]);
  const carrier=group(root,'行星架'),pins=[],p=new Pen(carrier,m,'carrier');
  const at=(a,z=0)=>[105*scale*Math.cos(a),105*scale*Math.sin(a),z];
  for(let j=0;j<3;j++){
    const a=tau*j/3;
    const pin=group(carrier,'行星销');pin.position.set(...at(a));pins.push(pin);
    const q=new Pen(pin,m,'carrier');q.cyl('honey',[0,0,-.046],[0,0,.027],.0113,.0113,24);
    q.cyl('smoke',[0,0,.027],[0,0,.031],.008,.008,6);q.join();
    p.cyl('honey',at(a,-.035),at(a+tau/3,-.035),.007);
    p.cyl('honey',at(a,-.035),[0,0,-.035],.009);
  }
  p.id='output';p.cyl('graphite',[0,0,-.066],[0,0,-.029],.022);p.join();
  const b=new Pen(sun,m,'input');b.cyl('smoke',[0,0,-.023],[0,0,.045],.0115,.0115,22);
  b.box('chrome',[0,.011,.03],[.005,.004,.027]);b.join();
  function setAngle(angle,mode){
    const state=planetPose(angle,mode);ring.rotation.z=state.ring*rad;sun.rotation.z=state.sun*rad;carrier.rotation.z=state.carrier*rad;
    planets.forEach((o,i)=>{
      const [,x,y,spin]=state.bodies[i+2];o.position.set(x*scale,y*scale,0);o.rotation.z=spin*rad;
    });
    return state;
  }
  setAngle(0,0);return {root,scale,ring,planets,sun,carrier,pins,setAngle};
}

// Expensive profiles are initialized only when an exposed mechanism is requested.
export function internals(car){
  if(car.internals)return car.internals;
  const motor=createMotor(car.materials),gear=createGear(car.materials);
  for(const g of [motor.root,gear.root]){car.root.add(g);g.visible=false;}
  return car.internals={motor,gear};
}
