import {test} from 'node:test';
import assert from 'node:assert/strict';
import {strokeAt, gearAt, splitTorque, tyreSize, turnGeometry, stop, bounce} from '../src/physics.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);

test('四缸四冲程：720° 周期、1-3-4-2 做功、活塞不穿缸盖、连杆长度保持',()=>{
  const seq=[];
  for(let a=0;a<720;a++){
    const states=[1,2,3,4].map(i=>strokeAt(a,i));
    assert.equal(new Set(states.map(s=>s.phase)).size,4);
    close(states[0].travel,states[3].travel);
    close(states[1].travel,states[2].travel);
    states.forEach((s,i)=>{
      if(s.angle===360) seq.push(i+1);
      assert.ok(s.travel>=-1e-9 && s.travel<=92.00001);
      close(Math.hypot(s.x,s.travel-s.y),s.length);
      close(strokeAt(a+720,i+1).angle,s.angle);
    });
  }
  assert.deepEqual(seq,[4,2,1,3]); // 0° = 1 缸进气上止点
  close(strokeAt(180,1).travel,92);
  close(strokeAt(0,1).travel,0);
  assert.equal(strokeAt(540,1).phase,3);
});

test('725.011 示例每挡接合三个元件，6 挡直接，其后超速；轴速比方向正确',()=>{
  for(let i=1;i<=9;i++){
    const g=gearAt(i,2000);
    assert.equal(new Set(g.active).size,3);
    assert.ok(g.active.every(x=>['B08','B05','B06','K81','K38','K27'].includes(x)));
    close(g.output*g.ratio,2000);
    if(i>1) assert.ok(g.ratio<gearAt(i-1,2000).ratio);
  }
  assert.deepEqual(gearAt(1,2000).active,['B05','B06','K38']);
  assert.deepEqual(gearAt(9,2000).active,['B08','B05','K27']);
  close(gearAt(6,2345).output,2345);
  close(gearAt(9,601).output,1000);
});

test('基本转矩分配守恒；理想转弯内轮角更大、路程更短；量纲 mm / m 明确',()=>{
  assert.deepEqual(splitTorque(800),[360,440]);
  const t=turnGeometry(6);
  assert.ok(t.inner>t.outer && t.innerDistance<t.outerDistance);
  close(1/Math.tan(t.outer*Math.PI/180)-1/Math.tan(t.inner*Math.PI/180),1617/2873);
  close(t.outerDistance-t.innerDistance,1.613*Math.PI/2);
});

test('轮胎名义几何；制动反应距离随速度、动能与理想制动距离随速度平方变化',()=>{
  const t=tyreSize();
  close(t.wall,114.75); close(t.rim,508); close(t.diameter,737.5);
  close(t.circumference,737.5*Math.PI);
  const a=stop(36,1800,.8,1),b=stop(72,1800,.8,1);
  close(a.reaction,10); close(a.energy,90000); close(b.energy,4*a.energy);
  close(b.braking,4*a.braking); close(b.total,b.reaction+b.braking);
  close(stop(36,1800,.4,1).braking,2*a.braking);
});

test('简化自由衰减振动从相同初始位移、零初速释放，临界阻尼不过零',()=>{
  for(const z of [0,.2,.5,1]){
    close(bounce(0,z),1); assert.ok(Math.abs(bounce(.00001,z)-1)<1e-6);
  }
  for(let i=0;i<=100;i++) assert.ok(bounce(i/20,1)>=0);
  assert.ok(bounce(.4,.1)<0 && Math.abs(bounce(4,.5))<.001);
});
