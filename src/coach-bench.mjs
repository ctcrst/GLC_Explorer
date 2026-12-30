import {partById} from './catalog.mjs';
import {features} from './coach-features.mjs';
import {pulleys,byWheel} from './poly-v.mjs';
import {panels} from './coach-shape.mjs';

// Offsets are local metres. The planetary rig's local Z is the car's X;
// using a world-space shift here would slide its pins sideways through teeth.
// The two engine columns keep each bank in cylinder order, from the same
// initial pose as a single extraction. This is not a service removal path.
function layout(scope,key){
  if(scope==='wheel')return key==='valve'?[0,.142,.353]:[0,0,({cap:.769,tyre:-.665,rim:0})[key]??.545];
  if(scope==='gear')return [0,0,({ring:-.299,carrier:-.115,sun:.221})[key]??.051];
  if(scope==='boost')return key==='bearing'?[0,.091,0]:[({coldShell:.22,hotShell:-.22,hot:-.081,cold:.081,shaft:0})[key],0,0];
  if(scope==='accessory'){
    if(key==='belt')return [0,0,0];
    const fixed=key.endsWith('Body'),id=fixed?key.slice(0,-4):key;
    // Two aligned layers flank the belt. Keep each support axially behind
    // its wheel but give the two smooth rollers their own row.
    const [y,z]=({pump:[.214,.142],alternator:[.214,-.248],guideRoller:[.076,.133],
      tensioner:[.076,-.206],pulley:[-.073,.111],acpump:[-.073,-.248]})[id];
    return [fixed?-.373:.373,y-byWheel[id].v,z+byWheel[id].u];
  }
  if(scope==='timing')return ({
    main:[-.36,0,.014],oil:[-.36,-.068,-.015],drive:[-.11,-.066,.013],
    upper:[0,.022,0],fixed:[.14,0,0],slider:[-.082,-.056,0],tension:[-.032,-.235,0],lower:[-.04,-.103,0],
    outGear:[-.023,-.01,0],inGear:[.023,-.01,0],outCam:[-.011,-.162,-.016],inCam:[.011,-.162,-.016],
    outValve:[.009,-.265,.027],inValve:[-.009,-.265,.027],pumpGear:[.079,.038,.023],pumpBody:[.266,-.008,0]
  })[key];
  if(scope==='diff')return ({
    crown:[0,0,-.313],case:[0,0,-.209],pinion:[.084,-.077,.25],cross:[0,0,0],
    upper:[0,.067,0],lower:[0,-.067,0],left:[0,0,-.059],right:[0,0,.065],
    leftAxle:[0,0,-.399],rightAxle:[0,0,.226]
  })[key];
  if(scope==='susp')return ({
    fork:[.14,.19,0],arm:[.17,-.018,0],radius:[.133,.078,0],tie:[.089,.119,0],
    corner:[-.383,.095,.37],spring:[.604,.012,0],barrel:[.604,-.144,0],
    rod:[.857,-.138,0],top:[.604,.146,0]
  })[key];
  if(scope==='fluid'){
    const stack=key==='piston'?5:Number(key.slice(-1));
    return [({shaft:-.587,pump:-.242,stator:-.103,runner:.045})[key]??(.115+.062*stack),0,0];
  }
  if(scope==='brake')return ({outer:[-.107,.012,.44],frame:[-.184,.018,-.357],
    pad0:[-.01,-.058,-.129],pad1:[-.02,0,.236],disc:[0,0,0],hub:[0,.028,-.302]})[key];
  if(scope==='engine'){
    const bank=-.324,lower=.324;
    if(key==='valveSeats')return [bank,-.084,0];
    if(key==='liners')return [bank,-.152,0];
    if(key==='plugs')return [bank,.081,0];
    if(key.startsWith('cam'))return [bank,.137,key==='cam0'?-.093:.093];
    if(key.startsWith('valve'))return [bank,-.015,Number(key.slice(5))<8?-.093:.093];
    if(key.startsWith('spring'))return [bank,.084,Number(key.slice(6))<8?-.093:.093];
    if(key.startsWith('piston'))return [lower,.259,0];
    if(key.startsWith('rod'))return [lower,.15,0];
    if(key==='bearings')return [lower,.046,0];
    if(key==='crank')return [lower,-.089,0];
  }
}

// Pick by physical instance rather than the part dictionary: the four wheels
// share geometry, and valves of the same type have different mounting points.
export function makeTray(car,scope){
  const pieces=[];
  const add=(key,name,part,group,delta=[0,.35,0],feature=features[key])=>pieces.push({
    key,name:name||feature?.name||partById.get(part).name,part,role:feature?.role,
    bodies:Array.isArray(group)?group:[group],delta,spread:feature?.spread||layout(scope,key)
  });
  const direct=(g,id)=>g.children.filter(o=>o.isMesh&&(!id||o.userData.part===id));
  // Only split at a rigid joint or a named feature, never at a material
  // boundary. A single housing may combine chrome, rubber and several metals.
  function sections(parent,delta,alias={}){
    const buckets=new Map();
    for(const o of direct(parent)){
      const id=o.userData.feature||o.userData.part,key=alias[id]||id;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(o);
    }
    for(const [key,group] of buckets){
      const id=group[0].userData.part;
      const title={body:'承载式车身与立柱',walls:'机舱隔板与护板',column:'上转向柱与拨杆',
        'cool-hose':'散热器进回水管',lines:'机舱管路',sunroof:'全景天窗外板',vent:'仪表台出风口',washer:'清洗液壶、加注盖与电泵',
        'rail-body':'机舱纵梁',fuses:'熔断器盒与接线端',accelerator:'加速踏板',latch:'机舱盖锁座',muffler:'排气管与消声器'}[key];
      const shift=/^(frontBumper|grille|headlamp)/.test(key)?[.54,0,0]:/^(rearBumper|lampOuter)/.test(key)?[-.54,0,0]:key==='body'?[0,1.23,0]:delta;
      add(key,title,id,group,shift);
    }
  }
  if(scope==='car'){
    const {fixed,leaves,bay,cabin,road:r}=car;
    for(const [key,leaf] of Object.entries(leaves)){
      const {name,part,side}=panels[key];
      const struts=car.supports.filter(t=>t.leaf===leaf).flatMap(t=>[t.tube,t.rod]);
      add(key,key==='hatch'?'后备厢尾门':name,part,[leaf,...struts],side?[0,.12,side*.62]:[key==='hood'?.25:-.4,.58,0]);
    }
    sections(fixed,[0,.5,0],{unibody:'body','pillar-c':'body','pillar-b':'body','pillar-a':'body','rail-body':'body'});
    sections(cabin.dash,[0,.35,0]);
    add('hand','三辐方向盘','wheel-steer',cabin.wheel,[-.26,.1,0]);
    cabin.seats.forEach((g,i)=>add('seat'+i,g.name,'belt-seat',g,undefined,features[g.children[0].userData.feature]));
    add('belts','座椅安全带','belt-seat',direct(cabin.seating));
    add('floor',cabin.floor.name,'unibody',cabin.floor,undefined,features.carpet);
    add('cargo','行李厢内衬与地板','unibody',cabin.cargo,[-.35,.42,0]);
    car.wheels.forEach((w,i)=>{
      const corner=w.base.name.slice(0,2),out=[0,.03,.59*w.s];
      add('wheel'+i,corner+'车轮','rim',w.wheel,out);
      add('caliper'+i,corner+'制动钳','caliper',w.caliper,[i<2?-.15:.15,.05,.28*w.s]);
      add('rotor'+i,corner+'制动盘与轮毂','disc',w.rotor,out);
      add('knuckle'+i,corner+r.knuckles[i].name,i<2?'knuckle':'carrier-r',r.knuckles[i],out);
      add('axle'+i,corner+'半轴','halfshaft',r.halves[i],out);
    });
    for(const key of ['cover','air','radiator','head','block','accessory']){
      sections(bay[key],key==='radiator'||key==='accessory'?[.38,0,0]:[0,.42,0]);
    }
    sections(bay.walls,[0,.36,0],{unibody:'walls','cool-hose':'lines'});
    for(const g of [r.suspension,r.exhaust,r.gearbox,r.output,r.converter])sections(g,[0,-.44,0]);
    for(const [key,part] of Object.entries({steeringBox:'eps',rack:'rack',transfer:'transfer'}))add(key,r[key].name,part,r[key],[0,-.44,0]);
    add('lowerColumn',r.column.root.name,'column',r.column.root);
    for(const i of [0,1]){
      add('tie'+i,(i?'右':'左')+'转向横拉杆','trackrod',r.ties[i],[0,0,i?.31:-.31]);
      add('diff'+i,r.diffs[i].name,i?'reardiff':'frontdiff',r.diffs[i],[0,-.36,0]);
      add('shaft'+i,r.shafts[i].name,i?'rear-shaft':'front-shaft',r.shafts[i],[0,-.34,0]);
    }
  }else if(scope==='gear'){
    const g=car.internals.gear;
    add('sun','太阳轮','sun',g.sun,[0,0,.14]);
    add('ring','内齿圈','annulus',g.ring,[0,0,-.15]);
    add('carrier','行星架与销轴','carrier',g.carrier,[0,0,-.08]);
    g.planets.forEach((o,i)=>add('planet'+i,`行星轮 ${i+1}`,'planet',o,[0,0,.09]));
  }else if(scope==='engine'){
    const {mechanism,train,liners,cams,valves}=car.internals.motor;
    const up=[0,.098,0];
    cams.forEach((o,i)=>add('cam'+i,o.name,i?'exhaust-cam':'intake-cam',o,up));
    add('plugs','四缸火花塞组','plug',direct(mechanism,'plug'),up);
    valves.forEach(({cylinder,phase,head,retainer,follower,spring},i)=>{
      const name=`${cylinder} 缸 · ${head.name} ${i%2+1}`;
      add('valve'+i,name,phase?'outlet':'inlet',head,[0,-.14,0]);
      add('spring'+i,name+' 弹簧与从动件','spring-v',[retainer,follower,spring],up);
    });
    add('valveSeats','气门座组','seat',direct(mechanism,'seat'),up);
    add('liners','缸孔示意层','liner',liners,[0,.19,0]);
    train.cylinders.forEach(({piston,rod},i)=>{
      add('piston'+i,`${i+1} 缸 · 活塞`,'piston',piston,[0,.18,0]);
      add('rod'+i,`${i+1} 缸 · 连杆`,'rod',rod,[0,.13,0]);
    });
    add('bearings','主轴承组','main-bearing',direct(train.root),[0,-.11,0]);
    add('crank','曲轴与平衡重','crank',train.rotor,[0,-.17,0]);
  }else if(scope==='lifter'||scope==='tail'||scope==='wiper'||scope==='oil'||scope==='fuel'){
    for(const p of car.internals[scope].parts)add(p.key,p.name,p.part,p.body,p.delta,p);
  }else if(scope==='accessory'){
    const d=car.internals.accessory;
    add('belt',d.belt.name,'belt',d.belt,[.24,0,0]);
    for(const w of pulleys){
      const k=w.id,part=k==='guideRoller'?'belt':k;
      const role=w.sign>0?'带背接触光滑的轮面，滚轮绕固定轴线转动，转向与曲轴相反。':
        k==='pulley'?'曲轴前端的带轮以摩擦带动多楔带，驱动外部附件。':'槽面承接多楔带的纵肋，靠摩擦取力。带速相同，轮越小，转得越快。';
      const body=k+'Body';
      add(k,d[k].name,part,d[k],[.15,0,0],{role});
      const support={
        guideRoller:'固定轴栓把滚轮定位在发动机前端。外圈随皮带转动，轴栓和座不转。',
        tensioner:'支臂把弹簧预紧力传到滚轮，补偿带长变化。稳态演示中支臂角度保持不变。',
        pulley:'支承曲轴前端。外部支座固定，轴颈与带轮转动。',
        pump:'泵壳形成进、出水通道。带轮通过泵轴带动里面的叶轮转动，壳体本身不转。',
        alternator:'开槽的外壳支承轴承并帮助散热。定子绕组固定，转子磁场相对它旋转。',
        acpump:'外壳支承压缩机构并连接高低压管路。带轮旋转不代表压缩机始终满负荷工作。'
      }[k];
      add(body,d[body].name,part,d[body],[-.14,0,0],{role:support});
    }
  }else if(scope==='timing'){
    const d=car.internals.timing;
    for(const [key,part] of Object.entries({inValve:'camvalve',outValve:'camvalve',tension:'tension',slider:'guide',
      upper:'guide',fixed:'guide',main:'chain',inGear:'phaser',outGear:'phaser',inCam:'intake-cam',outCam:'exhaust-cam',
      lower:'oilchain',oil:'oilchain',drive:'crank',pumpGear:'oilpump',pumpBody:'oilpump'})){
      const role=({drive:'曲轴同端的两列齿分别牵引长链和短链，二者共用输入转角。',
        slider:'接收液压张紧器的推力，从链背一侧压住正时链，限制松边摆动。',
        lower:'短链导轨约束机油泵驱动链的运动路径，不承担控制凸轮轴正时的任务。',
        pumpGear:'短链拉动这个链轮，链轮通过轴将转矩传给机油泵转子。'})[key];
      add(key,d[key].name,part,d[key],[0,0,key==='pumpBody'||key.endsWith('Cam')?-.172:.16],{role});
    }
  }else if(scope==='diff'){
    const d=car.internals.diff;
    for(const [key,part,delta] of [
      ['pinion','pinion',[.161,0,0]],['crown','crown',[0,0,-.144]],['case','reardiff',[0,0,-.159]],
      ['leftAxle','halfshaft',[0,0,-.177]],['rightAxle','halfshaft',[0,0,.177]],
      ['left','sidegear',[0,0,-.138]],['right','sidegear',[0,0,.138]],
      ['upper','spider',[0,.122,0]],['lower','spider',[0,-.122,0]],['cross','spider',[0,.155,0]]
    ]){
      const g=key==='case'?d.casework:d[key];
      const about=key==='cross'?{role:'销轴随壳转动，支承两只差速小齿轮。两轮不同速时，小齿轮还绕这条销轴自转。'}:
        key==='case'?{role:'大齿圈带动壳体和销轴旋转。这里去掉了部分壳壁，便于观察齿轮。'}:undefined;
      add(key,g.name,part,g,delta,about);
    }
  }else if(scope==='susp'){
    const {links,corner,coil,barrel,rod,top}=car.internals.susp;
    add('fork',null,'wishbone',links[0].body,[0,.165,0]);
    add('arm',null,'lower',links[2].body,[0,-.16,0]);
    add('radius',null,'radius',links[3].body,[-.23,0,0]);
    add('tie',null,'trackrod',links[4].body,[.22,0,0]);
    add('corner',corner.name,'knuckle',corner,[0,0,.24]);
    add('top',top.name,'topmount',top,[0,.15,0]);
    add('spring',null,'coil-spring',coil,[0,.24,0]);
    add('rod',rod.name,'damper',rod,[0,.23,0],{role:'活塞杆连上支座。活塞相对工作缸运动，迫使油液跨过阀口，产生阻尼力。'});
    add('barrel',barrel.name,'damper',barrel,[0,-.2,0],{role:'工作缸底部随弹簧控制臂移动，剖开的观察窗让你能看到活塞。下座托住弹簧。'});
  }else if(scope==='fluid'){
    const {pump,runner,stator,shaft,pack}=car.internals.fluid;
    const left=[-.19,0,0],right=[.15,0,0];
    add('shaft',shaft.name,'input',shaft,left);
    add('pump',pump.name,'impeller',pump,left);
    add('stator',stator.name,'stator',stator,left);
    add('runner',runner.name,'runner',runner,right);
    pack.forEach((g,i)=>{
      const friction=i===1||i===3,piston=i===5;
      const role=piston?'锁止油压推动活塞，压紧交错的钢片与摩擦片。':friction?'跟随涡轮侧。片组压紧时，从钢片接收转矩，传向输入轴。':'跟随发动机侧。锁止活塞施压后，与相邻摩擦片共同传递转矩。';
      add(piston?'piston':'plate'+i,g.name,'lockup',g,right,{role});
    });
  }else if(scope==='boost'){
    const {cold,hot,rotor,casing,flows}=car.internals.turbo;
    const effects=new Set(flows.flatMap(f=>[...f.arrows,...f.particles]));
    const shell=id=>direct(casing,id).filter(o=>!effects.has(o));
    const left=[-.095,0,0],right=[.095,0,0];
    add('coldShell','压气机壳体','compressor',shell('compressor'),right);
    add('hotShell','涡轮壳体','turbine',shell('turbine'),left);
    add('cold','压气机叶轮','compressor',cold,right);
    add('hot','涡轮叶轮','turbine',hot,left);
    add('shaft','增压器转轴','turbo-shaft',direct(rotor),right);
    add('bearing','中间体轴承与油路','turbobearing',direct(casing,'turbobearing'),[0,.07,0]);
  }else if(scope==='wheel'){
    const {rubber,alloy}=car.wheels[1];
    const out=[0,0,.17];
    add('cap','轮心盖','rim',alloy.children.filter(o=>o.userData.feature==='hubCap'),out,features.hubCap);
    for(let i=0;i<5;i++)add('bolt'+i,null,'bolts',alloy.children.filter(o=>o.userData.feature==='bolt'+i),out);
    add('tyre','轮胎','tread',rubber,[0,0,.32]);
    add('valve','气门嘴','valve',direct(alloy,'valve'),[0,.1,.14]);
    add('rim','轮辋与轮辐','rim',alloy.children.filter(o=>!o.userData.feature&&o.userData.part!=='valve'),[0,0,-.32]);
  }else if(scope==='brake'){
    const {shell,rotor,caliper,pads}=car.wheels[1];
    add('outer','制动钳外壳','caliper',shell,[-.13,0,.08]);
    add('frame','制动钳桥架','caliper',direct(caliper),[-.14,0,0]);
    pads.forEach((g,i)=>add('pad'+i,g.name,'pads',g,[0,0,i?.092:-.092]));
    add('disc','通风制动盘','disc',direct(rotor,'disc'),[0,0,.16]);
    add('hub','轮毂与安装面','hub',direct(rotor,'hub'),[0,0,-.1]);
  }
  return pieces;
}
