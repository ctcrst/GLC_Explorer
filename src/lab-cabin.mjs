import {ink,dark,pale,white,silver,teal,cold,hot,gold,metal,steel,cut,brass,glass,repeat,path,line,circle,rect,g,txt,pin,arrow,pipe,wheel,fins} from './draft.mjs';
import {pane,fmt} from './lab-sheet.mjs';
import {crushAt,starterAt,climateAt} from './circuits.mjs';

// One mass and an ideal crush element. Make both the initial and the final
// positions legible without suggesting a predicted deformation of the X253.
export function shell([progress,speed,stroke]){
  const q=crushAt(progress,speed,stroke),start=108+.35*stroke,x=start-.35*q.distance*1000;
  const fold=(x-80)/10,bend=8+.17*progress;
  const ribs=repeat(10,j=>`L${80+(j+.5)*fold} ${172+(j%2?-bend:bend)}L${80+(j+1)*fold} 172`);
  const cabin=g(x,0,rect(1,127,303,73,8,steel)+
    path('M16 129L68 64Q74 56 93 56H220Q240 56 248 70L280 129Z',metal)+
    path('M37 120L81 68H146V120ZM161 68H222Q232 68 236 76L261 120H161Z',glass)+
    rect(7,135,290,58,7,pale)+rect(0,186,303,14,4,dark)+
    wheel(61,213,27)+wheel(244,213,27)+txt(150,169,'等效台车  1 800 kg',21,ink));
  const art=txt(43,32,'刚壁',20)+rect(18,51,46,191,3,cut)+rect(64,49,16,194,2,metal)+
    rect(16,242,716,8,2,steel)+line(`M${start} 58V236`,silver,2,'stroke-dasharray="5 6"')+
    line(`M80 172${ribs}`,dark,10)+line(`M80 172${ribs}`,brass,6)+
    rect(x-9,133,12,64,3,steel)+cabin+
    txt(98,32,`已压溃 ${fmt(q.distance*1000)} mm`,20,hot,'start')+
    txt(739,32,`还能压溃 ${fmt(stroke-q.distance*1000)} mm`,20,dark,'end')+
    (progress<100?line(`M${x+215} 97h-115`,teal,6)+arrow(x+98,97,180,teal,1.45):'')+
    txt(30,288,'形变吸收',20,hot,'start')+txt(728,288,'剩余动能',20,teal,'end')+
    rect(31,305,698,28,6,teal,ink,1.5)+
    (progress?rect(31,305,6.98*progress,28,4,hot,'none'):'')+
    txt(31,372,`${fmt(q.absorbed,1)} kJ`,22,hot,'start')+
    txt(380,372,`初始动能 ${fmt(q.energy)} kJ`,20)+
    txt(728,372,`${fmt(q.energy-q.absorbed,1)} kJ`,22,teal,'end');
  return {svg:pane(art),metrics:[['剩余速度',`${fmt(q.speed)} km/h`],['已吸收',`${fmt(q.absorbed)} kJ`],['等效平均力',`${fmt(q.force,1)} kN`]],
    description:(progress===100?'台车刚好停下。':progress?'折叠件变短，台车动能逐步转化为形变等内能。':'台车刚接触刚壁，初始动能还没有被吸收。')+
    ' 速度不变时，比较 300 mm 和 600 mm 两种行程：吸收相同能量，后者需要的平均力只有前者一半。'};
}

export function electric([resistance,mode]){
  const q=starterAt(resistance,mode),c=mode?hot:silver,back=mode?teal:silver;
  const voltage=(y,label,v)=>txt(225,y,label,19,ink,'start')+txt(499,y,`${v.toFixed(2)} V`,20,teal,'end');
  const via=mode?'闭合':'断开';
  const art=pipe('M107 141V83H232',c,9)+pipe('M329 83H637V124',c,9)+
    pipe('M637 268V314H107V263',back,9)+
    txt(98,33,'蓄电池',21)+txt(268,33,`主触点 · ${via}`,20)+
    txt(465,33,`线路 ${resistance} mΩ`,20)+txt(638,33,'起动机',21)+
    rect(37,135,140,130,8,metal)+rect(53,145,108,111,4,dark)+
    rect(93,120,28,15,3,brass)+rect(93,265,28,15,3,steel)+
    line('M100 162H114M107 155V169','#ffc897',3)+txt(107,199,'12 V',23,white)+
    txt(107,222,'内阻 10 mΩ',16,white)+line('M99 240H115','#8adace',3)+
    line(`M232 83L${mode?'329 83':'320 51'}`,dark,10)+line(`M232 83L${mode?'329 83':'320 51'}`,brass,6)+pin(232,83,10)+pin(329,83,10)+
    rect(391,64,146,38,6,cut)+line('M393 83H409L418 72L433 94L448 72L463 94L478 72L493 94L508 72L518 83H535',c,5)+
    rect(197,122,332,155,11,'#eef5f7','#b2c9d0',1.3)+voltage(152,'电池内阻压降',q.battery)+
    voltage(185,'线路压降',q.line)+voltage(218,'触点两端',q.contact)+
    line('M225 230H503',silver,1)+voltage(262,'电机两端',q.motor)+
    circle(637,196,72,metal)+circle(637,196,63,ink)+circle(637,196,47,pale)+
    repeat(8,i=>g(637,196,rect(-12,-59,24,18,4,brass),45*i))+txt(637,205,'M',29,dark)+
    (mode?arrow(175,83,0,ink,1.25)+arrow(597,83,0,ink,1.25)+arrow(501,314,180,ink,1.25)+arrow(194,314,180,ink,1.25):'')+
    line('M353 314V330M337 330H369M342 336H364M348 342H358',dark,2.5)+
    txt(47,377,mode?'箭头为约定电流方向':'开路 · 无主电流',19,ink,'start')+txt(355,377,'搭铁回路',19,ink)+txt(635,377,`反电势 ${q.emf} V`,20,teal);
  const stage=['主触点尚未闭合，没有主电流。但触点间已经有电压，不能把无电流理解成无电压。','齿轮已啮合，主触点闭合，电枢还没转。反电势为零，电流由串联电阻限制。','电枢转动后产生与电源相反的电动势，此处假设为 6 V。其余条件不变，电流比静止时更小。'][mode];
  return {svg:pane(art),metrics:[['主回路电流',`${fmt(q.current)} A`],['线路压降',`${q.line.toFixed(2)} V`],['电机端电压',`${q.motor.toFixed(2)} V`]],
    description:stage+(mode?' 增加线路电阻，观察留给电机的电压怎么变。':' 选“接通未转”，再改变线路电阻。')};
}

const states=[
  '蒸发器出口：低压蒸气沿回气管进入压缩机。压缩机从发动机获得轴功，使制冷剂升压、升温。',
  '压缩机出口：高压高温蒸气流向车头冷凝器。它先降温，再在高压下凝结放热。',
  '冷凝器出口：高压液体经储液干燥环节去膨胀阀。节流降压时一部分液体闪蒸，温度下降。',
  '膨胀阀出口：低压气液混合物进入蒸发器，液相吸收车内空气的热量而汽化。空气变冷，水蒸气还能凝结成水。'
];
export function climate([load,cop,point]){
  const q=climateAt(load,cop);
  const marker=(i,x,y,name,c)=>{
    const on=point===i;
    return rect(x-86,y-19,172,38,19,on?c:white,c,on?2:1.5)+txt(x,y+7,`${i+1}  ${name}`,19,on?white:c);
  };
  // Arrows on pipes follow the refrigerant. The three broad arrows show
  // powers crossing the boundary of the circuit, not refrigerant flow.
  const art=pipe('M276 310H120V200',cold,9)+pipe('M120 200V84H276',hot,9)+
    pipe('M484 84H640V200',hot,9)+pipe('M640 200V310H484',cold,9)+
    arrow(120,258,-90,ink,1.32)+arrow(187,84,0,ink,1.32)+arrow(640,133,90,ink,1.32)+arrow(564,310,180,ink,1.32)+
    marker(0,124,361,'低压蒸气',cold)+marker(1,124,33,'高压蒸气',hot)+
    marker(2,637,33,'高压液体',hot)+marker(3,637,361,'低压两相',cold)+
    fins(276,57,208,54,18)+fins(276,283,208,54,18)+
    txt(380,141,'冷凝器',20,ink)+txt(380,264,'蒸发器',20,ink)+
    circle(120,199,43,metal)+circle(120,199,34,pale)+
    g(120,199,repeat(5,j=>g(0,0,rect(-5,-31,10,18,3,brass),j*72))+pin(0,0,14))+
    txt(239,177,'压缩机',20)+txt(239,234,`轴功率 ${fmt(q.input,2)} kW`,18,hot)+
    line('M272 199H183',gold,6+q.input*2)+arrow(179,199,180,gold,1.8)+
    g(640,200,circle(0,0,38,steel)+path('M-16-22H16L-16 22H16Z',brass)+line('M-20 0H20',ink,2.5))+
    txt(535,207,'膨胀阀',20)+
    arrow(311,23,-90,hot,1.3+q.rejected*.08)+arrow(311,368,-90,teal,1.3+load*.08)+
    txt(412,31,`排热 ${fmt(q.rejected,2)} kW`,20,hot)+txt(412,377,`吸热 ${fmt(load,2)} kW`,20,teal)+
    rect(335,171,133,52,9,'#e0eff0','none')+txt(401,204,`COP ${fmt(cop)}`,21,teal);
  return {svg:pane(art),metrics:[['车内吸热',`${load.toFixed(2)} kW`],['输入轴功率',`${q.input.toFixed(2)} kW`],['向外排热',`${q.rejected.toFixed(2)} kW`]],
    description:states[point]+' 沿管线看箭头，橙色代表高压侧，蓝色代表低压侧。'};
}
