import {ink,dark,pale,white,silver,teal,cold,hot,gold,rubber,metal,steel,cut,brass,glass,repeat,path,line,circle,rect,g,txt,axis,pin,arrow,pipe,fan,fins,spring} from './draft.mjs';
import {pane,fmt} from './lab-sheet.mjs';
import {valveAt,fuelAt,vanePump,vaneRadius,oilAt,coolAt} from './circuits.mjs';
import {valveLift,maxLift} from './physics.mjs';

export function vvt([t,a,r]){
  const state=valveAt(t,a,r),x=u=>512+1.13*u,y=h=>256-h*22;
  const crown=172+state.travel*1.58;
  const valve=(u,h,color)=>{
    // Magnify the small valve movement, but leave a clearance at TDC.
    const z=139+h*2.4;
    return rect(u-17,91,34,48,2,cut)+rect(u-6,90,12,49,2,metal)+
      g(u,z-83,spring(0,0,31,(90-(z-83))/.65,3,color),0,.65)+rect(u-4,z-85,8,84,1,steel)+
      rect(u-15,z-89,30,6,1,steel)+g(u,z,path('M-4-8L-20 1V4H20V1L4-8Z',color));
  };
  const curve=(phase,delta,color)=>line(repeat(181,i=>{
    const u=-180+2*i;
    return (i?'L':'M')+fmt(x(u),2)+' '+fmt(y(1000*valveLift(u+delta,phase)),2);
  }),color,4);
  const art=txt(80,29,'进气门',21,teal)+txt(189,29,'排气门',21,hot)+
    rect(25,124,220,224,6,cut)+rect(42,137,186,213,2,white)+rect(43,142,184,crown-142,0,pale,'none')+
    rect(43,crown,184,31,3,metal)+rect(42,crown+7,186,5,2,dark)+rect(42,crown+17,186,5,2,brass)+
    valve(80,state.inlet,teal)+valve(189,state.outlet,hot)+
    txt(135,381,t===0?'换气上止点':Math.abs(t)===180?'下止点':t<0?'活塞上行 ↑':'活塞下行 ↓',21,dark)+
    txt(305,29,'气门升程 / mm',19,dark,'start')+
    rect(546,5,188,35,7,'#ffedc3','none')+txt(640,29,`重叠 ${state.overlap}°`,20,'#805626')+
    (a+r?rect(x(-a),64,x(r)-x(-a),192,0,'#ffda85aa','none'):'')+
    [0,maxLift*500,maxLift*1000].map(h=>line(`M${x(-180)} ${y(h)}H${x(180)}`,silver,1.3)+txt(297,y(h)+6,h,18,ink,'end')).join('')+
    [-180,-90,0,90,180].map(u=>axis(`M${x(u)} 68V268`)+txt(x(u),289,`${u}°`,18)).join('')+
    curve(3,-r,hot)+curve(0,a,teal)+line(`M${x(t)} 64V264`,ink,2.5)+
    circle(x(t),y(state.outlet),6,hot,white)+circle(x(t),y(state.inlet),5,teal,white)+
    txt(512,326,'相对换气上止点的曲轴角',19)+
    txt(397,375,`排气轴滞后 ${fmt(state.camRetard)}°`,20,hot)+txt(627,375,`进气轴提前 ${fmt(state.camAdvance)}°`,20,teal);
  const both=state.inlet>0&&state.outlet>0;
  const reading=h=>h===0?'关闭':h<.01?'＜0.01 mm':`${fmt(h,2)} mm`;
  return {svg:pane(art),metrics:[['进气门升程',reading(state.inlet)],['排气门升程',reading(state.outlet)],['重叠曲轴角',`${state.overlap}°`]],
    description:(both?'此刻两侧气门都开启。':state.inlet?'此刻只开进气门。':state.outlet?'此刻只开排气门。':'此刻两侧气门都关闭。')+
      (a+r?`金色区域从上止点${a?'前 '+a+'°':''}延伸到${r?'上止点后 '+r+'°':'上止点'}。`:'两条曲线恰好在上止点的零升程处相接。')+
      '试把进气提前量调大：绿色曲线整体左移，峰值不变。'};
}

export function fuel([a,cutoff]){
  const p=fuelAt(a,cutoff),moving=a%180!==0,down=a>180;
  const returning=p.inlet&&!down&&moving,charging=down&&moving;
  const t=a*Math.PI/180,cx=369+34*Math.sin(t),cy=286+34*Math.cos(t),top=cy-129;
  const phase=!moving?(a===180?'上止点':'下止点'):charging?'下行 · 充油':returning?'上行 · 回流':'上行 · 供油';
  const lo=charging?teal:gold,hi=p.outlet?hot:silver;
  const art=txt(369,30,'柱塞式高压泵',22)+
    rect(280,54,178,171,9,cut)+rect(303,75,132,151,2,white)+
    rect(304,76,130,top-76,0,p.outlet?'#f6c5a9':'#c2e3e6','none')+
    pipe('M27 95H301',p.inlet?lo:silver,14)+pipe('M438 95H701',hi,14)+
    txt(87,57,'低压侧',21)+txt(224,57,'计量阀',21)+txt(513,57,'出油单向阀',20)+txt(673,57,'高压油轨',20)+
    rect(673,73,42,145,10,steel)+rect(682,81,24,128,6,'#efb187')+
    g(223,95,rect(-30,-23,60,46,8,steel)+rect(-25,-15,50,30,4,white)+
      line('M-9-15V-6M-9 6V15',dark,6)+rect(p.inlet?6:-6,-10,6,20,2,p.inlet?teal:hot)+line(`M${p.inlet?11:0} 0H22`,dark,3))+
    g(511,95,rect(-32,-23,64,46,8,steel)+rect(-27,-15,54,30,4,white)+line('M-14-15V-7M-14 7V15',dark,5)+
      circle(p.outlet?10:-5,0,10,brass))+
    (moving&&p.inlet?arrow(105,95,returning?180:0,ink,1.5)+arrow(268,95,returning?180:0,ink,1.12):'')+
    (p.outlet?arrow(607,95,0,ink,1.5):'')+
    txt(223,150,p.inlet?'开':'闭',21,p.inlet?teal:hot)+txt(511,150,p.outlet?'开':'闭',21,p.outlet?hot:dark)+
    circle(cx,cy,47,steel)+line(`M369 286L${cx} ${cy}`,ink,3)+pin(369,286,11)+pin(cx,cy,6)+
    rect(303,top,132,30,3,metal)+rect(304,top+6,130,7,1,rubber)+rect(356,top+30,26,46,1,metal)+
    rect(318,cy-55,102,8,2,steel)+axis('M369 240V349')+
    (moving?arrow(269,210,down?90:-90,teal,1.5):'')+
    txt(138,227,phase,23,ink)+txt(138,278,'传动偏心轮',19)+line(`M198 278H254L${cx-47} ${cy}`,ink,1.5)+circle(cx-47,cy,3,ink,'none')+
    txt(138,338,`柱塞上移 ${fmt(100*p.lift)}%`,20,teal)+
    txt(597,261,'本次上行已排出的体积',19)+
    rect(475,282,244,24,4,pale,silver,1.4)+
    (p.returned?rect(475,282,244*p.returned,24,2,gold,'none'):'')+
    (p.delivered?rect(475+244*p.returned,282,244*p.delivered,24,2,hot,'none'):'')+
    line(`M${475+2.44*cutoff} 274v40`,ink,2)+
    txt(530,344,'回低压侧',20,'#876323')+txt(662,344,'进油轨',20,hot);
  const action=!moving?(a===180?'柱塞到顶，出油单向阀关闭，防止高压油从油轨倒流。':'柱塞在底部，泵腔充满。'):
    charging?'柱塞下行，腔体变大，低压燃油补入。出油单向阀保持关闭。':
    returning?'柱塞已经上行，但计量阀仍开着，排出的燃油流回低压侧。':'计量阀关闭后，泵腔压力升高。达到出油条件时，柱塞把燃油压进油轨。';
  return {svg:pane(art),metrics:[['已回流',`${fmt(100*p.returned)}%`],['已送入油轨',`${fmt(100*p.delivered)}%`],['整程有效供油',`${100-cutoff}%`]],
    description:action+' 黑刻线代表计量阀关闭点。越晚关闭，可供压送的剩余行程越短。'};
}

// Angles in this drawing are measured about the rotor, not the eccentric
// ring. The SVG arc and both vane contacts are on the same offset circle.
export function oil([angle,e,rpm]){
  const state=oilAt(angle,e,rpm),{count,radius,hub}=vanePump;
  const sc=4.35,ring=radius*sc,r=hub*sc,h=Math.PI/count;
  const point=(a,r)=>`${fmt(Math.cos(a)*r,4)} ${fmt(Math.sin(a)*r,4)}`;
  const edge=a=>point(a,sc*vaneRadius(a,e));
  const sectors=repeat(count,j=>{
    const u=state.angle+j*2*h,b=u-h,c=u+h;
    const fill=!e||Math.abs(Math.sin(u))<1e-8?pale:Math.sin(u)<0?'#9bdfd5':'#f5be97';
    return path(`M${point(b,r)}L${edge(b)}A${ring} ${ring} 0 0 1 ${edge(c)}L${point(c,r)}A${r} ${r} 0 0 0 ${point(b,r)}Z`,fill,'none');
  });
  const blades=repeat(count,j=>{
    const u=state.angle+(2*j-1)*h,d=`M${point(u,38)}L${edge(u)}`;
    return line(d,dark,8)+line(d,steel,4.5);
  });
  const u=state.angle,mark=(r+sc*vaneRadius(u,e))/2;
  const change=!e?'容积不变':angle%180===0?angle===180?'容积最小':'容积最大':angle<180?'压出机油':'吸入机油';
  const art=g(181,189,circle(e*sc,0,ring+15,cut)+circle(e*sc,0,ring,white)+sectors+
    circle(0,0,r,metal)+circle(0,0,67,steel)+blades+pin(0,0,31)+
    path('M-29-35A46 46 0 0 1 40-22','none',ink,3)+arrow(40,-22,57,ink)+
    circle(mark*Math.cos(u),mark*Math.sin(u),5,ink,white,1.6))+
    txt(193,31,'偏心调节环',21)+txt(184,371,'黑点标记同一个油腔',19)+
    txt(395,49,`标记腔 · ${change}`,22,ink,'start')+
    txt(395,89,`最大 ${fmt(state.high,2)} cm³`,18,teal,'start')+
    txt(579,89,`最小 ${fmt(state.low,2)} cm³`,18,hot,'start')+
    rect(398,110,317,20,5,pale,silver,1)+rect(398,110,317*state.volume/3.6,20,5,dark,'none')+
    txt(395,174,'上半圈',19,teal,'start')+txt(495,174,e?'油腔扩大 · 吸油':'无吸油行程',19,ink,'start')+
    txt(395,211,'下半圈',19,hot,'start')+txt(495,211,e?'油腔缩小 · 排油':'无排油行程',19,ink,'start')+
    line('M395 235H719',silver,1)+txt(395,270,'偏心量放大图',19,ink,'start')+txt(713,270,`${rpm} r/min`,19,teal,'end')+
    line('M432 312H677',silver,2)+circle(432,312,10,dark)+
    circle(432+e*39,312,13,'none',teal,4)+
    txt(429,363,'转子中心',17)+txt(630,363,`环心右移 ${e} mm`,19,teal);
  return {svg:pane(art),metrics:[['标记腔容积',`${fmt(state.volume,2)} cm³`],['每转排量',`${fmt(state.displacement,2)} cm³`],['理想流量',`${fmt(state.flow,1)} L/min`]],
    description:!e?'调节环与转子同心，叶片照常旋转，但腔体不再一大一小，模型净排量为零。这是几何极限，不代表实车有这个工况。':'转子顺时针旋转，叶片在槽内伸缩，外端始终贴着调节环。黑点随同一油腔转动。调大偏心量，吸油和排油两端的容积差就会增大。'};
}

export function cool([share,drop]){
  const q=coolAt(share,drop),f=share/100,returnColor=drop?cold:hot;
  const branch=(d,c,f)=>f?pipe(d,c,3+10*f):line(d,silver,3,'stroke-dasharray="6 7"');
  const art=pipe('M132 131V84H366',hot,13)+arrow(223,84,0,ink,1.35)+
    branch('M366 84H621V162',hot,f)+branch('M621 238V314H366',returnColor,f)+
    branch('M366 84V314',hot,1-f)+pipe('M366 314H132V245',f&&drop?teal:hot,13)+
    arrow(290,314,180,ink,1.2)+
    (f?arrow(506,84,0,ink,1.3)+arrow(492,314,180,ink,1.3):'')+
    (f<1?arrow(366,182,90,ink,1.3)+arrow(366,254,90,ink,1.3):'')+
    rect(49,130,166,126,10,cut)+rect(58,142,148,100,6,glass)+
    repeat(4,i=>rect(64+36*i,152,28,50,7,steel))+
    fan(209,314,27,6)+circle(366,314,12,steel)+
    circle(366,84,29,metal)+g(366,84,line('M-19 0H19',hot,8),90*(1-f))+
    txt(132,39,'水套出口 100 °C',21,hot)+txt(366,39,'节温器分流',21)+
    txt(621,39,'主散热器',21)+fins(535,129,172,136,17)+fan(621,196,55)+
    rect(58,211,148,33,6,dark,'none')+txt(132,234,'发动机水套',19,white)+txt(209,371,'水泵',19)+txt(366,371,`混合 ${fmt(q.mixed,2)} °C`,20,f&&drop?teal:hot)+
    txt(315,157,'旁通',20,ink)+txt(314,222,`${100-share}%`,23,hot)+
    txt(453,145,`${share}%`,23,hot)+txt(453,177,'经散热器',18)+
    txt(621,371,f?`出口 ${100-drop} °C`:'支路无流量',20,f?returnColor:dark);
  return {svg:pane(art),metrics:[['过散热器',`${fmt(q.through,3)} kg/s`],['经旁通道',`${fmt(q.bypass,3)} kg/s`],['带走热功率',`${fmt(q.removed,2)} kW`]],
    description:(!f?'全部液体走旁通支路，散热器没有流量。即使调大假设温降，回水温度仍不变。':!drop?'液体经过散热器却没有温降，所以此刻并未带走热量。':`${share}% 的冷却液流过散热器，降温 ${drop} °C。与旁通液混合后，回水比发动机出口低 ${fmt(share*drop/100,2)} °C。`)+
      ' 图中水泵一直供液。早期 M274 资料还描述了暖机时用真空控制阀暂停循环的情形。'};
}
