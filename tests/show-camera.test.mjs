import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3, Matrix4} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {sequence,exhibition} from '../src/coach-sequence.mjs';
import {fit, direction, poseBetween, fov, orbitFrame, macroPose} from '../src/show-camera.mjs';
import {resolveRoute} from '../src/learning.mjs';

test('车窗、尾门和双刮臂全程不移镜也不切边，跟随视角始终对准防转螺母',async()=>{
  const {demos}=await import('../src/show-ui.mjs');
  const car=buildCoach(),rig=exhibition(car);
  for(const demo of ['lifter','wiper','tail']){
    const {az,el}=demos[demo];
    const aspects=[.8,2.55];
    rig.motion(demo,demo==='tail'?180:0);
    const frames=aspects.map(aspect=>fit(car.root,az,el,aspect,.89,.837));
    for(const angle of [0,36,90,120,175.97,180,270,336,360]){
      rig.motion(demo,angle);car.root.updateWorldMatrix(true,true);
      aspects.forEach((aspect,i)=>check(car.root,az,el,aspect,`${demo} @ ${angle}°`,frames[i]));
      if(demo==='tail'){
        rig.motion(demo,angle,0,6,{detail:true});car.root.updateWorldMatrix(true,true);
        const nut=car.internals.tail.nut;
        for(const aspect of aspects){
          const frame=macroPose(car,demo,aspect,'nut');
          assert.ok(frame.target.distanceTo(nut.getWorldPosition(new Vector3()))<1e-9);
          check(nut,frame.az,frame.el,aspect,'nut',frame);
        }
      }
    }
  }
  rig.dispose();
});

test('首页直接打开三维整车，实拍、底盘和尺寸仍为独立深链',()=>{
  for(const h of ['','#home','#home/show'])assert.deepEqual(resolveRoute(h),{view:'home',id:'show'});
  for(const id of ['photo','model','dimensions'])assert.equal(resolveRoute('#home/'+id).id,id);
});

test('相机绕竖轴走最短路径，切换远近景不穿透旋转中心',()=>{
  const a={az:175,el:10,target:new Vector3(0,0,1),distance:12}, b={az:-175,el:-60,target:new Vector3(0,2,-1),distance:2};
  const mid=poseBetween(a,b,.5);
  assert.ok(direction(mid.az,mid.el).z<0);assert.ok(mid.distance>2&&mid.distance<12);
  assert.deepEqual(mid.target.toArray(),[0,1,0]);assert.deepEqual(a.target.toArray(),[0,0,1]);
  assert.ok(direction(90,0).distanceTo(new Vector3(1,0,0))<1e-7);
});

// Project the actual mesh vertices, independently of the framing support planes.
function check(root,az,el,aspect,label,frame){
  const {target,distance}=frame||fit(root,az,el,aspect);
  const cam=new PerspectiveCamera(fov,aspect,.008,140);
  cam.position.copy(target).addScaledVector(direction(az,el),distance);cam.lookAt(target);cam.updateMatrixWorld();
  const pv=new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),v=new Vector3(),m=new Matrix4();
  let x=0,y=0,far=-Infinity,near=Infinity;
  root.traverseVisible(o=>{
    if(!o.isMesh)return;
    m.multiplyMatrices(pv,o.matrixWorld);const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(m);
      x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y));far=Math.max(far,v.z);near=Math.min(near,v.z);
    }
  });
  assert.ok(x<=.95&&y<=.94&&(frame||Math.max(x,y)>.81)&&near>-1&&far<1,`${label} ${aspect} ${JSON.stringify({x,y,near,far})}`);
}
test('自动环绕的固定半径覆盖整圈，不因从窄端、车顶或后备厢起转而切边',()=>{
  const car=buildCoach(),rig=exhibition(car);
  for(const [el,aspect] of [[7.8,.87],[33,2.15],[-63,1.27]]){
    if(el>20)rig.explode(1);else rig.free({fl:1,rr:1,hatch:1});
    const frame=orbitFrame(car.root,90,el,aspect);
    for(let az=0;az<360;az+=30)check(car.root,az,el,aspect,'orbit',frame);
  }
  rig.dispose();
});
test('机械特写跟随总成坐标，沿倾斜的小齿轮轴看齿面，窄屏不会放得过大',()=>{
  const car=buildCoach(),rig=exhibition(car);
  for(const demo of ['engine','gear','drive','steer','boost','brake','fluid','susp','diff','timing','accessory','lifter','tail','wiper','nine']){
    rig.motion(demo,96);
    const p=macroPose(car,demo,2),narrow=macroPose(car,demo,.8);
    assert.ok(p.distance>0&&p.distance<fit(car.root,p.az,p.el,2).distance, demo);
    assert.ok(narrow.distance>p.distance&&narrow.target.equals(p.target));
    if(demo==='steer'){
      const pin=car.road.column.axis.parent;
      assert.ok(p.target.distanceTo(pin.getWorldPosition(new Vector3()))<.012);
      assert.ok(direction(p.az,p.el).dot(new Vector3(1,0,0).transformDirection(pin.matrixWorld))>.999);
    }
  }
  rig.dispose();
});
test('宽屏和手机取景：全车、六开、爆炸、所有分步／独立总成及各演示能完整入镜',()=>{
  const car=buildCoach(),rig=exhibition(car);
  for(const aspect of [.8,2.55]){
    rig.free({});check(car.root,47,10,aspect,'assembled');
    rig.free(Object.fromEntries(Object.keys(car.leaves).map(k=>[k,1])));check(car.root,-54,32,aspect,'six open');
    rig.explode(1);check(car.root,22,17,aspect,'exploded');
    for(const {i,az,el} of sequence.slice(1))for(const solo of [true,false]){
      rig.step(i,solo);check(car.root,az,el,aspect,`step ${i} solo=${solo}`);
    }
    for(const demo of ['engine','gear','drive','steer','boost','brake','fluid','susp','diff','timing','accessory','lifter','tail','wiper','nine']){
      rig.motion(demo,79);check(car.root,33,31,aspect,demo);
    }
  }
  rig.dispose();
});

test('动力特写：曲轴与两桥的中心视野不应被轮胎挡住',async()=>{
  const {Raycaster,Vector2}=await import('three');
  const car=buildCoach(),rig=exhibition(car);rig.motion('drive',0);car.root.updateWorldMatrix(true,true);
  const meshes=[];car.root.traverseVisible(o=>{if(o.isMesh&&o.material.opacity>.18)meshes.push(o);});
  for(const id of ['crank','converter','output','transfer','frontdiff','rear-shaft','reardiff']){
    const p=macroPose(car,'drive',1.69,id),cam=new PerspectiveCamera(fov,1.69,.008,140);
    cam.position.copy(p.target).addScaledVector(direction(p.az,p.el),p.distance);cam.lookAt(p.target);cam.updateMatrixWorld();
    const hits=[];
    for(const x of [-.32,0,.32])for(const y of [-.4,0,.4]){
      const ray=new Raycaster();ray.setFromCamera(new Vector2(x,y),cam);
      hits.push(ray.intersectObjects(meshes,false)[0]?.object.userData.part);
    }
    assert.ok(!hits.some(k=>['tread','rim','valve','runflat','sidewall'].includes(k)),id+': '+hits.join('/'));
    assert.ok(hits.includes(id==='output'?'vgs':id),id+': '+hits.join('/'));
  }
  rig.dispose();
});

test('逐缸特写对准所选缸心，并容纳上方两根凸轮轴和下止点活塞环',()=>{
  const car=buildCoach(),rig=exhibition(car);
  rig.motion('engine',180);
  const {train,root}=car.internals.motor;
  for(const aspect of [.8,1.45,2.1])for(let i=0;i<4;i++){
    const {az,el,distance,target}=macroPose(car,'engine',aspect,'',i+1);
    const local=root.worldToLocal(target.clone()),x=train.cylinders[i].x;
    assert.ok(Math.abs(local.x-x)<.0001);
    const cam=new PerspectiveCamera(fov,aspect,.006,50);
    cam.position.copy(target).addScaledVector(direction(az,el),distance);cam.lookAt(target);cam.updateMatrixWorld();
    for(const y of [.114,.37])for(const z of [-.039,.039]){
      const v=root.localToWorld(new Vector3(x,y,z)).project(cam);
      assert.ok(Math.abs(v.y)<.97&&Math.abs(v.x)<.2,`${aspect}/${i}: ${v.toArray()}`);
    }
  }
  rig.dispose();
});
