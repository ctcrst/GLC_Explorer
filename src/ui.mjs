import {references} from './vehicle.mjs';
import {media} from './learning.mjs';
import {readingHint} from './paths.mjs';
import {watch,tools} from './show-topics.mjs';

const strokes={
  lifter:'M3 18V7Q3 4 6 4H14L21 11V18ZM3 14H21M11 11V6M8.5 8.5L11 6L13.5 8.5',
  tail:'M4 17L6 7H16L21 12V17H18M14 17H9M6 7L2 3M3 11L5 6M9 17A2 2 0 1 1 5 17A2 2 0 1 1 9 17M18 17A2 2 0 1 1 14 17A2 2 0 1 1 18 17',
  wiper:'M2 7Q12 2 22 7L18 18Q12 15 6 18ZM12 20L17 10M13 15L19 7',
  download:'M12 3V15M7 10L12 15L17 10M4 16V20H20V16',
  search:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
  star:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z',
  tick:'M4 12l5 5L20 6',close:'M5 5L19 19M5 19L19 5',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',
  arrow:'M3.5 12H20M13 5l7 7-7 7',back:'M20 12H4M11 5l-7 7 7 7',out:'M6 18L18 6H7M18 6V17',link:'M14 4H4V20H20V10M12 12L21 3H15M21 3V9',
  list:'M4 5H5M4 12H5M4 19H5M9 5H21M9 12H21M9 19H21',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',layers:'M2 8L12 3 22 8 12 13ZM2 12L12 17 22 12M2 16L12 21 22 16',
  target:'M12 2V6M12 18V22M2 12H6M18 12H22M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
  cube:'M12 2L21 7V17L12 22 3 17V7ZM3 7L12 12L21 7M12 12V22M7.5 4.5L16.5 9.5',
  ruler:'M2 16L16 2 22 8 8 22ZM6 12L9 15M9.5 8.5L11.5 10.5M13 5L16 8',
  car:'M3 10L5 5Q5 4 7 4H17Q19 4 19 5L21 10M4 10H20Q22 10 22 12V18H2V12Q2 10 4 10ZM2 8L4 9M22 8L20 9M4 18V20H7V18M17 18V20H20V18M5 14H7M17 14H19',
  expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
  photo:'M5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 5 4M3 16L9 10L17 20M14 16L17 13L21 17M17 8A1 1 0 1 1 15 8A1 1 0 1 1 17 8',
  hand:'M9 11V4A1.5 1.5 0 0 1 12 4V12M12 9Q15 7 15 10V12M15 10Q18 8 18 11V13M18 11Q21 10 21 13V16L18 21H10L4 14Q3 11 6 12L9 15V10',
  info:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 11V16M12 7.5V8',play:'M7 4L20 12 7 20Z',pause:'M7 4V20M16 4V20',
  lab:'M8 3H16M10 3V10L4 19Q3 21 6 21H18Q21 21 20 19L14 10V3M8 14H16',
  reset:'M5 5V11H11M5 11A8 8 0 1 1 6 18',flow:'M2 12H7L11 4 15 20 18 12H22',
  engine:'M6 3H18V12Q12 9 6 12ZM6 6H18M6 8.5H18M12 10.5L15 16M10 11L13 17M18 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  timing:'M6 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M18 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M12 15a3 3 0 1 1 0 6 3 3 0 1 1 0-6M3 10L9 20M21 10L15 20M6 3H18',
  air:'M22 4H12C1 4-2 20 11 21A7 7 0 1 0 5 13M22 4V10H17M13 14A2 2 0 1 1 9 14A2 2 0 1 1 13 14M11 12L10 9M13 14L16 13M11 16L12 19M9 14L6 15',
  fuel:'M4 20V4Q4 3 5 3H13Q14 3 14 4V20M2 20H16M6 6H12V11H6ZM14 11Q18 11 18 14V16Q18 18 20 18Q22 18 22 15V9L18 5M19 6V10H22',
  oil:'M10 3H16M13 3V7M5 7L15 7 21 13H16L13 17H6L2 12ZM4 8L2 6M19 16Q15 21 19 21Q23 21 19 16Z',
  cool:'M12 10Q7 2 14 2Q20 3 14 11Q22 6 22 14Q21 19 13 14Q17 22 10 22Q4 21 10 13Q2 18 2 10Q3 5 11 10ZM14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
  gearbox:'M8 5L10 4L11 2H13L14 4L17 5L19 5L21 8L20 10V14L21 16L19 19L16 19L14 20L13 22H11L10 20L7 19L5 19L3 16L4 14V10L3 8L5 5ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
  awd:'M3 3H7V9H3ZM17 3H21V9H17ZM3 15H7V21H3ZM17 15H21V21H17ZM7 6H17M7 18H17M12 6V18',
  suspension:'M8 3H16M8 21H16M12 3V6M12 18V21M7 8L17 5M7 12L17 9M7 16L17 13M7 20L17 17',
  steering:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M3 10L10 12L12 21L14 12L21 10M12 10A2 2 0 1 1 12 14A2 2 0 1 1 12 10',
  brakes:'M17 5A9 9 0 1 0 19 17L16 14L16 10L20 8ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M20 9H22V16H19L17 12Z',
  wheel:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M12 6V12L8 16M12 12L16 16',
  shell:'M12 2L20 6V12Q20 18 12 22Q4 18 4 12V6ZM9 12L11 14L15 9',electric:'M4 6H20Q22 6 22 8V18H2V8Q2 6 4 6M5 6V4H9V6M15 6V4H19V6M5 12H9M7 10V14M15 12H19',
  climate:'M12 2V22M8 4L12 7L16 4M8 20L12 17L16 20M3 7L21 17M3 17L21 7M3 11L7 9L6 5M3 13L7 15L6 19M21 11L17 9L18 5M21 13L17 15L18 19',
  access:'M3 10L10 3H21V21H3ZM7 10L11 6H18V10ZM15 14H18',
};
export const icon=(name,size=20)=>`<svg class="icon i-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`;
export const image=(key,attr='')=>`<img alt="${media[key].alt}" src="${atlasImages[key]}" ${attr}>`;
export function exhibitLinks(id){
  const run=watch.has(id)?`<a href="#home/watch/${id}">${icon('play',15)}看运转</a>`:'';
  const take=tools.has(id)?`<a href="#home/bench/${id}">${icon('layers',15)}拆开看</a>`:'';
  return run||take?`<span class="exhibit-links">${run}${take}</span>`:'';
}
export const refs=ids=>`<span class="refs">${ids.map(n=>`<button data-ref="${n}" title="${references[n].title}" aria-label="来源 ${n}：${references[n].title}">[${n}]</button>`).join('')}</span>`;
export const ext=(url,content)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${content}</a>`;
export const partFacts=p=>`<div class="part-name"><h2>${p.name}</h2><span>${p.en}</span></div>
  <dl>${[['位置',p.where],['用途',p.role],['怎么工作',p.how]].map(([key,val])=>`<div><dt>${key}</dt><dd>${val}</dd></div>`).join('')}</dl>`;
export function credit(key){
  const m=media[key];
  return `<small class="credit">${ext(references[m.ref].url,`${m.author} / Wikimedia Commons`)} · ${ext(m.licenseURL,`${key==='9g'?'Lizenz: ':''}${m.license}`)} · ${m.change}</small>`;
}
export const photo=key=>`<figure class="photo-figure">${image(key)}<figcaption><strong>${media[key].alt}</strong><p>${media[key].caption} ${refs([media[key].ref])}</p>${credit(key)}</figcaption></figure>`;
export const closeButton=`<button class="icon-btn" aria-label="关闭" data-close>${icon('close')}</button>`;
export function sourceRow(n){const r=references[n];return `<article class="source-row"><span class="mono">[${n}]</span><div><h3>${ext(r.url,r.title+icon('link',14))}</h3><p>${r.scope}</p></div><span class="tag">${r.type}</span></article>`;}
export function sourceDetail(n,system,part){
  const hint=readingHint(n,system,part);
  if(!hint)return sourceRow(n);
  const [from,to,caption]=hint;
  const link=`${references[n].url}#page=${from}`;
  return sourceRow(n)+`<a class="jump-page" href="${link}" target="_blank" rel="noopener noreferrer">${icon('book',20)}
    <span><b>${caption}</b>打开 PDF 第 ${from}${from===to?'':'–'+to} 页 ${icon('link',13)}
    <small>按文件页序计数。如果阅读器未自动跳转，请手动输入页码。</small></span></a>`;
}
