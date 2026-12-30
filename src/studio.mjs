import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Both 3D views use a demand-driven, orthographic studio; there is no idle animation loop.
export function studio(canvas){
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setPixelRatio(T.MathUtils.clamp(window.devicePixelRatio||1,1.5,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.01,55);
  const env=new RoomEnvironment(),generator=new T.PMREMGenerator(renderer),target=generator.fromScene(env,.032);
  scene.environment=target.texture;scene.environmentIntensity=.77;generator.dispose();env.dispose();
  const light=new T.DirectionalLight(0xfff6e9,2.3);light.position.set(3,6,2);scene.add(light);
  const fill=new T.DirectionalLight(0xd5efff,1.45);fill.position.set(-4,2,-5);scene.add(fill);
  scene.add(new T.HemisphereLight(0xdfefff,0xa6bed3,.7));
  const controls=new OrbitControls(camera,canvas);
  controls.rotateSpeed=.7;controls.minZoom=.66;controls.zoomToCursor=true;
  return {renderer,scene,camera,controls,dispose(){controls.dispose();target.dispose();renderer.dispose();renderer.forceContextLoss();}};
}

// OrbitControls uses the same events for picking and orbiting. An excursion,
// pinch or lost capture cancels the tap until the last pointer is released.
export function tapTracker(){
  const pointers=new Set();let start;
  const close=e=>start?.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=5;
  function cancel(e){pointers.delete(e.pointerId);start=null;}
  return {
    active:()=>pointers.size>0,
    down(e){
      pointers.add(e.pointerId);
      start=pointers.size===1&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
    },
    move(e){if(start?.id===e.pointerId&&!close(e))start=null;},
    up(e){const tapped=close(e);cancel(e);return tapped;},
    cancel
  };
}

export function rotateByKey(e,camera,controls,reset){
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
  e.preventDefault();if(e.key==='Home')return reset();
  const offset=camera.position.clone().sub(controls.target),s=new T.Spherical().setFromVector3(offset);
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')s.theta+=e.key==='ArrowLeft'?-.14:.14;
  else s.phi=T.MathUtils.clamp(s.phi+(e.key==='ArrowUp'?-.14:.14),.002,Math.PI-.002);
  camera.position.copy(controls.target).add(offset.setFromSpherical(s));controls.update();
}
