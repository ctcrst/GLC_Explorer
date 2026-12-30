import * as T from 'three';
import {studio,rotateByKey,tapTracker} from './studio.mjs';
import {makeCrankTrain} from './crank.mjs';
import {strokeAt} from './physics.mjs';
import {partById} from './catalog.mjs';
import {icon} from './ui.mjs';

const phaseNames=['进气','压缩','做功','排气'];
const tints=['#246990','#08736c','#b64e1c','#475d68'];
export function mountMotor(stage,unavailable){
  const canvas=stage.querySelector('canvas'),world=studio(canvas);if(!world)return null;
  const {camera,scene,controls,renderer}=world;
  controls.maxZoom=3;controls.enablePan=false;controls.zoomToCursor=false;
  const train=makeCrankTrain(),items=[];
  train.root.traverse(o=>{if(o.isMesh){items.push(o);o.userData.original=o.material;}});
  const selected=new T.MeshStandardMaterial({color:0xff9839,roughness:.27,metalness:.21,emissive:0x943400});
  scene.add(train.root);
  const tags=stage.querySelector('.phase-tags'),numbers=stage.querySelector('.motor-pins'),link=stage.querySelector('.motor-caption a');
  const labels=train.cylinders.map((_,i)=>{
    const n=document.createElement('b'),tag=document.createElement('span');
    n.textContent=i+1;numbers.append(n);tags.append(tag);return {tag,n};
  });
  let raf=0,closed=false,choice='';
  function redraw(){
    if(closed||raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;if(stage.hidden)return;
      renderer.render(scene,camera);
      // Number each moving crown and hide the more distant badge if viewed edge-on.
      const points=train.cylinders.map(({piston},i)=>{
        const q=piston.localToWorld(new T.Vector3(0,.052,0)).project(camera);
        return {i,x:(q.x+1)*canvas.clientWidth/2,y:(1-q.y)*canvas.clientHeight/2,depth:q.z};
      }).sort((a,b)=>a.depth-b.depth);
      const used=[];
      for(const {i,x,y} of points){
        const dot=labels[i].n;
        dot.hidden=x<9||x>canvas.clientWidth-9||y<9||y>canvas.clientHeight-9||used.some(pt=>Math.hypot(pt.x-x,pt.y-y)<24);
        if(!dot.hidden){dot.style.left=x+'px';dot.style.top=y+'px';used.push({x,y});}
      }
    });
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const aspect=w/h,span=Math.max(.414,.612/aspect);
    renderer.setSize(w,h,false);
    camera.left=-span*aspect/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();redraw();
  }
  function setAngle(degrees){
    train.setAngle(degrees);canvas.dataset.angle=degrees;
    labels.forEach(({n,tag},i)=>{
      const k=strokeAt(degrees,i+1).phase;
      if(n.dataset.phase===String(k))return;
      n.dataset.phase=String(k);n.style.background=tints[k];tag.style.color=tints[k];
      tag.textContent=`${i+1} 缸 · ${phaseNames[k]}`;
    });
    redraw();
  }
  function choose(id){
    choice=id;
    for(const mesh of items)mesh.material=mesh.userData.part===id?selected:mesh.userData.original;
    const part=partById.get(id||'crank');link.href='#part/'+part.id;link.innerHTML=`${part.name} ${icon('arrow',16)}`;
    redraw();
  }
  function reset(){
    controls.target.set(0,.091,0);camera.position.set(.51,.465,-1.1);camera.zoom=1;
    controls.update();resize();choose('');
  }
  const events=new AbortController(),opts={signal:events.signal};
  const ray=new T.Raycaster();
  function hit(e){
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-b.x)*2/b.width-1,1-(e.clientY-b.y)*2/b.height),camera);
    return ray.intersectObjects(items,false)[0]?.object.userData.part||'';
  }
  const tap=tapTracker();
  canvas.addEventListener('pointerdown',tap.down,opts);
  canvas.addEventListener('pointermove',tap.move,opts);
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,tap.cancel,opts);
  canvas.addEventListener('pointerup',e=>{
    if(tap.up(e)){const id=hit(e);choose(id===choice?'':id);}
  },opts);
  canvas.addEventListener('keydown',e=>rotateByKey(e,camera,controls,reset),opts);
  canvas.addEventListener('webglcontextlost',unavailable,opts);
  stage.querySelector('[data-center-engine]').addEventListener('click',reset,opts);
  controls.addEventListener('change',redraw);
  const observer=new ResizeObserver(resize);observer.observe(canvas);reset();
  canvas.dataset.ready='true';
  return {setAngle,dispose(){
    closed=true;cancelAnimationFrame(raf);events.abort();observer.disconnect();
    for(const m of train.materials.values())m.dispose();selected.dispose();
    for(const mesh of items)mesh.geometry.dispose();world.dispose();
  }};
}
