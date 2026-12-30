import * as T from 'three';
import {axle,sides,track,tau} from './coach-shape.mjs';
import {smooth,group} from './coach-kit.mjs';

// Lat-long studio lighting: reflected flags, ceiling strip and a diffuse cyclorama.
// Linear radiance values, not an external image. The renderer prefilters this once.
function panels(){
  const w=768,h=w/2,rgb=new Uint16Array(w*h*4);
  const half=T.DataUtils.toHalfFloat;
  const band=(x,lo,hi,feather)=>smooth(lo-feather,lo+feather,x)*smooth(hi+feather,hi-feather,x);
  for(let y=0;y<h;y++){
    const a=(.5-(y+.5)/h)*Math.PI,s=Math.sin(a),c=Math.cos(a);
    for(let x=0;x<w;x++){
      const b=((x+.5)/w-.5)*tau,px=c*Math.cos(b),pz=c*Math.sin(b);
      const beam=(min,max,start,end,f=.016)=>band(s,min,max,f)*band(b,start,end,f);
      let l=.045+.46*smooth(-.038,-.34,s)+.19*smooth(.12,.94,s);
      l+=.86*band(s,.101,.49,.101);
      l+=beam(.262,.446,-2.978,-.65,.019)*1.4+beam(.08,.325,.45,2.55,.012)*1.12;
      l+=beam(.039,.722,-.901,-.34)*2.1+beam(.08,.648,2.16,2.48)*1.77;
      l+=beam(-.045,.632,-2.495,-2.275)*4.05+beam(.059,.722,1.87,1.94)*3.2;
      l+=beam(.057,.661,.32,.617,.023)*2.98+beam(.572,.62,1.12,3.14,.008)*4;
      if(s>0){
        l+=band(px,-.674,.627,.032)*band(pz,-.51,.005,.025)*2.35;
        l+=band(pz,.438,.624,.023)*band(px,-.792,.726,.015)*3.11;
        l+=band(px,.74,.864,.013)*band(pz,-.368,.347,.031)*2.63;
      }
      const k=4*(y*w+x),cool=.057*Math.cos(b-.78)+.016;
      rgb[k]=half(l*(1-cool));rgb[k+1]=half(l);rgb[k+2]=half(l*(1+cool));rgb[k+3]=half(1);
    }
  }
  const map=new T.DataTexture(rgb,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;map.flipY=true;map.needsUpdate=true;
  return map;
}
function imprint(power,core=.432){
  const n=128,b=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n*2-1,v=(j+.5)/n*2-1;
    const t=(Math.abs(u)**power+Math.abs(v)**power)**(1/power),k=(j*n+i)*4;
    b[k]=b[k+1]=b[k+2]=255;b[k+3]=Math.round(255*(1-smooth(core,1,t))**1.54);
  }
  const m=new T.DataTexture(b,n,n,T.RGBAFormat);m.minFilter=m.magFilter=T.LinearFilter;m.needsUpdate=true;
  return m;
}
export function studio(scene,renderer){
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  scene.environment=panels();scene.environmentIntensity=.868;scene.environmentRotation.y=.104;
  const sun=(p,color,strength)=>{
    const l=new T.DirectionalLight(color,strength);l.position.set(...p);scene.add(l);
  };
  sun([5,7,3],0xfffdfa,1.18);sun([-4,4,-5],0xdbeaff,1.42);
  scene.add(new T.HemisphereLight(0xf2faff,0xb5bac1,.36));
  const shadows=group(scene,'地面接触影');
  const under=imprint(3.65,.47),patch=imprint(2.19,.12),plane=new T.PlaneGeometry(1,1);
  function shadow(map,x,z,w,d,opacity){
    const o=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,opacity,color:0x18212a,depthWrite:false,toneMapped:false}));
    o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);o.position.set(x,-.002,z);shadows.add(o);return o;
  }
  const body=[shadow(under,-.091,-.064,6.06,2.94,.204),shadow(under,-.042,0,5.17,2.418,.526)];
  const wheels=[];
  for(const [i,x] of [axle,-axle].entries())for(const s of sides){
    const z=s*track[i];
    wheels.push([shadow(patch,x,z,1.26,.791,.459),shadow(under,x,z,.599,.378,.812)]);
  }
  return {shadows,body,wheels};
}
