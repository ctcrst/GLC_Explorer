import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Raycaster,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {makeBay} from '../src/coach-engine.mjs';

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
test('多楔带在四个槽轮和两个背面滚轮上相切，六段圆弧和六条直线首尾闭合',async t=>{
  const {drivePath,pulleys}=await import('../src/poly-v.mjs');
  const {segments,at,length}=drivePath;
  assert.equal(segments.length,12);
  assert.deepEqual(pulleys.map(w=>w.id),['pulley','tensioner','pump','guideRoller','alternator','acpump']);
  near(segments.reduce((s,p)=>s+(p.sweep||0),0),-2*Math.PI);
  for(const [i,p] of segments.entries()){
    const end=p.point(1),next=segments[(i+1)%segments.length].point(0);
    for(const key of ['u','v','du','dv'])near(end[key],next[key]);
    if(i%2===0){
      const wheel=pulleys[i/2];
      assert.equal(Math.sign(p.sweep),[1,3].includes(i/2)?1:-1);
      const q=p.point(.27);near(Math.hypot(q.u-wheel.u,q.v-wheel.v),wheel.r);
      near(q.du*(q.u-wheel.u)+q.dv*(q.v-wheel.v),0);
    }
  }
  let clearance=Infinity;
  for(let i=0;i<1200;i++){
    const s=length*i/1200,q=at(s),r=at(s+.000001);
    near(Math.hypot(q.u-r.u,q.v-r.v),.000001,1e-11);
    near(q.u,at(s-length).u);near(q.v,at(s+length).v);
    for(const w of pulleys)clearance=Math.min(clearance,Math.hypot(q.u-w.u,q.v-w.v)-w.r);
  }
  assert.ok(clearance>-1e-8);
  t.diagnostic(`6 × 1200 包络检查，演示带节线长 ${(1000*length).toFixed(2)} mm`);
});

test('带边标记按弧长运动；读数与渲染出来的图轮角速度一致，张紧座和附件外壳静止',async()=>{
  const {drivePath,pulleys}=await import('../src/poly-v.mjs');
  const {createAccessory}=await import('../src/coach-accessory.mjs');
  const model=createAccessory(new Group(),coachMaterials()),down=new Vector3(0,1,0);
  const poses=()=>pulleys.map(w=>down.clone().applyQuaternion(model[w.id].quaternion));
  for(let angle=-15;angle<1440;angle+=7){
    model.setAngle(angle);const before=poses();
    const data=model.setAngle(angle+.12),after=poses();
    const distance=pulleys[0].r*(angle+.12)*Math.PI/180;
    const point=drivePath.at(distance),position=model.marks[0].position;
    near(position.y,point.v);near(position.z,-point.u);
    for(const [i,w] of pulleys.entries()){
      const angleStep=Math.atan2(before[i].clone().cross(after[i]).x,before[i].dot(after[i]));
      const rpm=-angleStep/(.12*Math.PI/180)*1800;
      near(data.rpm[w.id],rpm,1e-7);
      near(2*Math.PI*w.r*Math.abs(rpm)/60,data.speed);
      near(model[w.id+'Body'].rotation.x,0);
    }
  }
  const bay=makeBay(new Group(),coachMaterials());
  for(const w of pulleys){
    const bodies=bay.accessory.children.filter(m=>(m.userData.feature||m.userData.part)===w.id);
    assert.ok(bodies.length,w.id);
    const v=model[w.id].getWorldPosition(new Vector3());
    near(v.x,1.708);near(v.y,.463+w.v);near(v.z,-w.u);
  }
});

test('渲染网格上纵肋进入四只轮的六道槽，背面贴近两只光面轮；错半肋时能检出干涉',async t=>{
  const {drivePath,pulleys}=await import('../src/poly-v.mjs');
  const {createAccessory}=await import('../src/coach-accessory.mjs');
  const model=createAccessory(new Group(),coachMaterials());model.root.visible=true;
  let count=0,min=Infinity,max=0;
  function scan(i,frac,misaligned=false){
    const w=pulleys[i],point=drivePath.segments[2*i].point(frac);
    const n=new Vector3(0,point.v-w.v,w.u-point.u).normalize(),face=[],inner=[];
    let closest=Infinity;
    for(let j=-23;j<=23;j++){
      const p=new Vector3(1.708+j*.000425,.463+point.v,-point.u).addScaledVector(n,.012);
      const ray=new Raycaster(p,n.clone().negate(),0,.018);
      const a=ray.intersectObject(model[w.id],true)[0].distance;
      const b=ray.intersectObject(model.belt,true).at(-1).distance;
      closest=Math.min(closest,a-b);
      if(misaligned)continue;
      face.push(a);inner.push(b);count++;
      min=Math.min(min,a-b);max=Math.max(max,a-b);
      assert.ok(a>b&&a-b<.00075,`${w.id} / ${j}: ${a-b}`);
    }
    if(misaligned)return closest;
    assert.ok(closest<.00027);
    for(const profile of [face,inner]){
      if(w.sign>0)assert.ok(Math.max(...profile)-Math.min(...profile)<.00001);
      else for(let j=3;j<=43;j+=8){
        assert.ok(profile[j]>Math.max(profile[j-3],profile[j+3])+.0012,`${w.id} rib ${j}`);
      }
    }
  }
  for(const angle of [0,71]){
    model.setAngle(angle,1800,true);model.root.updateMatrixWorld(true);
    for(let i=0;i<pulleys.length;i++)for(const f of [.17,.5,.76])scan(i,f);
  }
  model.pulley.position.x=.0017;model.root.updateMatrixWorld(true);
  assert.ok(scan(0,.5,true)<-.001,'a half-pitch displacement must be caught');
  t.diagnostic(`${count} 道截面采样，渲染留隙 ${(min*1e3).toFixed(3)}–${(max*1e3).toFixed(3)} mm`);
});
