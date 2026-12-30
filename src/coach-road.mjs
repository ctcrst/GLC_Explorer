import * as T from 'three';
import {tau,axle,hub,sides,track} from './coach-shape.mjs';
import {Pen,group,mix,offset} from './coach-kit.mjs';
import {steering,makeSteering} from './coach-steering.mjs';
export {steering};
const alongX=[0,Math.PI/2,0];

function component(parent,m,name,draw,origin=[0,0,0]){
  const g=group(parent,name),p=new Pen(g,m);draw(p);p.join(origin);g.position.set(...origin);return g;
}
// Visible hex, washer and boss along the casting normal. Do not extend a
// decorative bolt across a moving shaft or bury its head behind a cover.
function boss(p,a,n,r=.008){
  const at=t=>a.map((v,i)=>v+n[i]*t*r);
  p.cyl('steel',at(-1.45),at(.45),r*1.59,r*1.42,14);
  p.cyl('graphite',at(.45),at(.71),r*1.32,r*1.32,16);
  p.cyl('machined',at(.71),at(1.54),r,r*.96,6);
}
const radial=(x,y,z,a,r)=>[x,y+r*Math.cos(a),z+r*Math.sin(a)];
function transmission(p){
  p.feature='gearcase';p.id='vgs';
  const y=.463;
  const profile=[[.137,.096],[.166,.12],[.236,.132],[.265,.141],[.532,.162],[.559,.171],[.747,.181],[.77,.197],[.869,.205]];
  const at=(x,r,a)=>radial(x,y,0,a,r);
  for(const [j,[x,r]] of profile.entries()){
    if(j){const [px,pr]=profile[j-1];p.cyl('steel',[px,y,0],[x,y,0],pr,r,56);}
    if([2,4,5,7].includes(j))continue;
    p.cyl('machined',[x-.006,y,0],[x+.006,y,0],r+.008,r+.008,52);
    if(j)p.ring('graphite',[x-.006,y,0],r+.003,.003,alongX,48);
  }
  // Triangulated cast webs, side valve connections and the electrical socket.
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    if(i<6||i>10){
      for(const [j,[x,r]] of profile.entries())if(j){
        const [px,pr]=profile[j-1];
        p.cyl('steel',at(px,pr+.002,a),at(x,r+.002,a),.0054,.004,6);
      }
      for(const [x,r,b,end,h] of [[.167,.12,.227,.26,.141],[.269,.142,-.254,.533,.163],[.56,.172,.26,.744,.181]]){
        const to=at(end,h+.002,a+b);
        p.edge('steel',10,t=>at(mix(x,end,t),mix(r,h,t)+.0008,a+b*t),.0047,false,6);
        if(x===.269&&i%2===0)boss(p,to,[0,Math.cos(a+b),Math.sin(a+b)],.0055);
      }
    }
    if(i%2===0)boss(p,at(.167,.12,a),[-1,0,0],.006);
  }
  for(const s of sides){
    for(const x of [.373,.436]){
      p.cyl('steel',[x,.405,.126*s],[x,.405,.16*s],.023,.019);
      p.cyl('machined',[x,.405,.159*s],[x,.405,.169*s],.016,.016,6);
      p.cyl('graphite',[x,.405,.168*s],[x,.405,.177*s],.01);
    }
    p.box('steel',[.568,.333,.085*s],[.562,.104,.108],.013);
    p.box('alloy',[.554,.294,.144*s],[.607,.015,.036],.006);
    for(let i=0;i<7;i++){
      const x=.31+i*.08;
      p.cyl('steel',[x,.301,.14*s],[x,.421,.107*s],.014,.01,8);
    }
  }
  p.cyl('steel',[.69,.462,.15],[.69,.462,.186],.039);
  p.cyl('trim',[.69,.462,.185],[.69,.462,.203],.034);
  p.box('graphite',[.69,.46,.203],[.045,.036,.016],.005);
  for(const i of sides)for(let j=0;j<4;j++)p.cyl('honey',[.676+j*.009,.46+.008*i,.21],[.676+j*.009,.46+.008*i,.215],.0025);
  p.feature='sumpAT';p.id='valvebody';
  p.box('rubber',[.552,.281,0],[.608,.009,.323],.003);
  p.box('graphite',[.551,.263,0],[.579,.042,.297],.017);
  p.box('trim',[.553,.24,0],[.546,.028,.261],.01);
  for(const s of sides){
    p.box('trim',[.552,.269,s*.151],[.591,.02,.03],.006);
    for(let j=0;j<7;j++){
      const x=.31+j*.08;
      p.cyl('graphite',[x,.25,.151*s],[x,.285,.151*s],.019);
      boss(p,[x,.25,.151*s],[0,-1,0]);
    }
  }
  for(let j=0;j<12;j++)p.box('graphite',[.31+j*.044,.226,0],[.009,.015,j===8?.119:.253],.003);
  boss(p,[.661,.223,-.095],[0,-1,0],.013);
  // The fixed bell is a thin shell with a genuine void. In the drive lesson
  // only this shell is lifted so the rotating converter can be followed.
  p.id='converter';p.feature='bell';
  const flare=t=>.208+.029*(1-(1-t)**4);
  const cover=(t,u,d=0)=>at(.857+.267*t,flare(t)+d,tau*u);
  for(const h of [0,.006])p.sheet('steel',22,80,(t,u)=>cover(t,u,h));
  for(const t of [0,1])p.strip('alloy',80,u=>cover(t,u),u=>cover(t,u,.006));
  for(let i=0;i<18;i++){
    const u=i/18;
    p.edge('steel',18,t=>cover(t,u,.006),.005,false,6);
    if(i%2===0&&i!==10)boss(p,cover(.968,u,.009),[-1,0,0],.008);
  }
  p.ring('alloy',[1.115,y,0],.244,.007,alongX,78);
  p.ring('graphite',[1.123,y,0],.242,.003,alongX,78);
  p.feature='';
}
function outputShaft(p){
  p.id='output';p.cyl('alloy',[.068,.463,0],[.212,.463,0],.044);
  for(let i=0;i<16;i++){
    const a=i*tau/16,y=.463+.044*Math.cos(a),z=.044*Math.sin(a);
    p.cyl('steel',[.069,y,z],[.141,y,z],.004,.004,6);
  }
}
function hydraulic(p){
  p.id='converter';
  const section=[[.877,.103],[.886,.143],[.899,.184],[.921,.208],[.966,.216],[1.07,.218],[1.085,.21],[1.094,.178]];
  const pos=([x,r],a)=>radial(x,.463,0,a,r);
  for(let i=1;i<section.length;i++){
    const [x,r]=section[i-1],[ex,er]=section[i];
    p.cyl('steel',[x,.463,0],[ex,.463,0],r,er,64);
  }
  for(const x of [.981,1.055])p.ring('machined',[x,.463,0],.218,.004,alongX,64);
  p.ring('graphite',[.988,.463,0],.218,.003,alongX,64);
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    p.tube('machined',section.slice(0,5).map(pt=>pos(pt,a)),.004,false,6,15);
    if(i%2===0)p.cyl('alloy',pos(section[4],a),pos(section[5],a),.003,.003,6);
  }
  // A visible witness mark for comparing input and output revolutions.
  p.box('honey',[.985,.678,0],[.13,.014,.022],.003,[0,0,.074]);
  p.id='flexplate';p.cyl('steel',[1.099,.463,0],[1.123,.463,0],.202,.201,56);
  p.ring('alloy',[1.116,.463,0],.201,.005,alongX);
  for(let i=0;i<8;i++){
    const y=.463+.158*Math.cos(i*tau/8),z=.158*Math.sin(i*tau/8);
    p.cyl('graphite',[1.107,y,z],[1.13,y,z],.018);
    p.cyl('alloy',[1.126,y,z],[1.139,y,z],.012,.012,6);
  }
  p.cyl('alloy',[1.12,.463,0],[1.176,.463,0],.049);
  p.id='input';p.cyl('honey',[.834,.463,0],[.894,.463,0],.04);
}
function distribute(p){
  p.id='transfer';
  p.box('steel',[.036,.39,-.118],[.203,.191,.399],.052);
  p.box('machined',[.026,.39,-.118],[.014,.202,.403],.007);
  p.box('graphite',[.015,.39,-.118],[.006,.199,.401],.003);
  for(const [cx,cy,cz] of [[.048,hub,-.268],[.028,hub,0]]){
    p.cyl('steel',[cx-.142,cy,cz],[cx+.118,cy,cz],.093,.09,44);
    p.ring('machined',[cx-.1,cy,cz],.093,.004,alongX,46);
    for(const s of sides){
      const x=cx+(s<0?-.142:.118);
      p.cyl('alloy',[x,cy,cz],[x-.012*s,cy,cz],.092,.097,42);
      p.ring('graphite',[x,cy,cz],.088,.003,alongX,42);
      p.cyl('graphite',[x,cy,cz],[x+.015*s,cy,cz],.061,.056,40);
      p.ring('machined',[x+.014*s,cy,cz],.055,.003,alongX,38);
      for(let j=0;j<8;j++){
        const a=j*tau/8;
        boss(p,radial(x,cy,cz,a,.075),[s,0,0],.0078);
        p.cyl('steel',radial(x-.01*s,cy,cz,a,.091),radial(cx,cy,cz,a+.16,.096),.007,.007,6);
      }
    }
  }
  for(let j=0;j<3;j++){
    const x=.025+j*.046;
    p.cyl('steel',[x,.487,-.102],[x,.471,-.259],.007,.009,7);
  }
  for(const s of sides)for(const t of sides){
    boss(p,[.036+.102*s,.39+t*.076,-.126],[s,0,0],.008);
    p.cyl('steel',[.036+.097*s,.39+t*.08,-.222],[.036+.098*s,.39-t*.08,-.037],.008,.009,6);
  }
  p.id='center';p.cyl('steel',[.014,.47,0],[.151,.47,0],.084,.078,38);
  p.ring('alloy',[.049,.469,0],.084,.006,alongX,42);
  for(let j=-2;j<=2;j++){
    const a=j*tau/10;
    p.cyl('steel',radial(.149,.47,0,a,.075),radial(.026,.47,0,a,.084),.006,.008,6);
  }
}
function finalDrive(p,i,x,z){
  const k=i?-1:1;
  p.id=i?'reardiff':'frontdiff';
  p.ball('steel',[x,hub,z],[.125,.112,.138],null,38);
  p.cyl('steel',[x-.173*k,hub,z],[x,hub,z],.058,.109,42);
  p.ring('alloy',[x-.156*k,hub,z],.064,.004,alongX,38);
  p.ring('graphite',[x-.13*k,hub,z],.07,.006,alongX,38);
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    p.cyl('steel',radial(x-.145*k,hub,z,a,.067),radial(x,hub,z,a,.115),.005,.009,7);
  }
  // Split line, raised outer bearing seats, cooling fins and fill plug.
  p.cyl('steel',[x,hub,z-.041],[x,hub,z+.041],.12,.119,48);
  for(const s of sides){
    p.ring('machined',[x,hub,z+s*.038],.12,.004,null,46);
    p.ring('graphite',[x,hub,z+s*.045],.115,.003,null,46);
    p.cyl('steel',[x,hub,z+s*.045],[x,hub,z+s*.112],.116,.088,48);
    p.cyl('graphite',[x,hub,z+s*.109],[x,hub,z+s*.129],.086,.079,40);
    p.ring('alloy',[x,hub,z+s*.126],.079,.004,null,42);
    for(let j=0;j<8;j++){
      const a=j*tau/8;
      const spot=(r,d)=>[x+r*Math.cos(a),hub+r*Math.sin(a),z+s*d];
      p.cyl('steel',spot(.115,.042),spot(.085,.11),.008,.006,8);
      boss(p,spot(.064,.129),[0,0,s],.008);
    }
  }
  for(let j=-3;j<=3;j++){
    const h=hub-.132+.0024*j*j;
    p.box('steel',[x,h+.014,z+.028*j],[.151,.031,.008],.003);
    p.box('steel',[x+.111*k,hub,z+.025*j],[.036-.0021*j*j,.139,.009],.004);
  }
  boss(p,[x+.125*k,hub+.021,z],[k,0,0],.015);
}
function prop(p,i,x,z){
  const k=i?-1:1,r=i?.042:.033;
  const ends=[i?-.096:.158,x-k*.148];
  const point=t=>[mix(...ends,t),hub,z];
  p.id=i?'rear-shaft':'front-shaft';p.cyl('smoke',point(0),point(1),r,r,26);
  for(let j=0;j<3;j++)p.edge('copper',38,t=>{
    const a=t*tau*1.791+j*tau/3;
    return offset(point(t),0,r*Math.cos(a),r*Math.sin(a));
  },.004,false,6);
  p.id='coupling';
  for(const u of [0,1]){
    const a=point(u);
    p.cyl('graphite',offset(a,-.021,0,0),offset(a,.022,0,0),.059);
    p.ring('alloy',a,.059,.005,alongX,28);
    for(let j=0;j<6;j++)p.cyl('honey',offset(a,-.026,.047*Math.cos(j*tau/6),.047*Math.sin(j*tau/6)),offset(a,.025,.047*Math.cos(j*tau/6),.047*Math.sin(j*tau/6)),.005,.005,6);
  }
}
function axleBar(p,x,from,s){
  const ends=[from+s*.117,s*king];
  const point=t=>[x,hub,mix(...ends,t)];
  p.id='halfshaft';p.cyl('steel',point(0),point(1),.021,.021,20);
  p.edge('copper',34,t=>offset(point(t),.021*Math.cos(t*tau*1.54),.021*Math.sin(t*tau*1.54),0),.005,false,6);
  for(const u of [0,1]){
    const a=point(u);p.id='cv';p.ball('graphite',a,[.046,.046,.051],null,16);
    for(let j=0;j<5;j++){
      const b=offset(a,0,0,s*(u?-1:1)*(.033+.011*j));p.id='boot';
      p.ring(j===4?'steel':'rubber',b,.038-.0043*j,.008,null,18);
    }
  }
}
function chassis(p){
  for(const [i,x] of [axle,-axle].entries()){
    p.id=i?'subrear':'subfront';
    for(const s of sides){
      p.tube('graphite',[[x-.301,.273,s*.411],[x-.207,.283,s*.366],[x+.179,.289,s*.371],[x+.269,.341,s*.434]],.047);
      p.tube('graphite',[[x+.213*s,.311,-.363],[x+.211*s,.228,-.18],[x+.213*s,.223,.17],[x+.213*s,.31,.356]],.035);
      for(const t of sides)p.cyl('steel',[x+s*.235,.229,t*.384],[x+s*.235,.367,t*.384],.039);
    }
    p.id='antiroll';p.tube('steel',[[x-.151,.255,-.546],[x-.313,.261,-.424],[x-.335,.263,0],[x-.313,.261,.424],[x-.151,.255,.546]],.013);
    for(const s of sides){
      p.id='drop';p.cyl('alloy',[x-.151,.255,s*.544],[x-.062,.521,.568*s],.012);
      if(!i){
        for(const t of sides){
          p.id='wishbone';p.cyl('alloy',[x+.174*t,.569,.422*s],[x,.543,.637*s],.022,.016);
          p.id='bush';p.cyl('rubber',[x+.174*t-.028,.569,.422*s],[x+.174*t+.028,.569,.422*s],.03);
        }
        p.id='lower';p.cyl('steel',[x+.096,.275,.353*s],[x+.021,.254,.654*s],.032,.028);
        p.id='radius';p.cyl('alloy',[x-.242,.305,.367*s],[x-.026,.241,.655*s],.025,.021);
      }else{
        for(const [j,[a,b,c,d,e]] of [[-.225,.264,.322,-.065,.258],[.174,.277,.359,.048,.242],[-.207,.428,.316,-.069,.475],[.118,.529,.273,.041,.492],[.241,.318,.308,.091,.385]].entries()){
          p.id=j<4?'five':'toe';p.cyl(j%2?'steel':'alloy',[x+a,b,c*s],[x+d,e,.644*s],j?.02:.031,.018,14);
          p.id='bush';p.ball('rubber',[x+a,b,c*s],[.028,.028,.029],null,14);
        }
      }
      const dx=i?-.091:0,sz=s*(i?.495:.545),y=i?.738:.848;
      p.id='coil-spring';p.edge('graphite',103,t=>[x+dx+.067*Math.cos(t*tau*6.5),mix(i?.336:.433,y,t),sz+.067*Math.sin(t*tau*6.5)],.011,false,7);
      p.cyl('steel',[x+dx,i?.313:.407,sz],[x+dx,i?.335:.434,sz],.081);
      p.id='damper';const bot=[x-dx,.278,s*(i?.575:.545)],top=[x-dx,y+.014,bot[2]];
      p.cyl('trim',bot,offset(bot,0,.312,0),.033);p.cyl('chrome',offset(bot,0,.31,0),top,.015);
      p.id='topmount';p.cyl('rubber',top,offset(top,0,.028,0),.063);
      p.cyl('steel',[x+dx,y,sz],[x+dx,y+.014,sz],.079);
    }
  }
}
function exhaust(p){
  p.id='catalyst';
  p.tube('copper',[[1.302,.636,.281],[1.196,.613,.278],[1.116,.428,.289],[.968,.307,.26],[.854,.27,.25]],.034);
  p.cyl('steel',[1.218,.586,.28],[1.098,.427,.29],.072,.072);
  p.id='flex';
  for(let i=0;i<13;i++)p.ring('graphite',[.849-.012*i,.27,.25],.039,.007,alongX,18);
  p.id='muffler';p.tube('alloy',[[.86,.27,.25],[.261,.249,.22],[-.491,.227,.217],[-1.036,.217,.243],[-1.458,.254,.252],[-1.912,.323,.271]],.033);
  p.cyl('steel',[-.25,.24,.22],[-.639,.23,.222],.065,.065);
  p.box('steel',[-1.964,.341,0],[.261,.17,1.092],.055);
  for(const s of sides)p.cyl('smoke',[-1.981,.32,s*.43],[-2.24,.298,s*.539],.046,.052);
  p.id='tank';p.box('trim',[-.903,.348,0],[.433,.194,1.148],.056);
}
const {king}=steering;
function upright(w,m){
  const {base,front,s}=w;
  const out=track[front?0:1]-king;
  const knuckle=component(base,m,front?'转向节':'后轮架',p=>{
    p.id=front?'knuckle':'carrier-r';
    p.cyl('steel',[0,-.124,-s*out],[0,.171,-s*out],.034,.029);
    p.cyl('graphite',[0,0,-s*out],[0,0,-s*.036],.058,.064);
    p.id='ball';for(const h of [-.124,.171])p.ball('graphite',[0,h,-s*out],[.043,.038,.043],null,18);
    if(front){p.id='arm';p.cyl('alloy',[0,0,-s*out],[steering.reach,0,s*(steering.offset-out)],.022,.019);}
  });
  return knuckle;
}
export function makeRoad(root,m,wheels){
  const gearbox=component(root,m,'9G-TRONIC 壳体',transmission),converter=component(root,m,'液力变矩器',hydraulic,[0,.463,0]);
  const output=component(gearbox,m,'变速箱输出轴',outputShaft,[0,.463,0]);
  const transfer=component(root,m,'分动器',distribute),exhaustLine=component(root,m,'排气与油箱',exhaust);
  const suspension=component(root,m,'前后悬架',chassis);
  const {rack,steeringBox,column}=makeSteering(root,m);
  const ties=sides.map(s=>{
    const g=group(root,'横拉杆'),p=new Pen(g,m,'trackrod'),d=Math.hypot(steering.reach-steering.fore,king+steering.offset-steering.inner);
    p.cyl('alloy',[0,0,0],[0,0,d],.013,.012,18);p.id='end';p.ball('teal',[0,0,d],[.025,.025,.024],null,16);p.join();
    g.position.set(rack.position.x,hub,s*steering.inner);
    g.rotation.y=Math.atan2(steering.reach-steering.fore,s*(king+steering.offset-steering.inner));
    return g;
  });
  const diffs=[],shafts=[],halves=[],knuckles=[];
  for(const [i,x] of [axle,-axle].entries()){
    const z=i?0:-.268,t=i?'后':'前';
    diffs.push(component(root,m,t+'桥差速器',p=>finalDrive(p,i,x,z)));
    shafts.push(component(root,m,t+'传动轴',p=>prop(p,i,x,z),[0,hub,z]));
    sides.forEach((s,j)=>{
      halves.push(component(root,m,t+'半轴',p=>axleBar(p,x,z,s),[x,hub,0]));
      knuckles.push(upright(wheels[i*2+j],m));
    });
  }
  return {gearbox,output,converter,transfer,shafts,diffs,halves,knuckles,suspension,exhaust:exhaustLine,steeringBox,rack,ties,column};
}
