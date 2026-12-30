import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {makeChassis} from '../src/model.mjs';
import {vehicle} from '../src/vehicle.mjs';
import {tyreSize} from '../src/physics.mjs';
import {partById} from '../src/catalog.mjs';

const get=()=>{
  const model=makeChassis();
  assert.ok(model.structure?.isGroup,'缺少可独立显示的车身透视层');
  return model;
};
test('车身透视层与底盘共用米制坐标；整车外廓、车身位置、左右舵约束与车轮开口',()=>{
  const {root,structure,wheels}=get();
  assert.equal(structure.visible,false);
  assert.equal(structure.parent,root);
  const bounds=new Box3().setFromObject(root,true),size=bounds.getSize(new Vector3());
  for(const [index,m] of [size.x,size.z,size.y].entries())assert.ok(Math.abs(m*1000-vehicle.dimensions[index])<.2,`${m*1000} mm`);
  const parts=new Map();let clearance=Infinity;
  for(const mesh of structure.children){
    assert.ok(partById.has(mesh.userData.part));
    if(!parts.has(mesh.userData.part))parts.set(mesh.userData.part,new Box3());
    parts.get(mesh.userData.part).expandByObject(mesh,true);
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const v=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
      for(const wheel of wheels){
        if(Math.abs(v.z-wheel.position.z)<vehicle.tyre[0]/2000){
          const gap=Math.hypot(v.x-wheel.position.x,v.y-wheel.position.y)-tyreSize().diameter/2000;
          clearance=Math.min(clearance,gap);
        }
      }
    }
  }
  assert.ok(clearance>.018,`轮口周边最近的车身顶点距胎面 ${clearance*1000} mm`);
  const mid=key=>parts.get(key).getCenter(new Vector3());
  assert.ok(mid('pillar-a').x>mid('pillar-b').x && mid('pillar-b').x>mid('pillar-c').x);
  assert.ok(mid('knee').z<0 && mid('knee').y<.917 && mid('curtain').y>1.35);
  assert.ok(parts.has('sidebag'),'应能区分胸部侧气囊和头部气帘');
  assert.ok(parts.get('sidebag').max.y<parts.get('curtain').min.y);
  assert.ok(mid('isofix').x<-.6 && mid('isofix').x>-1.4365);
});

test('开口、约束装置与闭合机构均有可拾取实体；玻璃等参照面可透过且不会挡住选择',()=>{
  const {structure}=get();
  const visible=new Set(structure.children.filter(m=>!m.userData.guide).map(m=>m.userData.part));
  for(const id of ['unibody','pillar-a','pillar-b','pillar-c','curtain','frontbag','knee','pretensioner','belt-seat','srs','isofix','latch','hinge','regulator-door','windowmotor','guide-window','tailgate','blade'])assert.ok(visible.has(id),id);
  const guides=structure.children.filter(m=>m.userData.guide);
  assert.ok(guides.length && guides.every(m=>m.material.transparent && !m.material.depthWrite && m.material.opacity<.25));
});
