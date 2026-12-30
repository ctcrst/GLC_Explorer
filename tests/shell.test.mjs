import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchParts,resolveRoute,media,lessons,quiz} from '../src/learning.mjs';
import {partById,systems,systemByKey} from '../src/catalog.mjs';
import {references} from '../src/vehicle.mjs';
import {existsSync} from 'node:fs';

test('搜索覆盖零件中英文、缩写、别名、系统、用途，并能处理空输入和异常路由',()=>{
  for(const [query,id] of [['活塞','piston'],['连杆轴瓦','rod-bearing'],['CRANKSHAFT','crank'],['ABS','abs'],['转向外球头','end'],['esp','esp'],['减振','damper'],['4matic','transfer'],['M274','piston'],['9g tronic','converter']]){
    assert.ok(searchParts(query).some(p=>p.id===id),query);
  }
  assert.equal(searchParts('  ').length,partById.size);
  assert.equal(searchParts('<img src=x>').length,0);
  assert.equal(resolveRoute('#part/piston').view,'part');
  assert.deepEqual(resolveRoute('#home/model/transfer'),{view:'home',id:'model',part:'transfer'});
  assert.equal(resolveRoute('#home/model/not-a-part').part,undefined);
  for(const hash of ['#part/no','###','#lab/unknown','#part/%','#__proto__','#home/xx','#part/constructor'])assert.equal(resolveRoute(hash).view,'home');
});

test('实拍均匹配可追溯的图片说明、来源和许可；学习路线与自测均能回到原条目',()=>{
  assert.equal(Object.keys(media).length,10);
  for(const [key,m] of Object.entries(media)){
    assert.ok(existsSync(new URL(`../media/${key}.webp`,import.meta.url)));
    assert.ok(m.author && m.license && m.caption && m.alt);
    assert.equal(references[m.ref].type,'配图');
  }
  for(const s of systems){if(s.image)assert.ok(media[s.image],s.key);}
  assert.ok(lessons.length>=3);
  for(const l of lessons)assert.ok(l.steps.length>=4 && l.steps.every(p=>partById.has(p)));
  assert.equal(new Set(quiz.map(q=>q.key)).size,systems.length);
  for(const q of quiz){
    assert.equal(q.choices.length,3);assert.equal(new Set(q.choices).size,3);
    assert.ok(q.why && q.choices[q.answer] && partById.get(q.id)?.system===systemByKey.get(q.key).key);
  }
});
