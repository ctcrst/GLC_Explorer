import * as T from 'three';
import {studio,rotateByKey,tapTracker} from './studio.mjs';
import {makeChassis} from './model.mjs';
import {setAngle,setFrustum,partFrame,maxPartZoom,vehicleHeading} from './framing.mjs';
import {partById,systemByKey} from './catalog.mjs';

function contactShadows(root,wheels){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,2,64,64,64);
  gradient.addColorStop(0,'#142e3daf');gradient.addColorStop(.55,'#152f403b');gradient.addColorStop(1,'#152f4000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(canvas),geo=new T.PlaneGeometry();
  const basic=opacity=>new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false});
  const material=basic(.47),strong=basic(.9);
  function shadow(x,z,w,h,m){
    const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(x,-.005,z);o.scale.set(w,h,1);root.add(o);
    return o;
  }
  const floor=shadow(0,0,5.35,2.51,material);
  const spots=wheels.map(w=>shadow(w.position.x,w.position.z,.93,.58,strong));
  return {spots,show(on){for(const o of [floor,...spots])o.visible=on;},dispose(){geo.dispose();strong.dispose();material.dispose();map.dispose();}};
}

const torquePath=new Set(['crank','crankpin','counter','flexplate','input','converter','annulus','output','transfer','center','rear-shaft','front-shaft','coupling','frontdiff','reardiff','halfshaft','cv','hub']);
export function mountViewer(container,select,unavailable,initial=''){
  const canvas=container.querySelector('canvas'),tooltip=container.querySelector('.model-tip');
  const chooser=container.querySelector('[data-model-part]'),powerButton=container.querySelector('[data-model="power"]');
  const track=container.querySelector('.drive-track');
  const heading=container.querySelector('.model-heading span'),arrow=container.querySelector('.model-heading svg');
  const world=studio(canvas);
  if(!world){unavailable();return ()=>{};}
  const {renderer,scene,camera,controls}=world;
  const {root,wheels,materials,structure}=makeChassis();scene.add(root);
  const structureParts=new Set(structure.children.map(o=>o.userData.part));
  const bodyButton=container.querySelector('[data-model="body"]');
  const bodyCaption=container.querySelector('.body-caption');
  const assemblyCaption=container.querySelector('.assembly-caption'),mark=container.querySelector('.model-mark');
  const shadows=contactShadows(scene,wheels);
  controls.maxZoom=maxPartZoom;
  const items=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    items.push(o);o.userData.finish=o.material;o.userData.system=partById.get(o.userData.part).system;
  });
  const highlighted=new T.MeshStandardMaterial({color:0xf18132,roughness:.28,metalness:.28,emissive:0x773000,side:T.DoubleSide});
  const muted=new T.MeshStandardMaterial({color:0x829fa9,metalness:.12,roughness:.65,transparent:true,opacity:.158,depthWrite:true});
  const flow=new T.MeshStandardMaterial({color:0x00807c,roughness:.42,metalness:.24});
  const otherDrive=flow.clone();otherDrive.transparent=true;otherDrive.opacity=.35;otherDrive.depthWrite=false;
  const shells=new Set(['head','block','liner','sump','tread','sidewall','converter','frontdiff','reardiff','transfer','abs','tank','oilfilter','annulus','clutches','battery']);
  const context=new Map(),pin=new T.Vector3();
  function surrounding(o){
    if(shells.has(o.userData.part))return muted;
    const m=o.userData.finish;
    if(!context.has(m)){
      const ghost=m.clone();ghost.transparent=true;ghost.opacity=.62;ghost.forceSinglePass=true;
      context.set(m,ghost);
    }
    return context.get(m);
  }
  let closed=false,raf=0,focus='',hover='',station,view='iso',separate=false,power=false,closeUp=false,assembly=false,locator;
  let axle='';
  function setPower(on){
    power=on;axle='';track.hidden=!on;
    powerButton.setAttribute('aria-pressed',String(on));
  }
  const onAxle=o=>!axle||o.userData.station?.startsWith(axle+'-');
  function redraw(){
    if(closed||raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;renderer.render(scene,camera);canvas.dataset.zoom=String(camera.zoom);
      const {label,angle}=vehicleHeading(camera);
      if(heading.textContent!==label)heading.textContent=label;
      arrow.style.display=angle===null?'none':'';
      arrow.style.transform=`rotate(${angle||0}rad)`;
      mark.hidden=!locator||closeUp||camera.zoom*4>locator.zoom;
      if(!mark.hidden){
        pin.copy(locator.target).project(camera);
        mark.hidden=Math.abs(pin.x)>.96||Math.abs(pin.y)>.94;
        mark.style.left=`${(pin.x+1)*50}%`;mark.style.top=`${(1-pin.y)*50}%`;
      }
    });
  }
  function appearance(){
    bodyCaption.hidden=!structure.visible||!!focus;
    const system=partById.get(focus)?.system;
    shadows.show(!assembly&&!closeUp);
    muted.opacity=closeUp?.064:assembly?.16:.13;
    for(const o of items){
      const {part,finish,detail}=o.userData;
      if(o.userData.guide){o.visible=!focus&&!power;continue;}
      const selected=part===(focus||hover)&&onAxle(o)&&(!closeUp||o.userData.station===station);
      o.visible=assembly?o.userData.system===system:!detail||selected;
      if(!o.visible)continue;
      if(selected)o.material=highlighted;
      else if(assembly)o.material=part===hover?flow:surrounding(o);
      else if(power&&!closeUp&&torquePath.has(part))o.material=focus?otherDrive:flow;
      else o.material=focus||power?muted:finish;
    }
    redraw();
  }
  function resize(){
    const {width,height}=canvas.getBoundingClientRect();
    if(!height||!width)return;
    renderer.setSize(width,height,false);
    setFrustum(camera,width/height,view,structure.visible,separate);
    if(focus)frameSelected();
    redraw();
  }
  const presetQ=camera.quaternion.clone();
  function setView(key,keepClose=false){
    if(!keepClose)closeUp=false;
    view=key;setAngle(camera,controls.target,view,structure.visible);
    controls.update();resize();appearance();presetQ.copy(camera.quaternion);
    for(const el of container.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===key));
  }
  function frameSelected(){
    root.updateMatrixWorld();
    const selected=items.filter(o=>!o.userData.guide&&o.userData.part===focus&&onAxle(o));
    if(!selected.length)return;
    const system=selected[0].userData.system;
    locator=partFrame(selected,camera,station);
    if(closeUp)station=locator.station;
    if(closeUp||assembly){
      const f=assembly?partFrame(items.filter(o=>!o.userData.guide&&o.userData.system===system),camera,null,true):locator;
      camera.position.add(f.target).sub(controls.target);controls.target.copy(f.target);
      camera.zoom=T.MathUtils.clamp(f.zoom,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();controls.update();
    }
    container.querySelector('[data-model="focus"]')?.setAttribute('aria-pressed',String(closeUp));
    container.querySelector('[data-model="system"]')?.setAttribute('aria-pressed',String(assembly));
    assemblyCaption.hidden=!assembly;
    if(assembly)assemblyCaption.textContent=systemByKey.get(system).name+' · 橙色为所选部件，点选其他部件可切换。';
    appearance();
  }
  const ray=new T.Raycaster(),cursor=new T.Vector2();
  function hit(event){
    const b=canvas.getBoundingClientRect();
    cursor.set(2*(event.clientX-b.left)/b.width-1,1-2*(event.clientY-b.top)/b.height);
    // A pointer event can arrive between a preset change and the next render frame.
    camera.updateMatrixWorld();
    ray.setFromCamera(cursor,camera);
    // Raycaster does not automatically skip an invisible parent or transparent guide panes.
    const hits=ray.intersectObjects(items.filter(o=>o.visible&&!o.userData.guide && (structure.visible||o.parent!==structure) && (!power||torquePath.has(o.userData.part))),false);
    const found=hits.find(h=>focus&&h.object.material===highlighted)||hits.find(h=>h.object.material!==muted)||hits[0];
    return found?.object.userData;
  }
  function leave(){hover='';tooltip.hidden=true;canvas.style.cursor='grab';appearance();}
  function showStructure(on){
    structure.visible=on;bodyButton.setAttribute('aria-pressed',String(on));
    setView(view,!!focus);
  }
  function separateWheels(on){
    if(on===separate)return;
    separate=on;
    wheels.forEach((o,i)=>{o.position.z+=o.userData.side*(on?.48:-.48);shadows.spots[i].position.z=o.position.z;});
    root.updateMatrixWorld();
    container.querySelector('[data-model="expand"]').setAttribute('aria-pressed',String(on));
    resize();
  }
  function pick(id,place,branch){
    const reset=!id&&(closeUp||assembly);
    // Four copies share a dictionary entry. In the power view only select the
    // two on the chosen axle, then use the nearest of that pair for a close-up.
    axle=power&&['halfshaft','hub'].includes(id)?branch||place?.split('-')[0]||'':'';
    if(power)for(const stop of track.querySelectorAll('[data-drive]')){
      stop.setAttribute('aria-pressed',String(stop.dataset.drive===id&&(!axle||stop.dataset.axle===axle)));
    }
    if(!id){assembly=false;closeUp=false;locator=null;assemblyCaption.hidden=true;}
    focus=id;station=place;chooser.value=id;select(id,power);
    if(!structure.visible&&(structureParts.has(id)||assembly&&structure.children.some(o=>o.userData.system===partById.get(id)?.system)))showStructure(true);
    else if(reset)setView(view);
    else if(id)frameSelected();
    else appearance();
  }
  const events=new AbortController(),opts={signal:events.signal};
  chooser.addEventListener('change',event=>{
    setPower(false);
    if(!assembly&&(!closeUp||event.detail!=='jump'))setView(view);
    pick(chooser.value);
  },opts);
  const tap=tapTracker();
  canvas.addEventListener('pointerdown',e=>{tap.down(e);leave();canvas.style.cursor='grabbing';},opts);
  canvas.addEventListener('pointermove',e=>{
    tap.move(e);
    if(tap.active()||e.buttons||e.pointerType==='touch')return;
    const id=hit(e)?.part;
    if(!id){if(hover)leave();return;}
    if(hover!==id){hover=id;appearance();}
    canvas.style.cursor='pointer';tooltip.textContent=partById.get(id).name;tooltip.hidden=false;
    tooltip.style.left=Math.max(4,Math.min(e.offsetX+14,canvas.clientWidth-tooltip.offsetWidth-4))+'px';
    tooltip.style.top=Math.max(4,e.offsetY-44)+'px';
  },opts);
  canvas.addEventListener('pointerup',e=>{
    if(tap.up(e)){
      const obj=hit(e);pick(obj?.part||'',obj?.station);
    }
    leave();
  },opts);
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{tap.cancel(e);leave();},opts);
  canvas.addEventListener('pointerleave',leave,opts);
  canvas.addEventListener('webglcontextlost',()=>{if(!closed)unavailable(focus,structure.visible);},opts);
  container.addEventListener('click',e=>{
    const stop=e.target.closest('[data-drive]');
    if(stop){
      if(!closeUp&&camera.zoom!==1)setView(view);
      pick(stop.dataset.drive,undefined,stop.dataset.axle);return;
    }
    const button=e.target.closest('[data-model],[data-view]');if(!button)return;
    const {model,view:angle}=button.dataset;
    if(angle){setView(angle,true);return;}
    if(model==='expand'){
      if(power){setPower(false);pick('');}
      if(closeUp)setView(view);
      separateWheels(!separate);
    }else if(model==='body'){
      setPower(false);
      showStructure(!structure.visible);pick('');
    }else if(model==='power'){
      if(structure.visible)showStructure(false);
      separateWheels(false);
      setPower(!power);pick('');
      // From the default oblique view the gearbox hides the front propeller shaft.
      if(power&&container.querySelector('[data-view="iso"][aria-pressed="true"]'))setView('top');
      else if(power&&camera.zoom!==1)setView(view);
    }else if(model==='in'||model==='out'){
      camera.zoom=T.MathUtils.clamp(camera.zoom*(model==='in'?1.24:1/1.24),controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();redraw();
    }else if(model==='clear')pick('');
    else if(model==='focus'||model==='system'){
      const off=model==='focus'?closeUp:assembly;
      closeUp=!off&&model==='focus';assembly=!off&&model==='system';
      if(assembly){
        setPower(false);
        const system=partById.get(focus).system;
        if(!structure.visible&&structure.children.some(o=>o.userData.system===system))showStructure(true);
      }
      if(off)setView(view);else frameSelected();
    }
    canvas.dataset.zoom=String(camera.zoom);
  },opts);
  canvas.addEventListener('keydown',e=>rotateByKey(e,camera,controls,()=>setView('iso')),opts);
  controls.addEventListener('change',()=>{
    // Tapping or zooming should preserve the preset, especially for the
    // automatic switch to the top view when tracing the front shaft.
    if(camera.quaternion.angleTo(presetQ)>1e-5){
      for(const el of container.querySelectorAll('[data-view][aria-pressed=true]'))el.setAttribute('aria-pressed','false');
    }
    redraw();
  });
  const observer=new ResizeObserver(resize);observer.observe(canvas);setView(view);
  if(initial)pick(initial);
  canvas.dataset.ready='true';
  return ()=>{
    closed=true;cancelAnimationFrame(raf);observer.disconnect();events.abort();
    for(const m of [...materials.values(),...context.values(),muted,flow,otherDrive,highlighted])m.dispose();
    for(const o of items)o.geometry.dispose();
    shadows.dispose();world.dispose();
  };
}
