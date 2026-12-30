import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {parts,systems} from '../src/catalog.mjs';
import {references,trims} from '../src/vehicle.mjs';
import {media} from '../src/learning.mjs';
import {sourcesPage} from '../src/pages.mjs';

async function generator(){
  assert.ok(existsSync(new URL('../src/export.mjs',import.meta.url)),'缺少离线导出模块');
  return (await import('../src/export.mjs')).studyFile;
}
test('资料库能离线导出全部已核对的出处，中文表头、编号、网址和授权信息保留',async()=>{
  const studyFile=await generator();
  globalThis.atlasImages={};
  const html=sourcesPage();
  for(const kind of ['csv','json'])assert.ok(html.includes(`data-export="${kind}"`));
  const {filename,type,text}=studyFile('csv');
  assert.match(type,/text\/csv/);assert.ok(filename.endsWith('.csv'));
  assert.ok(text.startsWith('\ufeff"编号"'));
  const lines=text.trimEnd().split('\r\n').slice(1);
  assert.equal(lines.length,Object.keys(references).length);
  for(const [idx,[n,item]] of Object.entries(references).entries()){
    const fields=lines[idx].slice(1,-1).split('","').map(x=>x.replaceAll('""','"'));
    assert.deepEqual(fields.slice(0,5),[n,item.type,item.title,item.scope,item.url]);
    const image=Object.values(media).find(m=>m.ref===Number(n));
    if(image)assert.deepEqual(fields.slice(5),[image.author,image.license,image.licenseURL,image.change]);
  }
});

test('零件词典可独立解析，含车型范围、量纲、技术资料、配置与定位页码；无个人记录',async()=>{
  const studyFile=await generator();
  const {type,filename,text}=studyFile('json');
  assert.match(type,/application\/json/);assert.ok(filename.endsWith('.json'));
  const data=JSON.parse(text);
  assert.match(data.scope,/2018.*GLC 300.*X253/);assert.match(data.scope,/教学/);
  assert.equal(data.units.wheelbase,'mm');assert.equal(data.vehicle.wheelbase,2873);
  assert.deepEqual(data.trims,trims);assert.deepEqual(data.references,references);
  assert.equal(data.systems.length,systems.length);
  const exported=data.systems.flatMap(s=>s.parts);
  assert.deepEqual(exported.map(p=>p.id),parts.map(p=>p.id));
  for(const [i,p] of parts.entries())for(const field of ['en','name','where','role','how','refs'])assert.deepEqual(exported[i][field],p[field]);
  assert.equal(exported.find(p=>p.id==='pcv-full').pages[9][0],20);
  assert.doesNotMatch(text,/"(books|done|last|best|answers)"\s*:|data:image/);
  assert.throws(()=>studyFile('bad'),/format/);
});
