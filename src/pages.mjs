import {parts,systems,categories,systemByKey,partById,actuators} from './catalog.mjs';
import {references,vehicle as v,trims} from './vehicle.mjs';
import {searchParts,lessons,quiz,media} from './learning.mjs';
import {icon,refs,credit,image,sourceRow,partFacts,exhibitLinks} from './ui.mjs';
import {renderPlate,drawing,number} from './plates.mjs';
import {experiments,experimentFor} from './labs.mjs';
import {readingPaths} from './paths.mjs';
import {quizTabs} from './recall-page.mjs';
import {comparisons} from './lab-motion.mjs';

const options=(items,current,labels=items)=>items.map((id,i)=>`<option value="${id}" ${current===id?'selected':''}>${labels[i]}</option>`).join('');
const pageTitle=(title,subtitle)=>`<div class="page-title"><h1>${title}</h1><p>${subtitle}</p></div>`;
const jump=(s,prev=false)=>`<a href="#part/${s.parts[0].id}">${prev?icon('back',17):''}<span>${prev?'上一系统':'下一系统'} · ${s.short}</span>${prev?'':icon('arrow',17)}</a>`;
export const indexInput=`<div class="searchbox">${icon('search')}<input type="search" aria-label="检索零件" autocomplete="off" placeholder="搜索名称、缩写或作用，如 ABS、散热"></div>`;
export function resultItems(list,record,short=false){
  if(!list.length)return `<div class="no-results">${icon('search',25)}<b>没有匹配的零件</b><p>试试更短的词，或取消当前筛选。</p></div>`;
  return list.map(p=>{
    const s=systemByKey.get(p.system);
    return `<a class="result-item" href="#part/${p.id}"><span class="result-symbol">${icon(s.key,22)}</span><div><small>${s.short} · ${number(p.index)}</small><h3>${p.name}${record.books.has(p.id)?icon('star',15):''}${record.done.has(p.id)?icon('tick',16):''}</h3><span>${p.en}</span>${short?'':`<p>${p.role}</p>`}</div>${icon('right',16)}</a>`;
  }).join('');
}
export function indexPage(){
  return `<div class="wrap subpage">${pageTitle('零件索引',`${systems.length} 个系统 · ${parts.length} 个零件、总成与控制功能`)}
    <div class="index-filters">${indexInput}<select aria-label="筛选系统" id="filter-system"><option value="all">全部系统</option>${options(systems.map(s=>s.key),null,systems.map(s=>`${number(s.index)}　${s.name}`))}</select>
    <select aria-label="学习状态" id="filter-state">${options(['all','saved','known','new'],'all',['全部状态','已收藏','已掌握','待学习'])}</select></div>
    <div class="results-meta"><span role="status"></span><button data-clear-filters>${icon('reset',15)} 清空筛选</button></div><div class="results"></div></div>`;
}
export function filterParts({query,system,state},record){
  const list=searchParts(query).filter(p=>(system==='all'||p.system===system) && (state==='all'||(state==='new'?!record.done.has(p.id):state==='saved'?record.books.has(p.id):record.done.has(p.id))));
  return {count:list.length,html:resultItems(list,record)};
}
export function card(p,record){
  const s=systemByKey.get(p.system),booked=record.books.has(p.id),known=record.done.has(p.id);
  const actuator=actuators[p.id];
  const go=d=>s.parts[(p.index+d+s.parts.length)%s.parts.length];
  return `<div class="part-top"><span>部件 <b class="mono">${number(p.index)}</b><small> / ${s.parts.length}</small></span><button class="icon-btn bookmark" data-bookmark="${p.id}" aria-pressed="${booked}" aria-label="${booked?'取消收藏':'收藏零件'}" title="${booked?'取消收藏':'收藏零件'}">${icon('star',22)}</button></div>
    ${partFacts(p)}
    ${p.alias?`<p class="aliases">相关检索词：${p.alias}</p>`:''}
    <div class="part-citations"><span>原理参考 ${refs(p.refs)}</span>
    ${['sun','planet','carrier','annulus'].includes(p.id)?`<a class="model-link" href="#lab/gears/planetary">${icon('play',15)}看齿轮运转</a>`:''}
    ${exhibitLinks(p.id)}
    ${actuator?`<a class="model-link" href="#home/model/${actuator}">${icon('cube',16)}看执行部件 · ${partById.get(actuator).name}</a>`:
    atlasModelParts.has(p.id)?`<a class="model-link" href="#home/model/${p.id}">${icon('cube',16)}3D 定位</a>`:''}</div>
    <div class="part-nav"><button class="icon-btn" data-pick="${go(-1).id}" title="上一个：${go(-1).name}" aria-label="上一个零件">${icon('left',18)}</button>
    <button class="primary" data-done="${p.id}" aria-pressed="${known}">${icon('tick',17)}${known?'已掌握':'标记为已掌握'}</button>
    <button class="icon-btn" data-pick="${go(1).id}" title="下一个：${go(1).name}" aria-label="下一个零件">${icon('right',18)}</button></div>`;
}
function lessonStrip(route){
  const {id,step}=route,l=lessons[id],last=step===l.steps.length-1,next=last?`lab/${l.lab}`:`learn/${id}/${step+1}`;
  return `<div class="lesson-strip"><div class="lesson-title"><b>${l.name}</b><span>${step+1} / ${l.steps.length}</span><a href="#${next}" data-lesson-next>${last?'做个实验':'下一步'} ${icon('arrow',16)}</a></div>
    <div class="chain">${l.steps.map((p,i)=>`<a href="#learn/${id}/${i}" ${step===i?'aria-current="step"':''}>${partById.get(p).name}</a>`).join(icon('right',12))}</div>
    <div class="lesson-cue"><p>${l.cues[step]}</p><button hidden data-back-step data-pick="${l.steps[step]}">${icon('back',16)}回到本步：${partById.get(l.steps[step]).name}</button></div></div>`;
}
function chapterPath(p){
  const {title,steps,explanation,refs:ids}=readingPaths[p.system];
  return `<section class="work-path"><header><h2>${icon('flow',19)}${title}</h2><a class="chapter-quiz" href="#quiz/name/${p.system}">${icon('target',16)}本系统看图练习 ${icon('arrow',14)}</a></header>
    <ol class="path-list">${steps.map((id,i)=>`<li>${i?icon('arrow',15):''}<a data-step="${id}" href="#part/${id}" ${id===p.id?'aria-current="step"':''}>${partById.get(id).name}</a></li>`).join('')}</ol>
    <p>${explanation} ${refs(ids)}</p></section>`;
}
export function partPage(p,route,record){
  const s=systemByKey.get(p.system),prev=systems[(s.index+systems.length-1)%systems.length],next=systems[(s.index+1)%systems.length];
  const note=drawing(s.key).note;
  return `<div class="wrap subpage part-page">
    ${route.view==='learn'?lessonStrip(route):''}
    <div class="crumbs"><a href="#home">${icon('back',17)}整车图谱</a>${icon('right',14)}<span>${categories[s.group].name}</span>${icon('right',14)}<label class="select-link">切换系统 ${icon('down',14)}<select aria-label="切换系统" data-switch-system>${options(systems.map(t=>t.key),s.key,systems.map(t=>t.name))}</select></label></div>
    <div class="part-heading"><div><b class="mono">${number(s.index)}</b><h1>${s.name}</h1><span>${s.en}</span></div>${s.lab?`<a class="lab-link" href="#lab/${s.lab}">${icon('play',17)}${experiments[s.lab].name}</a>`:''}</div>
    <div class="part-layout"><div class="drawing-column">
    <section class="drawing-box"><div class="drawing-tools"><b>${icon('layers',17)}结构示意</b><span>点选图中部件</span><div>${s.image?`<button data-photo="${s.image}">${icon('photo',17)}图片对照</button>`:''}<button data-enlarge aria-label="放大结构图">${icon('expand',17)}<span>放大</span></button></div></div>
    <div class="drawing-field drafting">${renderPlate(s,p.id)}</div>
    <div class="small-picker"><label>选择部件<select aria-label="选择部件" data-switch-part>${options(s.parts.map(t=>t.id),p.id,s.parts.map(t=>`${number(t.index)}　${t.name}`))}</select></label></div>
    <p class="drawing-note">${note}</p></section>
    <div class="system-note"><b>系统速读</b><p>${s.fact} ${refs(s.refs)}</p></div></div>
    <aside class="part-card" aria-live="polite">${card(p,record)}</aside>
    <details class="why"><summary>${icon('info',18)}${s.question}${icon('down',17)}</summary><p>${s.answer}</p></details>
    </div>
    ${chapterPath(p)}
    <div class="pager">${jump(prev,true)}<a class="pager-center" href="#index">${icon('list',17)}零件索引</a>${jump(next)}</div></div>`;
}

function labLinks(key){
  return `<div class="lab-links"><div><b>${icon('cube',16)}3D 对照</b><span data-match-label></span></div>
    <div>${comparisons[key].map(({label,href,target})=>`<a href="${href}" data-compare="${target}">${label} ${icon('arrow',15)}</a>`).join('')}</div></div>`;
}
export function labPage(id,mode){
  const keys=Object.keys(experiments),e=experimentFor(id,mode),at=offset=>keys[(keys.indexOf(id)+offset+keys.length)%keys.length];
  return `<div class="wrap subpage">${pageTitle('原理实验室',`${keys.length} 个系统，每个实验都可调节参数，点 ＋ 放大原理图。`)}
    <div class="lab-picker"><a href="#lab/${at(-1)}" class="icon-btn" aria-label="上一个实验">${icon('left',19)}</a>
      <select aria-label="切换原理实验" data-switch-lab>${options(keys,id,keys.map((k,i)=>`${number(i)} · ${experiments[k].name}　/　${systems[i].short}`))}</select>
      <a href="#lab/${at(1)}" class="icon-btn" aria-label="下一个实验">${icon('right',19)}</a></div>
    <div class="lab-tabs">${keys.map((k,i)=>`<a href="#lab/${k}" ${id===k?'aria-current="page"':''}><span>${number(i)}</span>${experiments[k].name}</a>`).join('')}</div>
    <div class="lab-layout"><section class="lab-panel"><div class="lab-title"><h2>${e.topic}</h2><div class="lab-tools"><button class="icon-btn" data-zoom-lab title="放大原理图" aria-label="放大原理图" aria-pressed="false">${icon('plus',18)}</button><button class="icon-btn" data-reset-lab title="恢复初始值" aria-label="恢复初始值">${icon('reset',18)}</button></div></div>
      ${id==='cycle'?`<div class="motor-switch"><div class="small-tabs"><button data-engine-mode="2d" aria-pressed="true">${icon('layers',15)}冲程剖面</button><button data-engine-mode="3d" aria-pressed="false">${icon('cube',15)}3D 曲柄连杆</button></div><span class="motor-hint" role="status">四缸按 1 → 3 → 4 → 2 做功</span></div>`:''}
      ${id==='gears'?`<div class="motor-switch gear-switch"><div class="view-tabs"><a href="#lab/gears" ${!mode?'aria-current="page"':''}>${icon('grid',15)}九挡接合表</a><a href="#lab/gears/planetary" ${mode?'aria-current="page"':''}>${icon('gearbox',15)}单排行星机构</a></div><span class="motor-hint">${mode?'原理示例 · 不是实际挡位':'725.011 示例 · 亮点为接合元件'}</span></div>`:''}
      <div class="lab-graphic drafting" role="region" aria-label="${e.name}原理图"></div>
      ${id==='cycle'?`<div class="motor-stage drafting" hidden><div class="phase-tags"></div><div class="motor-canvas"><canvas tabindex="0" aria-label="直列四缸曲柄连杆教学模型。拖动或用方向键旋转，Home 键复位，拖动下方滑块或播放查看运转。"></canvas><div class="motor-pins" aria-hidden="true"></div><button data-center-engine class="icon-btn" title="视角复位" aria-label="视角复位">${icon('target',18)}</button></div><div class="motor-caption"><span>拖动旋转 · 点选部件</span><a href="#part/crank">曲轴 ${icon('arrow',15)}</a></div></div>`:''}
      <div class="measurement"></div>
      <div class="lab-controls">${e.controls.map((c,i)=>`<div class="control"><label for="range${i}">${c.label}</label><output for="range${i}"></output>
      <div class="slider">${e.duration&&i===0?'<button class="play-btn" data-play></button>':''}<input id="range${i}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.start}" ${c.options?'class="choice-range"':''}></div>
      ${c.options?`<div class="options">${c.options.map((o,j)=>`<button data-option="${i}:${j}">${o}</button>`).join('')}</div>`:''}</div>`).join('')}</div>
      ${labLinks(mode||id)}
    </section><aside class="lab-side"><section><h3>读图</h3><p class="lab-description"></p></section><section><h3>工作原理</h3><p>${e.rule} ${refs(e.refs)}</p></section><p class="scope">${e.limit}</p>
    <div class="related"><h3>回到结构</h3>${e.related.map(p=>`<a href="#part/${p}">${partById.get(p).name}${icon('out',13)}</a>`).join('')}</div></aside></div></div>`;
}
export function quizPage({index,answers,best},chapter){
  const score=answers.filter((n,i)=>quiz[i].answer===n).length,q=quiz[index],n=answers[index],complete=!!q && n!==undefined;
  const review=quiz.filter((q,i)=>q.answer!==answers[i]);
  return `<div class="wrap subpage self-test">${pageTitle('结构自测',`每个系统一题 · 共 ${quiz.length} 题${best==null?'':` · 历史最高 ${best} 题正确`}`)}
    ${quizTabs('',chapter)}
    <section class="question-box"><div class="meter">${quiz.map((x,i)=>`<span class="${answers[i]!==undefined?answers[i]===x.answer?'correct':'wrong':i===index?'current':''}"></span>`).join('')}</div>
    ${q?`<div class="question-header"><span>第 ${index+1} / ${quiz.length} 题　·　${systemByKey.get(q.key).short}</span><span>已答对 ${score} 题</span></div><h2>${q.question}</h2>
    <div class="answers">${q.choices.map((t,i)=>`<button data-answer="${i}" ${complete?'disabled':''} class="${complete?i===q.answer?'correct':i===n?'wrong':'':''}"><span>${'ABC'[i]}</span>${t}${complete&&i===q.answer?icon('tick'):''}</button>`).join('')}</div>
    ${complete?`<div class="feedback"><b>${n===q.answer?'答对了。':`正确答案是 ${'ABC'[q.answer]}。`}</b>${q.why} ${refs(partById.get(q.id).refs)}</div><div class="question-actions"><a href="#part/${q.id}">查看${partById.get(q.id).name}${icon('out',14)}</a><button class="primary" data-next-question>${index+1===quiz.length?'查看结果':'下一题'}${icon('arrow',17)}</button></div>`:''}`:`<div class="quiz-finish"><span>本次答对</span><h2>${score} / ${quiz.length}</h2><p>${review.length?'复习这些条目，再试一次。':'所有系统都答对了。你可以尝试用自己的话解释一条完整的动力路径。'}</p><div class="related">${review.map(q=>`<a href="#part/${q.id}">${partById.get(q.id).name}${icon('out',14)}</a>`).join('')}</div><button class="primary" data-restart>再测一次 ${icon('reset',15)}</button></div>`}
    </section></div>`;
}

export function sourcesPage(){
  const specs=[['外廓尺寸',`${v.dimensions.join(' × ')} mm`,[1,5,6]],['轴距 / 前后轮距',`${v.wheelbase} / ${v.track.join('、')} mm`,[5,6]],['发动机',`${v.engine} · 纵置直四 · 1,991 mL`,[5,6,10]],['缸径 × 行程',`${v.bore} × ${v.stroke} mm · DOHC`,[5,10,40]],['最大功率','180 kW（245 PS）/ 5,500 r/min',[5,6]],['峰值扭矩','370 N·m / 1,300–4,000 r/min',[5,6]],['传动','9G-TRONIC · 4MATIC 全时四驱',[2,4,5]],['车身与悬架','承载式，前四连杆、后五连杆',[4,5,6]],['制动 / 轮胎','前后通风盘 / 255/45 R20',[5,6]]];
  return `<div class="wrap subpage sources">${pageTitle('车型与资料库','北京奔驰 · 2018 款 GLC 300 4MATIC 动感型 / 豪华型 · X253 标准轴距 SUV')}
    <div class="source-intro"><div class="data-table">${specs.map(([k,val,r])=>`<div><span>${k}</span><b>${val}</b>${refs(r)}</div>`).join('')}</div>
      <aside><button data-photo="red">${image('red')}${icon('expand',20)}</button>${credit('red')}<p>中规数据以两份配置表交叉核对。长轴 GLC L 的轴距为 2,973 mm，不应与本页标轴混用。${refs([1,5,6])}</p></aside></div>
      <section class="trim-compare"><h2>动感型和豪华型，哪些结构不同？</h2>
        <table><thead><tr><th scope="col">查看结构</th><th scope="col">动感型 ${refs([5])}</th><th scope="col">豪华型 ${refs([6])}</th></tr></thead>
        <tbody>${trims.map(({id,name,sport,luxury})=>`<tr><th scope="row"><a href="#part/${id}">${name} ${icon('arrow',15)}</a></th><td>${sport}</td><td>${luxury}</td></tr>`).join('')}</tbody></table>
        <p>仅比较 2018 款标轴 300 4MATIC 的两份原始配置表，不含“改款”。“未列装”表示原表为“–”。实车还要核对选装和后期更换记录。</p>
      </section>
      <section class="scope-notes"><h2>如何阅读这些资料</h2>
        <p><b>车型实证</b>　中规表用于确定尺寸、发动机和配置；奔驰海外资料仅对照同代平台及结构。各市场、生产批次、选装与后期更换的零件可能不同。</p>
        <p><b>家族与原理</b>　M274 早期技术导论和 725.0 示例用来解释功能，不能代替这辆车的零件清单。剖示图按功能重排，三维模型按外廓、轴距、轮距与名义胎径搭建。立柱截面、前后悬长度分配、车门机构和约束装置位置均为示意，管路和连接件有省略。轮端花键的齿数和轴承的滚动体数量只用于演示配合关系。${refs([9,12,11,46])}</p>
        <p><b>看懂齿轮</b>　<a href="#home/model">3D 底盘</a>的四排和<a href="#lab/gears/planetary">单排实验</a>用统一教学齿数（太阳轮 24、行星轮 18、内齿圈 60）。<a href="#home/watch/clutches">9G 变速</a>另按 725.011 示例的连接和结合元件，用四组等效齿数解算，倒挡为推演。<a href="#home/watch/reardiff">桥内差速</a>以 20 / 14 齿演示半轴与行星锥齿轮的啮合。齿数和装配间隙均非实车测量值。${refs([12,65,70,71])}</p>
        <p><b>使用边界</b>　本图鉴不是维修手册，不提供拆装、扭矩或标定值。涉及制动、气囊、高压燃油、电气和热液体，请核对随车文件并交由合格专业人员处理。</p>
      </section>
      <details class="gallery"><summary>${icon('photo',20)}对照图集 · ${Object.keys(media).length} 张${icon('down',18)}</summary><div>${Object.entries(media).map(([k,m])=>`<figure><button data-photo="${k}">${image(k,'loading="lazy"')}<strong>${m.alt}</strong></button>${credit(k)}</figure>`).join('')}</div></details>
      <section class="exports"><div><h2>保存学习资料</h2><p>导出全部条目与出处，不包含图片文件和个人学习记录。</p></div>
        <button data-export="csv">${icon('download',17)}来源表 CSV</button><button data-export="json">${icon('download',17)}零件词典 JSON</button>
      </section>
      <div class="section-head"><div><h2>参考资料</h2><span>共 ${Object.keys(references).length} 条 · 编号沿用采集记录，原文需联网查看</span></div><select id="source-filter" aria-label="筛选资料">${options(['全部','车型','原厂','技术','原理','配图'],'全部')}</select></div>
      <div class="source-list">${sourceList()}</div>
      <p class="footnote">本页独立编写，与汽车制造商无隶属关系。对照图片的作者和许可见图注，改编图片沿用原许可。3D 显示使用 Three.js（MIT），许可全文随网页内嵌。</p></div>`;
}
export function sourceList(filter='全部'){
  return Object.entries(references).filter(([,s])=>filter==='全部'||s.type===filter).map(([id])=>sourceRow(id)).join('');
}
