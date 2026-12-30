import {teeth,planetaryAt} from './physics.mjs';
import {path,circle,rad,defs,line,pin,wrap,ink,white,teal} from './draft.mjs';

export const planetary={
  name:'单排行星机构',topic:'固定谁，能让输出反转？',refs:[12,38,65],
  related:['sun','planet','carrier','annulus','brakepacks','clutches'],duration:14,
  controls:[
    {label:'输入转角',unit:'°',min:0,max:720,step:1,start:45},
    {label:'连接方式',unit:'',min:0,max:3,step:1,start:0,options:['固定齿圈','固定太阳轮','固定行星架','锁成一体']},
  ],
  rule:'想象坐在行星架上看，太阳轮和内齿圈的相对转向相反。按齿数加权，24 × 太阳轮转角 + 60 × 齿圈转角 = 84 × 行星架转角。传动比 i 为输入转速除以输出转速。',
  limit:'教学齿数：太阳轮 24，行星轮各 18，内齿圈 60。图为单排理想运动，不是 9G 的实际齿数或挡位。切换连接方式会按相同输入角重新计算，不模拟换挡过程。',
};

// One transverse plane, module 5 drawing units. Sample 20° involutes from the base circle
// with a small visible backlash. Root transitions and the carrier are illustrative.
const deg=Math.PI/180,m=5,pressure=20*deg;
const distance=(teeth.sun+teeth.planet)*m/2;
const inv=a=>Math.tan(a)-a;
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
export function outline(n,internal=false){
  const sign=internal?-1:1,r=m*n/2,base=r*Math.cos(pressure),root=r-sign*1.25*m,tip=r+sign*m;
  const half=Math.PI/(2*n)-.36/r;
  const side=[];
  for(let i=0;i<=9;i++){
    const d=root+(tip-root)*i/9;
    const phi=Math.acos(Math.min(1,base/d));
    side.push([d,half+sign*(inv(pressure)-inv(phi))]);
  }
  const tooth=[[root,-Math.PI/n],...side.map(([d,a])=>[d,-a]),[tip,0],...side.reverse()];
  return Array.from({length:n},(_,i)=>tooth.map(([d,a])=>polar(d,i*2*Math.PI/n+a).map(v=>Number(v.toFixed(3))))).flat();
}
const shape=(n,internal=false)=>'M'+outline(n,internal).map(p=>p.join(' ')).join('L')+'Z';
const colors={ring:teal,sun:'#dc952f',planet:'#52768d',carrier:'#c4522b'};
const axle=(r,fill)=>circle(0,0,r,fill,ink,1.2)+circle(0,0,r-4,'none',white,1);
const mark=(x,r)=>circle(x,0,r,white,ink,1.2)+circle(x,0,r*.4,ink,'none');
let gears;
function profiles(){
  if(gears)return gears;
  // White reference marks rotate with the corresponding bodies, not the frame of the drawing.
  const rim='M179 0A179 179 0 1 0 -179 0A179 179 0 1 0 179 0Z';
  gears={
    ring:path(rim+shape(teeth.ring,true),colors.ring,ink,.58,'fill-rule="evenodd"')+
      circle(0,0,174,'none','#7db8b9',1)+rad(12,circle(166,0,2.6,'#a1d6d4','none'))+mark(166,6),
    sun:path(shape(teeth.sun),colors.sun,ink,.58)+axle(47,'#f3b95a')+rad(6,circle(32,0,7,'#a5601d',ink,1),30)+mark(32,7)+pin(0,0,16),
    planet:path(shape(teeth.planet),colors.planet,ink,.58)+axle(34,'#8faabd')+rad(5,circle(24,0,4,'#364e62','none'))+mark(24,6),
    carrier:line('M105 0L-52.5 90.933V-90.933Z',ink,10)+line('M105 0L-52.5 90.933V-90.933Z',colors.carrier,8)+
      rad(3,circle(105,0,14,colors.carrier,ink,1.5)+pin(105,0,9))+mark(-52.5,5),
  };
  return gears;
}
export function planetPose(angle,mode){
  const p=planetaryAt(angle,mode);
  const bodies=[['ring',0,0,p.ring],['sun',0,0,p.sun]];
  // 24, 18 and 60 are multiples of three. All three planets have the same absolute phase;
  // add half a planet tooth pitch so its gaps face both the ring and the sun at the origin.
  for(const offset of [0,120,240]){
    const [x,y]=polar(distance,(p.carrier+offset)*deg);
    bodies.push(['planet',x,y,p.spin+180/teeth.planet]);
  }
  bodies.push(['carrier',0,0,p.carrier]);
  return {bodies,...p};
}
const display=angle=>`${Number(angle.toFixed(1))}°`;
const roles=[['输入','固定','输出'],['固定','输入','输出'],['输入','输出','固定'],['输入','同转','输出']];
const names=[['sun','太阳轮'],['ring','内齿圈'],['carrier','行星架'],['planet','行星轮']];
const explain=[
  '太阳轮推动行星轮。外圈不动，行星轮沿内齿圈滚动，带着连接三个轮心的行星架同向公转。输入转 3.5 圈，行星架才转 1 圈。',
  '换成太阳轮不动，由内齿圈输入。行星架仍同向减速，但输出比上一种更快。试着把输入调到 360°，比较两次行星架转过的角度。',
  '把行星架固定，三个行星轮的中心就不再移动。外啮合让行星轮反转，内啮合让齿圈跟随行星轮反转。太阳轮每顺转一圈，齿圈反转 0.4 圈。',
  '将太阳轮和内齿圈连接在一起，整排以同样的转速转动。行星轮相对画面仍在转，但相对行星架不再自转，传动比为 1。',
];
export function trainDrawing({bodies}){
  const kit=profiles();
  const art=bodies.map(([key,x,y,a])=>`<g data-piece="${key}" transform="translate(${x} ${y}) rotate(${a})">${key==='planet'?'<use href="#satellite"/>':kit[key]}</g>`).join('');
  return `<defs><g id="satellite">${kit.planet}</g></defs>${wrap(art)}`;
}
export function planetFrame([input,mode],base=0){
  const p=planetPose(input,mode);
  const labels=names.map(([key,name],k)=>`<div><i style="background:${colors[key]}"></i><b>${name}</b><small>${roles[mode][k]||'自转'}</small><strong>${display(key==='planet'?p.spin:p[key])}</strong></div>`).join('');
  const svg=`<div class="gear-live"><svg viewBox="-186 -186 372 372" role="img" aria-label="单排行星轮系，白色点随零件转动，橙色三角架连接三个行星轮轴心">${defs}${trainDrawing(base?planetPose(base+input,mode):p)}</svg>
    <div class="gear-readings">${labels}<p>白点跟随构件转动。<br>以画面为准，顺时针为正。</p></div></div>`;
  return {svg,description:explain[mode]+(base?` 白点续接已走的 ${base/360} 圈。转角读数从这一组两圈的起点算起。`:''),metrics:[['传动比 i',String(p.i)],['输出转角',display(p.output)],['相对输入',mode===2?'反向减速':mode===3?'同向等速':'同向减速']]};
}
