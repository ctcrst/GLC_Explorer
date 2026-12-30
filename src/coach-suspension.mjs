import * as T from 'three';
import {axle,hub,track,tau,rad,sides} from './coach-shape.mjs';
import {Pen,V,group,offset} from './coach-kit.mjs';
import {sleeve} from './crank.mjs';

// Front-right teaching linkage [4,21]. The wheel centre is the vehicle datum;
// hard points, travel and motion ratio are examples, NOT alignment specifications.
// One rigid upper fork has two inboard bushes and one shared ball. The remaining
// three links are the spring arm, diagonal thrust link and fixed-length tie rod.
const origin=V([0,hub,track[0]]),mount=V([.018,.853,.475]),up=V([0,1,0]);
const ties=[
  [[-.174,.545,.419],[0,.543,.637]],[[.174,.545,.419],[0,.543,.637]],
  [[.081,.277,.338],[.033,.246,.644]],[[-.242,.293,.369],[-.032,.252,.650]],
  [[.174,.386,.363],[.146,hub,.672]]
].map(([start,end])=>({start:V(start),joint:V(end).sub(origin),r2:V(end).distanceToSquared(V(start))}));
const atFoot=j=>ties[2].start.clone().lerp(j,.562);
const rest=mount.distanceTo(atFoot(ties[2].joint.clone().add(origin)));

// Prescribe wheel height, then solve the five remaining rigid-body DOFs from
// the five length constraints. Each angular derivative is (r × link) · dφ.
// Restart at the datum each time so seeking backwards is path independent.
function linkage(travel){
  const q=new T.Quaternion(),center=origin.clone();center.y+=travel;
  const ends=ties.map(()=>new T.Vector3());
  for(let count=0;count<8;count++){
    const eq=ties.map(({start,joint,r2},i)=>{
      const r=joint.clone().applyQuaternion(q),link=ends[i].copy(center).add(r).clone().sub(start);
      const a=r.cross(link);
      return [link.x,link.z,a.x,a.y,a.z,(r2-link.lengthSq())/2];
    });
    if(eq.every(row=>Math.abs(row[5])<1e-12))return {center,q,ends};
    for(let i=0;i<5;i++){
      let best=i;
      for(let j=i+1;j<5;j++)if(Math.abs(eq[j][i])>Math.abs(eq[best][i]))best=j;
      [eq[i],eq[best]]=[eq[best],eq[i]];
      const pivot=eq[i][i];
      for(let k=i;k<6;k++)eq[i][k]/=pivot;
      for(let j=0;j<5;j++)if(j!==i){
        const n=eq[j][i];for(let k=i;k<6;k++)eq[j][k]-=n*eq[i][k];
      }
    }
    center.x+=eq[0][5];center.z+=eq[1][5];
    const axis=V([eq[2][5],eq[3][5],eq[4][5]]),amount=axis.length();
    if(amount)q.premultiply(new T.Quaternion().setFromAxisAngle(axis.normalize(),amount)).normalize();
  }
  throw Error('Suspension outside exhibit travel');
}

const axisY=[Math.PI/2,0,0];
const circum=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)];
const hoop=(p,mat,y,r,t)=>p.ring(mat,[0,y,0],r,t,axisY,58);
function bush(p,point,r=.032){
  const id=p.id;p.id='bush';
  p.cyl('steel',offset(point,-.025,0,0),offset(point,.025,0,0),r);
  p.cyl('rubber',offset(point,-.028,0,0),offset(point,.028,0,0),r*.78);
  p.cyl('machined',offset(point,-.032,0,0),offset(point,.032,0,0),r*.41);
  for(const s of sides)p.cyl('graphite',offset(point,s*.031,0,0),offset(point,s*.039,0,0),r*.34,r*.34,6);
  p.id=id;
}
function makeLinks(root,m){
  const fork=group(root,'上控制臂'),p=new Pen(fork,m,'wishbone');
  const pivot=ties[0].start.clone();pivot.x=0;fork.position.copy(pivot);
  const ball=ties[0].joint.clone().add(origin).sub(pivot).toArray();
  const links=ties.map(({start,joint},i)=>{
    if(i<2){
      const a=start.clone().sub(pivot).toArray(),s=sides[i];
      const arch=[a,[.15*s,.012,.105],[.108*s,.018,.179],ball];
      p.tube('alloy',arch,.018,false,12,25);
      p.tube('steel',arch.map(v=>offset(v,0,.014,0)),.008,false,6,25);
      bush(p,a);return {a,b:ball,body:fork,joint:joint.toArray()};
    }
    const j=i-2,body=group(root,['弹簧控制臂','纵向支撑杆','横拉杆'][j]);
    const t=new Pen(body,m,['lower','radius','trackrod'][j]);
    const a=[0,0,0],axis=joint.clone().add(origin).sub(start),b=axis.toArray();
    const pt=u=>axis.clone().multiplyScalar(u).toArray();
    body.position.copy(start);
    if(i===2){
      t.cyl('teal',a,b,.026,.021,14);
      for(const s of sides)t.cyl('steel',offset(pt(.09),s*.026,0,0),offset(pt(.93),s*.015,0,0),.011,.008,9);
      const seat=pt(.562);t.ball('teal',seat,[.043,.031,.034]);
      t.cyl('chrome',offset(seat,-.042,0,0),offset(seat,.042,0,0),.012,.012,6);
      bush(t,a,.036);
    }else if(i===3){
      bush(t,a,.046);t.cyl('alloy',pt(.07),b,.025,.017,12);
      t.cyl('steel',offset(pt(.1),0,.019,0),offset(pt(.93),0,.011,0),.009,.006);
    }else{
      t.ball('graphite',a,[.023,.023,.023]);
      t.cyl('steel',a,b,.012,.011);t.cyl('machined',pt(.54),pt(.85),.016,.016,6);
      for(let n=0;n<6;n++)t.cyl('rubber',pt(n*.032),pt(n*.032+.021),.026-.001*n);
    }
    t.id=i===4?'end':'ball';t.ball(i===4?'teal':'graphite',b,[.026,.026,.026]);
    t.cyl('alloy',offset(b,0,.017,0),offset(b,0,.038,0),.012,.012,6);t.join();
    return {a,b,axis:axis.normalize(),body,joint:joint.toArray()};
  });
  p.id='ball';p.ball('graphite',ball,[.034,.031,.033]);
  p.cyl('steel',offset(ball,0,.024,0),offset(ball,0,.045,0),.014,.014,6);p.join();
  return links;
}
function makeStrut(root,m){
  const strut=group(root,'右前弹簧减振支柱'),top=group(strut,'上支座与缓冲块');
  const barrel=group(strut,'剖开工作缸与下弹簧座'),rod=group(strut,'活塞、节流孔与活塞杆');
  const coil=group(strut,'螺旋弹簧'),spring=group(coil,'钢丝');spring.position.y=.252;
  const p=new Pen(barrel,m,'damper'),b=new Pen(top,m,'topmount');
  bush(p,[0,0,0]);p.cyl('graphite',[0,.008,0],[0,.092,0],.027,.036);
  // Cut an inspection window on the inboard side only. Both the piston and
  // rod pass through open bores; the valve plate below has physical ports.
  const a=1.94;
  const wall=[[.029,.086],[.036,.086],[.036,.304],[.029,.304],[.029,.086]].map(q=>new T.Vector2(...q));
  p.add('steel',new T.LatheGeometry(wall,60,-a,a*2));
  for(const s of sides)p.strip('alloy',1,t=>circum(.029,.086+.218*t,s*a),t=>circum(.036,.086+.218*t,s*a));
  hoop(p,'machined',.09,.036,.003);hoop(p,'chrome',.302,.035,.0025);
  p.add('graphite',sleeve(.012,.036,.021),[0,.314,0]);
  p.add('rubber',sleeve(.012,.022,.012),[0,.328,0]);
  p.add('steel',sleeve(.037,.077,.009),[0,.2475,0]);
  hoop(p,'machined',.25,.077,.003);hoop(p,'rubber',.252,.06,.0025);
  for(let i=0;i<6;i++){
    const q=(i-2.5)*.61;p.cyl('graphite',circum(.036,.214,q),circum(.068,.243,q),.004,.005);
  }
  p.join();
  b.cyl('graphite',[0,-.055,0],[0,-.035,0],.075,.053);
  b.cyl('rubber',[0,-.035,0],[0,.007,0],.056,.053);
  b.cyl('steel',[0,-.006,0],[0,.004,0],.079);hoop(b,'chrome',0,.078,.002);
  b.cyl('machined',[0,.004,0],[0,.019,0],.028);
  for(let i=0;i<3;i++){
    const a=i*tau/3;b.cyl('steel',circum(.064,.004,a),circum(.064,.022,a),.007,.007,6);
  }
  b.add('machined',sleeve(.016,.077,.009),[0,-.0595,0]);
  for(let i=0;i<5;i++)hoop(b,'honey',-.074-.012*i,.019,.0064);b.join();
  const r=new Pen(rod,m,'damper');
  r.cyl('chrome',[0,.006,0],[0,.42,0],.0118,.0118,48);
  r.cyl('graphite',[0,-.016,0],[0,.014,0],.012,.012,6);
  const shape=new T.Shape();shape.absarc(0,0,.0286,0,tau,false);
  const ports=[];
  for(let i=0;i<8;i++){
    const v=circum(.0205,0,(i+.5)*tau/8),hole=new T.Path();
    hole.absarc(v[0],-v[2],.004,0,tau,true);shape.holes.push(hole);ports.push(v);
  }
  const plate=new T.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:false,curveSegments:20});
  r.add('copper',plate.translate(0,0,-.008).rotateX(-Math.PI/2));
  for(const s of sides)hoop(r,'graphite',s*.0045,.0277,.0011);
  r.join();
  const helix=new Pen(spring,m,'coil-spring');
  helix.edge('teal',230,t=>circum(.06,.010+.25*t,t*tau*6.5),.010,false,12);
  helix.join();
  const flow=group(rod,'节流孔油流示意'),oil=[],geo=new T.SphereGeometry(.0029,12,8);
  for(const j of [3,4])for(let i=0;i<6;i++){
    const dot=new T.Mesh(geo,m.amber);dot.position.set(...ports[j]);dot.userData.phase=i/6;
    flow.add(dot);oil.push(dot);
  }
  return {strut,barrel,top,rod,coil,spring,flow,oil};
}
export function createSuspension(car){
  const m=car.materials,root=group(car.root,'右前悬架 · 固定车身'),links=makeLinks(root,m);
  root.position.x=axle;root.visible=false;
  const column=makeStrut(root,m),{strut,barrel,rod,top,spring,coil,flow,oil}=column;
  const corner=group(root,'转向节、制动盘与制动钳'),w=car.wheels[1],tyre=w.wheel.clone();
  corner.add(w.rotor.clone(),w.caliper.clone(),car.road.knuckles[1].clone(),tyre);
  const seat=new Pen(corner,m,'knuckle');
  for(const i of [2,3])seat.cyl('steel',[0,-.124,-.17],links[i].joint,.022,.019);
  seat.join();
  function setAngle(angle,{amplitude=60,tyre:showTyre=false,detail=false}={}){
    const travel=Math.sin(angle*rad)*amplitude/1000,{center,q,ends}=linkage(travel);
    corner.position.copy(center);corner.quaternion.copy(q);
    const t=links[0],arm=ends[0].clone().sub(t.body.position);
    t.body.rotation.x=Math.atan2(t.b[1],t.b[2])-Math.atan2(arm.y,arm.z);
    for(let i=2;i<5;i++){
      const {body,axis}=links[i];body.quaternion.setFromUnitVectors(axis,ends[i].sub(body.position).normalize());
    }
    const support=links[2].body.localToWorld(V(links[2].b).multiplyScalar(.562));
    strut.position.copy(root.worldToLocal(support));
    const axis=mount.clone().sub(strut.position),length=axis.length(),stroke=rest-length;
    strut.quaternion.setFromUnitVectors(up,axis.normalize());
    rod.position.y=length-.392;top.position.y=length;
    spring.scale.y=(length-.064-.252)/.27;
    for(const dot of oil){
      const t=dot.userData.phase+stroke*21;
      dot.position.y=.105*(t-Math.floor(t)-.5);
    }
    for(const g of [corner,coil,...links.map(k=>k.body)])g.visible=!detail;
    tyre.visible=showTyre&&!detail;flow.visible=detail;
    const normal=V([0,0,1]).applyQuaternion(q);
    return {travel,stroke,camber:-Math.asin(normal.y)/rad};
  }
  setAngle(0);return {root,corner,links,tyre,...column,setAngle};
}
