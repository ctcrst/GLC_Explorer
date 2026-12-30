import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,PerspectiveCamera,Raycaster} from 'three';
import {lugAngle} from '../src/wheel-end.mjs';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {macroPose,direction,fov} from '../src/show-camera.mjs';
import {pickAt} from '../src/show-stage.mjs';

const car=buildCoach(),rig=exhibition(car);
const pos=o=>o.getWorldPosition(new Vector3());
const box=o=>{o.updateWorldMatrix(true,true);return new Box3().setFromObject(o,true);};
const finish=(g,key)=>{let found;g.traverse(o=>{if(o.material?.name===key)found=o;});return found;};

test('外后视镜保持左右相对，壳体随所在前门移动，尾标随尾门抬起',()=>{
  rig.free({});
  const mirrors=['fl','fr'].map(k=>finish(car.leaves[k],'glassMirror'));
  const badge=finish(car.leaves.hatch,'letter');
  assert.ok(mirrors.every(Boolean)&&badge);
  const [a,b]=mirrors.map(box),old=box(badge);
  assert.ok(a.max.z<-.8&&b.min.z>.8&&a.max.z-a.min.z>.139);
  assert.ok(Math.abs(a.max.z+b.min.z)<1e-5&&b.max.z<1.109);
  assert.ok(old.min.z<-.46&&old.max.z>.46&&old.min.y>1);
  assert.ok(old.max.x<-2.14&&old.max.y<1.13);
  rig.free({fl:1,hatch:1});
  assert.ok(box(mirrors[0]).min.z<a.min.z-.034);
  assert.ok(box(mirrors[1]).equals(b));assert.ok(box(badge).min.y>1.7);
});

test('胎侧字面和盘帽相位标记在实际转动件上，不随固定的卡钳移动',()=>{
  rig.free({});
  for(const w of car.wheels){
    const side=finish(w.rubber,'emboss'),mark=finish(w.rotor,'index');
    assert.ok(side&&mark);
    const tyre=box(side),end=pos(w.base);
    assert.ok((tyre.getCenter(new Vector3()).z-end.z)*w.s>.119);
    const at=box(mark).getCenter(new Vector3()),anchor=box(w.caliper).getCenter(new Vector3());
    w.spin.rotation.z=1.4;
    assert.ok(box(mark).getCenter(new Vector3()).distanceTo(at)>.061);
    assert.ok(box(w.caliper).getCenter(new Vector3()).distanceTo(anchor)<1e-6);
    w.spin.rotation.z=0;
  }
});

test('车轮移开，五根螺栓随之移开，轮心孔与盘帽孔同轴且通透',()=>{
  rig.free({});car.root.updateMatrixWorld(true);
  for(const w of car.wheels)for(let i=0;i<5;i++){
    const a=lugAngle(i),aim=r=>w.base.localToWorld(new Vector3(r*Math.cos(a),r*Math.sin(a),w.s*.23));
    const ray=new Raycaster(aim(.051),new Vector3(0,0,-w.s),0,.195);
    const hits=(g,bolt=false)=>ray.intersectObject(g,true).filter(h=>(h.object.userData.part==='bolts')===bolt).length;
    assert.ok(hits(w.alloy,true)>0);
    assert.equal(hits(w.alloy),0);assert.equal(hits(w.rotor),0);
    ray.ray.origin.copy(aim(.064));assert.ok(hits(w.rotor)>0&&hits(w.alloy)>0);
  }
});

test('齿轮正视保留整圈；夹紧特写从盘外缘观察，两侧摩擦片与通风盘同时可见',()=>{
  for(const demo of ['gear','brake'])for(const aspect of [.84,2.14]){
    rig.motion(demo,0);car.root.updateMatrixWorld(true);
    const {target,az,el,distance}=macroPose(car,demo,aspect);
    const cam=new PerspectiveCamera(fov,aspect,.008,140);
    cam.position.copy(target).addScaledVector(direction(az,el),distance);cam.lookAt(target);cam.updateMatrixWorld();
    if(demo==='gear'){
      const v=new Vector3();let ymax=0,xmax=0;
      car.internals.gear.ring.traverseVisible(o=>{
        if(!o.isMesh)return;const a=o.geometry.attributes.position;
        for(let i=0;i<a.count;i++){
          v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(cam);
          ymax=Math.max(ymax,Math.abs(v.y));xmax=Math.max(xmax,Math.abs(v.x));
        }
      });
      assert.ok(Math.max(ymax,xmax)<.985,`${aspect}: ${xmax} × ${ymax}`);
    }else{
      const seen=new Set();
      for(let j=-13;j<=13;j++){
        const item=pickAt(car.root,cam,j/19,-.11);
        if(item?.part.id==='pads')seen.add(item.mesh.parent.name);
        if(item?.part.id==='disc')seen.add('disc');
      }
      assert.equal(seen.size,3,[...seen].join('/'));
    }
  }
});
