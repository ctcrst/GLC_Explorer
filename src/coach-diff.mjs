import {Matrix4} from 'three';
import {Pen,V,group,mix} from './coach-kit.mjs';
import {axle,hub,track,rad,tau} from './coach-shape.mjs';
import {sleeve} from './crank.mjs';

// Symmetric open differential [70]. The turning radius is measured at the
// rear axle midpoint. The two stationary-output examples are bench fixtures,
// NOT the result of selecting a drive mode or engaging a differential lock.
const turn=track[1]/4;
export const differentialModes=[
  {name:'直行 · 两侧等速',split:0,note:'两轮走过的距离相同。银色小齿轮随壳绕半轴公转，却不绕自己的销轴自转。切到随壳视角，看看哪些齿轮静止了。'},
  {name:'左转 · 半径 4 m',split:turn,note:'左轮在内圈，右轮在外圈。小齿轮一边随壳公转，一边绕销轴滚动，让右半轴增加的转速恰好等于左半轴减少的转速。'},
  {name:'右转 · 半径 4 m',split:-turn,note:'换成右轮走内圈。小齿轮的自转方向反过来，左半轴转得更快，壳体转速不变。'},
  {name:'台架 · 固定左半轴',split:1,note:'左半轴被固定。小齿轮沿静止的左侧齿面滚动，右半轴转速变成壳体的两倍。这不是差速锁。'},
  {name:'台架 · 固定右半轴',split:-1,note:'右半轴被固定，左半轴以壳体两倍的转速旋转。转速高不代表这一侧获得的转矩更大。'},
  {name:'台架 · 固定壳体',split:1,held:true,note:'固定大齿圈和壳体，从右半轴输入。左半轴等速反转，两侧转速相加为零。负号表示相对于车辆前进方向反转。'}
];
const factor=i=>differentialModes[i].held?0:1;
export function shiftDifferential(angle,from,to,offsets){
  return {
    housing:(offsets?.housing||0)+angle*(factor(from)-factor(to)),
    delta:(offsets?.delta||0)+angle*(differentialModes[from].split-differentialModes[to].split)
  };
}

const moduleSize=.0042,main=54,drive=18,side=20,planet=14;
const xyz=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
const collar=(p,mat,z,i,o,h)=>p.add(mat,sleeve(i,o,h).rotateX(Math.PI/2),[0,0,z]);
// Straight bevel teaching pairs, not a claim about the X253 tooth counts or
// hypoid offset. [71] Shared apex, 90° shaft angle, b = .27 R. Approximate
// the involute on the virtual spur gear at the large end of the back cone.
function bevel(owner,m,id,name,axis,ref,z,other,bore,finish,gap=false){
  const g=group(owner,name),spin=group(g,name+' · 自转'),w=V(axis),x=V(ref);
  g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x,w.clone().cross(x),w));
  const p=new Pen(spin,m,id),r=z*moduleSize/2,h=other*moduleSize/2,R=Math.hypot(r,h);
  const s=r/R,c=h/R,alpha=20*rad,virtual=r/c,base=virtual*Math.cos(alpha),scale=.73;
  const inv=a=>Math.tan(a)-a;
  function half(k){
    const a=Math.acos(Math.min(1,base/(virtual+k*moduleSize)));
    return (Math.PI/2-.059)/z+(inv(alpha)-inv(a))/c;
  }
  const outline=[],low=-1.18,high=.91,pitch=tau/z;
  const append=(a,k)=>outline.push({a,r:r+c*k*moduleSize,h:h-s*k*moduleSize});
  for(let tooth=0;tooth<z;tooth++){
    const a=pitch*(tooth+(gap?.5:0));
    for(let i=0;i<=7;i++){
      const k=mix(low,high,i/7);append(a-half(k),k);
    }
    append(a,high);
    for(let i=7;i>=0;i--){
      const k=mix(low,high,i/7);append(a+half(k),k);
    }
    append(a+pitch/2,low);
  }
  outline.push(outline[0]);
  const n=outline.length-1,at=t=>outline[Math.round(t*n)];
  const face=f=>t=>{const o=at(t);return xyz(o.r*f,o.a,o.h*f);};
  p.strip(finish,n,face(scale),face(1));
  g.teeth=p.join()[0];g.spin=spin;
  const root=r-c*moduleSize*1.26,end=h+s*moduleSize*1.26;
  const loop=(radius,height)=>t=>xyz(radius,at(t).a,height);
  const path=[face(1),loop(root,end),loop(root-.0014,end+.0014),loop(bore,end+.0014),
    loop(bore,end*scale),loop(root*scale,end*scale),face(scale)];
  for(let i=1;i<path.length;i++)p.strip(i===2?'alloy':finish,n,path[i-1],path[i]);
  // One witness stripe on a tooth land. Offset by 0.08 mm, well below
  // the dedendum allowance, so it stays legible when viewed edge-on.
  const mark=(u,v)=>{
    const k=high*moduleSize+.00008,f=mix(scale+.014,.992,u);
    return xyz(f*(r+c*k),pitch*(gap?.5:0)+(v-.5)*1.77*half(high),f*(h-s*k));
  };
  p.sheet(id==='spider'?'index':'ceramic',1,3,mark);
  p.join();
  return g;
}

function shaft(carrier,m,sign){
  const g=group(carrier,(sign<0?'左':'右')+'输出半轴'),p=new Pen(g,m,'halfshaft');
  const color=sign<0?'teal':'copper';
  const z=v=>[0,0,sign*v];
  p.cyl('steel',z(.011),z(.184),.009,.009,48);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    p.box('alloy',xyz(.009,a,sign*.034),[.001,.00124,.04],0,[0,0,a]);
  }
  for(const [at,r,h,mat] of [[.076,.014,.009,'steel'],[.117,.012,.069,color],[.158,.014,.011,'steel'],[.171,.024,.015,'graphite'],[.181,.016,.007,color]]){
    collar(p,mat,at*sign,.0089,r,h);
  }
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    p.cyl('alloy',xyz(.02,a,.176*sign),xyz(.02,a,.18*sign),.0024,.0024,6);
  }
  p.box('ceramic',[.012,0,.117*sign],[.00065,.0036,.067],.00028);
  p.cyl('index',[.012,0,.184*sign],[.012,0,.185*sign],.0024);
  p.join();return g;
}
function cage(carrier,m){
  const g=group(carrier,'差速器壳 · 开窗'),p=new Pen(g,m,'reardiff');
  for(const s of [-1,1]){
    collar(p,'steel',s*.049,.015,.022,.016);
    collar(p,'alloy',s*.06,.0105,.021,.006);
    collar(p,'honey',s*.065,.0105,.018,.004);
    collar(p,'graphite',s*.068,.0105,.018,.002);
    // Windows cut between the bearing bosses and the side webs. The rotating
    // housing carries the transverse pin, not the two output shafts.
    for(const end of [-1,1]){
      p.box('steel',[0,end*.04,s*.046],[.017,.047,.012],.0032);
      p.cyl('alloy',[0,end*.052,s*.052],[0,end*.052,s*.056],.005,.005,6);
    }
    for(const end of [-1,1])p.box('graphite',[0,s*.0615,.029*end],[.023,.012,.041],.0034);
    p.add('steel',sleeve(.00615,.014,.014),[0,.062*s,0]);
  }
  collar(p,'graphite',-.049,.052,.0739,.01);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    p.cyl('alloy',xyz(.065,a,-.056),xyz(.065,a,-.042),.0036,.0036,6);
    if(i%3===0)p.box('steel',xyz(.037,a,-.047),[.034,.015,.011],.003,[0,0,a]);
  }
  p.join();return g;
}
export function createDifferential(parent,m){
  const root=group(parent,'后桥主减速与差速机构'),carrier=group(root,'随壳系');
  root.position.set(-axle,hub,0);root.visible=false;
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],negZ=[0,0,-1];
  const crown=bevel(carrier,m,'crown','主减速大齿圈',negZ,X,main,drive,.074,'steel');
  const pinion=bevel(root,m,'pinion','主减速主动齿轮与输入轴',X,negZ,drive,main,.0092,'honey',true);
  const left=bevel(carrier,m,'sidegear','左半轴齿轮',negZ,Y,side,planet,.0097,'teal');
  const right=bevel(carrier,m,'sidegear','右半轴齿轮',Z,Y,side,planet,.0097,'copper');
  const upper=bevel(carrier,m,'spider','差速小齿轮 A',Y,Z,planet,side,.0061,'alloy',true);
  const lower=bevel(carrier,m,'spider','差速小齿轮 B',[0,-1,0],Z,planet,side,.0061,'alloy',true);
  const p=new Pen(pinion.spin,m,'pinion');
  p.cyl('steel',[0,0,.082],[0,0,.121],.0091);
  p.cyl('steel',[0,0,.117],[0,0,.173],.016);
  collar(p,'graphite',.128,.0159,.025,.014);collar(p,'alloy',.138,.0159,.023,.006);
  p.cyl('steel',[0,0,.17],[0,0,.185],.031,.031,56);
  for(let i=0;i<4;i++)p.cyl('alloy',xyz(.024,i*tau/4,.183),xyz(.024,i*tau/4,.189),.004,.004,6);
  p.box('index',[.016,0,.155],[.001,.005,.028]);p.join();
  const ring=new Pen(crown.spin,m,'crown');
  collar(ring,'steel',.048,.074,.108,.007);
  for(const r of [.079,.104])ring.ring('alloy',[0,0,.051],r,.001);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    ring.cyl('steel',xyz(.083,a,.051),xyz(.083,a,.055),.0045,.0045,6);
    ring.cyl('alloy',xyz(.076,a,.031),xyz(.076,a,.035),.003,.003,6);
  }
  ring.box('index',[.105,0,.048],[.01,.005,.008]);ring.join();
  const cross=group(carrier,'差速小齿轮销轴'),q=new Pen(cross,m,'spider');
  q.cyl('steel',[0,-.071,0],[0,.071,0],.0059,.0059,40);
  q.join();
  for(const g of [upper,lower,left,right]){
    const spider=g===upper||g===lower,t=new Pen(g.spin,m,spider?'spider':'sidegear');
    if(spider){
      collar(t,'steel',.0507,.0061,.014,.0084);
      t.cyl('index',xyz(.019,0,.046),xyz(.019,0,.0485),.003);
      t.box('index',[.014,0,.051],[.0007,.003,.007]);
    }else{
      collar(t,'steel',.044,.0097,.014,.016);
      t.cyl('ceramic',xyz(.022,0,.021),xyz(.022,0,.026),.0025);
      t.box('index',[.014,0,.045],[.0007,.004,.012]);
    }
    t.join();
  }
  const casework=cage(carrier,m),leftAxle=shaft(carrier,m,-1),rightAxle=shaft(carrier,m,1);
  const stops=new Map([['pinion',pinion],['crown',crown],['leftAxle',leftAxle],['rightAxle',rightAxle]]
    .map(([key,node])=>[key,{bodies:[node]}]));
  function setAngle(angle,mode=1,offsets,detail=false){
    const f=factor(mode),k=differentialModes[mode].split;
    const housing=angle*f+(offsets?.housing||0),delta=angle*k+(offsets?.delta||0);
    pinion.visible=crown.visible=casework.visible=leftAxle.visible=rightAxle.visible=!detail;
    carrier.rotation.z=detail?0:-housing*rad;
    pinion.spin.rotation.z=-housing*rad*main/drive;
    // Both side gears spin negatively about their OUTWARD axes in a left
    // turn. Their world Z rotations relative to the case are opposite.
    left.spin.rotation.z=right.spin.rotation.z=rightAxle.rotation.z=-delta*rad;
    leftAxle.rotation.z=delta*rad;
    upper.spin.rotation.z=lower.spin.rotation.z=delta*rad*side/planet;
    const rpm={housing:f*60,pinion:f*60*main/drive,left:(f-k)*60,right:(f+k)*60,planet:k*60*side/planet};
    return {housing,delta,rpm};
  }
  return {root,stops,carrier,casework,cross,crown,pinion,left,right,upper,lower,leftAxle,rightAxle,setAngle};
}
