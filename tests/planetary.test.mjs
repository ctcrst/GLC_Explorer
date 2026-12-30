import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as physics from '../src/physics.mjs';
import {frame} from '../src/labs.mjs';
import {resolveRoute} from '../src/learning.mjs';
import {labPage} from '../src/pages.mjs';
import {drawing} from '../src/plates.mjs';

const close=(v,expected,epsilon=1e-7)=>assert.ok(Math.abs(v-expected)<epsilon,`${v} ≠ ${expected}`);

test('单排行星机构的两对啮合在行星架参考系内都无节圆滑动；反向和锁止时符号正确',()=>{
  assert.equal(typeof physics.planetaryAt,'function','缺少单排行星机构计算');
  const {sun:S,planet:P,ring:R}=physics.teeth;
  assert.equal(R,S+2*P);assert.equal((R+S)%3,0);
  for(const [mode,ratio] of [3.5,1.4,-2.5,1].entries()){
    for(let angle=0;angle<=720;angle++){
      const {sun,ring,carrier,spin,output,i}=physics.planetaryAt(angle,mode);
      close((sun-carrier)*S+(spin-carrier)*P,0);
      close((ring-carrier)*R-(spin-carrier)*P,0);
      close(mode===1?ring:sun,angle);
      close([ring,sun,carrier,sun-ring][mode],0);
      close(output,mode===2?ring:carrier);
      close(i,ratio);close(output*i,angle);
    }
  }
});

test('九挡接合表能切换到单排演示；四种约束都看得到各轴、速比、带符号输出和原理来源',()=>{
  const route=resolveRoute('#lab/gears/planetary');
  assert.deepEqual(route,{view:'lab',id:'gears',mode:'planetary'});
  assert.match(labPage('gears'),/href="#lab\/gears\/planetary"/);
  const html=labPage(route.id,route.mode);
  assert.match(html,/教学齿数/);assert.match(html,/data-ref="65"/);
  for(const [mode,result] of [102.9,257.1,-144,360].entries()){
    const {svg,metrics,description}=frame('gears',[360,mode],'planetary');
    assert.equal((svg.match(/data-piece="planet"/g)||[]).length,3);
    assert.ok(!/<(?:span|div|p)\b/.test(svg.split('<svg ')[1].split('</svg>')[0]),'SVG 里不得插入 HTML 元素');
    for(const k of ['太阳轮','行星架','内齿圈','行星轮'])assert.ok(svg.includes(k));
    assert.ok(metrics.some(([name,val])=>name.includes('输出')&&val===`${result}°`));
    assert.ok(description.length>25);
  }
});

test('变速箱剖面的放大窗与实验使用相同轮系，三颗行星轮都能辨认',()=>{
  const {art,anchors}=drawing('gearbox');
  assert.equal((art.match(/data-piece="planet"/g)||[]).length,3);
  assert.deepEqual(anchors.sun,[501,135]);
  close(anchors.planet[0],anchors.sun[0]);
  close(anchors.sun[1]-anchors.planet[1],105*.55,.5);
});
