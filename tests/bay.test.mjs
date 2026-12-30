import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Raycaster,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {makeBay} from '../src/coach-engine.mjs';
import {cylinderPitch} from '../src/crank.mjs';
import {vehicle} from '../src/vehicle.mjs';

const root=new Group(),bay=makeBay(root,coachMaterials());root.updateMatrixWorld(true);
const meshes=(group,id)=>bay[group].children.filter(o=>o.userData.part===id);
const cast=(g,at,d=[0,-1,0])=>new Raycaster(new Vector3(...at),new Vector3(...d)).intersectObjects(g);
const finish=hit=>hit?.object.userData.finish;

test('缸垫、缸体的四道主孔同心贯通，保留缸间材料和主轴颈孔；缸盖每缸两进两排',()=>{
  const block=meshes('block','block'),seal=meshes('block','gasket'),head=meshes('head','head');
  const bore=vehicle.bore/2000;
  for(let i=0;i<4;i++){
    const x=1.39+(1.5-i)*cylinderPitch;
    for(let j=0;j<36;j++){
      const a=j*Math.PI/18,down=r=>[x+r*Math.cos(a),.74,r*Math.sin(a)];
      for(const g of [block,seal]){
        assert.ok(!cast(g,down(bore-.0003)).some(h=>h.point.y>.538),`cylinder ${i} obstructed at ${j}`);
        assert.ok(cast(g,down(bore+.0045)).length>0,'missing fire deck');
      }
    }
    if(i<3)assert.ok(cast(block,[x-cylinderPitch/2,.74,0])[0]?.point.y>.69);
    for(const sign of [-1,1])for(const side of [-1,1]){
      const up=z=>cast(head,[x+.01725*sign,.671,side*.018+z],[0,1,0])[0];
      assert.ok(up(0)?.point.y>up(.012*side)?.point.y+.006,'valve recess');
    }
  }
  assert.equal(cast(block,[1,.463,0],[1,0,0]).length,0,'crankshaft clearance');
  assert.ok(cast(block,[1,.494,0],[1,0,0]).length>=10,'five main bearing supports');
});

test('洗涤壶、膨胀壶分侧，泵与铰接蓝盖可见；压力盖和电源端子有独立可辨的表面',()=>{
  const look=(id,x,z)=>finish(cast(meshes('walls',id),[x,1.2,z])[0]);
  assert.equal(look('washer',1.756,-.58),'blue');
  const washer=meshes('walls','washer');
  for(const mat of ['alloy','trim','ceramic','blue','polymer'])assert.ok(washer.some(o=>o.userData.finish===mat),mat);
  assert.equal(look('reservoir',1.781,.563),'polymer');
  assert.equal(look('cap',1.729,.555),'trim');
  const battery=meshes('walls','battery');
  assert.equal(finish(cast(battery,[1.193,1,-.601])[0]),'red');
  assert.equal(finish(cast(battery,[1.047,1,-.601])[0]),'steel');
  assert.ok(meshes('walls','fuses').some(o=>o.userData.finish==='graphite'));
});

test('拆开膨胀壶能看见贯通的加注口；压力盖下方有密封环和位于颈内的阀体',()=>{
  const tank=meshes('walls','reservoir'),cap=meshes('walls','cap');
  for(let i=0;i<32;i++){
    const a=Math.PI*i/16,at=r=>[1.728+r*Math.cos(a),.99,.555+r*Math.sin(a)];
    assert.ok(cast(tank,at(.023))[0]?.point.y<.81,'closed filler neck');
    assert.ok(cast(tank,at(.032))[0]?.point.y>.86,'missing lip');
    const fromBelow=r=>[at(r)[0],.78,at(r)[2]];
    assert.equal(finish(cast(cap,fromBelow(.031),[0,1,0])[0]),'rubber');
    assert.ok(cast(cap,fromBelow(.009),[0,1,0])[0]?.point.y<.85,'missing valve face');
    assert.ok(cast(cap,fromBelow(.024),[0,1,0])[0]?.point.y>.864,'stem too wide');
  }
});
