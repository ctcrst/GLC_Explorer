import {Matrix4,Vector3} from 'three';
import {Pen,V,mix,patch} from './coach-kit.mjs';
import {screen} from './coach-crown.mjs';
import {wiperLink as w,wiperAt} from './closures.mjs';

// Same blade angle and arm length as the flat linkage. In the installed view
// the arm can pitch out of its sweep plane and the rubber follows curved glass.
// These are teaching datums, not a production pressure or wipe-area model.
const uphill=new Vector3(-.86,.51,0).normalize();
const normal=new Vector3(uphill.y,-uphill.x,0);
const origin=V(screen(0,0)).dot(uphill)+.068;
const length=(w.start+w.end)/2,segments=24,step=(w.end-w.start)/segments;

// screen(t,v) is quadratic in t. Tabulate the centre and edge of each
// cross-section, then intersect a ray parallel to the spindle in that table.
const strips=Array.from({length:97},(_,i)=>{
  const a=V(screen(0,i/96)),b=V(screen(1,i/96)),width=b.z;
  b.sub(a).divideScalar(width*width);
  return {q:a.dot(uphill),dq:b.dot(uphill),h:a.dot(normal),dh:b.dot(normal)};
});
function onGlass(q,z){
  let lo=0,hi=strips.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1,s=strips[mid];
    if(s.q+s.dq*z*z<q)lo=mid;else hi=mid;
  }
  const a=strips[lo],b=strips[hi],x=a.q+a.dq*z*z;
  const k=(q-x)/(b.q+b.dq*z*z-x);
  const h=mix(a.h+a.dh*z*z,b.h+b.dh*z*z,k);
  return new Vector3(uphill.x*q+normal.x*h,uphill.y*q+normal.y*h,z);
}

function profile(z0,pivot,angle){
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const at=r=>onGlass(origin+r*sin,z0+r*cos);
  // Solve for chord length, not projected distance. First constrain the
  // rigid arm to its socket, then lay the lip out from that clip both ways.
  function next(p,r,span){
    let t=span;
    for(let i=0;i<3;i++)t*=Math.abs(span)/at(r+t).distanceTo(p);
    return r+t;
  }
  const centre=next(pivot,0,length),map=[],mid=segments/2;
  map[mid]=at(centre);
  for(const sign of [-1,1]){
    let t=centre;
    for(let i=mid+sign;i>=0&&i<=segments;i+=sign){
      t=next(map[i-sign],t,sign*step);map[i]=at(t);
    }
  }
  return map;
}

function strip(p,finish,rim){
  const n=rim.length;
  const g=patch(n-1,segments,(u,v)=>[v,...rim[Math.round(u*(n-1))]]);
  p.add(finish,g);
  return (centres,side)=>{
    const pos=g.attributes.position;
    for(let j=0;j<=segments;j++){
      const c=centres[j],taper=(j===0||j===segments)?.68:1;
      for(let i=0;i<n;i++){
        const [w,h]=rim[i];
        pos.setXYZ(j*n+i,c.x+side.x*w*taper+normal.x*h,c.y+side.y*w*taper+normal.y*h,c.z+side.z*w*taper);
      }
    }
    pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  };
}
function blade(fixed,materials,z){
  const pivot=onGlass(origin,z),p=new Pen(fixed,materials,'blade');p.feature='blade';
  const base=pivot.clone().addScaledVector(normal,.039),direction=new Vector3();
  const side=new Vector3(),out=new Vector3(),matrix=new Matrix4();
  // Seat the spindle on the curved lower border, not a flat cylinder
  // whose base would stick through the pane at one side.
  p.sheet('trim',40,2,(u,v)=>{
    const a=u*Math.PI*2,x=Math.cos(a),y=Math.sin(a);
    const foot=onGlass(origin+.022*x,z+.022*y).addScaledVector(normal,.00065);
    const end=base.clone().addScaledVector(uphill,.017*x);end.z+=.017*y;
    return foot.lerp(end,v).toArray();
  });
  p.join();
  p.cyl('graphite',[0,0,-.007],[0,0,.006],.02,.018,26);
  p.cyl('trim',[0,0,.006],[0,0,.009],.013,.013,6);
  p.box('trim',[.074,0,0],[.143,.03,.018],.005);
  p.box('trim',[(.145+length)/2,0,0],[length-.14,.014,.011],.003);
  p.box('graphite',[length,0,-.01],[.061,.029,.027],.005);
  p.box('trim',[length,0,.004],[.045,.021,.006],.002);
  const bodies=p.join();
  const lip=strip(p,'rubber',[[0,.00075],[.003,.007],[.007,.008],[.007,.012],[-.007,.012],[-.007,.008],[-.003,.007],[0,.00075]]);
  const rail=strip(p,'graphite',[[-.009,.011],[-.009,.014],[-.004,.021],[.006,.017],[.009,.014],[.009,.011],[-.009,.011]]);
  const [edge]=p.join();
  function set(angle){
    const points=profile(z,pivot,angle);
    direction.subVectors(points[segments/2],pivot).normalize();
    side.crossVectors(normal,direction).normalize();out.crossVectors(direction,side);
    matrix.makeBasis(direction,side,out);
    for(const o of bodies){o.position.copy(base);o.quaternion.setFromRotationMatrix(matrix);}
    lip(points,side);rail(points,side);
  }
  return {set,arm:bodies[0],edge,segments};
}
export function frontBlades(fixed,materials){
  const arms=[w.left,w.right].map(([z])=>blade(fixed,materials,z));
  let previous;
  function setAngle(phase=0){
    if(phase===previous)return;
    previous=phase;const {blade}=wiperAt(phase);
    for(const arm of arms)arm.set(blade);
  }
  setAngle();return {arms,normal,uphill,setAngle};
}
