import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,MeshStandardMaterial,PlaneGeometry,DoubleSide} from 'three';

function plates(){
  const root=new Group(),mat=new MeshStandardMaterial({side:DoubleSide});
  const plate=(x,z)=>{
    const obj=new Mesh(new PlaneGeometry(.45,.45,10,10),mat);
    obj.position.set(x,0,z);root.add(obj);return obj;
  };
  const centre=plate(0,0),far=plate(.7,0),near=plate(0,.045),back=plate(0,-.045);
  const glass=plate(-.7,0);glass.material=mat.clone();glass.material.transparent=true;
  return {root,centre,far,near,back,glass};
}

test('离线烘焙：遮住两侧比暴露在外面更暗；透明、隐藏面、重复引用及空白场景不污染数据',async()=>{
  const {bakeLayer,pack}=await import('../bake.mjs');
  const {surfaces,applyShade}=await import('../src/coach-shade.mjs');
  const model=plates(),{root,centre,far,near,glass}=model;
  const extra=near.clone();extra.position.x=1.3;root.add(extra);
  const hidden=far.clone();hidden.geometry=hidden.geometry.clone();hidden.visible=false;root.add(hidden);
  const {meshes,offsets,count}=surfaces(root);
  assert.equal(meshes.length,5);assert.equal(offsets.size,4);assert.equal(count,4*121);
  const sample=()=>{
    const values=new Float32Array(count),visits=new Uint8Array(count);
    bakeLayer(meshes,offsets,values,visits,384,49);
    assert.equal(visits[offsets.get(near.geometry)],2);
    return pack(values,visits);
  };
  const data=sample();assert.equal(data,sample());
  assert.equal(applyShade(root,''),false);
  assert.equal(applyShade(root,data.slice(3)),false);
  assert.equal(applyShade(root,data),true);
  assert.equal(glass.geometry.getAttribute('shade'),undefined);
  assert.equal(hidden.geometry.getAttribute('shade'),undefined);
  const shade=o=>o.geometry.getAttribute('shade').getX(60);
  assert.ok(shade(centre)>.29&&shade(far)<.06,`${shade(centre)},${shade(far)}`);
  assert.equal(shade(near),shade(extra));
});

test('量化值奇数顶点封装后可以恢复，末尾不添加虚构顶点',async()=>{
  const {pack}=await import('../bake.mjs');
  const {applyShade}=await import('../src/coach-shade.mjs');
  const {centre}=plates();const values=Float32Array.from({length:121},(_,i)=>i/120);
  const data=pack(values,new Uint8Array(121).fill(1));
  assert.ok(applyShade(centre,data));
  const a=centre.geometry.attributes.shade;
  assert.equal(a.count,121);
  for(let i=0;i<121;i++)assert.ok(Math.abs(a.getX(i)-values[i])<.063);
});
