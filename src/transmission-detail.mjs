import * as T from 'three';
import {teeth} from './physics.mjs';
import {outline,planetPose} from './planetary.mjs';

const pi=Math.PI,tau=2*pi,alongX=[0,pi/2,0];
const both=[-1,1];
const slope=.053,tilt=Math.atan(slope),axis=new T.Vector3(Math.cos(tilt),Math.sin(tilt),0);
const sectionRotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),tilt)
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pi/2));

// Re-use the actual mating curves and initial phases from the interactive lab.
// These four trains locate parts. Their 24/18/60 teaching teeth are NOT 725.0 tooth counts.
const profiles=new Map();
export function makeProfile(key){
  if(profiles.has(key))return profiles.get(key);
  const internal=key==='ring',shape=new T.Shape(),hole=new T.Path();
  const pitch=outline(teeth[key],internal).map(([x,y])=>new T.Vector2(x,y));
  (internal?hole:shape).setFromPoints(pitch);
  if(internal)shape.absarc(0,0,179,0,tau);
  else hole.absarc(0,0,key==='planet'?15:47,0,tau);
  shape.holes.push(hole);
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:1,curveSegments:32}).translate(0,0,-.5);
  profiles.set(key,geo);
  return geo;
}

function planetaryTrain({add,cyl,ring,box,setPlace,setDetail}){
  for(let j=0;j<4;j++){
    setPlace(`row-${4-j}`);
    const x=.257+j*.168,y=.416+x*slope,r=.114+x*.044,k=r/179;
    const at=(u,v,d)=>[x+axis.x*d-axis.y*v,y+axis.y*d+axis.x*v,-u];
    const centers=[];
    for(const [id,u,v,phase] of planetPose(0,0).bodies){
      if(id==='carrier')continue;
      const annulus=id==='ring';
      setDetail(!annulus);
      const g=makeProfile(id).clone().scale(k,k,annulus?.109:.066).rotateZ(phase*pi/180);
      add(annulus?'annulus':id,annulus?'iron':id==='sun'?'copper':'polished',g,at(u*k,v*k,0),sectionRotation);
      if(id==='planet')centers.push([u*k,v*k]);
    }
    centers.forEach(([u,v],i)=>{
      cyl('carrier','heat',at(u,v,-.046),at(u,v,.046),14*k);
      const [p,q]=centers[(i+1)%centers.length];
      for(const d of [-.04,.04]){
        cyl('carrier','heat',at(u,v,d),at(p,q,d),.006);
        cyl('carrier','heat',at(u,v,d),at(u*.49,v*.49,d),.006);
      }
    });
    for(const d of [-.04,.04])ring('carrier','heat',at(0,0,d),.039,.006,sectionRotation);
    setDetail(false);
    for(const d of [-.054,.054])ring('annulus','alloy',at(0,0,d),r-.006,.008,sectionRotation);
    if(j<3)for(let k=0;k<4;k++){
      const px=.067+k*.011;
      cyl('clutches',k%2?'cast':'heat',at(0,0,px),at(0,0,px+.008),r*.94,r*.94,40);
    }
    setDetail(true);
    if(j!==1){
      for(let q=0;q<5;q++)ring('brakepacks',q%2?'cast':'heat',at(0,0,-.024+q*.012),r+.005,.0055,sectionRotation);
    }
  }
  setPlace('');
  const x=.179,y=.416+x*slope;
  ring('pawl','iron',[x,y,0],.091,.014,sectionRotation);
  for(let j=0;j<18;j++){
    const a=tau*j/18;
    box('pawl','cast',[x,y+.101*Math.cos(a),.101*Math.sin(a)],[.022,.019,.019],0,[a,0,tilt]);
  }
  cyl('pawl','cast',[x,y+.112,.024],[x,y+.097,.128],.014);
  cyl('pawl','cast',[x,y+.11,.021],[x,y+.091,.017],.009);
}

// A meridian section on either side of the converter's returning fluid stream.
function converter({add,box,cyl,ring,tube}){
  const height=.463;
  for(const s of both){
    const id=s<0?'impeller':'runner',m=s<0?'heat':'alloy';
    const profile=[];
    for(let j=0;j<=16;j++){
      const a=pi*j/16;
      profile.push(new T.Vector2(.122-.056*Math.cos(a),s*(.006+.052*Math.sin(a))));
    }
    const shell=new T.LatheGeometry(profile,64).rotateZ(-pi/2);
    add(id,m,shell,[.955,height,0]);
    for(let j=0;j<23;j++){
      const a=tau*j/23;
      const blade=profile.map(({x:r,y},index)=>{
        const angle=a+s*.12*Math.sin(pi*index/16);
        return [.955+y*.74,height+r*Math.sin(angle),r*Math.cos(angle)];
      });
      tube(id,m,blade,.004,5);
    }
  }
  ring('stator','cast',[.955,height,0],.043,.009,alongX);
  for(let j=0;j<13;j++){
    const a=tau*j/13;
    box('stator','cast',[.955,height+.056*Math.cos(a),.056*Math.sin(a)],[.037,.023,.006],0,[a,.4,0]);
  }
  for(let j=0;j<4;j++)ring('lockup',j%2?'heat':'iron',[1.063+j*.009,height,0],.139,.005,alongX);
  ring('pendulum','heat',[1.04,height,0],.148,.012,alongX);
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    box('pendulum','cast',[1.039,height+.163*Math.cos(a),.163*Math.sin(a)],[.031,.049,.095],.01,[a,0,0]);
  }
  cyl('atpump','cast',[.823,.302,0],[.872,.302,0],.062);
  for(const y of [.302,.46])ring('atpump','iron',[.851,y,0],.042,.007,alongX);
  for(const s of both)box('atpump','iron',[.851,.38,s*.042],[.017,.159,.01]);
  cyl('atpump','alloy',[.261,.299,-.118],[.421,.299,-.118],.049);
}

function finalDrives({ring,cyl,setPlace},front,rear,h){
  for(let j=0;j<6;j++)ring('preload',j%2?'heat':'iron',[-.073+j*.014,.369,0],.07,.006,alongX);
  for(const [x,z,s] of [[front,-.268,1],[rear,0,-1]]){
    setPlace(s===1?'front':'rear');
    // Schematic pitch cones, not a representation of machined bevel teeth.
    cyl('pinion','iron',[x-s*.139,h,z],[x-s*.09,h,z],.021);
    cyl('pinion','heat',[x-s*.097,h,z],[x-s*.061,h,z],.036,.022,28);
    ring('crown','cast',[x,h,z+.044],.089,.014);
    ring('crown','heat',[x,h,z+.038],.074,.009);
    cyl('spider','cast',[x,h-.067,z],[x,h+.067,z],.009);
    for(const sign of both){
      cyl('spider','iron',[x,h+.014*sign,z],[x,h+.036*sign,z],.012,.032);
      cyl('sidegear','heat',[x,h,z+.013*sign],[x,h,z+.038*sign],.014,.037);
      cyl('sidegear','cast',[x,h,z+.039*sign],[x,h,z+.089*sign],.022);
    }
  }
  setPlace('');
}

export function transmissionDetail(draw,front,rear,h){
  planetaryTrain(draw);converter(draw);finalDrives(draw,front,rear,h);
}
