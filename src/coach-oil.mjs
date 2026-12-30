// Variable-displacement vane pump. Family-level structure: M274 introduction,
// p.52 (PDF p.53). Seat distances, slots and the linear control linkage are
// teaching geometry. The hydraulic equation neglects vane thickness/clearance.
import {cutaway} from './coach-cutaway.mjs';
import {zero,X,arc,circle,point,plate,sleeve,sector,disc,cap,coil} from './coach-pump-kit.mjs';
import {tau,rad} from './coach-shape.mjs';
import {oilAt,vanePump} from './circuits.mjs';

export const blade={length:14.68,tip:.76,halfSlot:.84,slotRoot:6.08,gap:.018};
const {count,radius:R,hub,width}=vanePump,h=width/2;
const pitch=tau/count;

function housing(p){
  const a=Math.asin(12/44),edge=[...arc(44,a,Math.PI-a,76),[-63,12],[-67,8],[-67,-8],[-63,-12],
    ...arc(44,Math.PI+a,tau-a,76),[64,-12],[68,-8],[68,8],[64,12]];
  const ports=[1,-1].map(s=>sector(20.48,22.47,32*s*rad,148*s*rad));
  const bolts=[[-21,-34],[21,-34],[-21,34],[21,34]],ears=[[-54,8.6],[-54,-8.6],[57,8.6],[57,-8.6]];
  const holes=[circle(4.3),...ports,...bolts.map(([x,y])=>circle(1.4,20,x,y))];
  // Counterbore the two mounting ears for the cross-axis actuator.
  plate(p,'alloy',edge,holes,-12.5,4.5);
  plate(p,'alloy',circle(42.9,192),holes,-8,1.85);
  for(let i=0;i<2;i++){
    const side=i? -1:1;
    plate(p,i?'amber':'teal',ports[i],[],-11,4.66);
    plate(p,i?'honey':'blue',sector(38.2,39.6,67*side*rad,113*side*rad),[],-6.13,.45);
  }
  // Axial port windows are on the stationary cover, not on the rotor.
  sleeve(p,'steel',3.4,4.27,-14.1,-6.1);
  for(const [x,y] of [...bolts,...ears])cap(p,x,y,Math.abs(y)>10?-6.15:-8,Math.abs(y)>10?2.45:1.86);
  for(const [x,y] of bolts)disc(p,'steel',x,y,-12.48,6.35,1.33);
  for(const s of [-1,1]){
    p.box('steel',[2,34.4*s,-.32],[23,1.9,11.4],.45);
    p.box('machined',[2,34.4*s,5.22],[22,1.46,.45],.16);
    for(let j=-1;j<=1;j++)p.box('graphite',[2+8*j,34.4*s,5.48],[.43,1.34,.14]);
  }
}
function collar(p){
  const a=Math.asin(5.6/33);
  const edge=[[34,5.6],...arc(33,a,Math.PI-a,110),[-34,5.6],[-34,-5.6],...arc(33,Math.PI+a,tau-a,110),[34,-5.6]];
  plate(p,'copper',edge,[circle(R,256)],-h,2*h);
  sleeve(p,'honey',29.8,30.4,h,h+.1,zero,undefined,160);
  for(let i=0;i<count;i++){
    const [x,y]=point(30.07,i*pitch+pitch/2);
    disc(p,'honey',x,y,h+.09,.14,1.52,24);cap(p,x,y,h+.23,1.05);
  }
  p.box('index',[0,31.2,h+.11],[.52,3.18,.2]);
}
function rotor(p){
  const {halfSlot:w,slotRoot:bottom}=blade,a=Math.asin(w/hub),b=Math.atan2(w,bottom);
  const edge=[];
  for(let i=0;i<count;i++){
    const t=(i-.5)*pitch;
    // The two parallel faces terminate at a flat root. Their spacing does
    // not vary with the distance of the vane along the slot.
    edge.push(point(Math.hypot(w,bottom),t-b),point(Math.hypot(w,bottom),t+b),...arc(hub,t+a,t+pitch-a,30));
  }
  const wells=Array.from({length:count},(_,i)=>circle(1.38,24,...point(10.1,i*pitch)));
  plate(p,'machined',edge,[circle(4.15,6),...wells],-h+.04,2*h-.08);
  for(let i=0;i<count;i++){
    const [x,y]=point(10.1,i*pitch);
    sleeve(p,'steel',1.42,1.95,h-.04,h+.12,[x,y,0],undefined,32);
    plate(p,i?'steel':'teal',sector(14,18.3,i*pitch-.215,i*pitch+.215,16),[],h-.04,.31);
    if(!i){disc(p,'ceramic',16,0,h+.27,.36,1.72);disc(p,'void',16,0,h+.63,.23,1.22);}
  }
}
function drawBlade(p){
  const {tip:r,length:l}=blade;
  const outline=[[-l,-r],...arc(r,-Math.PI/2,Math.PI/2,24),[-l,r]];
  plate(p,'index',outline,[],-h+.075,2*h-.15);
  p.box('honey',[-l*.51,0,h-.055],[l-.69,.67,.05]);
}
export function createOil(parent,materials){
  const d=cutaway(parent,materials,'变量叶片泵 · 剖面',.006);
  const add=(key,name,spread,role,draw,id='oilpump')=>d.add(key,name,id,zero,spread,role,draw);
  add('cover','泵盖与配流窗口',[0,0,-55],
    '泵盖封住端面。上方青色窗口接吸油侧，下方橙色窗口接压油侧。为看清内部，观察侧端盖省去。',housing);
  add('collar','偏心调节环',[0,0,-24],
    '铜色环在两条导向面之间平移，不跟随转子旋转。它的内圆为叶片导向，圆心偏移决定油腔的容积差。',collar);
  add('rotor','开槽转子',[0,0,0],
    '传动轴带着转子旋转。径向槽约束每片叶片，让它转动的同时可以沿槽伸缩。黑点标出一个油腔的内侧。',rotor);
  add('driver','泵轴与六角传动段',[0,0,83],
    '机油泵链轮从曲轴取力，经泵轴带动转子。用六角配合表示转矩传递，轮廓并非原车轴端。',p=>{
      disc(p,'steel',0,0,-18,12,3.3);plate(p,'steel',circle(4.04,6),[],-6,12.6);
      disc(p,'graphite',0,0,6.6,.45,5.42);disc(p,'alloy',0,0,7.05,1.35,4.53,6);
      disc(p,'steel',0,0,8.4,.22,2.57);p.box('index',[1.4,0,8.67],[2.58,.54,.16]);
    });
  for(let j=0;j<count;j++)add('blade'+j,`滑动叶片 ${j+1}`,[0,0,j%2?49:26],
    '圆头朝外贴近调节环，内端留在转子槽内。相邻两片隔出一个油腔；油腔变大时吸油，变小时排油。',drawBlade);
  add('stop','弹簧座',[-49,41,-14],
    '固定在泵体上，为弹簧提供反力。调节环移动时，座不随它移动。',p=>{
      p.cyl('steel',[-62,0,0],[-56,0,0],5.7,5.7,32);
      p.cyl('machined',[-66,0,0],[-62,0,0],6.5,6.5,6);
      p.box('alloy',[-60,0,-6.06],[5,10,3.81]);
    });
  let stretch;
  add('controlSpring','调节弹簧',[-21,41,-14],
    '弹簧抵着调节环。这里弹力向右，控制油的等效推力向左，两者共同决定偏心量。',p=>{stretch=coil(p,3.82,.68,7,22);});
  d.controlSpring.position.x=-55.98;
  add('ram','调节环推杆',[18,0,-24],
    '把控制油压对调节环的作用等效为向左的推力。推杆只是展示受力关系，滑块并不直接给出压力值。',p=>{
      p.cyl('steel',[34.025,0,0],[36,0,0],4.52);
      p.cyl('machined',[36,0,0],[53,0,0],2.66);
      p.cyl('teal',[53,0,0],[57,0,0],5.09);
      p.ring('rubber',[55,0,0],5.04,.16,X);
    },'oilvalve');
  add('pilot','控制油腔与阀体',[41,0,-24],
    '调节阀改变控制油压，抵消部分弹簧力。阀体剖开表示控制油腔；这里不模拟电磁阀的脉冲控制。',p=>{
      plate(p,'steel',sector(5.32,7.25,-Math.PI/2,Math.PI/2),[],44,20,zero,X);
      sleeve(p,'alloy',5.32,7.37,43.8,46.2,zero,X);
      p.cyl('graphite',[64,0,0],[68,0,0],7.31,7.31,6);
      p.box('alloy',[55,0,-6.98],[17,9,1.96]);
      p.cyl('teal',[68,0,0],[72,0,0],4.31);
      p.box('polymer',[74,0,0],[4,7,6],.8);
      for(const s of [-1,1])p.box('copper',[77.4,s*1.82,0],[3,.58,2]);
    },'oilvalve');
  d.setAngle=(a,e=4,rpm=1500)=>{
    const t=-a*rad;
    d.collar.position.x=d.ram.position.x=e;
    d.driver.rotation.z=d.rotor.rotation.z=t;
    stretch(21.96+e);
    for(let j=0;j<count;j++){
      const b=d['blade'+j],u=t-(j-.5)*pitch;
      // Tangency is at the rounded tip, not the intersection between the
      // slot centreline and the collar (those lines are rarely normal).
      const radius=R-blade.tip-blade.gap;
      const centre=e*Math.cos(u)+Math.sqrt(radius**2-(e*Math.sin(u))**2);
      b.rotation.z=u;b.position.set(centre*Math.cos(u),centre*Math.sin(u),0);
    }
    return oilAt(a,e,rpm);
  };
  d.setAngle(0);return d;
}
