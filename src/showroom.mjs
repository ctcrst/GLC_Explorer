import {icon,refs} from './ui.mjs';
import {partById} from './catalog.mjs';
import {exhibitEntry,sources} from './show-topics.mjs';
import {limit,panels} from './coach-shape.mjs';
import {smooth,mix} from './coach-kit.mjs';
import {sequence} from './coach-sequence.mjs';
import {paints} from './coach-paint.mjs';
import {fit,preset,poseBetween,macroPose,installedPose,orbitFrame} from './show-camera.mjs';
import {roomUI,demos,chainLooks,stepBody,motionBody,spotHTML,metricLabels,updateMeters,last,dialAt,seek,phaseTarget,exchangeAngle,cyclePanel,overlapPanel,rowInfo,watchPiece,trayPiece} from './show-ui.mjs';
import {manualBench} from './show-bench.mjs';
import {createStage} from './show-stage.mjs';
import {assembleCoach} from './coach.mjs';
import {shiftDifferential} from './coach-diff.mjs';
import {shiftFluid} from './coach-fluid.mjs';
import {shift725} from './coach-nine.mjs';
import {shiftOffset} from './coach-motion.mjs';
import {driveStops,pinLayer} from './show-pins.mjs';

const openings=Object.keys(panels);
const sideWindows=openings.filter(k=>panels[k].side);
const ports=f=>Object.fromEntries([...sideWindows,'roof'].map(k=>[k,f(k)]));
const leaves=f=>Object.fromEntries(openings.map(k=>[k,f(k)]));
const closeups={bay:'hood',cab:'fl',boot:'hatch'};
const details={oil:'叶片特写',fuel:'阀片特写',lifter:'卷筒特写',tail:'丝杠剖面',wiper:'曲柄特写',accessory:'带轮特写',timing:'双凸轮调相',diff:'随壳观察',susp:'减振器剖面',fluid:'锁止片特写',gear:'正面啮合',drive:'分动特写',steer:'齿条啮合',brake:'夹紧特写',boost:'叶片特写'};
const startState=()=>({mode:'free',skin:'full',shot:'auto',open:leaves(()=>0),ports:ports(()=>0),paint:0,lamp:false,
  bench:false,scope:'car',trays:{},separation:{},tool:'',inspect:false,guide:true,step:0,reverse:false,solo:false,spread:100,demo:'engine',angle:65,trans:0,pulley:'alternator',rpm:1800,eccentric:4,cutoff:35,chainFocus:'pair',linked:false,advance:0,retard:0,corner:1,coupling:1,amplitude:60,tyre:false,ratio:6,gear9:1,row:1,single:false,installed:false,followNut:false,offsets:null,tempo:1,station:'',bias:0,shell:false,cylinder:1,labels:true});
// On returning from a part or a lab, recover this tab's model and camera, not a
// stale token from another file, a different window or a previous visit.
const historyFrames=new Map();let serial=0;
// Two visits to the same URL can have independent models. At teardown the
// browser already points at the destination, so capture the key on arrival.
function visitKey(){
  if(typeof structuredClone!=='function')return null;
  try{
    const key=window.navigation?.currentEntry?.key;
    if(key)return key;
  }catch{/* The file reader may not expose the Navigation API. */}
  try{
    const state=history.state;
    if(state?.glcView)return state.glcView;
    const key=`${performance.timeOrigin}:${++serial}`;
    history.replaceState({...state,glcView:key},'');
    return key;
  }catch{return null;} // History is optional in a restricted reader.
}
// Only elapsed times change in place. Preserve the camera endpoints (including
// their Vector3 prototypes) and make the paused clocks private to each visit.
function copyMotion(motion){
  if(!motion)return null;
  const {transition,flight}=motion;
  return {transition:transition&&{...transition},flight:flight&&{...flight}};
}
// A detached canvas lets us probe WebGL without replacing the first paint.
// No renderer or buffer upload takes place for a route left during assembly.
export async function mountShowroom(host,unavailable,entry={}){
  const ui=document.createElement('div');ui.innerHTML=roomUI();
  const canvas=ui.querySelector('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context){unavailable();return;}
  const visit={hash:location.hash,key:visitKey()};
  const label=host.querySelector('[data-assembly]'),poster=host.querySelector('.room-poster');
  let cleanup;
  try{
    const job=assembleCoach();
    let step=job.next();
    for(;;){
      label.textContent=step.done?'光照与材质':step.value;
      if(window.scheduler?.yield)await window.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
      if(!host.isConnected)return;
      if(context.isContextLost()){unavailable();return;}
      if(step.done)break;
      step=job.next();
    }
    if(poster)canvas.after(poster);
    host.replaceChildren(...ui.childNodes);
    cleanup=activate(host,unavailable,entry,context,step.value,poster,visit);
    return cleanup;
  }finally{
    if(!cleanup&&!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
function activate(host,unavailable,entry,context,car,poster,visit){
  const $=sel=>host.querySelector(sel),all=sel=>[...host.querySelectorAll(sel)],act=key=>$(`[data-act="${key}"]`);
  const canvas=context.canvas;
  const controller=new AbortController(),{signal}=controller;
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const saved=historyFrames.get(visit.key);
  const stored=saved?.hash===visit.hash?saved:null;
  const s=stored?structuredClone(stored.state):{...startState(),...exhibitEntry(entry),...entry.comparison};
  const caption=host.parentElement.querySelector('.home-caption');
  const origin=partById.get(entry.part);
  let playing=!stored&&!entry.comparison&&s.mode==='motion'&&!reduced.matches;
  let spin=false,stepTimer=stored?.stepTimer??0,meters=[],transition=null,flight=null,hold=copyMotion(stored?.hold);
  let frame=0,previous=0,offscreen=false,disposed=false,wide=false,keepInert=[];
  const stage=createStage(host,context,{manual,click:pick,pieceName:m=>bench.pieceName(m),reset:()=>setShot('auto'),canOpen:()=>s.mode==='free'&&s.skin!=='bare',grab:stopSpin},signal,car);
  const {rig,cam}=stage,drawPins=pinLayer(host,stage);
  const driving=()=>s.mode==='motion'&&s.demo==='drive';
  const accessory=()=>s.mode==='motion'&&s.demo==='accessory';
  const timing=()=>s.mode==='motion'&&s.demo==='timing';
  const differential=()=>s.mode==='motion'&&s.demo==='diff';
  const mountable=()=>s.mode==='motion'&&['wiper','lifter'].includes(s.demo);
  const hatch=()=>s.mode==='motion'&&s.demo==='tail';
  const suspension=()=>s.mode==='motion'&&s.demo==='susp';
  const gearbox=()=>s.mode==='motion'&&s.demo==='nine';
  const bench=manualBench(s,$,stage,change,schedule,cite);
  const snapshot=()=>({open:{...s.open},ports:{...s.ports},step:s.step,spread:s.spread,taken:bench.offsets(),gap:bench.gap()});
  let current=stored?.current??snapshot();
  const dialog=document.getElementById('modal');
  const dial=$('[data-scrub="angle"]'),angleText=$('[data-room-angle]'),spot=$('.room-spot');
  const plot=overlapPanel(host),vvt=$('.room-vvt');
  const marks=$('.room-cylinders'),lesson=cyclePanel(host),points=Array.from(marks.children,()=>cam.position.clone());
  const pressed=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
  const setPlayer=(key,title,on)=>{const el=act(key);el.innerHTML=icon(on?'pause':'play',16)+title;el.setAttribute('aria-label',title);};
  function syncPlayers(){
    pressed(act('spin'),spin);act('spin').innerHTML=icon(spin?'pause':'play',15)+(spin?'停转':'环绕');
    setPlayer('play',playing?'暂停':'播放',playing);
    setPlayer('stepPlay',playing?'暂停':hold?'继续':s.reverse?'自动复装':'自动拆解',playing);
    setPlayer('spreadPlay',playing?'暂停':hold?'继续':s.spread>=100?'自动复装':'自动展开',playing);
  }
  let lastCaption='';
  function cite(part){
    const motion=s.mode==='motion',scope=motion?s.demo:bench.active()?s.scope:'';
    const topic=partById.get(part);
    const ids=sources[scope]||topic?.refs||[2,5,6,11];
    const note=motion?'慢放教学模型 · 参数假设见演示说明':s.mode==='steps'?'分层展示装配关系 · 不是维修拆装顺序':'X253 教学重建 · 车身尺度按资料，零件形状、开度和配色为示意';
    const back=origin?`<a href="#part/${origin.id}">${icon('back',14)} 回看${origin.name}</a>`:'';
    caption.dataset.part=part||'';
    const key=note+ids.join();if(key===lastCaption)return;
    lastCaption=key;
    caption.innerHTML=`<span>${back||icon('cube',16)}${note}</span>${refs(ids)}`;
  }
  function sync(){
    for(const el of all('[data-room-mode]'))pressed(el,el.dataset.roomMode===s.mode);
    for(const el of all('[data-room-panel]'))el.hidden=el.dataset.roomPanel!==s.mode;
    if(s.mode==='free'){
      for(const el of all('[data-leaf]'))pressed(el,s.open[el.dataset.leaf]);
      for(const el of all('[data-skin]'))pressed(el,s.skin===el.dataset.skin);
      for(const el of all('[data-paint]'))pressed(el,s.paint===Number(el.dataset.paint));
      for(const el of all('[data-place]'))pressed(el,s.shot===el.dataset.place);
      $('[data-paint-name]').textContent=paints[s.paint][0];
      act('all').textContent=allOpen()?'全部关闭':'全部打开';pressed(act('lamp'),s.lamp);
      const lowered=sideWindows.some(k=>s.ports[k]);
      pressed(act('windows'),lowered);pressed(act('roof'),s.ports.roof);
      act('windows').textContent=lowered?'升起车窗':'降下车窗';
      act('roof').textContent=s.ports.roof?'关闭天窗':'打开天窗';
      act('lamp').textContent=s.lamp?'关闭车灯':'点亮车灯';
    }else if(s.mode==='steps'){
      pressed(act('guide'),!s.bench&&s.guide);pressed(act('spread'),!s.bench&&!s.guide);pressed(act('bench'),s.bench);
      $('.room-step').hidden=s.bench||!s.guide;$('.room-explode').hidden=s.bench||s.guide;$('.room-bench').hidden=!s.bench;
      $('[data-room-step]').value=s.step;$('[data-scrub="step"]').value=s.step;
      $('[data-step-count]').textContent=`${String(s.step).padStart(2,'0')} / ${last}`;
      act('prev').disabled=s.step===0;act('next').disabled=s.step===last;
      pressed(act('reverse'),s.reverse);pressed(act('solo'),s.solo&&s.step);act('solo').disabled=!s.step;
      $('.room-step .room-guide').innerHTML=stepBody(sequence[s.step]);
    }else{
      const demo=demos[s.demo];
      for(const el of all('[data-demo]'))pressed(el,el.dataset.demo===s.demo);
      for(const el of all('[data-choice]'))el.hidden=el.dataset.choice!==s.demo;
      $('[data-motion-heading]').textContent=demo.title;
      for(const [key,unit] of [['eccentric',' mm'],['cutoff','%']]){
        $(`[data-scrub="${key}"]`).value=s[key];$(`[data-value="${key}"]`).value=s[key]+unit;
      }
      dial.max=demo.period;dial.setAttribute('aria-label',demo.unit+'角度');
      $('[data-tempo]').value=s.tempo;$('[data-ratio]').value=s.ratio;$('[data-trans]').value=s.trans;
      $('[data-amplitude]').value=s.amplitude;$('[data-corner]').value=s.corner;
      $('[data-gear9]').value=s.gear9;$('[data-coupling]').value=s.coupling;
      $('[data-station]').value=s.station;pressed(act('shell'),s.shell);
      if(!hatch()&&!mountable()&&!suspension()&&!differential()&&!timing()&&!accessory())$('.room-explain').innerHTML=motionBody(demo,s.station,s.gear9,s.coupling,s.single);
      $('.room-meters').innerHTML=metricLabels(s.demo,s.gear9);meters=all('.room-meters b');
    }
    pressed(act('labels'),s.labels);syncView();syncPlayers();
  }
  function selectCylinder(){
    for(const el of all('[data-cylinder],[data-chamber]'))pressed(el,s.cylinder===Number(el.dataset.cylinder||el.dataset.chamber));
  }
  function syncView(){
    const detail=s.shot==='macro'||s.single;
    const onCar=act('onCar');
    onCar.hidden=!mountable();
    if(mountable()){
      const lifter=s.demo==='lifter';
      pressed(onCar,s.installed);
      onCar.textContent=s.installed?'看机构':'装车看';
      $('[data-motion-heading]').textContent=s.installed?(lifter?'右前窗升降':'前风挡雨刮'):demos[s.demo].title;
      $('.room-explain').innerHTML=motionBody(demos[s.demo],'',1,1,false,1,s.installed);
    }
    if(!bench.active()){
      const topic=s.mode==='motion'?(hatch()&&detail?'lift-motor':suspension()&&detail?'damper':driving()&&s.station||demos[s.demo].part):
        s.mode==='steps'&&s.guide&&s.step?sequence[s.step].part:'';
      cite(topic);
    }
    if(suspension()){
      pressed(act('rubber'),!s.single&&s.tyre);
      $('.room-explain').innerHTML=motionBody(demos.susp,'',1,1,s.single);
    }
    if(timing()){
      const focus=detail?s.chainFocus:'';
      $('[data-chain-look]').value=focus;
      vvt.hidden=!!focus&&!['pair','inGear','outGear'].includes(focus);
      $('.room-explain').innerHTML=motionBody(demos.timing,focus);
    }else vvt.hidden=!(s.mode==='motion'&&s.demo==='engine'&&s.linked);
    if(!vvt.hidden){
      for(const id of ['advance','retard']){
        $(`[data-scrub="${id}"]`).value=s[id];$(`[data-value="${id}"]`).value=s[id]+'°';
      }
      plot(s);
    }
    if(accessory()){
      $('[data-belt-wheel]').value=s.pulley;
      $('[data-scrub=rpm]').value=s.rpm;$('[data-rpm]').value=s.rpm;
      $('.room-explain').innerHTML=motionBody(demos.accessory,s.pulley);
    }
    if(hatch()){
      $('.room-explain').innerHTML=motionBody(demos.tail,'',1,1,s.single);
      if(s.single){
        const button=act('followNut');pressed(button,s.followNut);
        button.textContent=s.followNut?'看全长':'跟随螺母';
      }
    }
    if(differential())$('.room-explain').innerHTML=motionBody(demos.diff,'',1,1,s.single,s.corner);
    const title=timing()?chainLooks[s.chainFocus]:gearbox()?`单看 P${s.row}`:s.demo==='engine'?`${s.cylinder} 缸特写`:driving()&&s.station?driveStops[s.station].name+'特写':details[s.demo];
    if(s.mode==='motion'&&s.demo==='engine')selectCylinder();
    if(driving())pressed(act('shell'),s.shell&&!detail);
    if(gearbox()){
      for(const b of all('[data-row]'))pressed(b,Number(b.dataset.row)===s.row);
      $('[data-row-note]').textContent=rowInfo(s.row);
    }
    const sel=$('[data-viewpoint]');sel.value=closeups[s.shot]||detail?'custom':s.shot;
    sel.querySelector('[value="custom"]').textContent=({bay:'发动机舱',cab:'驾驶席',boot:'行李厢',macro:title})[s.shot]||'自由视角';
    sel.querySelector('[value="custom"]').disabled=true;
    act('macro').innerHTML=icon(detail?'reset':'target',15)+(detail?'返回全景':title);pressed(act('macro'),detail);
    for(const el of all('[data-place]'))pressed(el,s.shot===el.dataset.place);
  }
  const allOpen=()=>openings.every(k=>s.open[k])&&s.skin!=='bare';
  function poseModel(p=current){
    if(s.mode==='free')rig.free(p.open,s.skin,p.ports);
    else if(s.mode==='motion'){
      const d=demos[s.demo],local=dialAt(s.angle,d.period,s.dialBase);
      s.dialBase=s.angle-local;
      // Delivered volume accumulates within the displayed pump cycle. Keep
      // every non-integer gear reduction on the unwrapped physical angle.
      const data=rig.motion(s.demo,s.demo==='fuel'?local:s.angle,s.trans,gearbox()?s.gear9:s.ratio,{
        shell:s.shell&&s.shot!=='macro',bias:s.bias,offsets:s.offsets,amplitude:s.amplitude,
        rpm:accessory()?s.rpm:undefined,eccentric:s.eccentric,cutoff:s.cutoff,tyre:s.tyre,
        detail:s.single,installed:s.installed,advance:s.advance,retard:s.retard,corner:s.corner,
        coupling:s.coupling,single:s.single?s.row:0
      });
      const angle=Math.round(local);
      dial.value=angle;angleText.textContent=d.unit+' '+angle+'°';
      updateMeters(meters,s.demo,data,s.angle,s.pulley,s.dialBase);
      if(hatch()&&s.followNut&&s.shot==='macro')stage.apply(frameForScene());
      if(!vvt.hidden)plot(s);
      if(s.demo==='engine')lesson(s.cylinder,data[s.cylinder-1],car.internals.motor.valves,s.advance||s.retard);
    }else if(s.bench)bench.pose(p);
    else if(s.guide)rig.step(p.step,s.solo);
    else{
      rig.explode(p.spread/100);const percent=Math.round(p.spread);
      $('[data-scrub="spread"]').value=percent;$('[data-split-value]').textContent=percent+'%';
    }
  }
  const railFill=()=>limit(1-82/(canvas.clientHeight||400),.54,.855);
  const separating=()=>s.mode==='steps'&&!s.bench&&!s.guide;
  let spreadFrames;
  // Every exploded part translates linearly with separation. Interpolate the
  // two fitted cameras by that same fraction, not a shorter, separate timer.
  // This keeps each frustum plane outside the car in both directions and
  // needs only two vertex scans per view, including after a phone rotation.
  function spreadFrame(t,aspect){
    if(spreadFrames?.aspect!==aspect||spreadFrames.shot!==s.shot){
      const capture=()=>s.shot==='auto'?fit(car.root,24,16,aspect):preset(car.root,s.shot,aspect);
      rig.explode(0);const folded=capture();
      rig.explode(1);const open=capture();
      rig.explode(t);
      spreadFrames={aspect,shot:s.shot,folded,open};
    }
    const {folded,open}=spreadFrames;
    return {...folded,target:folded.target.clone().lerp(open.target,t),distance:mix(folded.distance,open.distance,t)};
  }
  function frameForScene(p=current){
    const aspect=cam.aspect;
    if(s.shot==='custom')return stage.pose();
    if(separating())return spreadFrame(p.spread/100,aspect);
    if(s.shot==='macro')return macroPose(car,s.demo,aspect,timing()?s.chainFocus:accessory()?s.pulley:hatch()&&s.followNut?'nut':s.station,s.cylinder,s.row);
    if(s.shot!=='auto')return preset(car.root,s.shot,aspect);
    if(s.mode==='free'){
      if(s.skin==='bare')return fit(car.root,28,29,aspect);
      return openings.some(k=>s.open[k])?fit(car.root,36,22,aspect):preset(car.root,'hero',aspect);
    }
    if(s.mode==='motion'){
      if(s.installed)return installedPose(s.demo,aspect);
      const {az,el}=demos[s.demo];
      // Fit a fixed envelope even if a lesson opens halfway through its
      // travel. Do not move the camera each time the glass changes height.
      if(hatch()||s.demo==='lifter'||s.demo==='wiper'){
        rig.motion(s.demo,hatch()?180:0);
        const frame=fit(car.root,az,el,aspect,.89,.837);
        poseModel();return frame;
      }
      if(suspension())return fit(car.root,az,el,aspect,.85,s.tyre?.695:.716);
      if(timing()||accessory()||driving()||gearbox()||differential())return fit(car.root,az,el,aspect,.90,railFill());
      return fit(car.root,az,el,aspect,...(s.demo==='steer'?[.79,.73]:[.888,.845]));
    }
    if(s.bench){
      if(s.scope==='car'){
        // See through bores and read filler-cap symbols, not just the edges
        // of thin gaskets. The rest of the car keeps its front three-quarter view.
        const pose=s.inspect&&({block:[36,44],head:[34,-54],gasket:[27,63],cap:[64,61],oilCap:[76,62],
          washer:[52,39],battery:[38,39],fuses:[39,45],reservoir:[36,32],sump:[-30,-37]})[s.tool];
        const [az,el]=pose||[39,16];return fit(car.root,az,el,aspect);
      }
      const {az,el}=s.scope==='wheel'?{az:25,el:13}:s.scope==='tail'?{az:12,el:18}:demos[s.scope];
      // A front view is useful when assembled, but would stack separated
      // parts along the line of sight. Turn toward their assembly axis.
      const side={oil:53,fuel:32,lifter:-47,tail:14,wiper:-21,accessory:25,timing:83,diff:68,wheel:65,brake:-61,susp:-148,fluid:17,boost:19,gear:21,engine:15}[s.scope];
      const f=s.inspect?0:bench.gap()/100;
      return fit(car.root,mix(az,side,f),mix(el,s.scope==='engine'?17:s.scope==='diff'?16:el,f),aspect,.91,mix(.865,railFill(),f));
    }
    const {az,el}=sequence[s.step];return fit(car.root,az,el,aspect);
  }
  function moveTo(p,duration){
    if(!duration||reduced.matches){flight=null;stage.apply(p);}
    else flight={from:stage.pose(),to:p,duration,elapsed:0};
  }
  function labelCylinders(){
    marks.hidden=s.mode!=='motion'||s.demo!=='engine';
    if(marks.hidden)return;
    const {root,train}=car.internals.motor,w=canvas.clientWidth,h=canvas.clientHeight;
    for(const [i,v] of points.entries()){
      const el=marks.children[i];
      v.set(train.cylinders[i].x,.378,0).applyMatrix4(root.matrixWorld).project(cam);
      v.x=(1+v.x)*w/2;v.y=(1-v.y)*h/2;
      el.hidden=Math.abs(v.z)>=1||v.x<14||v.x>w-14||v.y<0||v.y>h-14||
        points.some((q,j)=>j<i&&!marks.children[j].hidden&&Math.hypot(q.x-v.x,q.y-v.y)<28);
      if(!el.hidden){
        el.style.left=v.x+'px';el.style.top=Math.max(14,v.y)+'px';
        el.style.setProperty('--cycle',meters[i].style.getPropertyValue('--cycle'));
      }
    }
  }
  function schedule(){
    if(transition||flight)host.dataset.busy='yes';
    if(!frame&&!disposed&&!document.hidden&&!offscreen&&!dialog?.open)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(disposed||offscreen||dialog?.open||document.hidden||!host.isConnected){previous=0;return;}
    const sec=previous?limit((now-previous)/1000,0,.105):0;previous=now;
    if(transition){
      const t=transition,f=smooth(0,t.duration,t.elapsed+=sec);
      const taken={};
      if(bench.active())for(const k of Object.keys({...t.from.taken,...t.to.taken}))taken[k]=mix(t.from.taken[k]||0,t.to.taken[k]||0,f);
      current={taken,gap:mix(t.from.gap,t.to.gap,f),ports:ports(k=>mix(t.from.ports[k],t.to.ports[k],f)),open:leaves(k=>mix(t.from.open[k],t.to.open[k],f)),step:mix(t.from.step,t.to.step,f),spread:mix(t.from.spread,t.to.spread,f)};
      if(f>=1){
        current=t.to;transition=null;
        if(separating()){playing=false;syncPlayers();}
      }
      poseModel();
      if(separating()&&s.shot!=='custom')stage.apply(frameForScene());
    }
    if(playing&&s.mode==='motion'){
      s.angle+=sec*demos[s.demo].rate*s.tempo*(accessory()?s.rpm/1800:1);poseModel();
    }else if(playing&&s.mode==='steps'&&!s.bench&&s.guide&&!transition){
      if(s.step===(s.reverse?0:last)){playing=false;syncPlayers();}
      else if((stepTimer-=sec)<=0){stepTimer=2.45;goStep(s.step+(s.reverse?-1:1),true);}
    }
    if(flight){
      const t=flight,f=smooth(0,t.duration,t.elapsed+=sec);
      stage.apply(poseBetween(t.from,t.to,f));if(f>=1)flight=null;
    }else if(spin){const v=stage.pose();v.az+=sec*12;stage.apply(v);}
    const ground=bench.active()?s.scope==='car'&&!s.inspect&&!Object.keys(current.taken).length:
      s.mode==='free'||s.mode==='steps'&&s.guide&&current.step<.85||driving()||s.installed||hatch()&&!s.single;
    stage.render(ground,s.mode!=='motion'&&(s.mode!=='free'||s.skin!=='bare'));
    if(poster){poster.remove();poster=null;}
    labelCylinders();
    const available=timing()||accessory()||driving()||(gearbox()||differential())&&!s.single||bench.active()&&!s.inspect&&s.scope!=='car'&&current.gap>=75;
    const labels=act('labels');
    labels.hidden=!available||s.shot==='macro';
    const annotate=available&&s.labels&&!transition&&!flight&&!spin&&s.shot!=='macro'&&spot.hidden;
    if(annotate&&driving())drawPins('drive',null,s.station);
    else if(annotate&&accessory())drawPins('belt',car.internals.accessory.stops,s.pulley);
    else if(annotate&&timing())drawPins('chains',car.internals.timing.stops,'');
    else if(annotate&&differential())drawPins('axle',car.internals.diff.stops,'');
    else if(annotate&&gearbox()){
      const pieces=car.internals.nine.rows.map((r,i)=>['P'+(i+1),{bodies:[r.ring]}]);
      drawPins('nine',new Map(pieces),'P'+s.row);
    }else if(annotate)drawPins(s.scope,bench.remaining(),s.tool,current.gap);
    else drawPins(null);
    host.dataset.busy=transition||flight?'yes':'no';
    if(playing||spin||transition||flight)schedule();else previous=0;
  }
  // Frame the destination before starting a tween. Each activation can interrupt
  // its predecessor, including reversing a half-open door or partial explosion.
  function change(duration=0,refit=true){
    hold=null;dismiss();stage.leave();stopSpin();sync();
    const target=snapshot();
    poseModel(target);bench.sync();
    if(refit)moveTo(frameForScene(target),separating()?0:Math.min(duration,.88));
    if(duration&&(!reduced.matches||playing)){
      transition={from:current,to:target,elapsed:0,duration};poseModel();
    }else{current=target;transition=null;}
    schedule();
  }
  function stopSpin(){if(spin){spin=false;syncPlayers();}}
  function manual(){
    if(hold)hold.flight=null;
    flight=null;stopSpin();stage.leave();
    if(driving()&&s.shot==='macro')s.shell=false;
    s.followNut=false;
    if(s.shot!=='custom'){s.shot='custom';syncView();}
    schedule();
  }
  function setShot(name,followNut=false){
    if(s.installed&&name==='macro'){s.installed=false;s.shot=name;change();return;}
    s.followNut=followNut;
    if(hold)hold.flight=null;
    if(gearbox()||suspension()||differential()||hatch()){s.single=name==='macro';poseModel();}
    stopSpin();if(!bench.active())dismiss();s.shot=name;syncView();
    if(driving()&&s.shell)poseModel();
    moveTo(frameForScene(),hatch()||separating()&&transition?0:.58);schedule();
  }
  function dismiss(){spot.hidden=true;spot.querySelector('div').replaceChildren();stage.select(null);schedule();}
  function trace(id){
    s.station=id;dismiss();sync();poseModel();
    if(s.shot==='macro')moveTo(frameForScene(),.64);
    else if(s.shot!=='auto'&&s.shot!=='custom')setShot('auto');
    schedule();
  }
  function benchTarget(mesh){
    const scopes=s.installed||hatch()&&!s.single?['car']:s.mode==='motion'&&['gear','brake','fluid','susp','diff','timing','accessory','boost','engine','oil','fuel','tail','wiper','lifter'].includes(s.demo)?[s.demo]:
      s.mode==='free'?['car']:['car',...(car.internals?['engine','gear']:[])];
    for(const scope of scopes){
      const part=rig.unitAt(mesh,scope);
      if(part)return {scope,key:part.key,name:part.name,role:part.role};
    }
  }
  function pick(item){
    if(bench.active()){bench.pick(item);return;}
    dismiss();
    if(!item)return;
    const {leaf,part,mesh}=item;
    const feature=mesh.userData.feature;
    if(gearbox()&&mesh.userData.row){s.row=mesh.userData.row;syncView();}
    if(s.mode==='free'&&(feature==='sideGlass'||feature==='doorSwitch'))windowAction(leaf);
    else if(s.mode==='free'&&feature==='roofPanel')windowAction('roof',true);
    else if(leaf&&s.mode==='free'&&(!item.feature||feature==='doorRelease'))operate(leaf,true);
    else stage.select(mesh);
    const unit=benchTarget(mesh);
    const focus=s.mode==='motion'&&unit?.scope===s.demo&&['oil','fuel','wiper','lifter','tail'].includes(s.demo)?unit:null;
    spot.querySelector('div').innerHTML=spotHTML(part,panels[leaf]?.name,focus||item.feature,unit,s.mode==='free');spot.hidden=false;
  }
  function windowAction(key,direct=false){
    const raised=s.skin==='bare';s.skin='full';
    if(key==='windows'){
      const value=sideWindows.some(k=>s.ports[k])?0:1;
      for(const id of sideWindows)s.ports[id]=value;
    }else s.ports[key]=1-s.ports[key];
    const roofView=key==='roof'&&!direct;
    if(roofView)s.shot=s.ports.roof?'roof':'auto';
    else if(raised)s.shot='auto';
    change(key==='roof'?1.43:.86,roofView||raised);
  }
  function operate(key,direct=false){
    if(key==='all'){const value=allOpen()?0:1;s.open=leaves(()=>value);}
    else s.open[key]=s.open[key]&&s.skin!=='bare'?0:1;
    if(s.skin==='bare')s.skin='full';
    // Only the controls and the interior close-ups need an automatic cut.
    // A direct tap retains a chosen exterior preset, including resize fitting.
    if(!direct||closeups[s.shot]){
      s.shot='auto';
      if(key!=='all'&&s.open[key])s.shot=key==='hatch'?'rear':panels[key].side===-1?'left':'auto';
    }else if(s.shot==='auto')s.shot='custom';
    // Retain a chosen orbit while expanding the frustum for newly opened panels.
    if(s.shot==='custom'){
      const p=stage.pose();change(.7,false);rig.free(s.open,s.skin,s.ports);
      moveTo(fit(car.root,p.az,p.el,cam.aspect),.7);poseModel();
    }else change(.7);
  }
  function goStep(i,auto=false,jump=false){
    s.step=limit(i,0,last);s.bench=false;s.guide=true;s.shot='auto';playing=auto;
    if(!s.step)s.solo=false;
    const adjacent=Math.abs(current.step-s.step)<=1.01;
    change(!jump&&adjacent?(auto?1.1:.79):0);
  }
  function spread(v,animate=false,refit=true){
    s.spread=v;s.bench=false;s.guide=false;playing=animate;
    if(animate)s.shot='auto';
    change(animate?Math.max(.5,2.25*Math.abs(current.spread-v)/100):0,refit);
  }
  function revealModel(){
    if(wide)return;
    const {top,bottom}=host.getBoundingClientRect();
    if(top>8&&bottom>innerHeight||top<-65&&innerWidth>900)host.scrollIntoView({block:'start'});
  }
  function setMode(mode,demo,fromPiece=false){
    if(s.mode===mode&&!demo)return;
    const focus=fromPiece?watchPiece(demo,s.scope,bench.selection()):{};
    s.mode=mode;s.shot='auto';s.single=false;s.installed=false;s.followNut=false;playing=false;
    if(mode==='motion'){
      if(demo){
        s.demo=demo;s.angle=demo==='engine'?65:0;s.dialBase=0;s.bias=0;s.offsets=null;s.station='';
        if(demo==='engine'||demo==='timing'){
          s.advance=s.retard=0;s.linked=false;s.chainFocus='pair';s.cylinder=1;
        }
        Object.assign(s,focus);
      }
      playing=!reduced.matches;
    }
    $('.room-panels').scrollTop=0;change();
    revealModel();
  }
  function toggleFull(on){
    if(on===wide)return;
    wide=on;
    if(on){
      for(let node=host;node!==document.body;node=node.parentElement){
        for(const el of node.parentElement.children){
          if(el===node||el===dialog||el.inert||el.tagName==='SCRIPT')continue;
          el.inert=true;keepInert.push(el);
        }
      }
    }else{for(const el of keepInert)el.inert=false;keepInert=[];}
    document.documentElement.classList.toggle('room-wide',on);host.classList.toggle('room-wide',on);
    const el=act('wide');el.title=el.ariaLabel=on?'退出全屏':'全屏观察';el.innerHTML=icon(on?'close':'expand',18);
    if(!disposed)el.focus({preventScroll:true});
    if(!disposed)resize();
  }
  function run(key){
    if(key==='stepPlay'||key==='spreadPlay'){
      if(playing){
        hold={transition,flight};transition=flight=null;playing=false;syncPlayers();schedule();return;
      }
      if(hold){
        ({transition,flight}=hold);hold=null;playing=true;syncPlayers();schedule();return;
      }
    }
    switch(key){
      case 'dismiss': dismiss();break;
      case 'wide':toggleFull(!wide);break;
      case 'in':case 'out':stage.zoom(key==='in'?.8:1.25);break;
      case 'spin':if(spin)stopSpin();else{
        const {az,el}=stage.pose();manual();spin=true;syncPlayers();
        moveTo(orbitFrame(car.root,az,el,cam.aspect),.46);
      }break;
      case 'sameAngle':
        // Deliberately bypass the ordinary lesson reset. Keep the current
        // crank turn, offsets, chosen cylinder and paused/playing state.
        s.demo=timing()?'engine':'timing';s.linked=true;s.single=false;s.chainFocus='pair';
        s.shot='macro';change();revealModel();break;
      case 'exchange':
        playing=false;s.angle=exchangeAngle(s.angle,s.cylinder,s.dialBase);
        if(timing())s.chainFocus='pair';
        setShot('macro');poseModel();syncPlayers();break;
      case 'baseline':
        playing=false;s.advance=s.retard=0;syncView();poseModel();syncPlayers();break;
      case 'rubber':s.tyre=s.single||!s.tyre;s.single=false;s.shot='auto';change();break;
      case 'onCar':if(mountable()){s.installed=!s.installed;s.shot='auto';change();}break;
      case 'followNut':setShot('macro',!s.followNut);break;
      case 'macro':setShot(s.shot==='macro'||s.single?'auto':'macro');break;
      case 'reset':setShot('auto');break;
      case 'labels':s.labels=!s.labels;pressed(act('labels'),s.labels);break;
      case 'shell':s.shell=s.shot==='macro'||!s.shell;s.shot='auto';change();break;
      case 'traceOff':s.shot='auto';trace('');moveTo(frameForScene(),.62);break;
      case 'all':operate('all');break;
      case 'windows':case 'roof':windowAction(key);break;
      case 'lamp':s.lamp=!s.lamp;if(s.skin!=='full'){s.skin='full';change();}stage.paint(s.paint,s.lamp);sync();break;
      case 'guide':if(s.bench||!s.guide)goStep(s.step,false,true);break;
      case 'spread':if(s.bench||s.guide){s.shot='auto';current={...current,spread:0};spread(100,!reduced.matches);}break;
      case 'bench':if(!s.bench){s.bench=true;playing=false;s.shot='auto';change();}break;
      case 'take':case 'undo':case 'inspect':case 'restore':case 'separate':bench.action(key);break;
      case 'prev':case 'next':goStep(s.step+(key==='prev'?-1:1));break;
      case 'start':s.reverse=false;goStep(0,false,true);break;
      case 'solo':s.solo=!s.solo;playing=false;s.shot='auto';change();break;
      case 'reverse':s.reverse=!s.reverse;playing=false;if(hold)change();else sync();break;
      case 'stepPlay':
        if(s.step===(s.reverse?0:last))goStep(s.reverse?last:0,false,true);
        stepTimer=0;playing=true;syncPlayers();break;
      case 'spreadPlay':spread(s.spread>=100?0:100,true);break;
      case 'fold':case 'unfold':spread(key==='fold'?0:100,!reduced.matches);break;
      case 'play':playing=!playing;syncPlayers();break;
      case 'rewind':playing=false;s.angle=0;s.dialBase=0;s.bias=0;s.offsets=null;poseModel();syncPlayers();break;
    }
    schedule();
  }
  listen(host,'click',e=>{
    const target=e.target.closest('button,a');if(!target)return;
    if(target.tagName==='A'){
      if(target.hash.startsWith('#lab/')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)entry.fromRoom?.(target.hash,s);
      return;
    }
    const {roomMode,act,leaf,skin,place,paint,demo,watch,tray,tool,pin,cylinder,chamber,stroke,row}=target.dataset;
    if(act)run(act);
    else if(gearbox()&&(row||pin)){
      const selected=Number(row||pin.slice(1)),reset=s.single&&s.row===selected;
      s.row=selected;setShot(reset?'auto':'macro');
    }else if(cylinder||chamber){
      s.cylinder=Number(cylinder||chamber);poseModel();
      if(chamber||s.shot==='macro')setShot('macro');
      else{dismiss();syncView();}
    }else if(stroke!==undefined){
      playing=false;s.angle=phaseTarget(s.angle,s.cylinder,Number(stroke),s.dialBase);
      dismiss();poseModel();syncPlayers();schedule();
    }
    else if(pin&&accessory()){s.pulley=pin;setShot('macro');poseModel();}
    else if(pin&&timing()){s.chainFocus=pin;setShot('macro');}
    else if(pin&&differential()){
      const assembly=car.internals.diff.stops.get(pin).bodies[0];
      const mesh=assembly.getObjectByProperty('isMesh',true);
      const part=partById.get(mesh.userData.part);
      pick({part,mesh,feature:{name:assembly.name,role:part.role}});stage.select(assembly);
    }
    else if(pin){if(driving())trace(s.station===pin?'':pin);else if(bench.active())bench.choose(pin);}
    else if(roomMode)setMode(roomMode);
    else if(tray){
      const next=tool||trayPiece(tray,s,bench.selection());
      if(s.scope==='car'&&tray!=='car')s.returnPart=s.tool;
      s.bench=true;s.inspect=false;s.scope=tray;s.tool=next;
      if(s.mode!=='steps')setMode('steps');
      else{s.shot='auto';playing=false;change();}
    }
    else if(leaf)operate(leaf);
    else if(skin){s.skin=skin;s.shot='auto';change(.5);}
    else if(place){
      if(place===s.shot){setShot('auto');return;}
      s.open[closeups[place]]=1;s.shot=place;s.skin='full';change(.98);
    }else if(paint){
      s.paint=Number(paint);stage.paint(s.paint,s.lamp);
      if(s.skin==='bare'){s.skin='full';s.shot='auto';}change();
    }else if(watch==='timing'&&accessory()||watch==='accessory'&&timing()){
      // The internal chain and the external belt share a crankshaft. Keep
      // its unwrapped angle (two turns for the cams) and play/pause state.
      s.demo=watch;s.pulley='pulley';s.chainFocus='drive';s.shot='macro';
      change();revealModel();
    }else if(demo||watch)setMode('motion',demo||watch,!!watch&&bench.active());
  });
  listen(host,'input',e=>{
    const {scrub}=e.target.dataset;if(!scrub)return;
    const v=Number(e.target.value);
    if(scrub==='rpm'&&accessory()){
      s.rpm=v;$('[data-rpm]').value=v;poseModel();schedule();return;
    }
    playing=false;
    if(scrub==='eccentric'||scrub==='cutoff'){
      s[scrub]=v;$(`[data-value="${scrub}"]`).value=v+(scrub==='eccentric'?' mm':'%');
      poseModel();syncPlayers();schedule();return;
    }
    if(scrub==='step')goStep(v,false,true);
    if(scrub==='spread')spread(v,false,s.shot!=='custom');
    if(scrub==='separate')bench.separate(v);
    if(!vvt.hidden&&(scrub==='advance'||scrub==='retard')){
      s[scrub]=v;
      if(s.shot==='auto'){if(timing())s.chainFocus='pair';setShot('macro');}
      $(`[data-value="${scrub}"]`).value=v+'°';poseModel();syncPlayers();schedule();
    }
    if(scrub==='angle'){
      s.angle=seek(s.angle,demos[s.demo].period,v,s.dialBase);poseModel();syncPlayers();schedule();
    }
  });
  listen(host,'change',e=>{
    const d=e.target.dataset,v=e.target.value;
    if('viewpoint' in d)setShot(v);
    else if('roomStep' in d)goStep(Number(v));
    else if('scope' in d)bench.scope(v);
    else if('piece' in d)bench.choose(v);
    else if('tempo' in d)s.tempo=Number(v);
    else if('beltWheel' in d){s.pulley=v;syncView();poseModel();if(s.shot==='macro')setShot('macro');schedule();}
    else if('chainLook' in d){s.chainFocus=v||'pair';setShot(v?'macro':'auto');}
    else if('station' in d)trace(v);
    else if('amplitude' in d){s.amplitude=Number(v);poseModel();schedule();}
    else if('corner' in d){
      s.offsets=shiftDifferential(s.angle,s.corner,Number(v),s.offsets);s.corner=Number(v);
      sync();poseModel();schedule();
    }else if('coupling' in d){
      s.offsets=shiftFluid(s.angle,s.coupling,Number(v),s.offsets);s.coupling=Number(v);
      sync();poseModel();schedule();
    }else if('gear9' in d){
      s.offsets=shift725(s.angle,s.gear9,Number(v),s.offsets);s.gear9=Number(v);
      sync();poseModel();schedule();
    }else if('ratio' in d){
      s.bias=shiftOffset(s.angle,s.ratio,Number(v),s.bias);s.ratio=Number(v);poseModel();schedule();
    }else if('trans' in d){
      s.trans=Number(v);s.angle=0;s.dialBase=0;poseModel();schedule();
    }
  });
  listen(document,'keydown',e=>{
    if(dialog?.open||e.isComposing)return;
    if(e.key==='Escape'&&wide){e.preventDefault();toggleFull(false);}
    else if(e.key==='Escape'&&!spot.hidden)dismiss();
    else if(e.key==='Escape'&&bench.active())s.inspect?bench.action('inspect'):bench.choose('');
    else if(e.target===canvas&&e.code==='Space'){
      e.preventDefault();run(bench.active()?'inspect':s.mode==='motion'?'play':s.mode==='steps'?s.guide?'stepPlay':'spreadPlay':'spin');
    }
  });
  function resize(){
    if(!stage.resize())return;
    flight=null;if(hold)hold.flight=null;
    if(spin){const {az,el}=stage.pose();stage.apply(orbitFrame(car.root,az,el,cam.aspect));}
    else if(s.shot!=='custom')stage.apply(frameForScene());
    schedule();
  }
  const watcher=new ResizeObserver(resize),visibility=new IntersectionObserver(entries=>{
    offscreen=!entries[0].isIntersecting;previous=0;if(!offscreen)schedule();
  });
  const pause=new MutationObserver(()=>{previous=0;schedule();});
  listen(document,'visibilitychange',()=>{previous=0;schedule();});
  function dispose(){
    if(disposed)return;
    disposed=true;toggleFull(false);controller.abort();cancelAnimationFrame(frame);
    watcher.disconnect();visibility.disconnect();pause.disconnect();stage.dispose();
  }
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();dispose();unavailable();});
  try{
    stage.paint(s.paint,s.lamp);sync();poseModel();bench.sync();stage.resize();
    if(hold&&stored.aspect!==cam.aspect)hold.flight=null;
    if(stored&&s.shot==='custom'&&stored.aspect!==cam.aspect)stage.apply(fit(car.root,stored.p.az,stored.p.el,cam.aspect));
    else stage.apply(stored?.p&&stored.aspect===cam.aspect?stored.p:frameForScene());
    watcher.observe(canvas.parentElement);visibility.observe(canvas);
    if(origin)revealModel();
    if(dialog)pause.observe(dialog,{attributes:true,attributeFilter:['open']});
    schedule();
  }catch(error){dispose();throw error;}
  // This also covers links outside the canvas, search and browser navigation.
  // Save the exact frame for manual views and resumable playback. A transient
  // flight without a saved clock must instead return to the selected preset.
  return ()=>{
    if(disposed)return;
    try{
      if(visit.key){
        const paused=s.mode==='steps'&&!s.bench&&(hold||playing);
        const keepPose=s.shot==='custom'||(!transition&&!flight)||(paused&&!hold);
        historyFrames.delete(visit.key);
        historyFrames.set(visit.key,{hash:visit.hash,state:structuredClone(s),p:keepPose?stage.pose():null,aspect:cam.aspect,
          current:paused?current:null,hold:paused?copyMotion(hold||{transition,flight}):null,stepTimer});
        if(historyFrames.size>12)historyFrames.delete(historyFrames.keys().next().value);
      }
    }finally{dispose();}
  };
}
