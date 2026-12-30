import * as T from 'three';
import {sleeve} from './crank.mjs';

// Sections are in metres. These profiles explain load paths, not manufacturing
// dimensions, production spline counts, fastener sizes or bearing tolerances.
const turn=2*Math.PI;
export const lugAngle=i=>turn*i/5+.3;
function extrude(shape,h){
  return new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:24}).translate(0,0,-h/2);
}
export function mountingFace(radius,bore,h){
  const shape=new T.Shape();shape.absarc(0,0,radius,0,turn);
  function hole(x,y,r){
    const path=new T.Path();path.absarc(x,y,r,0,turn);shape.holes.push(path);
  }
  hole(0,0,bore);
  for(let i=0;i<5;i++)hole(.051*Math.cos(lugAngle(i)),.051*Math.sin(lugAngle(i)),.0066);
  return extrude(shape,h);
}
export const wheelCentre=()=>mountingFace(.075,.0325,.051);

// The same angular samples define the male stub and the matching female hub.
function spline(clearance){
  const points=[];
  for(let i=0;i<20;i++)for(const [fraction,r] of [[0,.0195],[.16,.0225],[.5,.0225],[.66,.0195]]){
    const a=turn*(i+fraction)/20;
    points.push(new T.Vector2((r+clearance)*Math.cos(a),(r+clearance)*Math.sin(a)));
  }
  return points;
}
export function wheelEnd({add,box},x,h,dz,stubStart){
  const section=(part,m,d,a,b,length)=>add(part,m,sleeve(a,b,length),[x,h,dz(d)],[Math.PI/2,0,0]);
  // The outer CV joint drives the hub through the centre of the bearing.
  const end=dz(.03);
  add('cv','iron',extrude(new T.Shape(spline(0)),Math.abs(end-stubStart)),[x,h,(stubStart+end)/2]);
  const socket=new T.Shape();socket.absarc(0,0,.032,0,turn);
  socket.holes.push(new T.Path(spline(.00012)));
  add('hub','cast',extrude(socket,.205),[x,h,dz(-.0425)]);
  add('hub','cast',mountingFace(.073,.032,.018),[x,h,dz(.024)]);

  // Two rows of rolling elements lie between the inner and outer races. The
  // concentric bore is deliberately left open, even when the shaft is hidden.
  section('hub-bearing','iron',-.092,.032,.039,.104);
  section('hub-bearing','iron',-.092,.053,.059,.104);
  for(const d of [-.126,-.058])for(let j=0;j<16;j++){
    const angle=j*turn/16;
    add('hub-bearing','polished',new T.SphereGeometry(.007,10,8),
      [x+.046*Math.cos(angle),h+.046*Math.sin(angle),dz(d)]);
  }

  // The rotor hat seats between the flange and the removable wheel. Its two
  // friction faces enclose radial vents; no through-drilled friction surface.
  add('disc','cast',mountingFace(.089,.0325,.014),[x,h,dz(.04)]);
  section('disc','cast',.024,.089,.096,.046);
  section('disc','alloy',.0055,.096,.166,.009);
  section('disc','alloy',-.0195,.106,.166,.009);
  for(let i=0;i<28;i++){
    const a=i*turn/28;
    box('disc','iron',[x+Math.cos(a)*.14,h+Math.sin(a)*.14,dz(-.007)],[.045,.009,.016],0,[0,0,a]);
  }
}
