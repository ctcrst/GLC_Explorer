import {Matrix4,Vector3} from 'three';
import {limit} from './coach-shape.mjs';

// The front shaft is a branch, never a continuation of the rear shaft.
// Each close-up uses the real world-space origin of its selected assembly.
export const driveStops={
  crank:{name:'曲轴',text:'连杆推着偏心的曲柄销转动。四缸轮流做功，曲轴每转两圈，凸轮轴转一圈。',
    nodes:car=>[car.internals.motor.train.rotor],view:[1.409,.509,0,11,33,1.655]},
  converter:{name:'变矩器',text:'移开固定的钟形壳，金色标记随变矩器外壳转动。本演示假定锁止离合器已接合，输入轴与曲轴同速；起步时可通过油液传递转矩并产生转速差。',
    nodes:car=>[car.road.converter],view:[1,.47,0,-18,21,1.976]},
  output:{name:'变速箱',text:'换挡改变输出轴与输入轴的转速关系。6 挡为直接挡；保持发动机转速不变，改选 1 挡或 9 挡观察纵轴。壳体不随轴转动。',
    nodes:car=>[car.road.gearbox],view:[.54,.435,0,-24,19,2.09]},
  transfer:{name:'分动箱',text:'动力在这里分成前、后两路，不是先到前桥再到后桥。45 : 55 是基础转矩分配，不是转速比。',
    nodes:car=>[car.road.transfer],view:[.045,.417,-.12,-154,36,2.55]},
  frontdiff:{name:'前桥',text:'偏在一侧的前传动轴把动力送回车头。前桥主减速器改变传动方向，差速器再通过左右半轴驱动前轮。',
    nodes:car=>[car.road.diffs[0]],view:[1.38,.37,-.267,-135,-50,1.56]},
  'rear-shaft':{name:'后传动轴',text:'向车尾延伸的纵轴把转矩送到后桥。观察螺旋标线相对两端壳体的运动；标线用于辨认旋转，并非螺纹。',
    nodes:car=>[car.road.shafts[1]],view:[-.677,.352,0,-16,24,2.79]},
  reardiff:{name:'后桥',text:'后桥主减速器再次降速，左右半轴分别伸向车轮。直行、左右轮径相同时两轮等速；转弯时差速器允许外轮转得更快。',
    nodes:car=>[car.road.diffs[1]],view:[-1.424,.37,0,-66,31,2.125]}
};

// The key is an instance on a particular tray, not just a dictionary ID.
// Separate rails leave room to tap small items such as the valve or a bolt.
function rails(top,bottom){
  return [top,bottom].flatMap((items,row)=>items.map(([key,name])=>({key,name,row})));
}
export const guideFields={
  oil:rails([['controlSpring','弹簧'],['rotor','转子'],['pilot','控制腔']],
    [['collar','调节环'],['blade1','叶片 2'],['driver','泵轴']]),
  fuel:rails([['needle','计量阀针'],['damper','阻尼器'],['check','出油阀']],
    [['plunger','柱塞'],['spring','弹簧'],['cam','驱动段']]),
  lifter:rails([['pane','玻璃'],['upperL','导向轮'],['slideR','夹座']],
    [['railL','导轨'],['motor','电机'],['drum','卷筒'],['cable','拉索']]),
  tail:rails([['motor','电机'],['case','外筒'],['screw','丝杠']],
    [['nut','螺母'],['sleeve','套筒'],['tip','球窝']]),
  wiper:rails([['bladeL','刮片'],['armR','刮臂'],['rockR','摇臂']],
    [['link','连杆'],['crank','曲柄'],['motor','电机'],['bridge','横杆']]),
  belt:rails([['pump','水泵'],['guideRoller','导向轮'],['alternator','发电机']],
    [['pulley','曲轴轮'],['tensioner','张紧轮'],['acpump','压缩机']]),
  accessory:rails([['pumpBody','水泵壳'],['alternatorBody','发电机壳'],['pump','水泵轮'],['alternator','发电机']],
    [['acpumpBody','压缩机壳'],['belt','多楔带'],['pulley','曲轴轮'],['acpump','空调轮']]),
  chains:rails([['outGear','排气侧'],['main','链板'],['inGear','进气侧']],
    [['tension','张紧器'],['drive','曲轴端'],['pumpGear','油泵链']]),
  timing:rails([['main','正时链'],['slider','张紧轨'],['upper','上导轨'],['inGear','进气侧']],
    [['oil','油泵链'],['tension','张紧器'],['drive','双链轮'],['pumpBody','机油泵']]),
  axle:rails([['crown','大齿圈'],['leftAxle','左半轴']],[['pinion','主动轮'],['rightAxle','右半轴']]),
  diff:rails([['crown','大齿圈'],['upper','小齿轮'],['right','侧齿轮'],['leftAxle','左半轴']],
    [['rightAxle','右半轴'],['case','壳体'],['lower','小齿轮 B'],['pinion','主动轮']]),
  susp:rails([['corner','轮端'],['fork','上臂'],['top','上支座'],['rod','活塞杆']],
    [['radius','支撑杆'],['arm','下臂'],['spring','弹簧'],['barrel','工作缸']]),
  fluid:rails([['pump','泵轮'],['runner','涡轮'],['plate2','钢片'],['piston','活塞']],
    [['shaft','输入轴'],['stator','导轮'],['plate1','摩擦片']]),
  nine:rails([['P1','P1'],['P2','P2'],['P3','P3'],['P4','P4']],[]),
  drive:rails(['crank','converter','output','rear-shaft'].map(k=>[k,driveStops[k].name]),
    ['frontdiff','transfer','reardiff'].map(k=>[k,driveStops[k].name])),
  wheel:rails([['bolt1','螺栓'],['valve','气门嘴'],['tyre','轮胎']],[['cap','轮心盖'],['rim','轮辋']]),
  gear:rails([['ring','内齿圈'],['planet1','行星轮']],[['carrier','行星架'],['sun','太阳轮']]),
  brake:rails([['frame','桥架'],['disc','制动盘'],['outer','钳体']],[['hub','轮毂'],['pad0','内侧片'],['pad1','外侧片']]),
  boost:rails([['hotShell','涡轮壳'],['bearing','轴承'],['coldShell','压气机壳']],[['hot','涡轮'],['shaft','转轴'],['cold','压气轮']]),
  engine:rails([['cam0','进气凸轮'],['spring0','弹簧'],['piston2','活塞'],['rod0','连杆']],
    [['valve10','排气门'],['liners','缸孔'],['bearings','主轴承'],['crank','曲轴']])
};

// Anchor at a vertex of the rigid part nearest the rail, not the centre of
// its bounding box: the centre of a rim, bearing or annulus is mostly air.
// Sample a bounded budget per mesh. Recompute on a camera/assembly change,
// not on every crank revolution: rotating shafts would make the leaders bob.
export function projectedTip(bodies,row,camera,w,h){
  const vp=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const m=new Matrix4(),v=new Vector3();let best=-Infinity,tip=null;
  for(const node of bodies)node.traverseVisible(o=>{
    if(!o.isMesh||!o.material.visible||o.material.opacity<.18)return;
    m.multiplyMatrices(vp,o.matrixWorld);const p=o.geometry.attributes.position;
    for(let i=0,step=Math.max(1,Math.floor(p.count/1300));i<p.count;i+=step){
      v.fromBufferAttribute(p,i).applyMatrix4(m);
      const x=(1+v.x)*w/2,y=(1-v.y)*h/2;
      if(Math.abs(v.z)>1||x<5||x>w-5||y<5||y>h-5)continue;
      const score=(row?y:-y)-Math.abs(x-w/2)*.065;
      if(score>best){tip={x,y};best=score;}
    }
  });
  return tip;
}

// Keep labels in projection order. Pack from both sides to avoid overlaps
// even when several neighbours project to almost the same abscissa.
export function packRail(items,width){
  const sorted=items.slice().sort((a,b)=>a.x-b.x);
  let edge=5;
  for(const p of sorted){
    p.at=Math.max(p.x,edge+p.width/2);edge=p.at+p.width/2+5;
  }
  edge=width-5;
  for(const p of sorted.reverse()){
    p.at=Math.min(p.at,edge-p.width/2);edge=p.at-p.width/2-5;
  }
}

export function pinLayer(host,stage){
  const {cam,car}=stage,layer=host.querySelector('.room-pins');
  let last='',lastPose='',nodes=[];
  return function draw(scope,pieces,active,gap=0){
    if(!scope){layer.hidden=true;lastPose='';return;}
    const h=layer.parentElement.clientHeight,w=layer.parentElement.clientWidth;
    layer.hidden=h<146||w<260;
    if(layer.hidden)return;
    const defs=guideFields[scope],keys=defs.filter(({key})=>scope==='drive'||pieces.has(key));
    const id=scope+':'+keys.map(k=>k.key).join('/');
    if(last!==id){
      layer.innerHTML=`<svg aria-hidden="true" width="100%" height="100%">${keys.map(()=>'<path/><circle r="3"/>').join('')}</svg>`+
        keys.map(({key,name})=>`<button type="button" data-pin="${key}">${name}</button>`).join('');
      const svg=layer.firstElementChild;
      nodes=keys.map((def,i)=>({...def,button:layer.children[i+1],line:svg.children[2*i],dot:svg.children[2*i+1]}));
      last=id;lastPose='';
    }
    for(const p of nodes){
      const on=p.key===active;
      if(on===p.on)continue;
      p.on=on;p.button.setAttribute('aria-pressed',String(on));
      p.line.classList.toggle('hot',on);p.dot.classList.toggle('hot',on);
    }
    const pose=[w,h,gap,...cam.matrixWorld.elements].join();
    if(pose===lastPose)return;
    lastPose=pose;
    const rows=[[],[]];
    for(const p of nodes){
      const bodies=scope==='drive'?driveStops[p.key].nodes(car):pieces.get(p.key).bodies;
      const tip=projectedTip(bodies,p.row,cam,w,h);
      const show=tip&&(p.row?h-tip.y:tip.y)>31;
      p.button.hidden=!show;p.line.style.display=p.dot.style.display=show?'':'none';
      if(!show)continue;
      p.width=p.button.offsetWidth;p.x=tip.x;p.y=tip.y;rows[p.row].push(p);
    }
    for(const row of rows){
      packRail(row,w);
      for(const p of row){
        const at=limit(p.at,p.width/2,w-p.width/2),edge=p.row?h-17:17;
        p.button.style.left=at+'px';p.button.style.top=edge+'px';
        p.dot.setAttribute('cx',p.x);p.dot.setAttribute('cy',p.y);
        p.line.setAttribute('d',`M${at},${edge} L${p.x},${p.y}`);
      }
    }
  };
}
