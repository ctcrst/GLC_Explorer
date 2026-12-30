import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../src/learning.mjs';
import {partById} from '../src/catalog.mjs';
import {partPage,card} from '../src/pages.mjs';
const record={books:new Set(),done:new Set()};
globalThis.atlasModelParts=new Set();
globalThis.atlasImages={};

test('学习路线每一步都有衔接讲解，临时查看相邻部件后提供回到路线的入口',()=>{
  const hints=new Set();
  for(const [id,lesson] of lessons.entries()){
    assert.equal(lesson.cues?.length,lesson.steps.length,lesson.name);
    for(const [step,key] of lesson.steps.entries()){
      const text=lesson.cues[step];
      assert.ok(text.length>=16 && !hints.has(text));hints.add(text);
      const html=partPage(partById.get(key),{view:'learn',step,id},record);
      assert.ok(html.includes(text));
      assert.ok(html.includes('data-back-step')&&html.includes(`data-pick="${key}"`));
      assert.ok(html.includes(step===lesson.steps.length-1?`href="#lab/${lesson.lab}" data-lesson-next`:`href="#learn/${id}/${step+1}" data-lesson-next`));
    }
  }
});

test('行星机构卡片直接打开对应的动态视图，不误跳到九挡接合表',()=>{
  for(const key of ['sun','planet','carrier','annulus'])assert.ok(card(partById.get(key),record).includes('#lab/gears/planetary'),key);
  assert.ok(!card(partById.get('crank'),record).includes('#lab/gears/planetary'));
});
