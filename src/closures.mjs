// Shared by WebGL, the offline SVG laboratory and the clearance tests. Lengths
// are metres. Actuator dimensions are teaching examples, not X253 repair data.
import {panels,rad,tau} from './coach-shape.mjs';

const opening=angle=>(1-Math.cos(angle*rad))/2;
export const windowLift={span:.218,halfHeight:.255,roller:.026,radius:.042,travel:.4};
export function windowAt(angle){
  const w=windowLift,open=opening(angle),drop=w.travel*open;
  // Both outboard cable runs descend together, so the two rollers on the
  // left turn in the opposite sense to the two rollers on the right.
  return {open,drop,y:w.travel/2-drop,drum:drop/w.radius,left:drop/w.roller,right:-drop/w.roller};
}

export const hatchAnchors=side=>[[-2.044,1.123,side*.569],[-1.895,1.392,side*.561]];
const [fixed,tip]=hatchAnchors(-1),[px,py]=panels.hatch.pivot;
const lengthAt=p=>Math.hypot(...p.map((v,i)=>v-fixed[i]));
export const spindle={lead:.014,rest:lengthAt(tip),fixed,nut:.042};
export function tailAt(angle){
  const open=opening(angle),tilt=-panels.hatch.angle*open,t=-rad*tilt;
  const dx=tip[0]-px,dy=tip[1]-py;
  const end=[px+dx*Math.cos(t)-dy*Math.sin(t),py+dx*Math.sin(t)+dy*Math.cos(t),tip[2]];
  const length=lengthAt(end),extension=length-spindle.rest,turns=-extension/spindle.lead;
  return {open,tilt,tip:end,length,extension,turns,spin:turns*tau};
}

// The motor is on the fixed link. The two assembly branches of the
// circle intersection are distinct; always choose the lower rocker pin.
const left=[-.604,0],right=[.012,0],motor=[left[0]+.306,-.085];
const crank=.068,arm=.104,link=.297;
const at=([x,y],r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t)];
const fromPin=([x,y],rod)=>{
  const dx=x-left[0],dy=y-left[1],d=Math.hypot(dx,dy);
  return Math.atan2(dy,dx)-Math.acos((arm**2+d**2-rod**2)/(2*arm*d));
};
// At the parked dead centre, crank and link are collinear and extended.
const rest=fromPin(motor,link+crank),parked=at(left,arm,rest);
const zero=Math.atan2(parked[1]-motor[1],parked[0]-motor[0]);
export const wiperLink={left,right,motor,crank,link,arm,maxSweep:(fromPin(motor,link-crank)-rest)/rad,park:4*rad,start:.102,end:.678};
export function wiperAt(angle){
  const spin=zero+angle*rad,point=at(motor,crank,spin),rocker=fromPin(point,link);
  const pin=at(left,arm,rocker),far=at(right,arm,rocker);
  const blade=rocker-rest+wiperLink.park;
  const rod=Math.atan2(pin[1]-point[1],pin[0]-point[0]);
  // Project both end velocities onto the fixed-length coupler. The signed
  // angular ratio vanishes at each crank/coupler dead centre.
  const ratio=crank*Math.sin(rod-spin)/(arm*Math.sin(rod-rocker));
  return {spin,crank:point,rocker,pin,far,blade,sweep:(rocker-rest)/rad,link:rod,ratio};
}
