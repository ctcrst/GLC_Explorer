import {limit,setHinge} from './coach-shape.mjs';
import {driveAt,steer,internals} from './coach-motion.mjs';
import {smooth} from './coach-kit.mjs';
import {brakeAt,createTurbo} from './coach-cycles.mjs';
import {createSuspension} from './coach-suspension.mjs';
import {createOil} from './coach-oil.mjs';
import {createFuel} from './coach-fuel.mjs';
import {createAccessory} from './coach-accessory.mjs';
import {createLifter,createTail,createWiper} from './coach-closures.mjs';
import {tailAt,windowAt,wiperAt} from './closures.mjs';
import {createTiming} from './coach-timing.mjs';
import {createDifferential} from './coach-diff.mjs';
import {createConverter} from './coach-fluid.mjs';
import {createNine} from './coach-nine.mjs';
import {makeTray} from './coach-bench.mjs';

// An exploded teaching sequence, deliberately not a workshop removal order.
// The paired assembly list below gives each instruction a real rigid body to move.
export const sequence=[
  ['整车与基准','unibody','前置纵置发动机位于两前轮之间。先认清车头、座舱与后桥，随后逐层移开遮挡，观察车内的力怎样传递。',39,16],
  ['抬起机舱盖','hinge','机舱盖绕风挡下缘附近的铰链转动。内侧加强筋让薄板保持刚度，隔音衬垫朝向发动机。',55,22],
  ['翻起尾门','tailgate','尾门连同后风窗、扰流板和内侧灯组向上翻。注意车身两侧的外尾灯没有跟着动。',-52,18],
  ['移开前门','hinge','上、下铰链共同确定转轴。门内饰、侧窗、外后视镜和锁扣随门总成移动，门槛留在车身上。',23,28],
  ['移开后门','check','后门边缘沿后轮拱收进。限位器控制开度，铰链承重；两者的职责不同。',-29,26],
  ['抬升车身外层','unibody','沿门框看 A、B、C 柱与门槛的联系。这里把焊接结构分层显示，承载式车身并不能像外壳一样整件掀起。',24,13],
  ['仪表台与方向盘','wheel-steer','驾驶员从左侧方向盘输入转矩，转向柱将它传向转向机。空调出风口和中控台也在这一层。',-129,30],
  ['座椅与安全带','belt-seat','座椅用安装点把乘员载荷传给地板。安全带通过卷收器、锁扣和锚点限制碰撞时的相对运动。',28,22],
  ['地板与行李厢','sill','抬离地毯与行李厢内衬，沿中央通道寻找纵向传动轴。地板与侧边门槛共同参与车身受力。',-26,27],
  ['四轮向外移出','rim','沿半轴方向移开轮胎和轮圈。轮辋承托胎圈，轮辐把轮辋和轮心连起来；制动盘仍留在轮毂上。',24,33],
  ['让卡钳离开盘面','caliper','卡钳固定在转向节或轮架一侧。液压力推动活塞，摩擦片夹住旋转的盘，把动能转化为热。',25,23],
  ['分离制动盘与轮毂','disc','制动盘随轮毂转，轮毂靠轴承支承。边缘两层摩擦面之间是通风道，空气从中流过并带走热量。',-16,27],
  ['前后悬架与转向','lower','前轮靠上控制臂、下部连杆和转向拉杆导向，后轮由五连杆约束。弹簧承重，减振器抑制往复振动。',20,18],
  ['油箱与排气通道','muffler','排气经涡轮和催化器、柔性节向后通往消声器。油箱储存燃油，和排气管是两套互不相通的路径。',-21,30],
  ['两根纵轴与前后桥','rear-shaft','分动器分别连接前后传动轴。主减速器改变转矩方向，桥差速器允许左右半轴以不同转速转动。',28,31],
  ['分动器与中央差速','transfer','这里分出通往前桥的支路。45 : 55 是基础前后转矩分配，不是转速比，也不表示各车轮一定得到固定转矩。',-36,22],
  ['变矩器与九挡变速箱','converter','泵轮、涡轮和导轮使起步时可以有转速差。锁止离合器接合后，动力可以机械传至变速箱输入端。',-18,28],
  ['展开一排行星机构','planet','把教学单排沿输入轴拉开，找出太阳轮、三个行星轮、行星架和内齿圈。它解释啮合关系，不代表整台 9G 的四排装配。',42,22],
  ['前端冷却模块','radiator','从车头方向分开散热器和风扇。发动机冷却液与增压空气低温回路各走各的流道，空气带走热量。',44,28],
  ['取下发动机装饰罩','head','外罩负责遮蔽和隔声，并不密封燃烧室。向下看，可以分辨四个点火线圈、缸盖和两侧的气路。',36,27],
  ['进气、增压与排气','compressor','废气涡轮与进气压气机共轴，传递的是机械功，不是两股气体。进气经过冷却和节流才到达歧管。',-38,29],
  ['缸盖与附件','head','缸盖封住气缸上端，布置进排气道和火花塞。前端的附件带轮不是控制配气相位的正时链。',35,20],
  ['剖开缸体','block','把外层铸件与油底壳移到旁边，保留气缸轮廓。活塞在缸内往复，连杆把推力传向偏置的曲柄销。',22,19],
  ['抬升双凸轮轴机构','intake-cam','每缸两进两排，四缸共十六个气门。凸轮轴每转一圈，曲轴转两圈。切到机械运转可逐度观察。',24,11],
  ['抽出活塞组','piston','四个活塞沿缸轴抬起。上部的环组帮助密封和控制机油，活塞销是活塞与连杆小头之间的铰接点。',14,14],
  ['连杆与曲轴','rod','连杆大头环抱偏心曲柄销，小头连接活塞。分开后看曲柄的相位：一、四缸同升同降，二、三缸与它们相反。',26,16]
].map(([title,part,detail,az,el],i)=>({title,part,detail,az,el,i}));

const rigs=new WeakMap();
export function exhibition(car){
  // Always take the rest pose once. Re-entering after an isolated part must
  // not use its current exploded transform as a new assembly datum.
  if(rigs.has(car))return rigs.get(car);
  const {leaves:l,road:r,bay:b,cabin:c,wheels:w,fixed}=car;
  const all=car.root.children,external=[fixed,...Object.values(l),car.holder];
  const bell=r.gearbox.children.filter(o=>o.userData.feature==='bell');
  const trim=[c.dash,c.cargo,c.floor,c.seating];
  const base=new Map(),faders=new Map(),defaults=new Map();
  const plan=[[[fixed]],[ [l.hood,[.248,.245,0]] ],[[l.hatch,[-.284,.281,0]]],
    [[l.fl,[.088,.148,-.694]],[l.fr,[.088,.148,.694]]],[[l.rl,[-.163,.148,-.694]],[l.rr,[-.163,.148,.694]]],
    [[fixed,[0,1.23,0]]],[[c.dash,[.044,.93,0]]],[[c.seating,[0,.927,0]]],[[c.floor,[0,.973,0]],[c.cargo,[-.166,1.161,0]]],
    w.map(v=>[v.wheel,[0,.079,v.s*.736]]),w.map((v,i)=>[v.caliper,[(i<2?-1:1)*.12,.25,v.s*.364]]),
    w.map(v=>[v.rotor,[0,.046,v.s*.46]]),
    [r.suspension,r.steeringBox,r.column.root,r.rack,...r.ties,...r.knuckles].map(g=>[g,[0,-.531,0]]),
    [[r.exhaust,[0,.702,.059]]],
    [...r.diffs,...r.shafts,...r.halves].map(g=>[g,[0,-.503,-.206]]),
    [[r.transfer,[-.389,.26,-.11]]],[[r.gearbox,[-.685,.04,0]],[r.converter,[-.316,.39,0]]],null,
    [[b.radiator,[.414,0,0]],[b.walls,[0,-.556,0]]],[[b.cover,[0,.342,0]]],[[b.air,[0,.292,.512]]],
    [[b.head,[0,.317,0]],[b.accessory,[.248,0,0]]],[[b.block,[-.048,-.345,0]]],null,null,null];
  let engine,gears;
  const anchors=[...all,r.output,...w.flatMap(q=>[q.wheel,q.caliper,q.rotor,q.rubber,q.alloy,q.spin,q.shell,...q.pads]),...r.knuckles];
  function remember(g){base.set(g,{p:g.position.clone(),q:g.quaternion.clone(),seen:g.visible});}
  for(const g of anchors)remember(g);
  function mechanisms(){
    if(engine)return;
    ({motor:engine,gear:gears}=internals(car));
    plan[17]=[[gears.ring,[0,0,-.156]],[gears.sun,[0,0,.139]],[gears.carrier,[0,0,-.078]],...gears.planets.map(g=>[g,[0,0,.037]])];
    plan[23]=[[engine.mechanism,[0,.104,0]]];
    plan[24]=engine.train.cylinders.map(v=>[v.piston,[0,.216,0]]);
    plan[25]=engine.train.cylinders.map(v=>[v.rod,[0,.169,0]]);
    for(const g of [engine.root,gears.root,engine.mechanism,...plan[17].map(t=>t[0]),...plan[24].map(t=>t[0]),...plan[25].map(t=>t[0])])remember(g);
  }
  const fadeSlots=new Map();
  function reset(){
    fadeSlots.clear();
    for(const [o,m] of defaults)o.material=m;defaults.clear();
    for(const [o,{p,q,seen}] of base){o.visible=seen;o.position.copy(p);o.quaternion.copy(q);}
    c.hand.rotation.x=0;r.column.turn(0);
    if(engine){engine.setAngle(65);gears.setAngle(0,0);engine.liners.visible=true;for(const o of engine.charges)o.visible=true;}
    car.updateSupports();
  }
  function fade(g,opacity){
    if(opacity===0){g.visible=false;return;}
    if(opacity===1)return;
    g.traverseVisible(o=>{
      if(!o.isMesh)return;
      const mat=o.material;defaults.set(o,mat);
      // Pool one material per simultaneous opacity, not per frame. Two
      // interrupted extractions of parts with the same finish fade separately.
      if(!fadeSlots.has(opacity))fadeSlots.set(opacity,fadeSlots.size);
      const slot=fadeSlots.get(opacity);
      if(!faders.has(mat))faders.set(mat,[]);
      const pool=faders.get(mat);
      if(!pool[slot]){
        const copy=mat.clone();copy.transparent=true;copy.depthWrite=false;copy.forceSinglePass=true;
        pool[slot]=copy;
      }
      const copy=pool[slot];
      copy.color.copy(mat.color);copy.metalness=mat.metalness;copy.roughness=mat.roughness;
      copy.emissiveIntensity=mat.emissiveIntensity;copy.opacity=mat.opacity*opacity;o.material=copy;
    });
  }
  function free(angles,layer='full',ports){
    prepare(ports);
    for(const [id,g] of Object.entries(l))setHinge(g,id,angles[id]||0);
    car.updateSupports();
    if(layer==='glass')for(const g of external)fade(g,.154);
    if(layer==='bare'){
      for(const g of [...external,...trim,b.walls,r.exhaust])g.visible=false;
    }
    return all.filter(g=>g.visible);
  }
  function only(groups){
    const path=new Set();for(const g of groups)for(let o=g;o;o=o.parent)path.add(o);
    function filter(g){
      if(groups.includes(g))return;
      for(const child of g.children){child.visible=path.has(child);if(child.visible)filter(child);}
    }
    const altered=[];
    car.root.traverse(o=>{if(!base.has(o))altered.push([o,o.visible]);});
    filter(car.root);
    return ()=>{for(const [o,v] of altered)o.visible=v;};
  }
  let restore=null;
  function prepare(ports){restore?.();restore=null;reset();car.setGlass(ports);}
  function shift(g,d,v){
    const {p}=base.get(g);g.position.set(p.x+d[0]*v,p.y+d[1]*v,p.z+d[2]*v);
  }
  function step(time,solo=false){
    if(time>16)mechanisms();prepare();
    const x=limit(time,0,sequence.length-1),index=Math.ceil(x);
    if(!index)return [fixed];
    const t=x-index+1;
    if(engine){
      gears.root.visible=index===17||index===18&&t<.76;
      engine.root.visible=index>=22;
      if(index>=24)for(const o of [...engine.charges,...engine.flashes,engine.liners])o.visible=false;
      // The gearbox insert is only a fraction of the size of the engine bay.
      // Clear the bay while the single-row mechanism is in the foreground.
      if(index===17||index===18){
        const alpha=index===17?1-smooth(.02,.56,t):smooth(.36,.86,t);
        for(const g of Object.values(b))fade(g,alpha);
      }
    }
    car.holder.visible=index===1;
    for(let j=1;j<=index;j++){
      const a=j===index?t:1,progress=smooth(0,1,a);
      for(const [g,d] of plan[j]){
        if(j<index-1||j<index&&t>=.76){g.visible=false;continue;}
        if(j===1||j===2){
          setHinge(g,j===1?'hood':'hatch',smooth(0,.78,a));
          shift(g,d,smooth(.68,1,a));
        }else shift(g,d,progress);
        if(j<index)fade(g,1-smooth(.01,.76,t));
      }
    }
    if(index===1){car.updateSupports();car.holder.visible=t<.67;}
    // One door/wheel station instead of framing the empty space between four hubs.
    const items=solo&&[3,4,9,10,11].includes(index)?[plan[index][1]]:plan[index];
    const focus=items.map(pair=>pair[0]);
    if(solo)restore=only(focus);
    return focus;
  }
  function explode(fraction){
    prepare();const t=limit(fraction);
    const place=(g,x,y,z)=>shift(g,[x,y,z],t);
    car.holder.visible=t<.015;
    place(fixed,-.121,1.96,0);
    place(l.hood,.56,2.434,0);place(l.hatch,-.819,2.494,0);
    for(const s of [-1,1]){
      place(s<0?l.fl:l.fr,.413,1.08,1.06*s);
      place(s<0?l.rl:l.rr,-.307,1.08,1.06*s);
    }
    place(c.dash,.127,.935,0);place(c.seating,0,1.139,0);place(c.floor,0,.754,0);place(c.cargo,-.22,.881,0);
    place(b.walls,.579,.83,0);place(b.radiator,.991,.157,0);place(b.cover,.577,1.285,0);place(b.head,.577,.734,0);
    place(b.block,.577,.327,0);place(b.accessory,.821,.337,0);place(b.air,.577,.534,.692);
    place(r.converter,.273,.272,0);place(r.gearbox,0,.191,0);place(r.transfer,-.309,.143,0);
    for(const g of [...r.shafts,...r.diffs,...r.halves])place(g,0,-.23,0);
    place(r.exhaust,-.074,-.79,0);
    for(const q of w){place(q.wheel,0,0,q.s*1.238);place(q.caliper,-.154,.237,q.s*.51);place(q.rotor,0,0,q.s*.714);}
    return all.filter(g=>g.visible);
  }
  function motion(key,angle,mode=0,ratio=6,{shell=false,bias=0,offsets,single=0,corner=1,coupling=1,rpm=key==='oil'?1500:1800,eccentric=4,cutoff=35,advance=0,retard=0,compact=false,amplitude,tyre,detail,installed=false}={}){
    if(installed&&!compact&&(key==='wiper'||key==='lifter')){
      const glass=key==='lifter',m=glass?windowAt(angle):wiperAt(angle);
      free({},'full',glass?{fr:m.open}:{wipe:angle});return m;
    }
    if(key==='tail'&&!detail&&!compact){
      const m=tailAt(angle);free({hatch:m.open});return m;
    }
    mechanisms();prepare();
    if(key==='lifter'||key==='wiper'||key==='tail'||key==='oil'||key==='fuel'){
      const create={lifter:createLifter,wiper:createWiper,tail:createTail,oil:createOil,fuel:createFuel}[key];
      const device=car.internals[key]??=create(car.root,car.materials);
      if(!base.has(device.root))remember(device.root);
      for(const o of all)o.visible=o===device.root;
      if(key==='fuel')return device.setAngle(angle,cutoff,compact);
      if(key==='oil')return device.setAngle(angle,eccentric,rpm);
      return device.setAngle(angle,compact);
    }
    if(key==='accessory'){
      const device=car.internals.accessory??=createAccessory(car.root,car.materials);
      if(!base.has(device.root))remember(device.root);
      for(const o of all)o.visible=o===device.root;
      return device.setAngle(angle,rpm,compact);
    }
    if(key==='timing'){
      const device=car.internals.timing??=createTiming(car.root,car.materials);
      if(!base.has(device.root))remember(device.root);
      for(const o of all)o.visible=o===device.root;
      return device.setAngle(angle,advance,retard);
    }
    if(key==='diff'){
      const diff=car.internals.diff??=createDifferential(car.root,car.materials);
      if(!base.has(diff.root))remember(diff.root);
      for(const o of all)o.visible=o===diff.root;
      return diff.setAngle(angle,corner,offsets,detail);
    }
    if(key==='susp'){
      const fixture=car.internals.susp??=createSuspension(car);
      if(!base.has(fixture.root))remember(fixture.root);
      for(const o of all)o.visible=o===fixture.root;
      return fixture.setAngle(angle,{amplitude,tyre,detail});
    }
    if(key==='fluid'){
      const converter=car.internals.fluid??=createConverter(car.root,car.materials);
      if(!base.has(converter.root))remember(converter.root);
      for(const o of all)o.visible=o===converter.root;
      return converter.setAngle(angle,coupling,offsets,compact);
    }
    if(key==='nine'){
      const gearbox=car.internals.nine??=createNine(car.root,car.materials);
      if(!base.has(gearbox.root))remember(gearbox.root);
      for(const o of all)o.visible=o===gearbox.root;
      return gearbox.setAngle(angle,ratio,offsets,single);
    }
    if(key==='brake'){
      const corner=w[1];
      for(const o of all)o.visible=o===corner.base;
      corner.wheel.visible=false;r.knuckles[1].visible=false;
      return brakeAt(corner,angle);
    }
    if(key==='boost'){
      if(!car.internals.turbo){
        car.internals.turbo=createTurbo(car.root,car.materials);
        remember(car.internals.turbo.root);
      }
      const turbo=car.internals.turbo;
      for(const o of all)o.visible=o===turbo.root;
      return turbo.setAngle(angle);
    }
    if(key==='engine'||key==='gear'){
      for(const o of all)o.visible=false;
      if(key==='gear'){gears.root.visible=true;return gears.setAngle(angle,mode);}
      engine.root.visible=true;return engine.setAngle(angle,true,advance,retard);
    }
    const display=key==='steer'?[r.steeringBox,r.column.root,r.rack,...r.ties,...w.slice(0,2).map(q=>q.base),c.wheel]:
      [engine.root,r.converter,r.gearbox,r.transfer,...r.shafts,...r.halves,...r.diffs,...w.map(q=>q.base)];
    if(key==='steer'){
      for(const o of all)o.visible=false;
      for(const g of display)if(g!==c.wheel)g.visible=true;
      c.dash.visible=true;
      const parts=c.dash.children.filter(g=>g!==c.wheel);for(const g of parts)g.visible=false;
      restore=()=>{for(const g of parts)g.visible=true;};
      return steer(car,Math.sin(angle*Math.PI/180));
    }
    for(const o of all)o.visible=display.includes(o);
    if(shell)for(const g of external){g.visible=true;fade(g,.092);}
    for(const o of bell)o.visible=false;
    restore=()=>{for(const o of bell)o.visible=true;};
    engine.setAngle(angle);return driveAt(car,angle,ratio,bias);
  }
  const trays=new Map();let owners;
  function tray(scope){
    if(!trays.has(scope)){
      const pieces=makeTray(car,scope),map=new Map();
      for(const p of pieces)for(const body of p.bodies)map.set(body,p);
      trays.set(scope,{pieces,map});
    }
    return trays.get(scope);
  }
  function unitAt(mesh,scope){return pieceAt(mesh,tray(scope).map);}
  function pieceAt(mesh,map=owners){
    for(let o=mesh;o;o=o.parent)if(map?.has(o))return map.get(o);
    return null;
  }
  function bench(scope,removed={},solo='',fraction=0){
    // Always start a new take from the assembly datum. A reversed animation,
    // a solo view or a switch to another bench must not accumulate offsets.
    if(scope==='car'||scope==='wheel')prepare();else motion(scope,scope==='engine'?65:0,0,6,{compact:true});
    const {pieces,map}=tray(scope);owners=map;
    const selected=solo?pieces.filter(p=>p.key===solo):pieces;
    const revert=only(selected.flatMap(p=>p.bodies)),moved=[];
    const separation=limit(fraction);
    if(!solo)for(const {key,bodies,delta,spread} of selected){
      const distance=removed[key]||0;
      if(!distance&&!(separation&&spread))continue;
      for(const g of bodies){
        if(distance<1){
          moved.push([g,g.position.clone()]);
          g.position.x+=distance*delta[0];g.position.y+=distance*delta[1];g.position.z+=distance*delta[2];
          if(spread){
            g.position.x+=separation*spread[0];g.position.y+=separation*spread[1];g.position.z+=separation*spread[2];
          }
        }
        fade(g,1-smooth(.42,1,distance));
      }
    }
    restore=()=>{revert();for(const [g,p] of moved)g.position.copy(p);};
    return pieces;
  }
  const api={step,explode,motion,free,bench,pieceAt,unitAt,
    dispose:()=>{prepare();for(const pool of faders.values())for(const m of pool)m?.dispose();faders.clear();rigs.delete(car);}};
  rigs.set(car,api);return api;
}
