import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {createConverter,couplingModes,shiftFluid} from '../src/coach-fluid.mjs';
import {metricLabels,motionBody,demos,updateMeters} from '../src/show-ui.mjs';

const c=createConverter(new Group(),coachMaterials());
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const box=o=>new Box3().setFromObject(o,true);
const rotors=[c.pump,c.stator,c.runner,c.shaft,...c.pack];
const state=()=>rotors.map(o=>o.rotation.x);

test('液力传动：静止起步、增矩、耦合与锁止 · 比较实际角增量、表显与导轮方向',()=>{
  assert.equal(couplingModes.length,4);
  const inputs=[0,.54,.89,1];
  for(const [i,ratio] of inputs.entries()){
    c.setAngle(128,i);const before=state();
    const data=c.setAngle(218,i),rates=state().map((a,k)=>(a-before[k])*2/Math.PI);
    const [pump,stator,runner,shaft,...clutch]=rates;
    near(pump,1);near(runner,ratio);near(shaft,runner);
    if(i<2)near(stator,0);else assert.ok(stator>0&&stator<=pump);
    clutch.forEach((v,j)=>near(v,j===1||j===3?ratio:1));
    const nodes=[{},{},{}];updateMeters(nodes,'fluid',data,218);
    assert.deepEqual(nodes.map(n=>n.textContent),['1800',String(Math.round(1800*runner)),String(Math.round(1800*(pump-runner)))]);
    assert.equal(c.flow.visible,i!==3);
    assert.equal(data.locked,i===3);
    assert.match(motionBody(demos.fluid,'',1,i),/拆变矩器/);
  }
  assert.match(metricLabels('fluid'),/转速差/);
});

test('工况切换保持旋转相位，锁止片压实后随动；往返拖动不累积位移',()=>{
  let i=0,offsets;
  for(const next of [2,1,3,0,1,3,2]){
    const a=638.29+47*next;
    c.setAngle(a,i,offsets);const previous=state();
    offsets=shiftFluid(a,i,next,offsets);i=next;
    c.setAngle(a,i,offsets);state().forEach((v,j)=>near(v,previous[j]));
    const faces=c.pack.map(box);
    assert.equal(faces.length,6);
    for(let j=1;j<faces.length;j++){
      const gap=faces[j].min.x-faces[j-1].max.x;
      if(i===3)near(gap,0);else assert.ok(gap>.005);
    }
    c.setAngle(a+720,i,offsets);c.setAngle(a,i,offsets);
    state().forEach((v,j)=>near(v,previous[j]));
    c.pack.forEach((p,j)=>near(box(p).min.x,faces[j].min.x));
  }
});

test('变矩器剖开与合拢：外圈从泵轮到涡轮，内圈回流经导轮，传动轴穿过三个通孔',()=>{
  for(const compact of [false,true]){
    c.setAngle(73,1,null,compact);
    assert.equal(c.flow.visible,!compact);
    const [p,s,t]=[c.pump,c.stator,c.runner].map(box);
    assert.ok(p.max.x<s.min.x&&s.max.x<t.min.x&&t.max.x<box(c.pack[0]).min.x);
    const bore=new Vector3(),shaft=box(c.shaft).max.y;
    assert.ok(shaft>.01&&box(c.shaft).min.x<p.min.x&&box(c.shaft).max.x>t.max.x);
    for(const body of [c.pump,c.stator,c.runner,...c.pack])body.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        bore.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
        assert.ok(Math.hypot(bore.y,bore.z)>=shaft-1e-6,body.name);
      }
    });
  }
  c.setAngle(0,0);const old=c.dots.map(o=>o.position.clone());
  c.setAngle(1,0);const examples=[[],[]];
  c.dots.forEach(({position:p},i)=>{
    if(Math.abs(p.x)>.052)return;
    const r=Math.hypot(p.y,p.z);examples[+(r>.1)].push(p.x-old[i].x);
  });
  assert.ok(examples[0].length&&examples[0].every(d=>d<0));
  assert.ok(examples[1].length&&examples[1].every(d=>d>0));
});
