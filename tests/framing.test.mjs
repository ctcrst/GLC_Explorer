import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3,Matrix4} from 'three';
import {makeChassis} from '../src/model.mjs';
import {partById,systems} from '../src/catalog.mjs';
import {setAngle,setFrustum,partFrame,posterLocations,vehicleHeading} from '../src/framing.mjs';

const model=makeChassis();model.root.updateMatrixWorld();
test('车头方向随相机旋转，正对前后端时不显示虚假的左右方向',()=>{
  const camera=new OrthographicCamera(-3,3,2,-2,.01,55),target=new Vector3();
  for(const view of ['top','bottom','side','iso']){
    setAngle(camera,target,view,false);
    const heading=vehicleHeading(camera);
    assert.equal(heading.label,'车头');
    const front=new Vector3(1,0,0).project(camera),back=new Vector3(-1,0,0).project(camera);
    assert.ok(Math.abs(heading.angle-Math.atan2((back.y-front.y)*2,(front.x-back.x)*3))<1e-6);
  }
  setAngle(camera,target,'front',false);
  assert.deepEqual(vehicleHeading(camera),{label:'正对车头',angle:null});
  camera.position.x*=-1;camera.lookAt(target);camera.updateMatrixWorld();
  assert.deepEqual(vehicleHeading(camera),{label:'正对车尾',angle:null});
});
const parts=new Map();
model.root.traverse(o=>{
  if(!o.isMesh||o.userData.guide)return;
  if(!parts.has(o.userData.part))parts.set(o.userData.part,[]);
  parts.get(o.userData.part).push(o);
});

test('所有可选零件在宽窄视窗都能完整取景，指定的轮位优先于最近轮位',()=>{
  const camera=new OrthographicCamera(-3,3,2,-2,.01,55),target=new Vector3(),point=new Vector3();
  for(const [angle,aspect] of [['iso',2.1],['side',1.41],['bottom',1],['top',2.4],['front',1.74]]){
    for(const [id,items] of parts){
      const structure=items[0].parent===model.structure;
      setAngle(camera,target,angle,structure);setFrustum(camera,aspect,angle,structure,false);
      const requested=id==='halfshaft'?'rear-left':null;
      const f=partFrame(items,camera,requested);
      if(requested)assert.equal(f.station,requested);
      camera.position.add(f.target).sub(target);camera.zoom=f.zoom;
      camera.updateMatrixWorld();camera.updateProjectionMatrix();
      let n=0,w=0;
      for(const o of items){
        if(o.userData.station!==f.station)continue;
        const matrix=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
        const positions=o.geometry.attributes.position;
        for(let k=0;k<positions.count;k++){
          point.fromBufferAttribute(positions,k).applyMatrix4(matrix);n++;
          w=Math.max(w,Math.abs(point.x),Math.abs(point.y));
        }
      }
      assert.ok(n>0 && w<=.94 && w>.016,`${angle} ${id}: ${n} vertices, edge at ${w}`);
    }
  }
});

test('无 WebGL 时各条目有图内定位点，选中车身与底盘时分别显示正确的渲染层',()=>{
  const pins=posterLocations(model);
  assert.deepEqual(Object.keys(pins).sort(),[...parts.keys()].sort());
  for(const [id,[layer,x,y]] of Object.entries(pins)){
    assert.equal(layer,parts.get(id)[0].parent===model.structure?'structure':'chassis',id);
    assert.ok(x>1 && x<99 && y>1 && y<99,`${id}: ${x}, ${y}`);
  }
  assert.ok(pins.crank[1]>pins.converter[1] && pins.converter[1]>pins.reardiff[1]);
  assert.ok(pins.curtain[2]<pins.sidebag[2]);
});

test('系统取景必须纳入整套装置，不能只拍到最近一侧的零件',()=>{
  const camera=new OrthographicCamera(-3,3,2,-2,.01,55),target=new Vector3(),point=new Vector3();
  for(const {key} of systems){
    const items=[...parts.entries()].filter(([id])=>partById.get(id).system===key).flatMap(([,list])=>list);
    for(const [angle,ratio] of [['iso',1.41],['iso',2.1],['front',1.42]]){
      setAngle(camera,target,angle,false);setFrustum(camera,ratio,angle,false,false);
      const f=partFrame(items,camera,null,true);
      camera.position.add(f.target).sub(target);camera.zoom=f.zoom;camera.updateMatrixWorld();camera.updateProjectionMatrix();
      let edge=0;
      for(const o of items){
        const matrix=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
        const positions=o.geometry.attributes.position;
        for(let i=0;i<positions.count;i++){
          point.fromBufferAttribute(positions,i).applyMatrix4(matrix);
          edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y));
        }
      }
      assert.ok(edge<.94&&edge>.56,`${key} / ${ratio} edge ${edge}`);
    }
  }
});
