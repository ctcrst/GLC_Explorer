import * as T from 'three';
import {Pen,group,mix} from './coach-kit.mjs';
import {rad,tau} from './coach-shape.mjs';
import {sleeve} from './crank.mjs';

// [12] pp. 29–31: the drive plate turns the pump, NOT the transmission input
// shaft. The percentages below are illustrative steady states, not a TCU map.
export const couplingModes=[
  {name:'起步前 · 涡轮静止',speed:0,free:0,note:'泵轮随发动机转，涡轮被负载挡住。导轮的单向离合器锁住，改变回油方向，起步增矩作用最强。此时输出转速为零，输出功率也为零。'},
  {name:'加速 · 液力增矩',speed:.54,free:0,note:'青色泵轮把油甩向外缘。油推动铜色涡轮和输入轴，再从内圈经过静止的导轮回到泵轮。两轮有转速差。'},
  {name:'接近耦合 · 导轮空转',speed:.89,free:.58,note:'涡轮接近泵轮转速，回油方向改变。导轮可顺向空转，增矩作用消退。注意片组仍有间隙，液力耦合不等于机械锁止。'},
  {name:'完全锁止 · 理想工况',speed:1,free:.87,locked:true,note:'活塞把交错的钢片和摩擦片压紧，扭矩通过机械路径传递。此处按零滑差处理，隐去主循环标记，不表示冷却油停止流动。'}
];
export function shiftFluid(angle,from,to,offsets){
  const bias=key=>(offsets?.[key]||0)+angle*(couplingModes[from][key]-couplingModes[to][key]);
  return {speed:bias('speed'),free:bias('free')};
}

const yz=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)],alongX=[0,Math.PI/2,0];
const hoop=(p,mat,x,r,d)=>p.ring(mat,[x,0,0],r,d,alongX,80);
const collar=(p,mat,x,ri,ro,h)=>p.add(mat,sleeve(ri,ro,h).rotateZ(-Math.PI/2),[x,0,0]);
// Two facing half tori. Subtracting a cylinder here would leave a closed
// paddle disk: the blades bridge the actual gap from core ring to shell.
function wheel(root,m,s){
  const driven=s>0,n=driven?29:31,metal=driven?'copper':'teal';
  const g=group(root,driven?'变矩器涡轮':'泵轮'),p=new Pen(g,m,driven?'runner':'impeller');
  const pos=(u,r,a)=>yz(s*r*Math.sin(u*Math.PI),.095-r*Math.cos(u*Math.PI),a);
  for(const r of [.027,.055]){
    p.sheet(metal,96,24,(u,v)=>pos(v,r,tau*u));
    for(const edge of [0,1])hoop(p,edge?'alloy':'steel',0,.095+r*(edge?1:-1),.0014);
  }
  for(let i=0;i<n;i++){
    const blade=(u,v,d)=>{
      const curved=s*(.116*Math.sin(u*Math.PI)+.168*u)+.084*v;
      return pos(u,mix(.027,.055,v),i*tau/n+curved+d);
    };
    for(const side of [-1,1])p.sheet(metal,17,3,(u,v)=>blade(u,v,side*.009));
    for(const edge of [0,1])p.strip('alloy',6,t=>blade(edge,t,-.009),t=>blade(edge,t,.009));
  }
  hoop(p,'steel',s*.015,.147,.0026);hoop(p,'chrome',s*.03,.141,.001);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    p.edge(i?'machined':'index',17,t=>pos(.68+.285*t,.055,a+.04*t),i?.001:.0026);
    p.cyl('alloy',yz(s*.022,.033,a),yz(s*.027,.033,a),.0038,.0038,6);
  }
  const bore=driven?.015:.023;
  collar(p,'steel',s*.018,bore,.045,.01);collar(p,'graphite',s*.017,bore,bore+.004,.033);
  hoop(p,driven?'honey':'alloy',s*.023,.038,.0013);
  if(driven)collar(p,'steel',.037,.015,.033,.014);
  else collar(p,'steel',-.049,.023,.029,.037);
  p.join();return g;
}
function stator(root,m){
  const g=group(root,'导轮与单向离合器'),p=new Pen(g,m,'stator');
  collar(p,'graphite',0,.019,.032,.032);collar(p,'steel',0,.032,.036,.035);
  collar(p,'machined',0,.073,.076,.033);
  for(let i=0;i<18;i++){
    const a=i*tau/18;
    const vane=(u,v,d)=>yz(.033*(u-.5),mix(.036,.073,v),a+.16*Math.sin(u*3.4)-.12*u+.06*v+d);
    for(const side of [-1,1])p.sheet('alloy',12,3,(u,v)=>vane(u,v,side*.032));
    for(const edge of [0,1])p.strip('steel',6,v=>vane(edge,v,-.032),v=>vane(edge,v,.032));
    p.cyl('steel',yz(-.016,.026,a),yz(.016,.026,a),.0031,.0031,10);
  }
  p.box('index',yz(0,.076,0),[.031,.0015,.012]);p.join();return g;
}
function clutch(root,m,i){
  const piston=i===5,lining=!piston&&i%2===1;
  const g=group(root,piston?'锁止活塞':lining?'摩擦片 '+(i+1)/2:'钢片 '+(i/2+1)),p=new Pen(g,m,'lockup');
  if(piston){
    collar(p,'steel',.002,.046,.119,.01);collar(p,'machined',.011,.046,.056,.012);
    hoop(p,'rubber',.007,.112,.002);hoop(p,'chrome',.007,.062,.002);
    for(let i=0;i<18;i++)p.box('graphite',yz(.008,.086,tau*i/18),[.002,.028,.007],0,[tau*i/18,0,0]);
  }else{
    const r=lining?.064:.122;
    collar(p,lining?'honey':'alloy',0,lining?.068:.076,lining?.112:.118,lining?.004:.006);
    for(let j=0;j<24;j++){
      const a=tau*j/24;
      p.box(j===0?'index':lining?'copper':'steel',yz(0,r,a),[.004,.009,.009],0,[a,0,0]);
      if(lining)for(const side of [-1,1]){
        p.sheet('copper',4,1,(u,v)=>yz(side*.003,mix(.077,.111,v),a+.008+.243*u+.043*v));
      }
    }
  }
  p.join();return g;
}

// Meridional projection of the principal circulation, not a CFD solution.
// On the outer leg oil goes from the pump to the runner, on the inner leg
// from the runner back through the stator. At lock-up suppress this overlay.
function circulation(root,m){
  const g=group(root,'主循环示意'),dots=[],radius=.042,l=.105;
  const length=4*l+tau*radius;
  function path(t){
    let d=t*length;
    if(d<2*l)return [-l+d,.095+radius];
    d-=2*l;
    if(d<Math.PI*radius)return [l+radius*Math.sin(d/radius),.095+radius*Math.cos(d/radius)];
    d-=Math.PI*radius;
    if(d<2*l)return [l-d,.095-radius];
    d=(d-2*l)/radius;
    return [-l-radius*Math.sin(d),.095-radius*Math.cos(d)];
  }
  const geo=new T.SphereGeometry(.0041,12,9);
  for(let k=0;k<2;k++){
    const a=k===0?.35:2.24;
    for(let i=0;i<22;i++){
      const point=new T.Mesh(geo,m.amber);point.userData.decor=true;point.userData.phase=(i+k*.5)/22;point.userData.az=a;
      g.add(point);dots.push(point);
    }
    const p=new Pen(g,m,'converter');
    for(const side of [-1,1]){
      const r=.095+side*radius;
      p.cyl('index',yz(-.083*side,r,a),yz(.048*side,r,a),.0017);
      p.cyl('amber',yz(.048*side,r,a),yz(.066*side,r,a),.0095,0);
    }
    for(const mesh of p.join())mesh.userData.decor=true;
  }
  const move=turn=>{
    for(const dot of dots){
      const t=turn+dot.userData.phase,[x,r]=path(t-Math.floor(t));
      dot.position.set(...yz(x,r,dot.userData.az));
    }
  };
  return {flow:g,dots,move};
}
export function createConverter(parent,m){
  const root=group(parent,'变矩器剖开 · 省略壳盖和扭振减振器');root.visible=false;
  const pump=wheel(root,m,-1),runner=wheel(root,m,1),guide=stator(root,m);
  const shaft=group(root,'变速箱输入轴'),p=new Pen(shaft,m,'input');
  p.cyl('steel',[-.212,0,0],[.166,0,0],.014,.014,48);
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    p.box('machined',yz(-.19,.014,a),[.041,.0013,.0022],0,[a,0,0]);
  }
  p.box('index',[-.145,.014,0],[.041,.001,.0031]);p.join();
  const pack=Array.from({length:6},(_,i)=>clutch(root,m,i));
  const {flow,dots,move}=circulation(root,m);
  function setAngle(angle,mode=1,offsets,compact=false){
    const {speed,free,locked=false}=couplingModes[mode];
    pump.rotation.x=angle*rad;guide.rotation.x=(free*angle+(offsets?.free||0))*rad;
    shaft.rotation.x=runner.rotation.x=(speed*angle+(offsets?.speed||0))*rad;
    // Separate the toroids for a clear view of the return blades. The bench
    // uses the seated datum instead, then adds the user's explosion amount.
    pump.position.x=-(runner.position.x=compact?.022:.105);
    const gap=locked?0:compact?.002:.016;
    pack.forEach((g,i)=>{
      g.position.x=(compact?.092:.183)+(.006+gap)*i;
      g.rotation.x=i===1||i===3?runner.rotation.x:pump.rotation.x;
    });
    flow.visible=!compact&&!locked;
    if(flow.visible)move(angle*(1-speed)/360);
    return {speed,locked};
  }
  setAngle(0);return {root,pump,runner,stator:guide,shaft,pack,flow,dots,setAngle};
}
