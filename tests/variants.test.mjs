import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as scope from '../src/vehicle.mjs';
import {partById} from '../src/catalog.mjs';
import {readingHint} from '../src/paths.mjs';
import {sourcesPage} from '../src/pages.mjs';

test('中国标轴版的具体配置可逐行进入对应结构，不把选装等同于标配',()=>{
  assert.ok(Array.isArray(scope.trims),'缺少中规配置对照表');
  globalThis.atlasImages={}; // In production build.mjs embeds WebP URLs before starting the app.
  const html=sourcesPage();
  for(const [partId,a,b] of [['runflat','标配','标配'],['lift-motor','标配','标配'],['kick','选装','标配'],['dsr','未列装','标配']]){
    const row=scope.trims.find(r=>r.id===partId);
    assert.equal(row?.sport,a,partId);
    assert.equal(row?.luxury,b,partId);
    assert.ok(html.includes(`href="#part/${partId}"`));
    assert.ok([5,6].every(n=>partById.get(partId).refs.includes(n)),partId);
  }
});

test('操作手册、M274 技术导论和车型通告分别定位到相符的 PDF 页',()=>{
  assert.equal(readingHint(3,'shell','sidebag')[0],54);
  assert.equal(readingHint(3,'shell','curtain')[0],55);
  for(const [parts,ref,page] of [['pcv pcv-part pcv-full',9,20],['pcv pcv-part pcv-full',66,1],['dsr',3,204],['hold',3,203],['runflat',3,364],['kick',3,98],['lift-motor',3,96]]){
    for(const id of parts.split(' ')){
      const p=partById.get(id);
      assert.ok(p?.refs.includes(ref),id);
      assert.equal(readingHint(ref,p.system,id)?.[0],page,id);
    }
  }
});
