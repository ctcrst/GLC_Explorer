import * as T from 'three';
import {vehicle} from './vehicle.mjs';
import {cylinderPitch,sleeve} from './crank.mjs';
import {sides,tau} from './coach-shape.mjs';

// The cutaway, closed casting, gasket and valve seats use the same 4 axes.
// The external casting, oil/water passages and fastener pattern are illustrative.
const centre=1.39, radius=vehicle.bore/2000, level=[Math.PI/2,0,0];
const bores=Array.from({length:4},(_,i)=>(1.5-i)*cylinderPitch);
const mains=Array.from({length:5},(_,i)=>(2-i)*cylinderPitch);
function recess(shape,x,y,r,ry=r){
  const cut=new T.Path();cut.absellipse(x,y,r,ry,.014,tau+.014,true);shape.holes.push(cut);
}
function blank(x,y,r){
  const outline=new T.Shape();
  outline.moveTo(-x+r,-y);
  outline.lineTo(x-r,-y);outline.quadraticCurveTo(x,-y,x,-y+r);
  outline.lineTo(x,y-r);outline.quadraticCurveTo(x,y,x-r,y);
  outline.lineTo(-x+r,y);outline.quadraticCurveTo(-x,y,-x,y-r);
  outline.lineTo(-x,-y+r);outline.quadraticCurveTo(-x,-y,-x+r,-y);
  return outline;
}
const solid=(face,d)=>new T.ExtrudeGeometry(face,{depth:d,bevelEnabled:false,curveSegments:16});
function plate(p,material,type,bottom,h,w){
  const face=blank(.243,w,.022);
  for(const x of bores){
    if(type==='head'){
      recess(face,x,0,.0063);
      for(const s of sides)for(const j of sides)recess(face,x+.01725*j,s*.018,.0115);
    }else recess(face,x,0,radius+(type==='seal'?.0005:.00295));
    if(type==='barrel')continue;
    for(const s of sides){
      recess(face,x,s*.101,.009);
      for(const j of sides)recess(face,x+.022*j,s*.059,.014,.0055);
    }
  }
  if(type!=='barrel')for(const x of mains)for(const s of sides)recess(face,x,.079*s,.0068);
  p.add(material,solid(face,h).rotateX(-Math.PI/2),[centre,bottom,0]);
}
export function casting(p){
  p.id='block';
  plate(p,'steel','barrel',.557,.106,.116);
  plate(p,'alloy','deck',.663,.029,.138);
  // Bearing webs leave a clear tunnel down the longitudinal crank axis.
  for(const x of mains){
    const web=blank(.116,.086,.014);recess(web,0,-.008,.0278);
    p.add('steel',solid(web,.021).rotateY(-Math.PI/2),[centre+x+.0105,.471,0]);
    p.add('alloy',sleeve(.0278,.035,.0225).rotateZ(Math.PI/2),[centre+x,.463,0]);
  }
  for(const s of sides){
    p.box('steel',[centre,.474,.111*s],[.486,.178,.034],.008);
    p.box('steel',[centre,.394,.124*s],[.489,.019,.033],.005);
    p.box('graphite',[centre,.545,.13*s],[.478,.009,.006]);
    for(const x of mains){
      p.box('steel',[centre+x,.53,.123*s],[.017,.268,.026],.004);
      p.cyl('steel',[centre+x,.546,.118*s],[centre+x,.657,.118*s],.014,.018,15);
      p.box('alloy',[centre+x,.56,.126*s],[.024,.056,.019],.005);
      p.cyl('steel',[centre+x,.567,.134*s],[centre+x,.567,.139*s],.008,.008,6);
    }
    for(const x of bores){
      const a=z=>[centre+x,.614,z*s];
      p.cyl('alloy',a(.115),a(.122),.024,.022);
      p.cyl('graphite',a(.122),a(.124),.017);
      p.cyl('machined',a(.124),a(.125),.014);
      for(const j of sides)p.box('steel',[centre+x+.019*j,.61,.117*s],[.007,.116,.012],.003,[0,0,.332*j]);
    }
  }
  p.id='gasket';
  plate(p,'graphite','seal',.692,.008,.137);
  for(const x of bores){
    p.add('machined',sleeve(radius+.0005,radius+.0037,.0084),[centre+x,.696,0]);
    for(const y of [.692,.700])p.ring('steel',[centre+x,y,0],.047,.00078,level,48);
    for(const s of sides)p.ring('copper',[centre+x,.7,s*.101],.01085,.00067,level,22);
  }
  for(const x of mains)for(const s of sides)p.ring('steel',[centre+x,.7,s*.079],.009,.00069,level,24);
}
export function headFace(p){
  p.id='head';
  plate(p,'alloy','head',.7,.028,.138);
  p.box('steel',[centre,.7575,0],[.482,.059,.264],.012);
  p.box('alloy',[centre,.786,0],[.497,.013,.282],.004);
  for(const x of bores){
    for(const s of sides){
      for(const j of sides)p.add('smoke',sleeve(.0115,.0147,.0015),[centre+x+.01725*j,.6995,.018*s]);
      p.box('alloy',[centre+x,.754,.127*s],[.071,.053,.03],.009);
      for(const j of sides){
        const at=z=>[centre+x+.01725*j,.754,z*s];
        p.cyl('graphite',at(.141),at(.144),.014);
        p.cyl('void',at(.144),at(.1445),.011);
      }
    }
  }
  for(const x of mains)for(const s of sides)p.cyl('alloy',[centre+x,.725,s*.128],[centre+x,.785,s*.128],.0105);
}
