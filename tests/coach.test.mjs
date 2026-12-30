import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {vehicle} from '../src/vehicle.mjs';
import {tyreSize} from '../src/physics.mjs';

const vector=p=>new T.Vector3(...p);
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e, `${a} ≠ ${b}`);
const units=()=>import('../src/coach-shape.mjs');
const shell=async()=>{
  const {buildCoach}=await import('../src/coach.mjs');
  return buildCoach();
};

test('展车圆角件共享面内顶点，同时逐三角形保留圆角轮廓、法向和朝向',async()=>{
  const {RoundedBoxGeometry}=await import('three/addons/geometries/RoundedBoxGeometry.js');
  const {Pen}=await import('../src/coach-kit.mjs');
  for(const [size,r] of [[[.4,.5,.38],.03],[[.08,.012,.04],.02],[[.43,.033,.17],.0015]]){
    const p=new Pen(new T.Group(),{metal:new T.MeshStandardMaterial()});
    p.box('metal',[0,0,0],size,r);
    const g=p.join()[0].geometry,ref=new RoundedBoxGeometry(...size,2,r);
    assert.ok(g.attributes.position.count<ref.attributes.position.count*.3,'duplicate rounded vertices');
    const expanded=g.toNonIndexed();
    for(const key of ['position','normal'])assert.deepEqual(expanded.attributes[key].array,ref.attributes[key].array);
  }
});


test('分段装配可在中途退出；完成后和同步烘焙走同一套几何与总成顺序',async()=>{
  const {assembleCoach}=await import('../src/coach.mjs');
  assert.equal(typeof assembleCoach,'function');
  const partial=assembleCoach();
  assert.match(partial.next().value,/车身/);partial.next();partial.return();
  assert.equal(partial.next().done,true);
  const job=assembleCoach(),labels=[];
  let tick=job.next();
  while(!tick.done){labels.push(tick.value);tick=job.next();}
  for(const part of ['车身','机舱','车轮','底盘'])assert.ok(labels.some(name=>name.includes(part)),part);
  function layout({root,leaves,road}){
    const inventory=[];
    root.traverse(o=>{if(o.isMesh)inventory.push([o.userData.part,o.name,o.geometry.attributes.position.count]);});
    assert.ok(inventory.length>800);
    return [inventory,Object.keys(leaves),road.halves.length];
  }
  assert.deepEqual(layout(tick.value),layout(await shell()));
});


test('前后桥与四根半轴同轴；轮端、底盘、动力总成各个可选实体都可以追溯到图鉴',async()=>{
  const {partById}=await import('../src/catalog.mjs');
  const {hub,axle}=await units();
  const {root,road}=await shell();root.updateMatrixWorld(true);
  const ids=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;const key=o.userData.part;ids.add(key);
    assert.ok(partById.has(key),o.name+' : '+key);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
  });
  for(const key of ['converter','transfer','halfshaft','front-shaft','rear-shaft','cv','subfront','subrear','coil-spring','damper','rack','five','ex-manifold','catalyst','muffler'])assert.ok(ids.has(key),key);
  assert.equal(road.halves.length,4);
  for(let i=0;i<4;i++){
    const a=road.halves[i].position;near(a.x,i<2?axle:-axle);near(a.y,hub);
  }
});

test('舱盖支撑杆和尾门撑杆一端连车身、一端跟着开口件走；气缸盖不能穿出发动机罩',async()=>{
  const {setHinge}=await units();
  const {root,supports,updateSupports,leaves,bay}=await shell();
  assert.equal(supports.length,4);
  root.updateMatrixWorld(true);
  const tip=(mesh,y)=>mesh.localToWorld(vector([0,y,0]));
  for(let i=0;i<=12;i++){
    for(const k of ['hood','hatch'])setHinge(leaves[k],k,i/12);
    updateSupports();root.updateMatrixWorld(true);
    for(const {tube,rod,body,moving,leaf} of supports){
      near(tip(tube,-.5).distanceTo(body),0,.0001);
      near(tip(rod,.5).distanceTo(leaf.localToWorld(moving.clone())),0,.0001);
      assert.ok(tube.scale.y>0&&rod.scale.y>0);
    }
  }
  const b=new T.Box3().setFromObject(bay.cover,true);
  assert.ok(b.min.x>1&&b.max.x<1.801&&b.max.y<1.047);
  for(const k of ['cover','air','radiator','walls'])assert.ok(bay[k].children.length>1,k);
});

test('左舵、五座、安全带与行李舱固定在正确车内位置；拆卸时可逐层分开',async()=>{
  const {cabin,root}=await shell();root.updateMatrixWorld(true);
  const box=g=>new T.Box3().setFromObject(g,true);
  assert.ok(box(cabin.wheel).max.z<0&&box(cabin.wheel).min.x>.16);
  assert.equal(cabin.seats.length,5);
  for(const [i,seat] of cabin.seats.entries()){
    const b=box(seat);assert.ok(b.max.y>1.17&&b.max.y<1.54);
    assert.equal(b.getCenter(new T.Vector3()).x>-.46,i<2);
    assert.ok(b.min.z>-.78&&b.max.z<.78);
  }
  assert.ok(box(cabin.cargo).max.x<-.91&&box(cabin.cargo).min.x< -2.11);
  for(const k of ['dash','cargo','seating','floor'])assert.ok(cabin[k].children.length>1,k);
});

test('从舱内向下看，变速箱和纵轴在地毯下面，后弹簧与上支座在轮拱内',async()=>{
  const {root,cabin,road}=await shell();root.updateMatrixWorld(true);
  function covered(lining,parts,x,z){
    const ray=new T.Raycaster(vector([x,1.26,z]),vector([0,-1,0]));
    const top=ray.intersectObject(lining,true)[0];
    const mech=ray.intersectObjects(parts,true)[0];
    assert.ok(top&&mech&&top.point.y>mech.point.y+.001,`${x}/${z}: ${top?.point.y} vs ${mech?.point.y}`);
  }
  for(const x of [.19,.34,.52,.61,.76]){
    for(const z of [0,-.103,.103])covered(cabin.floor,[road.gearbox],x,z);
    covered(cabin.floor,[road.shafts[0]],x,-.268);
  }
  for(const s of [-1,1])for(const [x,z] of [[-1.53,.495],[-1.577,.445],[-1.35,.55]])covered(cabin.cargo,[road.suspension],x,s*z);
});

test('四个支承点、轮廓与胎面吻合；制动盘随轮旋转而卡钳不动',async()=>{
  const {axle,track,hub}=await units();
  const {root,wheels}=await shell();
  assert.equal(wheels.length,4);
  root.updateMatrixWorld(true);
  for(const [i,w] of wheels.entries()){
    const {base,spin,wheel,caliper,rotor}=w;
    near(base.position.x,i<2?axle:-axle);near(base.position.z,track[i>>1]*(i%2===0?-1:1));
    const b=new T.Box3().setFromObject(wheel,true);
    near(b.min.y,0,.001);near(b.max.y,hub*2,.001);near(b.max.z-b.min.z,.255,.004);
    const at=o=>o.localToWorld(vector([.251,0,0]));
    const a=at(caliper),c=at(rotor),d=at(wheel);
    spin.rotation.z=-Math.PI/2;root.updateMatrixWorld(true);
    near(at(caliper).distanceTo(a),0);near(at(rotor).distanceTo(c),.251*Math.SQRT2);
    near(at(wheel).distanceTo(d),.251*Math.SQRT2);
  }
});

test('两盖带内衬、后风窗和灯组，开启后留出真实的机舱与行李厢开口',async()=>{
  const {setHinge,nose,tail}=await units();
  const {root,leaves,fixed}=await shell();
  const bounds=g=>{root.updateMatrixWorld(true);return new T.Box3().setFromObject(g,true)};
  for(const id of ['hood','hatch']){
    const g=leaves[id],a=bounds(g);
    const finishes=new Set(g.children.map(o=>o.userData.finish));
    for(const key of id==='hood'?['paint','textile','jamb']:['paint','glazing','rearLed','hide'])assert.ok(finishes.has(key),id+':'+key);
    assert.ok(a.max.z>.58&&a.min.z<-.58);
    assert.ok(id==='hood'?a.max.x>2.14:a.min.x< -2.22);
    setHinge(g,id,1);const b=bounds(g);
    assert.ok(b.max.y>1.92,`${id} : ${b.max.y}`);
    setHinge(g,id,0);near(bounds(g).min.distanceTo(a.min),0);
  }
  const all=bounds(root);
  near(all.max.x,nose,.024);near(all.min.x,tail,.024);near(all.max.y,1.664,.023);
  const fixedFinishes=new Set(fixed.children.map(o=>o.userData.finish));
  for(const key of ['dayLed','projector','panorama','rearLed'])assert.ok(fixedFinishes.has(key),key);
});

test('车门玻璃、内衬、拉手与门板同动；窗弧、轮拱和车身曲面不依赖贴图',async()=>{
  const {root,leaves}=await shell();
  root.updateMatrixWorld(true);
  for(const id of ['fl','fr','rl','rr']){
    const finishes=new Set(),group=leaves[id];let positions=0;
    group.traverse(o=>{if(!o.isMesh)return;
      finishes.add(o.material.name);
      positions+=o.geometry.attributes.position.count;
      const a=o.geometry.attributes.position.array;
      assert.ok(a.every(Number.isFinite),o.name);
    });
    for(const key of ['paint','glazing','chrome','hide'])assert.ok(finishes.has(key),id+key);
    assert.ok(positions>1500,id);
    const box=new T.Box3().setFromObject(group,true);
    const size=box.getSize(new T.Vector3());
    assert.ok(size.y>1.12&&size.y<1.29&&size.x>.86&&size.x<1.25,id+size.toArray());
    assert.ok(Math.abs(box.getCenter(new T.Vector3()).z)>.72,id);
  }
});

test('整车外部与底盘使用相同的车长、轴距、轮距和轮径基准',async()=>{
  const {nose,tail,axle,hub,track}=await units();
  near((nose-tail)*1000,vehicle.dimensions[0]);near(axle*2000,vehicle.wheelbase);
  near(hub*2000,tyreSize().diameter);
  for(let i=0;i<2;i++)near(track[i]*2000,vehicle.track[i]);
});

test('四门两盖绕各自铰链，不是整体平移；打开方向正确且能精确回位',async()=>{
  const {panels,setHinge}=await units();
  assert.equal(Object.keys(panels).length,6);
  for(const [name,{pivot,side}] of Object.entries(panels)){
    const group=new T.Group();const axis=vector(pivot);
    const far=axis.clone().add(vector(side?[-.77,0,side*.03]:name==='hood'?[1.22,-.2,0]:[-.46,-.9,0]));
    const before=far.clone().sub(axis);
    let previous=-1;
    for(let i=0;i<=40;i++){
      setHinge(group,name,i/40);group.updateMatrixWorld(true);
      const at=before.clone().applyMatrix4(group.matrixWorld);
      near(group.position.distanceTo(axis),0);near(at.distanceTo(axis),before.length());
      const opening=side?side*(at.z-far.z):at.y-far.y;
      assert.ok(opening>=previous-1e-6,`${name} at ${i}`);previous=opening;
    }
    assert.ok(previous>(side?.57:.77),name);
    setHinge(group,name,0);group.updateMatrixWorld(true);
    near(before.clone().applyMatrix4(group.matrixWorld).distanceTo(far),0);
  }
});

test('驱动桥、分动器与油底壳：凸台上的六角头能从维护面命中，不埋在铸件里',async()=>{
  const {hub,axle}=await units();
  const {road,root}=await shell();root.updateMatrixWorld(true);
  const bolt=(node,point,dir)=>{
    const hit=new T.Raycaster(vector(point),vector(dir)).intersectObject(node,true)[0];
    assert.equal(hit?.object.userData.finish,'machined',`${node.name} @ ${point} → ${hit?.object.name}`);
  };
  for(const s of [-1,1]){
    for(let j=0;j<7;j++)bolt(road.gearbox,[.31+j*.08,0,.151*s],[0,1,0]);
    for(const z of [-.268,0])for(const t of [3,4,5]){
      const a=t*Math.PI/4;
      bolt(road.transfer,[s*.35,.369+.075*Math.cos(a),z+.075*Math.sin(a)],[-s,0,0]);
    }
    for(let i=0;i<2;i++)for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      bolt(road.diffs[i],[axle*(i?-1:1)+.064*Math.cos(a),hub+.064*Math.sin(a),s],[0,0,-s]);
    }
  }
});

test('钟形壳包住变矩器并保持静止，演示动力时移开，回到整车后能单独取下',async()=>{
  const {exhibition}=await import('../src/coach-sequence.mjs');
  const car=await shell(),rig=exhibition(car),{gearbox,converter}=car.road;
  const cover=gearbox.children.filter(o=>o.userData.feature==='bell');
  assert.ok(cover.length>=3);
  const housingHit=()=>new T.Raycaster(vector([.99,.463,1]),vector([0,0,-1])).intersectObjects(cover)[0];
  car.root.updateMatrixWorld(true);assert.ok(housingHit().point.z>.222);
  for(const step of [0,90,180,270]){
    rig.motion('drive',step);near(gearbox.rotation.x,0);
    assert.ok(cover.every(o=>!o.visible)&&converter.visible);
  }
  rig.free({});assert.ok(cover.every(o=>o.visible));
  rig.bench('car',{bell:1});assert.ok(cover.every(o=>!o.visible)&&converter.visible);
});

test('发动机护板避开钟形壳，前沿向上收进保险杠下唇，底部紧固件可以看到',async()=>{
  const {root}=await shell();root.updateMatrixWorld(true);
  const group=name=>{const set=[];root.traverse(o=>{if(o.isMesh&&o.userData.feature===name)set.push(o);});return set;};
  const tray=group('undertray'),housing=group('bell'),lip=group('frontBumper');
  const up=(x,z,meshes)=>new T.Raycaster(vector([x,0,z]),vector([0,1,0])).intersectObjects(meshes);
  for(const x of [.939,.96,1,1.032,1.08,1.116])for(const z of [-.08,0,.08]){
    const face=up(x,z,tray),cover=up(x,z,housing)[0];
    assert.ok(face.length>=2&&cover);
    assert.ok(cover.point.y-face.at(-1).point.y>.008,`${x}, ${z} : 变矩器罩与护板相穿`);
  }
  for(const z of [0,-.53,.53]){
    const front=up(2.026,z,tray);
    assert.ok(front[0].point.y>.2&&front.at(-1).point.y<up(2.026,z,lip)[0].point.y);
  }
  for(const s of [-1,1])for(const x of [1.077,1.512,1.951]){
    const head=up(x,.562*s,tray)[0];assert.equal(head.object.userData.finish,'alloy');
    assert.ok(head.point.y>.17);
  }
});

test('轮辐正面有切削面与内凹面，五个孔眼贯通，轮辐背面扫过卡钳时仍保有间隙',async()=>{
  const {wheels}=await shell();
  const {lugAngle}=await import('../src/wheel-end.mjs');
  for(const w of [wheels[1],wheels[3]]){
    const mesh=w.alloy.children.filter(o=>o.userData.part==='spokes');
    w.base.updateWorldMatrix(true,true);
    // Work in the wheel frame, before the two corners are mirrored.
    const ray=(a,r)=>new T.Raycaster(w.base.localToWorld(vector([Math.cos(a)*r,Math.sin(a)*r,.2])),vector([0,0,-1])).intersectObjects(mesh);
    for(let i=0;i<5;i++){
      assert.equal(ray(lugAngle(i),.051).length,0);
      for(const s of [-1,1]){
        const at=k=>ray(lugAngle(i)+Math.PI/5+s*k,.202)[0];
        const rim=at(.276),valley=at(.122);
        assert.equal(rim.object.userData.finish,'machined');assert.equal(valley.object.userData.finish,'piano');
        assert.ok(valley.distance>rim.distance+.004);
      }
    }
    const outer=new T.Box3().setFromObject(w.caliper,true).max.z-w.base.position.z;
    for(const o of mesh){
      const p=o.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const r=Math.hypot(p.getX(j),p.getY(j));
        if(r>=.093&&r<=.196)assert.ok(p.getZ(j)>outer+.002);
      }
    }
  }
});

test('上沿遮蔽带随风挡一同取下，并在驾驶席视线处留出透明区域',async()=>{
  const {exhibition}=await import('../src/coach-sequence.mjs');
  const {screen}=await import('../src/coach-crown.mjs');
  const car=await shell(),rig=exhibition(car);
  const at=(u,v)=>{
    const dir=vector([.48,1,0]).normalize();
    const ray=new T.Raycaster(vector(screen(u,v)).addScaledVector(dir,.09),dir.negate(),0,.1);
    return ray.intersectObject(car.root).filter(x=>x.object.visible&&x.object.userData.feature==='windscreen');
  };
  car.root.updateMatrixWorld(true);
  assert.equal(at(-.08,.89)[0].object.userData.finish,'frit');
  assert.equal(at(-.43,.43)[0].object.userData.finish,'windshield');
  rig.bench('car',{windscreen:1});assert.equal(at(-.08,.89).length,0);
});

test('下折线在两扇门上连续、向后抬高；窗下腰线和折线间有收腰的曲面',async()=>{
  const {side}=await import('../src/coach-sides.mjs');
  const ridge=x=>{
    const width=y=>side(x,y,1)[2];
    let best=.411;
    for(let j=0;j<=214;j++)if(width(.411+j*.001)>width(best))best=.411+j*.001;
    assert.ok(width(best)>width(best+.067)+.005);
    assert.ok(width(best)>width(best-.067)+.009);
    return best;
  };
  const rear=ridge(-.86),front=ridge(.62);
  assert.ok(rear>front+.055&&rear<front+.09,[rear,front].join(','));
  assert.ok(Math.abs(ridge(-.29)-ridge(-.28))<.004);
});
