// Single-plunger section, mirrored to agree with the lab: inlet at left.
// The M274 introduction (PDF pp.33–35) identifies the follower, plunger,
// Y94 and the pressure limiter. Example dimensions and eccentric drive
// exaggerate gaps and stroke. One revolution = one pump cycle, not one cam rev.
import {cutaway} from './coach-cutaway.mjs';
import {zero,X,Y,circle,point,plate,sleeve,sector,disc,cap,coil} from './coach-pump-kit.mjs';
import {tau,rad} from './coach-shape.mjs';
import {dialAt} from './physics.mjs';
import {fuelAt} from './circuits.mjs';

const port=[0,24.6,0];
const tube=(p,mat,r,R,a,b,at=port)=>sleeve(p,mat,r,R,a,b,at,X);
const valve=(p,mat,r,a,b,at=port)=>p.cyl(mat,[a,at[1],0],[b,at[1],0],r,r,48);
const cut=(p,mat,r,R,a,b,at=port)=>plate(p,mat,sector(r,R,-Math.PI/2,Math.PI/2),[],a,b-a,at,X);
const barrel=(p,mat,r,R,a,b)=>plate(p,mat,sector(r,R,0,Math.PI),[],a,b-a,zero,Y);

function cam(p){
  // The shaft stays on the origin; the running face is offset 3 mm.
  const holes=Array.from({length:5},(_,i)=>circle(1.03,24,...point(6.6,(i+.25)*tau/5)));
  plate(p,'steel',circle(12,180,0,-3),[circle(3.6),...holes],-6,12);
  sleeve(p,'machined',10.6,11.7,6,6.26,[0,-3,0]);
  disc(p,'graphite',0,0,-11,18.6,3.59);disc(p,'machined',0,0,7.6,.62,2.99,6);
  disc(p,'steel',0,0,8.22,.23,1.65);p.box('ceramic',[0,-.93,8.46],[.5,1.19,.18]);
  disc(p,'index',0,-9,6,.57,1.12);
}
function tappet(p){
  p.cyl('machined',zero,[0,2,0],10,10,80);
  sleeve(p,'steel',8.32,10,2,6,zero,Y);
  sleeve(p,'honey',5.02,8.32,5,6,zero,Y);
  p.cyl('steel',[0,2,0],[0,6,0],3.4);
  p.ring('graphite',[0,3.4,0],9.95,.21,Y);
  for(let i=0;i<8;i++){
    const [x,z]=point(9.18,i*tau/8);
    p.cyl('machined',[x,5.99,z],[x,6,z],.57);
  }
}
function piston(p){
  p.cyl('steel',zero,[0,9,0],2.75,2.75,40);
  p.cyl('machined',[0,9,0],[0,10.5,0],2.75,4.43,64);
  p.cyl('machined',[0,10.5,0],[0,31.94,0],4.43,4.43,64);
  sleeve(p,'honey',4.42,4.46,29.84,30.6,zero,Y);
  sleeve(p,'graphite',4.42,4.46,27.9,28.4,zero,Y);
  p.box('index',[0,22,4.41],[.6,7,.1]);
}
function casework(p){
  // Open the front of the bore, and the upper half of the fuel galleries.
  // Narrow seat for the O-ring between the two shoulders.
  barrel(p,'alloy',4.54,9.2,-1,3);
  barrel(p,'alloy',4.54,9.9,3,17.85);
  for(const [a,b,R] of [[-1,1,9.5],[3,6,13.5],[13,14,10.3]]){
    sleeve(p,'machined',4.54,R,a,b,zero,Y);
  }
  for(const side of [-1,1]){
    cap(p,side*8.1,10.1,.01,1.25);
    p.box('steel',[side*6.05,11,.2],[1.09,8,.53],.17);
    // At the junction only the rear wall continues over the plunger.
    p.box('machined',[side*7.23,19.06,-2.5],[5.15,2.46,5]);
  }
  // Separate teaching overlay on the section plane, not a pickable body.
  p.feature='chamber';p.box('teal',[0,0,-.42],[8.81,1,.06]);p.feature='';
  p.box('graphite',[0,24.57,-5.57],[9.31,13.43,2]);
  p.box('alloy',[0,30.09,-1.46],[9.31,2.46,6.11]);
  cut(p,'steel',4.25,6.72,-25,-4.65);cut(p,'steel',4.25,6.72,4.65,23.98);
  // The coloured rear liners denote low and high sides; not extra valves.
  cut(p,'teal',4.18,4.26,-24.98,-14.64);
  cut(p,'red',4.18,4.26,12.08,23.98);
  tube(p,'machined',1.95,4.21,-14.6,-13);
  tube(p,'machined',1.95,4.21,10.6,12);
  p.box('steel',[-9.88,32.2,-2.7],[22.7,1.86,5.4],.3);
  p.box('steel',[15.85,32.2,-2.7],[16.26,1.86,5.4],.3);
}
function control(p){
  tube(p,'trim',1.37,6.53,-39,-25.03);
  for(let i=0;i<13;i++)p.ring('copper',[-37.22+i*.8,24.6,0],6.65,.36,X);
  for(const x of [-39,-26.53])tube(p,'steel',6.44,7.45,x,x+1.48);
  valve(p,'graphite',5.63,-42.3,-39);
  p.box('trim',[-41.2,31.31,0],[7,6.87,7],1);
  for(const z of [-1.7,1.7])p.box('copper',[-41.4,36,z],[1.3,2.53,.8]);
}
function outlet(p){
  tube(p,'alloy',1.67,6.54,24,27.3);
  plate(p,'steel',circle(7.43,6),[circle(1.67)],27.3,6.5,port,X);
  tube(p,'machined',1.67,4.56,33.8,41.8);
  for(let i=0;i<7;i++)p.ring('steel',[34.6+i,24.6,0],4.65,.31,X);
  tube(p,'honey',1.7,3.8,41.8,42.35);
}
function chamber(p){
  // Feed connection and a section through the low-pressure capsule. The
  // pulsation damper is passive; no membrane deflection is assumed here.
  const axis=[0,38.71,0];
  cut(p,'alloy',3.41,5.56,-23.8,4,axis);
  tube(p,'teal',1.42,4.58,-26,-23.8,axis);
  tube(p,'steel',1.42,3.01,-34.5,-26,axis);
  for(const x of [-33.6,-30.6])tube(p,'machined',2.84,3.39,x,x+.93,axis);
  valve(p,'machined',5.45,4,5.6,axis);
  p.box('teal',[-18.72,32.78,1.24],[3.5,6.4,2.2],.58);
  for(const s of [-1,1]){
    const path=Array.from({length:81},(_,i)=>[-22+i*.3,38.71+s*(.44+.45*Math.sin(i*Math.PI/10)**2),.15]);
    p.tube('index',path,.36,false,9,144);
  }
  for(const x of [-22,2])disc(p,'honey',x,38.71,0,.61,.88);
}
function relief(p){
  const axis=[0,37.25,0];
  cut(p,'steel',2.91,4.1,7.4,24,axis);
  valve(p,'graphite',4.01,6.5,8.31,axis);
  tube(p,'machined',1.44,3.85,21.89,23.81,axis);
  p.ball('index',[20.39,37.25,0],[2.05,2.05,2.05]);
  const points=Array.from({length:161},(_,i)=>[8.51+i*.066,37.25+1.75*Math.cos(i*Math.PI/10),1.75*Math.sin(i*Math.PI/10)]);
  p.tube('honey',points,.32,false,8,160);
  p.box('red',[22.1,32.35,1.1],[2.8,5.1,2.1],.5);
}

export function createFuel(parent,materials){
  const d=cutaway(parent,materials,'单柱塞高压燃油泵 · 剖面',.0073);
  const add=(key,name,spread,role,draw,id='hpfp')=>d.add(key,name,id,zero,spread,role,draw);
  add('cam','凸轮驱动段',[0,-22,0],
    '进气凸轮轴提供机械功。这里用偏心圆把转动变成一次往复，黄点标出长半径一侧；一周是泵的工作相位，不是发动机的曲轴角。',cam,'intake-cam');
  d.cam.position.y=-34;
  add('cup','杯形挺柱',[0,-9,0],
    '挺柱底面贴着凸轮。凸轮的高处转来时，挺柱把柱塞推向上方，弹簧跟着压缩。',tappet);
  let extend,shut;
  add('spring','柱塞回位弹簧',[-48,-9,0],
    '凸轮高处转过后，弹簧把挺柱和柱塞向下压回，泵腔容积增加，低压燃油补入。',p=>{extend=coil(p,6.62,.66,6,17.94,'copper');});
  d.spring.rotation.z=Math.PI/2;
  add('plunger','泵油柱塞',[-9,-2,18],
    '柱塞沿精密孔往复。它每次走相同的距离，但上行初段可以把燃油送回低压侧，并不一定全部压到油轨。',piston);
  add('seal','泵体 O 形密封圈',[22,-8,0],
    '弹性圆环装在结合面附近，用变形填住间隙，避免渗漏。它不是柱塞工作面的滑动密封。',p=>p.ring('rubber',[0,2,0],10.09,.83,Y));
  add('barrel','泵体、柱塞孔与阀座',[0,0,-23],
    '纵孔引导柱塞，横向通道把泵腔接到左右两个阀座。左侧青色是低压供油，右侧红色通向高压管。朝向观察者的一半已经剖开。',casework);
  add('actuator','Y94 计量阀线圈',[-62,0,5],
    '控制器按需驱动供油计量阀。图中滑块用关闭时已走的行程表示调节量，不等于线圈占空比。',control,'meter');
  add('needle','计量阀针与阀片',[-35,0,10],
    '进油口打开时，泵腔既能吸油也能把燃油压回。上行中阀片贴座越早，留给高压供油的行程越长。',p=>{
      valve(p,'machined',1.11,-36,-12.95);valve(p,'teal',3.25,-12.97,-11.63);
      valve(p,'index',1.78,-11.63,-10.9);
    },'meter');
  add('check','高压出油单向阀',[38,0,5],
    '泵腔压力足以克服油轨侧压力与弹簧力时，阀片向右移开。柱塞下行时阀片复位，防止油轨倒流。',p=>{
      valve(p,'index',3.14,12.03,13.54);valve(p,'steel',2.8,13.54,14.17);
    });
  add('checkSpring','单向阀弹簧',[49,0,5],
    '弹簧抵在高压接头与阀片之间，提供关阀预紧力。出口开启时，线圈间距减小。',p=>{shut=coil(p,2.24,.31,6,9.79);});
  add('fitting','高压管接头',[65,0,5],
    '中央通孔把出油单向阀接到通往油轨的高压管。停止运转后仍可能残留高压，切勿自行拆管。',outlet);
  add('damper','低压入口与脉动阻尼器',[-4,14,-8],
    '左上方接低压管路。上腔的柔性膜片用来缓和间歇吸油与回流引起的压力波动，金色波纹为静态剖面。',chamber);
  add('relief','限压保护阀',[10,14,-9],
    '压力过高时提供保护，不负责日常的供油计量。此处用球和弹簧示意，演示没有触发超压，也不推算开启压力。',relief);
  d.column=d.barrel.children.find(m=>m.userData.feature==='chamber');
  d.setAngle=(angle,cutoff=35,compact=false)=>{
    const a=dialAt(angle,360),q=fuelAt(a,cutoff),rise=6*q.lift;
    d.cam.rotation.z=a*rad;
    d.cup.position.y=-24.98+rise;
    d.plunger.position.y=d.spring.position.y=-18.96+rise;
    extend(17.94-rise);
    d.column.visible=!compact;
    const top=13.04+rise;
    d.column.scale.y=28.8-top;d.column.position.y=(28.8+top)/2;
    d.column.material=q.outlet?materials.red:a>0&&a<180?materials.amber:materials.teal;
    d.needle.position.x=q.inlet?2.28:0;
    d.check.position.x=q.outlet?2.3:0;
    d.checkSpring.position.set(14.19+d.check.position.x,port[1],0);
    shut(9.79-d.check.position.x);
    return q;
  };
  d.setAngle(0);return d;
}
