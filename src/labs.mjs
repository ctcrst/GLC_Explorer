import {vehicle} from './vehicle.mjs';
import {windowAt,tailAt,spindle,wiperAt,wiperLink} from './closures.mjs';
import {panels,rad,tau} from './coach-shape.mjs';
import {planetary,planetFrame} from './planetary.mjs';
import {strokeAt,gearAt,elements,splitTorque,tyreSize,turnGeometry,stop,bounce} from './physics.mjs';
import {ink,dark,pale,white,silver,teal,cold,hot,gold,rubber,metal,steel,cut,brass,glass,shade,repeat,path,line,circle,rect,g,txt,axis,pin,arrow,pipe,rod,fan,fins,spring,piston,wheel,tread} from './draft.mjs';
import {pane,fmt} from './lab-sheet.mjs';
import {vvt,fuel,oil,cool} from './lab-engine.mjs';
import {shell,electric,climate} from './lab-cabin.mjs';

const control=(label,unit,min,max,step,start,options)=>({label,unit,min,max,step,start,options});
export const experiments={
  cycle:{name:'四冲程循环',topic:'四个气缸，如何接力做功？',refs:[5,10,16,39,40],related:['piston','rod','crank','inlet','outlet','plug'],
    controls:[control('曲轴转角','°',0,720,1,65)],duration:12,
    rule:'曲轴每转 180° 进入下一理想冲程，720° 完成一个循环。以 1 缸进气上止点为 0°。行程 92 mm，曲柄半径 46 mm；连杆长假设为 150 mm。',
    limit:'剖面左为进气门、右为排气门。气门只在对应冲程内示意升降，未模拟配气提前、迟闭和重叠。火花符号只提示燃烧开始，不代表点火提前角。'},
  vvt:{name:'气门重叠',topic:'进气门和排气门能同时打开吗？',refs:[9,30,73],related:['phaser','camvalve','intake-cam','exhaust-cam','inlet','outlet','spring-v'],
    controls:[control('曲轴角 · 换气上止点为零','°',-180,180,1,0),control('进气提前 · 曲轴角','°',0,20,1,18),control('排气滞后 · 曲轴角','°',0,20,1,16)],duration:12,
    rule:'曲轴转两圈，凸轮轴转一圈。把进气门开启时刻提前 A°、排气门关闭时刻推后 B°，在这组理想曲线上重叠角是 A + B，调节器实际转角分别是 A/2 和 B/2。',
    limit:'只展示换气前后的一圈。沿用三维示例：单侧开启持续 180°，正弦平方升程，峰值 6.8 mm。阀升程放大。不是原车正时图，不能只凭重叠角确定气体流向。'},
  boost:{name:'涡轮与旁通',topic:'为什么不是全部废气都要推涡轮？',refs:[9,17,68,69],related:['turbine','turbo-shaft','compressor','wastegate','intercooler','lt-pump','lt-rad'],
    controls:[control('废气旁通阀','',0,2,1,1,['关闭','部分开启','开度增大'])],
    rule:'高温废气膨胀，对涡轮做功；同轴压气机对新鲜空气做功。旁通阀让一部分废气绕过涡轮，以调节输入能量。',
    limit:'线条粗细仅表示相对流量趋势。假定总排气量与其他条件相近，未标增压值、阀开度百分比或转速。'},
  fuel:{name:'高压泵计量',topic:'同样的柱塞行程，能送出不同油量吗？',refs:[9,69],related:['lowpump','lp-line','hpfp','meter','hp-line','rail','railpressure','injector'],
    controls:[control('泵的工作相位','°',0,360,1,124),control('计量阀关闭时已走的上行行程','%',0,100,5,35)],duration:10,
    rule:'进气凸轮轴驱动柱塞。0° 至 180° 上行，计量阀越早关闭，可用来压送的行程越长；180° 至 360° 下行补油。柱塞截面积固定时，扫过的体积与位移成正比。',
    limit:'一次往复为一周相位，非发动机曲轴转角。以一次扫掠容积为 100%，假设计量阀一关就能出油，忽略压缩、泄漏与阀响应。不是喷油量或油压。熄火后仍可能有高压。'},
  oil:{name:'叶片泵排量',topic:'泵速不变，为什么供油量还能变？',refs:[9,40],related:['pickup','oilchain','oilpump','oilvalve','oilfilter','gallery'],
    controls:[control('转子转角','°',0,360,1,222),control('环心与转子中心的距离','mm',0,6,.5,4),control('泵转速','r/min',600,3600,100,1500)],duration:10,
    rule:'控制油压与弹簧力改变调节环位置。示例有 8 个腔，每转排量 = 8 × 单腔最大、最小容积之差。排量乘泵转速得到理想流量；油道阻力等因素还会影响油压。',
    limit:'叶片泵几何例题：环内半径 28 mm、转子半径 20 mm、宽 12 mm。忽略叶片厚度、泄漏和配流损失。画面按转角慢放，转速只参与流量计算，非原车尺寸与标定。'},
  cool:{name:'冷却分流',topic:'节温器怎样改变回水温度？',refs:[9,24,79],related:['jacket','thermostat','bypass-hose','radiator','fan','pump'],
    controls:[control('经散热器的流量比例','%',0,100,5,60),control('假设散热器进出口温差','°C',0,30,1,15)],
    rule:'热功率 = 散热器支路质量流量 × 比热容 × 温降。旁通液不经过散热器。两路完全混合后，温度等于用质量流量加权的平均值。',
    limit:'简化为两个并联支路。设出口 100 °C，总流量 0.5 kg/s，比热容 3.6 kJ/(kg·K)。流量比例不等于阀门开度。实际温差随流量、风量和负荷变化，未模拟动态水温。'},
  gears:{name:'九挡变速',topic:'六个换挡元件，怎样组成九个挡？',refs:[2,5,12,38],related:['converter','sun','planet','brakepacks','clutches','output'],
    controls:[control('前进挡','',1,9,1,3),control('输入轴转速','r/min',800,4500,100,2000)],
    rule:'传动比 i = 输入轴转速 ÷ 输出轴转速。表中 B 为制动器，K 为离合器，实心点为该挡接合的三个元件。',
    limit:'使用戴姆勒资料第 10 页的 725.011 示例，不是中规车辆的 VIN 专属齿比。输入从变速箱轴算起，不含液力变矩器滑差、主减速器和轮胎。'},
  split:{name:'全时四驱',topic:'45 : 55 究竟分的是什么？',refs:[3,4,22],related:['center','front-shaft','rear-shaft','frontdiff','reardiff','ets'],
    controls:[control('分动箱输入转矩','N·m',100,1800,20,800),control('工况','',0,1,1,0,['基础分配','单轮打滑'])],
    rule:'基础工况：前桥 ≈ 输入转矩 × 45%，后桥 ≈ 输入转矩 × 55%。转矩已通过变速箱，不等于曲轴标称的峰值。',
    limit:'仅示意轴间基础分配，忽略传动损失。打滑时是否干预和实际各轮转矩取决于附着、差速器及电控，不套用固定比例。'},
  spring:{name:'弹簧与减振',topic:'车身被压低后，怎样平稳回位？',refs:[4,21,29],related:['coil-spring','damper','topmount','lower'],
    controls:[control('释放后的时间','s',0,4,.01,.35),control('阻尼比 ζ','',0,1,.05,.25)],duration:8,
    rule:'令 x 为相对平衡点的向下位移。自由振动满足 m·x″ + c·x′ + k·x = 0；ζ = c / (2√mk)。零初速，初始下压 50 mm。',
    limit:'仅用单自由度模型，固有频率假设为 1.25 Hz，不是真车标定。忽略轮胎、非线性阀系、悬架杠杆比和继续输入的路面扰动。'},
  turn:{name:'转向与差速',topic:'左转时，为什么内侧前轮转得更偏？',refs:[5,6,20,22],related:['rack','trackrod','arm','spider','sidegear'],
    controls:[control('后轴中点转弯半径','m',4.5,16,.5,6)],
    rule:'低速理想无侧滑。前轮偏角 δ = arctan[轴距 / (半径 ∓ 前轮距 / 2)]，内侧用减号。两后轮转过相同圆心角，外轮走更长的弧。',
    limit:'用 2.873 m 轴距、1.617 m 前轮距、1.613 m 后轮距计算。示意几何关系，不是实测转向梯形、方向盘转角或最小转弯半径。'},
  brake:{name:'制动与能量',topic:'速度翻倍，刹车距离也只翻倍吗？',refs:[3,15,18,19,78],related:['pedal','master','abs','pads','disc','esp'],
    controls:[control('初速度','km/h',20,120,5,60),control('假设附着系数 μ','',.2,1,.05,.7),control('反应时间','s',.5,2,.1,1)],
    rule:'反应距离 = vt；理想制动距离 = v² / (2μg)；平动动能 = ½mv²。用 m/s 计算，取 g = 9.81 m/s²，示例总质量 1,800 kg。',
    limit:'水平路面、恒定附着上限，忽略制动建立时间、坡度、空气阻力与旋转能量。不是实车制动成绩，不能据此决定安全跟车距离。'},
  tyre:{name:'轮胎尺寸',topic:'255/45 R20，一串数字怎么看？',refs:[5,6,35,59],related:['sidewall','rim','tread','bead','tpms'],
    controls:[control('尺寸示例','',0,2,1,0,['255/45 R20','235/60 R18','235/55 R19'])],
    rule:'断面高 = 断面宽 × 扁平比。轮辋标称直径 = 英寸数 × 25.4 mm。外径 ≈ 轮辋标称直径 + 2 × 断面高；几何周长 ≈ π × 外径。',
    limit:'首项为两款中规配置表所列。其余只作尺寸换算练习，非改装建议或适配证明。实际滚动周长受载荷、气压和胎体影响。'},
  shell:{name:'车身吸能',topic:'为什么要给车身留出变形的空间？',refs:[4,11,78],related:['unibody','bumper','crashbox','rail-body','sill','pillar-b','belt-seat','frontbag'],
    controls:[control('压溃进度','%',0,100,1,48),control('接触前速度','km/h',15,75,5,40),control('假设总吸能行程','mm',200,800,25,450)],duration:7,
    rule:'X253 的高强度乘员舱周围布置变形区。把所有吸能路径等效为一个折叠件：停下前需吸收 ½mv² 的能量，等效平均力 = 初始动能 ÷ 总压溃距离。速度先换算成 m/s。',
    limit:'1800 kg 教学台车撞固定刚壁，设阻力恒定且无反弹。播放按位移推进，非真实时间。不是整车碰撞模拟、某根纵梁的受力或人体载荷，不能据此判断安全性。'},
  electric:{name:'起动回路',topic:'电池一样，为什么起动电流会变？',refs:[27,28,81],related:['battery','solenoid','starter','startergear','ground','eco'],
    controls:[control('导线、接头与搭铁的总电阻','mΩ',2,60,2,10),control('起动状态','',0,2,1,1,['触点断开','接通未转','已经转动'])],
    rule:'触点接通后，电流 I =（电源电动势 − 电机反电势）÷ 总电阻。每一段导线压降等于 I × R。1 mΩ = 0.001 Ω，回路还要计入电池内阻与电机绕组电阻。',
    limit:'只看主回路的三个简化状态。设电源 12 V、内阻 10 mΩ、绕组 40 mΩ。忽略电感与开关过渡，非检测参数或接线图。严禁短接电源或起动触点。'},
  climate:{name:'空调热循环',topic:'车头排出的热量为什么比车内吸收的多？',refs:[9,26,80],related:['acpump','condenser','receiver','txv','evaporator','suction','blower'],
    controls:[control('车内制冷量','kW',1,6,.5,4),control('制冷性能系数 COP','',1.5,4,.1,2.5),control('沿制冷剂流向观察','',0,3,1,0,['① 压缩前','② 压缩后','③ 冷凝后','④ 节流后'])],
    rule:'压缩机消耗轴功，把热从低温端送到高温端。制冷 COP = 蒸发器吸热功率 ÷ 输入轴功率。冷凝器排热功率 = 蒸发器吸热功率 + 输入轴功率。COP 大于 1 不违反能量守恒。',
    limit:'按稳定循环、忽略管路与压缩机对外散热，不计风扇及鼓风机功率。COP 和负荷为例题输入，并非实测能效，不推算制冷剂压力或加注量。'},
  closures:{name:'开闭与雨刮',topic:'电机都在转，为什么输出运动不同？',refs:[3,5,6,44,45,75,76,77],related:['regulator-door','guide-window','lift-motor','tailgate','wipermotor','wiperlink'],
    controls:[control('对照相位','°',0,360,1,75)],duration:10,
    rule:'拉索走过的长度 = 卷筒节圆半径 × 转角（弧度）。防转螺母的行程 = 丝杠圈数 × 导程。雨刮连杆两端的距离固定，曲柄销绕一整圈，输出摇臂只能往复。',
    limit:'三套独立机构共用一根进度条，便于对照，并非实车联动。尾门支点取自本页模型。其余尺寸、双臂同步及驱动形式均为示例。请勿用身体试验防夹功能。'},
};

const phases=['进气','压缩','做功','排气'];
const colors=[cold,teal,hot,dark];
function cycle([degrees]){
  const c=strokeAt(degrees),action=[
    '进气门开启，活塞下行，缸内容积增大。新鲜空气沿进气道进入，直喷系统单独把燃油喷入缸内。',
    '两个气门关闭，曲轴带动活塞上行。混合气体积减小、压力和温度上升；实际点火通常在到达上止点之前开始。',
    '燃烧产生的高压气体膨胀，推动活塞向下。连杆在偏心曲柄销上施力，把气体的能量传给曲轴。',
    '排气门开启，活塞上行，把已燃气体排向排气歧管。废气随后可在涡轮内做功。',
  ];
  let art=axis('M19 307H738');
  for(let i=1;i<=4;i++){
    const s=strokeAt(degrees,i),col=colors[s.phase],y=111+s.travel,x=94+190*(i-1),cx=1*s.x,cy=111+s.y;
    art+=g(x,0,rect(-82,5,164,32,6,i===1?col:'none','none')+txt(0,28,`${i} 缸  ·  ${phases[s.phase]}`,21,i===1?white:col)+
      rect(-53,51,106,180,3,cut)+rect(-42,54,84,179,0,white)+rect(-41,54,82,y-101,0,col+'44','none')+
      [-1,1].map((sign,j)=>{
        const open=s.phase===(j?3:0),u=sign*25,v=54+(open?12*Math.sin(s.angle%180*Math.PI/180):0);
        return line(`M${u} ${v-13}v13m-10 0h20`,open?col:ink,5)+(open&&s.travel>25?arrow(sign*31,79,j?-90:90,col,.83):'');
      }).join('')+
      circle(0,307,46,'none',silver,1.4)+rod(0,307,cx,cy,21,metal)+rod(0,y,cx,cy,12,brass)+pin(0,307,10)+
      piston(0,y-11.5,.96)+pin(cx,cy,10)+
      (s.angle>=350&&s.angle<379?path('M0 44L-6 56H0L-4 63L8 53H2L5 44Z','#ffd165',hot,1.3):'')+
      arrow(68,y-10,[0,2].includes(s.phase)?90:-90,col,1.21)+txt(0,386,`${Math.round(s.angle)}°`,17,dark));
  }
  return {svg:pane(art),metrics:[['1 缸冲程',phases[c.phase]],['距上止点',`${fmt(c.travel)} mm`],['凸轮轴转角',`${fmt(degrees/2)}°`]],description:`看 1 缸：${action[c.phase]} 点火次序为 1 → 3 → 4 → 2。`};
}
function boost([v]){
  const w=[22,16,9][v];
  const art=txt(131,43,'压气机 · 进气侧',19,cold)+txt(566,43,'涡轮 · 废气侧',19,hot)+
    pipe('M47 201H178V83H355V130',cold,15)+fins(248,60,72,48,9)+
    pipe('M182 201H578',gold,12)+rect(286,119,149,81,6,shade)+repeat(4,i=>rect(295+i*35,127,28,53,3,steel))+
    txt(359,168,'气　缸',17,ink)+txt(363,242,'同轴传递机械功',18)+
    pipe('M435 152H476V82H575V117',hot,22)+pipe('M575 113V296',hot,w)+
    pipe('M575 95H696V297H574',v?hot:silver,v?24-w:5)+pipe('M575 297V353',dark,20)+
    fan(178,200,76,10,glass)+fan(575,201,76,10,brass)+
    circle(696,198,32,white)+g(696,198,line('M-26 0H26',ink,8),v*41)+pin(696,198,6)+
    arrow(63,201,0,white)+arrow(226,83,0,white)+arrow(509,82,0,white)+arrow(575,329,90,white)+
    (v?arrow(696,260,90,hot):'')+txt(687,332,'旁通阀',18,hot)+txt(575,383,'去排气管',17)+txt(177,320,'新鲜空气 → 冷却器 → 气缸',18,cold);
  return {svg:pane(art),metrics:[['经过涡轮',['较多','减少','更少'][v]],['绕开涡轮',['无旁通','部分','增多'][v]],['增压趋势',['较强','受控降低','进一步减弱'][v]]],description:[
    '旁通通道关闭时，示意中的全部废气都经过涡轮。涡轮从气流中获得机械功并驱动另一端的压气机。',
    '旁通通道打开，一部分废气从涡轮外侧通过。它与经过涡轮的气体在下游汇合，不是排到进气道。',
    '旁通截面增大，流经涡轮的废气通常更少，涡轮获得的能量减小，能限制增压压力继续上升。',
  ][v]};
}
function gears([gear,rpm]){
  const {ratio,active,output}=gearAt(gear,rpm);
  let art=txt(63,35,'挡位',18)+txt(164,35,'传动比',18)+elements.map((el,i)=>txt(290+80*i,35,el,19,i<3?hot:teal)).join('');
  for(let i=1;i<=9;i++){
    const row=gearAt(i,rpm),y=36+i*37,focus=gear===i;
    art+=rect(18,y-22,724,34,5,focus?'#d2e9e9':i%2?'#e8eef0':'none','none')+
      txt(63,y+2,`D${i}`,18,focus?teal:ink)+txt(164,y+2,row.ratio.toFixed(3),18,focus?teal:ink)+
      elements.map((el,j)=>circle(290+80*j,y-5,row.active.includes(el)?9:3,row.active.includes(el)?j<3?hot:teal:silver,'none')).join('');
  }
  return {svg:pane(art),metrics:[['传动比 i',ratio.toFixed(3)],['输出轴转速',`${Math.round(output)} r/min`],['理想转矩倍数',`${ratio} ×`]],description:`D${gear} 接合 ${active.join('、')}。${gear<6?'这是减速挡，输出轴转得慢，理想情况下输出转矩较大。':gear===6?'三个离合器同时接合，输入与输出同速，是直接挡。':'这是超速挡，输出轴比输入轴转得更快，对应的理想输出转矩更小。'}`};
}
function split([torque,slip]){
  const [f,r]=splitTorque(torque);
  let art=rect(99,88,552,216,35,'#e7edef',silver,1.2)+axis('M35 197H724')+
    rect(455,152,115,86,12,shade)+txt(512,202,'9G',21)+pipe('M456 197H140',teal,15)+
    pipe('M398 195V121H600V194',hot,12)+circle(398,196,39,metal)+pin(398,196,24)+
    txt(401,266,'中央差速器',17)+txt(267,136,slip?'前桥':`前桥 45% · ${fmt(f)} N·m`,18,hot)+txt(267,232,slip?'后桥':`后桥 55% · ${fmt(r)} N·m`,18,teal)+
    txt(380,348,`分动箱输入　${torque} N·m`,20,ink)+
    arrow(262,197,180,white)+arrow(493,121,0,white)+txt(696,202,'车头 →',16);
  for(const [i,x] of [142,601].entries()){
    art+=pipe(`M${x} 67V320`,i?hot:teal,11)+pin(x,197,26)+g(x,58,tread(-27,-46,54,92),90)+g(x,338,tread(-27,-46,54,92),90);
  }
  if(slip)art+=rect(552,23,100,69,12,'none',hot,5)+line('M553 56H506',hot,2)+txt(497,61,'4ETS 可制动空转轮',18,hot,'end');
  return {svg:pane(art),metrics:[['分动箱输入',`${torque} N·m`],['前桥',slip?'动态变化':`${fmt(f)} N·m`],['后桥',slip?'动态变化':`${fmt(r)} N·m`]],description:slip?'以左前轮空转为例，4ETS 可对它施加制动。增加这一侧的阻力矩后，前桥的轮间差速器也能向有附着的右前轮传递更大转矩。不能从打滑前的比例倒推出实际数值。':'沿铜色支路从中央向前看：动力通过前传动轴折回前桥。青色支路通向后桥；每一桥还要通过桥内差速器分到两侧车轮。'};
}
function suspension([t,z]){
  const x=bounce(t,z)*50,y=84+x,tx=302+t*102;
  let graph='M';
  for(let j=0;j<=320;j++)graph+=`${302+j*1.275} ${205-114*bounce(j/80,z)} `;
  const art=axis('M31 84H247M302 205H718')+rect(36,y-23,199,46,6,shade)+txt(135,y+7,'车身等效质量',17)+
    rect(72,y+23,13,192-y,2,metal)+rect(62,180,33,103,3,steel)+spring(175,y+26,51,257-y,8)+rect(45,284,175,16,3,metal)+
    wheel(132,332,37)+line('M42 370H223M301 61V341H718',dark,2)+txt(304,42,'向下位移 / mm',17,ink,'start')+
    [50,0,-50].map(n=>txt(290,212-n*2.28,String(n),16,ink,'end')).join('')+
    repeat(5,j=>txt(302+j*102,369,`${j} s`,16))+line(graph,teal,3.5)+line(`M${tx} 65V338`,hot,1.7)+circle(tx,205-2.28*x,7,hot,white);
  return {svg:pane(art),metrics:[['当前位移',`${fmt(x)} mm`],['阻尼比',fmt(z,2)],['响应',z===0?'无阻尼':z===1?'临界阻尼':'欠阻尼']],description:z===0?'在没有耗能的理想模型里，弹性势能和动能反复转换，振幅不会自行衰减。图上零线为平衡位置。':z===1?'临界阻尼时，从相同位移静止释放，系统快速回到平衡点而不越过它。真实悬架还必须兼顾轮胎贴地和舒适性。':'弹簧储存和释放能量，减振器吸收部分振动能。尝试保持时间不变而改变阻尼比，比较曲线越过平衡位置的次数。'};
}
function turn([r]){
  const t=turnGeometry(r),a=158,b=309,w=153;
  const art=path('M89 40H373V352H89Z','#e7eef0',silver,1.4)+line(`M158 ${a}H311M158 ${b}H311M235 ${a}V${b}`,silver,10)+
    [t.inner,t.outer].map((ang,i)=>g(158+w*i,a,tread(-18,-44,36,88)+line('M0-42V-83',teal,3)+arrow(0,-84,-90,teal),-ang)+
      axis(`M${158+w*i} 65V158`)+g(158+w*i,b,tread(-18,-43,36,86))).join('')+
    txt(145,235,'内侧',18,teal)+txt(311,235,'外侧',18,teal)+txt(232,27,'左转　↖',18)+
    txt(556,63,'两后轮走过 90° 弯道',18)+
    [t.innerDistance,t.outerDistance].map((n,j)=>txt(427,134+j*106,j?'外后轮':'内后轮',18,ink,'start')+rect(427,157+j*106,264*n/t.outerDistance,22,5,j?hot:teal,'none')+txt(695,134+j*106,`${fmt(n,2)} m`,18,ink,'end')).join('')+
    txt(550,338,`路程差  ${fmt(t.outerDistance-t.innerDistance,2)} m`,19,ink);
  return {svg:pane(art),metrics:[['左前轮偏角',`${fmt(t.inner)}°`],['右前轮偏角',`${fmt(t.outer)}°`],['后轮路程差',`${fmt(t.outerDistance-t.innerDistance,2)} m`]],description:'内侧车轮沿较小的圆行驶，因此前轮需要更大偏角。两后轮滚过的路程不同，差速器允许它们以不同转速行驶，避免刚性锁在同一转速。'};
}
function brake([kmh,mu,time]){
  const a=stop(kmh,1800,mu,time),b=stop(kmh/2,1800,mu,time),scale=628/a.total;
  const art=rect(74,33,21,14,2,teal,'none')+txt(107,46,'反应阶段',18,ink,'start')+rect(221,33,21,14,2,hot,'none')+txt(255,46,'理想制动',18,ink,'start')+
    [a,b].map((s,j)=>{
      const y=127+j*126,u=72+s.reaction*scale,v=72+s.total*scale;
      return txt(72,y-21,`${kmh/(j+1)} km/h`,21,ink,'start')+rect(72,y,u-72,31,2,teal,'none')+rect(u,y,v-u,31,2,hot,'none')+
        line(`M${v} ${y-15}v57`,ink,3)+txt(v,y+72,`共 ${fmt(s.total)} m`,18,ink,'end');
    }).join('')+line('M72 351H702',silver,2)+arrow(701,351,0,ink)+txt(380,380,'同一地面、同一反应时间；下方车速为上方一半',17);
  return {svg:pane(art),metrics:[['反应距离',`${fmt(a.reaction)} m`],['理想制动',`${fmt(a.braking)} m`],['起始平动动能',`${fmt(a.energy/1000)} kJ`]],description:`从察觉到完全静止，按假设合计 ${fmt(a.total)} m。初速度减半后，反应距离减半，制动距离与动能变为四分之一。ABS 调节轮端制动压力，不能突破路面的附着极限。`};
}
function closures([angle]){
  const lift=windowAt(angle),gate=tailAt(angle),sweep=wiperAt(angle),w=wiperLink;
  const art=['车窗 · 双轨拉索','尾门 · 伸缩支撑','雨刮 · 曲柄摇杆'].map((s,i)=>txt(127+i*253,38,s,19,ink)).join('')+
    line('M253 22V372M507 22V372',pale,2);
  const y=219-lift.y*224;
  const paneGlass=path(`M51 ${y}l4 -92H148Q163 ${y-92} 173 ${y-74}L219 ${y}Z`,glass,cold,2);
  const window=paneGlass+rect(58,150,19,139,4,metal)+rect(177,150,19,139,4,metal)+
    pipe('M67 276V162C128 111 137 324 186 276V162C121 117 113 150 113 219S103 302 67 276',gold,3)+
    [67,186].map(x=>pin(x,162,8)+pin(x,276,8)+rect(x-14,y-7,28,14,3,teal)+pin(x,y,4)).join('')+
    rect(109,207,43,24,5,steel)+g(110,219,circle(0,0,16,dark)+line('M0 0H14',gold,4)+pin(0,0,5),lift.drum/rad)+
    txt(127,332,'卷筒收放 → 两夹座同向',16,teal)+txt(127,362,`卷筒转过 ${fmt(lift.drum/tau,2)} 圈`,16);
  const [cx,cy]=panels.hatch.pivot,hinge=[446,155];
  const side=([x,y])=>[hinge[0]+(x-cx)*260,hinge[1]-(y-cy)*260];
  const [x0,y0]=side(spindle.fixed),[x1,y1]=side(gate.tip);
  const hatch=path('M446 155Q471 152 481 166V287H356L375 265Z',pale,silver)+
    line('M446 155L365 255L360 280',silver,3,'stroke-dasharray="6 6"')+
    g(...hinge,path('M2 -5L-90 100L-97 124L-83 129L-72 103L6 4Z',metal)+line('M-7 0L-82 92',teal,5),gate.tilt)+pin(...hinge,8)+
    rod(x0,y0,x1,y1,7)+rod(x0,y0,x0+(x1-x0)*.265/gate.length,y0+(y1-y0)*.265/gate.length,12,brass)+
    txt(380,332,'撑杆伸长 → 门绕铰链转',16,teal)+txt(380,362,`尾门打开 ${fmt(gate.tilt)}°`,16);
  const xy=([x,y])=>[632+x*150,186-y*150];
  const arms=[w.left,w.right].map(pt=>g(...xy(pt),path('M15 0H102A102 102 0 0 0 13 -101L2 -15Z',pale,silver,1)+
    g(0,0,line('M0 0H75',teal,5)+line('M15 0H102',ink,6),-sweep.blade/rad)+pin(0,0,5))).join('');
  const zoom=([x,y])=>[560+(x-w.left[0])*364,245-y*364];
  const linkage=arms+rod(...xy(sweep.pin),...xy(sweep.far),4,metal)+
    rod(...xy(w.left),...xy(sweep.pin),4,brass)+rod(...xy(w.right),...xy(sweep.far),4,brass)+
    axis('M528 218H741')+circle(...zoom(w.motor),w.crank*364,'none',silver,1.5)+
    rod(...zoom(w.motor),...zoom(sweep.crank),9,brass)+rod(...zoom(sweep.crank),...zoom(sweep.pin),7)+
    rod(...zoom(sweep.pin),...zoom(w.left),9,teal)+txt(634,332,'下图放大 · 曲柄转一圈',16,teal)+txt(634,362,'刮臂往返一次',16);
  return {svg:pane(art+window+hatch+linkage),metrics:[['玻璃下降',`${fmt(lift.drop*1000)} mm`],['撑杆伸长',`${fmt(gate.extension*1000)} mm`],['刮臂扫角',`${fmt(sweep.sweep)}°`]],
    description:`${angle===0||angle===360?'车窗与尾门都关闭。':angle===180?'车窗降至最低，尾门打开到最大。':angle<180?'玻璃下降的同时，尾门的两处球头逐渐远离。':'卷筒和丝杠都反转，带动车窗与尾门回位。'}注意右下方：电机曲柄一直沿同一方向转，绿色摇臂却会自己换向。试着慢慢滑过 176°。`};
}
function tyre([n]){
  const spec=[vehicle.tyre,[235,60,18],[235,55,19]][n],t=tyreSize(spec),base=tyreSize();
  const rr=t.rim*.22,r=t.diameter*.22;
  const art=circle(231,195,r,rubber)+circle(231,195,rr,steel)+circle(231,195,rr-11,dark)+
    repeat(5,j=>g(231,195,line(`M0 0V${-rr+7}`,silver,21),j*72))+pin(231,195,26)+
    line(`M231 ${195-r}H446M231 ${195-rr}H446M231 ${195+rr}H446`,teal,2)+
    line(`M435 ${195-r}V${195-rr}`,hot,5)+line(`M435 ${195-rr}V${195+rr}`,teal,5)+
    txt(463,206,'轮辋直径',19,ink,'start')+txt(463,238,`${spec[2]}″ = ${fmt(t.rim)} mm`,21,teal,'start')+
    txt(463,51,'单侧断面高',19,ink,'start')+txt(463,86,`${spec[0]} × ${spec[1]}%`,23,hot,'start')+
    txt(478,334,'R 表示子午线结构',18,ink,'start');
  return {svg:pane(art),metrics:[['断面高',`${fmt(t.wall,2)} mm`],['名义外径',`${fmt(t.diameter,2)} mm`],['几何周长',`${fmt(t.circumference/1000,3)} m`]],description:`${spec[0]} 是毫米为单位的名义断面宽，${spec[1]} 是扁平比的百分数，${spec[2]} 是轮辋直径的英寸数。${n?`相较 255/45 R20，示例外径变化 ${fmt(100*(t.diameter/base.diameter-1),2)}%。`:'轮辋直径不是整个轮胎的外径。'}`};
}
export const experimentFor=(id,mode)=>mode==='planetary'?planetary:experiments[id];
export function frame(id,values,mode,base=0){
  if(mode==='planetary')return planetFrame(values,base);
  return ({cycle,vvt,boost,fuel,oil,cool,gears,split,spring:suspension,turn,brake,tyre,shell,electric,climate,closures})[id](values);
}
