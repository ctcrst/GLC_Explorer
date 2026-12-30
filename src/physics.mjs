import {vehicle as v} from './vehicle.mjs';

// Common ideal lift law for the 3D roller envelope and the phase experiment.
// Crank angles in degrees, displacement in metres, phase 0 intake / 3 exhaust.
export const maxLift=.0068;
// A completed revolution is both the right endpoint of the last slider
// window and the left endpoint of the next one. Remember which was chosen.
export function dialAt(angle,period,base){
  const remainder=angle%period;
  return remainder===0&&angle>0&&angle!==base?period:remainder;
}
export const cycleAngle=degrees=>((degrees%720)+720)%720;
export function valveLift(degrees,phase){
  const a=cycleAngle(degrees)-180*phase;
  return a>0&&a<180?maxLift*Math.sin(a*(Math.PI/180))**2:0;
}

// Origin: wrist pin at top dead centre; positive y down. Rod length is illustrative.
export function strokeAt(degrees,cylinder=1){
  const angle=cycleAngle(degrees-180*v.firing.indexOf(cylinder));
  const theta=angle*Math.PI/180, radius=v.stroke/2, length=150;
  const x=radius*Math.sin(theta), y=length+radius*(1-Math.cos(theta));
  return {angle,phase:Math.floor(angle/180),x,y,length,travel:y-Math.sqrt(length**2-x**2)};
}

// Daimler 725.0 System Description, printed p. 10. Example 725.011, not a VIN lookup.
export const elements=['B08','B05','B06','K81','K38','K27'];
const ratios=[5.503,3.333,2.315,1.661,1.211,1,.865,.717,.601];
const applied=['BCE','CDE','BCD','BCF','BDF','DEF','BEF','AEF','ABF'];
export function gearAt(gear,input){
  const ratio=ratios[gear-1];
  return {ratio,output:input/ratio,active:[...applied[gear-1]].map(k=>elements[k.charCodeAt(0)-65])};
}

// Teaching set, not tooth counts from a production transmission. Angles from rest, clockwise positive.
export const teeth={sun:24,planet:18,ring:60};
export function planetaryAt(angle,mode){
  const {sun:S,planet:P,ring:R}=teeth;
  // Hold ring, hold sun, hold carrier, couple sun to ring, respectively.
  const sun=mode===1?0:angle;
  const ring=mode===0?0:mode===2?-angle*S/R:angle;
  const carrier=(sun*S+ring*R)/(S+R);
  const spin=carrier-(sun-carrier)*S/P;
  return {sun,ring,carrier,spin,output:mode===2?ring:carrier,i:[1+R/S,1+S/R,-R/S,1][mode]};
}
export const splitTorque=input=>v.split.map(x=>input*x/100);
export function tyreSize([width,aspect,inches]=v.tyre){
  const wall=width*aspect/100,rim=inches*25.4,diameter=rim+2*wall;
  return {wall,rim,diameter,circumference:diameter*Math.PI};
}
export function turnGeometry(radius){
  // Rear-axle midpoint follows the specified radius in metres. Front wheel headings; rear paths.
  const [front,rear]=v.track.map(t=>t/2000);
  const steer=r=>Math.atan2(v.wheelbase/1000,r)*180/Math.PI;
  return {inner:steer(radius-front),outer:steer(radius+front),
    innerDistance:(radius-rear)*Math.PI/2,outerDistance:(radius+rear)*Math.PI/2};
}
export function stop(kmh,mass,mu,seconds){
  const speed=kmh/3.6,reaction=speed*seconds,braking=speed**2/(2*mu*9.81);
  return {energy:mass*speed**2/2,reaction,braking,total:reaction+braking};
}
export function bounce(time,zeta){
  // Normalized, unforced one-degree-of-freedom response, natural frequency 1.25 Hz.
  const x=time*2*Math.PI*1.25,w=Math.sqrt(1-zeta**2);
  return Math.exp(-zeta*x)*(zeta===1?1+x:Math.cos(w*x)+zeta*Math.sin(w*x)/w);
}
