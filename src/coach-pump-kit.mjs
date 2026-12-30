// Local dimensions in mm. Front face toward +Z. Bores are holes in the
// solid, not overpainted caps, so the separated components can be inspected.
import {Vector2,Path,Shape,ExtrudeGeometry} from 'three';
import {patch,pts} from './coach-kit.mjs';
import {tau} from './coach-shape.mjs';

export const zero=[0,0,0],X=[0,Math.PI/2,0],Y=[-Math.PI/2,0,0];
export const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
export const arc=(r,start,end,n=40)=>pts(n,t=>point(r,start+(end-start)*t));
export const circle=(r,n=96,x=0,y=0)=>Array.from({length:n},(_,i)=>{
  const [u,v]=point(r,tau*i/n);return [u+x,v+y];
});
export const sector=(r,R,a,b,n=40)=>[...arc(R,a,b,n),...arc(r,b,a,n)];
const vectors=points=>points.map(([x,y])=>new Vector2(x,y));
export function plate(p,material,outline,holes,z,depth,at=zero,turn){
  const shape=new Shape(vectors(outline));
  for(const points of holes)shape.holes.push(new Path(vectors(points)));
  const geometry=new ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  p.add(material,geometry.translate(0,0,z),at,turn);
}
export function sleeve(p,mat,r,R,a,b,at=zero,turn=undefined,n=80){
  plate(p,mat,circle(R,n),[circle(r,n)],a,b-a,at,turn);
}
export function disc(p,mat,x,y,z,h,r,n=48){p.cyl(mat,[x,y,z],[x,y,z+h],r,r,n);}
export function cap(p,x,y,z,r){
  disc(p,'steel',x,y,z,.64,r*1.2);
  plate(p,'machined',circle(r,32),[circle(.53*r,6)],z+.64,1.8,[x,y,0]);
  disc(p,'graphite',x,y,z+.64,.27,r*.5,6);
}

// One dynamic coil per group. Change pitch instead of scaling the wire.
// Its end loops are flush with the seats at x=0 and x=length, independent
// of compression. Use group.rotation.z for a spring along another axis.
export function coil(p,r,wire,turns,length,mat='steel'){
  const n=turns*36,geometry=patch(n,10,(t,k)=>{
    const a=t*turns*tau,b=tau*k,R=r+wire*Math.sin(b);
    return [wire+t*(length-2*wire)+wire*Math.cos(b),R*Math.cos(a),R*Math.sin(a)];
  });
  p.add(mat,geometry);
  const pos=geometry.getAttribute('position'),base=pos.array.slice();
  let previous=length;
  return size=>{
    if(size===previous)return;
    previous=size;
    for(let i=0;i<pos.count;i++)pos.setX(i,base[3*i]+(i%(n+1))/n*(size-length));
    pos.needsUpdate=true;geometry.computeVertexNormals();geometry.boundingSphere=null;geometry.boundingBox=null;
  };
}
