// +Z faces the observer. A station owns the same set of meshes when running,
// separated, picked or removed. Distances in a rig share one local scale.
import {Pen,group} from './coach-kit.mjs';

export function cutaway(parent,materials,title,scale=1){
  const root=group(parent,title),parts=[];
  root.position.y=1;root.visible=false;root.scale.setScalar(scale);
  const rig={root,parts};
  rig.add=(key,name,part,at,spread,role,draw)=>{
    const body=group(root,name),p=new Pen(body,materials,part);
    body.position.set(...at);draw(p);p.join();
    const delta=spread.map(n=>n*.66);if(Math.hypot(...delta)*scale<.08)delta[2]=.12/scale;
    parts.push({key,name,part,role,body,spread,delta});rig[key]=body;
  };
  return rig;
}
