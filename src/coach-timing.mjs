import {Pen,group} from './coach-kit.mjs';
import {rad,tau} from './coach-shape.mjs';
import {camEdge} from './coach-motion.mjs';
import {sleeve} from './crank.mjs';
import {silentLoop,driveChain,makeChain,plateGeometry,sprocket,spin} from './silent-chain.mjs';

// M274 family layout [9 pp.24–25, 69], viewed from the free end. This is an
// independent teaching cutaway. The pitches, centre distances, link counts,
// number of vanes and oil-pump ratio are examples, NOT service specifications.
export const mainLoop=silentLoop(h=>[[0,0,18],[.061,h,36],[-.061,h,36]],.33);
export const pumpLoop=silentLoop(h=>[[0,0,18],[.062,-h,22]],.101);
const front=.013,rear=-.013;
const polar=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
const ring=(p,mat,i,o,a,b)=>p.add(mat,sleeve(i,o,b-a).rotateX(Math.PI/2),[0,0,(a+b)/2]);
const disc=(p,mat,r,a,b,n=40)=>p.cyl(mat,[0,0,a],[0,0,b],r,r,n);
function sector(p,mat,r,R,a,b,z,h){
  const points=[];
  for(const k of [r,R])for(let i=0;i<=12;i++)points.push(polar(k,a+(b-a)*(k===r?i:12-i)/12));
  p.add(mat,plateGeometry(points,[],h),[0,0,z]);
}
function bolt(p,x,y,z,r){
  p.cyl('alloy',[x,y,z],[x,y,z+.0022],r,r,6);
  p.cyl('smoke',[x,y,z+.0022],[x,y,z+.0024],r*.47,r*.45,6);
}
function driveUnit(owner,m){
  const g=group(owner,'曲轴前端 · 双链轮'),p=new Pen(g,m,'crank');
  sprocket(p,mainLoop,0,.0164,front);sprocket(p,pumpLoop,0,.0164,rear);
  disc(p,'steel',.01638,-.073,.024);disc(p,'graphite',.022,-.076,-.034);
  ring(p,'steel',.0164,.0198,front+.0048,.021);
  ring(p,'alloy',.009,.0163,.024,.028);
  disc(p,'steel',.009,.024,.031,6);disc(p,'smoke',.0047,.031,.0312,6);
  p.box('index',[0,.0126,.0282],[.003,.007,.0004]);p.join();return g;
}

// Cut away the cover, leaving the fixed central actuator and showing both
// sets of chambers. The hub and all four vanes turn WITH the cam, not with
// the sprocket/stator. The two indexed witness marks coincide at zero trim.
function phaser(owner,m,i){
  const {x,y}=mainLoop.wheels[i],inlet=i===1,name=inlet?'进气':'排气';
  const gear=group(owner,name+'链轮与调相器外壳'),cam=group(owner,name+'凸轮轴端与叶片转子');
  const valve=group(owner,name+'相位电磁阀 · Y49/'+i);
  for(const g of [gear,cam,valve])g.position.set(x,y,front);
  let p=new Pen(gear,m,'phaser');
  sprocket(p,mainLoop,i,.0386,0);
  ring(p,'graphite',.013,.044,-.013,-.00485);
  ring(p,'steel',.0368,.03855,-.00485,.005);
  ring(p,'steel',.0368,.044,.0048,.013);
  ring(p,'alloy',.0427,.044,.013,.0135);
  for(let j=0;j<4;j++){
    const a=(j+.5)*tau/4;
    sector(p,'steel',.022,.0369,a-11*rad,a+11*rad,.004,.017);
    bolt(p,...polar(.032,a,.0125),.0034);
    for(let k=-2;k<=2;k++){
      const b=a-Math.PI/4+5*rad*k;
      p.box(k?'ceramic':'index',polar(.039,b,.01318),[k?.0032:.00435,k?.00055:.0019,.00036],0,[0,0,b]);
    }
  }
  p.join();
  p=new Pen(cam,m,'phaser');
  disc(p,'steel',.0129,-.032,.007);disc(p,'steel',.008,-.133,-.032);
  disc(p,'alloy',.0217,-.0044,.0123);
  ring(p,'graphite',.013,.019,.0123,.013);
  for(let j=0;j<4;j++){
    const a=j*tau/4;
    sector(p,'machined',.02155,.0365,a-6*rad,a+6*rad,.005,.0156);
    p.box('index',polar(.031,a,.013),[.0105,.0019,.00042],0,[0,0,a]);
  }
  p.id=inlet?'intake-cam':'exhaust-cam';
  // Same No. 1 lobe outline as the engine cutaway. In this view X = −Zcar.
  const lobe=camEdge(1,inlet?0:3).slice(0,-1).map(([y,z])=>[-z,y]);
  for(const z of [-.052,-.096])p.add(inlet?'teal':'copper',plateGeometry(lobe,[[0,0,.00835]],.014),[0,0,z]);
  ring(p,'machined',.00812,.012,-.133,-.113);p.join();
  p=new Pen(valve,m,'camvalve');
  disc(p,'graphite',.016,.014,.018);disc(p,'copper',.0156,.018,.031);
  disc(p,'honey',.0144,.031,.032);disc(p,'steel',.005,.032,.033);
  p.box('trim',[0,.018,.023],[.013,.013,.008],.0009);
  p.box('graphite',[0,.024,.023],[.015,.004,.01],.001);
  for(const s of [-1,1])p.cyl('index',[s*.0027,.026,.023],[s*.0027,.029,.023],.00065);
  p.join();
  // The oil surfaces are behind the cut-open vane faces, bounded by the
  // stator stops and rotor. Change their angular spans, not their radii.
  const windows=[];
  for(const s of [1,-1]){
    p=new Pen(gear,m,'phaser');
    for(let j=0;j<4;j++)p.sheet(s===1?'teal':'honey',18,1,(t,v)=>polar(v?.03678:.0218,(j*90+s*(6.2+t*27.6))*rad,-.001));
    const [mesh]=p.join(),{geometry}=mesh;
    geometry.computeBoundingSphere();geometry.boundingSphere.radius=.038;
    windows.push({s,pos:geometry.attributes.position});
  }
  let last;
  function pose(angle,shift){
    gear.rotation.z=spin(mainLoop,i,angle);
    cam.rotation.z=gear.rotation.z-shift*rad/2;
    if(last===shift)return;
    last=shift;
    for(const {s,pos} of windows){
      const start=s*6.2-shift/2;
      for(let j=0;j<4;j++)for(let k=0;k<=18;k++){
        const a=(90*j+start+(s*33.8-start)*k/18)*rad;
        for(let v=0;v<=1;v++){
          const r=v?.03678:.0218;
          pos.setXY(38*j+19*v+k,Math.cos(a)*r,Math.sin(a)*r);
        }
      }
      pos.needsUpdate=true;
    }
  }
  return {gear,cam,valve,pose};
}

function oilPump(owner,m){
  const {x,y}=pumpLoop.wheels[1],gear=group(owner,'机油泵从动链轮与轴'),body=group(owner,'机油泵壳体与吸油口');
  gear.position.set(x,y,rear);body.position.copy(gear.position);
  let p=new Pen(gear,m,'oilpump');
  sprocket(p,pumpLoop,1,.0094,0,Array.from({length:6},(_,j)=>polar(.0188,tau*j/6,.0048)));
  disc(p,'steel',.00938,-.079,.008);disc(p,'alloy',.0082,.008,.013,6);
  p.box('index',[.019,.006,.00499],[.012,.002,.00038],0,[0,0,.31]);p.join();
  p=new Pen(body,m,'oilpump');
  ring(p,'steel',.00965,.034,-.074,-.023);ring(p,'friction',.00965,.036,-.023,-.017);
  ring(p,'machined',.00965,.016,-.017,-.01);ring(p,'friction',.00965,.036,-.082,-.074);
  for(let j=0;j<5;j++){
    const a=(j+.5)*tau/5;
    p.box('machined',polar(.034,a,-.049),[.005,.003,.05],.00085,[0,0,a]);
    bolt(p,...polar(.032,a,-.017),.00265);
  }
  p.cyl('steel',[-.115,0,-.052],[-.027,0,-.052],.018);
  for(const t of [-.108,-.092,-.068,-.044])p.cyl('friction',[t-.002,0,-.052],[t+.002,0,-.052],.020);
  p.cyl('alloy',[-.121,0,-.052],[-.115,0,-.052],.014,.014,6);
  p.tube('graphite',[[0,-.029,-.049],[-.004,-.047,-.049],[-.031,-.063,-.049],[-.04,-.076,-.049]],.012);
  p.add('steel',sleeve(.010,.016,.009),[-.04,-.078,-.049]);
  p.join();return {gear,body};
}

function rail(owner,m,loop,i,title,fraction,oil=false){
  const a=loop.wheels[i],long=fraction*a.span*loop.pitch,half=long/2;
  const ref=group(owner,title),id=oil?'oilchain':'guide';
  ref.position.set(a.x0+a.dx*a.span/2,a.y0+a.dy*a.span/2,oil?rear:front);
  ref.rotation.z=Math.atan2(a.dy,a.dx);
  const p=new Pen(ref,m,id);
  p.box('walnut',[0,-.00405,0],[long,.0036,.016],.0011);
  p.box('trim',[0,-.00865,0],[long-.003,.0056,.017],.00135);
  p.box('graphite',[0,-.014,0],[long-.014,.0055,.007],.001);
  const n=Math.max(3,Math.round(long/.015));
  for(let j=1;j<n;j++){
    const x=long*((j-.5)/(n-1)-.5);
    p.box('graphite',[x,-.0139,0],[.002,.007,.015],0,[0,0,(j%2?1:-1)*.53]);
  }
  for(const s of [-1,1]){
    const x=s*(half-.011);
    p.cyl('trim',[x,-.016,-.009],[x,-.016,.009],.0075);
    bolt(p,x,-.016,.009,.004);
  }
  p.join();return ref;
}
function tensioner(owner,m,rail){
  const g=group(owner,'液压张紧器'),p=new Pen(g,m,'tension');
  g.rotation.copy(rail.rotation);g.position.copy(rail.position);g.translateX(.076);g.translateY(-.0178);
  p.cyl('alloy',[0,-.025,0],[0,0,0],.0065);
  p.cyl('steel',[0,-.009,0],[0,-.002,0],.008);
  p.cyl('graphite',[0,-.053,0],[0,-.021,0],.012);
  p.cyl('machined',[0,-.057,0],[0,-.051,0],.012,.012,6);
  p.box('steel',[0,-.034,0],[.048,.009,.014],.002);
  for(const s of [-1,1])p.cyl('alloy',[s*.019,-.042,0],[s*.019,-.038,0],.004,.004,6);
  p.join();return g;
}

export function createTiming(parent,m){
  const root=group(parent,'正时链与机油泵链');root.visible=false;
  root.position.set(1.65,.463,0);root.rotation.y=Math.PI/2;
  const main=makeChain(root,m,'chain','凸轮轴正时链',mainLoop,front);
  const oil=makeChain(root,m,'oilchain','机油泵驱动链',pumpLoop,rear);
  const drive=driveUnit(root,m),intake=phaser(root,m,1),exhaust=phaser(root,m,2),pump=oilPump(root,m);
  const upper=rail(root,m,mainLoop,1,'上导轨',.79),fixed=rail(root,m,mainLoop,0,'长导轨',.77);
  const slider=rail(root,m,mainLoop,2,'张紧轨',.77),tension=tensioner(root,m,slider);
  const lower=rail(root,m,pumpLoop,1,'机油泵链导轨',.62,true);
  function setAngle(angle,advance=0,retard=0){
    driveChain(main,mainLoop,angle);driveChain(oil,pumpLoop,angle);
    drive.rotation.z=spin(mainLoop,0,angle);pump.gear.rotation.z=spin(pumpLoop,1,angle);
    intake.pose(angle,advance);exhaust.pose(angle,-retard);
    return {intake:angle/2+advance/2,exhaust:angle/2-retard/2,pump:-pump.gear.rotation.z/rad};
  }
  setAngle(0);
  const stops=new Map(Object.entries({inGear:intake.gear,outGear:exhaust.gear,main,drive,tension,pumpGear:pump.gear})
    .map(([key,node])=>[key,{bodies:[node]}]));
  return {root,setAngle,stops,main,oil,drive,upper,slider,fixed,tension,lower,
    inCam:intake.cam,outCam:exhaust.cam,inGear:intake.gear,outGear:exhaust.gear,
    inValve:intake.valve,outValve:exhaust.valve,pumpGear:pump.gear,pumpBody:pump.body};
}
