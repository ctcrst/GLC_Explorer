import test from 'node:test';
import assert from 'node:assert/strict';
import {home} from '../src/home.mjs';
import {partById} from '../src/catalog.mjs';
import {resolveRoute} from '../src/learning.mjs';
import {sequence} from '../src/coach-sequence.mjs';
import {panels} from '../src/coach-shape.mjs';

test('两个泵各有分解、实验入口和独立读数；同心不是停转，阀关得晚则压送少',async()=>{
  const {demos,motionBody,updateMeters,roomUI}=await import('../src/show-ui.mjs');
  const {oilAt,fuelAt}=await import('../src/circuits.mjs');
  const out=[{},{},{}];
  for(const key of ['oil','fuel']){
    assert.equal(demos[key]?.period,360);
    const html=motionBody(demos[key]);
    assert.ok(html.includes(`data-tray="${key}"`)&&html.includes(`#lab/${key}`));
    assert.ok(roomUI().includes(`data-choice="${key}"`));
  }
  const read=()=>out.map(x=>x.textContent);
  updateMeters(out,'oil',oilAt(245,0,1500),245);assert.equal(read()[0],'不变');assert.equal(read()[2],'0.00');
  updateMeters(out,'oil',oilAt(147,5.5,1500),147);assert.equal(read()[0],'排油');
  updateMeters(out,'oil',oilAt(580,5.5,1500),580);assert.equal(read()[0],'吸油');
  updateMeters(out,'fuel',fuelAt(135,35),135);assert.deepEqual(read(),['压送','35%','50%']);
  updateMeters(out,'fuel',fuelAt(90,85),90);assert.deepEqual(read(),['回流','50%','0%']);
  updateMeters(out,'fuel',fuelAt(258,85),258);assert.deepEqual(read(),['充油','85%','15%']);
});

test('装配前先显示整车底图和状态，不在其他视图误显示加载提示',()=>{
  const preview='data:image/webp;base64,example';
  const markup=home('show',0,new Set(),preview);
  assert.ok(markup.includes(`src="${preview}"`));
  assert.ok(markup.includes('data-assembly')&&markup.includes('role="status"'));
  assert.ok(!home('dimensions',0,new Set(),preview).includes('data-assembly'));
});


test('升降器和雨刮在独立台架与装车图中切换，保留拆装及实验入口',async()=>{
  const {roomUI,motionBody,demos}=await import('../src/show-ui.mjs');
  assert.match(roomUI(),/data-act="onCar"/);
  for(const name of ['lifter','wiper']){
    const bench=motionBody(demos[name]);
    const installed=motionBody(demos[name],'',1,1,false,1,true);
    assert.notEqual(bench,installed);
    assert.match(installed,name==='lifter'?/右前窗/:/前风挡/);
    assert.ok(installed.includes(`data-tray="${name}"`)&&installed.includes('#lab/closures'));
  }
});

test('整车是首页首屏，三种观察模式和各个机械演示可直接进入',async()=>{
  const page=home('show',0,new Set());
  assert.match(page,/class="showroom"/);assert.ok(!/class="locator"/.test(page));
  const {roomUI,demos}=await import('../src/show-ui.mjs');
  const markup=roomUI();
  for(const id of Object.keys(panels))assert.ok(markup.includes(`data-leaf="${id}"`),id);
  assert.equal((markup.match(/data-room-mode=/g)||[]).length,3);
  assert.equal((markup.match(/data-demo=/g)||[]).length,Object.keys(demos).length);
  for(const k of ['engine','gear','nine','brake','steer','boost','fluid','susp','diff','timing','drive'])assert.ok(markup.includes(`data-demo="${k}"`),k);
  assert.ok(markup.includes('data-act="macro"'));
  const {stepBody}=await import('../src/show-ui.mjs');
  for(const [i,demo] of [[10,'brake'],[11,'brake'],[20,'boost']])assert.ok(stepBody(sequence[i]).includes(`data-watch="${demo}"`));
  assert.ok(!/undefined|NaN/.test(markup));
  for(const demo of Object.values(demos)){
    assert.equal(resolveRoute(demo.href).view,'lab');
    assert.ok(partById.has(demo.part));
  }
  for(const step of sequence)assert.ok(markup.includes(step.title));
});

test('机械转角拖动按本轮计算，跨周播放时不重置其他传动件',async()=>{
  const {dialAt,seek}=await import('../src/show-ui.mjs');
  for(const period of [360,720]){
    assert.equal(dialAt(period,period),period);
    assert.equal(dialAt(period*7+6,period),6);
    assert.equal(seek(period*7+6,period,15),period*7+15);
    assert.equal(seek(period*7,period,15),period*6+15);
    assert.equal(seek(0,period,15),15);
  }
});

test('从机械特写或实物切入对应拆装台，避免把门上的部件一概标成铰链',async()=>{
  const {demos,motionBody,benchBody,spotHTML}=await import('../src/show-ui.mjs');
  const {features}=await import('../src/coach-features.mjs');
  for(const scope of ['engine','boost','gear','brake','fluid','susp','diff','timing'])assert.ok(motionBody(demos[scope]).includes(`data-tray="${scope}"`));
  for(const [part,scope] of [['rim','wheel'],['head','engine'],['disc','brake'],['converter','fluid'],['reardiff','diff'],['vgs','gear'],['turbine','boost']]){
    const html=benchBody('car',{name:'部件',part},false);
    assert.ok(html.includes(`data-tray="${scope}"`),part);
    assert.ok(html.includes('data-watch='),part);
  }
  const html=spotHTML(partById.get('latch'),'左前门',features.doorRelease,{scope:'car',key:'fl'});
  assert.ok(html.includes(features.doorRelease.name)&&html.includes(features.doorRelease.role));
  assert.ok(html.includes('data-tool="fl"'));
});

test('取件台有可键盘操作的局部爆炸滑块与展开复装开关',async()=>{
  const {roomUI}=await import('../src/show-ui.mjs');const html=roomUI();
  assert.match(html,/type="range"[^>]*data-scrub="separate"[^>]*aria-label="总成分离距离"/);
  assert.match(html,/data-act="separate"/);
});

test('四驱在推荐视角可直接追踪曲轴、变矩器、变速箱、分动箱及前后两路，标明确切示例假设',async()=>{
  const {driveStops,guideFields}=await import('../src/show-pins.mjs');
  const {roomUI,motionBody,demos}=await import('../src/show-ui.mjs');
  const html=roomUI();assert.ok(html.includes('data-act="shell"')&&html.includes('data-station'));
  for(const id of ['crank','converter','output','transfer','frontdiff','rear-shaft','reardiff']){
    const stop=driveStops[id];assert.ok(stop?.text&&partById.has(id),id);
    const body=motionBody(demos.drive,id);assert.ok(body.includes(stop.text)&&body.includes('#part/'+id));
    assert.ok(guideFields.drive.some(pin=>pin.key===id));
  }
  assert.match(html,/1[ ,\u2009]?800/);
});

test('点选任意气缸的某个冲程，在同一 720° 周期中点停住，四个缸仍遵守点火次序',async()=>{
  const {roomUI,phaseTarget,metricLabels}=await import('../src/show-ui.mjs');
  const {strokeAt}=await import('../src/physics.mjs');
  const html=roomUI()+metricLabels('engine');
  for(const cylinder of [1,2,3,4]){
    for(const phase of [0,1,2,3]){
      for(const angle of [0,65,719,720,851,2950]){
        const target=phaseTarget(angle,cylinder,phase),state=strokeAt(target,cylinder);
        assert.equal(state.phase,phase);assert.equal(state.angle%180,90);
        assert.equal(Math.floor(target/720),Math.max(0,Math.ceil(angle/720)-1));
      }
      assert.ok(html.includes(`data-stroke="${phase}"`));
    }
    assert.ok(html.includes(`data-chamber="${cylinder}"`));
    assert.ok(html.includes(`data-cylinder="${cylinder}"`));
  }
});

test('9G 既可观察四组转速也可隔离，不把等效齿数、倒挡接合推演当作原厂明细',async()=>{
  const {roomUI,demos,motionBody,metricLabels}=await import('../src/show-ui.mjs');
  const {states725}=await import('../src/coach-nine.mjs');
  const html=roomUI()+metricLabels('nine');
  for(const k of [1,2,3,4])assert.ok(html.includes(`data-row="${k}"`));
  for(const [i,{active}] of states725.entries()){
    const txt=motionBody(demos.nine,'',i+1);
    assert.ok(txt.includes('示意')||txt.includes('等效'));
    for(const k of active)assert.ok(txt.includes(k));
    if(i===9)assert.match(txt,/推演/);
  }
});

test('双链教学有独立进排气调相与特写，链轮转角从当前四冲程的曲轴角计算',async()=>{
  const {roomUI,motionBody,demos,updateMeters}=await import('../src/show-ui.mjs');
  const {exhibitEntry}=await import('../src/show-topics.mjs');
  const html=roomUI();
  for(const id of ['advance','retard'])assert.ok(html.includes(`data-scrub="${id}"`));
  for(const [id,focus] of [['tension','tension'],['oilchain','pumpGear'],['phaser','pair']]){
    const entry=exhibitEntry({entry:'watch',part:id});
    assert.equal(entry.demo,'timing');assert.equal(entry.shot,'macro');assert.equal(entry.chainFocus,focus);
    assert.ok(motionBody(demos.timing,focus).includes(`href="#part/${id}"`));
  }
  const nodes=[{},{},{}];
  updateMeters(nodes,'timing',{intake:550,exhaust:535},1080);
  assert.deepEqual(nodes.map(m=>m.textContent),['180°','190°','175°']);
});

test('双链可带着曲轴相位进入四冲程，模拟调相量取自同一套升程模型，不将重叠当成气流量',async()=>{
  const {roomUI,exchangeAngle,phaseCurves,motionBody,demos}=await import('../src/show-ui.mjs');
  const {strokeAt}=await import('../src/physics.mjs');
  for(let i=1;i<=4;i++)for(const angle of [108,713,1439,2700]){
    const t=exchangeAngle(angle,i);
    assert.equal(strokeAt(t,i).angle,0);assert.equal(Math.floor(t/720),Math.floor(angle/720));
  }
  for(const demo of ['engine','timing'])assert.ok(motionBody(demos[demo]).includes('data-act="sameAngle"'));
  const curves=phaseCurves(20,14);
  assert.ok(curves.includes('34°')&&!/NaN|Infinity/.test(curves));
  for(const key of ['exchange','baseline'])assert.ok(roomUI().includes(`data-act="${key}"`));
});

test('附件传动与内部正时链可对照，六处转速由带速和有效半径决定，独立取件能返回词条',async()=>{
  const {roomUI,demos,motionBody,updateMeters}=await import('../src/show-ui.mjs');
  const {exhibitEntry}=await import('../src/show-topics.mjs');
  const {beltMotion,pulleys}=await import('../src/poly-v.mjs');
  assert.match(roomUI(),/data-demo="accessory"/);
  assert.match(motionBody(demos.timing,'drive'),/data-watch="accessory"/);
  for(const w of pulleys){
    const id=w.id==='guideRoller'?'belt':w.id;
    assert.equal(exhibitEntry({entry:'watch',part:id}).demo,'accessory');
    assert.equal(exhibitEntry({entry:'bench',part:id}).scope,'accessory');
    const body=motionBody(demos.accessory,w.id);
    assert.ok(body.includes(`href="#part/${id}"`)&&body.includes('data-tray="accessory"'));
    const data=beltMotion(35,1200),nodes=[{},{},{}];
    updateMeters(nodes,'accessory',data,35,w.id);
    assert.deepEqual(nodes.map(n=>n.textContent),[data.speed.toFixed(2),String(w.r*1000),String(Math.round(Math.abs(data.rpm[w.id])))]);
  }
});

test('自由取件→运转→拆解保持同一缸、气门编号、带轮和链轮侧，不把水泵与液力泵轮混用',async()=>{
  const {watchPiece,trayPiece}=await import('../src/show-ui.mjs');
  const {pulleys}=await import('../src/poly-v.mjs');
  const {strokeAt}=await import('../src/physics.mjs');
  const move=(demo,tool,part)=>watchPiece(demo,demo,{key:tool,part});
  for(const w of pulleys)for(const key of [w.id,w.id+'Body']){
    const state=move('accessory',key,w.id==='guideRoller'?'belt':w.id);
    assert.equal(state.pulley,w.id);assert.equal(state.shot,'macro');
    assert.equal(trayPiece('accessory',{...state,mode:'motion',demo:'accessory',scope:'accessory',tool:key}),key);
  }
  for(let i=0;i<16;i++)for(const type of ['valve','spring']){
    const part=type==='spring'?'spring-v':i>=8?'outlet':'inlet';
    const key=type+i,s=move('engine',key,part),n=Math.floor(i%8/2)+1;
    assert.equal(s.cylinder,n);assert.equal(s.shot,'macro');
    assert.equal(strokeAt(s.angle,n).angle,i<8?90:630);
    const state={...s,mode:'motion',demo:'engine',scope:'engine',tool:key};
    assert.equal(trayPiece('engine',state),key);
    state.cylinder=n%4+1;
    assert.equal(trayPiece('engine',state),type+(i+2*(state.cylinder-n)));
  }
  for(const [key,focus] of [['outCam','outGear'],['outValve','outGear'],['oil','pumpGear'],['drive','drive'],['slider','tension']]){
    const state=move('timing',key,'');assert.equal(state.chainFocus,focus);
    assert.equal(trayPiece('timing',{...state,mode:'motion',demo:'timing',scope:'timing',tool:key}),key);
  }
  assert.equal(trayPiece('accessory',{mode:'motion',demo:'accessory',scope:'fluid',tool:'pump',pulley:'tensioner'}),'tensioner');
  assert.equal(trayPiece('fluid',{mode:'motion',demo:'fluid',scope:'accessory',tool:'pump'}),'');
  assert.equal(trayPiece('car',{mode:'steps',scope:'brake',returnPart:'wheel1'}),'wheel1');
  assert.equal(trayPiece('accessory',{mode:'steps',scope:'car',tool:'guideRoller'},{part:'belt'}),'guideRoller');
});
