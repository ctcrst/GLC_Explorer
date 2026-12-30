import {vehicle} from './vehicle.mjs';
import {tyreSize} from './physics.mjs';

// Same metres and axes as the dissection plates: +X nose, +Y roof, -Z driver's side.
export const axle=vehicle.wheelbase/2000,hub=tyreSize().diameter/2000,track=vehicle.track.map(mm=>mm/2000);
export const tail=-axle-.95,nose=tail+vehicle.dimensions[0]/1000;
export const sides=[-1,1],tau=Math.PI*2,rad=Math.PI/180;
// Hinge locations and maximum excursions are for the exhibition, not service limits.
export const panels={
  hood:{name:'机舱盖',pivot:[.93,1.111,0],angle:58,part:'hinge'},
  fl:{name:'左前门',side:-1,pivot:[.757,.766,-.89],angle:62,part:'hinge'},
  fr:{name:'右前门',side:1,pivot:[.757,.766,.89],angle:62,part:'hinge'},
  rl:{name:'左后门',side:-1,pivot:[-.344,.766,-.884],angle:65,part:'check'},
  rr:{name:'右后门',side:1,pivot:[-.344,.766,.884],angle:65,part:'check'},
  hatch:{name:'后备厢',pivot:[-1.765,1.552,0],angle:-84,part:'tailgate'}
};
export const limit=(a,min=0,max=1)=>Math.max(min,Math.min(max,a));
export function setHinge(group,id,value){
  const {pivot,angle,side}=panels[id];
  const arc=angle*limit(value)*rad;
  group.position.set(...pivot);group.rotation.set(0,side?arc*side:0,side?0:arc);
}
