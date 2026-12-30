import {Shape,Path,ExtrudeGeometry,Group} from 'three';
import {Pen,group} from './coach-kit.mjs';
import {tau,rad} from './coach-shape.mjs';

// Closed, external tangents, CCW in the XY plane. Parameterise by *pitches*,
// not arc length: on the wrap an increment of one advances exactly one tooth
// and the distance between the two pins is the chord, not the arc.
const wrap=(a,n)=>a-n*Math.floor(a/n);
function route(centres,pitch){
  const wheels=centres.map(([x,y,teeth])=>({x,y,teeth,step:tau/teeth,r:pitch/(2*Math.sin(Math.PI/teeth))}));
  wheels.forEach((a,i)=>{
    const b=wheels[(i+1)%wheels.length],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    b.entry=a.exit=Math.atan2(dy,dx)-Math.acos((a.r-b.r)/L);
    a.span=Math.sqrt(L*L-(a.r-b.r)**2)/pitch;
    const c=Math.cos(a.exit),s=Math.sin(a.exit);
    a.x0=a.x+a.r*c;a.y0=a.y+a.r*s;a.dx=-s*pitch;a.dy=c*pitch;
  });
  let count=0;
  for(const a of wheels){
    a.begin=count;a.phase=a.entry-count*a.step;
    a.end=count+wrap(a.exit-a.entry,tau)/a.step;
    count=a.end+a.span;
  }
  return {wheels,count,pitch};
}

// Interleaved links need an even count. Adjust the illustrative, unmeasured
// centre distance once, not the chain pitch or its phase at each revolution.
export function silentLoop(centres,height,pitch=.009525){
  const count=2*Math.round(route(centres(height),pitch).count/2);
  let a=height-2*pitch,b=height+2*pitch;
  for(let i=0;i<44;i++){
    const mid=(a+b)/2;
    if(route(centres(mid),pitch).count<count)a=mid;else b=mid;
  }
  const loop=route(centres((a+b)/2),pitch);
  if(Math.abs(loop.count-count)>1e-9)throw Error('Chain closure');
  loop.count=count;
  return loop;
}

function setJoint(out,loop,q){
  const t=wrap(q,loop.count);
  for(const a of loop.wheels){
    if(t<a.end){
      const angle=a.phase+t*a.step;
      return out.set(a.x+Math.cos(angle)*a.r,a.y+Math.sin(angle)*a.r,0);
    }
    if(t<a.end+a.span+1e-10)return out.set(a.x0+(t-a.end)*a.dx,a.y0+(t-a.end)*a.dy,0);
  }
}

export function driveChain(chain,loop,degrees){
  const links=chain.children,offset=-degrees*loop.wheels[0].teeth/360;
  for(let i=0;i<links.length;i++)setJoint(links[i].position,loop,i+offset);
  for(let i=0;i<links.length;i++){
    const link=links[i],a=link.position,b=links[(i+1)%links.length].position;
    // Finite hole clearance accommodates the small chordal residual where
    // a single rigid plate straddles an arc and a tangent. Do not stretch it.
    link.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
  }
}

export function plateGeometry(points,holes,thickness){
  const shape=new Shape();
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  for(const [x,y,r] of holes){
    // Offset the samples of successive bores. Identical parallel flats on
    // two holes can triangulate to collinear zero-area caps at float32.
    const path=new Path(),count=r>.009?80:12;
    for(let i=0;i<count;i++){
      const a=-i*tau/count+.061*shape.holes.length;
      const u=x+r*Math.cos(a),v=y+r*Math.sin(a);
      if(i)path.lineTo(u,v);else path.moveTo(u,v);
    }
    path.closePath();shape.holes.push(path);
  }
  return new ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false}).translate(0,0,-thickness/2);
}

// [72] Silent chain: alternating rows of inverted-tooth working plates,
// side guides, and pins. A single cylindrical pin is a teaching simplification.
function linkBlank(m,id,p,odd,marked){
  const g=new Group(),pen=new Pen(g,m,id);
  const working=[[-.205,.06],[-.077,.46],[.091,.46],[.347,.149],[.653,.149],[.909,.46],[1.077,.46],[1.205,.06]];
  const back=[[1.193,-.102],[1.087,-.211],[-.087,-.211],[-.193,-.102]];
  const guide=[[-.205,.06],[-.104,.228],[1.104,.228],[1.205,.06]];
  const plate=outline=>plateGeometry([...outline,...back].map(([x,y])=>[x*p,y*p]),[[0,0,.00123],[p,0,.00123]],.00128);
  const stock=plate(working);
  for(const z of (odd?[-.00296,0,.00296]:[-.00444,-.00148,.00148,.00444])){
    pen.add(odd?'graphite':'steel',stock.clone(),[0,0,z]);
  }
  if(odd)for(const s of [-1,1])pen.add(marked?'index':id==='chain'?'steel':'copper',plate(guide),[0,0,s*.00594]);
  pen.cyl('machined',[0,0,-.00684],[0,0,.00684],.001,.001,10);
  for(const s of [-1,1])pen.cyl('machined',[0,0,.0068*s],[0,0,.00758*s],.00152,.00132,10);
  pen.join();return g;
}

export function makeChain(owner,m,id,label,loop,z){
  const g=group(owner,label);g.position.z=z;
  const blanks=[false,true,true].map((odd,i)=>linkBlank(m,id,loop.pitch,odd,i===2));
  for(let i=0;i<loop.count;i++){
    const link=blanks[i===1?2:i%2].clone();
    link.name=`${label} · ${i+1}`;g.add(link);
  }
  driveChain(g,loop,0);return g;
}

// Place valleys under the pins. The two inward toes of each plate straddle
// a tooth. The profile is illustrative, not a production cutter definition.
export function sprocket(pen,loop,index,bore,z,holes=[]){
  const {teeth,step,r,phase}=loop.wheels[index],points=[];
  for(let j=0;j<teeth;j++){
    for(const [u,d] of [[0,.59],[.136,.59],[.362,.238],[.413,.207],[.587,.207],[.638,.238],[.864,.59]]){
      const a=(j+u)*step+phase,dist=r-loop.pitch*d;
      points.push([dist*Math.cos(a),dist*Math.sin(a)]);
    }
  }
  pen.feature='tooth';
  pen.add('machined',plateGeometry(points,[[0,0,bore],...holes],.0096),[0,0,z]);
  pen.feature='';
}

export const spin=(loop,i,angle)=>-angle*rad*loop.wheels[0].teeth/loop.wheels[i].teeth;
