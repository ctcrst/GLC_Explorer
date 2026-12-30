import * as T from 'three';
import {Pen,group,mix,smooth} from './coach-kit.mjs';
import {sides,tau,rad} from './coach-shape.mjs';
import {discFace} from './coach-wheels.mjs';

// Normalized, prescribed motion, NOT a stopping-distance or hydraulic model.
// Integrate the two speed ramps so scrubbing in either direction is reversible.
export function brakeCycle(degrees){
  const a=degrees%360,lap=Math.floor(degrees/360);
  const gap=.007*(1-smooth(45,75,a)+smooth(240,270,a));
  let speed,area,label;
  if(a<75){
    speed=1;area=a;label=a<45?'空转':'靠拢';
  }else if(a<195){
    const t=a-75;speed=1-t/120;area=75+t-t*t/240;label='夹紧减速';
  }else if(a<270){
    speed=0;area=135;label=a<240?'制动保持':'松开';
  }else if(a<330){
    const t=a-270;speed=t/60;area=135+t*t/120;label='重新驱动';
  }else{
    speed=1;area=165+a-330;label='空转';
  }
  return {turn:2*tau*(lap+area/195),speed,energy:speed**2,gap,label};
}
export function brakeAt(w,angle){
  const state=brakeCycle(angle);
  w.spin.rotation.z=-state.turn;
  w.pads.forEach((g,i)=>{const s=sides[i];g.position.z=discFace(s)+s*state.gap;});
  w.shell.visible=false;
  return state;
}

// Section through the same X axis as the turbo in the closed engine bay.
// The hot and cold rotors have different blade shapes, not different speeds.
const yz=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)],alongX=[0,Math.PI/2,0];
function impeller(parent,m,s){
  const cold=s>0,id=cold?'compressor':'turbine',metal=cold?'alloy':'copper';
  const wheel=group(parent,cold?'压气叶轮':'涡轮叶轮'),p=new Pen(wheel,m,id);
  const count=cold?12:11;
  const section=t=>{
    const across=Math.PI*t/2;
    return [s*(.043+.034*(1-Math.cos(across))),.048-.041*Math.sin(across)];
  };
  p.cyl(metal,[s*.039,0,0],[s*.043,0,0],.047,.048,64);
  p.sheet(metal,72,22,(u,v)=>yz(...section(v),tau*u));
  p.cyl('graphite',[s*.077,0,0],[s*.081,0,0],.007,.0068,14);
  p.cyl('steel',[s*.081,0,0],[s*.089,0,0],.006,.0048,6);
  p.ring('chrome',[s*.041,0,0],.047,.0008,alongX,70);
  for(let i=0;i<count;i++){
    const splitter=cold&&i%2===1;
    const blade=(u,v,d=0)=>{
      const t=u*(splitter?.61:1),[x,r]=section(t);
      const tipX=s*(.054+.031*t),tipR=.049-(cold?.023:.015)*(t**.69);
      const a=tau*i/count+s*(cold?.62:.44)*t+(cold?-.23:.15)*v*(1-.65*t)+d;
      return yz(mix(x,tipX,v),mix(r,tipR,v),a);
    };
    for(const k of sides)p.sheet(metal,17,6,(u,v)=>blade(u,v,k*.022));
    p.strip(cold?'chrome':'honey',22,u=>blade(u,1,-.022),u=>blade(u,1,.022));
    for(const k of [0,1])p.strip(metal,6,v=>blade(k,v,-.022),v=>blade(k,v,.022));
  }
  p.join();return wheel;
}
function housing(g,m,s){
  const cold=s>0,p=new Pen(g,m,cold?'compressor':'turbine'),body=cold?'steel':'honey';
  // Sweep the increasing cross-section of the scroll around its axis. The
  // near side is removed to expose the rotor and the section of the casting.
  const volute=(u,v,wall=0)=>{
    const a=mix(-.31,Math.PI+.45,u)+Math.PI;
    const R=.013+.013*(cold?1-u:u),q=R+wall;
    return yz(s*(.054+Math.cos(tau*v)*q),.054+R+Math.sin(tau*v)*q,a);
  };
  for(const w of [0,.003])p.sheet(w?body:'graphite',62,28,(u,v)=>volute(u,v,w));
  for(const u of [0,1]){
    p.strip('alloy',36,v=>volute(u,v),v=>volute(u,v,.003));
    p.edge('chrome',36,v=>volute(u,v,.003),.0007,true);
  }
  for(const r of [.05,.053])p.ring(body,[s*.036,0,0],r,.0017,alongX,60);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    p.cyl('chrome',yz(s*.033,.051,a),yz(s*.0375,.051,a),.0024,.0024,6);
  }
  // Cutaway axial mouth. The inside diameter is larger than the impeller eye.
  const size=cold?.032:.039;
  const lip=(u,v,d=0)=>yz(s*(.086+.047*v),size+.005*(1-v)+d,Math.PI*(.95+1.14*u));
  for(const r of [0,.004])p.sheet(r?body:'graphite',46,6,(u,v)=>lip(u,v,r));
  for(const k of [0,1]){
    p.strip('alloy',12,v=>lip(k,v),v=>lip(k,v,.004));
    p.edge('alloy',40,u=>lip(u,k,.002),.0034);
  }
  p.join();
}
function stream(g,m,s){
  const cold=s===1,part=cold?'compressor':'turbine';
  // Axial inlet turning outwards on the compressor; the opposite route
  // through the exhaust turbine. Dots indicate flow only, not measured CFD.
  const route=[ [.16,.014,.008],[.127,.014,.008],[.096,.012,.012],[.082,.012,.03],
    [.069,.016,.041],[.059,.039,.043],[.056,.067,.032],[.056,.091,.029],[.056,.131,.029] ]
    .map(([x,y,z])=>new T.Vector3(s*x,-s*y,z));
  if(!cold)route.reverse();
  const curve=new T.CatmullRomCurve3(route),color=cold?'blue':'amber';
  const guide=new Pen(g,m,part);
  for(const t of [.1,.88]){
    const point=curve.getPointAt(t),a=curve.getTangentAt(t);
    guide.cyl(color,point.clone().addScaledVector(a,-.006).toArray(),point.clone().addScaledVector(a,.006).toArray(),.0059,.00035,16);
  }
  const arrows=guide.join();
  const geo=new T.SphereGeometry(.00355,12,9);
  const particles=Array.from({length:11},()=>{
    const mark=new T.Mesh(geo,m[color]);mark.userData.part=part;g.add(mark);return mark;
  });
  return {side:s,curve,particles,arrows};
}
export function createTurbo(parent,m){
  const root=group(parent,'增压器 · 局部剖视');root.visible=false;root.position.set(1.415,.624,.28);
  const rotor=group(root,'同轴转子'),casing=group(root,'蜗壳与中间体');
  const shaft=new Pen(rotor,m,'turbo-shaft');
  shaft.cyl('teal',[-.04,0,0],[.04,0,0],.007,.007,36);
  shaft.edge('chrome',39,u=>yz(mix(-.036,.036,u),.007,tau*u),.00055);shaft.join();
  const hot=impeller(rotor,m,-1),cold=impeller(rotor,m,1);
  const bearing=new Pen(casing,m,'turbobearing');
  for(const s of sides){
    housing(casing,m,s);
    for(const [r,d,mat] of [[.008,.013,'honey'],[.013,.021,'steel']]){
      const rim=(u,v,k)=>yz(s*mix(.018,.033,v),mix(r,d,k),tau*u);
      for(const k of [0,1]){
        bearing.sheet(mat,48,1,(u,v)=>rim(u,v,k));
        bearing.strip(mat,48,u=>rim(u,k,0),u=>rim(u,k,1));
      }
    }
    bearing.ring('chrome',[s*.026,0,0],.021,.0011,alongX,50);
    bearing.cyl('honey',[s*.024,.018,0],[s*.024,.033,0],.005,.0045,6);
  }
  bearing.tube('copper',[[-.024,.032,0],[-.024,.038,0],[0,.04,0],[.024,.038,0],[.024,.032,0]],.0027);
  bearing.cyl('steel',[0,.04,0],[0,.052,0],.004,.005,6);bearing.join();
  const flows=sides.map(s=>stream(casing,m,s));
  function setAngle(angle){
    rotor.rotation.x=angle*rad;
    for(const {curve,particles} of flows)particles.forEach((dot,i)=>{
      const t=(i/particles.length+angle/360)%1;
      curve.getPointAt(t,dot.position);dot.scale.setScalar(Math.min(1,t*32,(1-t)*32));
    });
    return {angle,ratio:1};
  }
  return {root,rotor,casing,flows,hot,cold,setAngle};
}
