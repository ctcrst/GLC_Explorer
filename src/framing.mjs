import {Box3,Matrix4,OrthographicCamera,Vector3} from 'three';

const views={iso:[3.3,5.2,7.9],top:[0,10,.001],bottom:[0,-10,.001],side:[0,0,10],front:[10,0,0]};
export const posterSize=[800,450];
export const maxPartZoom=38;

export function vehicleHeading(camera){
  // The front is +X. Its camera-space direction is the first column of the
  // view matrix, with Y inverted for the screen. Do not normalise end-on noise.
  const [x,y,z]=camera.matrixWorldInverse.elements;
  if(Math.hypot(x,y)<.12)return {label:z>0?'正对车头':'正对车尾',angle:null};
  return {label:'车头',angle:Math.atan2(-y,x)};
}

export function setAngle(camera,target,view,body){
  target.set(0,body?.79:.438,0);
  camera.position.set(...views[view]).add(target);
  camera.lookAt(target);camera.zoom=1;camera.updateMatrixWorld();
}
export function setFrustum(camera,ratio,view,body,separate){
  const isoHeight=body?3.34:2.76;
  const span=view==='front'?Math.max((separate?3.22:2.38)/ratio,body?2.07:1.48)
    :Math.max((body?5.27:4.96)/ratio,view==='iso'?(separate?3.68:isoHeight):separate?3.08:2.26);
  camera.left=-span*ratio/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();
}

// Use the complete silhouette in camera coordinates. A click identifies the exact corner;
// when entering from the index, default to the nearest instance. Do not cut long parts at x=0.
export function partFrame(meshes,camera,requested,wholeSystem=false){
  camera.updateMatrixWorld();
  const extents=new Map(),point=new Vector3(),matrix=new Matrix4();
  for(const o of meshes){
    const station=wholeSystem?'':o.userData.station;
    if(!extents.has(station))extents.set(station,new Box3());
    const box=extents.get(station),positions=o.geometry.attributes.position;
    matrix.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
    for(let i=0;i<positions.count;i++)box.expandByPoint(point.fromBufferAttribute(positions,i).applyMatrix4(matrix));
  }
  const station=extents.has(requested)?requested:[...extents].sort((a,b)=>b[1].max.z-a[1].max.z)[0][0];
  const bounds=extents.get(station),size=bounds.getSize(new Vector3());
  const target=bounds.getCenter(new Vector3()).applyMatrix4(camera.matrixWorld);
  const fit=Math.min(2*camera.right/size.x,2*camera.top/size.y);
  const zoom=Math.min(maxPartZoom,fit*.91,Math.max(1,fit*.73));
  return {target,zoom,station};
}

// Bake locations at build time so a browser without WebGL doesn't need to construct a 3D scene.
export function posterLocations({root,structure}){
  const parts=new Map(),pins={};root.updateMatrixWorld();
  root.traverse(o=>{
    if(!o.isMesh||o.userData.guide)return;
    if(!parts.has(o.userData.part))parts.set(o.userData.part,[]);
    parts.get(o.userData.part).push(o);
  });
  const camera=new OrthographicCamera(-3,3,2,-2,.01,55),target=new Vector3();
  for(const [id,items] of parts){
    const body=items[0].parent===structure;
    setAngle(camera,target,'iso',body);
    setFrustum(camera,posterSize[0]/posterSize[1],'iso',body,false);
    const p=partFrame(items,camera).target.project(camera);
    pins[id]=[body?'structure':'chassis',Math.round((1+p.x)*5000)/100,Math.round((1-p.y)*5000)/100];
  }
  return pins;
}
