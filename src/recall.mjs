import {systems,systemByKey,partById} from './catalog.mjs';

function shuffle(list){
  const out=[...list];
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
function choicesFor(id){
  if(!id)return [];
  const p=partById.get(id),peers=systemByKey.get(p.system).parts.filter(q=>q!==p);
  return shuffle([id,...shuffle(peers).slice(0,3).map(q=>q.id)]);
}
export function startRound(system,retry){
  const ids=shuffle(retry?.length?retry:system.parts.map(p=>p.id));
  return {ids,i:0,answers:[],choices:choicesFor(ids[0])};
}
export function answerRound(r,id){
  if(r.i!==r.answers.length||!r.choices.includes(id))return false;
  r.answers.push(id);return true;
}
export function nextRoundItem(r){
  if(r.i>=r.answers.length)return false;
  r.choices=choicesFor(r.ids[++r.i]);return true;
}
export const misses=r=>r.ids.filter((id,i)=>i<r.answers.length&&r.answers[i]!==id);

// Restored IDs can only point into this chapter. Preserve the shuffled
// choices through reload, including a pause between answering and advancing.
export function restoreRounds(saved){
  const rounds={};
  for(const s of systems)for(const mode of ['name','use']){
    const key=mode+'/'+s.key,row=saved?.[key];
    if(!row)continue;
    const {ids,i,choices,answers}=row;
    const local=a=>Array.isArray(a)&&a.length<=s.parts.length&&a.every(id=>partById.get(id)?.system===s.key);
    if(!local(ids)||!ids.length||new Set(ids).size!==ids.length)continue;
    if(!Number.isInteger(i)||i<0||i>ids.length||!local(answers)||answers.length>ids.length||![i,i+1].includes(answers.length))continue;
    if(!local(choices)||new Set(choices).size!==choices.length)continue;
    if(i===ids.length?choices.length:choices.length!==4||!choices.includes(ids[i]))continue;
    if(answers[i]&&!choices.includes(answers[i]))continue;
    rounds[key]={ids,i,choices,answers};
  }
  return rounds;
}
