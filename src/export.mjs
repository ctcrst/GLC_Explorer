import {references,vehicle,trims} from './vehicle.mjs';
import {media} from './learning.mjs';
import {systems} from './catalog.mjs';
import {readingHint,readingPaths} from './paths.mjs';

// Only the curated, public teaching data is exported. No local history or image binaries.
function sourceCSV(){
  const images=new Map(Object.values(media).map(m=>[m.ref,m]));
  const rows=[['编号','类别','资料','适用范围与限制','网址','图片作者','图片许可','许可条款','图片处理']];
  for(const [id,{type,title,scope,url}] of Object.entries(references)){
    const img=images.get(Number(id));
    rows.push([id,type,title,scope,url,img?.author,img?.license,img?.licenseURL,img?.change]);
  }
  const field=value=>`"${(value||'').replaceAll('"','""')}"`;
  return '\ufeff'+rows.map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}
function dictionary(){
  const withPages=p=>{
    const pages={};
    for(const ref of p.refs){
      const hint=readingHint(ref,p.system,p.id);
      if(hint)pages[ref]=hint;
    }
    return {...p,pages};
  };
  const data={
    scope:'北京奔驰 2018 款 GLC 300 4MATIC · X253 标准轴距 SUV 动感型 / 豪华型。教学图鉴，非 VIN 零件目录或维修依据。微小零件有所省略。',
    units:{dimensions:'长、宽、高 mm',wheelbase:'mm',track:'前、后 mm',tyre:'断面宽 mm、扁平比 %、轮辋直径 in',displacement:'mL',bore:'mm',stroke:'mm',
      power:'kW、对应 r/min',torque:'N·m、起止 r/min',firing:'点火顺序（缸号）',split:'前、后基础转矩分配 %，非固定轮端力'},
    guide:'trims 中 sport 和 luxury 对应汽车之家 32236 动感型 [5] 和 32237 豪华型 [6]。refs 为 references 中的编号；pages 为按资料编号索引的 [PDF 起始页, 结束页, 主题]，文件页序从 1 开始。',
    vehicle,trims,systems:systems.map(s=>({...s,parts:s.parts.map(withPages),path:readingPaths[s.key]})),references,media,
  };
  return JSON.stringify(data,null,2)+'\n';
}
export function studyFile(format){
  if(format==='csv')return {filename:'GLC-300-X253-sources.csv',type:'text/csv;charset=utf-8',text:sourceCSV()};
  if(format==='json')return {filename:'GLC-300-X253-parts.json',type:'application/json;charset=utf-8',text:dictionary()};
  throw new RangeError('Unknown export format');
}
export function saveStudyFile(format){
  const {filename,type,text}=studyFile(format);
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([text],{type}));
  link.href=url;link.download=filename;link.hidden=true;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
