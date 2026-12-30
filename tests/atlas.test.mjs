import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const here = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(here(name),'utf8');

test('中规数据分别记录标轴、动感/豪华及机械原理证据，不采用海外尺寸', async () => {
  assert.ok(existsSync(here('src/vehicle.mjs')), '缺少车型数据');
  const { vehicle, references } = await import('../src/vehicle.mjs');
  assert.deepEqual(vehicle.dimensions, [4661,1898,1664]);
  assert.equal(vehicle.wheelbase,2873);
  assert.deepEqual(vehicle.track,[1617,1613]);
  assert.deepEqual(vehicle.tyre,[255,45,20]);
  assert.equal(vehicle.engine,'M274.920');
  assert.equal(vehicle.displacement,1991);
  assert.deepEqual(vehicle.power,[180,5500]);
  assert.deepEqual(vehicle.torque,[370,1300,4000]);
  const urls=Object.values(references).map(x=>x.url);
  assert.ok(urls.some(url=>url.endsWith('/spec/32236.html')));
  assert.ok(urls.some(url=>url.endsWith('/spec/32237.html')));
  assert.equal(urls.length, new Set(urls).size);
  assert.ok(Object.values(references).every(r=>r.title && r.scope && r.url.startsWith('https://')));
});

test('每一节都有可定位的零件，独立的用途、工作原理和可解析出处', async () => {
  assert.ok(existsSync(here('src/catalog.mjs')), '缺少零件图谱');
  const { systems, parts, categories } = await import('../src/catalog.mjs');
  const { references } = await import('../src/vehicle.mjs');
  assert.equal(systems.length,16);
  assert.ok(parts.length>=200);
  assert.equal(parts.length,new Set(parts.map(p=>p.id)).size);
  assert.equal(parts.length,new Set(parts.map(p=>p.how)).size);
  assert.deepEqual(categories.flatMap(g=>g.keys),systems.map(s=>s.key));
  for(const s of systems) {
    // Each side has 488 units between the first and last label centres.
    const pitch=488/(Math.ceil(s.parts.length/2)-1);
    assert.ok(s.parts.length>=8 && pitch>=46+8, s.key);
    assert.ok(s.question && s.answer && s.fact && s.refs.length && s.refs.every(i=>references[i]), s.key);
    for(const p of s.parts) {
      assert.equal(p.system,s.key);
      assert.match(p.id,/^[a-z0-9-]+$/);
      assert.ok(p.name && p.en && p.where.length>2 && p.role.length>=5 && p.how.length>=14,p.id);
      assert.ok(p.refs.length && p.refs.every(id=>references[id] && references[id].type!=='配图'),p.id);
    }
  }
});
