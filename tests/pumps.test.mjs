import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {partById} from '../src/catalog.mjs';
import {createOil,blade} from '../src/coach-oil.mjs';
import {fuelAt,oilAt,vanePump} from '../src/circuits.mjs';

const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const materials=coachMaterials();
const box=o=>{o.updateWorldMatrix(true,true);return new Box3().setFromObject(o,true);};
const vertices=(o,f)=>{
  const p=new Vector3();o.updateMatrix();
  for(const mesh of o.children){
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++)f(p.fromBufferAttribute(a,i).applyMatrix4(o.matrix));
  }
};
function checkParts(d){
  assert.equal(d.parts.length,d.root.children.length);
  for(const {key,name,role,body,part} of d.parts){
    assert.ok(partById.has(part)&&name&&role&&body.children.length,key);
    assert.equal(body,d[key]);assert.ok(body.children.every(m=>m.userData.part===part));
    assert.ok(Number.isFinite(box(body).getSize(new Vector3()).length()),name);
  }
}

test('泵腔染色在柱塞顶面和腔顶之间，切换进、回、压油，拆装时不把油当零件',async()=>{
  const {createFuel}=await import('../src/coach-fuel.mjs');
  const d=createFuel(new Group(),materials),s=d.root.scale.x;
  for(const [a,color] of [[0,'teal'],[31,'amber'],[130,'red'],[254,'teal']]){
    d.setAngle(a,35);const film=d.column;
    assert.ok(film?.visible);assert.equal(film.material,materials[color]);
    const b=box(film);near((b.min.y-box(d.plunger).max.y)/s,0,.1);
    near((b.max.y-1)/s,28.8,.01);
  }
  d.setAngle(0,35,true);assert.ok(!d.column.visible);
});

test('泵轴的六角传动段与转子内孔方向一致；静止阀盖避让两侧的调节机构',()=>{
  const d=createOil(new Group(),materials);
  for(const a of [0,90,227,305,360]){
    d.setAngle(a,5.5);let corners=0;
    vertices(d.driver,({x,y,z})=>{
      if(z>6||Math.hypot(x,y)<4)return;
      for(let j=0;j<6;j++){
        const normal=d.rotor.rotation.z+Math.PI*(2*j+1)/6;
        assert.ok(x*Math.cos(normal)+y*Math.sin(normal)<4.15*Math.cos(Math.PI/6)-.05,'轴端穿出转子孔');
      }
      corners++;
    });assert.ok(corners>=12);
  }
  for(const key of ['stop','pilot'])vertices(d[key],p=>assert.ok(p.z> -8,'突出泵盖端面 '+key));
});

test('燃油泵：每度检查偏心轮与杯形挺柱贴合，弹簧压缩，柱塞升程不受计量影响',async()=>{
  const {createFuel}=await import('../src/coach-fuel.mjs');
  const d=createFuel(new Group(),materials),s=d.root.scale.x;checkParts(d);
  const base=box(d.plunger).max.y,seat=box(d.barrel).min.y;
  let least=Infinity,largest=0;
  for(let a=0;a<=360;a++){
    const q=d.setAngle(a,35),rise=3-3*Math.cos(a*Math.PI/180);
    const cam=box(d.cam),cup=box(d.cup),spring=box(d.spring),rod=box(d.plunger);
    const gap=(cup.min.y-cam.max.y)/s;
    least=Math.min(least,gap);largest=Math.max(largest,gap);
    assert.ok(gap>.002&&gap<.055,'凸轮与挺柱 '+gap);
    near((rod.max.y-base)/s,rise,.001);near(q.lift,rise/6);
    near((rod.min.y-cup.max.y)/s,0,.05);
    near((spring.min.y-cup.max.y)/s,0,.05);
    near((spring.max.y-seat)/s,0,.05);
    near(d.cam.rotation.z,a*Math.PI/180);
    const y=d.plunger.position.y;d.setAngle(a,100);near(d.plunger.position.y,y);
  }
  console.log('361 个相位：挺柱最小、最大示意间隙',least.toFixed(3),largest.toFixed(3),'mm');
});

test('燃油计量：下行充油和上行回油时进阀打开，其余有效上行才开出口；360° 保留累计值',async()=>{
  const {createFuel}=await import('../src/coach-fuel.mjs');
  const d=createFuel(new Group(),materials),s=d.root.scale.x;
  for(const cutoff of [0,20,35,50,85,100]){
    for(let angle=0;angle<=360;angle++){
      const q=d.setAngle(angle,cutoff),ref=fuelAt(angle,cutoff);
      assert.deepEqual(q,ref);assert.ok(!(q.outlet&&q.inlet));
      assert.equal(d.needle.position.x>1,q.inlet);
      assert.equal(d.check.position.x>1,q.outlet);
      if(angle%15===0){
        const spring=box(d.checkSpring);
        near((spring.min.x-box(d.check).max.x)/s,0,.05);
        near((spring.max.x-box(d.fitting).min.x)/s,0,.05);
      }
    }
    near(d.setAngle(720,cutoff).delivered,1-cutoff/100);
    near(d.setAngle(0,cutoff).delivered,0);
    assert.deepEqual(d.setAngle(799,cutoff),fuelAt(79,cutoff));
  }
});

test('叶片泵：8 片逐度滑动，圆头中心沿槽轴，外端贴近偏心环而不离槽',()=>{
  const d=createOil(new Group(),materials),{radius,hub,count}=vanePump;
  checkParts(d);let checked=0,maxGap=0,leastIn=Infinity;
  for(let e=0;e<=6;e+=.5){
    for(let a=0;a<=360;a++){
      const q=d.setAngle(a,e),ref=oilAt(a,e,1500);
      near(q.volume,ref.volume);near(q.displacement,ref.displacement);
      near(d.collar.position.x,e);near(d.driver.rotation.z,d.rotor.rotation.z);
      near(d.rotor.rotation.z,-a*Math.PI/180);
      for(let j=0;j<count;j++){
        const part=d['blade'+j],{x,y}=part.position,t=-Math.PI/180*(a+(j-.5)*360/count);
        near(x*Math.sin(t)-y*Math.cos(t),0);near(part.rotation.z,t);
        const distance=Math.hypot(x-e,y)+blade.tip;
        near(distance,radius-blade.gap);
        const bottom=Math.hypot(x,y)-blade.length;
        assert.ok(bottom>blade.slotRoot+.06&&bottom<hub-1,`blade ${j} at ${a}°`);
        leastIn=Math.min(leastIn,hub-bottom);
        if(j===0&&e%1===0){
          let outer=0;
          vertices(part,p=>{
            assert.ok(Math.abs(p.y*Math.cos(t)-p.x*Math.sin(t))<blade.halfSlot-.02);
            assert.ok(Math.abs(p.z)<vanePump.width/2);
            outer=Math.max(outer,Math.hypot(p.x-e,p.y));
          });
          const gap=radius-outer;assert.ok(gap>.008&&gap<.04,`tip ${gap}`);maxGap=Math.max(maxGap,gap);
        }
        checked++;
      }
    }
  }
  console.log(checked,'个叶片位姿，槽内最小保留长度',leastIn.toFixed(2),'mm；标记片顶点最大径向间隙',maxGap.toFixed(3),'mm');
});

test('机油泵调节环：预紧弹簧改变长度，端部跟随抵座，油侧推杆与环一起移动',()=>{
  const d=createOil(new Group(),materials),s=d.root.scale.x;
  for(const e of [0,6,3,4.5,0,2,5,1]){
    d.setAngle(45,e);
    const c=box(d.collar),spring=box(d.controlSpring),piston=box(d.ram),support=box(d.stop);
    near((spring.min.x-support.max.x)/s,0,.06);
    near((c.min.x-spring.max.x)/s,0,.06);
    near((piston.min.x-c.max.x)/s,0,.06);
    assert.ok((spring.max.x-spring.min.x)/s>15);
  }
});
