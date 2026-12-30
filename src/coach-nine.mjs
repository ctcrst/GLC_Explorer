import {ExtrudeGeometry,Path,Shape,Vector2} from 'three';
import {gearAt} from './physics.mjs';
import {outline} from './planetary.mjs';
import {group,Pen} from './coach-kit.mjs';
import {rad,tau} from './coach-shape.mjs';

// Source [12], Daimler 725.0, printed pp.10 & 22 (P27.00-2389-00).
// Coordinates [sun, ring, carrier] refer to rotational nodes, not teeth.
// Use equivalent integer sets giving the published ratios to 3 decimals.
// These are NOT asserted to be Mercedes tooth counts or planet counts.
export const series=[
  {nodes:[1,4,8],sun:46,ring:98,planet:26,note:'太阳轮接输入轴。齿圈与 P2 行星架相连。'},
  {nodes:[5,3,4],sun:44,ring:100,planet:28,note:'齿圈与 P3、P4 的太阳轮相连。B05 可以固定这一排的太阳轮。'},
  {nodes:[3,6,2],sun:42,ring:98,planet:28,note:'行星架接输出轴。B06 可以把本排齿圈固定在壳体上。'},
  {nodes:[3,7,1],sun:34,ring:86,planet:26,note:'行星架与输入轴同速。K27 接合时，齿圈和输出轴同速。'}
];
export const locks={
  B08:'固定 P1 行星架',B05:'固定 P2 太阳轮',B06:'固定 P3 齿圈',
  K81:'P1 行星架与输入轴相连',K38:'P2 齿圈与 P1 行星架相连',K27:'输出轴与 P4 齿圈相连'
};

// Solve once per gear. Node 0 = casing, 1 = input, 2 = output. An engaged
// element B0j or Kij sets the relative speed between its two nodes to zero.
function solve(active){
  const eq=()=>Array(10).fill(0);
  const reference=eq(),input=eq();reference[0]=1;input[1]=input[9]=1;
  const equations=[reference,input,...series.map(({nodes:[s,r,c],sun,ring})=>{
    const row=eq();row[s]=sun;row[r]=ring;row[c]=-sun-ring;return row;
  }),...active.map(key=>{
    const row=eq();row[key[1]]=1;row[key[2]]=-1;return row;
  })];
  for(let j=0;j<9;j++){
    const i=equations.findIndex((row,i)=>i>=j&&Math.abs(row[j])>1e-9);
    if(i<0)throw Error('Underdetermined gear: '+active.join('/'));
    [equations[j],equations[i]]=[equations[i],equations[j]];
    const pivot=equations[j],den=pivot[j];
    for(let k=j;k<10;k++)pivot[k]/=den;
    for(const row of equations)if(row!==pivot){
      const f=row[j];for(let k=j;k<10;k++)row[k]-=f*pivot[k];
    }
  }
  return equations.map(row=>Math.abs(row[9])<1e-10?0:row[9]);
}
function rowsAt(nodes){
  return series.map(p=>{
    const [sun,ring,carrier]=p.nodes.map(i=>nodes[i]);
    return {sun,ring,carrier,spin:carrier-(sun-carrier)*p.sun/p.planet};
  });
}
export const states725=Array.from({length:10},(_,i)=>{
  // R is a deduction: all three brakes predict -4.932. The table prints
  // the reverse ratio but leaves the engagement cells blank.
  const {active,ratio}=i===9?{active:['B08','B05','B06'],ratio:-4.932}:gearAt(i+1,1);
  const speed=solve(active);
  return {active,ratio,speed,rates:rowsAt(speed)};
});
const phases=(a,n,b)=>states725[n-1].speed.map((rate,i)=>a*rate+(b?.[i]||0));
export function shift725(angle,from,to,bias){
  const next=phases(angle,to);
  return phases(angle,from,bias).map((v,i)=>v-next[i]);
}

// Keep the actual involute pitch profile in the moving gear's own frame.
// All four stations are opened out axially. Shared rotational nodes replace
// hidden nested sleeves so that the eye can see every moving pin and tooth.
function makeRow(parent,m,index){
  const set=series[index],root=group(parent,'P'+(index+1));
  const scale=.118/(2.5*set.ring),depth=.039,orbit=(set.sun+set.planet)*2.5*scale;
  root.rotation.y=Math.PI/2;root.position.x=(1.5-index)*.352;
  const polar=(angle,r,z=0)=>[r*Math.cos(angle),r*Math.sin(angle),z];
  function teeth(key,mat){
    const internal=key==='ring',part=internal?'annulus':key;
    const gear=group(root,part),p=new Pen(gear,m,part);
    const blank=new Shape(),hole=new Path();
    const profile=outline(set[key],internal).map(([x,y])=>new Vector2(x*scale,y*scale));
    (internal?hole:blank).setFromPoints(profile);
    const bore=key==='planet'?.0092:.014;
    (internal?blank:hole).absarc(0,0,internal?.136:bore,0,tau);
    blank.holes.push(hole);
    p.add(mat,new ExtrudeGeometry(blank,{bevelEnabled:false,depth,curveSegments:20}).translate(0,0,-depth/2));
    const face=depth/2,r=internal?.13:2.5*scale*set[key]*.69;
    if(internal){
      for(const sign of [-1,1])p.ring('machined',[0,0,sign*(face-.001)],.134,.002,null,84);
      for(let i=0;i<22;i++){
        const a=tau*i/22;
        p.box(i?'teal':'index',polar(a,.137),[.005,.007,.032],0,[0,0,a]);
      }
    }else{
      p.ring('chrome',[0,0,face],bore+.002,.0016,null,32);
      if(key==='sun'){
        const id=index===0?'input':'sun';p.id=id;
        p.cyl('graphite',[0,0,-.021],[0,0,index===0?.083:.026],.0135,.0135,32);
        if(!index)p.box('index',[0,.013,.051],[.005,.003,.053]);
        p.id=part;
      }
    }
    const n=internal?16:key==='sun'?8:5;
    for(let j=0;j<n;j++){
      const a=tau*j/n;
      p.cyl(j?'graphite':'index',polar(a,r,face-.001),polar(a,r,face+.001),.0038,.0034,16);
      p.ring(j?'machined':'ceramic',polar(a,r,face+.001),.0035,.00055,null,16);
    }
    p.join();return gear;
  }
  const sun=teeth('sun','copper'),ring=teeth('ring','teal'),planet=teeth('planet','alloy');
  const carrier=group(root,'行星架'),pens=new Pen(carrier,m,'carrier'),pins=[],planets=[];
  for(let j=0;j<4;j++){
    const a=tau*j/4,pin=group(carrier,'行星销');pin.position.set(...polar(a,orbit));pins.push(pin);
    const p=new Pen(pin,m,'carrier');
    p.cyl('steel',[0,0,-.034],[0,0,.024],.0087,.0087,20);
    p.cyl(j?'smoke':'amber',[0,0,.024],[0,0,.027],.006,.006,6);p.join();
    pens.cyl('honey',polar(a,orbit,-.03),[0,0,-.03],.009,.012,14);
    pens.cyl('honey',polar(a,orbit,-.03),polar(a+Math.PI/2,orbit,-.03),.006,.006,12);
    const body=j?planet.clone():planet;if(j)root.add(body);planets.push(body);
  }
  pens.id=index===2?'output':'carrier';
  pens.cyl('steel',[0,0,-.041],[0,0,-.023],.027,.023,32);
  if(index===2){
    pens.cyl('graphite',[0,0,-.129],[0,0,-.04],.016,.016,32);
    pens.box('index',[0,.016,-.083],[.008,.004,.084]);
  }
  pens.join();
  root.traverse(o=>{if(o.isMesh)o.userData.row=index+1;});
  function pose({sun:s,ring:r,carrier:c,spin}){
    sun.rotation.z=s*rad;ring.rotation.z=r*rad;carrier.rotation.z=c*rad;
    planets.forEach((planet,j)=>{
      const a=j*tau/4;
      planet.position.set(...polar(a+c*rad,orbit));
      // The sun need not have an integer number of pitches per station.
      planet.rotation.z=spin*rad+Math.PI/set.planet+a*(1+set.sun/set.planet);
    });
  }
  return {root,ring,carrier,sun,pins,planets,pose,scale,orbit};
}
export function createNine(parent,m){
  const root=group(parent,'9G · 四排行星联动');root.position.set(.515,.463,0);root.visible=false;
  const rows=series.map((_,i)=>makeRow(root,m,i));
  function setAngle(angle,gear,bias,solo=0){
    const state=states725[gear-1];
    const poses=rowsAt(phases(angle,gear,bias));
    rows.forEach((row,i)=>{row.root.visible=!solo||i+1===solo;row.pose(poses[i]);});
    return state;
  }
  setAngle(0,1);return {root,rows,setAngle};
}
