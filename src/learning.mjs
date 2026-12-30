import {parts,partById,systems,systemByKey} from './catalog.mjs';
import {watch,tools} from './show-topics.mjs';

const photos={
  vehicle:[32,'EurovisionNim','CC BY-SA 4.0','银色 2018 年 X253 4MATIC 斜前方实拍','澳洲市场同年 X253 4MATIC，具体动力版未确定。用于外观定位，标注是功能区域，不是照片透视。'],
  red:[8,'DestinationFearFan','CC BY-SA 4.0','红色 2018 GLC 300 4MATIC 外观','2018 GLC 300 4MATIC 实车。沿风挡向上找到 A 柱，再看前后门之间的 B 柱；外观件可能因市场而异。'],
  eng:[33,'ZeDestructor','CC0 1.0','W205 C 350 e 的 M274 发动机舱','同族参考：W205 C 350 e，右舵插电混动车。中央为纵置发动机上罩，进气管沿前方弯折。不能据此判断 GLC 的附件位置。'],
  '9g':[34,'Thilo Parg','CC BY-SA 4.0','含混动组件的 9G-TRONIC 剖切展品','家族展品：看中后部成排的齿轮、薄片组和下方阀体。左侧有混动组件，不能当作本车汽油版的输入端。'],
  cam:[48,'Kolossos','CC BY-SA 3.0','链传动与凸轮轴实物','顺着两只链轮外缘的金属链节，找到链条贴着导轨滑行的区段。右下角斜过的黑色带子不是这条正时链。通用展品，不代表本车链条走向。'],
  turbine:[50,'Freonr2','CC BY-SA 3.0','Garrett GT30 涡轮侧','左图露出涡轮叶片，右图是拆下的蜗壳。装好后，蜗壳把废气引向叶片，气流做功后从中央排出。样件为 Garrett GT30，不据此认定原车型号。'],
  fuel:[51,'Ton1~commonswiki','CC BY-SA 3.0','汽油直喷系统剖面','中央细长部件是喷油器，红色锥形区示意油雾，左侧斜装的是火花塞。喷嘴和火花塞都通向活塞上方的燃烧室。这是其他车型的剖面，安装角度不代表 M274。'],
  diff:[52,'Aconcagua','CC BY-SA 3.0','ZF 差速器切开展品','从右下方伸出的输入轴向里找，主动齿轮啮合大齿圈，改变传动方向。再看中部开口内的差速齿轮。通用 ZF 展品，不代表原车供应商。'],
  steer:[53,'LaurensvanLieshout','CC BY-SA 3.0','齿轮齿条啮合图','按图中编号读：1 方向盘，2 转向轴，3 小齿轮与齿条，4 横拉杆，5 转向节臂。转动先变成横向推拉，再变成轮端偏转。此图简化了助力机构。'],
  disc:[54,'Atharv Chandel','CC BY 4.0','通风制动盘剖切图','通用结构图：盘帽连接轮毂，摩擦面之间的通道让空气流过。通风与摩擦面打孔是两件事。'],
};
export const media=Object.fromEntries(Object.entries(photos).map(([key,[ref,author,license,alt,caption]])=>[key,{
  ref,author,license,alt,caption,change:key==='vehicle'?'已抠图、调色、替换牌照文字并缩放转为 WebP':'缩放并转为 WebP',
  licenseURL:'https://creativecommons.org/'+({'CC BY-SA 4.0':'licenses/by-sa/4.0/','CC BY-SA 3.0':'licenses/by-sa/3.0/','CC BY 4.0':'licenses/by/4.0/','CC0 1.0':'publicdomain/zero/1.0/'})[license],
}]));

const lesson=(name,summary,lab,guide)=>({name,summary,lab,steps:Object.keys(guide),cues:Object.values(guide)});
export const lessons=[
  lesson('一脚油门，车为什么会动？','从踏板信号追到四个车轮。','split',{
    accelerator:'踩下油门，传出去的是信号，不是脚的推力。控制器根据转矩请求协调进气、喷油和点火。',
    piston:'燃烧把燃料的化学能转成热能。高温气体膨胀，压力作用在活塞顶上，推动活塞下行做功。',
    rod:'顺着活塞销往下看。连杆小头跟着活塞直线往复，大头却绕曲轴中心转动。',
    crank:'曲柄销偏离轴心，连杆的力因此能形成转矩。沿曲轴向车尾看，下一站是变矩器。',
    converter:'起步时发动机已转，车轮却可以不动。泵轮搅动油液，油流带动涡轮，允许两端转速不同。',
    planet:'变速箱按挡位接合不同元件，改变行星排的约束。低挡以较低输出转速换取较大转矩。',
    transfer:'变速箱输出在此分为前后两路。沿后桥支路继续看，同时别忘了还有一根轴把动力送回前桥。',
    'rear-shaft':'这根长轴沿车身纵向转动。它负责跨过前后桥之间的距离，不负责分配左右轮转速。',
    reardiff:'后桥主减速器改变传动方向并减速增扭；差速器再把动力送向左右，允许两轮转速不同。',
    halfshaft:'从差速器向两边找较短的轴。车轮跳动时，等速节允许半轴一边改变夹角、一边传递转矩。',
    tread:'动力走到胎面才转化为推动车辆前进的外力：驱动轮向后推路面，路面对轮胎的作用力向前。',
  }),
  lesson('一口空气的旅程','分清进气、增压、燃烧和排气。','boost',{
    filter:'先看空气进入增压器之前的第一道屏障。滤材拦住尘粒，保护高速旋转的叶轮和气缸表面。',
    compressor:'注意压气机和涡轮是同一根轴的两端。新鲜空气只经过压气机这一端，被压缩后温度也升高。',
    intercooler:'同样压力下，空气冷却后密度更大。留意图上方的低温液路：热从空气穿过金属壁传给冷却液，两者并不混合。',
    throttle:'节气门改变空气通路的有效面积。控制器协调开度与增压，空气经过歧管分往各气缸。',
    inlet:'进气门开启，缸内外压差推动空气流入。这台发动机采用缸内直喷，汽油还有一条独立路径。',
    injector:'暂时从空气转看燃油。喷油器把高压汽油雾化喷入缸内，喷射时刻随工况变化。',
    plug:'压缩末期附近，火花在电极间隙点燃混合气。燃气膨胀对活塞做功，随后才进入排气过程。',
    outlet:'排气门开启后，高压废气先自行排出一部分；活塞接着上行，继续把废气推向排气道。',
    turbine:'现在回到增压器的热端。废气膨胀推动涡轮，把能量通过转轴送给第 2 步的压气机。',
    catalyst:'做过功的废气仍含污染物。催化材料在适当的温度和空燃比下促进氧化与还原反应。',
    muffler:'最后分清净化与消声：催化器处理污染物，消声器主要减弱压力脉动产生的声音。',
  }),
  lesson('从踩刹车到停下','理解脚下的力怎样变成热。','brake',{
    pedal:'先找踏板的支点和推杆。脚离支点较远，借助杠杆能在推杆上产生较大的力。',
    booster:'驾驶员施力时，助力器利用两侧压差补充推力。下一步才由主缸将推力变成液压。',
    master:'主缸活塞把力作用在一定面积的制动液上。图中两个活塞对应分开的液压回路。',
    abs:'液压先经过调节单元。平时压力传至轮端；车轮即将抱死时，阀与泵能按轮调节压力。',
    caliper:'到了轮端，制动液推动活塞，把液压重新变成夹紧力。制动液不会流到摩擦面上。',
    pads:'两侧制动片夹住转动的盘，摩擦力沿盘的切线方向作用，对轮心产生阻碍转动的力矩。',
    disc:'制动盘随车轮转动。摩擦把大部分运动能量转成热，通风道帮助把热量传给空气。',
    tread:'制动器能给轮子减速，真正让车身减速的主要外力却来自地面对接地胎面的向后作用力。',
    speed:'最后回看反馈信号：轮速传感器全程工作，控制器据此判断车轮是否趋于抱死，再调节制动压力。',
  }),
  lesson('转弯时，四个轮子一起做什么？','从方向盘追到轮端与差速器。','turn',{
    'wheel-steer':'先看手施力的位置。手在轮缘施加切向力，形成绕转向轴旋转的力矩。',
    column:'转向柱把转动传向车头下方。中间轴上的万向节让轴线不共线时仍能传递转矩。',
    eps:'驾驶员仍与车轮有机械连接。助力电机根据转向输入和车速等信号补充力矩，并非替手选择方向。',
    'rack-pinion':'观察小齿轮的齿如何推着直齿条走。驾驶员输入的转动在此变为左右移动。',
    rack:'齿条向一侧移动，一边推、一边拉。两侧车轮指向同一弯道，但转角不必相同。',
    trackrod:'转向拉杆把横向运动送到轮端。外球头允许拉杆随着悬架跳动改变角度。',
    arm:'拉杆施力点离转向轴线有一段距离。这个力臂使拉杆推力能够转动转向节。',
    knuckle:'前轮随转向节偏转。转弯内侧的前轮轨迹半径更小，低速时通常需要更大的转角。',
    cv:'前轮还要同时接受驱动力。等速节在传动轴和车轮轴线有夹角时，仍能平顺地传递旋转。',
    spider:'前后桥都要适应内外轮路程差。差速小齿轮在架内自转，使外轮比内轮转得快。',
  }),
];

const questions=[
  ['crankpin','连杆推力能驱动曲轴转动，关键在哪里？',['活塞环的开口','曲柄销偏离旋转中心','气缸体的重量'],1,'偏心距使连杆力通常对曲轴中心产生力矩。接近止点时，力臂会很小。'],
  ['chain','四冲程发动机的曲轴转两圈，凸轮轴转几圈？',['一圈','两圈','四圈'],0,'一个循环跨越 720° 曲轴转角，气门完成一个开闭周期，凸轮轴转 360°。'],
  ['turbo-shaft','涡轮把能量传到压气机，靠的是什么？',['两股气流直接混合','冷却液','两端共用的转轴'],2,'排气推动涡轮，轴传递机械功，压气机压缩进气。两股气体各走各的流道。'],
  ['injector','“缸内直喷”的喷油器出口通向哪里？',['气缸燃烧室','进气滤芯前','排气歧管'],0,'喷嘴面向缸内，喷入的汽油与空气形成混合气，火花塞负责点火。'],
  ['bypass','机油滤芯两侧压差过大时，旁通阀最优先保障什么？',['提高冷却液温度','保持供油不断','彻底过滤所有油液'],1,'旁通以牺牲一部分过滤效果换取流量。这不意味着滤芯可以长期不更换。'],
  ['thermostat','冷启动后为什么会减少流经主散热器的冷却液？',['停止所有润滑','给轮胎升温','让机体较快进入工作温度'],2,'小循环减少过早散热。节温器根据热状态逐步调节散热器支路。'],
  ['planet','9 个前进挡为何不需要 9 对独立齿轮？',['改变行星排元件的连接与约束','轮胎会自动改变直径','每个挡位有一台发动机'],0,'离合器连接旋转元件，制动器固定某些元件，配合行星排得到多种传动比。'],
  ['center','本代 4MATIC 所说的 45:55 指的是什么？',['左右车轮恒定转速比','车身前后质量比','前后桥基础转矩分配'],2,'数字对应基础工况的桥间分配，不是四个轮子永远各得固定份额。'],
  ['damper','过减速带后，谁主要负责让车身停止反复起伏？',['钢制弹簧','减振器','轮毂法兰'],1,'弹簧存取弹性能，减振器让油液通过阀系，把部分振动能转为热。'],
  ['rack','方向盘输入的旋转，最后如何变成横拉杆的推拉？',['小齿轮推动齿条平移','离合器锁止','压气机升压'],0,'齿轮齿条啮合转换运动形式，横拉杆再通过转向节臂改变轮向。'],
  ['abs','某个车轮快速趋向抱死时，ABS 能做什么？',['锁住所有轮子','让发动机熄火','单独调节该轮制动压力'],2,'控制器结合轮速等信号决定增压、保压或减压，以减少持续抱死。'],
  ['sidewall','255/45 R20 中的 45 表示什么？',['胎侧高为 45 mm','名义断面高与宽之比为 45%','轮辋直径为 45 cm'],1,'断面高约为 255 × 0.45 = 114.75 mm；20 才是以英寸表示的轮辋直径。'],
  ['crashbox','吸能盒发生可控变形，主要为了什么？',['提高转速','吸收部分碰撞能量','让座椅变软'],1,'材料塑性变形会耗能。车身同时还要引导载荷并尽量保住乘员空间。'],
  ['starter','汽油机在静止时，主要靠什么把曲轴先带转？',['起动机','发电机整流器','蒸发器'],0,'起动机以蓄电池提供的电能驱动小齿轮，带动起动齿圈和曲轴。'],
  ['evaporator','开冷气时，车底为何可能滴下清水？',['冷媒正常排到车外','汽油凝结','空气中的水分在蒸发器上凝结'],2,'蒸发器表面低于空气露点时水分会凝结，再经排水管排出。异常液体要另行检查。'],
  ['wiperlink','电机持续沿同一方向转，刮片怎么来回摆动？',['曲柄连杆带动摇臂','玻璃导轨反向','门锁定时松开'],0,'曲柄做圆周运动，连杆推拉使摇臂在有限角度内往复摆动。'],
];
export const quiz=questions.map(([id,question,choices,answer,why])=>({id,key:partById.get(id).system,question,choices,answer,why}));

const normalized=t=>t.toLowerCase().normalize('NFKC').replace(/[\s·./_–—-]/g,'');
const dictionary=parts.map(p=>{
  const s=systemByKey.get(p.system);
  return {p,fields:[p.name,p.en,p.alias,`${s.name} ${s.short} ${s.en} ${s.group===0?'M274.920':''}`,p.role,p.where,p.how].map(normalized)};
});
export function searchParts(query){
  const word=normalized(query);
  if(!word)return parts;
  const tokens=query.trim().split(/\s+/).map(normalized).filter(Boolean);
  const result=[];
  for(const {p,fields} of dictionary){
    const i=fields.findIndex(t=>t.includes(word));
    if(i>=0)result.push([p,fields[i]===word?i-8:i]);
    else if(tokens.length>1 && tokens.every(token=>fields.some(f=>f.includes(token))))result.push([p,8]);
  }
  return result.sort((a,b)=>a[1]-b[1]).map(([p])=>p);
}
const labs=new Set(systems.map(s=>s.lab).filter(Boolean));
export function resolveRoute(hash){
  const [view,id,step,...other]=hash.replace(/^#/,'').split('/');
  if(!other.length){
    if(view==='quiz'&&['name','use'].includes(id)&&systemByKey.has(step))return {view,mode:id,id:step};
    if(view==='lab'&&id==='gears'&&step==='planetary')return {view,id,mode:step};
    if(view==='home'&&id==='model'&&partById.has(step))return {view,id,part:step};
    if(view==='home'&&(id==='watch'&&watch.has(step)||id==='bench'&&tools.has(step)))return {view,id:'show',entry:id,part:step};
    if(view==='learn' && /^\d+$/.test(id) && /^\d+$/.test(step) && lessons[id]?.steps[step])return {view,id:Number(id),step:Number(step)};
    if(!step){
      if(view==='part' && partById.has(id))return {view,id};
      if(view==='lab' && labs.has(id))return {view,id};
      if(['index','sources','quiz'].includes(view) && !id)return {view};
      if(view==='home' && id==='spread')return {view,id:'show',entry:id};
      if(view==='home' && ['show','photo','model','dimensions'].includes(id))return {view,id};
    }
  }
  return {view:'home',id:'show'};
}
