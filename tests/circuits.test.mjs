import {test} from 'node:test';
import assert from 'node:assert/strict';
import {valveLift} from '../src/coach-motion.mjs';
import {valveAt,fuelAt,vanePump,vaneRadius,chamber,oilAt,coolAt,crushAt,starterAt,climateAt} from '../src/circuits.mjs';
import {experiments,frame} from '../src/labs.mjs';
import {readingHint} from '../src/paths.mjs';

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);

test('配气：逐度对照三维凸轮；提前、滞后只移动各自曲线，开度不超峰值',()=>{
  for(const a of [0,1,14,20])for(const r of [0,1,10,20]){
    let shared=0;
    for(let i=-180;i<180;i++){
      const t=i+.5,q=valveAt(t,a,r);
      near(q.inlet,valveLift(t+a,0)*1000);near(q.outlet,valveLift(t-r,3)*1000);
      assert.ok(q.inlet<=6.8&&q.outlet<=6.8);
      if(q.inlet&&q.outlet)shared++;
      near(q.overlap,a+r);near(q.camAdvance,a/2);near(q.camRetard,r/2);
    }
    assert.equal(shared,a+r);near(valveAt(-a,a,r).inlet,0);near(valveAt(r,a,r).outlet,0);
  }
});

test('高压泵：上行分为回流和输送，下行只补油；计量越晚关闭，本次供油越少',()=>{
  for(const cut of [0,20,50,75,100]){
    for(let a=0;a<=360;a++){
      const p=fuelAt(a,cut);
      near(p.returned+p.delivered-p.refill,p.lift);
      near(p.capacity,1-cut/100);
      if(a<=180)near(p.refill,0);else near(p.delivered,p.capacity);
      if(p.outlet)assert.ok(a>0&&a<180&&!p.inlet&&p.lift>cut/100);
      for(const f of [p.lift,p.returned,p.delivered,p.refill])assert.ok(f>=0&&f<=1);
    }
    near(fuelAt(180,cut).delivered,1-cut/100);
    near(fuelAt(360,cut).refill,1);near(fuelAt(360,cut).lift,0);
  }
  assert.equal(fuelAt(100,25).outlet,true);assert.equal(fuelAt(100,75).outlet,false);
});

test('可调叶片泵：每片始终触及偏心环，所有腔体积之和是定值，一圈排量取自最大腔与最小腔之差',()=>{
  const {radius,hub,width,count}=vanePump;
  for(const e of [0,.5,2.5,5,6])for(let a=0;a<360;a+=3){
    const t=a*Math.PI/180,s=oilAt(a,e,1500);let sum=0;
    for(let j=0;j<count;j++){
      const u=t+j*2*Math.PI/count,r=vaneRadius(u,e);
      near(Math.hypot(r*Math.cos(u)-e,r*Math.sin(u)),radius);
      assert.ok(r>hub);sum+=chamber(u,e);
    }
    near(sum,Math.PI*(radius**2-hub**2)*width/1000);
    near(s.volume,chamber(t,e));near(s.displacement,count*(chamber(0,e)-chamber(Math.PI,e)));
    near(s.flow,s.displacement*1.5);assert.ok(s.volume>0);
    if(!e)near(s.flow,0);
  }
  const v=oilAt(0,5,1200);near(oilAt(180,5,2400).flow,2*v.flow);
  assert.ok(v.flow>oilAt(0,3,1200).flow);
  // Check closed form against a separate area quadrature using radii, not the primitive.
  for(const a of [.25,1.5,4]){
    let area=0;const delta=2*Math.PI/(count*1024);
    for(let i=0;i<1024;i++)area+=delta*(vaneRadius(a+(i-511.5)*delta,5)**2-hub**2)/2;
    near(area*width/1000,chamber(a,5),1e-6);
  }
});

test('冷却：两支路合流前后质量与焓守恒；不把旁通和停泵画成同一状态',()=>{
  for(let share=0;share<=100;share+=5)for(const drop of [0,8,30]){
    const c=coolAt(share,drop);
    near(c.through+c.bypass,.5);near(c.through,.5*share/100);
    near(c.through*(100-drop)+c.bypass*100,.5*c.mixed);
    near(c.removed,.5*3.6*(100-c.mixed));
    assert.ok(c.mixed>=70&&c.mixed<=100);
  }
  near(coolAt(0,28).removed,0);near(coolAt(100,20).mixed,80);
});

test('吸能：同速同质量时行程加倍平均力减半；同一行程速度加倍能量变为四倍',()=>{
  const a=crushAt(50,36,400),b=crushAt(100,36,800),c=crushAt(0,72,400);
  near(a.force,2*b.force);near(c.energy,a.energy*4);near(a.energy,90);
  near(b.speed,0);near(c.absorbed,0);
  for(let i=0;i<=100;i++){
    const p=crushAt(i,45,650);
    near(p.force*p.distance,p.absorbed);near(p.absorbed+.9*(p.speed/3.6)**2,p.energy);
  }
});

test('起动：开路、刚接通和有反电势三种状态的电压平衡；线阻不等于电枢电阻',()=>{
  const off=starterAt(10,0),hold=starterAt(10,1),run=starterAt(10,2);
  near(off.current,0);near(off.contact,12);near(hold.current,200);near(run.current,100);
  for(let r=2;r<=60;r+=2)for(const mode of [0,1,2]){
    const s=starterAt(r,mode);
    near(s.battery+s.line+s.motor+s.contact,12);near(s.line,r*s.current/1000);
    near(s.motor,s.emf+.04*s.current);near(s.battery,.01*s.current);
  }
  assert.ok(starterAt(20,1).current<hold.current);
});

test('空调：冷凝侧热功率等于蒸发侧和轴功率之和，不将 COP 当作效率百分比',()=>{
  for(let load=1;load<=6;load+=.5)for(const cop of [1.5,2,3,4]){
    const s=climateAt(load,cop);near(s.rejected,load+s.input);near(load/s.input,cop);
  }
  near(climateAt(4,2).rejected,6);
});

test('新实验每根滑杆都改变画面；无负尺寸、非数值路径、悬空引文或错误 PDF 页码',()=>{
  for(const id of ['vvt','fuel','oil','cool','shell','electric','climate']){
    const e=experiments[id];
    e.controls.forEach((c,i)=>{
      const frames=[c.min,c.max].map(v=>frame(id,e.controls.map((other,j)=>i===j?v:other.start)));
      assert.notEqual(frames[0].svg,frames[1].svg,`${id}/${c.label}`);
      for(const f of frames){
        assert.equal(f.metrics.length,3);
        assert.doesNotMatch(f.svg+f.description+JSON.stringify(f.metrics),/NaN|undefined|Infinity|(?:width|height|r)="-/);
      }
    });
  }
  for(const [lab,system,page] of [['vvt','timing',25],['fuel','fuel',33],['oil','oil',53],['cool','cool',47]]){
    assert.equal(readingHint(9,system,lab)[0],page);
  }
  assert.equal(readingHint(4,'shell','shell')[0],9);
});
