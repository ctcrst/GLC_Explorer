import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Raycaster,PerspectiveCamera,Box3,Triangle} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {wiperAt,wiperLink as w,windowAt} from '../src/closures.mjs';
import {direction,fov} from '../src/show-camera.mjs';

const car=buildCoach(),rig=exhibition(car);
const pose=(key,angle)=>{
  const data=rig.motion(key,angle,0,6,{installed:true});
  car.root.updateWorldMatrix(true,true);return data;
};
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
const screen=car.fixed.children.find(m=>m.userData.finish==='windshield');
const front=car.leaves.fr.children.find(m=>m.userData.feature==='sideGlass');
const opposite=car.leaves.fl.children.find(m=>m.userData.feature==='sideGlass');
const copy=o=>o.geometry.attributes.position.array.slice();
const unchanged=(o,a)=>assert.ok(copy(o).every((v,i)=>v===a[i]));

test('铰链开合扫过的空间留给支臂，不让固定导流盖板和风挡横穿其中',()=>{
  // Inner edges of the recess matter too: sampling mesh vertices alone
  // would miss an unbroken deck or seal spanning the whole slot.
  const hinge=car.leaves.hood.children.find(o=>o.userData.feature==='hoodHinge');
  const slot=[new Box3(),new Box3()],v=new Vector3();
  const attr=hinge.geometry.attributes.position;
  for(let i=0;i<=58;i++){
    rig.free({hood:i/58});hinge.updateWorldMatrix(true,false);
    for(let j=0;j<attr.count;j++){
      v.fromBufferAttribute(attr,j).applyMatrix4(hinge.matrixWorld);
      slot[+(v.z>0)].expandByPoint(v);
    }
  }
  rig.free({});car.root.updateWorldMatrix(true,true);
  for(const box of slot){assert.ok(!box.isEmpty());box.expandByScalar(.001);}
  const face=new Triangle();
  for(const o of car.fixed.children.filter(o=>['cowl','windscreen'].includes(o.userData.feature))){
    const {index,attributes}=o.geometry;
    for(let i=0;i<index.count;i+=3){
      face.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2));
      for(const p of [face.a,face.b,face.c])p.applyMatrix4(o.matrixWorld);
      for(const box of slot)assert.ok(!box.intersectsTriangle(face),`${o.userData.feature} / ${o.name}`);
    }
  }
});

test('机舱盖 0–58° 整段开启过程不扫过停放的刮臂与胶条',t=>{
  rig.free({});car.root.updateWorldMatrix(true,true);
  const hood=car.leaves.hood,skin=hood.children.find(o=>o.userData.finish==='paint');
  // Rasterise the rear edge of the actual closed panel at millimetre
  // intervals in hinge coordinates. The cover rotates only about Z.
  const edge=new Float32Array(2001).fill(Infinity);
  const points=skin.geometry.attributes.position,index=skin.geometry.index;
  const pixel=i=>Math.round(1000*points.getZ(i))+1000;
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1),u=pixel(a),v=pixel(b);
    for(let j=Math.min(u,v);j<=Math.max(u,v);j++){
      const x=points.getX(a)+(points.getX(b)-points.getX(a))*((j-u)/(v-u||1));
      edge[j]=Math.min(edge[j],x);
    }
  }
  const parked=[];
  for(const o of car.fixed.children.filter(o=>o.userData.part==='blade')){
    const attr=o.geometry.attributes.position;
    for(let i=0;i<attr.count;i++)parked.push(o.localToWorld(new Vector3().fromBufferAttribute(attr,i)));
  }
  let gap=Infinity;
  const q=new Vector3();
  for(let i=0;i<=116;i++){
    rig.free({hood:i/116});hood.updateWorldMatrix(true,false);
    const inv=hood.matrixWorld.clone().invert();
    for(const p of parked){
      q.copy(p).applyMatrix4(inv);const z=1000+Math.round(1000*q.z);
      gap=Math.min(gap,Math.min(edge[z-1],edge[z],edge[z+1])-q.x);
    }
  }
  rig.free({});t.diagnostic(`117 个开度，盖板局部纵向最小投影余量 ${(gap*1000).toFixed(2)} mm`);
  assert.ok(gap>.004&&gap<.06);
});

test('装车视图：同相位前窗与升降机构动作一致，不改另一扇门；离开后还原',()=>{
  rig.free({});const home=copy(front),other=copy(opposite);
  for(const angle of [0,37,90,144,180,247,298,360]){
    const m=pose('lifter',angle);near(m.drop,windowAt(angle).drop);
    assert.ok(car.fixed.visible&&car.leaves.fr.visible);unchanged(opposite,other);
    assert.equal(front.visible,m.open<.999);
    const positions=copy(front);
    rig.free({},'full',{fr:m.open});unchanged(front,positions);
    assert.equal(home.some((v,i)=>v!==positions[i]),m.open>0);
    rig.motion('lifter',angle);assert.ok(car.internals.lifter.root.visible);unchanged(front,home);
  }
});

test('装车视图：同步刮臂转角、刚性臂长、柔性胶条弧长、到前风挡网格的实测间隙',t=>{
  const {arms,normal,uphill}=car.wipers;
  const from=new Vector3(),to=new Vector3(),ray=new Raycaster(),gaps=[];
  const before=arms.map(a=>copy(a.edge));
  const trim=car.fixed.children.filter(o=>o.userData.feature==='windscreen'&&o!==screen);
  const length=(w.start+w.end)/2;
  for(let angle=0;angle<=360;angle+=5){
    const m=pose('wiper',angle);near(m.blade,wiperAt(angle).blade);
    assert.ok(car.fixed.visible&&screen.visible);
    for(const {arm,edge,segments} of arms){
      const root=arm.localToWorld(from.set(0,0,0));
      const end=arm.localToWorld(to.set(length,0,0)).sub(root);
      near(end.length(),length);near(Math.atan2(end.dot(uphill),end.z),m.blade,1e-5);
      const pos=edge.geometry.attributes.position,stride=pos.count/(segments+1);
      let total=0,prev;
      for(let j=0;j<=segments;j++){
        const p=edge.localToWorld(new Vector3().fromBufferAttribute(pos,j*stride));
        if(prev)total+=p.distanceTo(prev);prev=p;
        if(j%3===0){
          ray.set(p,normal.clone().negate());
          const hit=ray.intersectObject(screen,false)[0];
          assert.ok(hit,`刮片越出玻璃 ${angle}/${j}`);gaps.push(hit.distance);
          ray.ray.origin.addScaledVector(normal,.012);
          const frame=ray.intersectObjects(trim,false)[0];
          assert.ok(!frame||frame.distance>.012,`刃口穿过风挡装饰边 ${angle}/${j}`);
        }
      }
      near(total,w.end-w.start,.00012);
    }
  }
  const [min,max]=[Math.min(...gaps),Math.max(...gaps)];
  t.diagnostic(`${gaps.length} 条射线至实际风挡三角面，间隙 ${(min*1000).toFixed(3)}–${(max*1000).toFixed(3)} mm`);
  assert.ok(min>0&&max<.0015);
  pose('wiper',106);assert.ok(copy(arms[0].edge).some((v,i)=>v!==before[0][i]));
  rig.motion('wiper',106);assert.ok(car.internals.wiper.root.visible);
  rig.free({});arms.forEach((a,i)=>unchanged(a.edge,before[i]));
});

test('装车取景：横屏和窄屏下完整覆盖运动件，独立特写不受装车状态污染',async()=>{
  const {installedPose}=await import('../src/show-camera.mjs');
  for(const demo of ['lifter','wiper'])for(const aspect of [.78,1.62,2.55]){
    const {target,az,el,distance}=installedPose(demo,aspect);
    const cam=new PerspectiveCamera(fov,aspect,.008,140);
    cam.position.copy(target).addScaledVector(direction(az,el),distance);cam.lookAt(target);cam.updateMatrixWorld();
    let x=0,y=0;
    for(const angle of [0,50,96,125,176,180,260,320]){
      pose(demo,angle);
      const meshes=demo==='wiper'?car.fixed.children.filter(o=>o.userData.part==='blade'):[front];
      assert.ok(meshes.length>0);
      for(const mesh of meshes){
        const attr=mesh.geometry.attributes.position,v=new Vector3();
        for(let i=0;i<attr.count;i++){
          v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld).project(cam);
          x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y));
        }
      }
    }
    assert.ok(x<=.947&&y<=.91&&Math.max(x,y)>.54,`${demo} ${aspect}: ${x}, ${y}`);
  }
  rig.dispose();
});
