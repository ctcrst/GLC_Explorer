import {systems,systemByKey,partById,actuators} from './catalog.mjs';
import {drawing,number} from './plates.mjs';
import {defs,wrap} from './draft.mjs';
import {icon,refs,exhibitLinks} from './ui.mjs';
import {misses,startRound,answerRound,nextRoundItem} from './recall.mjs';

export function quizTabs(mode='',id=systems[0].key){
  const tabs=[['','综合原理'],['name','看图认件'],['use','辨认用途']];
  return `<div role="navigation" class="view-tabs recall-tabs" aria-label="自测方式">${tabs.map(([key,name])=>
    `<a href="#quiz${key?'/'+key+'/'+id:''}"${key===mode?' aria-current="page"':''}>${name}</a>`).join('')}</div>`;
}

// Both views use the same aspect ratio, so inspecting a small feature never
// moves the buttons or changes the scroll position of the question.
export function frameAt(point){
  const left=164,top=0,w=672,h=572;
  if(!point)return [left,top,w,h];
  const width=w/2.5,height=h/2.5;
  const x=Math.max(left,Math.min(left+w-width,point[0]-width/2));
  const y=Math.max(top,Math.min(top+h-height,point[1]-height/2));
  return [x,y,width,height];
}
function figure(p,answer){
  const {art,anchors}=drawing(p.system),wrong=answer&&answer!==p;
  const at=q=>`translate(${anchors[q.id].join(' ')})`;
  // Use the same drafting coordinates, without the labelled margins.
  // The six abstract control symbols are explicitly identified as such.
  const note=actuators[p.id]||actuators[answer?.id]?'图中的控制功能用符号表示，不是独立零件。':'';
  const focus=(key,label,part)=>`<button data-detail-view="${key}" aria-pressed="${!part}" data-frame="${frameAt(part&&anchors[part.id]).join(' ')}">${label}</button>`;
  const [x,y]=anchors[p.id];
  const tight=wrong&&Math.hypot(anchors[answer.id][0]-x,anchors[answer.id][1]-y)<36;
  return `<figure class="recall-art drafting${tight?' close-pair':''}"><svg viewBox="${frameAt().join(' ')}" role="img" aria-label="${systemByKey.get(p.system).name}，圆环标出本题${wrong?'，叉号标出误选项':''}">
    ${defs}<g aria-hidden="true" class="${answer?'':'recall-cover'}">${wrap(art)}</g>
    <g data-aim transform="${at(p)}" color="${answer?'#006b62':'#c74a12'}">
      <circle r="16" fill="none" stroke="white" stroke-width="8"/>
      <circle r="16" fill="none" stroke="currentColor" stroke-width="4.5"/>
      <circle r="4.5" fill="currentColor" stroke="white" stroke-width="2.4"/>
    </g>
    ${wrong?`<g data-mistake transform="${at(answer)}" stroke-linecap="round"><path d="M-7 -7L7 7M-7 7L7 -7" stroke="white" stroke-width="9"/><path d="M-7 -7L7 7M-7 7L7 -7" stroke="#b34523" stroke-width="5"/></g>`:''}
    </svg><figcaption>
      <div class="small-tabs" role="group" aria-label="按标记放大图示">${focus('full','全图')}${focus('aim',wrong?'○ 正确位置':icon('target',15)+'近看标记',p)}${wrong?focus('mistake','× 误选位置',answer):''}</div>
      ${note?`<p>${note}</p>`:''}</figcaption></figure>`;
}

function prompt(p,r,mode){
  const name=mode==='name';
  return `<h2 tabindex="-1" data-recall-prompt>${name?'图中圆环标出的是哪一项？':`${p.name}的主要用途是什么？`}</h2>
    <p class="recall-hint">${name?`用途：${p.role}。`:`${p.en} · ${p.where}`}</p>
    <div class="answers">${r.choices.map((id,i)=>{
      const c=partById.get(id);
      return `<button data-response="${id}"><span>${'ABCD'[i]}</span>${name?c.name:c.role}</button>`;
    }).join('')}</div>`;
}

function explanation(p,q,last){
  const wrong=p!==q;
  return `<div data-recall-feedback data-part="${p.id}" tabindex="-1">
    <div class="recall-verdict ${wrong?'again':''}">${wrong?'答错了，正确答案是':'答对了'}</div>
    <h2>○ ${p.name}</h2><p class="recall-en">${p.en}</p>
    <p><b>位置</b>${p.where}</p><p><b>用途</b>${p.role}</p>
    <p><b>原理</b>${p.how} ${refs(p.refs)}</p>
    ${wrong?`<div class="recall-contrast">× 你选的是 <a href="#part/${q.id}">${q.name}</a>，${q.role}。</div>`:''}
    <div class="recall-links"><a href="#part/${p.id}">看标注图 ${icon('out',14)}</a>${exhibitLinks(p.id)}</div>
    <button class="primary" data-recall-next>${last?'查看本轮结果':'下一题'} ${icon('arrow',16)}</button></div>`;
}

function summary(s,r,mode){
  const wrong=misses(r),next=systems[(s.index+1)%systems.length];
  return `<section class="question-box quiz-finish"><p>${s.name} · 本轮答对</p>
    <h2 data-recall-prompt tabindex="-1">${r.ids.length-wrong.length} / ${r.ids.length}</h2>
    ${wrong.length?`<p>点名称回看图解，或只练这 ${wrong.length} 个易混项。</p>
      <div class="related">${wrong.map(id=>`<a href="#part/${id}">${partById.get(id).name}${icon('out',14)}</a>`).join('')}</div>`:'<p>本轮全部答对。换一种题型，试试能不能反过来认出来。</p>'}
    <div class="recall-results">${wrong.length?`<button class="primary" data-recall-retry>只练错题 · ${wrong.length}</button>`:''}
    <button data-recall-reset>${icon('reset',15)} 再练本系统</button><a href="#quiz/${mode}/${next.key}">下一系统 · ${next.short} ${icon('arrow',15)}</a></div></section>`;
}

export function recallPage({mode,id},rounds){
  const s=systemByKey.get(id),r=rounds[mode+'/'+id],p=partById.get(r.ids[r.i]),q=partById.get(r.answers[r.i]);
  const options=systems.map(sys=>{
    const row=rounds[mode+'/'+sys.key];
    const status=sys===s?'':row?` · ${row.ids.length<sys.parts.length?'复练':'已答'} ${row.answers.length}/${row.ids.length}`:` · ${sys.parts.length} 题`;
    return `<option value="${sys.key}"${sys===s?' selected':''}>${number(sys.index)}　${sys.name}${status}</option>`;
  });
  return `<div class="wrap subpage recall-page">
    <div class="recall-header"><h1>结构自测</h1>${quizTabs(mode,id)}</div>
    <div class="recall-progress"><select aria-label="选择练习系统" data-recall-system>${options.join('')}</select>
    <span>${r.ids.length<s.parts.length?'错题复练':'本轮'}　${Math.min(r.i+1,r.ids.length)} / ${r.ids.length}</span></div>
    <div class="meter">${r.ids.map((k,i)=>`<span class="${r.answers[i]?r.answers[i]===k?'correct':'wrong':i===r.i?'current':''}"></span>`).join('')}</div>
    ${p?`<div class="recall-layout recall-${mode}">${figure(p,q)}<section class="question-box">
      ${q?explanation(p,q,r.i===r.ids.length-1):prompt(p,r,mode)}
    </section></div>`:summary(s,r,mode)}
  </div>`;
}

export function mountRecall(host,route,rounds,save){
  const {mode,id}=route,key=mode+'/'+id,system=systemByKey.get(id);
  rounds[key]??=startRound(system);
  function draw(focus=false){
    host.innerHTML=recallPage(route,rounds);
    const page=host.querySelector('.recall-page');
    page.querySelector('[data-recall-system]').onchange=e=>{location.hash=`quiz/${mode}/${e.target.value}`;};
    page.onclick=respond;
    if(focus){
      const target=page.querySelector('[data-recall-feedback],[data-recall-prompt]');
      target.focus({preventScroll:true});
      const box=target.getBoundingClientRect();
      if(box.top<0||box.bottom>window.innerHeight)target.scrollIntoView({block:'nearest'});
      if(!target.hasAttribute('data-recall-feedback'))page.scrollIntoView({block:'start'});
    }
    save();
  }
  function respond(e){
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset,r=rounds[key];
    if(d.detailView){
      const pane=b.closest('figure');
      pane.querySelector('svg').setAttribute('viewBox',d.frame);
      pane.classList.toggle('magnified',d.detailView!=='full');
      for(const other of pane.querySelectorAll('[data-detail-view]'))other.setAttribute('aria-pressed',String(b===other));
      return;
    }
    if(d.response){if(!answerRound(r,d.response))return;}
    else if('recallNext' in d){if(!nextRoundItem(r))return;}
    else if('recallReset' in d||'recallRetry' in d){
      rounds[key]=startRound(system,'recallRetry' in d?misses(r):null);
    }else return;
    draw(true);
  }
  draw();
}
