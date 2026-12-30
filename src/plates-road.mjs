import {ink,dark,pale,white,silver,teal,cold,hot,gold,rubber,metal,steel,cut,brass,glass,shade,repeat,path,line,circle,rect,g,txt,axis,pin,arrow,pipe,rod,gear,fan,fins,spring,tread,field,rad} from './draft.mjs';

import {planetPose,trainDrawing} from './planetary.mjs';

const pack=(x,y,h,c)=>repeat(7,i=>rect(x+i*4,y+(i%2)*6,3,h,0,i%2?steel:c,ink,.9));
export function gearbox(){
  const planetary=g(501,135,trainDrawing(planetPose(0,0)),-90,.55);
  const torus=(y,flip)=>`<g transform="translate(312 ${y}) scale(1 ${flip})">`+
    path('M0 0Q54 0 54 54Q54 103 4 105H-33V11Z',steel)+
    path('M3 7C53 7 68 98 3 98V72Q26 56 3 37Z',glass)+
    path('M-5 7C-47 12-48 86-5 98V73Q-28 56-5 36Z',brass)+
    path('M-9 76L18 79L12 103H-8Z',teal)+line('M9 23Q42 55 9 86M-6 24Q-32 55-6 83',ink,1.5)+'</g>';
  const art=planetary+txt(301,132,'变矩器',18)+txt(301,157,'发动机侧',15)+txt(685,128,'单组行星排',17)+txt(685,154,'端面放大',15)+
    line('M463 232L446 281M541 232L554 279',silver,1.6,'stroke-dasharray="4 5"')+
    path('M234 235H331L397 264H665L720 307V435L674 463H388L326 499H234Z',cut)+
    path('M244 249H331L393 280H658L700 312V417L666 447H382L319 484H244Z',white)+
    axis('M216 367H775')+rect(217,358,545,19,3,steel)+rect(635,353,120,28,2,metal)+
    torus(253,1)+torus(481,-1)+pack(246,280,37,hot)+rect(252,391,17,58,6,brass)+pin(261,418,7)+
    repeat(4,i=>g(419+62*i,365,rect(0,-71,53,137,5,metal)+rect(4,-50,45,100,2,pale)+rect(2,-15,49,30,2,brass)+
      [-33,33].map(y=>rect(9,y-16,35,32,1,steel)+repeat(5,j=>line(`M${11+j*6} ${y-14}l6 27`,ink,1.2))).join('')+txt(26,6,`P${i+1}`,13,ink)))+
    pack(387,300,39,teal)+pack(485,282,28,hot)+pack(592,417,26,hot)+gear(703,365,28,18,steel)+
    path('M660 279L704 292L708 342L693 333L680 307L654 305Z',brass)+pin(667,295,6)+
    rect(370,443,322,68,7,metal)+rect(432,454,161,42,6,dark)+repeat(9,i=>rect(440+16*i,459,11,31,1,steel))+rect(597,454,71,40,4,teal)+
    gear(396,476,21,14,brass)+txt(616,481,'VGS',14,white)+arrow(228,367,0,teal)+arrow(757,367,0,teal)+txt(501,551,'输入　→　四组行星排　→　输出',16);
  return {art,note:'下图为功能纵剖，顺序和大小简化。上图是一排示例齿轮，与实验用同一组教学齿数。',anchors:{converter:[259,256],impeller:[350,303],runner:[289,305],stator:[318,341],lockup:[257,296],pendulum:[261,419],input:[393,367],sun:[501,135],planet:[501,77],carrier:[527,122],annulus:[576,83],clutches:[402,331],brakepacks:[502,299],valvebody:[525,469],vgs:[648,478],atpump:[396,476],output:[740,367],pawl:[692,310]}};
}

const joint=(x,y)=>circle(x,y,17,metal)+circle(x,y,11,brass)+pin(x,y,5);
const boot=(x,y,a)=>g(x,y,repeat(4,i=>rect(i*6,-14+i*2,6,28-i*4,2,rubber,silver,1)),a);
export function awd(){
  const art=txt(497,40,'车头朝上',15)+line('M472 63H521L497 50Z',teal,2)+
    rect(309,123,365,316,22,'#e9f0f2','#c2d2d8',2)+rect(434,77,122,98,17,shade)+repeat(4,i=>rect(462,83+i*21,67,14,3,metal))+
    path('M441 176H548L526 236H465Z',metal)+txt(495,208,'9G',16)+
    pipe('M487 260V437',silver,16)+pipe('M456 259H408V121',brass,11)+
    [121,437].map((y,i)=>{
      const cx=i?487:408;
      return rect(345,y-8,304,16,5,steel)+tread(282,y-53,54,106)+tread(661,y-53,54,106)+
        joint(344,y)+joint(653,y)+boot(359,y,0)+boot(637,y,180)+
        circle(cx,y,34,shade)+gear(cx,y,24,18,brass)+pin(cx,y,10);
    }).join('')+
    rect(435,228,97,74,13,metal)+gear(471,264,27,16,brass)+pack(502,245,36,teal)+joint(487,343)+
    rect(330,69,18,39,5,hot)+line('M341 88L382 88V48H410',teal,2,'stroke-dasharray="4 4"')+txt(431,54,'制动',13,teal)+
    arrow(408,192,-90,ink)+arrow(488,387,90,ink)+txt(369,215,'45%',19,hot)+txt(438,382,'55%',19,teal)+
    field(556,202,214,161)+line('M552 363L521 414',silver,1.5,'stroke-dasharray="5 4"')+
    g(659,283,circle(0,0,67,metal)+circle(0,0,56,white)+rect(-90,-6,182,12,2,steel)+
      path('M-36-22L-18-12V12L-36 22ZM36-22L18-12V12L36 22Z',brass)+
      path('M-20-38L-11-17H11L20-38ZM-20 38L-11 17H11L20 38Z',steel)+
      path('M-63-38H-49V38H-63Z',brass)+path('M-85-31L-68-42V-19L-85-22Z',steel)+pin(0,0,7))+
    txt(601,389,'桥内差速机构',15)+txt(498,539,'前后桥 · 基础转矩分配',16);
  return {art,note:'俯视功能展开，前传动轴从分动箱折返前桥。放大窗是桥内齿轮关系。',anchors:{transfer:[450,287],center:[471,265],preload:[514,260],'front-shaft':[408,208],'rear-shaft':[487,369],coupling:[487,343],frontdiff:[409,121],reardiff:[487,436],pinion:[582,253],crown:[604,300],spider:[659,255],sidegear:[688,284],halfshaft:[567,437],cv:[652,437],boot:[626,437],ets:[337,87]}};
}

export function suspension(){
  const art=txt(500,45,'前桥  ·  单侧正视',16)+rect(300,64,247,26,5,cut)+tread(244,131,60,168)+
    path('M313 144L361 129L386 172L355 212L363 260L331 266L309 219Z',metal)+rect(283,192,68,34,4,steel)+pin(331,208,13)+
    rect(539,211,203,69,14,cut)+rect(571,228,144,34,6,pale)+
    rod(337,144,501,106,14,brass)+rod(354,254,568,249,20,steel)+rod(367,262,537,307,12,metal)+
    g(432,243,rect(-19,-98,38,100,4,metal)+rect(-7,-163,14,77,3,steel)+rect(-35,-162,70,13,4,rubber)+rect(-36,-52,72,10,2,steel)+spring(0,-146,54,90,7,hot)+pin(0,0,10),7)+
    pipe('M733 176H554L504 150',teal,9)+rod(502,150,507,242,7,brass)+pin(569,249,19)+pin(354,254,11)+
    line('M231 332H769',silver,1.2,'stroke-dasharray="6 6"')+txt(499,360,'后桥  ·  单侧斜视',16)+
    path('M552 389L724 376L751 427L718 513L566 522L532 471Z',cut)+rect(592,410,114,77,13,silver)+
    g(286,449,tread(-34,-73,68,146),-13)+rect(299,437,104,27,4,steel)+
    path('M333 398L382 381L419 418L409 478L374 513L340 479Z',metal)+pin(369,448,18)+
    [[366,389,566,394],[405,412,638,422],[409,448,591,451],[394,476,642,482],[370,496,548,515]].map(([x,y,u,v],i)=>rod(x,y,u,v,10,i===3?brass:steel)).join('')+
    txt(504,553,'导向  /  承载  /  抑制振动',16);
  return {art,note:'上：前轮导向、钢簧和减振器。下：后轮五根导向杆分开展示，非定位角数据。',anchors:{subfront:[655,231],wishbone:[385,132],lower:[399,253],radius:[471,289],knuckle:[327,176],ball:[354,254],bush:[569,249],'coil-spring':[458,136],damper:[435,218],topmount:[451,87],antiroll:[626,176],drop:[504,186],subrear:[698,402],five:[463,417],toe:[520,480],'carrier-r':[367,449]}};
}

export function steering(){
  const art=g(379,138,circle(0,0,95,rubber)+circle(0,0,78,white)+path('M-84-21L-28-13L28-13L84-21V5L32 14L11 84H-11L-32 14L-84 5Z',steel)+circle(0,0,35,rubber)+pin(0,0,13),-15)+
    rod(379,138,509,268,19,metal)+g(446,206,rect(-23,-33,46,63,8,dark)+rect(-25,-32,50,15,4,brass)+rect(-24,13,48,20,3,glass),-45)+
    rod(509,268,541,347,13,brass)+pin(509,268,13)+rect(336,323,335,98,27,cut)+
    rect(355,362,288,45,10,white)+rect(352,382,308,18,4,steel)+
    repeat(24,i=>path(`M${379+i*10} 384l3-9h5l2 9`,silver,ink,1.4))+
    gear(541,345,33,18,brass)+rect(569,235,148,61,16,steel)+fins(607,236,85,59,11)+
    path('M566 247L529 278V321L566 347L602 300V247Z',metal)+pin(569,285,19)+
    line('M479 223H653V233',teal,3,'stroke-dasharray="7 5"')+txt(612,200,'助力支路',15)+
    [false,true].map(right=>`<g transform="translate(${right?1000:0} 0) scale(${right?-1:1} 1)">`+
      tread(222,321,53,157)+rect(248,385,70,25,4,metal)+rod(275,397,304,446,16,brass)+rod(304,446,362,392,9,steel)+
      boot(366,393,136)+pin(304,446,11)+'</g>').join('')+
    line('M411 454H589',teal,3)+arrow(411,454,180)+arrow(589,454,0)+txt(500,484,'齿条横向移动',16,teal)+txt(500,540,'手力与电机助力共同作用于转向机构',16);
  return {art,note:'示意驾驶员的转向输入如何传至两轮，电机减速支路是功能等效表示。',anchors:{'wheel-steer':[308,88],column:[405,162],'joint-steer':[518,293],angle:[465,188],torque:[428,225],eps:[665,266],'rack-pinion':[541,345],rack:[431,386],trackrod:[321,429],end:[696,446],arm:[716,412]}};
}

const rotor=(x,y)=>g(x,y,circle(0,0,114,dark)+rad(44,rect(-2,-112,4,17,1,silver,'none'))+circle(0,0,105,steel)+
  [97,87,74].map(r=>circle(0,0,r,'none',silver,1)).join('')+circle(0,0,61,metal)+rad(5,pin(0,-40,7))+pin(0,0,19));
export function brakes(){
  const art=rod(266,74,305,203,10,metal)+g(302,199,rect(-31,-11,62,23,4,rubber),-15)+pin(266,74,13)+
    rect(282,120,230,12,2,steel)+rect(339,59,74,143,35,dark)+rect(368,67,9,128,3,silver)+
    rect(410,99,185,54,8,cut)+rect(415,113,168,26,2,steel)+rect(452,112,17,28,1,brass)+rect(527,112,14,28,1,brass)+
    path('M442 43H558L545 81H530V99H517V81H477V99H464V81H448Z',glass)+rect(482,34,36,10,2,dark)+
    pipe('M487 154V199H629V253',teal,7)+pipe('M555 154V181H682V254',teal,7)+
    rect(579,237,174,144,12,metal)+rect(587,246,95,66,5,dark)+
    repeat(4,i=>pin(602+(i%2)*58,260+37*Math.floor(i/2),9))+gear(717,274,24,14,brass)+
    rect(585,326,156,46,5,teal)+txt(640,354,'ABS  /  ESP',16,white)+
    pipe('M603 372V421H441',teal,8)+rotor(371,376)+
    path('M448 290Q532 369 452 464L410 425Q441 378 410 328Z',hot)+
    path('M415 329Q444 373 416 426L397 412Q413 375 398 341Z',brass)+rect(463,345,53,48,7,dark)+pin(496,369,12)+
    rect(275,296,46,20,5,teal)+line('M278 301V239H554V347H583M736 325V106H691',teal,2,'stroke-dasharray="5 4"')+
    circle(666,106,38,white)+path('M642 113A24 24 0 1 1 683 124','none',teal,4)+arrow(684,123,120)+
    rect(443,215,95,37,6,glass)+txt(515,240,'BAS',16)+
    line('M643 373V491H665M643 427H665',teal,2,'stroke-dasharray="5 4"')+
    ['DSR','HOLD'].map((name,i)=>rect(661,409+i*64,92,37,6,glass)+txt(719,433+i*64,name,16)).join('')+
    txt(472,540,'踏板力　→　液压　→　摩擦制动',16);
  return {art,note:'只画一个后轮制动器。虚线连接控制信号和辅助功能，不是油管；DSR 按配置提供。',anchors:{pedal:[297,194],booster:[362,99],master:[496,127],fluid:[514,63],pipes:[561,198],abs:[597,315],solenoids:[660,261],returnpump:[717,274],caliper:[454,338],pads:[417,384],disc:[313,422],speed:[297,306],yaw:[664,107],esp:[716,350],epb:[498,369],bas:[465,233],dsr:[679,427],hold:[679,491]}};
}

export function wheel(){
  const art=txt(360,57,'外侧正视',16)+txt(643,57,'胎冠与轮辋剖面',16)+
    g(366,255,circle(0,0,141,rubber)+rad(48,line('M-5-140L0-130','#7a8d97',1.5))+
      circle(0,0,123,'none','#71828d',1)+circle(0,0,99,steel)+circle(0,0,89,dark)+circle(0,0,75,silver)+
      rad(5,path('M-18-8L-33-86L-21-91L0-47L21-91L33-86L18-8Z',metal))+circle(0,0,28,steel)+rad(5,pin(0,-21,5))+pin(0,0,10))+
    path('M529 217Q514 172 534 123L551 100H727L747 127Q771 180 751 224L727 281H702L715 236Q736 184 704 154H575Q543 181 567 236L581 281H553Z',rubber)+
    repeat(5,i=>rect(554+i*35,93,28,20,3,rubber,'#6d8189',1.2))+
    path('M539 123Q643 109 736 123L732 134Q637 120 542 134Z',brass)+
    line('M564 266Q508 162 557 139H718Q764 161 716 265',cold,5)+circle(565,265,11,brass)+circle(716,265,11,brass)+
    path('M550 155Q524 175 560 244Q542 188 550 155ZM724 154Q750 175 718 244Q732 189 724 154Z','#f6a25a',hot,1)+
    path('M534 254H550L558 279H591L606 311H669L684 279H725L731 254H747L738 298H693L676 331H598L580 298H544Z',steel)+
    rect(687,237,9,63,2,metal)+rect(678,226,24,24,3,teal)+txt(638,204,'气室',15,ink)+
    field(387,418,364,105)+txt(274,468,'轮心局部',16)+rect(404,457,316,25,5,steel)+
    rect(445,432,28,80,4,brass)+rect(477,430,138,84,5,cut)+rect(482,450,129,40,3,steel)+
    [445,496].map(y=>repeat(6,i=>circle(494+21*i,y,9,metal))).join('')+
    rect(607,436,43,17,4,dark)+rect(607,487,43,17,4,dark)+txt(500,554,'轮胎与轮辋　/　法兰与轴承',16);
  return {art,note:'左为车轮外观，右为胎冠与轮辋剖面，下方放大轮心。橙色为自支撑式胎侧加强层，传感器用直接式举例。',anchors:{tread:[599,103],'tyre-belt':[681,123],carcass:[738,165],sidewall:[533,204],runflat:[730,202],bead:[565,266],rim:[644,318],spokes:[311,224],hub:[460,454],'hub-bearing':[556,496],bolts:[386,247],valve:[691,271],tpms:[688,236]}};
}
