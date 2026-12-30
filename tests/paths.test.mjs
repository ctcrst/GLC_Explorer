import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readingPaths,readingHint,sourceHints} from '../src/paths.mjs';
import {partById,systems} from '../src/catalog.mjs';
import {references} from '../src/vehicle.mjs';

test('各系统工作链的全部节点可直达零件，技术文档的页段具有来源',()=>{
  assert.equal(Object.keys(readingPaths).length,systems.length);
  for(const {key} of systems){
    const entry=readingPaths[key];
    assert.ok(entry.steps.length>=4 && entry.steps.every(id=>partById.has(id)),key);
    assert.ok(entry.explanation.length>=30 && entry.steps.some(id=>partById.get(id).system===key),key);
    assert.ok(entry.refs.length&&entry.refs.every(id=>references[id]),key);
  }
  for(const [id,hints] of Object.entries(sourceHints)){
    assert.ok(references[id].url.endsWith('.pdf'),id);
    for(const [system,[from,to,caption]] of Object.entries(hints)){
      assert.ok(readingPaths[system]&&Number.isInteger(from)&&Number.isInteger(to)&&from<=to&&caption.length>2,system);
    }
  }
});

test('驱动轮：由等速节花键带动轮毂，轴承是支承件，不是串联的驱动件',()=>{
  const {steps,explanation}=readingPaths.wheel;
  assert.deepEqual(steps.slice(0,3),['halfshaft','cv','hub']);
  assert.ok(!steps.includes('hub-bearing'));
  assert.match(explanation,/花键/);
  assert.match(explanation,/轴承.*支承/);
});

test('文档定位采用电子页码，区分变速箱齿比表、行星排、传感器与车型手册',()=>{
  for(const [ref,sys,id,page] of [[12,'gearbox','gears',11],[12,'gearbox','planet',33],[12,'gearbox','vgs',14],[9,'engine','piston',22],[9,'fuel','injector',33],[9,'fuel','plug',59],[9,'cool','thermostat',47],[3,'brakes','epb',181],[3,'awd','ets',78],[4,'awd','transfer',8]]){
    assert.equal(readingHint(ref,sys,id)[0],page,id);
  }
  assert.equal(readingHint(5,'engine','piston'),undefined);
});
