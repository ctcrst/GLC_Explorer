// The arrows in these paths mean transfer of force, material or a control action, as indicated by each title.
const path=(title,ids,explanation,refs)=>({title,steps:ids.split(' '),explanation,refs});
export const readingPaths={
  engine:path('从缸内压力到轴端转矩','piston pin rod crankpin crank flexplate converter',
    '燃烧气体把活塞向下推。连杆在偏离轴心的曲柄销上施力，使曲轴转动。驱动盘把转矩送往变矩器；当活塞接近上、下止点时，连杆力的有效力臂很短。',[9,39,12]),
  timing:path('曲轴怎样指挥进气门','crank chain phaser intake-cam follower inlet',
    '曲轴转两圈，凸轮轴转一圈。链传动保持这个速比；调节器可以让凸轮轴相对链轮提前或滞后。凸轮凸起推动从动件，气门打开，凸起转过后弹簧让气门回座。',[9,30]),
  air:path('跟着一股新鲜空气进缸','filter compressor intercooler throttle manifold inlet',
    '空气经过过滤、压缩和冷却，再通过节气门进入歧管，等进气门开启后进入气缸。在中冷器处只有热量换了路线：先传给冷却液，再由低温散热器传给车外空气。',[9,17,68]),
  fuel:path('一滴汽油从油箱到燃烧室','tank lowpump fuelfilter lp-line hpfp hp-line rail injector',
    '低压泵把燃油送往发动机，高压泵进一步升压。油轨给各缸喷油器供油，喷油器按控制信号短暂开启。喷油负责形成混合气，点燃混合气则是火花塞的任务。',[9,16,11]),
  oil:path('机油如何到达轴瓦','sump pickup oilpump oilfilter gallery main-bearing',
    '泵从油底壳吸油，滤清后的机油沿主油道分配到各润滑点。轴颈转动，把机油带入渐窄的间隙，形成承载油膜。流出的机油大多依靠重力回到油底壳，其他支路同时为喷嘴和增压器等供油。',[9,37,40]),
  cool:path('热机时，热量怎样离开水套','pump jacket thermostat radiator cool-hose pump',
    '沿大循环读一圈：冷却液在水套吸热，经节温器调节的支路进入主散热器，热量通过管壁和翅片传给空气，冷却液再回到泵。暖机时旁通支路占比更大，并非一直走这条路。',[9,24]),
  gearbox:path('起步时，油流怎样带动齿轮','flexplate impeller runner input planet output',
    '变矩器未锁止时，发动机带动泵轮，油流推动涡轮，变速箱输入轴随之旋转。图中用行星轮代表整组行星机构；各挡的实际路线由离合器和制动器组合决定，并不是每挡都穿过同一套齿轮。',[12,38]),
  awd:path('沿后桥这一条支路追踪转矩','transfer center rear-shaft reardiff halfshaft cv hub',
    '分动箱里的中央差速机构把转矩分向前、后桥。沿后桥追踪，主减速器降低转速、增大转矩，轮间差速器允许左右后轮以不同转速转动。前桥另有一条并行传动路径。',[4,22,58]),
  suspension:path('路面冲击如何传到车身','tread hub-bearing knuckle lower coil-spring topmount tower',
    '以前轮越过凸起为例，轮端上移，控制臂随之摆动，弹簧受压储能。减振器同时工作，把一部分振动能转为热。这里只追踪一条垂向受力路径，其他连杆和副车架也承受载荷。',[4,21,29]),
  steering:path('从手上的转动到前轮偏转','wheel-steer column joint-steer rack-pinion rack trackrod end arm',
    '转向柱和中间轴传递转动。小齿轮推动齿条横移，拉杆经球头推拉转向节臂，车轮偏转。电动助力根据传感器信号补充力矩，驾驶员仍通过机械链控制车轮方向。',[20,36,63]),
  brakes:path('从踏板力到制动力矩','pedal booster master abs caliper pads disc tread',
    '踏板和助力器推动主缸建立液压，液压单元可以按轮调压。卡钳夹紧制动片，摩擦使制动盘减速并发热。真正让整车减速的主要外力，来自地面对轮胎的纵向作用力。',[19,18,15]),
  wheel:path('驱动力怎样到达接地处','halfshaft cv hub spokes rim bead carcass tread',
    '半轴通过外侧等速节的花键带动轮毂，轴承负责支承和导向。车轮螺栓提供夹紧力，连接面传递转矩；轮辐、轮辋和胎圈把载荷传给胎体。驱动时，胎面向后推地，地面对轮胎的反作用力向前。',[46,58,59,22]),
  shell:path('正面碰撞时的一条传力路径','bumper crashbox rail-body unibody',
    '以前部受撞为例，横梁把载荷分给左右吸能结构。吸能盒与纵梁可通过受控变形耗能，车身其余结构分散载荷、保护乘员空间。偏置碰撞时的路径会不同，约束系统还要控制人体的相对运动。',[4,3,11]),
  electric:path('起动时，电能怎样变成曲轴转动','battery solenoid starter startergear flexplate crank',
    '起动电磁开关推动小齿轮啮合，并接通起动机的大电流回路。电机经小齿轮和驱动盘齿圈带转曲轴。发动机自行运转后，起动机退出；发电机再由发动机带动给车载电网供电。',[27,23,28]),
  climate:path('跟着制冷剂绕行一圈','acpump condenser receiver txv evaporator suction acpump',
    '压缩机吸入低压蒸气并压缩。冷凝器向车外放热，制冷剂液化；经干燥和节流降压后，在蒸发器吸热、蒸发，再返回压缩机。车底排出的清水来自空气凝结，不是循环中的制冷剂。',[26,25,3]),
  access:path('雨刮如何把连续转动变成摆动','battery wipermotor wiperlink blade',
    '电机从低压电网取电。以常见连杆式雨刮为例，减速后的电机带动曲柄连续旋转，连杆往复推拉摇臂，让刮臂和刮片扫过有限的角度。清洗泵的水路与这条机械传动链分开。',[45,28,3]),
};

// One-based PDF viewer page numbers (not numbers printed in the document).
export const sourceHints={
  2:Object.fromEntries(['engine','air','gearbox','awd','suspension','wheel','brakes','electric'].map(key=>[key,[19,19,'美规车型对照表与主要装备']])),
  3:{
    cool:[351,352,'冷却液与安全提示'],gearbox:[165,167,'自动变速箱与驻车位置'],awd:[212,212,'4MATIC 全时四驱'],
    brakes:[74,78,'行驶安全系统、ABS、ESP 与 4ETS'],wheel:[384,386,'胎压警告与胎压监测'],shell:[49,54,'安全带与气囊'],
    electric:[157,160,'发动机起动与 ECO 自动启停'],climate:[138,145,'空调、除雾及内外循环'],access:[93,103,'车门、尾门与侧窗'],
  },
  4:{shell:[4,4,'车身与悬架材料清单'],suspension:[4,4,'前四连杆、后五连杆与副车架'],awd:[8,9,'行星齿轮式分动箱与 45:55 基础分配'],gearbox:[7,8,'动力系统与传动配置']},
  9:{engine:[19,23,'曲轴箱、油底壳、曲柄连杆与缸盖'],timing:[25,26,'链传动与凸轮轴调节'],air:[27,32,'进气、增压与旁通控制'],
    fuel:[33,42,'喷射系统和低压、高压供油'],oil:[53,54,'润滑系统与机油供给'],cool:[47,52,'发动机冷却回路'],
    brakes:[28,28,'真空系统'],electric:[24,24,'附件皮带传动'],climate:[24,24,'压缩机附件传动']},
  12:{gearbox:[8,11,'变速箱剖面、元件标注与 725.011 示例表'],engine:[30,32,'发动机与变矩器的动力连接'],electric:[14,19,'电液控制与信号传递']},
};
// More precise entry points for a selected component or experiment.
const topics={
  3:[['ets',78,78,'ETS / 4ETS 电子牵引系统'],['epb',181,183,'电动驻车制动器'],['isofix',64,66,'儿童座椅固定点与上拉带'],
    ['frontbag',53,54,'前排正面气囊'],['knee sidebag',54,54,'膝部气囊与座椅侧气囊'],['curtain',55,55,'侧窗气帘的区域与作用'],
    ['dsr',204,206,'DSR 陡坡缓降与适用条件'],['hold',203,204,'HOLD 停车保持'],['runflat',364,365,'MOExtended 轮胎与失压限制'],
    ['lift-motor',96,99,'尾门自动开闭与防夹限制'],['kick',98,99,'HANDS-FREE ACCESS 尾门感应'],
    ['bolts',391,392,'车轮螺栓与安装安全'],['fuses',377,378,'熔断器与保险丝盒'],['tailgate',96,100,'尾门'],
    ['windowmotor',100,103,'电动车窗'],['sunroof',103,108,'滑动天窗'],['wipermotor blade',133,136,'风窗洗涤与刮水器'],
    ['washer',352,352,'风窗洗涤液壶的加注口与翻盖'],['reservoir cap',351,352,'膨胀水箱、压力盖和安全提示']],
  4:[['coil-spring damper spring',7,8,'钢簧与可选空气悬架'],['shell bumper crashbox rail-body cross belt-seat frontbag curtain sidebag',9,9,'车身变形区与高强度乘员舱']],
  9:[['piston rod crank counter',22,22,'曲柄连杆总成'],['head',23,23,'气缸盖'],['sump',21,21,'油底壳'],['oilchain',25,25,'正时与油泵的链传动'],
    ['vacpump',28,28,'发动机真空泵与储气腔'],['accelerator',31,31,'踏板负荷信号与增压控制'],
    ['cool thermostat bypass-hose',47,49,'受控节温器、水泵与冷却回路'],['pump',48,48,'真空控制的主冷却液泵与暖机'],['belt pulley tensioner alternator acpump',24,24,'多楔带与附件驱动'],
    ['pcv pcv-part pcv-full',20,20,'曲轴箱通风：部分负荷与全开节气门的两条路径'],
    ['turbo-shaft compressor turbine wastegate diverter boost',29,32,'增压器与调节机构'],['o2front o2rear catalyst flex muffler',43,46,'排气、后处理与传感器'],
    ['hp-line',35,35,'高压管与油轨'],['lp-line',39,39,'燃油经过滤后流向高压泵'],
    ['fuel hpfp meter rail',33,35,'柱塞、供油计量阀与油轨'],['injector railpressure',33,38,'缸内喷射与高压部件'],['tank lowpump fuelfilter level canister purge',39,42,'燃油供给与蒸发排放系统'],
    ['ecu ckp camsensor knock can',55,58,'发动机管理与传感器'],['coil plug',59,60,'点火系统']],
  12:[['gears',11,11,'印刷页 10 · 725.011 齿比与六个换挡元件'],['converter stator runner impeller pendulum lockup',30,32,'变矩器、减振与锁止离合器'],
    ['input output',22,23,'动力流与轴系'],['sun planet carrier annulus planetary',33,34,'行星齿轮组'],['clutches brakepacks',35,36,'多片离合器与制动器'],
    ['atpump',25,26,'油泵与供油系统'],['vgs valvebody',14,19,'电液控制与阀体'],['pawl',37,43,'驻车棘爪及其控制']],
  66:[['pcv pcv-part pcv-full',1,1,'适用车型表与进气管总成部件清单（美规）']],
};
export function readingHint(ref,system,id){
  const row=topics[ref]?.find(([ids])=>ids.split(' ').includes(id));
  return row?row.slice(1):sourceHints[ref]?.[system];
}
