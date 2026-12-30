import {parts,systems,categories,systemByKey,partById} from './catalog.mjs';
import {lessons,media} from './learning.mjs';
import {icon,refs,credit,partFacts,exhibitLinks} from './ui.mjs';
import {watch} from './show-topics.mjs';
import {defs} from './draft.mjs';
import {dimensions} from './plates-body.mjs';
import {number} from './plates.mjs';

const markers=[
  ['unibody','车身安全',336,112,255,49,-1],
  ['vent','空调暖风',516,182,567,46,1],
  ['piston','发动机',667,229,769,101,1],
  ['radiator','冷却系统',839,302,908,193,1],
  ['disc','制动系统',492,394,627,512,1],
  ['converter','9G 变速箱',384,328,352,518,-1],
  ['transfer','四驱传动',248,332,183,460,-1],
  ['coil-spring','悬架系统',188,264,101,154,-1],
];
const groups=['动力系统','传动系统','底盘系统','车身与电气'];
const groupIcon=['engine','gearbox','suspension','shell'];
export function header(active){
  const nav=[['home','整车图谱'],['index','零件索引'],['lab/cycle','原理实验室'],['quiz','自测'],['sources','资料库']];
  return `<div class="wrap mast-inner"><a class="brand" href="#home"><span class="brand-logo">${icon('engine',27)}</span>机械图鉴</a>
    <nav aria-label="主导航">${nav.map(([key,title])=>`<a href="#${key}" ${key.startsWith(active)?'aria-current="page"':''}>${title}</a>`).join('')}</nav>
    <div class="tools"><button class="header-search" aria-label="搜索图鉴" data-search>${icon('search',18)}<span>搜索零件、系统</span><kbd>/</kbd></button>
    <button data-library class="icon-btn library-btn" aria-label="我的学习记录" title="收藏与学习记录">${icon('star',21)}<i></i></button></div></div>`;
}
export function directory(group,done){
  return `<div class="dir-head"><h2>系统目录</h2><span>${systems.length} 个系统 · ${parts.length} 项</span></div>
    ${categories.map((g,i)=>`<section class="dir-section ${group===i?'expanded':''}"><button data-group="${i}" class="group-btn" aria-expanded="${group===i}">
      ${icon(groupIcon[i],21)}<b>${groups[i]}</b><span>${g.keys.length}</span>${icon('down',17)}</button>
      ${group===i?`<div class="chapters">${g.keys.map(key=>{
        const s=systemByKey.get(key),n=s.parts.filter(p=>done.has(p.id)).length;
        return `<a href="#part/${s.parts[0].id}" data-chapter="${key}"><span class="mono">${number(s.index)}</span><span>${s.name}</span><small>${n?n+'/':''}${s.parts.length}</small>${icon('right',14)}</a>`;
      }).join('')}</div>`:''}</section>`).join('')}
      <button data-library class="dir-progress"><span class="progress-ring" style="--p:${done.size/parts.length*100}%">${icon('book',16)}</span><span><b>学习进度</b><small>${done.size} / ${parts.length} 项已掌握</small></span>${icon('right',16)}</button>`;
}
function locator(){
  return `<div class="locator" aria-label="同年 X253 外观，点击标注进入系统">
    <svg class="car-map" viewBox="0 0 1000 565" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${media.vehicle.alt}">
    <defs><filter id="blur"><feGaussianBlur stdDeviation="13"/></filter><filter id="contact"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <g filter="url(#blur)" fill="#1b303e"><path d="M102 382L331 343L909 408L680 482L473 492Z" opacity=".25"/><path d="M240 389L566 375L860 409L545 476Z" opacity=".35"/></g>
    <g filter="url(#contact)" fill="#152731" opacity=".53"><ellipse cx="177" cy="393" rx="50" ry="8"/><ellipse cx="497" cy="481" rx="79" ry="11"/><ellipse cx="777" cy="433" rx="70" ry="7"/></g>
    <image href="${atlasImages.vehicle}" x="95" y="43" width="812" height="467"/>
    ${markers.map(([id,label,x,y,lx,ly,d],i)=>{
      const tx=lx+d*13,w=label.length*20+6,tx0=d<0?tx-w:tx;
      return `<a href="#part/${id}" aria-label="${label}" data-key="${partById.get(id).system}"><title>${label}</title>
        <g class="map-leader"><path d="M${x} ${y}L${lx} ${ly}H${lx+d*9}"/><text x="${tx}" y="${ly+6}" text-anchor="${d<0?'end':'start'}">${label}</text><rect x="${tx0-6}" y="${ly-25}" width="${w+12}" height="50" fill="transparent"/></g>
        <g class="map-dot" transform="translate(${x} ${y})"><circle r="29" fill="transparent"/><circle class="ring" r="14"/><circle class="dot" r="6.8"/><text class="map-num" y="10" text-anchor="middle">${i+1}</text></g></a>`;
    }).join('')}</svg></div>
    <div class="mini-map">${markers.map(([id,label],i)=>`<a href="#part/${id}"><b>${i+1}</b>${label}</a>`).join('')}</div>`;
}
function partOptions(current=''){
  const groups=systems.map(s=>{
    const list=s.parts.filter(p=>atlasModelParts.has(p.id));
    return !list.length?'':`<optgroup label="${s.name}">${list.map(p=>`<option value="${p.id}" ${current===p.id?'selected':''}>${p.name}</option>`).join('')}</optgroup>`;
  }).join('');
  return `<select data-model-part aria-label="在模型中定位零件"><option value="">定位零件 · ${atlasModelParts.size} 项</option>${groups}</select>`;
}
function driveTrack(){
  const rows=[
    ['主路','',['crank','曲轴'],['converter','变矩器'],['output','9G 输出'],['transfer','分动箱']],
    ['前桥','front',['front-shaft','传动轴'],['frontdiff','差速器'],['halfshaft','半轴'],['hub','轮毂']],
    ['后桥','rear',['rear-shaft','传动轴'],['reardiff','差速器'],['halfshaft','半轴'],['hub','轮毂']]
  ];
  return `<section class="drive-track" aria-label="沿转矩路径定位" hidden>
    ${rows.map(([name,axle,...steps])=>`<div><b>${name}</b>${steps.map(([id,label])=>
      `<button data-drive="${id}" data-axle="${axle}" aria-label="${name} · ${partById.get(id).name}" aria-pressed="false">${label}</button>`
    ).join(icon('arrow',15))}</div>`).join('')}
    <p>分动箱同时向前、后桥传力。橙色标出所选部位。<a href="#lab/split">45 : 55 怎么分？${icon('arrow',13)}</a></p>
  </section>`;
}
export function modelUI(){
  return `<div class="viewer">
    <div class="model-actions"><div class="small-tabs">${[['iso','斜视'],['top','俯视'],['bottom','仰视'],['side','侧视'],['front','正视']].map(([key,t])=>`<button data-view="${key}">${t}</button>`).join('')}</div>
    <div class="small-tabs model-layers"><button data-model="body" aria-pressed="false">${icon('car',15)}车身透视</button><button data-model="expand" aria-pressed="false">${icon('expand',14)}分离车轮</button><button data-model="power" aria-pressed="false">${icon('flow',15)}动力路径</button></div>
    ${partOptions()}</div>
    <div class="canvas-host"><canvas tabindex="0" aria-label="三维底盘。拖动或用方向键旋转，滚轮缩放，Home 键复位。"></canvas><span class="model-tip" hidden></span><span class="model-mark" aria-hidden="true" hidden></span>
    <span class="model-heading"><span>车头</span>${icon('arrow',16)}</span>
    <div class="model-zoom"><button class="icon-btn" data-enlarge-model aria-label="展开三维视窗" title="展开三维视窗">${icon('expand',17)}</button><button class="icon-btn" data-model="in" aria-label="放大">${icon('plus',17)}</button><button class="icon-btn" data-model="out" aria-label="缩小">${icon('minus',17)}</button></div></div>
    <div class="model-info" aria-live="polite">${modelSelection('')}</div>
    ${driveTrack()}
    <div class="assembly-caption" hidden></div>
    <div class="body-caption" hidden><i></i>蓝紫色：约束装置位置，不表示气囊展开</div></div>`;
}
export function modelSelection(id,power=false){
  const p=partById.get(id);
  if(!p && power)return `${icon('flow',18)}<span>青色为传动路线。点选下方部件，追踪转矩如何传到车轮。</span>`;
  return p?`<a href="#part/${id}"><b>${p.name}</b><span>${p.role}</span>查看结构 ${icon('arrow',16)}</a>
    <button class="focus-model" data-model="focus" aria-pressed="false">${icon('target',16)}近看</button>
    <button class="focus-model" data-model="system" aria-pressed="false" title="单独观察所属系统">${icon('layers',16)}单看系统</button>
    <button class="icon-btn" aria-label="取消选择" data-model="clear">${icon('close',17)}</button>`:`${icon('hand',17)}<span>拖动旋转 · 滚轮或双指缩放 · 点选部件查看</span>`;
}
export function modelReading(id){
  const part=partById.get(id);
  if(!part)return '';
  const s=systemByKey.get(part.system),list=s.parts.filter(p=>atlasModelParts.has(p.id));
  return `<div class="reading-head"><b>${number(s.index)}　${s.name}</b><button data-model-jump="">${icon('list',16)}系统目录</button></div>
    <div aria-live="polite">${partFacts(part)}</div>
    <div class="part-citations"><span>原理参考 ${refs(part.refs)}</span>${exhibitLinks(id)}<a class="model-link" href="#part/${id}">${icon('layers',15)}看结构图</a></div>
    <div class="neighbours"><h3>同系统定位 <small>${list.length}</small></h3><div>${list.map(p=>`<button data-model-jump="${p.id}" aria-pressed="${p.id===id}">${p.name}</button>`).join('')}</div></div>`;
}
export function fallback(part,body=false){
  const [layer,x,y]=atlasLocations[part]||[body?'structure':'chassis'];
  const cabin=layer==='structure';
  const samples=cabin?['pillar-a','pillar-b','curtain','sidebag','regulator-door']:['block','converter','transfer','rear-shaft','disc','coil-spring'];
  const name=partById.get(part)?.name;
  return `<div class="no-gl">
    <div class="model-actions"><section class="small-tabs" aria-label="选择静态图层"><button data-static-layer="chassis" aria-pressed="${!cabin}">底盘</button><button data-static-layer="structure" aria-pressed="${cabin}">车身透视</button></section>${partOptions(part)}</div>
    <figure class="static-map"><img src="${atlasImages[layer]}" alt="${cabin?'车身透视':'底盘'}教学渲染图，车头向右">
    <span class="model-heading" aria-hidden="true">车头 ${icon('arrow',16)}</span>
    ${part?`<a href="#part/${part}" aria-label="查看${name}" class="location-ring" style="left:${x}%;top:${y}%"></a>`:''}</figure>
    <div aria-live="polite">${part?`<a href="#part/${part}">${name} · 查看结构 ${icon('arrow',15)}</a>`:samples.map(id=>`<button data-locate="${id}">${partById.get(id).name}</button>`).join('')}</div>
    <p>此窗口未启用 WebGL 2，已切换为静态图。${part?'圆点标示大致区域，点按进入交互剖面。':'选择零件可查看大致位置。'}</p></div>`;
}
export function flatShowroom({part}={},labHash){
  const p=partById.get(part),topic=watch.get(part);
  const fallback=p?`<a href="#part/${p.id}">看结构图 · ${p.name} ${icon('arrow',15)}</a>${labHash||topic?`<a href="${labHash||topic.href}">${labHash?'回到原理实验':'看相关原理实验'} ${icon('arrow',15)}</a>`:''}`:`<a href="#lab/cycle">观看四冲程动画 ${icon('arrow',15)}</a>`;
  return `<div class="room-static"><div class="drafting">${locator()}</div><div><h3>实车定位</h3><p>当前窗口不支持 WebGL 2，已换成实拍标注图。可点标注查看结构，或在开启硬件加速的浏览器中打开本页。</p>${fallback}<a href="#home/model${p?'/'+p.id:''}">静态底盘定位 ${icon('arrow',15)}</a><button data-photo="vehicle">照片来源 ${icon('photo',15)}</button><button data-retry-room>重试三维显示 ${icon('reset',15)}</button></div></div>`;
}
const modes=[['show','cube','3D 整车'],['photo','photo','实车定位'],['model','layers','3D 底盘'],['dimensions','ruler','车身尺寸']];
function coachPreview(preview){
  const tips=[['hand','自由观察','旋转车身，打开车门和前后舱盖。'],['layers','分步拆解','按步骤拆装，或单独取下一件部件。'],['engine','机械运转','暂停或拖动转角，对照机构的动作。']];
  return `<div class="room-view">
    <div class="room-top"><span>${icon('cube',16)}X253 · 三维模型预览</span></div>
    <div class="room-film">${preview?`<img class="room-poster" src="${preview}" alt="GLC 300 整车教学模型，右前方视角" fetchpriority="high">`:''}</div>
    <div class="room-toolbar"><div class="room-start" role="status">正在组装三维模型<span aria-hidden="true" data-assembly>准备展台</span></div></div>
  </div>
  <div class="room-control room-tips">${tips.map(([name,title,detail])=>`<div>${icon(name,20)}<div><strong>${title}</strong><p>${detail}</p></div></div>`).join('')}</div>`;
}
export function home(mode,group,done,preview){
  return `<div class="wrap home">
    <div class="home-layout${mode==='show'?' is-show':''}"><section class="overview">
    <div class="vehicle-heading"><div><div class="kicker"><span></span>北京奔驰　/　2018 款　/　标轴 SUV</div>
    <h1>GLC 300 <span>4MATIC</span></h1></div>
    <div class="view-tabs" aria-label="切换视图">${modes.map(([name,sym,text])=>`<a href="#home${name==='show'?'':'/'+name}" ${mode===name?'aria-current="true"':''}>${icon(sym,17)}${text}</a>`).join('')}</div></div>
    ${mode==='show'?`<div class="showroom" aria-label="GLC 300 三维展台">${coachPreview(preview)}</div>
    <div class="home-caption"><span>${icon('cube',16)}X253 教学重建 · 车身尺度按资料，零件形状、开度和配色为示意</span>${refs([2,5,6,11])}</div>`:`<div class="main-stage drafting mode-${mode}">
      ${mode==='photo'?locator():mode==='model'?modelUI():`<div class="dimension-area">${dimensions().replace('>', '>'+defs)}</div>`}
    </div>
    <div class="home-caption">${mode==='photo'?`<span>${icon('target',17)}点击标注，查看内部结构</span><button data-photo="vehicle">同年 X253 外观参考 · 图注 ${icon('photo',15)}</button>`:mode==='model'?`<span>${icon('cube',16)}教学模型 · 外廓、轴距与轮距按资料，零件形状与位置为示意</span>${refs([4,5,6,11])}`:`<span>${icon('ruler',16)}单位 mm · 外形轮廓为示意，标注尺寸取自中规车型</span>${refs([1,5,6])}`}</div>
    `}
    <div class="spec-strip">${[['发动机','M274.920','','piston'],['最大功率','180','kW','crank'],['峰值扭矩','370','N·m','rod'],['变速箱','9G-TRONIC','','converter'],['驱动方式','全时四驱','','transfer']].map(([label,value,unit,part])=>`<a href="#part/${part}"><span>${label}</span><strong>${value} <small>${unit}</small></strong></a>`).join('')}</div>
    </section><aside class="directory">${directory(group,done)}</aside>${mode==='model'?'<aside class="model-reading" aria-label="所选部件与同系统定位" hidden></aside>':''}</div>
    <section class="route-section"><div class="section-head"><div><h2>跟着问题学</h2><span>沿一条机械路径，逐个认识相关零件</span></div><a href="#lab/cycle">原理实验室 ${icon('arrow',17)}</a></div>
    <div class="route-grid">${lessons.map((l,i)=>`<a class="route-link" href="#learn/${i}/0"><span class="route-symbol">${icon(['engine','air','brakes','steering'][i],26)}</span><div><h3>${l.name}</h3><p>${l.summary}</p><small>${l.steps.length} 个部件 ${icon('arrow',15)}</small></div></a>`).join('')}</div></section>
    <div class="footnote">基础规格 ${refs([2,5,6])} · 标轴 X253，不含 GLC L 或轿跑 SUV。 ${mode==='photo'?credit('vehicle'):''}</div></div>`;
}
