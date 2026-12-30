import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {limit,tau} from './coach-shape.mjs';

export const V=p=>new T.Vector3(...p), mix=(a,b,t)=>a+(b-a)*t;
export const mid=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const pts=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
export const smooth=(a,b,x)=>{const t=limit((x-a)/(b-a));return t*t*(3-2*t);};
export const offset=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
export const pow=(n,e)=>Math.sign(n)*Math.abs(n)**e;
export const oval=(angle,w,h,e=.6)=>[w*pow(Math.cos(angle),e),h*pow(Math.sin(angle),e)];
export const group=(owner,name)=>{const g=new T.Group();g.name=name;owner.add(g);return g;};
// C1 longitudinal profiles. Tangent overrides put a hard crease in a fair surface.
export function profile(points){
  const deriv=points.map(([x,y,k],i)=>{
    const a=points[i-1],b=points[i+1];
    if(k!=null)return k;
    if(!a)return (b[1]-y)/(b[0]-x);
    if(!b)return (y-a[1])/(x-a[0]);
    const r=(b[1]-y)/(b[0]-x),l=(y-a[1])/(x-a[0]);
    return r*l<=0?0:2/(1/l+1/r);
  });
  return x=>{
    if(x<=points[0][0])return points[0][1];
    let i=1;while(i<points.length&&x>points[i][0])i++;
    if(i===points.length)return points[i-1][1];
    const [x0,y0]=points[i-1],[x1,y1]=points[i],dx=x1-x0,t=(x-x0)/dx;
    return mix(y0,y1,t*t*(3-2*t))+t*(1-t)*dx*((1-t)*deriv[i-1]-t*deriv[i]);
  };
}
export function patch(n,m,f){
  const pos=new Float32Array((n+1)*(m+1)*3),index=[];
  let i=0;
  for(let v=0;v<=m;v++)for(let u=0;u<=n;u++){
    pos.set(f(u/n,v/m),i*3);
    if(u<n&&v<m)index.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1);
    i++;
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
// Indexed, untextured equivalent of Three.js RoundedBoxGeometry (MIT),
// two segments per corner. The six face grids already have all the normals
// we need: keep 216 vertices instead of repeating 900 for the same triangles.
function rounded(size,r){
  const g=new T.BoxGeometry(1,1,1,5,5,5),{position,normal}=g.attributes;
  const [x,y,z]=size.map(v=>v/2),radius=Math.min(r,x,y,z);
  const n=new T.Vector3();
  for(let i=0;i<position.count;i++){
    n.fromBufferAttribute(position,i);
    const a=Math.sign(n.x),b=Math.sign(n.y),c=Math.sign(n.z);
    n.set(n.x-.1*a,n.y-.1*b,n.z-.1*c).normalize();
    position.setXYZ(i,(x-radius)*a+n.x*radius,(y-radius)*b+n.y*radius,(z-radius)*c+n.z*radius);
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  return g;
}
const zero=[0,0,0],axY=new T.Vector3(0,1,0);
// Merge only across a single finish and rigid joint, while retaining the selectable part.
export class Pen{
  constructor(parent,materials,id='unibody'){
    this.parent=parent;this.materials=materials;this.id=id;this.entries=new Map();
  }
  add(mat,geo,at=zero,rot){
    if(rot instanceof T.Quaternion)geo.applyQuaternion(rot);
    else if(rot)geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)));
    if(at!==zero)geo.translate(...at);
    const feature=this.feature||'',key=this.id+':'+mat+':'+feature;
    if(!this.entries.has(key))this.entries.set(key,{id:this.id,feature,mat,items:[]});
    geo.deleteAttribute('uv');
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
    this.entries.get(key).items.push(geo);
    return this;
  }
  sheet(mat,n,m,f){return this.add(mat,patch(n,m,f));}
  strip(mat,n,a,b){return this.sheet(mat,n,1,(u,v)=>v?b(u):a(u));}
  box(mat,at,size,r=0,rot){
    return this.add(mat,r?rounded(size,r):new T.BoxGeometry(...size),at,rot);
  }
  ball(mat,at,size,rot,n=24){return this.add(mat,new T.SphereGeometry(1,n,Math.max(8,n/2)).scale(...size),at,rot);}
  cyl(mat,a,b,r,r2=r,n=24){
    const from=V(a),delta=V(b).sub(from);
    const q=new T.Quaternion().setFromUnitVectors(axY,delta.clone().normalize());
    return this.add(mat,new T.CylinderGeometry(r2,r,delta.length(),n),mid(a,b,.5),q);
  }
  ring(mat,at,r,d,rot,n=64){return this.add(mat,new T.TorusGeometry(r,d,8,n),at,rot);}
  tube(mat,p,r,closed=false,sides=8,steps){
    const path=p.map(V);if(closed&&path[0].distanceTo(path.at(-1))<1e-6)path.pop();
    if(path.length===2)return this.cyl(mat,p[0],p[1],r,r,sides);
    const c=new T.CatmullRomCurve3(path,closed,'centripetal');
    return this.add(mat,new T.TubeGeometry(c,steps||Math.max(12,path.length*2),r,sides,closed));
  }
  edge(mat,n,fn,r,closed=false,k=7){return this.tube(mat,pts(n,fn),r,closed,k,Math.max(8,n));}
  join(origin=zero){
    const out=[];
    for(const {id,feature,mat,items} of this.entries.values()){
      const g=items.length===1?items[0]:mergeGeometries(items);
      if(!g||!this.materials[mat])throw Error('Surface: '+mat+' / '+id);
      if(origin!==zero)g.translate(-origin[0],-origin[1],-origin[2]);
      const mesh=new T.Mesh(g,this.materials[mat]);mesh.name=id+' / '+mat;
      mesh.userData.part=id;mesh.userData.finish=mat;
      if(feature)mesh.userData.feature=feature;
      // Do not force far-side windows over the windshield or the near door.
      mesh.renderOrder=mat==='lens'?4:0;
      this.parent.add(mesh);out.push(mesh);
    }
    this.entries.clear();return out;
  }
}

// Faceted emblem on a boss; right and up are coordinates in its mounting plane.
export function badge(p,center,r,normal,back=true){
  const n=V(normal).normalize(),up=new T.Vector3(0,1,0);
  if(Math.abs(n.y)>.96)up.set(1,0,0);
  const side=up.clone().cross(n).normalize();up.copy(n).cross(side);
  const at=(x,y,d)=>V(center).addScaledVector(side,x*r).addScaledVector(up,y*r).addScaledVector(n,d*r).toArray();
  const q=new T.Quaternion().setFromUnitVectors(V([0,0,1]),n);
  if(back)p.cyl('piano',at(0,0,-.12),center,r*1.03,r,64);
  p.ring('chrome',at(0,0,.026),r*.966,r*.053,q);
  p.ring('alloy',at(0,0,.021),r*.895,r*.014,q);
  for(let i=0;i<3;i++){
    const a=i*tau/3,dir=(l,w,d)=>at(l*Math.sin(a)+w*Math.cos(a),l*Math.cos(a)-w*Math.sin(a),d);
    for(const s of [-1,1]){
      p.strip(s>0?'chrome':'alloy',1,u=>dir(u*.975,0,.22-u*.15),u=>dir(.052+u*.923,s*.102*(1-u),.031));
    }
  }
}
