import * as T from 'three';
import {Pen,group,offset} from './coach-kit.mjs';
import {tau} from './coach-shape.mjs';
import {pulleys,drivePath,beltMotion} from './poly-v.mjs';

const origin=[1.708,.463,0],alongX=[0,Math.PI/2,0];
const centre=w=>offset(origin,0,w.v,-w.u);
const section=(profile,n=72)=>new T.LatheGeometry(profile.map(([ax,r])=>new T.Vector2(r,ax)),n).rotateZ(-Math.PI/2);
const count=6,pitch=.0034,half=count*pitch/2;
const groove=i=>pitch*(i-(count-1)/2);

// Extrude a longitudinally ribbed section on the signed normal to the path.
// Its flat back rides the two smooth return rollers. The six ribs and wheel
// grooves are dimensioned together, not drawn as stripes over cylinders.
function drawBelt(p){
  p.id='belt';
  const section=[[-half,-.00175],[-half,.00098]];
  for(let i=0;i<count;i++){
    const x=groove(i);
    section.push([x-.00119,.00098],[x-.00028,.00246],[x+.00028,.00246],[x+.00119,.00098]);
  }
  section.push([half,.00098],[half,-.00175],section[0]);
  const path=[];
  for(const seg of drivePath.segments){
    const n=seg.sweep?Math.ceil(Math.abs(seg.sweep)*21):1;
    for(let i=0;i<n;i++)path.push(seg.point(i/n));
  }
  path.push(path[0]);
  const point=(t,i)=>{
    const {u,v,du,dv}=path[Math.round(t*(path.length-1))],[x,h]=section[i];
    return offset(origin,x,v-h*du,-u-h*dv);
  };
  for(let i=0;i<section.length-1;i++){
    p.strip(i===0||i===section.length-3?'graphite':'rubber',path.length-1,t=>point(t,i),t=>point(t,i+1));
  }
}
function wheel(p,w){
  const {r,sign,id}=w,b=centre(w),a=x=>offset(b,x,0,0);
  const at=(x,r,t)=>offset(b,x,r*Math.cos(t),r*Math.sin(t));
  const back=sign>0,hole=back?.007:.009;
  const edge=r-(back?.00196:.00113),rim=r-.009;
  const outline=[[-.012,rim],[-.012,edge-.0008],[-.0115,edge]];
  if(!back)for(let i=0;i<count;i++){
    const x=groove(i);
    outline.push([x-.00139,edge],[x-.00042,r-.00287],[x+.00042,r-.00287],[x+.00139,edge]);
  }
  outline.push([.0115,edge],[.012,edge-.00075],[.012,rim],outline[0]);
  p.add(back?'steel':'graphite',section(outline,r>.046?100:72),b);
  p.add('smoke',section([[-.008,hole],[-.008,rim],[.006,rim],[.006,hole],[-.008,hole]]),b);
  p.ring('machined',a(.012),rim+.002,.001,alongX,56);
  if(id==='pulley'){
    p.ring('rubber',a(.009),r-.013,.0041,alongX,64);
    p.ring('alloy',a(.012),r-.017,.0019,alongX);
    p.cyl('graphite',a(-.014),a(.011),.025);
    for(let j=0;j<6;j++){
      const t=j*tau/6,pin=x=>at(x,.042,t);
      p.cyl('steel',pin(.006),pin(.009),.009);
      p.cyl('alloy',pin(.009),pin(.012),.006,.006,6);
    }
  }else{
    const n=back?21:12;
    for(let j=0;j<n;j++){
      const t=j*tau/n;
      p.box(back?'graphite':'steel',at(.008,(hole+rim)/2,t),[.004,rim-hole,.0025],0,[t,0,0]);
    }
    p.ring('steel',a(.01),hole+.004,.0022,alongX,32);
  }
  if(!back){
    p.cyl('steel',a(-.024),a(.014),hole+.002);
    p.cyl('machined',a(.014),a(.019),hole,hole,6);
  }
  // A single contrasting witness mark tracks each complete turn.
  p.box(back?'amber':'teal',at(.0124,r-.006,0),[.0014,.005,.009]);
}
function fixed(p,w){
  const b=centre(w),a=x=>offset(b,x,0,0);
  const at=(x,r,t)=>offset(b,x,r*Math.cos(t),r*Math.sin(t));
  if(w.sign>0){
    p.cyl('steel',a(-.038),a(.013),.0066);
    p.cyl('machined',a(.013),a(.015),.0115);
    p.cyl('alloy',a(.015),a(.02),.008,.008,6);
    p.cyl('steel',a(-.047),a(-.014),.0165);
    if(w.id==='tensioner'){
      const pivot=offset(b,-.026,.011,.056);
      p.cyl('alloy',a(-.026),pivot,.011);
      p.cyl('graphite',offset(pivot,-.018,0,0),offset(pivot,.011,0,0),.027);
      p.cyl('alloy',offset(pivot,.011,0,0),offset(pivot,.012,0,0),.022);
      p.cyl('steel',offset(pivot,.012,0,0),offset(pivot,.017,0,0),.01,.01,6);
    }
    return;
  }
  if(w.id==='pulley'){
    p.cyl('steel',a(-.055),a(-.025),.018);
    p.add('alloy',section([[-.034,.0114],[-.034,.027],[-.015,.027],[-.015,.0114],[-.034,.0114]],44),b);
    p.ring('graphite',a(-.018),.019,.002,alongX,28);
    return;
  }
  const pump=w.id==='pump',generator=w.id==='alternator';
  const size=pump?.039:generator?.059:.057,depth=pump?.057:.109;
  p.cyl('graphite',a(-depth),a(-.026),size*.86);
  p.add('alloy',section([[-.045,.0114],[-.045,size*.83],[-.023,.021],[-.023,.0114],[-.045,.0114]],44),b);
  p.ring('steel',a(-.026),.016,.005,alongX,32);
  if(pump){
    p.cyl('alloy',a(-depth),a(-.04),size);
    p.cyl('steel',a(-.042),offset(b,-.048,0,.067),.012);
    p.ring('steel',a(-.045),size,.003,alongX,32);
  }else if(generator){
    for(let j=0;j<8;j++)p.ring('copper',a(-.087+.005*j),size*.864,.0025,alongX,48);
    for(const x of [-.096,-.041])p.cyl('alloy',a(x-.005),a(x+.005),size);
    for(let i=0;i<20;i++){
      const t=i*tau/20;
      p.box('machined',at(-.069,size-.003,t),[.053,.006,.006],0,[t,0,0]);
      p.cyl('alloy',at(-.037,size-.004,t),at(-.024,.024,t+.074),.00245,.0032,7);
    }
  }else{
    p.cyl('steel',a(-depth),a(-.039),size*.94);
    for(const x of [-.102,-.086,-.042])p.ring('alloy',a(x),size-.002,.003,alongX,44);
    for(let i=0;i<8;i++){
      const t=i*tau/8;
      p.cyl('alloy',at(-.102,size,t),at(-.035,size,t),.0045);
      p.cyl('steel',at(-.035,size,t),at(-.031,size,t),.0038,.0038,6);
    }
  }
}
function identify(p,w){
  p.id=w.id==='guideRoller'?'belt':w.id;
  p.feature=w.id==='guideRoller'?w.id:'';
}
// Identical working surfaces on the assembled engine and in the live lesson.
export function accessories(p){
  drawBelt(p);
  for(const w of pulleys){identify(p,w);wheel(p,w);fixed(p,w);}
  p.feature='';
}
const bodyNames={pulley:'曲轴端支承',guideRoller:'导向轮固定座',tensioner:'张紧臂与支座',pump:'水泵壳体',alternator:'发电机壳与绕组',acpump:'空调压缩机壳体'};
export function createAccessory(parent,materials){
  const root=group(parent,'多楔附件带'),stops=new Map(),rig={root,stops};root.visible=false;
  root.position.set(...origin);
  rig.belt=group(root,'多楔附件带');
  const belt=new Pen(rig.belt,materials);drawBelt(belt);belt.join(origin);
  for(const w of pulleys){
    for(const moving of [true,false]){
      const id=moving?w.id:w.id+'Body',unit=rig[id]=group(root,moving?w.name:bodyNames[w.id]);
      unit.position.set(0,w.v,-w.u);
      const p=new Pen(unit,materials);
      identify(p,w);(moving?wheel:fixed)(p,w);p.join(centre(w));
    }
    stops.set(w.id,{bodies:[rig[w.id]]});
  }
  const ink=new T.BoxGeometry(.0012,.00345,.0052);
  const marks=rig.marks=Array.from({length:18},(_,i)=>{
    const mark=new T.Mesh(ink,i?materials.ceramic:materials.amber);
    mark.userData.part='belt';mark.name='带速标记';root.add(mark);return mark;
  });
  rig.setAngle=(degrees,rpm,hideMarks=false)=>{
    const data=beltMotion(degrees,rpm);
    for(const {id} of pulleys)rig[id].rotation.x=data.spin[id];
    for(const [i,m] of marks.entries()){
      m.visible=!hideMarks;if(hideMarks)continue;
      const q=drivePath.at(data.distance+drivePath.length*i/marks.length);
      m.position.set(half+.00042,q.v,-q.u);m.rotation.x=Math.atan2(q.dv,q.du);
    }
    return data;
  };
  return rig;
}
