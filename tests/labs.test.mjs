import {test} from 'node:test';
import assert from 'node:assert/strict';
import {systems,partById} from '../src/catalog.mjs';
import {references} from '../src/vehicle.mjs';
import {experiments,frame} from '../src/labs.mjs';
import {strokeAt} from '../src/physics.mjs';
import {resolveRoute} from '../src/learning.mjs';
import {labPage} from '../src/pages.mjs';

test('每个系统各有一个实验，编号与目录一致，所有控制项的端点、初值和中间值均返回有效图形及定量读数',()=>{
  const expected=new Set(systems.map(s=>s.lab).filter(Boolean));
  assert.equal(expected.size,16);assert.deepEqual(Object.keys(experiments),systems.map(s=>s.lab));
  for(const [id,e] of Object.entries(experiments)){
    assert.ok(e.refs.every(r=>references[r]) && e.related.every(p=>partById.has(p)),id);
    const s=systems.find(s=>s.lab===id),html=labPage(id);
    assert.ok(e.related.some(key=>partById.get(key).system===s.key),id);
    assert.deepEqual(resolveRoute('#lab/'+id),{view:'lab',id});
    assert.ok(html.includes(`href="#lab/${id}" aria-current="page"`));
    assert.ok(html.includes(`value="${id}" selected`)&&html.includes('data-switch-lab'));
    assert.ok(html.includes('data-zoom-lab')&&html.includes('data-reset-lab'));
    for(const c of e.controls)assert.ok(c.min<=c.start&&c.start<=c.max&&c.step>0,id);
    for(const t of [0,.23,.6,1,null]){
      const values=e.controls.map(c=>t===null?c.start:Math.round((c.min+(c.max-c.min)*t)/c.step)*c.step);
      const f=frame(id,values);
      assert.match(f.svg,/<svg/);assert.doesNotMatch(f.svg+f.description+JSON.stringify(f.metrics),/NaN|Infinity|undefined/);
      assert.ok(f.metrics.length>=2 && f.description.length>20,id);
    }
  }
});

test('气门升程有过渡，四冲程剖面在上止点附近仍留有燃烧室；打滑时说清轮间差速',()=>{
  const lifts=new Set();
  for(let angle=0;angle<720;angle++){
    const diagram=frame('cycle',[angle]).svg;
    const seats=[...diagram.matchAll(/d="M(?:-)?25 ([\d.]+)v13m-10 0h20"/g)];
    assert.equal(seats.length,8);
    seats.forEach((match,index)=>{
      const valve=Number(match[1])+13,crown=111+strokeAt(angle,1+Math.floor(index/2)).travel-11.5-.96*37;
      assert.ok(crown-valve>3.5,`气门碰到活塞顶：${angle}°`);lifts.add(valve);
    });
  }
  assert.ok(lifts.size>12);
  assert.match(frame('split',[800,1]).description,/前桥.*轮间差速/);
});
