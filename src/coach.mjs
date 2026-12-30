import * as T from 'three';
import {group,Pen} from './coach-kit.mjs';
import {panels,setHinge} from './coach-shape.mjs';
import {coachMaterials} from './coach-paint.mjs';
import {makeSides} from './coach-sides.mjs';
import {frontBlades} from './coach-blades.mjs';
import {makeCrown,roofSlide} from './coach-crown.mjs';
import {makeBonnet,makeNose} from './coach-nose.mjs';
import {makeTail} from './coach-tail.mjs';
import {makeWheels} from './coach-wheels.mjs';
import {makeCabin} from './coach-cabin.mjs';
import {makeBay,makeSupports} from './coach-engine.mjs';
import {makeRoad} from './coach-road.mjs';

// Offline baking drains the same generator synchronously. In the browser each
// yield is an opportunity to draw progress, search, or leave for another view.
export function buildCoach(materials){
  const job=assembleCoach(materials);
  let step=job.next();
  while(!step.done)step=job.next();
  return step.value;
}
export function* assembleCoach(materials=coachMaterials()){
  yield '车身与侧门';
  const root=new T.Group(),leaves={},pens={};
  const fixed=group(root,'承载式车身');
  for(const [id,data] of Object.entries(panels)){
    const leaf=leaves[id]=group(root,data.name);
    leaf.userData.opening=id;setHinge(leaf,id,0);
    pens[id]=new Pen(leaf,materials,data.part);
  }
  const steel=new Pen(fixed,materials);
  const sliders={};
  makeSides(steel,pens,sliders);
  yield '车顶与机舱盖';
  makeCrown(steel);makeBonnet(steel,pens.hood);
  yield '前脸与大灯';
  makeNose(steel);
  yield '车尾与行李厢盖';
  makeTail(steel,pens.hatch);
  yield '开合铰链与面板';
  for(const [id,pen] of Object.entries(pens))pen.join(panels[id].pivot);
  steel.join();
  yield '车窗与雨刮';
  const wipers=frontBlades(fixed,materials);
  sliders.roof=roofSlide(fixed,materials);
  function setGlass(open={}){
    wipers.setAngle(open.wipe);
    for(const [id,update] of Object.entries(sliders))update(open[id]||0,leaves[id]);
  }
  setGlass();
  yield '车轮与制动器';
  const wheels=makeWheels(root,materials);
  yield '座椅与仪表台';
  const cabin=makeCabin(root,materials);
  yield '机舱与发动机';
  const bay=makeBay(root,materials);
  yield '底盘与传动系';
  const road=makeRoad(root,materials,wheels);
  return {root,leaves,fixed,setGlass,wipers,materials,wheels,cabin,bay,road,...makeSupports(root,leaves,materials)};
}
