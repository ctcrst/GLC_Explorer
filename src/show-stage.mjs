import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {rotateByKey,tapTracker} from './studio.mjs';
import {featureOf} from './coach-features.mjs';
import {applyShade} from './coach-shade.mjs';
import {panels,limit} from './coach-shape.mjs';
import {studio} from './coach-studio.mjs';
import {exhibition} from './coach-sequence.mjs';
import {finishPaint} from './coach-paint.mjs';
import {fov,direction,readPose} from './show-camera.mjs';
import {partById} from './catalog.mjs';

// This viewer has a perspective lens, unlike the orthographic parts locator.
// Picking follows the displayed mesh, including the moving lid and window frame.
export function pickAt(root,cam,x,y){
  const meshes=[],ray=new T.Raycaster();
  root.updateWorldMatrix(true,true);cam.updateMatrixWorld();
  root.traverseVisible(m=>{
    if(m.isMesh&&m.material.visible&&m.material.opacity>.18&&partById.has(m.userData.part))meshes.push(m);
  });
  ray.setFromCamera({x,y},cam);
  const hit=ray.intersectObjects(meshes,false)[0];
  if(!hit)return null;
  const mesh=hit.object;
  let leaf='';for(let p=mesh;p;p=p.parent)if(p.userData.opening)leaf=p.userData.opening;
  return {mesh,leaf,feature:featureOf(mesh),point:hit.point,part:partById.get(mesh.userData.part)};
}

export function createStage(host,context,events,signal,car){
  const canvas=host.querySelector('canvas'),film=canvas.parentElement,tag=host.querySelector('.room-hover');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const cam=new T.PerspectiveCamera(fov,1,.008,140),scene=new T.Scene();
  const floor=studio(scene,renderer),rig=exhibition(car);
  if(typeof atlasShade!=='undefined')applyShade(car.root,atlasShade);
  scene.add(car.root);
  const orbit=new OrbitControls(cam,canvas);
  orbit.rotateSpeed=.72;orbit.zoomToCursor=true;orbit.zoomSpeed=.93;orbit.minDistance=.048;orbit.maxDistance=65;
  let applying=false,hover=0,pending,selected=null;
  const tap=tapTracker();
  const listen=(type,fn)=>canvas.addEventListener(type,fn,{signal});
  const pose=()=>readPose(cam,orbit.target);
  function apply({target,az,el,distance}){
    applying=true;
    orbit.target.copy(target);
    cam.position.copy(target).addScaledVector(direction(az,el),distance);
    orbit.update();applying=false;
  }
  function zoom(scale){const p=pose();p.distance*=scale;apply(p);events.manual();}
  function resize(){
    const {clientWidth:w,clientHeight:h}=film;
    if(!w||!h)return false;
    const dpr=Math.min(Math.max(1.25,devicePixelRatio||1),2,Math.sqrt(3200000/(w*h)));
    if(canvas.width===Math.floor(w*dpr)&&canvas.height===Math.floor(h*dpr)&&cam.aspect===w/h)return false;
    renderer.setDrawingBufferSize(w,h,dpr);cam.aspect=w/h;cam.updateProjectionMatrix();return true;
  }
  const hit=(x,y)=>{
    const rect=canvas.getBoundingClientRect();
    return pickAt(car.root,cam,2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
  };
  function leave(){
    if(hover)cancelAnimationFrame(hover);hover=0;tag.hidden=true;canvas.style.cursor='';
  }
  function hint(){
    hover=0;const {clientX:x,clientY:y}=pending;
    const item=hit(x,y);
    if(!item){leave();return;}
    const rect=canvas.getBoundingClientRect();
    const open=item.leaf&&events.canOpen()&&(!item.feature||item.mesh.userData.feature==='doorRelease');
    const tagName=item.mesh.userData.feature;
    const action=events.canOpen()&&(['sideGlass','doorSwitch'].includes(tagName)?'升降车窗':tagName==='roofPanel'?'开合天窗':'');
    tag.textContent=events.pieceName(item.mesh)||(action?`${item.feature.name} · ${action}`:
      open?(item.feature?.name||panels[item.leaf].name)+' · 点按开合':item.feature?.name||item.part.name);
    canvas.style.cursor='pointer';tag.hidden=false;
    tag.style.left=limit(x-rect.left+14,4,rect.width-tag.offsetWidth-4)+'px';
    tag.style.top=limit(y-rect.top-39,4,rect.height-tag.offsetHeight-4)+'px';
  }
  // An orbit can begin with a click. Only a click that never became a drag,
  // double-finger gesture or cancelled capture should actuate a hinge.
  listen('pointerdown',e=>{
    tap.down(e);leave();canvas.style.cursor='grabbing';
    events.grab();
  });
  listen('pointermove',e=>{
    tap.move(e);
    if(e.pointerType==='touch'||tap.active()||e.buttons)return;
    pending=e;if(!hover)hover=requestAnimationFrame(hint);
  });
  listen('pointerup',e=>{
    const tapped=tap.up(e);leave();
    if(tapped)events.click(hit(e.clientX,e.clientY));
  });
  function cancel(e){tap.cancel(e);leave();}
  listen('pointercancel',cancel);listen('lostpointercapture',cancel);listen('pointerleave',leave);
  listen('wheel',leave);
  listen('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(['+','=','-','_'].includes(e.key)){e.preventDefault();zoom(['+','='].includes(e.key)?.8:1.25);return;}
    rotateByKey(e,cam,orbit,events.reset);
  });
  orbit.addEventListener('change',()=>{if(!applying)events.manual();});
  function paint(index,lamp){
    const m=car.materials;
    finishPaint(m,index);m.dayLed.emissiveIntensity=lamp?3.7:.35;m.projector.emissiveIntensity=lamp?4.8:.008;m.rearLed.emissiveIntensity=lamp?1.75:.25;
  }
  const highlight=new T.MeshStandardMaterial({color:0xf3a039,roughness:.34,metalness:.32,emissive:0x6c3107,emissiveIntensity:.48,side:T.DoubleSide});
  function render(shadow,body=true){
    floor.shadows.visible=shadow&&cam.position.y>.015;
    for(const plane of floor.body)plane.visible=body;
    const original=[];
    for(const node of selected||[])node.traverseVisible(o=>{
      if(!o.isMesh||o.material.opacity<.97)return;
      original.push([o,o.material]);o.material=highlight;
    });
    try{renderer.render(scene,cam);}finally{for(const [o,m] of original)o.material=m;}
  }
  function dispose(){
    leave();orbit.dispose();rig.dispose();
    const geos=new Set(),mats=new Set([...Object.values(car.materials),highlight]),maps=new Set([scene.environment]);
    scene.traverse(o=>{
      if(o.geometry)geos.add(o.geometry);
      if(o.material){mats.add(o.material);if(o.material.map)maps.add(o.material.map);}
    });
    for(const group of [geos,mats,maps])for(const item of group)item.dispose();
    renderer.dispose();if(!context.isContextLost())renderer.forceContextLoss();
  }
  return {car,rig,cam,pose,apply,zoom,paint,render,resize,leave,dispose,select:m=>{selected=m&&!Array.isArray(m)?[m]:m;}};
}
