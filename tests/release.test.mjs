import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {media,resolveRoute} from '../src/learning.mjs';
import {exhibitEntry} from '../src/show-topics.mjs';
import {references} from '../src/vehicle.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('从 README 点击拆解图，直接展开整车；非法后缀仍回到整车首页',()=>{
  assert.deepEqual(exhibitEntry(resolveRoute('#home/spread')),{mode:'steps',guide:false,spread:100});
  assert.deepEqual(resolveRoute('#home/spread/extra'),{view:'home',id:'show'});
});

test('README 顶部直达在线图鉴，截图和示例都指向存在的功能',()=>{
  const md=read('README.md'),{homepage}=JSON.parse(read('package.json'));
  assert.ok(md.slice(0,600).includes(`](${homepage})`));
  const links=Array.from(md.matchAll(/\]\(([^)]+)\)/g),m=>m[1]);
  const images=links.filter(h=>h.startsWith('screenshots/'));
  assert.ok(images.length>=2);
  for(const image of images){
    assert.match(image,/^screenshots\/[a-z0-9-]+\.png$/);
    const file=readFileSync(new URL('../'+image,import.meta.url));
    assert.equal(file.subarray(1,4).toString(),'PNG');
    assert.ok(md.includes(`](${image})](${homepage}`));
  }
  const deep=links.filter(h=>h.startsWith(homepage+'#')).map(h=>new URL(h).hash);
  assert.ok(deep.includes('#home/spread'));
  for(const h of deep)assert.notDeepEqual(resolveRoute(h),{view:'home',id:'show'},h);
});

test('代码和独立配图分列许可，单文件保留作者、原图链接、修改和许可',()=>{
  const notices=read('THIRD_PARTY_NOTICES.md');
  assert.equal(JSON.parse(read('package.json')).license,'MIT');
  assert.match(read('LICENSE'),/MIT License[\s\S]+ctcrst/);
  for(const {ref,author,license,licenseURL,change} of Object.values(media)){
    const row=notices.split('\n').find(line=>line.includes(references[ref].url));
    for(const value of [author,license,licenseURL,change])assert.ok(row?.includes(value),`${ref}: ${value}`);
  }
  assert.match(notices,/ISC License[\s\S]+Mapbox/);
  assert.ok(notices.includes(read('node_modules/three/LICENSE').trim()));
  assert.ok(!notices.includes('-->'));
});
