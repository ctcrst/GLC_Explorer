import {parts,partById,systems,systemByKey} from './catalog.mjs';
import {media,lessons,quiz,searchParts,resolveRoute} from './learning.mjs';
import {experimentFor,frame} from './labs.mjs';
import {roomInput,labInput,matchLabel} from './lab-motion.mjs';
import {saveStudyFile} from './export.mjs';
import {restoreRounds} from './recall.mjs';
import {mountRecall} from './recall-page.mjs';
import {icon,closeButton,photo,sourceDetail} from './ui.mjs';
import {home,header,directory,modelSelection,modelReading,fallback,flatShowroom} from './home.mjs';
import {card,partPage,labPage,indexPage,indexInput,resultItems,filterParts,sourcesPage,sourceList,quizPage} from './pages.mjs';

const $=(sel,parent=document)=>parent.querySelector(sel),all=(sel,parent=document)=>[...parent.querySelectorAll(sel)];
const main=$('#content'),mast=$('#mast'),modal=$('#modal'),toast=$('#toast');
const key='x253.atlas.1';
let persist=true;
const valid=a=>new Set(Array.isArray(a)?a.filter(id=>partById.has(id)):[]);
function load(fallback){
  let data;
  try{data=localStorage.getItem(key);}catch{persist=false;if(fallback)return fallback;}
  let saved;
  try{saved=JSON.parse(data)||{};}catch{saved={};}
  return {
    books:valid(saved.books),done:valid(saved.done),last:partById.has(saved.last)?saved.last:null,
    best:Number.isInteger(saved.best)&&saved.best>=0&&saved.best<=quiz.length?saved.best:null,
    rounds:restoreRounds(saved.rounds),chapter:systemByKey.has(saved.chapter)?saved.chapter:undefined
  };
}
let record=load();
const attempt={index:0,answers:[],best:record.best};
const filters={query:'',system:'all',state:'all'};
let route,activePart,group=0,dispose=()=>{},messageTimer,play=0,updateLab,restoreZoom;
function adopt(next){
  record=next;attempt.best=next.best;
  $('.library-btn')?.classList.toggle('has-books',record.books.size>0);
}
// A tab following a link must not write its stale copies of other tabs'
// bookmarks, scores or exercises. Apply only the explicit local change.
function save(mutate){
  const next=persist?load(record):record;
  mutate(next);adopt(next);
  if(!persist)return;
  try{localStorage.setItem(key,JSON.stringify({...next,books:[...next.books],done:[...next.done]}));}
  catch{persist=false;}
}
window.addEventListener('storage',event=>{
  if(!persist||event.key!==key&&event.key!==null)return;
  const old=record;adopt(load(old));
  const changed=activePart&&['done','books'].some(k=>old[k].has(activePart.id)!==record[k].has(activePart.id));
  if(changed)$('.part-card').innerHTML=card(activePart,record);
  if(route?.view==='index')updateIndex();
  const list=$('.directory');
  if(list&&(old.done.size!==record.done.size||[...old.done].some(k=>!record.done.has(k))))list.innerHTML=directory(group,record.done);
  const tab=$('[data-library-tab][aria-pressed=true]',modal);
  if(tab)libraryTab(tab.dataset.libraryTab);
});
function notice(message){clearTimeout(messageTimer);toast.textContent=message;toast.classList.add('show');messageTimer=setTimeout(()=>toast.classList.remove('show'),1850);}
function updateIndex(){
  const r=filterParts(filters,record);
  $('.results').innerHTML=r.html;$('.results-meta span').textContent=`${r.count} 个结果`;
}
function initIndex(){
  const input=$('main input'),sys=$('#filter-system'),status=$('#filter-state');
  input.value=filters.query;sys.value=filters.system;status.value=filters.state;
  input.oninput=()=>{filters.query=input.value;updateIndex();};
  sys.onchange=()=>{filters.system=sys.value;updateIndex();};
  status.onchange=()=>{filters.state=status.value;updateIndex();};updateIndex();
}
function hideModal(){
  if(restoreZoom){restoreZoom();restoreZoom=null;}
  if(modal.open)modal.close();modal.innerHTML='';modal.className='';
}
function show(title,body,style=''){
  hideModal();modal.className=style;
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${closeButton}</div><div class="modal-body">${body}</div>`;
  modal.setAttribute('aria-labelledby','dialog-title');modal.showModal();
}
modal.addEventListener('cancel',e=>{e.preventDefault();hideModal();});
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hideModal();}});
function search(){
  show('搜索图鉴',`${indexInput}<div class="search-count"></div><div class="quick-results"></div>`,'search-dialog');
  const input=$('input',modal),out=$('.quick-results',modal);
  input.oninput=()=>{
    const list=searchParts(input.value);
    $('.search-count',modal).textContent=input.value?`找到 ${list.length} 项${list.length>16?' · 显示前 16 项':''}`:'常用入口';
    out.innerHTML=resultItems(input.value?list.slice(0,16):['piston','turbine','converter','transfer','damper','abs','eps','battery'].map(id=>partById.get(id)),record,true);
  };
  input.onkeydown=e=>{
    if(e.isComposing)return;
    // Closing the dialog restores focus. Do not also activate that control.
    if(e.key==='Enter'){e.preventDefault();$('a',out)?.click();}
    if(e.key==='ArrowDown'){e.preventDefault();$('a',out)?.focus();}
  };
  input.oninput();input.focus();
}
function library(){
  show('我的学习记录',`<p class="record-info"></p><a class="continue" hidden></a>
  <div class="small-tabs"><button data-library-tab="books" aria-pressed="true">已收藏</button><button data-library-tab="done" aria-pressed="false">已掌握</button></div><div class="quick-results"></div>`,'search-dialog');libraryTab('books');
}
function libraryTab(tab){
  const recent=partById.get(record.last),resume=$('.continue',modal);
  $('.record-info',modal).textContent=`已掌握 ${record.done.size} / ${parts.length} 项，已收藏 ${record.books.size} 项。${persist?'仅保存在此浏览器中。':'浏览器限制了本地存储，本次会话仍可使用。'}`;
  resume.hidden=!recent;
  if(recent){resume.href='#part/'+recent.id;resume.innerHTML=`继续阅读 · ${recent.name}${icon('arrow',17)}`;}
  else resume.removeAttribute('href');
  all('[data-library-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.libraryTab===tab)));
  const list=[...record[tab]].reverse().map(k=>partById.get(k));
  $('.quick-results',modal).innerHTML=list.length?resultItems(list,record,true):`<p class="empty-record">${tab==='books'?'在零件详情中点书签，把想复习的条目放在这里。':'读完零件原理后，点击“标记为已掌握”记录进度。'}</p>`;
}
function enlarged(){
  const field=$('.drawing-field'),parent=field.parentNode,after=field.nextElementSibling;
  show(systemByKey.get(activePart.system).name,'<div class="large-plate"></div><div class="zoom-desc"></div>','zoom-dialog');
  $('.large-plate',modal).append(field);zoomDescription();
  restoreZoom=()=>{parent.insertBefore(field,after);};
}
function enlargedModel(){
  const viewer=$('.viewer'),parent=viewer.parentNode;
  show('三维底盘 · 教学示意','<div class="model-full drafting"></div>','model-dialog');
  $('.model-full',modal).append(viewer);
  restoreZoom=()=>parent.append(viewer);
}
function zoomDescription(){
  const large=$('.large-plate',modal);if(!large)return;
  $('.zoom-desc',modal).innerHTML=`<b>${activePart.name}</b>　${activePart.role}。${activePart.how}`;
  const pin=$('.target.on',large).getBoundingClientRect(),box=large.getBoundingClientRect();
  if(pin.left<box.left+18 || pin.right>box.right-18)large.scrollLeft+=pin.left+pin.width/2-box.left-box.width/2;
}
function remember(p){activePart=p;group=systemByKey.get(p.system).group;save(r=>{r.last=p.id;});}
// URL changes from an in-place selection must not remount the page. WebKit
// may rate-limit replaceState; location.replace then queues hashchange events
// even though the new part is already selected in the open drawing or viewer.
let displayedHash;
function markRoute(hash){
  displayedHash=hash;
  document.body.dataset.route=hash.slice(1)||'home';
}
function replaceSelection(path){
  const hash='#'+path;
  if(location.hash!==hash){
    try{history.replaceState(null,'',hash);}
    catch{try{location.replace(hash);}catch{/* Keep selection usable in restricted readers. */}}
  }
  markRoute(hash);
}
function pick(id){
  const p=partById.get(id);if(!p||p.system!==activePart?.system)return;
  remember(p);
  for(const name of ['wire','pin','label']){
    for(const el of all(`[data-${name}]`)){
      const on=el.dataset[name]===id;
      el.classList.toggle('on',on);
      if(name==='label')el.setAttribute('aria-pressed',String(on));
    }
  }
  $('.part-card').innerHTML=card(p,record);$('[data-switch-part]').value=id;zoomDescription();
  const back=$('[data-back-step]');
  if(back)back.hidden=id===back.dataset.pick;
  document.title=`${p.name} · GLC 300 机械图鉴`;
  for(const link of all('[data-step]')){
    if(link.dataset.step===id)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');
  }
  if(route.view==='part'){
    route.id=id;
    replaceSelection('part/'+id);
  }
}
function toggle(tab,id){
  const undo=record[tab].has(id);
  save(r=>{if(undo)r[tab].delete(id);else r[tab].add(id);});
  $('.part-card').innerHTML=card(activePart,record);
  notice((tab==='books'?(undo?'已取消收藏':'已加入收藏'):(undo?'已撤销掌握标记':'已标记为掌握'))+(persist?'':' · 仅本次会话有效'));
}
function stopLab(){cancelAnimationFrame(play);play=0;}
// Native scroll handles touch and keyboard. Keep a drag on the scroll port,
// not the individual SVG node, which is replaced on every animation frame.
function labZoom(diagram,button){
  let origin;
  button.onclick=()=>{
    const large=diagram.classList.toggle('magnified');
    button.setAttribute('aria-pressed',String(large));button.innerHTML=icon(large?'minus':'plus',18);
    button.title=large?'还原原理图':'放大原理图';button.setAttribute('aria-label',button.title);
    diagram.tabIndex=large?0:-1;
    diagram.scrollLeft=(diagram.scrollWidth-diagram.clientWidth)/2;
    if(large)notice('拖动查看细节，下方仍可调节参数');
  };
  diagram.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button||!diagram.classList.contains('magnified'))return;
    e.preventDefault();diagram.setPointerCapture(e.pointerId);
    origin=[e.clientX+diagram.scrollLeft,e.clientY+diagram.scrollTop];
  };
  diagram.onpointermove=e=>{
    if(!origin||!diagram.hasPointerCapture(e.pointerId))return;
    diagram.scrollTo(origin[0]-e.clientX,origin[1]-e.clientY);
  };
  diagram.onlostpointercapture=()=>{origin=null;};
}
// In-memory only. A comparison in the single-gear diagram must not overwrite
// the ratios on the nine-speed page when the reader goes back.
// Keep one settings record per experiment for this tab only. The second
// slider of the 9G table (example RPM) has no equivalent on the slow rig.
const labSettings=new Map();
function fromRoom(hash,state){
  const target=resolveRoute(hash);
  if(target.view!=='lab')return;
  const result=labInput(target.mode||target.id,state);
  if(!result)return;
  if(result.note)notice(result.note);
  if(!result.values)return;
  const e=experimentFor(target.id,target.mode),previous=labSettings.get(e)?.values;
  const values=e.controls.map((c,i)=>result.values[i]??previous?.[i]??c.start);
  labSettings.set(e,{values,cylinder:result.cylinder,base:result.base});
}
function initLab(id,mode){
  const e=experimentFor(id,mode),inputs=all('.lab-controls input'),outputs=all('.lab-controls output'),button=$('[data-play]');
  const diagram=$('.lab-graphic'),stage=$('.motor-stage'),zoom=$('[data-zoom-lab]');let motor=null;
  $('[data-switch-lab]').onchange=e=>{location.hash='lab/'+e.target.value;};
  labZoom(diagram,zoom);
  const preset=labSettings.get(e),match=$('[data-match-label]');
  let cylinder=preset?.cylinder,base=preset?.base;
  if(preset)inputs.forEach((x,i)=>x.value=preset.values[i]);
  if(stage){
    const hint=$('.motor-hint'),buttons=all('[data-engine-mode]');
    const switchView=(use3d,message)=>{
      zoom.hidden=diagram.hidden=use3d;stage.hidden=!use3d;
      hint.textContent=message||(use3d?'移去缸体和缸盖，观察销轴与连杆':'四缸按 1 → 3 → 4 → 2 做功');
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(use3d===(b.dataset.engineMode==='3d'))));
    };
    const unavailable=()=>{
      if(!stage.isConnected)return;
      buttons[1].disabled=true;switchView(false,'未启用 WebGL 2，仍可播放冲程剖面');
      motor?.dispose();motor=null;updateLab();
    };
    buttons[0].onclick=()=>{switchView(false);updateLab();};
    buttons[1].onclick=async()=>{
      switchView(true);
      if(!motor){
        try{
          const {mountMotor}=await import('./motor.mjs');
          if(!stage.isConnected||motor||stage.hidden)return;
          motor=mountMotor(stage,unavailable);
          if(!motor)return unavailable();
        }catch(error){console.warn('3D motor unavailable',error);return unavailable();}
      }
      updateLab();
    };
    dispose=()=>motor?.dispose();
  }
  const playLabel=()=>{if(button){button.innerHTML=icon(play?'pause':'play',18);button.setAttribute('aria-label',play?'暂停':'播放慢动作');}};
  updateLab=()=>{
    const values=inputs.map(el=>Number(el.value)),settings={values,cylinder,base};
    labSettings.set(e,settings);
    const label=matchLabel(mode||id,settings);if(match.textContent!==label)match.textContent=label;
    const {svg,description,metrics}=frame(id,values,mode,base);
    if(!diagram.hidden)diagram.innerHTML=svg;
    else motor?.setAngle(values[0]);
    $('.lab-description').textContent=description;
    $('.measurement').innerHTML=metrics.map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join('');
    values.forEach((v,i)=>{
      const c=e.controls[i];outputs[i].textContent=c.options?c.options[v]:`${v} ${c.unit}`;
      inputs[i].setAttribute('aria-valuetext',outputs[i].textContent);
      inputs[i].style.setProperty('--fill',100*(v-c.min)/(c.max-c.min)+'%');
    });
    all('[data-option]').forEach(b=>{const [i,val]=b.dataset.option.split(':');b.setAttribute('aria-pressed',String(values[i]===Number(val)));});
    playLabel();
  };
  inputs.forEach((el,i)=>el.oninput=()=>{
    stopLab();if(i===1&&mode==='planetary')base=0;
    updateLab();
  });
  for(const x of all('[data-compare]'))x.onclick=()=>{stopLab();playLabel();};
  $('[data-reset-lab]').onclick=()=>{stopLab();base=0;cylinder=1;inputs.forEach((x,i)=>x.value=e.controls[i].start);updateLab();};
  if(button)button.onclick=()=>{
    if(play){stopLab();playLabel();return;}
    const {min,max}=e.controls[0],end=e.duration*1000,current=Number(inputs[0].value);
    const start=performance.now()-(current===max?0:(current-min)/(max-min)*end);
    let last=-Infinity;
    function step(now){
      const elapsed=now-start;
      if(now-last>=38||elapsed>=end){last=now;inputs[0].value=String(Math.min(max,min+(max-min)*elapsed/end));updateLab();}
      if(elapsed<end)play=requestAnimationFrame(step);else{play=0;playLabel();}
    }
    play=requestAnimationFrame(step);playLabel();
  };
  updateLab();
}
function redrawQuiz(){main.innerHTML=quizPage(attempt,record.chapter||partById.get(record.last)?.system);}
function render(){
  hideModal();dispose();dispose=()=>{};stopLab();activePart=null;
  const from=route;route=resolveRoute(location.hash);
  const {view,id,step}=route;
  mast.innerHTML=header(['learn','part'].includes(view)?'home':view);
  $('.library-btn').classList.toggle('has-books',record.books.size>0);
  let title='';
  if(view==='home'){
    main.innerHTML=home(id,group,record.done,atlasImages.coach);
    if(id==='show'){
      const host=$('.showroom');
      const returning=from?.view==='lab';
      const comparison=returning&&route.entry==='watch'?
        roomInput(from.mode||from.id,route.part,labSettings.get(experimentFor(from.id,from.mode))):null;
      const labHash=returning?`#lab/${from.id}${from.mode?'/'+from.mode:''}`:'';
      const unavailable=()=>{
        if(!host.isConnected)return;
        host.innerHTML=flatShowroom(route,labHash);
        $('[data-retry-room]',host).onclick=render;
      };
      // Paint the navigation and offline preview before initializing WebGL.
      async function start(){
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(!host.isConnected)return;
        const {mountShowroom}=await import('./showroom.mjs');
        if(!host.isConnected)return;
        const cleanup=await mountShowroom(host,unavailable,{...route,comparison,fromRoom});
        if(!cleanup)return;
        if(host.isConnected)dispose=cleanup;else cleanup();
      }
      start().catch(error=>{console.warn('3D showroom unavailable',error);unavailable();});
    }
    if(id==='model'){
      const container=$('.viewer'),reading=$('.model-reading');
      const initial=atlasModelParts.has(route.part)?route.part:'';
      const setAddress=p=>{
        $('.directory').hidden=!!p;reading.hidden=!p;
        reading.dataset.part=p;reading.innerHTML=modelReading(p);
        $('.home-layout').classList.toggle('reading-open',!!p);
        replaceSelection('home/model'+(p?'/'+p:''));
      };
      const unavailable=(p=initial,body=false)=>{
        if(!container.isConnected)return;
        container.innerHTML=fallback(p,body);setAddress(p);
        const chooser=$('[data-model-part]',container);
        chooser.onchange=()=>{
          unavailable(chooser.value,$('[data-static-layer="structure"]',container).ariaPressed==='true');
          $('[data-model-part]',container).focus({preventScroll:true});
        };
        for(const button of all('[data-static-layer],[data-locate]',container))button.onclick=()=>{
          const {staticLayer,locate}=button.dataset;
          unavailable(locate||'',staticLayer==='structure');
          $(staticLayer?`[data-static-layer="${staticLayer}"]`:'.no-gl div a',container).focus({preventScroll:true});
        };
      };
      import('./viewer.mjs').then(({mountViewer})=>{
        if(!container.isConnected)return;
        dispose=mountViewer(container,(p,power)=>{
          $('.model-info',container).innerHTML=modelSelection(p,power);
          setAddress(p);
        },unavailable,initial);
      }).catch(error=>{console.warn('3D unavailable',error);unavailable();});
    }
  }else if(view==='part'||view==='learn'){
    const p=partById.get(view==='learn'?lessons[id].steps[step]:id);remember(p);title=p.name;
    main.innerHTML=partPage(p,route,record);
    $('[data-switch-system]').onchange=e=>{location.hash='part/'+systemByKey.get(e.target.value).parts[0].id;};
    $('[data-switch-part]').onchange=e=>pick(e.target.value);
    $('.chain [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'});
  }else if(view==='index'){title='零件索引';main.innerHTML=indexPage();initIndex();}
  else if(view==='lab'){title=experimentFor(id,route.mode).name;main.innerHTML=labPage(id,route.mode);initLab(id,route.mode);}
  else if(view==='quiz'){
    title='结构自测';
    if(route.mode){
      // Keep the current shuffled question stable even if another tab plays.
      const rounds=(persist?load(record):record).rounds,roundKey=route.mode+'/'+id;
      mountRecall(main,route,rounds,()=>save(r=>{r.chapter=id;r.rounds[roundKey]=rounds[roundKey];}));
    }
    else redrawQuiz();
  }
  else if(view==='sources'){title='资料库';main.innerHTML=sourcesPage();$('#source-filter').onchange=e=>{$('.source-list').innerHTML=sourceList(e.target.value);};}
  document.title=title?`${title} · GLC 300 机械图鉴`:'GLC 300 · 机械图鉴';
  markRoute(location.hash);
  if(location.hash==='#content')main.focus();
  if(!(from?.view==='home' && view==='home' && scrollY<140))window.scrollTo(0,0);
}

const offlineCopy=/^https?:$/.test(location.protocol)?`<a href="./index.html" download="GLC_Explorer.html">${icon('download',15)} 保存离线版</a>`:'';
$('#foot').innerHTML=`<div class="wrap"><span>GLC 300　/　X253　·　独立编写的结构学习图鉴</span>
  <span class="foot-links" role="navigation" aria-label="图鉴信息">${offlineCopy}<a href="#sources">车型范围、图片授权与来源</a>
  <a href="https://github.com/ctcrst/GLC_Explorer" target="_blank" rel="noopener noreferrer">GitHub ${icon('out',15)}</a></span></div>`;
document.addEventListener('click',event=>{
  const el=event.target.closest('button,a,[data-label],[data-pin]');if(!el)return;
  const d=el.dataset;
  if(el.tagName.toLowerCase()==='a'){
    const href=el.getAttribute('href')||'';
    if(href==='#content'){event.preventDefault();main.focus();return;}
    if(href.startsWith('#')){
      if(modal.open)hideModal();
      if(href===location.hash){event.preventDefault();render();}
    }
    return;
  }
  if(d.pin||d.label||d.pick)pick(d.pin||d.label||d.pick);
  else if(d.bookmark)toggle('books',d.bookmark);
  else if(d.done)toggle('done',d.done);
  else if('search' in d)search();
  else if('library' in d)library();
  else if(d.libraryTab)libraryTab(d.libraryTab);
  else if('close' in d)hideModal();
  else if('enlarge' in d)enlarged();
  else if('enlargeModel' in d)enlargedModel();
  else if('modelJump' in d){
    const select=$('[data-model-part]');
    select.value=d.modelJump;select.dispatchEvent(new CustomEvent('change',{detail:'jump'}));
    if(event.detail===0){
      const next=d.modelJump?$(`[data-model-jump="${d.modelJump}"]`):$('[data-model-part]');
      next?.focus({preventScroll:true});
    }else if(window.matchMedia('(max-width:900px)').matches){
      $('.viewer').scrollIntoView({block:'start'});
    }
  }
  else if(d.export){
    try{saveStudyFile(d.export);}catch{notice('此窗口无法下载，请用浏览器打开网页后再导出。');}
  }
  else if(d.photo)show('图片对照',photo(d.photo),'photo-dialog');
  else if(d.ref){
    const topic=activePart||partById.get(el.closest('.model-reading,.home-caption,[data-recall-feedback]')?.dataset.part)||(route.view==='quiz'?partById.get(quiz[attempt.index]?.id):null);
    const lab=route.view==='lab'?route.id:null;
    const system=topic?.system||systems.find(s=>s.lab===lab)?.key;
    const detail=sourceDetail(d.ref,system,topic?.id||route.mode||lab);
    show('资料出处',detail+`<a class="all-sources" href="#sources">查看车型说明与全部资料 ${icon('arrow',17)}</a>`);
  }
  else if('group' in d){
    group=group===Number(d.group)?-1:Number(d.group);
    $('.directory').innerHTML=directory(group,record.done);
    if(event.detail===0)$(`[data-group="${d.group}"]`).focus();
  }else if('clearFilters' in d){Object.assign(filters,{query:'',state:'all',system:'all'});initIndex();}
  else if(d.option){const [i,v]=d.option.split(':');const input=$('#range'+i);input.value=v;input.oninput();}
  else if('answer' in d && attempt.answers[attempt.index]===undefined){attempt.answers.push(Number(d.answer));redrawQuiz();}
  else if('nextQuestion' in d){
    attempt.index++;
    if(attempt.index===quiz.length){
      const score=attempt.answers.filter((n,i)=>quiz[i].answer===n).length;
      save(r=>{r.best=Math.max(r.best||0,score);});
    }
    redrawQuiz();$('.self-test').scrollIntoView({block:'start'});
  }else if('restart' in d){attempt.index=0;attempt.answers=[];redrawQuiz();}
});
function hover(el,on){
  if(!el)return;
  if(el.dataset.key)$(`[data-chapter="${el.dataset.key}"]`)?.classList.toggle('pointed',on);
  if(el.dataset.chapter)$(`[data-key="${el.dataset.chapter}"]`)?.classList.toggle('pointed',on);
  const id=el.dataset.label||el.dataset.pin;
  if(id){for(const name of ['label','wire','pin'])$(`[data-${name}="${id}"]`)?.classList.toggle('pointed',on);}
}
for(const type of ['pointerover','pointerout','focusin','focusout']){
  document.addEventListener(type,e=>{
    if(e.pointerType==='touch')return;
    const el=e.target.closest?.('[data-key],[data-chapter],[data-label],[data-pin]');
    if(!el||el.contains(e.relatedTarget))return;
    hover(el,type==='pointerover'||type==='focusin');
  });
}
document.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target.matches('input,select,textarea'))return;
  if(e.target.matches('[data-label]') && ['Enter',' '].includes(e.key)){e.preventDefault();pick(e.target.dataset.label);return;}
  if(!modal.open && e.key==='/'){e.preventDefault();search();}
  if(activePart && (!modal.open || restoreZoom) && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();const list=systemByKey.get(activePart.system).parts;
    pick(list[(activePart.index+(e.key==='ArrowLeft'?-1:1)+list.length)%list.length].id);
  }
});
window.addEventListener('hashchange',()=>{if(location.hash!==displayedHash)render();});
render();
