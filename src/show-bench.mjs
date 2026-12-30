import {benchBody} from './show-ui.mjs';

// Each subassembly is a separate lesson. The history frames share old trays,
// so never mutate the arrays in place; the last removed piece is the undo key.
export function manualBench(s,$,stage,change,schedule,cite){
  const act=k=>$(`[data-act="${k}"]`),select=$('[data-piece]');
  const active=()=>s.mode==='steps'&&s.bench;
  const taken=()=>s.trays[s.scope]||[];
  const offsets=()=>Object.fromEntries(taken().map(key=>[key,1]));
  let pieces=[];
  const gap=()=>s.separation[s.scope]||0;
  function pose(p){
    pieces=stage.rig.bench(s.scope,p.taken,s.inspect?s.tool:'',p.gap/100);
    const v=Math.round(p.gap);
    $('[data-scrub="separate"]').value=v;$('[data-gap]').textContent=v+'%';
  }
  function separate(value,auto=false){
    if(!active()||s.scope==='car'||s.inspect)return;
    s.separation={...s.separation,[s.scope]:value};
    if(auto)s.shot='auto';
    change(auto?1.15:0,s.shot!=='custom');
  }
  const pieceName=mesh=>active()&&stage.rig.pieceAt(mesh)?.name;
  const selection=()=>active()&&pieces.find(p=>p.key===s.tool);
  function sync(){
    const empty=$('.room-empty');empty.hidden=true;
    if(!active())return;
    const removed=taken(),absent=removed.includes(s.tool),item=selection();
    cite(item?.part);
    $('[data-scope]').value=s.scope;
    $('[data-taken]').textContent=`已取下 ${removed.length} / ${pieces.length}`;
    if(select.dataset.for!==s.scope){
      select.replaceChildren(new Option('点选模型或从清单中选择',''),...pieces.map(p=>new Option(p.name,p.key)));
      select.dataset.for=s.scope;
    }
    pieces.forEach((p,i)=>{select.options[i+1].textContent=(removed.includes(p.key)?'已取下 · ':'')+p.name;});
    select.value=s.tool;
    act('take').disabled=act('inspect').disabled=!item;
    act('take').textContent=absent?'装回':'取下';
    act('inspect').textContent=s.inspect?'返回总成':'单独看';
    act('inspect').setAttribute('aria-pressed',String(s.inspect));
    act('undo').disabled=!removed.length;
    act('restore').disabled=!removed.length&&!gap();
    $('.room-separate').hidden=s.scope==='car'||s.inspect||removed.length===pieces.length;
    act('separate').textContent=gap()===100?'合拢总成':'展开总成';
    $('.room-bench .room-guide').innerHTML=benchBody(s.scope,item,absent);
    empty.hidden=s.inspect||removed.length!==pieces.length;
    stage.select(!s.inspect&&!absent&&item?item.bodies:null);
  }
  function choose(key){
    s.tool=key;
    if(s.inspect){s.inspect=!!key;s.shot='auto';change();}
    else{sync();schedule();}
  }
  function pick(item){
    if(s.inspect)return;
    choose(stage.rig.pieceAt(item?.mesh)?.key||'');
  }
  function scope(name){s.scope=name;s.tool='';s.shot='auto';s.inspect=false;change();}
  function action(key){
    if(!active())return;
    if(key==='separate'){separate(gap()===100?0:100,true);return;}
    if(key==='inspect'){
      if(!s.tool)return;
      s.inspect=!s.inspect;s.shot='auto';change();return;
    }
    const last=taken(),refit=s.inspect||key==='restore'||last.length===pieces.length;
    if(key==='undo')s.tool=last.at(-1)||'';
    if(key==='restore'){s.tool='';s.separation={...s.separation,[s.scope]:0};}
    else if(!s.tool)return;
    const ids=key==='restore'?[]:last.includes(s.tool)?last.filter(g=>g!==s.tool):[...last,s.tool];
    s.trays={...s.trays,[s.scope]:ids};s.inspect=false;
    if(refit)s.shot='auto';
    change(.58,refit);
  }
  const remaining=()=>new Map(pieces.filter(p=>!taken().includes(p.key)).map(p=>[p.key,p]));
  return {active,offsets,pose,pieceName,sync,choose,pick,scope,action,gap,separate,remaining,selection};
}
