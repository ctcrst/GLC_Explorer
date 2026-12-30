// A link is not necessarily a shared coordinate. For example, oil-pump
// eccentricity is not determined by the chain angle. Synchronize only the
// actual common inputs; all other links are explicitly separate views.
import {tools,watch} from './show-topics.mjs';
import {cycleAngle,dialAt,strokeAt} from './physics.mjs';

function view(part,label){
  const target=watch.has(part)?'watch':tools.has(part)?'bench':'model';
  return {part,label,target,href:`#home/${target}/${part}`};
}
export const comparisons={
  cycle:[view('piston','看活塞与配气')],
  vvt:[view('phaser','看正时双链'),view('inlet','看气门升降')],
  boost:[view('turbo-shaft','看同轴旋转'),view('wastegate','定位旁通阀')],
  fuel:[view('hpfp','看柱塞和阀片'),view('injector','取出喷油器')],
  oil:[view('oilpump','看变量泵'),view('oilchain','看传动链'),view('oilfilter','取出机油滤清器')],
  cool:[view('pump','看水泵带轮'),view('thermostat','定位节温器')],
  gears:[view('clutches','看四排行星联动'),view('converter','另看变矩器')],
  planetary:[view('planet','看单排啮合')],
  split:[view('transfer','看前后桥分流'),view('frontdiff','看前桥差速器')],
  spring:[view('damper','看减振器剖面')],
  turn:[view('rack','看转向梯形'),view('spider','看桥内差速')],
  brake:[view('pads','看制动片夹紧')],
  tyre:[view('rim','拆分轮胎与轮辋')],
  shell:[view('rail-body','单看车身纵梁'),view('crashbox','定位吸能盒')],
  electric:[view('starter','定位起动机'),view('battery','单看蓄电池')],
  climate:[view('acpump','看压缩机带轮'),view('txv','定位膨胀阀')],
  closures:[view('regulator-door','看车窗'),view('tailgate','看尾门'),view('wiperlink','看雨刮')]
};

export function roomInput(key,part,settings){
  if(!settings||!comparisons[key]?.some(x=>x.part===part&&x.target==='watch'))return;
  const {values:[v,second,third],cylinder=1,base=0}=settings;
  if(key==='cycle')return {angle:v,cylinder};
  if(key==='vvt')return {angle:cycleAngle(v-strokeAt(0,cylinder).angle),cylinder,advance:second,retard:third,linked:true};
  if(key==='oil'&&part==='oilpump')return {angle:v,eccentric:second};
  if(key==='fuel')return {angle:v,cutoff:second};
  if(key==='closures')return {angle:v};
  if(key==='planetary')return {angle:base+v,dialBase:base,trans:second};
  if(key==='gears'&&part==='clutches')return {gear9:v};
}

// Round once, to the precision of both sliders. Distinguish a completed
// turn at the right stop from an untouched input at the left stop.
export function labInput(key,s){
  if(s.mode!=='motion')return;
  const {demo,cylinder=1}=s,angle=Math.round(s.angle);
  const inputAt=period=>Math.round(dialAt(s.angle,period,s.dialBase));
  if(key==='oil'&&demo==='oil')return {values:[inputAt(360),s.eccentric]};
  if(key==='fuel'&&demo==='fuel')return {values:[inputAt(360),s.cutoff]};
  if(key==='cycle'&&demo==='engine')return {values:[inputAt(720)],cylinder};
  if(key==='vvt'&&(demo==='timing'||demo==='engine')){
    const a=strokeAt(angle,cylinder).angle,t=a>360?a-720:a,far=Math.abs(t)>180;
    return {values:[far?0:t,s.advance,s.retard],cylinder,
      note:far?`原转角在读图范围外，已对准 ${cylinder} 缸换气上止点`:''};
  }
  if(key==='closures'&&['tail','lifter','wiper'].includes(demo))return {values:[inputAt(360)]};
  if(key==='gears'&&demo==='nine')return s.gear9===10?
    {note:'倒挡为机构推演，实验表只列前进挡，保留原设定'}:{values:[s.gear9]};
  if(key==='planetary'&&demo==='gear'){
    // A carrier need not return to its starting position after two input
    // turns. Carry the completed windows across for the physical geometry.
    const input=inputAt(720);
    return {values:[input,s.trans],base:angle-input};
  }
}

export function matchLabel(key,{cylinder=1,base=0}){
  if(key==='cycle')return `同步曲轴角 · ${cylinder} 缸特写`;
  if(key==='vvt')return `同步 ${cylinder} 缸相位与调节量`;
  if(key==='oil')return '变量泵同步转角与偏心量，传动链单独观察';
  if(key==='fuel')return '同步泵的相位与计量阀关闭点';
  if(key==='closures')return '各机构按图中相位暂停';
  if(key==='gears')return '同步前进挡，不同步示例转速';
  if(key==='planetary')return base?`同步接法与转角 · 续接第 ${base/360} 圈末`:'同步连接方式与输入角';
  return '';
}
