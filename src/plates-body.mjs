import {ink,dark,pale,white,silver,teal,cold,hot,gold,rubber,metal,steel,cut,brass,glass,shade,repeat,path,line,circle,rect,g,txt,axis,pin,arrow,pipe,rod,gear,fan,fins,wheel,field} from './draft.mjs';
import {vehicle} from './vehicle.mjs';
import {tyreSize} from './physics.mjs';

// One drawing unit = 10 mm for the dimension plate. Only the published dimensions are constrained.
const [length,width,height]=vehicle.dimensions.map(n=>n/10),rear=95,front=rear+vehicle.wheelbase/10,r=tyreSize().diameter/20;
export function profile(frame=false){
  const outline='M0 105L9 81L14 52L51 9Q95-1 190 2Q242 1 264 11L336 56Q402 62 448 80L462 94L466.1 119L460 136L424 141Q427 86 382 86Q338 86 340 144H137Q138 86 95 86Q48 86 54 140L9 133Z';
  let art=path(outline,frame?'#e2ebee':shade,ink,1.8)+
    path('M36 56L64 16Q153 4 241 14Q262 16 315 58L247 62L75 59Z',frame?white:glass)+
    path('M69 15L80 15L92 59H80ZM189 11L200 11L209 61H195ZM253 15L266 21L318 60H307Z',metal,ink,1.3)+
    line('M208 9Q133 7 70 12L75 7Q163-2 227 6',dark,2)+
    line('M24 64L95 72L325 71L425 79M93 64L96 82L138 124H303L317 65M204 65L208 124',dark,1.3)+
    rect(220,75,19,4,2,steel,ink,1)+rect(108,75,19,4,2,steel,ink,1)+
    path('M7 81H56L46 93L5 91Z',hot,ink,1.2)+path('M405 81L451 85L457 103L425 98Z',white,ink,1.2)+
    path('M11 119L48 122L49 131L15 126ZM436 113L462 110V120L438 125Z',ink,ink,1)+
    line('M145 139H332',ink,4)+line('M144 135H331',white,1.5)+g(298,58,rect(-12,-5,21,11,5,metal,ink,1.5),-6);
  if(!frame)art+=wheel(rear,height-r,r)+wheel(front,height-r,r);
  return art;
}

const dim=(x,y,n,label,angle=0)=>g(x,y,line(`M0 0H${n}M0 -6V6M${n} -6V6`,teal,1.2)+arrow(2,0,180,teal,.43)+arrow(n-2,0,0,teal,.43)+txt(n/2,-5,label,11,teal),angle);
export function dimensions(){
  const {dimensions:[l,w,h],track,wheelbase}=vehicle;
  const side=profile()+axis(`M${rear} 81V192M${front} 81V192`)+line('M0 167H467M0 133V218M466 119V218M-35 2H75M-35 167H1',silver,.8)+
    dim(rear,189,front-rear,`轴距  ${wheelbase}`)+dim(0,215,length,`车长  ${l}`)+dim(-28,height,height,`车高  ${h}`,-90);
  const body=path('M0-55Q3-84 40-90L151-94.9H308Q425-94 453-74Q466-50 466 0Q466 51 453 74Q425 94 308 94.9H151L40 90Q3 84 0 55Z','#eff4f6',ink,1.5)+
    path('M40-53L90-81H247L342-66L352 0L342 66L247 81H90L40 53Z',glass,ink,1.5)+
    path('M75-64Q139-73 253-65Q272 0 253 65Q139 73 75 64Q61 0 75-64Z',pale,ink,1.5)+line('M32 0H445',silver,1,'stroke-dasharray="6 4"')+
    [rear,front].map((x,i)=>{
      const t=track[1-i]/10;
      return [-1,1].map(sign=>rect(x-r,t*sign/2-12.75,r*2,25.5,6,dark)+axis(`M${x-r} ${t*sign/2}h${r*2}`)).join('')+
        dim(x,t/2,t,`${i?'前':'后'}轮距  ${track[1-i]}`,-90);
    }).join('')+dim(490,width/2,width,`车宽  ${w}`,-90)+line('M308-95H495M308 95H495',silver,.8)+txt(193,4,'车头 →',13,ink);
  return `<svg viewBox="0 0 560 476" role="img" aria-label="车身侧视和俯视尺寸，单位毫米">${g(48,16,side)}${g(48,357,body)}</svg>`;
}

export function shell(){
  const art=g(229,77,profile(true),0,1.14)+
    line('M267 142L299 94Q388 78 504 92L595 145L581 228H381L331 151Z',teal,9)+
    line('M318 97L343 153M450 91L459 229M514 99L584 147',dark,12)+
    line('M348 155L590 163M394 213L540 215',silver,8)+
    rect(386,225,225,18,3,metal)+path('M574 211L617 172H669V193H629L592 230Z',steel)+
    rect(666,184,43,19,2,brass)+repeat(4,i=>line(`M${672+i*8} 186v15`,ink,1.3))+rect(710,163,13,61,3,dark)+
    rect(646,142,31,32,2,metal)+rect(640,141,42,8,2,steel)+wheel(337,224,41)+wheel(665,224,41)+
    pipe('M334 111L514 116',cold,6)+txt(502,47,'侧围与纵梁',16)+
    field(236,314,528,194)+txt(501,293,'约束系统局部',16)+
    [338,527].map(x=>g(x,452,path('M0 0L-23-66L-10-73L29-24H87V0Z',metal)+rect(-38,-110,31,36,7,rubber)+
      rect(22,0,44,16,3,dark)+pin(12,-12,7))).join('')+
    rect(466,326,21,153,3,cut)+line('M480 465V347L569 438L482 466',hot,7)+rect(467,445,28,35,4,brass)+
    g(521,405,rect(-10,-24,20,48,10,'#b3d3df',cold),-21)+
    pin(368,431,8)+rect(552,467,68,26,3,teal)+txt(572,485,'SRS',13,white)+
    path('M739 346L673 355L651 396L675 426L708 428L722 474H744Z',metal)+rod(680,380,652,368,8)+
    g(648,367,rect(-5,-29,10,58,5,dark),23)+circle(619,367,36,'#b3d3df',cold)+circle(655,428,21,'#b3d3df',cold)+
    txt(503,544,'蓝色表示气囊的大致作用区',16);
  return {art,note:'上图用蓝线标出车顶侧边的气帘。下图表示座椅侧气囊、正面与膝部气囊的大致作用区域，不表示同时触发。',anchors:{unibody:[387,86],bumper:[716,184],crashbox:[689,193],'rail-body':[612,194],cross:[484,213],sill:[525,234],'pillar-a':[548,123],'pillar-b':[454,153],'pillar-c':[327,120],tower:[659,150],'belt-seat':[549,418],pretensioner:[483,460],srs:[598,480],frontbag:[615,368],curtain:[399,112],sidebag:[521,405],knee:[653,428],isofix:[368,430]}};
}

export function electric(){
  const belt='M308 362C269 362 258 319 277 294L391 185C413 167 455 181 459 209L504 416C515 480 442 503 403 461L378 417L368 355Z';
  const art=txt(337,47,'附件传动',16)+txt(648,47,'起动与供电',16)+
    pipe('M429 198V88H580V96',hot,5)+rect(549,94,155,98,7,dark)+rect(544,91,165,19,2,metal)+
    rect(566,78,24,16,2,hot)+rect(665,78,24,16,2,ink)+txt(579,143,'+',22,white)+txt(676,143,'−',22,white)+txt(627,174,'12 V',18,white)+
    line('M679 78H743V179M726 179H760M732 187H753M738 195H748',ink,5)+
    pipe('M579 76V63H487V166H529M549 166V205H633V239',hot,6)+rect(462,103,48,27,4,white)+line('M464 117H478L493 109L503 117H511',hot,3)+
    rect(521,151,36,36,3,metal)+line('M524 176L552 158',ink,3)+
    gear(444,426,65,32,brass)+gear(531,427,27,13)+rect(550,410,177,28,4,steel)+
    rect(574,369,156,100,21,metal)+fins(605,374,96,90,12)+rect(582,312,125,50,17,steel)+
    rod(583,338,550,370,8)+rod(550,370,548,411,9)+
    line('M515 63V289H678V312M630 287V313',hot,4)+rect(614,219,126,64,6,teal)+txt(648,259,'ECO',18,white)+
    pipe('M732 250H760V497H245V287H308',teal,3)+line('M728 255H754V491H252V290H321',cold,2)+
    circle(310,319,43,metal)+pin(310,319,14)+circle(420,223,46,steel)+fan(421,222,34,10,brass)+
    circle(444,426,54,rubber)+circle(444,426,43,metal)+pin(444,426,16)+circle(372,369,20,metal)+pin(372,369,7)+
    line(belt,rubber,8)+line(belt,silver,1.8)+field(232,79,140,139)+rect(246,96,112,35,5,metal)+
    repeat(3,i=>path(`M${254+i*32} 103l16 10l-16 10ZM${271+i*32} 102v22`,hot,ink,1.3))+
    rect(246,145,112,55,6,dark)+txt(302,178,'调节',16,white)+line('M369 188L390 203M345 215L381 232',silver,1.6,'stroke-dasharray="3 4"')+
    txt(501,544,'深色：皮带　 橙：供电　 青：通信',16);
  return {art,note:'附件带、起动齿圈和低压控制链分层展示，非原车绕带图或电路图。',anchors:{battery:[604,135],fuses:[485,114],relay:[540,166],ground:[741,150],solenoid:[657,339],starter:[678,417],startergear:[529,426],pulley:[441,423],belt:[328,245],tensioner:[373,368],alternator:[418,223],rectifier:[285,110],regulator:[272,168],can:[645,495],eco:[708,252]}};
}

export function climate(){
  const art=txt(493,50,'制冷剂循环',16)+pipe('M349 180V122H634V203',hot,11)+
    pipe('M636 222V269H519V301M475 300V241H348V184',cold,11)+fan(348,187,43,7,steel)+
    arrow(597,269,180,white,.76)+arrow(409,241,180,white,.76)+arrow(385,122,0,white,.76)+
    fins(408,77,125,89,16)+repeat(3,i=>arrow(437+i*34,67,-90,hot,.75))+
    rect(569,81,38,78,15,metal)+rect(578,100,20,46,3,brass)+
    path('M614 183H657L617 220H658Z',brass)+
    path('M238 302H390L422 280H675L730 260V326L658 359L722 406L697 456L638 409H238Z',pale)+
    line('M242 355H693',cold,6)+arrow(264,355,0,cold)+
    rect(273,305,29,96,4,cut)+line('M243 325L271 351',dark,5)+fan(367,356,48,9,metal)+
    fins(463,289,69,121,9,glass)+line('M470 415H526L497 435V491',cold,5)+
    path('M497 486Q475 516 497 516Q519 516 497 486Z',glass,cold)+
    fins(577,360,57,62,8,brass)+pipe('M591 416V478H679V418H624',hot,7)+
    line('M575 357L553 307M651 355L681 316',dark,8)+pin(575,357,8)+pin(650,355,9)+
    arrow(543,345,0,cold)+arrow(681,393,30,hot)+arrow(703,301,-20,cold)+txt(391,478,'空气流向 →',15,cold)+txt(499,548,'气流经过蒸发器，可再经暖风芯体加热',16);
  return {art,note:'上方表示封闭的制冷剂回路，下方表示送风、暖风水路与独立的凝结水排出。',anchors:{acpump:[350,188],condenser:[466,120],receiver:[589,105],txv:[636,199],evaporator:[499,331],suction:[415,242],'cabin-filter':[286,371],blower:[369,356],recirc:[252,335],matrix:[604,386],blend:[564,333],vent:[691,291],drain:[497,466]}};
}

export function access(){
  const art=txt(373,53,'侧门与升降器',16)+path('M278 98L321 82H435L524 200V424L479 475H266V209Z',metal)+
    path('M296 115L331 101H425L495 199H285Z',glass)+line('M283 203L296 115L331 101H425L495 199',rubber,8)+
    rect(279,219,229,215,9,pale)+rect(296,147,186,129,6,'#93c9df69',cold,1.8)+
    [319,460].map(x=>rect(x-9,231,18,189,3,steel)+pin(x,248,10)+pin(x,403,10)+rect(x-15,265,30,22,5,brass)).join('')+
    line('M319 248L460 403V248L319 403Z',ink,3)+line('M319 248V403',ink,3)+circle(391,331,32,steel)+gear(391,331,19,12,brass)+rect(366,350,49,63,8,dark)+
    [247,394].map(y=>rect(243,y,39,25,3,metal)+rect(252,y-4,13,32,4,brass)).join('')+
    rect(226,311,65,16,2,steel)+pin(245,319,7)+rect(503,263,29,49,4,dark)+pin(525,288,9)+
    field(545,72,221,188)+path('M565 193L635 132H740V239H565Z',cut)+
    line('M571 214L635 131L740 131M635 131L571 89',dark,9)+pin(635,131,7)+rod(601,109,593,186,6,brass)+
    circle(635,131,13,metal)+line('M615 156A32 32 0 0 1 621 102',teal,3)+arrow(620,103,-29)+
    rect(559,214,29,19,5,teal)+line('M564 237q8 7 16 0M559 243q13 10 26 0',teal,2)+
    rect(668,119,67,11,2,glass)+line('M652 115H719',teal,3)+arrow(718,115,0)+txt(663,225,'尾门与车顶',15)+
    field(545,279,221,223)+path('M567 385L595 304H727L745 385Z',glass)+
    [578,659].map(x=>rod(x,395,x+43,344,5,metal)+line(`M${x+27} 357l34-30`,ink,7)+pin(x,395,7)).join('')+
    rod(578,395,595,424,5)+rod(659,395,677,424,5)+rod(595,424,678,424,5)+
    gear(703,451,26,14,metal)+rod(679,425,703,451,5,brass)+rect(574,452,42,26,4,metal)+line('M595 450V437H558V369L592 353',cold,2,'stroke-dasharray="4 4"')+
    txt(503,547,'左：玻璃平移　 右下：雨刮摆动',16);
  return {art,note:'左为车门内板移除后的功能关系，右上为尾门和滑动顶，弧形箭头示驱动方向；右下为雨刮与清洗。',anchors:{hinge:[258,258],check:[245,319],latch:[519,282],windowmotor:[391,381],'regulator-door':[392,332],'guide-window':[462,303],seal:[353,102],tailgate:[596,149],'lift-motor':[635,131],kick:[573,223],sunroof:[697,125],wipermotor:[703,450],wiperlink:[632,425],blade:[702,345],washer:[594,464]}};
}
