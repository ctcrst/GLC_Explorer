import {partById} from './catalog.mjs';
import {exhibitEntry,tools,watch} from './show-topics.mjs';
import {icon} from './ui.mjs';
import {sequence} from './coach-sequence.mjs';
import {panels} from './coach-shape.mjs';
import {paints} from './coach-paint.mjs';
import {stages,stageColors,valveLift} from './coach-motion.mjs';
import {gearAt,strokeAt,dialAt} from './physics.mjs';
import {driveStops} from './show-pins.mjs';
import {states725,series,locks} from './coach-nine.mjs';
import {differentialModes} from './coach-diff.mjs';
import {couplingModes} from './coach-fluid.mjs';
import {pulleys,byWheel} from './poly-v.mjs';
import {planetary} from './planetary.mjs';

export const last=sequence.length-1;
const exampleRPM=1800;
export const demos={
  engine:{label:'四冲程',title:'曲轴与配气',icon:'engine',part:'piston',href:'#lab/cycle',az:23,el:12,rate:108,unit:'曲轴',period:720,
    note:'曲轴转两圈，凸轮轴转一圈。做功顺序 1–3–4–2。气门正时和升程为教学示例。'},
  timing:{label:'正时双链',title:'曲轴与两条齿形链',icon:'engine',part:'chain',href:'#lab/vvt',az:107,el:5,rate:85,unit:'曲轴',period:720},
  accessory:{label:'附件皮带',title:'多楔带与六个带轮',icon:'gearbox',part:'belt',href:'#lab/cycle',az:78,el:8,rate:81,unit:'曲轴',period:360},
  boost:{label:'涡轮增压',title:'涡轮与压气机',icon:'air',part:'turbo-shaft',href:'#lab/boost',az:23,el:12,rate:64,unit:'转轴',period:360,
    note:'橙色废气从外缘进入铜色涡轮。共轴的银色压气叶轮从轴向吸入蓝色新鲜空气，再向外甩出。两股气体不混合。叶数、流迹和转速为慢放示意。'},
  fuel:{label:'高压油泵',title:'单柱塞高压燃油泵',icon:'fuel',part:'hpfp',href:'#lab/fuel',az:-13,el:6,rate:50,unit:'泵相位',period:360},
  oil:{label:'机油叶片泵',title:'可调排量机油泵',icon:'oil',part:'oilpump',href:'#lab/oil',az:14,el:10,rate:55,unit:'转子',period:360},
  fluid:{label:'变矩锁止',title:'液力变矩器',icon:'gearbox',part:'converter',href:'#lab/gears',az:24,el:13,rate:82,unit:'泵轮',period:360},
  gear:{label:'行星齿轮',title:'单排行星机构',icon:'gearbox',part:'planet',href:'#lab/gears/planetary',az:67,el:12,rate:52,unit:'输入',period:planetary.controls[0].max,
    note:'铜色太阳轮 24 齿，银色行星轮各 18 齿，青色齿圈 60 齿。切换约束，看谁停、谁转。教学齿数，不是 9G 实际齿数。'},
  nine:{label:'9G 变速',title:'四排行星联动',icon:'gearbox',part:'clutches',href:'#lab/gears',az:137,el:11,rate:72,unit:'输入轴',period:360},
  drive:{label:'四驱传动',title:'曲轴到四轮',icon:'awd',part:'transfer',href:'#lab/split',az:-152,el:39,rate:205,unit:'曲轴',period:720,
    note:'点图上的名称追踪动力。沿着亮色标记看两根纵轴怎样带动四轮。45 : 55 是前后桥基础转矩分配，不是转速比。'},
  diff:{label:'桥内差速',title:'主减速与差速器',icon:'awd',part:'spider',href:'#lab/turn',az:57,el:36,rate:50,unit:'演示相位',period:360},
  steer:{label:'转向',title:'方向盘与转向梯形',icon:'steering',part:'rack',href:'#lab/turn',az:-90,el:64,rate:42,unit:'往复相位',period:360,
    note:'齿条左右移动，拉杆推拉转向节。内轮走的圆更小，所以转角更大。角度以直行为零、左转为正；杆长和行程为示例值。'},
  susp:{label:'前悬架',title:'四连杆与减振器',icon:'suspension',part:'lower',href:'#lab/spring',az:138,el:16,rate:60,unit:'起伏相位',period:360,
    note:'固定车身，令右前轮上下运动。上臂、弹簧控制臂、支撑杆和横拉杆绕铰点摆动。下支点不在轮心，弹簧行程小于轮心行程。'},
  lifter:{label:'车窗升降',title:'双轨拉索升降器',icon:'lifter',part:'regulator-door',href:'#lab/closures',az:18,el:5,rate:51,unit:'升降相位',period:360},
  tail:{label:'电动尾门',title:'尾门铰链与驱动',icon:'tail',part:'tailgate',href:'#lab/closures',az:-127,el:14,rate:32,unit:'开闭相位',period:360},
  wiper:{label:'雨刮连杆',title:'曲柄摇杆与双刮臂',icon:'wiper',part:'wiperlink',href:'#lab/closures',az:-9,el:7,rate:66,unit:'曲柄转角',period:360},
  brake:{label:'盘式制动',title:'制动盘与摩擦片',icon:'brakes',part:'pads',href:'#lab/brake',az:-32,el:14,rate:43,unit:'演示相位',period:360,
    note:'铜色摩擦片夹紧，盘减速，动能转化为热。松开后需重新驱动才会加速。等效双侧压紧，间隙已放大；比例相对初始值，不代表实车卡钳规格。'}
};
// The slider describes one revolution (two for the engine), never the
// unbounded input used for gears or shafts with non-integer reductions.
export {dialAt};
export const seek=(angle,period,value,base)=>angle-dialAt(angle,period,base)+value;
// Cylinder one sets the global zero. Seek to the middle of the selected
// cylinder's stroke, not the dead centre where both poppets are seated.
export const phaseTarget=(angle,cylinder,phase,base)=>seek(angle,720,(phase*180+90-strokeAt(0,cylinder).angle+720)%720,base);
export const exchangeAngle=(angle,cylinder,base)=>seek(angle,720,(720-strokeAt(0,cylinder).angle)%720,base);
// The idealised baseline poppets each open for 180 crank degrees. Move the
// two curves independently; in this particular model the overlap is A+R.
export function phaseCurves(advance,retard){
  const x=t=>160+t*.775;
  const path=(phase,shift)=>Array.from({length:91},(_,i)=>{
    const t=(phase?-180:0)+2*i;
    return `${i?'L':'M'}${x(t-shift).toFixed(2)},${(28-valveLift(t,phase)*3382).toFixed(2)}`;
  }).join(' ');
  return `<svg viewBox="0 0 320 34" role="img" aria-label="换气上止点前后的示例升程曲线，重叠 ${advance+retard}°">
    <path d="M5 28H315M160 2V32" fill="none" stroke="#a9b7bd"/>
    <rect x="${x(-advance)}" y="2" width="${.775*(advance+retard)}" height="26" fill="#e7b454" opacity=".33"/>
    <g stroke-width="2" fill="none"><path d="${path(3,-retard)}" stroke="#a06036"/><path d="${path(0,advance)}" stroke="#007d76"/></g>
    <g data-needle><path d="M0 1V32" stroke="#132e35"/><circle cy="28" r="2.6" fill="#132e35"/></g></svg>`;
}
export function overlapPanel(host){
  const graph=host.querySelector('[data-graph]'),label=host.querySelector('[data-overlap]');
  let last='',needle;
  return ({advance,retard,angle,cylinder})=>{
    const key=[advance,retard,cylinder].join();
    if(key!==last){
      last=key;graph.innerHTML=phaseCurves(advance,retard);needle=graph.querySelector('[data-needle]');
      label.textContent=`${cylinder} 缸 · 重叠 ${advance+retard}°`;
    }
    const a=strokeAt(angle,cylinder).angle,t=a>360?a-720:a;
    needle.style.display=Math.abs(t)>200?'none':'block';
    needle.setAttribute('transform',`translate(${160+t*.775} 0)`);
  };
}
const cycleNotes=[
  '活塞下行，容积增大。蓝点表示空气经进气门进入。',
  '活塞上行，缸内气体受压，温度和压力升高。',
  '燃烧后气体膨胀，推动活塞下行，经连杆带动曲轴。',
  '活塞上行。橙点表示废气经排气门排出。'
];
export function cyclePanel(host){
  const title=host.querySelector('[data-stroke-title]'),valve=host.querySelector('[data-valve]');
  const caption=host.querySelector('[data-stroke-note]'),steps=Array.from(host.querySelectorAll('[data-stroke]'));
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  return function update(cylinder,{phase,travel},valves,shifted=false){
    const amount=v=>Math.round(v.lift*10000)/10||'<0.1';
    const open=valves.find(v=>v.cylinder===cylinder&&v.lift>0);
    const second=open&&valves.find(v=>v.cylinder===cylinder&&v.lift>0&&v.phase!==open.phase);
    write(title,`${cylinder} 缸 · 距上止点 ${travel.toFixed(1)} mm`);
    write(valve,second?`进 ${amount(open)} / 排 ${amount(second)} mm`:
      open?`${open.phase?'排':'进'}气门开 ${amount(open)} mm`:'进排气门关闭');
    write(caption,second?'气门重叠：排气门尚未关闭，进气门已经开启。两侧都有升程，不一定同时有气流。':
      shifted?'冲程按活塞运动划分。调相改变开闭时刻，气流方向还取决于压差，此处不画流迹。':cycleNotes[phase]);
    for(const [i,step] of steps.entries()){
      const on=String(i===phase);
      if(step.getAttribute('aria-pressed')!==on)step.setAttribute('aria-pressed',on);
    }
  };
}
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const digits=n=>String(n).padStart(2,'0');
const btn=(key,title,symbol)=>`<button type="button" data-act="${key}" title="${title}" aria-label="${title}">${icon(symbol,18)}</button>`;
const toggle=(key,text)=>`<button data-act="${key}" aria-pressed="false">${text}</button>`;
const option=(n,text)=>`<option value="${n}">${text}</option>`;
const keys=[['free','自由观察'],['steps','分步拆解'],['motion','机械运转']];
const views=[['hero','前斜视'],['side','左侧视'],['left','左前斜视'],['rear','车尾'],['roof','车顶斜视'],['top','俯视'],['bottom','仰视']];
const link=(part,label)=>`<a href="#part/${part}">${label||partById.get(part).name}${icon('arrow',15)}</a>`;
const plane=`<path d="M4 18v-5.6Q4 11.4 6 11l4.3-.7L16 6.4Q17 6 19 6h8.5q2 0 3.7 1.5L35 11l1 5-1 2h-2.2m-5.6 0H13m-5.6 0H4"/><circle cx="10.2" cy="18" r="2.8"/><circle cx="30" cy="18" r="2.8"/>`;
function leafButton(k){
  const path=k==='hood'?'M4 6.8l7 3.4':k==='hatch'?'M31 7l7-2':k[0]==='f'?'M13 15v-4l4-3h3v7z':'M22 8h5l2 3-2 4h-5z';
  const flip=k[1]==='r'&&k!=='hatch';
  return `<button data-leaf="${k}" aria-pressed="false"><svg width="38" height="24" viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g transform="${flip?'translate(40 0) scale(-1 1)':''}">${plane}<path d="${path}" stroke-width="2" fill="currentColor"/></g></svg>${panels[k].name}</button>`;
}
function freePanel(){
  return `<div class="room-section" data-room-panel="free">
    <div class="room-row"><h3>车门与舱盖</h3><button class="room-text" data-act="all">全部打开</button></div>
    <div class="room-doors">${['fl','fr','rl','rr','hood','hatch'].map(leafButton).join('')}</div>
    <div class="room-row"><h3>近看内部</h3><span>自动开门与取景</span></div>
    <div class="room-places">${[['bay','发动机舱'],['cab','驾驶席'],['boot','行李厢']].map(([k,s])=>`<button data-place="${k}">${s}${icon('out',13)}</button>`).join('')}</div>
    <div class="room-row"><h3>车身层级</h3></div>
    <div class="room-seg">${[['full','整车'],['glass','透视'],['bare','底盘']].map(([k,s])=>`<button data-skin="${k}">${s}</button>`).join('')}</div>
    <div class="room-switches">${toggle('windows','降下车窗')}${toggle('roof','打开天窗')}${toggle('lamp','点亮车灯')}</div>
    <div class="room-paints"><div><h3>车漆</h3><span data-paint-name></span></div><div>${paints.map(([label,color],i)=>`<button data-paint="${i}" aria-label="${label}" title="${label}" style="--swatch:${hex(color)}"></button>`).join('')}</div></div>
  </div>`;
}
function stepPanel(){
  return `<div class="room-section" data-room-panel="steps" hidden>
    <div class="room-seg">${toggle('guide','逐步拆装')}${toggle('bench','自由取件')}${toggle('spread','爆炸总览')}</div>
    <div class="room-bench" hidden>
      <div class="room-row"><h3>选择总成</h3><strong data-taken aria-live="polite"></strong></div>
      <select data-scope aria-label="选择取件范围">${[['car','整车'],['wheel','右前轮 · 轮胎与轮辋'],['engine','发动机 · 曲柄与配气'],['timing','发动机 · 正时双链'],['accessory','发动机 · 多楔附件带'],['fuel','高压燃油泵 · 柱塞与计量阀'],['oil','机油泵 · 叶片与调节环'],['susp','右前悬架 · 控制臂与减振器'],['fluid','变矩器 · 油路与锁止'],['gear','行星齿轮机构'],['diff','后桥 · 主减速与差速器'],['boost','涡轮增压器'],['brake','右前轮 · 制动器'],['lifter','车窗 · 双轨升降器'],['tail','尾门 · 丝杠伸缩驱动'],['wiper','雨刮 · 曲柄与连杆']].map(s=>option(...s)).join('')}</select>
      <select data-piece aria-label="选取部件"></select>
      <div class="room-row room-separate" hidden>
        <button class="room-text" data-act="separate">展开总成</button>
        <input type="range" min="0" max="100" value="0" step="1" data-scrub="separate" aria-label="总成分离距离">
        <span class="mono" data-gap></span>
      </div>
      <div class="room-transport"><button class="room-main" data-act="take">取下</button>${toggle('inspect','单独看')}</div>
      <div class="room-row room-options"><button data-act="undo">${icon('back',15)}装回上一件</button><button data-act="restore">全部装回</button></div>
      <div class="room-guide" aria-live="polite"></div>
    </div>
    <div class="room-step">
      <div class="room-row"><h3>拆装进度</h3><strong data-step-count class="mono"></strong></div>
      <select data-room-step aria-label="选择拆装步骤">${sequence.map(s=>option(s.i,digits(s.i)+'　'+s.title)).join('')}</select>
      <input type="range" value="0" min="0" max="${last}" step="1" data-scrub="step" aria-label="拆装进度">
      <div class="room-transport"><button data-act="prev">${icon('left',15)}上一步</button><button class="room-main" data-act="stepPlay"></button><button data-act="next">下一步${icon('right',15)}</button></div>
      <div class="room-row room-options">${toggle('reverse',icon('back',15)+'逆序复装')}${toggle('solo',icon('target',15)+'只看本件')}<button data-act="start">回到整车</button></div>
      <div class="room-guide" aria-live="polite"></div>
    </div>
    <div class="room-explode" hidden>
      <div class="room-row"><h3>分离距离</h3><strong class="mono" data-split-value></strong></div>
      <input type="range" value="0" min="0" max="100" step="1" data-scrub="spread" aria-label="爆炸分解程度">
      <div class="room-transport"><button data-act="fold">复装</button><button class="room-main" data-act="spreadPlay"></button><button data-act="unfold">展开</button></div>
      <div class="room-guide"><h3>把装配关系放到空间里看</h3><p>向上看车身与座舱，两侧是车轮、制动盘和卡钳。中间留下变速箱、分动器与两根纵向传动轴。点选任一可见零件可查看说明。</p><div>${link('unibody','承载式车身')}<a href="#home/model">底盘定位${icon('arrow',15)}</a></div></div>
    </div>
    <small>仅作结构分层示意，不是维修拆装顺序。</small>
  </div>`;
}
export const chainLooks={
  pair:'双凸轮调相',inGear:'进气侧叶片',outGear:'排气侧叶片',main:'齿形链啮合',
  drive:'曲轴双链轮',tension:'液压张紧器',pumpGear:'机油泵支路'
};
function motionPanel(){
  return `<div class="room-section" data-room-panel="motion" hidden>
    <div class="room-demos">${Object.entries(demos).map(([id,m])=>`<button data-demo="${id}">${icon(m.icon,19)}${m.label}</button>`).join('')}</div>
    <div class="room-row"><h3 data-motion-heading></h3><button data-act="onCar" aria-pressed="false" hidden>装车看</button>${toggle('macro','特写')}</div>
    <div class="room-phase"><span class="mono" data-room-angle></span>
    <input type="range" data-scrub="angle" value="0" min="0" max="720" step="1" aria-label="机械运动相位">
    </div>
    <div class="room-transport room-playback"><button data-act="play" class="room-main"></button>${btn('rewind','回到零位','reset')}
      <select data-tempo aria-label="演示速度">${[.25,.5,1,2].map(v=>option(v,`${v}× 速度`)).join('')}</select></div>
    <label class="room-phase" data-choice="oil" hidden><span>偏心量 <output data-value="eccentric"></output></span><input type="range" min="0" max="6" step="0.5" data-scrub="eccentric" aria-label="调节环偏心量，毫米"></label>
    <label class="room-phase" data-choice="fuel" hidden><span>关阀点 <output data-value="cutoff"></output></span><input type="range" min="0" max="100" step="5" data-scrub="cutoff" aria-label="计量阀关闭时已走的上行行程，百分比"></label>
    <label class="room-choice" data-choice="timing" hidden>观察位置<select data-chain-look aria-label="双链特写">${option('','全景 · 长链与短链')}${Object.entries(chainLooks).map(([k,v])=>option(k,v)).join('')}</select></label>
    <label class="room-choice" data-choice="accessory" hidden>比较带轮<select data-belt-wheel aria-label="选择附件带轮">${pulleys.map(w=>option(w.id,w.name)).join('')}</select></label>
    <label class="room-phase" data-choice="accessory" hidden><span>曲轴 <output data-rpm></output> 转/分</span><input type="range" min="600" max="3000" step="100" data-scrub="rpm" aria-label="示例曲轴转速"></label>
    <div class="room-vvt" data-choice="timing" hidden>
      ${[['advance','进气提前'],['retard','排气滞后']].map(([id,name])=>`<label class="room-phase"><span>${name} <output data-value="${id}">0°</output></span><input type="range" min="0" max="20" step="1" value="0" data-scrub="${id}" aria-label="${name}曲轴角"></label>`).join('')}
      <div class="room-vvt-plot"><div data-graph></div><div><span>排气</span><b data-overlap></b><span>进气</span></div></div>
      <div class="room-vvt-actions"><button data-act="exchange">停在换气上止点</button><button data-act="baseline">调相归零</button></div>
    </div>
    <label class="room-choice" data-choice="diff" hidden>左右轮工况<select data-corner aria-label="差速器工况">${differentialModes.map(({name},i)=>option(i,name)).join('')}</select></label>
    <label class="room-choice" data-choice="gear" hidden>连接方式<select data-trans aria-label="连接方式">${planetary.controls[1].options.map((text,i)=>option(i,text)).join('')}</select></label>
    <div class="room-choice room-path" data-choice="susp" hidden>
      <select data-amplitude aria-label="轮心起伏幅度">${[20,40,60].map(v=>option(v,`轮心 ±${v} mm`)).join('')}</select>
      ${toggle('rubber',icon('brakes',15)+'显示车轮')}
    </div>
    <label class="room-choice" data-choice="fluid" hidden>传动状态<select data-coupling aria-label="变矩器工况">${couplingModes.map(({name},i)=>option(i,name)).join('')}</select></label>
    <label class="room-choice" data-choice="nine" hidden>725.011 示例<select data-gear9 aria-label="四排联动挡位">${states725.map(({ratio},i)=>option(i+1,`${i===9?'R':i+1} 挡　i = ${ratio.toFixed(3)}`)).join('')}</select></label>
    <label class="room-choice" data-choice="drive" hidden>变速箱挡位<select data-ratio aria-label="变速箱挡位">${Array.from({length:9},(_,i)=>option(i+1,`${i+1} 挡　i = ${gearAt(i+1,0).ratio.toFixed(3)}`)).join('')}</select></label>
    <div class="room-choice room-path" data-choice="drive" hidden>
      <select data-station aria-label="追踪动力传递">${option('','动力路径 · 全部')}${Object.entries(driveStops).map(([k,d])=>option(k,d.name)).join('')}</select>
      ${toggle('shell',icon('layers',15)+'车身参照')}
    </div>
    <div class="room-meters"></div>
    <div class="room-cycle" data-choice="engine" hidden>
      <div><span data-stroke-title></span><span data-valve></span></div>
      <div role="group" aria-label="停在所选缸的冲程中点">${stages.map((name,i)=>`<button data-stroke="${i}" style="--cycle:${hex(stageColors[i])}" title="暂停在${name}冲程中点">${name}</button>`).join('')}</div>
      <p data-stroke-note></p>
    </div>
    <small class="room-assumption" data-choice="drive" hidden>示例：${exampleRPM} 转/分 · 725.011 挡比 · 主减速比假设为 3。锁止直行、无滑转，动画慢放。</small>
    <div class="room-guide room-explain"></div>
  </div>`;
}
export function roomUI(){
  return `<div class="room-view">
    <div class="room-top"><span>${icon('hand',16)}<span class="mouse-help">拖动旋转 · 滚轮缩放 · 点选部件</span><span class="touch-help">单指旋转 · 双指缩放</span></span>
    <div><button data-act="labels" hidden>${icon('target',16)}标注</button>${btn('reset','重置视角','reset')}${btn('wide','全屏观察','expand')}</div></div>
    <div class="room-film"><canvas tabindex="0" aria-label="GLC 300 实时三维模型。拖动或方向键旋转，滚轮或加减键缩放，右键拖动平移。点车门可开合。"></canvas><div class="room-hover" hidden></div>
      <div class="room-pins" hidden aria-label="部件标注"></div>
      <div class="room-empty" hidden>已全部取下 · 可单独查看或全部装回</div>
      <div class="room-cylinders" aria-label="逐缸特写" hidden>${[1,2,3,4].map(i=>`<button data-chamber="${i}" title="近看 ${i} 缸" aria-label="近看 ${i} 缸">${i}</button>`).join('')}</div>
    </div>
    <div class="room-toolbar"><div class="room-bar"><label>${icon('cube',17)}<select data-viewpoint aria-label="切换视角">${option('auto','推荐视角')}${views.map(([key,label])=>option(key,label)).join('')}${option('custom','自由视角')}</select>${icon('down',14)}</label><i></i>${toggle('spin',icon('play',15)+'环绕')}<i></i>${btn('out','缩小','minus')}${btn('in','放大','plus')}</div></div>
    <div class="room-spot" hidden><div></div>${btn('dismiss','收起部件说明','close')}</div>
  </div>
  <section class="room-control" aria-label="三维模型操作台">
    <div class="room-tabs" aria-label="切换三维演示">${keys.map(([key,text])=>`<button data-room-mode="${key}">${text}</button>`).join('')}</div>
    <div class="room-panels">${freePanel()}${stepPanel()}${motionPanel()}</div>
  </section>`;
}

export function stepBody(s){
  const m=({2:'tail',3:'lifter',4:'lifter',10:'brake',11:'brake',12:'steer',14:'drive',15:'drive',16:'nine',17:'gear',20:'boost',21:'timing'})[s.i]||(s.i>=19?'engine':null);
  return `<h3>${s.title}</h3><p>${s.detail}</p><div>${link(s.part)}${m?`<button data-watch="${m}">${icon('play',14)}看${demos[m].label}运转</button>`:''}</div>`;
}
const trayLabels={oil:'拆机油泵',fuel:'拆高压泵',lifter:'拆升降器',tail:'拆驱动器',wiper:'拆雨刮',accessory:'拆附件带',timing:'拆双链',diff:'拆差速器',susp:'拆悬架',fluid:'拆变矩器',wheel:'拆车轮',gear:'拆轮系',engine:'拆发动机',boost:'拆增压器',brake:'拆制动器'};
const traysByPart={tailgate:'tail','lift-motor':'tail',windowmotor:'lifter','regulator-door':'lifter','guide-window':'lifter',blade:'wiper',belt:'accessory',...Object.fromEntries(pulleys.map(p=>[p.id,'accessory'])),reardiff:'diff',wishbone:'susp',lower:'susp',radius:'susp','coil-spring':'susp',topmount:'susp',damper:'susp',rim:'wheel',disc:'brake',caliper:'brake',pads:'brake',head:'engine',block:'engine',coil:'engine',plug:'engine',
  turbine:'boost','turbo-shaft':'boost',compressor:'boost',vgs:'gear',converter:'fluid',valvebody:'gear'};
const watchByPart={vgs:'nine',valvebody:'nine',rim:'brake',rack:'steer',column:'steer',eps:'steer',trackrod:'steer',knuckle:'steer','wheel-steer':'steer',
  halfshaft:'drive',transfer:'drive','front-shaft':'drive','rear-shaft':'drive',frontdiff:'drive',reardiff:'diff'};
const toTray=key=>key?`<button data-tray="${key}">${icon('layers',15)}${trayLabels[key]}</button>`:'';
export function motionBody(d,station='',gear=1,coupling=1,detail=false,corner=1,installed=false){
  if(d===demos.oil){
    return `<p>看黑点外侧的油腔。金色叶片贴着铜色调节环滑动，上半圈容积变大、吸油，下半圈变小、排油。拖到 0 mm，转子仍转，为什么排量成了零？</p>
      <small>8 腔几何示例，数字为 cm³。忽略叶片厚度和泄漏；偏心量不是机油压力。控制力与轴端配合均为示意。</small>
      <div>${link('oilvalve')}${toTray('oil')}<a href="#lab/oil">叶片泵实验</a><a href="#home/watch/oilchain">看传动链</a></div>`;
  }
  if(d===demos.fuel){
    return `<p>看柱塞上方的油腔：下行吸油为青色，上行回流为橙色。左侧计量阀关闭，压力升高，右侧单向阀开启，压送时变红。关阀越晚，送到油轨的油越少。</p>
      <small>一周代表泵的一次往复。以一次上行扫过的容积为 100%，假定关阀即能压送。示例偏心轮与流道非原件尺寸，熄火后仍可能有高压。</small>
      <div>${link('meter')}${toTray('fuel')}<a href="#lab/fuel">高压泵计量实验</a></div>`;
  }
  if(d===demos.lifter||d===demos.tail||d===demos.wiper){
    const [text,limit,part]=d===demos.lifter?
      ['卷筒一端收索，另一端放索。沿金色拉索看：左右轮转向相反，外侧直索却同向移动，带动两处玻璃夹座一起升降。','示例行程 400 mm，忽略打滑和弹性；护套不动，卷筒缠绕路径简化。','regulator-door']:
      d===demos.tail?
        [detail?'看金色螺母：导向槽限制它转动，所以丝杠每转一圈，螺母就带着青色套筒移动一个导程。壳体、螺母与套筒剖开显示。':'门绕车顶后缘翻起，两球头间距随开度变化。点「丝杠剖面」看同一行程怎样由旋转产生。撑杆长度与开度不是简单的正比关系。',
          '两款均配电动尾门。支点、84° 开度和 14 mm 导程取自教学模型，不指定原车驱动方案。',detail?'lift-motor':'tailgate']:
        ['铜色短曲柄连续整转，经连杆推拉左摇臂。曲柄和连杆共线时，摇臂瞬时停下再反向。青色横杆让另一侧同步摆动。角速比为摇臂角速度除以曲柄角速度，负号表示回刮。','淡色扇面表示扫掠区。平面四杆示例，双臂等幅；杆长、安装角和扫角非实车数据。','wiperlink'];
    const more=d===demos.tail&&detail?toggle('followNut','跟随螺母'):`<a href="${d.href}">对照实验${icon('arrow',15)}</a>`;
    if(installed&&d!==demos.tail){
      const window=d===demos.lifter;
      const note=window?'右前窗的开度和卷筒相位同步。暂停在一半，切到「看机构」，对照导轨上两处夹座的位置。':'从车外看前风挡，两支刮臂同时转向。暂停后切到「看机构」，对照曲柄、横杆与摇臂。换向瞬间，曲柄仍在转。';
      const caveat=window?'按 400 mm 示例行程的比例表示开度，不是原车玻璃的实测升程。':'柔性胶条沿曲面贴合，留有显示间隙。等幅同向示例，不代表原厂扫掠范围。';
      return `<p>${note}</p><small>${caveat}</small><div>${link(window?'guide-window':'blade')}${toTray(d.icon)}${more}</div>`;
    }
    return `<p>${text}</p><small>${limit}</small><div>${link(part)}${toTray(d.icon)}${more}</div>`;
  }
  if(d===demos.accessory){
    const w=byWheel[station]||byWheel.alternator;
    const text={
      pulley:'曲轴轮靠摩擦牵引多楔带。外面的皮带带动附件，前盖内的齿形链才负责配气正时。',
      pump:'带轮带动主水泵。暖机时可调节冷却液流量，流量减小并不表示皮带停转。',
      alternator:'小轮转得快。转子旋转时，穿过定子绕组的磁通量不断变化，产生交变电压。供电负载越大，通常需要的驱动转矩越大。',
      acpump:'这里测算的是压缩机带轮转速，不是制冷量。制冷剂的流量还取决于压缩机调节与系统负荷。',
      guideRoller:'这只光面轮固定在支座上，改变带路和相邻槽轮的接触弧长。它不负责自动调节张力。',
      tensioner:'张紧臂用预紧力压住带背，补偿松弛。这里按稳态展示，支臂不动，外圈在滚动。'
    }[w.id];
    return `<p><strong>${w.name} · ${w.sign>0?'带背反转':'与曲轴同向'}</strong>　${text}</p><small>无滑动时，带速 = 2π × 有效半径 × 转/分 ÷ 60，半径按米代入。轮径、转速与带路为家族教学示意。</small>
      <div>${link(w.id==='guideRoller'?'belt':w.id)}${toTray('accessory')}<button data-watch="timing">对照正时链</button>${['pump','acpump'].includes(w.id)?`<a href="${watch.get(w.id).href}">${w.id==='pump'?'冷却分流':'空调循环'}实验</a>`:''}</div>`;
  }
  if(d===demos.timing){
    const phase='链轮外壳随长链转，叶片连着凸轮轴。电磁阀控制两侧油腔，推动叶片相对外壳偏转。提前 20° 曲轴角，只需凸轮轴提前 10°。';
    const desc={
      pair:phase,
      inGear:'右侧是进气调节器。调大提前量，金色短线相对外圈零刻线顺时针偏转，进气门更早开启。调到位后，平均速比不变。',
      outGear:'左侧是排气调节器。增大滞后量，叶片相对外壳向后偏转，排气门较晚关闭。负角表示落后于基准，不是凸轮反转。',
      drive:'沿轴端看两列小链轮。两列都与曲轴刚性连接，一列带长链、一列带短链；外部附件皮带不参与配气。',
      main:'销轴把交错的链板串成闭环。内侧齿形链板与链轮啮合，外导片限制侧移。金色链节只作跟踪标记，曲轴转两圈它不一定回原位。',
      tension:'银色柱塞推压张紧轨，从链背补偿松弛。长导轨和上导轨约束另外两跨。这里保持轨道不动，不模拟油压波动或链条磨损。',
      pumpGear:'铜色短链从曲轴另一列齿取力，单独驱动机油泵。机油泵转速取决于自己的链轮比，不受凸轮调相影响。示例为 18 → 22 齿。'
    };
    const ids=station==='pumpGear'?['oilchain','oilpump']:station==='tension'?['tension','guide']:
      ['pair','inGear','outGear'].includes(station)?['phaser','camvalve']:['chain','guide'];
    const note=desc[station]||'曲轴转两圈，进排气凸轮轴各转一圈。长链管配气，短链驱动机油泵。点图上标注放大，或拖动滑块观察凸轮调相。';
    return `<p>${note}</p><small>曲线按曲轴角，中心为换气上止点。长链 18 → 36 齿；齿数、轨形和调节量是教学示例。</small>
      <div>${ids.map(id=>link(id)).join('')}${toTray('timing')}<button data-act="sameAngle">同步看气门</button>${station==='pumpGear'?'<a href="#lab/oil">叶片泵实验</a>':'<a href="#lab/vvt">气门重叠实验</a>'}${station==='drive'?'<button data-watch="accessory">对照附件带</button>':''}</div>`;
  }
  if(d===demos.diff){
    const {note,split,held}=differentialModes[corner];
    const rpm=Math.abs(split*60*20/14);
    const info=detail?`随壳观察，青色为左，铜色为右。已去掉公转。银色小齿轮自转 ${+rpm.toFixed(1)} 转/分。表中两侧和壳体仍以车身为参照。`:
      `${held?'壳体固定':'主减速 18 → 54 齿，180 → 60 转/分'}。${corner===1||corner===2?'后桥中点半径 4 m，轮距 1.613 m，假定纯滚动。':''}直齿锥齿轮为教学示例。`;
    return `<p>${note}</p><small>${info}</small><div>${link('spider','小齿轮')}${link('sidegear','半轴齿轮')}${toTray('diff')}<a href="${d.href}">差速实验${icon('arrow',15)}</a></div>`;
  }
  if(d===demos.susp){
    const text=detail?'铜色活塞连接上支座，工作缸随下臂上行时压缩，油从活塞下方经节流孔向上流；回弹时反向。阻尼力阻碍相对运动。':d.note;
    return `<p>${text}</p><small>相对零位，外倾为正、内倾为负。杆长、行程及节流孔为示例，不推算真车受力。</small>
      <div>${link(detail?'damper':'wishbone')}${toTray('susp')}<a href="${d.href}">阻尼实验${icon('arrow',15)}</a></div>`;
  }
  if(d===demos.fluid){
    return `<p>${couplingModes[coupling].note}</p><small>轴向拉开，省略外壳和减振器。转速、片数、油流为示意，非实车控制标定。</small>
      <div>${link('converter','变矩器')}${link('stator','导轮')}${link('lockup','锁止')}${toTray('fluid')}</div>`;
  }
  if(d===demos.nine){
    const applied=states725[gear-1].active.map(k=>`<b>${k}</b> ${locks[k]}`).join('；');
    return `<p>${gear===10?'倒挡接合推演：':''}${applied}。</p><small>转速按等效齿数计算，和取整挡比略有差异。轴向拉开，省略套轴和换挡过渡。</small>
      <div>${link('brakepacks','制动器')}${link('clutches','离合器')}<a href="${d.href}">挡比实验${icon('arrow',15)}</a></div>`;
  }
  if(d===demos.drive&&driveStops[station]){
    const {text}=driveStops[station];
    const inside=station==='reardiff'?`<button data-watch="diff">${icon('play',14)}看桥内差速</button>`:'';
    return `<p>${text}</p><div>${link(station)}${inside}<button data-act="traceOff">全部路径</button><a href="${d.href}">原理实验室${icon('arrow',15)}</a></div>`;
  }
  if(d===demos.engine)return `<p>${d.note}</p><div>${link('piston')}${toTray('engine')}<button data-act="sameAngle">同步看正时</button><a href="#lab/vvt">气门重叠实验</a><a href="${d.href}">四冲程实验${icon('arrow',15)}</a></div>`;
  const key=Object.keys(demos).find(k=>demos[k]===d&&trayLabels[k]);
  return `<p>${d.note}</p><div>${link(d.part)}${toTray(key)}<a href="${d.href}">原理实验室${icon('arrow',15)}</a></div>`;
}
// A catalogue name can refer to many instances. Preserve the exact side,
// cylinder, or pulley when changing from a tray to a moving cutaway and back.
const sprocket={inGear:'inGear',inCam:'inGear',inValve:'inGear',outGear:'outGear',outCam:'outGear',outValve:'outGear',
  tension:'tension',slider:'tension',drive:'drive',pumpGear:'pumpGear',pumpBody:'pumpGear',lower:'pumpGear',oil:'pumpGear',
  main:'main',fixed:'main',upper:'main'};
const cylinderPart=/^(valve|spring|piston|rod)(\d+)$/;
export function watchPiece(demo,scope,p){
  if(!p)return {};
  const {key,part}=p;
  if(demo==='tail'&&scope==='tail'&&key==='nut')return {shot:'macro',single:true,followNut:true,angle:104};
  if(demo==='accessory'&&key!=='belt'){
    const pulley=key.replace(/Body$/,'');
    if(byWheel[pulley])return {shot:'macro',pulley};
  }
  if(demo==='timing'&&scope===demo&&sprocket[key])return {shot:'macro',chainFocus:sprocket[key]};
  if(demo==='engine'&&scope===demo){
    const match=cylinderPart.exec(key);
    if(match){
      const i=Number(match[2]),valve=match[1]==='valve'||match[1]==='spring';
      const cylinder=1+(valve?Math.floor(i%8/2):i),phase=valve?(i<8?0:3):2;
      return {shot:'macro',cylinder,angle:phaseTarget(0,cylinder,phase)};
    }
  }
  const preset=exhibitEntry({entry:'watch',part});
  return preset.demo===demo?preset:{};
}
export function trayPiece(tray,s,p){
  if(tray==='car')return s.returnPart||'';
  if(s.mode==='steps'&&s.scope==='car'&&p){
    if(tray==='accessory'&&s.tool==='guideRoller')return s.tool;
    const target=tools.get(p.part);
    return target?.scope===tray?target.tool:'';
  }
  if(s.mode!=='motion'||s.demo!==tray)return '';
  const old=s.scope===tray?s.tool||'':'';
  if(tray==='accessory'){
    if(old==='belt'&&s.shot!=='macro')return old;
    return old===s.pulley+'Body'?old:s.pulley;
  }
  if(tray==='timing'&&s.shot==='macro'){
    if(sprocket[old]===s.chainFocus)return old;
    return s.chainFocus==='pair'?'inGear':s.chainFocus;
  }
  if(tray==='engine'){
    const match=cylinderPart.exec(old);
    if(match){
      const i=Number(match[2]),offset=s.cylinder-1;
      return match[1]+(match[1]==='valve'||match[1]==='spring'?2*offset+i%2+(i>=8?8:0):offset);
    }
    if(s.shot==='macro')return 'piston'+(s.cylinder-1);
  }
  return old;
}
export function benchBody(scope,p,taken){
  if(!p)return `<h3>点一下想拆的部件</h3><p>也可以从清单选取。${scope==='car'?'试着取下右前车轮，看看后面的制动盘和卡钳。':'拖动分离滑块，观察各件的先后和相对位置。取下的部件也能单独看。'}各总成分别保留取件记录。</p>`;
  const part=partById.get(p.part),target=scope==='car'?traysByPart[p.part]:null;
  const demo=scope==='wheel'?'brake':scope==='car'?watchByPart[p.part]||target:scope;
  const back=scope==='car'?'':`<button data-tray="car">${icon('reset',14)}回到整车</button>`;
  const watch=demo?`<button data-watch="${demo}">${icon('play',14)}看${demos[demo].label}运转</button>`:'';
  return `<h3>${p.name}${taken?' · 已取下':''}</h3><p>${p.role||part.role}</p><div>${link(p.part,p.role?'相关 · '+part.name:null)}${toTray(target)}${watch}${back}</div>`;
}
export function spotHTML(p,name,f,unit,fromCar=false){
  const title=f?.name||name||p.name;
  const role=f?.role||(name?name==='机舱盖'?'后缘铰链限定转轴，撑杆辅助抬升和保持开启。':name==='后备厢'?'尾门绕车顶后缘上翻。支撑机构与铰链一起承受门重。':'前缘铰链承重，限位器控制开度，门锁扣住锁扣保持关闭。':p.role);
  const take=unit?`<button data-tray="${unit.scope}" data-tool="${unit.key}" aria-label="在拆装台查看${unit.name||title}">${icon('layers',14)}去拆解</button>`:'';
  const demo=fromCar&&({tailgate:'tail','lift-motor':'tail','guide-window':'lifter','regulator-door':'lifter',windowmotor:'lifter',blade:'wiper'})[p.id];
  const action=demo?`<button data-watch="${demo}">${icon('play',14)}${f?.compare||demos[demo].label}</button>`:'';
  return `<span>${title}</span><span>${role}</span>${link(p.id,f||name?'相关 · '+p.name:'看原理')}${action}${take}`;
}
export function metricLabels(mode,gear=1){
  if(mode==='nine'){
    const {rates}=states725[gear-1];
    const speed=n=>Math.round(n*exampleRPM).toString().replace('-','−');
    return `<section class="room-rows" aria-label="各排转速">
      <div>输入 ${exampleRPM} 转/分 · 负值为反转，点行近看</div>
      <div><span>排</span><span>太阳轮</span><span>行星架</span><span>内齿圈</span></div>
      ${rates.map(({sun,carrier,ring},i)=>`<button data-row="${i+1}" title="近看 P${i+1}"><strong>P${i+1}</strong>${[sun,carrier,ring].map(v=>`<span>${speed(v)}</span>`).join('')}</button>`).join('')}
      <p data-row-note></p></section>`;
  }
  const names={engine:['1 缸','2 缸','3 缸','4 缸'],gear:['太阳轮','行星架','齿圈','传动比'],drive:['曲轴 转/分','纵轴 转/分','车轮 转/分'],steer:['左前轮','齿条位移','右前轮'],
    oil:['标记腔','腔容积 cm³','排量 cm³/转'],fuel:['柱塞状态','已回流','已进油轨'],
    lifter:['玻璃下降','卷筒 圈','单个绳轮 圈'],tail:['打开角度','两球心距','丝杠 圈'],wiper:['刮臂扫角','瞬时角速比','刮臂方向'],
    accessory:['带速 m/s','半径 mm','转速 转/分'],timing:['凸轮链轮','进气轴','排气轴'],diff:['左轴 转/分','壳体 转/分','右轴 转/分'],susp:['轮心上移','弹簧压缩','外倾角'],fluid:['泵轮 转/分','涡轮 转/分','转速差 转/分'],boost:['涡轮转角','同轴速比','压气轮转角'],brake:['状态','相对盘速','剩余动能']};
  if(mode==='engine')return names.engine.map((name,i)=>`<button data-cylinder="${i+1}" title="跟踪 ${name}"><span>${name}</span><b></b></button>`).join('');
  return names[mode].map(name=>`<div><span>${name}</span><b></b></div>`).join('');
}
export function rowInfo(row){
  const p=series[row-1];
  return `P${row} · ${p.note} 太阳轮 / 行星轮 / 内齿圈：${p.sun} / ${p.planet} / ${p.ring} 齿。`;
}
export function updateMeters(nodes,key,data,angle,wheel='alternator',dialBase){
  if(key==='nine')return;
  const degrees=v=>`${Math.round(v*10)/10}°`;
  if(key==='engine'){
    for(const [i,{phase}] of data.entries()){
      const node=nodes[i];if(node.textContent===stages[phase])continue;
      node.textContent=stages[phase];node.style.setProperty('--cycle',hex(stageColors[phase]));
    }
    return;
  }
  let values;
  if(key==='gear'){
    const period=angle-dialAt(angle,demos.gear.period,dialBase);
    const rel=v=>degrees(angle?v*(1-period/angle):0);
    values=[rel(data.sun),rel(data.carrier),rel(data.ring),data.i.toFixed(2)];
  }else if(key==='oil'){
    const a=dialAt(angle,360,dialBase);
    const state=!data.displacement?'不变':a===180?'最小':a===0||a===360?'最大':a<180?'排油':'吸油';
    values=[state,data.volume.toFixed(2),data.displacement.toFixed(2)];
  }else if(key==='fuel'){
    const a=dialAt(angle,360,dialBase),pct=v=>Math.round(v*100)+'%';
    const state=a===180?'上止点':a===0||a===360?'下止点':a>180?'充油':data.outlet?'压送':'回流';
    values=[state,pct(data.returned),pct(data.delivered)];
  }else if(key==='lifter'){
    values=[Math.round(data.drop*1000)+' mm',(data.drum/(2*Math.PI)).toFixed(2),(data.left/(2*Math.PI)).toFixed(2)];
  }else if(key==='tail'){
    values=[degrees(data.tilt),Math.round(data.length*1000)+' mm',Math.abs(data.turns).toFixed(2)];
  }else if(key==='wiper'){
    const ratio=+data.ratio.toFixed(3);
    values=[degrees(data.sweep),String(ratio).replace('-','−'),ratio>0?'去程':ratio<0?'回刮':'换向'];
  }else if(key==='accessory'){
    values=[data.speed.toFixed(2),String(Math.round(byWheel[wheel].r*1000)),String(Math.round(Math.abs(data.rpm[wheel])))];
  }else if(key==='timing'){
    const base=dialAt(angle,720,dialBase)/2;
    values=[base,base+(data.intake-angle/2),base+(data.exhaust-angle/2)].map(degrees);
  }else if(key==='diff'){
    values=['left','housing','right'].map(k=>String(+data.rpm[k].toFixed(1)).replace('-','−'));
  }else if(key==='susp'){
    values=[Math.round(data.travel*1000)+' mm',Math.round(data.stroke*1000)+' mm',Math.round(data.camber*100)/100+'°'];
  }else if(key==='fluid'){
    values=[1,data.speed,1-data.speed].map(rate=>String(Math.round(exampleRPM*rate)));
  }else if(key==='boost'){
    const theta=degrees(dialAt(data.angle,360,dialBase));
    values=[theta,`${data.ratio} : 1`,theta];
  }else if(key==='brake'){
    values=[data.label,Math.round(data.speed*100)+'%',Math.round(data.energy*100)+'%'];
  }else if(key==='steer'){
    values=[degrees(data.angles[0]),(Math.round(data.travel*10)/10)+' mm',degrees(data.angles[1])];
  }else values=[1,data.ratio,data.ratio*data.axleRatio].map(i=>String(Math.round(exampleRPM/i)));
  nodes.forEach((n,i)=>{if(n.textContent!==values[i])n.textContent=values[i];});
}
