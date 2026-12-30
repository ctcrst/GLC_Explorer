import {Box3,Matrix3,Vector3} from 'three';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {buildCoach} from './src/coach.mjs';
import {surfaces} from './src/coach-shade.mjs';

// CPU-only contact lighting, run at build time. Project actual triangles into
// orthographic depth maps evenly distributed over the sphere. Limit samples to
// nearby occluders and separate the cabin/engine from the movable bodywork.
// No screen-space depth texture, post-process pass or readback on the phone.
function raster(u,v,w,index,depth,side){
  depth.fill(-1e6);
  for(let j=0;j<index.length;j+=3){
    const a=index[j],b=index[j+1],c=index[j+2],x=u[a],y=v[a],z=w[a];
    const low=Math.ceil(Math.min(y,v[b],v[c])),high=Math.floor(Math.max(y,v[b],v[c]));
    if(low>high)continue;
    const left=Math.ceil(Math.min(x,u[b],u[c])),right=Math.floor(Math.max(x,u[b],u[c]));
    if(left>right)continue;
    const x1=u[b]-x,y1=v[b]-y,x2=u[c]-x,y2=v[c]-y,den=x1*y2-x2*y1;
    if(Math.abs(den)<1e-6)continue;
    const sx=y2/den,sy=-x2/den,tx=-y1/den,ty=x1/den,dz1=w[b]-z,dz2=w[c]-z;
    for(let row=low;row<=high;row++){
      let s=(left-x)*sx+(row-y)*sy,t=(left-x)*tx+(row-y)*ty,at=row*side+left;
      for(let col=left;col<=right;col++,at++,s+=sx,t+=tx){
        if(s>=0&&t>=0&&s+t<=1){
          const d=z+s*dz1+t*dz2;if(d>depth[at])depth[at]=d;
        }
      }
    }
  }
}

export function bakeLayer(meshes,offsets,shade,n,side,views){
  if(!meshes.length)return;
  const bounds=new Box3();for(const o of meshes)bounds.expandByObject(o,true);
  const center=bounds.getCenter(new Vector3()),scale=(side-4)/bounds.getSize(new Vector3()).length();
  const count=meshes.reduce((a,o)=>a+o.geometry.attributes.position.count,0);
  const index=new Uint32Array(meshes.reduce((a,o)=>a+o.geometry.index.count,0));
  const floats=()=>new Float32Array(count),depth=new Float32Array(side*side);
  const x=floats(),y=floats(),z=floats(),a=floats(),b=floats(),c=floats();
  const u=floats(),v=floats(),w=floats(),plus=floats(),minus=floats();
  const p=new Vector3(),m=new Matrix3();let at=0,idx=0;
  for(const o of meshes){
    const g=o.geometry,{position,normal}=g.attributes,arr=g.index.array;m.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<arr.length;i++)index[idx++]=arr[i]+at;
    for(let i=0;i<position.count;i++,at++){
      p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).sub(center).multiplyScalar(scale);
      x[at]=p.x;y[at]=p.y;z[at]=p.z;
      p.fromBufferAttribute(normal,i).applyNormalMatrix(m);
      a[at]=p.x;b[at]=p.y;c[at]=p.z;
    }
  }
  const far=scale*.41,golden=Math.PI*(3-Math.sqrt(5));
  for(let k=0;k<views;k++){
    const h=(k+.5)*2/views-1,r=Math.sqrt(1-h*h),sin=Math.sin(k*golden),cos=Math.cos(k*golden);
    const nx=r*cos,ny=h,nz=r*sin;
    for(let i=0;i<count;i++){
      u[i]=side/2+x[i]*sin-z[i]*cos;
      v[i]=side/2+y[i]*r-h*(x[i]*cos+z[i]*sin);
      w[i]=x[i]*nx+y[i]*ny+z[i]*nz;
    }
    raster(u,v,w,index,depth,side);
    for(let i=0;i<count;i++){
      const d=depth[Math.round(v[i])*side+Math.round(u[i])]-w[i];
      if(d<=0||d>=far)continue;
      const dot=a[i]*nx+b[i]*ny+c[i]*nz,weight=Math.abs(dot);
      const bias=Math.min(1,Math.max(0,d*weight-.74));
      const f=bias*weight*(1-d/far)**2;
      if(dot>0)plus[i]+=f;else minus[i]+=f;
    }
  }
  // Panels are two-sided: use the more exposed hemisphere, never the inside
  // of a stamped skin as a measure of how much light hits its exterior.
  at=0;
  for(const {geometry:g} of meshes){
    let i=offsets.get(g);
    for(let j=0;j<g.attributes.position.count;j++,i++,at++){
      shade[i]+=Math.min(plus[at],minus[at])*4/views;n[i]++;
    }
  }
}

export function pack(shade,visits){
  const bytes=Buffer.alloc(Math.ceil(shade.length/2));
  for(let i=0;i<shade.length;i++){
    if(!visits[i])throw Error('Unshaded vertex '+i);
    const f=Math.min(1,shade[i]/visits[i]);
    bytes[i>>1]|=Math.round(15*f**(2/3))<<((i%2)*4);
  }
  return bytes.toString('base64');
}

export async function coachShade(){
  const car=buildCoach(),{meshes,offsets,count}=surfaces(car.root);
  const cache='node_modules/.cache/glc',path=cache+'/light.json';
  const input=createHash('sha256').update(await readFile(new URL(import.meta.url)));
  for(const {geometry:g,matrixWorld} of meshes){
    input.update(g.index.array).update(g.attributes.position.array).update(g.attributes.normal.array);
    input.update(JSON.stringify([offsets.get(g),...matrixWorld.elements]));
  }
  const key=input.digest('hex');
  try{
    const saved=JSON.parse(await readFile(path,'utf8'));
    if(saved.key===key&&/^[a-zA-Z0-9+/]+=*$/.test(saved.data)&&Buffer.byteLength(saved.data,'base64')===Math.ceil(count/2))return saved.data;
  }catch{/* Optional, disposable build cache. */}
  const remaining=new Set(meshes),shade=new Float32Array(count),visits=new Uint8Array(count);
  function layer(roots,size,samples=64){
    const group=[];for(const root of roots)root.traverseVisible(o=>{if(remaining.delete(o))group.push(o);});
    bakeLayer(group,offsets,shade,visits,size,samples);
  }
  const {fixed,leaves,wheels,cabin,root,bay}=car;
  layer([fixed,...Object.values(leaves)],2048,84);
  // Spokes, rotor and caliper separate in the brake lesson. Do not imprint
  // moving spoke shadows on an exposed disc or a stationary caliper.
  for(const w of wheels){
    layer([w.wheel],704,56);layer([w.rotor],448,48);layer([w.base],448,48);
  }
  layer([cabin.dash,cabin.seating,cabin.cargo,cabin.floor],1280);
  layer(Object.values(bay),1152);
  layer([root],1152,40);
  const data=pack(shade,visits);
  try{await mkdir(cache,{recursive:true});await writeFile(path,JSON.stringify({key,data}));}
  catch{/* A read-only dependency directory need not prevent a build. */}
  return data;
}
