import {defs,wrap,txt,line,circle,rect} from './draft.mjs';
import {engine,timing,air,fuel,oil,cool} from './plates-engine.mjs';
import {gearbox,awd,suspension,steering,brakes,wheel} from './plates-road.mjs';
import {shell,electric,climate,access} from './plates-body.mjs';

const plates={engine,timing,air,fuel,oil,cool,gearbox,awd,suspension,steering,brakes,wheel,shell,electric,climate,access};
export const drawing=key=>plates[key]();
export const number=i=>String(i+1).padStart(2,'0');

// Most labels follow their pin's height. In packed assemblies swap a few rows
// (zero-based within a column), without changing the part numbers or anchors.
const slot={
  liner:1,piston:2,mount:4,rod:5,
  chain:2,'intake-cam':3,guide:4,follower:5,tension:6,lash:7,seat:5,outlet:6,
  canister:4,'lp-line':5,hpfp:0,railpressure:1,oilcooler:1,'pcv-full':2,
  impeller:0,runner:1,converter:2,lockup:3,preload:0,pinion:1,spider:2,cv:6,boot:7,
  ball:5,lower:6,drop:0,antiroll:1,'joint-steer':0,eps:1,disc:7,pads:8,check:4,'guide-window':5
};
// Intermediate points in the same 1000 × 580 viewBox as the drawings. Keep
// selected leaders clear of captions and other pins, even at full thickness.
const via={
  gasket:'L305 88','main-bearing':'L358 387',crankpin:'L646 425',
  camvalve:'L386 108',follower:'L364 308',inlet:'L678 349',outlet:'L729 426',
  'lt-hose':'L289 71L444 70',intercooler:'L366 89',manifold:'L373 218','lt-rad':'L667 33',muffler:'L673 515',
  meter:'L264 175',lowpump:'L284 432','hp-line':'L642 150',coil:'L635 230',knock:'L637 408',pump:'L246 410',
  impeller:'L268 177',runner:'L263 208',clutches:'L254 318',planet:'L644 57',carrier:'L643 164',valvebody:'L636 457',
  'front-shaft':'L394 187','rear-shaft':'L461 397',halfshaft:'L675 405',boot:'L658 463',
  'coil-spring':'L324 160',damper:'L350 237',epb:'L396 367',abs:'L692 326',dsr:'L696 442',hold:'L691 507',
  'hub-bearing':'L396 490',curtain:'L315 102','belt-seat':'L667 411',
  alternator:'L322 228',battery:'L671 113',relay:'L662 202',drain:'L376 450',evaporator:'L598 309',
  latch:'L257 276','guide-window':'L352 323'
};

export function renderPlate(s,active){
  const {art,anchors,note}=drawing(s.key);
  const sorted=s.parts.map(p=>({...p,xy:anchors[p.id]})).sort((a,b)=>a.xy[0]-b.xy[0]);
  let leads='',labels='',pins='';
  for(const right of [false,true]){
    const mid=Math.ceil(sorted.length/2);
    const side=(right?sorted.slice(mid):sorted.slice(0,mid)).sort((a,b)=>a.xy[1]-b.xy[1]);
    side.forEach((p,i)=>{p.row=slot[p.id]??i;});
    side.sort((a,b)=>a.row-b.row);
    side.forEach(({id,name,index,xy:[x,y]},i)=>{
      const on=id===active?' on':'';
      const py=290+(i-(side.length-1)/2)*Math.min(62,488/(side.length-1));
      const start=right?799:201,corner=right?777:223,base=right?802:7;
      const d=`M${start} ${py}H${corner}${via[id]||''}L${x} ${y}`;
      leads+=`<g class="lead${on}" data-wire="${id}">${line(d,'white',5)}${line(d,'currentColor',2)}</g>`;
      labels+=`<g class="plate-label${on}" data-label="${id}" role="button" tabindex="0" aria-label="${name}" aria-pressed="${!!on}">${rect(base,py-23,191,46,6,'transparent','none')}${txt(base+10,py+6,number(index),15,'currentColor','start')}${txt(base+40,py+6,name,name.length>8?15:17,'currentColor','start')}</g>`;
      pins+=`<g class="target${on}" data-pin="${id}" aria-hidden="true"><title>${number(index)} · ${name}</title>${circle(x,y,13,'transparent','none')}${circle(x,y,10,'none','currentColor',2)}${circle(x,y,5.3,'currentColor','white',2)}</g>`;
    });
  }
  return `<div class="plate"><svg viewBox="0 0 1000 580" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${s.name}结构图：${note}">${defs}${wrap(art)}<g class="leads">${leads}</g><g class="targets">${pins}</g><g class="labels">${labels}</g></svg></div>`;
}
