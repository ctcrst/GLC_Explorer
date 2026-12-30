import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {vehicle} from '../src/vehicle.mjs';
import {createDifferential,differentialModes,shiftDifferential} from '../src/coach-diff.mjs';

const diff=createDifferential(new Group(),coachMaterials());
const {carrier,pinion,crown,left,right,upper,lower}=diff;
const rad=Math.PI/180;
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
const vector=(x,y,z)=>new Vector3(x,y,z);
function pose(angle,mode,bias,detail=false){
  const state=diff.setAngle(angle,mode,bias,detail);
  diff.root.updateMatrixWorld(true);
  return state;
}
const phase=o=>vector(1,0,0).transformDirection(o.matrixWorld);
const turn=(a,b,n)=>Math.atan2(a.clone().cross(b).dot(n),a.dot(b))/rad;

test('从实际网格读左右半轴与纵向输入转速，直行、左右转及台架三种约束均满足均速关系',()=>{
  assert.equal(differentialModes.length,6);
  const d=vehicle.track[1]/8000;
  const pairs=[[60,60],[60*(1-d),60*(1+d)],[60*(1+d),60*(1-d)],[0,120],[120,0],[-60,60]];
  for(const [mode,[l,r]] of pairs.entries()){
    const rate=(l+r)/2,expected=[rate,l,r,3*rate];
    const parts=[carrier,diff.leftAxle,diff.rightAxle,pinion.spin];
    for(const angle of [0,29.1,174,931.52]){
      const {rpm}=pose(angle,mode),before=parts.map(phase);
      const relative=upper.spin.rotation.z;
      [rpm.housing,rpm.left,rpm.right,rpm.pinion].forEach((v,i)=>near(v,expected[i]));
      pose(angle+1,mode);
      parts.forEach((o,i)=>near(-60*turn(before[i],phase(o),i===3?vector(1,0,0):vector(0,0,1)),expected[i]));
      near(60*(upper.spin.rotation.z-relative)/rad,(r-l)/2*20/14);
      near(rpm.planet,(r-l)/2*20/14);
    }
  }
});

test('切换工况保留每个物体的相位；随壳观察只去掉公转，直行时小齿轮不自转',()=>{
  const parts=[carrier,pinion.spin,left.spin,right.spin,upper.spin,lower.spin,diff.leftAxle,diff.rightAxle];
  let offsets,from=0;
  for(const to of [2,4,3,5,1,0]){
    const angle=217.13*(to+1);
    pose(angle,from,offsets);
    const before=parts.map(o=>o.matrixWorld.clone());
    offsets=shiftDifferential(angle,from,to,offsets);
    pose(angle,to,offsets);
    parts.forEach((o,i)=>o.matrixWorld.elements.forEach((v,k)=>near(v,before[i].elements[k])));
    const beta=lower.spin.rotation.z;
    pose(angle,to,offsets,true);near(carrier.rotation.z,0);near(lower.spin.rotation.z,beta);
    assert.ok(!pinion.visible&&!diff.casework.visible&&upper.visible&&right.visible);
    from=to;
  }
  pose(14,0,null,true);const start=parts.slice(2).map(o=>o.matrixWorld.clone());
  pose(173,0,null,true);parts.slice(2).forEach((o,i)=>assert.ok(o.matrixWorld.equals(start[i])));
  pose(0,0);assert.ok(pinion.visible&&diff.casework.visible);
});

// The generator of each tooth flank is a ray from the common cone apex.
// Project the *rendered* edges onto a plane normal to the common pitch ray.
// Straight edges project to straight edges. Checking every breakpoint of
// both linear contours bounds clearance over the whole working face width.
function clearance(a,b,ra,rb){
  const u=vector(0,0,1).transformDirection(a.spin.matrixWorld);
  const v=vector(0,0,1).transformDirection(b.spin.matrixWorld);
  near(u.dot(v),0);
  const tangent=u.clone().cross(v),slope=v.clone().multiplyScalar(rb).addScaledVector(u,-ra).normalize();
  const ray=u.clone().multiplyScalar(rb).addScaledVector(v,ra),radius=ray.length();ray.normalize();
  const p=new Vector3();
  function section(g){
    const pos=g.teeth.geometry.attributes.position,outline=[];
    // First row is the small end, second row the large end of the same flank.
    // The flanks may fold back in projection; sorting all vertices by x
    // would incorrectly join one flank to its neighbour.
    const n=pos.count/2;
    const edge=[];
    for(let i=0;i<n-1;i++){
      p.fromBufferAttribute(pos,n+i).transformDirection(g.teeth.matrixWorld);
      if(p.dot(ray)<.69){edge.push(null);continue;}
      const f=radius/p.dot(ray),x=p.dot(tangent)*f,y=p.dot(slope)*f;
      edge.push(Math.abs(x)<.033?{x,y}:null);
    }
    for(let i=0;i<edge.length;i++){
      const a=edge[i],b=edge[(i+1)%edge.length];
      if(a&&b)outline.push(a.x<=b.x?[a,b]:[b,a]);
    }
    return outline;
  }
  const A=section(a),B=section(b);
  function gap(first,other,s){
    let min=Infinity;
    for(const ends of first)for(const {x,y} of ends){
      if(Math.abs(x)>.026)continue;
      for(const [p,q] of other){
        if(x<p.x||x>q.x||p.x===q.x)continue;
        const k=(x-p.x)/(q.x-p.x);
        min=Math.min(min,s*(p.y+k*(q.y-p.y)-y));
      }
    }
    return min;
  }
  return Math.min(gap(A,B,1),gap(B,A,-1));
}

test('主减速副和四对差速锥齿轮在一个完整齿距内相互让齿；故意错半齿须能检出',t=>{
  const pairs=[[crown,pinion,54,18],...[left,right].flatMap(a=>[upper,lower].map(b=>[a,b,20,14]))];
  const measured=[];
  for(const [a,b,n,m] of pairs){
    const gap=()=>clearance(a,b,n*.0021,m*.0021)*1000;
    for(let i=0;i<=96;i++){
      pose(i*360/(n*96),3);
      const mm=gap();
      assert.ok(mm>.008&&mm<1.52,`${a.name}/${b.name} @${i}: ${mm} mm`);
      measured.push(mm);
    }
    b.spin.rotation.z+=Math.PI/m;diff.root.updateMatrixWorld(true);
    assert.ok(gap()<-1,'错齿未检出');
  }
  t.diagnostic(`${measured.length} 个装配位置，齿廓投影间隙 ${Math.min(...measured).toFixed(3)}–${Math.max(...measured).toFixed(3)} mm`);
});
