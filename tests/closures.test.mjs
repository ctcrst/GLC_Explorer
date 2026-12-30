import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {panels,setHinge} from '../src/coach-shape.mjs';

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);

test('升降器夹座实孔与拉索同轴，随升程抽检孔壁和索的径向配合',async t=>{
  const {createLifter}=await import('../src/coach-closures.mjs');
  const {coachMaterials}=await import('../src/coach-paint.mjs');
  const {windowLift:w}=await import('../src/closures.mjs');
  const {Raycaster}=await import('three');
  const a=createLifter(new Group(),coachMaterials());a.root.visible=true;
  const ray=new Raycaster(),gaps=[];
  for(const phase of [0,97,180,255]){
    a.setAngle(phase);a.root.updateMatrixWorld(true);
    for(const side of [-1,1]){
      const slide=side<0?a.slideL:a.slideR;
      near(slide.position.x,side*(w.span+w.roller));
      for(const offset of [-.0154,.0007,.0148])for(let i=0;i<12;i++){
        const angle=(i+.37)*Math.PI/6;
        ray.set(slide.localToWorld(new Vector3(0,offset,-side*.022)),new Vector3(Math.cos(angle),0,Math.sin(angle)));
        const grip=ray.intersectObject(slide)[0],strand=ray.intersectObject(a.cable)[0];
        assert.ok(grip&&strand);gaps.push(grip.distance-strand.distance);
      }
    }
  }
  const min=Math.min(...gaps),max=Math.max(...gaps);
  t.diagnostic(`${gaps.length} 条射线，示意配合间隙 ${(min*1000).toFixed(3)}–${(max*1000).toFixed(3)} mm`);
  assert.ok(min>.00002&&max<.00025);
});

test('双轨两夹座同向，升降变向时卷筒与四个绳轮的节线位移相等',async()=>{
  const {windowAt,windowLift:w}=await import('../src/closures.mjs');
  for(let i=0;i<=720;i++){
    const a=windowAt(i),b=windowAt(i+.01),dy=b.y-a.y;
    assert.ok(Math.abs(a.y)<w.halfHeight-.034);
    near(-(b.drum-a.drum)*w.radius,dy);
    near((b.right-a.right)*w.roller,dy);near((b.left-a.left)*w.roller,-dy);
    near(a.y,windowAt(720-i).y);
    if(i%180)assert.equal(Math.sign(dy),i%360<180?-1:1);
  }
  near(windowAt(0).y-windowAt(180).y,.4);
});

test('尾门两球心距来自整车铰链姿态；丝杠每转一个导程，关闭时准确复位',async t=>{
  const {tailAt,spindle,hatchAnchors}=await import('../src/closures.mjs');
  const gate=new Group(),pivot=new Vector3(...panels.hatch.pivot);
  let last=0;
  for(let i=0;i<=360;i++){
    const m=tailAt(i);setHinge(gate,'hatch',m.open);gate.updateMatrix();
    near(m.extension,-m.turns*spindle.lead);
    for(const side of [-1,1]){
      const [fixed,tip]=hatchAnchors(side);
      const end=new Vector3(...tip).sub(pivot).applyMatrix4(gate.matrix);
      near(end.distanceTo(new Vector3(...fixed)),m.length);
      near(m.tip[0],end.x);near(m.tip[1],end.y);
    }
    if(i)assert.equal(Math.sign(m.length-last),i>180?-1:1);
    last=m.length;
  }
  near(tailAt(360).turns,0);near(tailAt(180).tilt,84);
  t.diagnostic(`球心距 ${(1000*tailAt(0).length).toFixed(1)} → ${(1000*tailAt(180).length).toFixed(1)} mm（教学锚点）`);
});

test('雨刮整圈没有跳支或拉伸：三根活动杆保持定长，两摇臂同相，输出只换向两次',async t=>{
  const {wiperAt,wiperLink:w}=await import('../src/closures.mjs');
  let last=wiperAt(-.5),velocity=-1,reversals=0,peak=0;
  for(let i=0;i<=1440;i++){
    const p=wiperAt(i*.25);
    near(dist(w.motor,p.crank),w.crank);near(dist(p.crank,p.pin),w.link);
    near(dist(w.left,p.pin),w.arm);near(dist(w.right,p.far),w.arm);
    near(dist(p.pin,p.far),dist(w.left,w.right));near(p.pin[1],p.far[1]);
    assert.ok(p.sweep>=-1e-7&&p.sweep<84);peak=Math.max(peak,p.sweep);
    // The instantaneous output/input ratio is signed. At a dead centre
    // the input keeps turning while both rockers momentarily stop.
    near(p.ratio,(wiperAt(i*.25+.001).sweep-wiperAt(i*.25-.001).sweep)/.002,1e-7);
    const d=p.sweep-last.sweep;
    if(i){assert.ok(Math.abs(d)<.31);if(d*velocity<0)reversals++;velocity=d;}
    last=p;
  }
  near(last.sweep,0);near(peak,w.maxSweep,1e-4);near(wiperAt(0).ratio,0);assert.equal(reversals,2);assert.ok(peak>82);
  t.diagnostic(`1441 个相位；示例扫角 ${peak.toFixed(2)}°`);
});

test('取件坐标与实际动画一致：两夹具与玻璃等位移，雨刮曲柄、传动杆和两侧摇臂的销轴始终共线',async()=>{
  const {createLifter,createWiper}=await import('../src/coach-closures.mjs');
  const {coachMaterials}=await import('../src/coach-paint.mjs');
  const {windowAt,wiperAt,wiperLink:w}=await import('../src/closures.mjs');
  const g=new Group(),m=coachMaterials(),a=createLifter(g,m),b=createWiper(g,m);
  function at(o,p,x=0){
    const v=new Vector3(x,0,0).applyQuaternion(o.quaternion).add(o.position);
    near(v.x,p[0]);near(v.y,p[1]);
  }
  for(let i=0;i<=360;i+=3){
    const y=windowAt(i).y,t=wiperAt(i);
    a.setAngle(i);b.setAngle(i);
    for(const k of ['slideL','slideR','pane'])near(a[k].position.y,y);
    near(a.drum.rotation.z,windowAt(i).drum);
    for(const side of ['L','R']){
      near(a['upper'+side].rotation.z,windowAt(i)[side==='L'?'left':'right']);
      near(a['lower'+side].rotation.z,a['upper'+side].rotation.z);
      near(b['arm'+side].rotation.z,t.blade);near(b['blade'+side].rotation.z,t.blade);
    }
    at(b.crank,t.crank,w.crank);at(b.link,t.crank);at(b.link,t.pin,w.link);
    at(b.rockL,t.pin,w.arm);at(b.rockR,t.far,w.arm);
    at(b.bridge,t.pin);at(b.bridge,t.far,w.right[0]-w.left[0]);
  }
});

test('尾门剖面：螺母与套筒作平移，螺纹轴转动。沿径向实测间隙，错开半圈应穿透',async t=>{
  const {createTail}=await import('../src/coach-closures.mjs');
  const {coachMaterials}=await import('../src/coach-paint.mjs');
  const {tailAt,spindle}=await import('../src/closures.mjs');
  const {Raycaster}=await import('three');
  const a=createTail(new Group(),coachMaterials());a.root.visible=true;
  const ray=new Raycaster(),gap=[];
  // A radial ray has constant x in both local frames. Restrict triangle
  // traversal to the axial band of the nut, using the actual mesh indices.
  const bands=a.screw.children.map(({geometry:g})=>[g,g.index.array.slice()]);
  for(const i of [0,13,45,90,131,180,298,360]){
    const p=tailAt(i);a.setAngle(i);a.root.updateMatrixWorld(true);
    near(a.screw.rotation.x,p.spin);near(a.nut.rotation.x,0);near(a.tip.position.x,p.length);
    near(a.nut.position.x,spindle.nut+p.extension);near(a.sleeve.position.x,p.extension);
    for(const [g,idx] of bands){
      const keep=[],x=k=>g.attributes.position.getX(idx[k])-a.nut.position.x;
      for(let k=0;k<idx.length;k+=3){
        const t=x(k),u=x(k+1),v=x(k+2);
        if(Math.min(t,u,v)<=.008&&Math.max(t,u,v)>=-.008)keep.push(idx[k],idx[k+1],idx[k+2]);
      }
      g.setIndex(keep);
    }
    for(const shifted of [false,true]){
      if(shifted){a.screw.rotation.x+=Math.PI;a.root.updateMatrixWorld(true);}
      const sample=[];
      for(let j=0;j<9;j++)for(const phi of [3.65,4.16,5.02,5.93]){
        ray.set(a.root.localToWorld(new Vector3(a.nut.position.x+(j-4)*.00171,0,0)),new Vector3(0,Math.cos(phi),Math.sin(phi)));
        const shaft=ray.intersectObject(a.screw,true)[0],nut=ray.intersectObject(a.nut,true)[0];
        assert.ok(shaft&&nut);sample.push(nut.distance-shaft.distance);
      }
      if(shifted)assert.ok(Math.min(...sample)<-.0007);
      else gap.push(...sample);
    }
  }
  const [min,max]=[Math.min(...gap),Math.max(...gap)];
  t.diagnostic(`${gap.length} 对螺纹采样，演示径向间隙 ${(min*1000).toFixed(3)}–${(max*1000).toFixed(3)} mm`);
  assert.ok(min>.00012&&max<.00092);
});
