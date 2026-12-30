import {BufferAttribute} from 'three';

// A contiguous slice per distinct geometry, including mirrored pairs only once.
export function surfaces(root){
  root.updateWorldMatrix(true,true);
  const meshes=[],offsets=new Map();let count=0;
  root.traverseVisible(o=>{
    if(!o.isMesh||o.material.transparent)return;
    const g=o.geometry;meshes.push(o);
    if(!offsets.has(g)){
      offsets.set(g,count);count+=g.attributes.position.count;
    }
  });
  return {meshes,offsets,count};
}

function tint(shader){
  shader.vertexShader='attribute float shade;varying float vShade;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvShade=shade;');
  shader.fragmentShader='varying float vShade;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>','outgoingLight *= max(0.14, (1.0-vShade)*(1.0-vShade));\n#include <opaque_fragment>');
}
export function applyShade(root,value){
  if(!value)return false;
  const {meshes,offsets,count}=surfaces(root);
  let raw;try{raw=atob(value);}catch{return false;}
  if(raw.length!==Math.ceil(count/2))return false;
  const data=new Uint8Array(count);
  const lut=Array.from({length:16},(_,i)=>Math.round(255*(i/15)**1.5));
  for(let i=0;i<raw.length;i++){
    const v=raw.charCodeAt(i);data[i*2]=lut[v&15];data[i*2+1]=lut[v>>4];
  }
  for(const [geometry,i] of offsets){
    geometry.setAttribute('shade',new BufferAttribute(data.subarray(i,i+geometry.attributes.position.count),1,true));
  }
  for(const material of new Set(meshes.map(o=>o.material))){
    // Later-inserted cams, gears and transparent cross-sections have no bake.
    const finish=material.onBeforeCompile;
    material.defaultAttributeValues={shade:[0]};
    material.onBeforeCompile=function(shader,renderer){finish.call(this,shader,renderer);tint(shader);};
  }
  return true;
}
