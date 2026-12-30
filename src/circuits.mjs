// Numbers here describe the classroom rigs, not vehicle limits. Each pair of
// controls is independent of the other experiments (no hidden driving cycle).
import {valveLift,strokeAt} from './physics.mjs';

const rad=Math.PI/180;
export function valveAt(t,advance,retard){
  return {inlet:1000*valveLift(t+advance,0),outlet:1000*valveLift(t-retard,3),
    overlap:advance+retard,camAdvance:advance/2,camRetard:retard/2,travel:strokeAt(t).travel};
}

// A single plunger cycle. All volumes are relative to swept volume. Ignore
// compressibility, dead volume and check-valve pressure loss in this limit.
export function fuelAt(a,cut){
  const lift=(1-Math.cos(a*rad))/2,close=cut/100;
  const swept=a>180?1:lift,returned=Math.min(swept,close);
  const inlet=a>180||lift<=close,outlet=a>0&&a<180&&!inlet;
  return {lift,inlet,outlet,returned,delivered:swept-returned,capacity:1-close,refill:swept-lift};
}

// Ideal sliding vane pump. Looking along the shaft, angles increase clockwise
// from the right. Ring centre = (e,0); blade thickness and leakage = 0.
export const vanePump={radius:28,hub:20,width:12,count:8}; // mm
export function vaneRadius(t,e){
  return e*Math.cos(t)+Math.sqrt(vanePump.radius**2-(e*Math.sin(t))**2);
}
export function chamber(t,e){
  const {radius:R,hub,width,count}=vanePump;
  // Exact integral of half the difference of squared polar radii.
  function area(u){
    const x=e*Math.sin(u);
    return ((R*R-hub*hub)*u+e*e*Math.sin(2*u)/2+x*Math.sqrt(R*R-x*x)+R*R*Math.asin(x/R))/2;
  }
  const h=Math.PI/count;
  return (area(t+h)-area(t-h))*width/1000; // cm³
}
export function oilAt(degrees,e,rpm){
  const angle=degrees*rad,volume=chamber(angle,e);
  const high=chamber(0,e),low=chamber(Math.PI,e);
  const displacement=e?vanePump.count*(high-low):0;
  return {angle,volume,high,low,displacement,flow:displacement*rpm/1000};
}

// Radiator and adiabatic bypass share a common hot inlet; perfect mixing.
export function coolAt(share,drop){
  const total=.5,hot=100,cp=3.6,through=total*share/100,bypass=total-through;
  return {through,bypass,mixed:hot-share*drop/100,removed:through*cp*drop};
}

// Constant equivalent resisting force. Fraction is deformation progress,
// not elapsed time. kJ, kN, metres, km/h; the model ends before any rebound.
export function crushAt(progress,kmh,stroke){
  const energy=1800*(kmh/3.6)**2/2000,force=energy/(stroke/1000),fraction=progress/100;
  return {energy,force,distance:fraction*stroke/1000,absorbed:energy*fraction,speed:kmh*Math.sqrt(1-fraction)};
}

// Steady snapshots of a simple DC motor. The winding inductance and the
// low-current control circuit for the switch are not part of the loop.
export function starterAt(milliohms,mode){
  const emf=mode===2?6:0,current=mode?(12-emf)/(.01+.04+milliohms/1000):0;
  return {emf,current,contact:mode?0:12,battery:.01*current,line:milliohms*current/1000,motor:emf+.04*current};
}
export function climateAt(load,cop){
  const input=load/cop;
  return {input,rejected:load+input};
}
