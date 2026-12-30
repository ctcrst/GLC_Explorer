import {ink,dark,pale,white,silver,teal,cold,hot,gold,rubber,metal,steel,cut,brass,glass,shade,repeat,path,line,circle,rect,g,txt,axis,pin,arrow,pipe,rod,gear,fan,fins,spring,piston,field} from './draft.mjs';

export function engine(){
  let art=path('M256 116H715V303L742 361V409L695 472H289L233 410V362L256 306Z',cut)+
    path('M279 299H690L717 369V400L683 451H300L255 398V369Z',pale)+
    rect(248,104,475,11,2,brass)+path('M256 102V74L277 53H693L715 74V102Z',shade)+
    rect(247,466,472,12,2,steel)+path('M271 478H704L665 516H311Z',metal)+
    pipe('M300 347V369H677V349',silver,25)+axis('M218 380H771');
  for(let i=0;i<4;i++){
    const x=317+112*i,up=i===0||i===3,p=up?186:286,c=p+144;
    art+=rect(x-47,116,94,191,0,steel)+rect(x-42,116,84,190,0,white)+
      rect(x-41,117,82,p-166,0,i===3?'#fed6ad':'#d6ebf2','none')+
      path(`M${x-44} 103l22-17h44l22 17`,pale)+txt(x,77,`0${i+1}`,16)+
      path(`M${x-14} ${c}L${x-35} ${up?404:355}Q${x} ${up?441:317} ${x+35} ${up?404:355}L${x+14} ${c}Z`,shade)+
      circle(x,380,21,steel)+circle(x,380,13,brass)+
      rect(x-12,p,24,144,8,metal)+rect(x-5,p+20,10,105,4,'#7892a0',silver,1)+
      circle(x,c,22,steel)+circle(x,c,15,brass)+pin(x,c,10)+piston(x,p-12,.96);
    if(i<3)art+=rect(x+47,359,18,42,4,metal)+pin(x+56,380,7);
  }
  art+=rect(704,367,52,26,2,steel)+rect(743,282,17,197,3,metal)+rect(738,269,26,18,2,brass)+rect(738,474,26,18,2,brass)+
    rect(223,232,57,17,4,steel)+path('M231 249H268L278 280H221Z',rubber)+rect(218,278,64,9,2,steel)+
    [340,628].map(x=>circle(x,442,19,metal)+path(`M${x-16} 442a16 16 0 0 0 32 0Z`,brass)+pin(x,442,5)).join('')+
    rect(710,75,29,22,4,metal)+pipe('M744 90V138H730',teal,6)+circle(744,85,24,steel)+circle(744,85,18,pale)+circle(739,85,13,brass)+line('M728 77L750 93',dark,4)+
    txt(493,552,'直列四缸  ·  沿曲轴方向展开',17);
  return {art,note:'纵向展开，1、4 缸同高，2、3 缸同高；曲拐与轴承为投影示意。缸盖右端画出真空泵，歧管内的储气腔未展开。',anchors:{piston:[291,178],rings:[653,151],oilring:[679,168],pin:[317,186],rod:[317,260],'rod-bearing':[429,416],crankpin:[541,430],crank:[657,380],counter:[338,407],'main-bearing':[485,380],block:[702,220],liner:[385,181],gasket:[496,109],balancer:[628,442],flexplate:[752,319],mount:[247,264],vacpump:[742,83]}};
}

const cam=(x,y,a)=>g(x,y,path('M-24 6C-32-17-12-54 0-54S32-17 24 6A25 25 0 0 1-24 6Z',brass)+pin(0,0,14),a);
function valve(x,y,a){
  return g(x,y,rect(-58,-148,95,14,7,steel)+pin(-48,-141)+pin(0,-146,11)+rect(-54,-136,13,60,5,metal)+
    rect(-5,-140,10,142,1,metal)+rect(-12,-73,24,48,1,cut)+spring(0,-125,29,49,5,hot)+
    rect(-22,-136,44,8,2,steel)+rect(-21,-76,42,6,1,steel)+
    path('M-31-9H-22L-16 0H-29ZM31-9H22L16 0H29Z',brass)+path('M-4-28Q-4-6-22-5L-18 3H18L22-5Q4-6 4-28Z',metal),a);
}
export function timing(){
  const loop='M250 148A43 43 0 0 1 293 105H402A43 43 0 0 1 445 148L368 417A22 22 0 0 1 326 417Z';
  const art=field(223,51,245,456)+txt(345,82,'链传动端',16)+
    gear(293,148,43,28)+gear(402,148,43,28)+gear(347,410,22,14)+line(loop,ink,11)+line(loop,silver,6,'stroke-dasharray="3 6"')+
    circle(293,148,28,brass)+pin(293,148,12)+circle(402,148,28,brass)+pin(402,148,12)+
    pipe('M254 216L292 364',teal,9)+pipe('M442 209L401 366',rubber,10)+
    g(437,290,rect(-18,-10,33,20,0,brass)+rect(-29,-5,15,10,1,steel),14)+
    txt(347,481,'曲轴转两圈',15)+txt(630,82,'缸盖横截面',16)+
    path('M488 347V262H770V347L707 382H560Z',cut)+
    path('M488 287H528Q551 287 587 362L561 377Q540 321 488 321Z','#aaddf1')+
    path('M770 287H731Q711 287 671 362L698 377Q723 321 770 321Z','#f8cfb7')+
    path('M520 385H551L627 335L710 385H744V487H520Z',white)+rect(497,385,24,101,2,cut)+rect(741,385,24,101,2,cut)+
    valve(575,367,-16)+g(683,367,`<g transform="scale(-1 1)">${valve(0,0,-16)}</g>`)+
    cam(536,184,-63)+cam(720,184,52)+g(538,110,rect(-23,-8,46,16,4,metal)+rect(21,-6,14,12,2,dark),18)+
    rect(684,99,28,38,6,metal)+rect(689,95,19,13,2,dark)+line('M698 136V149',teal,4)+
    arrow(515,305,10,cold)+arrow(748,305,-9,hot)+txt(628,420,'燃烧室',17)+txt(630,477,'进气  /  排气',15)+
    txt(500,546,'同一机构的两个观察方向',17);
  return {art,note:'左图看曲轴与凸轮轴的链传动，右图看气门机构；每侧只画一个气门。',anchors:{head:[624,284],'intake-cam':[535,184],'exhaust-cam':[720,184],inlet:[573,366],outlet:[684,366],seat:[707,370],'spring-v':[547,267],follower:[521,235],lash:[497,276],chain:[260,188],guide:[272,284],tension:[438,292],phaser:[293,148],camvalve:[540,110],camsensor:[698,118]}};
}

const sensor=(x,y,a=0)=>g(x,y,rect(-6,-19,12,26,1,metal)+rect(-10,-34,20,19,3,dark)+line('M-4-26H4',white,3),a);
export function air(){
  const art=txt(294,47,'新鲜空气',16,cold)+arrow(294,66,90,cold)+
    pipe('M466 86V32H668V68H551V86','#6664ae',7)+fins(502,14,91,36,11)+fan(668,50,23,7,glass)+
    arrow(482,32,0,white,.6)+arrow(606,68,180,white,.6)+txt(413,55,'低温液路',15,'#59509f')+
    pipe('M294 83V235H374V125H488',cold,14)+fins(239,85,107,53,10)+
    pipe('M367 161H328V214H295',cold,6)+pin(328,184,10)+
    pipe('M486 125H640V171H544V231',teal,14)+fins(439,86,140,79,17)+sensor(618,125)+
    rect(583,154,36,34,3,steel)+line('M590 158L613 183',teal,6)+
    pipe('M484 210H560',teal,17)+repeat(4,i=>line(`M${487+i*22} 215v20`,teal,13))+
    rect(464,235,113,98,7,shade)+repeat(4,i=>rect(472+26*i,249,20,64,2,metal))+txt(521,356,'气缸',15)+
    pipe('M633 313V235H689V384H526',hot,14)+repeat(4,i=>line(`M577 ${254+i*19}h38q18 0 18 -16`,hot,9))+
    pipe('M633 300H606V354H689',hot,7)+pin(606,328,11)+
    pipe('M427 235H635',gold,12)+fan(376,235,55,11,glass)+fan(635,235,53,11,brass)+
    rect(448,379,24,16,3,metal)+pipe('M527 384H278V471H696',silver,13)+sensor(552,384)+
    path('M496 374L466 353H354L321 374V395L354 416H466L496 395Z',steel)+fins(357,358,105,54,15,brass)+sensor(294,384)+
    repeat(10,i=>rect(324+7*i,456,6,31,3,steel,ink,1))+
    rect(464,434,164,76,28,steel)+line('M468 471H519V455H590V488H532M566 487V472H626',ink,5)+
    arrow(304,236,0,white,.72)+arrow(405,125,0,white,.75)+arrow(689,321,90,white,.78)+arrow(428,471,0,ink,.8)+arrow(710,471,0,ink)+
    txt(703,507,'尾气',15)+txt(500,547,'蓝：进气　 橙：排气　 金：机械轴',16);
  return {art,note:'上方紫线是中冷器的低温液路，蓝线与青线是气路。废气与进气不混合，金色转轴连接两端叶轮。',anchors:{filter:[280,112],compressor:[376,235],'turbo-shaft':[451,235],turbine:[635,235],wastegate:[606,328],diverter:[328,184],intercooler:[520,111],throttle:[599,172],manifold:[497,210],map:[618,102],'ex-manifold':[619,294],o2front:[551,362],catalyst:[410,383],o2rear:[294,361],flex:[354,469],muffler:[563,483],'lt-pump':[668,50],'lt-rad':[547,32],'lt-hose':[466,44]}};
}

export function fuel(){
  const art=path('M245 333L278 311H416L452 341V481Q452 502 432 502H261Q235 501 235 478V358Z',metal)+
    rect(249,363,188,122,14,'#f7ddb1',gold)+line('M260 363Q285 354 312 363T363 363T421 363',gold,3)+
    line('M383 439L294 360',ink,4)+rect(263,350,45,19,8,rubber)+pin(383,439,9)+
    rect(363,324,53,119,9,steel)+rect(354,309,72,18,4,metal)+line('M373 458H412',dark,8)+
    pipe('M389 308V165H490',teal,9)+rect(366,211,46,66,8,metal)+repeat(6,i=>line(`M374 ${221+i*9}h30`,dark,2))+
    pipe('M277 313V184H278V112H596V253',silver,7)+rect(244,148,66,97,9,dark)+repeat(6,i=>line(`M256 ${161+i*14}h42`,silver,2))+
    rect(569,230,76,30,6,glass)+txt(607,251,'进气道',14)+
    rect(315,91,39,29,3,steel)+pin(335,105,9)+
    rect(461,135,69,60,7,metal)+rect(472,194,47,18,3,steel)+rect(445,146,32,26,5,dark)+pin(496,165,17)+
    pipe('M527 165H711V221',hot,8)+rect(588,148,129,35,14,steel)+sensor(692,148)+
    rect(479,312,258,201,11,cut)+rect(524,310,167,192,4,white)+path('M527 312L604 267L691 312Z',white)+
    g(666,303,rect(-10,-73,20,74,3,metal)+rect(-15,-52,30,35,5,steel)+line('M0-73V-95',hot,6)+path('M0 0L-17 55H17Z','#e894535c',hot,1),28)+
    g(567,299,rect(-9,-50,18,44,2,white)+rect(-6,-11,12,22,2,brass)+rect(-20,-95,40,58,8,dark)+line('M-7 13V19H3',ink,3),-18)+
    g(610,383,piston(0,0,1.76))+rect(599,424,22,50,4,metal)+pin(610,475,25)+gear(696,479,28,18)+sensor(729,474,90)+pin(499,371,14)+
    rect(421,43,156,57,6,dark)+repeat(12,i=>rect(430+12*i,88,5,14,0,brass,ink,1))+txt(499,78,'ECU',21,white)+
    g(309,48,rect(-12,-23,25,63,7,rubber)+repeat(6,i=>line(`M-7 ${i*9-14}H8`,silver,2)),24)+
    line('M324 48H343L359 63H421',teal,2,'stroke-dasharray="5 5"')+pin(340,48,10)+arrow(400,63,0,teal,.8)+
    line('M536 101L543 202M471 101L461 148M573 76H747V263H705',teal,2,'stroke-dasharray="5 5"')+
    arrow(389,289,-90,white,.65)+arrow(576,165,0,white,.65)+txt(500,547,'青：低压供油　 橙：高压供油　 灰：蒸气回收',15);
  return {art,note:'从油箱到一个代表性气缸。实线为管路，虚线举例表示控制信号；踏板信号先送给 ECU。',anchors:{tank:[287,450],level:[279,357],lowpump:[391,390],fuelfilter:[386,239],hpfp:[495,165],meter:[453,158],rail:[632,168],railpressure:[693,126],injector:[681,279],coil:[546,232],plug:[569,301],knock:[499,370],ckp:[743,475],ecu:[449,66],canister:[273,191],purge:[335,105],accelerator:[340,48],'lp-line':[389,188],'hp-line':[552,165]}};
}

export function oil(){
  const art=path('M278 423H722L684 520H319Z',cut)+path('M303 453H697L674 505H329Z','#f3cd8b',gold)+
    pipe('M391 471V368H288V115H650V212',gold,12)+
    rect(356,455,72,26,8,steel)+repeat(8,i=>line(`M${364+i*8} 460v16`,ink,2))+
    rect(346,319,112,81,12,metal)+gear(391,357,26,12,brass)+gear(434,357,19,10)+
    rect(322,339,32,24,3,dark)+line('M434 336L527 312Q576 310 565 352L461 372L432 378',ink,6,'stroke-dasharray="4 5"')+
    gear(543,339,26,14)+circle(543,339,14,brass)+pin(543,339,7)+
    rect(244,219,89,94,12,metal)+fins(256,239,63,63,8,brass)+
    pipe('M288 324H232V212H288',gold,5)+pin(232,265,10)+
    rect(242,79,95,96,9,metal)+repeat(6,i=>rect(250,87+i*14,79,9,2,i%2?cold:gold,ink,1))+
    rect(367,103,242,26,10,brass)+rect(459,164,168,129,4,cut)+rect(476,163,134,130,1,white)+
    piston(543,221,1.55)+rod(543,239,543,339,13)+
    pipe('M415 127V288H502L514 265',gold,7)+line('M514 265L510 241M514 265L523 243M514 265L533 250',gold,3,'stroke-dasharray="3 4"')+
    pipe('M650 115H717V198',gold,7)+fan(714,230,42,10,brass)+pipe('M713 272V382L661 453',silver,6)+
    pipe('M588 387H651V68H555',silver,7)+rect(437,44,121,42,13,steel)+repeat(5,i=>line(`M${454+i*19} 50l-8 30`,dark,4))+
    pipe('M437 54H423V36H258M437 74H344',silver,6)+
    [36,74].map(y=>rect(365,y-11,38,22,4,glass)+line(`M392 ${y-9}v18`,dark,3)+arrow(352,y,180,ink,.8)).join('')+
    arrow(288,197,-90,white,.72)+arrow(497,116,0,white,.9)+arrow(714,339,90,ink,.8)+
    txt(500,550,'金：压力油路　 灰：回流与通风支路',16);
  return {art,note:'金色为压力油路。上方两条灰色通风支路分别通向歧管和压气机入口，不是机油出口。',anchors:{sump:[482,490],pickup:[387,466],oilchain:[475,328],oilpump:[392,357],oilvalve:[331,351],oilfilter:[289,272],bypass:[232,264],oilcooler:[291,117],gallery:[531,115],jet:[503,285],turbobearing:[714,230],pcv:[492,64],'pcv-part':[378,36],'pcv-full':[378,74]}};
}

export function cool(){
  const art=pipe('M426 364H306',cold,14)+pipe('M306 159H705V299H664',hot,14)+
    fins(238,146,131,250,16)+fan(303,268,61,8,metal)+
    rect(477,219,188,179,12,cut)+rect(492,233,158,149,8,'#cee5ec',cold,3)+
    repeat(2,i=>g(500+75*i,242,rect(0,0,64,132,3,metal)+rect(8,7,48,119,2,white)+piston(32,52+i*30,.52)+line(`M32 ${64+i*30}V128`,ink,8)))+
    pipe('M426 364H491',cold,12)+fan(426,365,40,7,glass)+
    pipe('M487 158H434V325',silver,9)+circle(486,158,31,steel)+line('M471 136L501 180',teal,7)+
    pipe('M668 159V82H606',hot,8)+pipe('M537 82H414V336',cold,7)+
    fins(515,52,112,58,13,brass)+sensor(622,158)+
    pipe('M426 402V466H647',cold,5)+path('M610 425H733L752 449V488L731 507H617L597 482V450Z',metal)+rect(609,458,130,36,6,'#9bd0df',cold,1.5)+rect(655,411,46,16,5,dark)+
    arrow(390,158,-180,white,.9)+arrow(380,365,0,white,.85)+arrow(705,212,-90,white,.8)+arrow(434,241,90,ink,.8)+
    txt(301,427,'车头散热',16)+txt(508,546,'橙：较热　 蓝：较冷　 灰：旁通',16);
  return {art,note:'按功能展开大小循环，温度颜色是相对值，不代表标定温度或实际布管。',anchors:{pump:[425,365],jacket:[497,268],thermostat:[485,158],'bypass-hose':[434,232],radiator:[261,185],fan:[303,268],reservoir:[684,473],cap:[677,418],ect:[621,134],'cool-hose':[359,365],'heater-feed':[574,77]}};
}
