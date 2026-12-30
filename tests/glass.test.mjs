import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Raycaster,Vector3} from 'three';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {roomUI} from '../src/show-ui.mjs';

const car=buildCoach(),rig=exhibition(car);
const panes=['fl','fr','rl','rr'];
const bounds=o=>{o.updateWorldMatrix(true,true);return new Box3().setFromObject(o,true);};
const panel=(node,tag)=>node.children.find(o=>o.userData.feature===tag);
const roof=()=>car.fixed.children.find(o=>o.userData.feature==='roofPanel'&&o.userData.finish==='panorama');
const ray=(x,z,root=car.fixed)=>new Raycaster(new Vector3(x,2.05,z),new Vector3(0,-1,0)).intersectObject(root,true);

test('四侧窗各自沿门框下降，固定角窗不动，改变开门角不改变玻璃相对门板的位置',()=>{
  rig.free({});
  for(const k of panes){
    const door=car.leaves[k],window=panel(door,'sideGlass');assert.ok(window,k);
    const fixed=door.children.find(o=>o.userData.finish==='paint');
    const closed=bounds(window),skin=bounds(fixed),init=window.geometry.attributes.position.array.slice();
    const other=panel(car.leaves[k==='fl'?'fr':'fl'],'sideGlass'),otherY=bounds(other).max.y;
    let y=closed.max.y;
    for(let n=1;n<=9;n++){
      rig.free({},'full',{[k]:n/10});
      const box=bounds(window);
      assert.ok(box.max.y<y-.02,k+' 高度 '+box.max.y);y=box.max.y;
      assert.ok(Math.abs(box.min.y-closed.min.y)<.043);
      assert.equal(bounds(other).max.y,otherY);
      assert.ok(skin.equals(bounds(fixed)));
    }
    const lowered=window.geometry.attributes.position.array.slice();
    rig.free({[k]:1},'full',{[k]:.9});
    assert.deepEqual(window.geometry.attributes.position.array,lowered);
    assert.ok(Math.abs(bounds(window).getCenter(new Vector3()).z)>1);
    rig.free({},'full',{[k]:1});
    assert.ok(!window.visible || bounds(window).max.y<1.24,k);
    rig.step(0);
    assert.equal(window.visible,true);assert.deepEqual(window.geometry.attributes.position.array,init);
    rig.free({});
  }
});

test('天窗先抬后移，整块尺寸不变；开口能直接看到座椅，后片不随前片滑动',()=>{
  rig.free({});car.root.updateMatrixWorld(true);
  const front=roof(),rear=car.fixed.children.find(o=>o.userData.finish==='panorama'&&o!==front);
  assert.ok(front&&rear);
  const closed=bounds(front),back=bounds(rear);
  const point=(index)=>front.localToWorld(new Vector3().fromBufferAttribute(front.geometry.attributes.position,index));
  const left=point(0),right=point(34),length=left.distanceTo(right);
  assert.ok(ray(-.29,.28).some(hit=>hit.object===front));
  for(let j=1;j<=40;j++){
    rig.free({},'full',{roof:j/40});car.root.updateMatrixWorld(true);
    const b=bounds(front);
    assert.ok(bounds(rear).equals(back));assert.ok(Math.abs(point(0).distanceTo(point(34))-length)<1e-7);
    if(j===8){assert.ok(b.max.y>closed.max.y+.02);assert.ok(Math.abs(b.max.x-closed.max.x)<.02);}
    if(j===40)assert.ok(b.max.x<closed.max.x-.55);
    for(const z of [-.47,0,.47])for(let i=0;i<=9;i++){
      const x=-.73-.061*i,top=ray(x,z,front)[0],bottom=ray(x,z,rear)[0];
      if(top&&bottom)assert.ok(top.point.y>bottom.point.y+.009,`t=${j}/40, ${x},${z}`);
    }
  }
  assert.equal(ray(-.29,.28).length,0,'不应保留穿过开口的顶棚');
  const hit=ray(-.29,.36,car.root).find(h=>h.object.visible);
  assert.match(hit.object.userData.feature,/driver|Passenger/);
  const tray=rig.bench('car');assert.ok(tray.some(p=>p.key==='roofPanel'));
  rig.free({});assert.ok(bounds(front).equals(closed));
});

test('门窗和天窗按钮可从首页直接找到',()=>{
  assert.match(roomUI(),/data-act="windows"/);assert.match(roomUI(),/data-act="roof"/);
});
