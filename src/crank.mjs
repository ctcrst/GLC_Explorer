import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {vehicle} from './vehicle.mjs';
import {strokeAt} from './physics.mjs';

// Metres, +X along the crank towards the belt. Crank radius follows the stated stroke.
// Pitch, journal sizes, skirt geometry and the 150 mm rod are teaching assumptions.
export const cylinderPitch=.106;
// A closed radial section around the vertical bore axis. A split ring leaves a visible end gap.
export function sleeve(inner,outer,h,gapAt){
  const section=[[inner,-h/2],[outer,-h/2],[outer,h/2],[inner,h/2],[inner,-h/2]].map(pt=>new T.Vector2(...pt));
  return new T.LatheGeometry(section,64,gapAt??0,2*Math.PI-(gapAt==null?0:.048));
}
export function makeCrankTrain(){
  const root=new T.Group(),rotor=new T.Group(),cylinders=[],materials=new Map();
  root.add(rotor);
  const radius=vehicle.stroke/2000,bore=vehicle.bore/2000,length=strokeAt(0).length/1000;
  const alloy=0xc6d3db,polish=0xe1e8ea,iron=0x456171,charcoal=0x233843,bronze=0xc57738,teal=0x086965;
  const alongX=(x,y,z,r,len)=>new T.CylinderGeometry(r,r,len,48).rotateZ(-Math.PI/2).translate(x,y,z);
  const upright=(y,r,h)=>new T.CylinderGeometry(r,r,h,52).translate(0,y,0);
  const ring=(x,y,z,outer,inner,h)=>sleeve(inner,outer,h).rotateZ(-Math.PI/2).translate(x,y,z);
  const box=(x,y,z,w,h,d,r=.0018)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z);
  const batches=new Map();
  function add(parent,part,color,...geometry){
    const key=`${parent.id}:${part}:${color}`;
    if(!batches.has(key))batches.set(key,{parent,part,color,geos:[]});
    batches.get(key).geos.push(...geometry.map(g=>g.index?g.toNonIndexed():g));
  }
  const pitch=cylinderPitch;
  for(let i=0;i<5;i++){
    const x=(2-i)*pitch;
    add(rotor,'crank',polish,alongX(x,0,0,.023,pitch-.059));
    add(root,'main-bearing',teal,ring(x,0,0,.027,.0232,.019));
    if(i===4)break;
    const cx=x-pitch/2,offset=(i===0||i===3?1:-1)*radius;
    add(rotor,'crankpin',bronze,alongX(cx,offset,0,.018,.035));
    for(const s of [-1,1]){
      const j=cx+s*.023;
      add(rotor,'crank',iron,box(j,offset/2,0,.014,.06,.046,.006),alongX(j,offset,0,.023,.014),alongX(j,0,0,.028,.014));
      // Four counterweights: outer webs and the pair either side of the centre bearing.
      if(s===(i%2?-1:1)){
        const fan=new T.Shape();
        fan.moveTo(0,0);fan.absarc(0,0,.061,Math.PI*1.23,Math.PI*1.77,false);fan.closePath();
        const weight=new T.ExtrudeGeometry(fan,{depth:.013,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2});
        weight.translate(0,0,-.0065).rotateY(Math.PI/2).rotateX(offset<0?Math.PI:0).translate(j,0,0);
        add(rotor,'counter',iron,weight);
        add(rotor,'counter',charcoal,alongX(j+.0075*s,-.9*offset,.016,.007,.001),alongX(j+.0075*s,-.9*offset,-.016,.007,.001));
      }
    }
    const piston=new T.Group(),rod=new T.Group();root.add(piston,rod);
    // The origin of the piston is the wrist pin. The rod's local origin is the big end.
    const profile=[[0,-.0235],[.041,-.0235],[.041,.0121],[.0378,.0121],[.0378,.0159],[.041,.0159],
      [.041,.0188],[.0378,.0188],[.0378,.0212],[.041,.0212],[.041,.0238],[.0378,.0238],
      [.0378,.0262],[.041,.0262],[.041,.0295],[0,.0295]].map(([r,y])=>new T.Vector2(r?bore-.0415+r:0,y));
    add(piston,'piston',alloy,new T.LatheGeometry(profile,64),upright(.030,bore-.001,.002),upright(.0313,bore-.005,.0008));
    const seal=(y,h,a,offset=0)=>sleeve(bore-.0034,bore-offset,h,a).translate(0,y,0);
    add(piston,'rings',charcoal,seal(.025,.0022,.46),seal(.020,.0021,2.55));
    add(piston,'oilring',bronze,seal(.0152,.0011,4.64),seal(.0128,.0011,4.64));
    add(piston,'oilring',charcoal,seal(.014,.0013,4.64,.0007));
    add(piston,'pin',iron,alongX(0,0,0,.010,bore*2));
    add(piston,'pin',polish,alongX(0,0,0,.007,bore*2+.0005));
    add(rod,'rod',bronze,box(0,length*.5+.01,0,.012,length-.02,.017),ring(0,0,0,.026,.021,.024));
    for(const s of [-1,1]){
      add(rod,'rod',bronze,box(0,length*.5+.01,s*.008,.019,length-.025,.004),box(0,-.001,s*.024,.02,.016,.009,.003));
      add(rod,'rod',iron,box(0,-.011,s*.024,.013,.011,.009));
    }
    add(rod,'rod-bearing',polish,ring(0,0,0,.0211,.0181,.025));
    cylinders.push({x:cx,offset,piston,rod});
  }
  add(rotor,'crank',iron,alongX(.257,0,0,.018,.052),alongX(-.257,0,0,.028,.052));
  for(const {parent,part,color,geos} of batches.values()){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:color===teal?.32:.65,roughness:color===polish?.2:.36}));
    const mesh=new T.Mesh(mergeGeometries(geos),materials.get(color));
    mesh.userData.part=mesh.name=part;parent.add(mesh);
  }
  function setAngle(degrees){
    rotor.rotation.x=degrees*Math.PI/180;
    cylinders.forEach(({x,piston,rod},i)=>{
      const s=strokeAt(degrees,i+1);
      const z=s.x/1000;
      piston.position.set(x,length+radius-s.travel/1000,0);
      rod.position.set(x,length+radius-s.y/1000,z);
      rod.rotation.x=-Math.asin(z/length);
    });
  }
  setAngle(65);
  return {root,rotor,cylinders,materials,setAngle};
}
