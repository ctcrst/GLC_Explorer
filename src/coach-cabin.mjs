import * as T from 'three';
import {stamp} from './coach-letters.mjs';
import {tau,sides} from './coach-shape.mjs';
import {Pen,group,mix,badge,offset,oval,profile} from './coach-kit.mjs';
import {handCenter,handSlope} from './coach-steering.mjs';

// All interior points share the vehicle's longitudinal datum. The three sections
// of the second row are separate parts, not a scaled copy of the front seat.
function chair(parent,m,i){
  const rear=i>=2,center=i===3,s=rear?i-3:i*2-1;
  const obj=group(parent,['驾驶席','副驾驶席','后排左座','后排中座','后排右座'][i]);
  const p=new Pen(obj,m,rear?'belt-seat':'sidebag');
  p.feature=['driver','frontPassenger','seatBackL','seatBackM','seatBackR'][i];
  const w=center?.253:rear?.485:.522,t=rear?.157:.212;
  obj.position.set(rear?-1.014:-.18,rear?.628:.548,s*(rear?.376:.417));
  const contour=profile([[0,.95],[.16,1],[.58,.94],[.78,.976],[.939,.916],[1,.735]]);
  const back=(u,v,a=0)=>{
    const bolsters=(center?.011:.059)*Math.exp(-(((Math.abs(u)-.782)/.182)**2))*(1-v**4);
    const ribs=.0043*Math.cos(34*v)*(1-u*u),r=v*.596;
    return [.057-t*r+bolsters+ribs+.025*Math.sin(v*Math.PI)-.025*(2*v-1)**10+a,r+.022,contour(v)*w*.491*u];
  };
  p.box('hide',[.198,-.041,0],[.501,.134,w],.059,[0,0,.063]);
  const cushion=(u,v,h=0)=>[.024+.425*v,.014+.033*v+.022*(1-u*u)+.035*Math.exp(-(((Math.abs(u)-.808)/.14)**2))-.02*(2*v-1)**12+h,u*w*.486];
  for(const [a,b,mat,n] of [[-1,-.59,'leather',9],[-.59,.59,'seatInsert',21],[.59,1,'leather',9]]){
    p.sheet(mat,n,19,(u,v)=>cushion(mix(a,b,u),v));
    p.sheet(mat,n,38,(u,v)=>back(mix(a,b,u),v));
  }
  if(!rear){
    const pocket=(u,v,d=0)=>[-.107-.054*v-.02*(1-u*u)+d,.251*v+.077,w*u*.36];
    p.sheet('textile',16,14,(u,v)=>pocket(2*u-1,v));
    for(const k of sides){
      p.strip('hide',14,v=>pocket(k,v),v=>pocket(k,v,.057));
      p.edge('seam',16,v=>pocket(k,v),.0013);
    }
    p.edge('hide',20,u=>pocket(2*u-1,1),.008);
    p.edge('seam',20,u=>pocket(2*u-1,1,-.008),.0012);
  }
  p.box('hide',[-.076,.296,0],[.127,.638,w*.942],.06,[0,0,t]);
  for(const k of sides){
    p.strip('leather',17,v=>cushion(k,v),v=>cushion(k,v,-.078));
    p.strip('leather',21,v=>back(k,v),v=>back(k,v,-.088));
    p.edge('seam',20,v=>cushion(.626*k,v,.001),.0014,false,5);
    p.edge('seam',24,v=>back(.578*k,v,.001),.00155,false,5);
    p.edge('walnut',22,v=>back(.97*k,v,.001),.0026);
    if(!rear){
      p.box('trim',[.158,-.146,.182*k],[.526,.082,.05],.008);
      p.box('steel',[.158,-.168,.182*k],[.546,.027,.038],.006);
    }
    p.cyl('alloy',[-.104,.581,k*w*.168],[-.104,.708,k*w*.168],.009,.009,12);
  }
  p.strip('leather',23,t=>cushion(t*2-1,1),t=>cushion(t*2-1,1,-.087));
  p.strip('leather',23,t=>back(t*2-1,1),t=>back(t*2-1,1,-.087));
  for(let j=1;j<6;j++)p.edge('walnut',10,u=>back((u-.5)*1.18,.045+.146*j,.001),.0017,false,4);
  p.box('leather',[-.091,center?.665:.72,0],[.147,center?.135:.189,Math.min(w*.568,.263)],.059,[0,0,-.143]);
  for(const k of sides)p.edge('seam',24,u=>{const [x,y]=oval(u*tau,.072,center?.066:.095,.69);return [x-.091,y+(center?.665:.72),k*Math.min(w*.168,.088)];},.0014,true,5);
  p.feature='';
  if(s){
    p.id='belt-seat';
    p.box('trim',[.146,.044,-s*w*.491],[.057,.072,.034],.007,[0,0,-.31]);
    p.box('red',[.157,.082,-s*w*.491],[.043,.008,.026],.002,[0,0,-.31]);
  }
  if(rear&&!center){
    p.id='isofix';
    for(const k of sides)p.box('trim',[.087,.079,w*.274*k],[.031,.046,.047],.009);
  }
  p.join();return obj;
}
function controls(parent,m){
  const wheel=group(parent,'左舵 · 三辐方向盘');wheel.position.set(...handCenter);wheel.rotation.z=-handSlope;
  const hand=group(wheel,'转向盘轮缘');
  const p=new Pen(hand,m,'wheel-steer'),flat=[0,Math.PI/2,0];
  p.ring('hide',[0,0,0],.168,.019,flat,84);
  p.ring('walnut',[-.011,0,0],.154,.0018,flat,72);
  for(let j=0;j<84;j++){
    const a=j*tau/84;
    const stitch=(t,r)=>[-.0151,r*Math.cos(t),r*Math.sin(t)];
    p.cyl('seam',stitch(a,.156),stitch(a+.039,.158),.00063,.00063,4);
  }
  p.cyl('smoke',[.048,0,0],[-.023,0,0],.081,.069,48);
  p.cyl('hide',[-.022,0,0],[-.026,0,0],.067,.064,48);
  for(const t of [-1,1]){
    const spoke=u=>[-.01,.009-.016*u+.002*u*u,t*(.05+.11*u)];
    p.edge('alloy',9,spoke,.026);
    p.box('piano',[-.03,.002,t*.109],[.02,.052,.073],.009,[t*.167,0,0]);
    for(const j of [-1,0,1]){
      p.box('graphite',[-.041,.008*j,t*.109+j*.019],[.003,.021,.014]);
      p.box('ceramic',[-.043,.008*j,t*.109+j*.019],[.0007,.0014,.006]);
      if(!j)p.box('ceramic',[-.043,0,t*.109],[.0007,.006,.0013]);
    }
    p.edge('alloy',14,u=>[-.012,-.056-.094*u,t*(.054-.033*u+.009*Math.sin(u*Math.PI))],.007);
    p.box('alloy',[.033,.022,.118*t],[.013,.081,.031],.004);
  }
  p.box('trim',[.001,-.103,0],[.022,.101,.062],.011);
  p.id='frontbag';badge(p,[-.029,0,0],.032,[-1,0,0],false);p.join();
  return {hand,wheel};
}
function cockpit(parent,m){
  const p=new Pen(parent,m,'unibody');p.feature='dashboard';
  p.box('hide',[.77,.869,0],[.412,.402,1.553],.103);
  p.box('hide',[.745,1.019,0],[.382,.144,1.592],.062);
  p.box('wood',[.564,.946,.154],[.049,.105,1.225],.024);
  p.box('alloy',[.536,.894,.176],[.012,.007,1.17],.003);
  p.box('dials',[.538,.884,.176],[.01,.0035,1.148]);
  p.box('graphite',[.55,.772,.423],[.029,.163,.469],.014);
  p.box('alloy',[.531,.834,.416],[.015,.017,.104],.006);
  p.feature='';p.id='column';p.cyl('trim',[.667,.855,-.415],[.427,.948,-.415],.049,.056);
  for(const s of sides){
    const stalk=t=>[.497-.048*t,.942+.059*t,-.415+.206*t*s];
    p.cyl('trim',stalk(0),stalk(.7),.009,.012,12);
    p.cyl('piano',stalk(.68),stalk(1),.018,.014,16);
    for(const t of [.696,.856,.958])p.cyl('steel',stalk(t),stalk(t+.008),.018,.018,18);
    p.ball('hide',stalk(1),[.014,.014,.009]);
  }
  p.feature='cluster';p.id='can';
  // Gauge cluster: real bezels, ticks and needles, set in a hood behind the wheel.
  p.box('hide',[.608,1.05,-.415],[.206,.193,.424],.07);
  const dial=(j,angle,r,d=0)=>[.488-d,1.044+r*Math.sin(angle),-.415+j*.104+r*Math.cos(angle)];
  for(const j of sides){
    p.cyl('alloy',dial(j,0,0,-.049),dial(j,0,0),.084,.075,40);
    p.cyl('piano',dial(j,0,0),dial(j,0,0,.004),.072,.072,40);
    for(let k=0;k<=24;k++){
      const a=-.86+4.87*k/24;p.cyl('ceramic',dial(j,a,.066,.006),dial(j,a,k%3?.061:.055,.006),.0013,.001,5);
    }
    // Clockwise scales viewed from the driver: the reference pose is parked.
    for(let k=0;k<=8;k++){
      const a=4.01-4.87*k/8;
      const at=dial(j,a,.045,.006);
      stamp(p,j>0&&k>=7?'red':'ceramic',String(j<0?30*k:k),.0069,.0086,.0005,(x,y)=>offset(at,0,y,x));
    }
    p.cyl('red',dial(j,0,0,.009),dial(j,4.01,.061,.009),.0032,.0013,7);
    p.cyl('chrome',dial(j,0,0,.009),dial(j,0,0,.012),.0068,.0068,16);
  }
  p.box('graphite',[.492,1.056,-.415],[.013,.103,.056]);
  for(const y of [1.075,1.068,1.038])p.box('dials',[.483,y,-.415],[.002,.002,.044]);
  p.feature='';p.id='vent';
  for(const z of [-.691,-.109,0,.109,.695]){
    const x=Math.abs(z)>.5?.511:.483;
    p.cyl('alloy',[x+.075,.954,z],[x,.954,z],.052,.047,40);
    p.cyl('void',[x,.954,z],[x-.003,.954,z],.041,.041,40);
    p.ring('chrome',[x-.003,.954,z],.043,.003,[0,Math.PI/2,0],36);
    for(let j=-2;j<=2;j++)p.box('graphite',[x-.006,.954+.012*j,z],[.006,.006,.075-.006*j*j]);
    p.box('alloy',[x-.012,.954,z],[.007,.008,.034],.003);
  }
  p.feature='display';p.id='can';
  p.box('alloy',[.584,1.125,0],[.029,.139,.239],.011);
  p.box('piano',[.569,1.125,0],[.011,.134,.234],.005);
  badge(p,[.562,1.133,0],.038,[-1,0,0],false);
  p.box('dials',[.562,1.075,-.033],[.002,.002,.131]);
  p.box('graphite',[.562,1.075,.064],[.002,.002,.068]);
  p.feature='console';
  p.box('hide',[.045,.519,0],[1.018,.269,.299],.039);
  p.box('wood',[.259,.658,0],[.492,.051,.293],.018);
  p.box('leather',[-.145,.673,0],[.318,.105,.285],.034);
  p.box('piano',[.151,.693,0],[.166,.026,.128],.011);
  p.cyl('alloy',[.171,.699,0],[.171,.731,0],.042,.04,30);
  p.cyl('smoke',[.171,.73,0],[.171,.733,0],.038,.037,30);
  p.box('piano',[.095,.731,0],[.107,.016,.076],.008,[0,0,.201]);
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    p.cyl('graphite',[.171+.041*Math.sin(a),.708,.041*Math.cos(a)],[.171+.04*Math.sin(a),.73,.04*Math.cos(a)],.0013,.0013,5);
  }
  for(const s of sides){
    p.box('smoke',[.142,.688,s*.086],[.186,.017,.038],.008);
    for(let j=-1;j<=1;j++){
      p.box('piano',[.142+.049*j,.698,s*.086],[.043,.011,.032],.004);
      p.box('ceramic',[.142+.049*j,.704,s*.086],[.002,.001,.013]);
    }
    p.edge('seam',18,t=>[-.272+.252*t,.725,s*.111],.0014);
  }
  p.box('rubber',[.31,.683,0],[.118,.005,.227],.002);
  p.box('wood',[.31,.686,0],[.114,.004,.223],.002);
  p.box('chrome',[.285,.691,0],[.01,.007,.081],.003);
  p.box('wood',[.466,.768,0],[.092,.313,.327],.034,[0,0,-.502]);
  for(const t of sides)p.tube('alloy',[[-.023,.667,t*.139],[.376,.681,t*.139],[.47,.821,t*.156],[.521,1.009,t*.166]],.005);
  for(const y of [.024,.062,.108]){
    p.box('piano',[.399+y*.492,.735+y,0],[.017,.024,.257],.008,[0,0,-.51]);
    for(let j=-3;j<=3;j++)p.box('alloy',[.391+y*.492,.74+y,.033*j],[.007,.006,.025]);
  }
  for(const s of sides){
    const z=.126*s;
    p.cyl('alloy',[.409,.808,z],[.423,.804,z],.014,.014,24);
    p.cyl('piano',[.407,.808,z],[.409,.808,z],.012,.012,20);
  }
  const warn=(x,y)=>[.437,.843+y,x];
  p.tube('red',[warn(-.009,0),warn(0,.012),warn(.009,0)],.0016,true,6,18);
  p.feature='';p.id='pedal';p.box('rubber',[.698,.486,-.42],[.036,.061,.118],.009,[0,0,-.4]);
  for(let i=-2;i<=2;i++)p.box('trim',[.678+.004*i,.494+.009*i,-.42],[.006,.005,.103],.002,[0,0,-.4]);
  p.id='accelerator';p.box('rubber',[.739,.476,-.326],[.028,.127,.058],.007,[0,0,-.42]);
  for(let i=-1;i<=1;i++)p.box('trim',[.725,.483,-.326+.013*i],[.005,.109,.005],.002,[0,0,-.42]);
  p.join();return controls(parent,m);
}
export function makeCabin(root,m){
  const floor=group(root,'乘员舱地板'),dash=group(root,'仪表台与方向盘'),cargo=group(root,'行李厢'),seating=group(root,'座椅与安全带');
  const seats=Array.from({length:5},(_,i)=>chair(seating,m,i));
  const {hand,wheel}=cockpit(dash,m);
  let p=new Pen(floor,m,'unibody');p.feature='carpet';
  for(const s of sides){
    p.box('textile',[-.105,.335,s*.452],[1.967,.092,.736],.036);
    p.box('jamb',[.006,.331,s*.814],[1.999,.041,.147],.009);
    p.box('alloy',[.245,.361,s*.81],[.672,.012,.048],.004);
    p.box('rubber',[-.145,.362,s*.755],[1.82,.027,.041],.011);
    p.box('hide',[-.583,.386,s*.432],[.53,.012,.478],.005);
    p.box('textile',[.45,.382,s*.425],[.79,.084,.494],.03);
    p.box('hide',[.505,.428,s*.444],[.532,.012,.405],.005);
  }
  // The bell housing flares out at the firewall. Continue the tunnel over
  // the transfer output on the left instead of letting shafts enter the cabin.
  const tunnel=profile([[-.23,.105],[.04,.145],[.24,.164],[.53,.187],[.8,.228]]);
  p.sheet('textile',29,36,(u,v)=>{
    const x=mix(-.23,.862,u),r=tunnel(x),[z,y]=oval((v-.5)*Math.PI*1.29,r,r,.77);
    return [x,.456+z,y];
  });
  p.box('textile',[.046,.441,-.211],[.338,.122,.347],.05);
  p.box('textile',[-.098,.394,0],[1.986,.145,.246],.061);
  p.box('trim',[-.894,.46,0],[.521,.173,1.271],.052);
  p.box('hide',[.817,.699,0],[.067,.706,1.59],.03);
  p.join();p=new Pen(seating,m,'belt-seat');
  for(const s of sides)for(const i of [0,1]){
    const x=i?-1.233:-.322,z=s*(i?.65:.73);
    const anchor=[x,i?1.287:1.331,z];
    p.box('trim',anchor,[.079,.064,.051],.014);
    p.strip('hide',8,t=>[x+(i?.208:.044)*t-.024,anchor[1]-.853*t,z],t=>[x+(i?.208:.044)*t+.024,anchor[1]-.853*t,z]);
    p.box('alloy',[x+.023,.843,z],[.065,.031,.012],.005);
  }
  p.join();p=new Pen(cargo,m,'unibody');p.feature='cargo';
  p.box('textile',[-1.665,.582,0],[1.122,.126,1.293],.034);
  p.box('hide',[-1.689,.643,0],[.939,.015,1.047],.006);
  p.box('rubber',[-2.191,.644,0],[.124,.032,1.153],.014);
  p.box('steel',[-2.21,.661,0],[.036,.009,1.033]);
  p.box('piano',[-2.146,.656,0],[.062,.015,.143],.005);
  for(const s of sides){
    p.box('textile',[-1.667,.862,s*.659],[.965,.506,.231],.114);
    p.box('textile',[-1.458,.673,s*.546],[.545,.311,.32],.091);
    p.box('hide',[-1.46,.82,s*.503],[.417,.032,.151],.015);
    for(let j=-3;j<=3;j++)p.box('trim',[-1.458+.045*j,.836,s*.492],[.011,.006,.104],.003);
    p.box('trim',[-1.662,1.091,s*.683],[.872,.059,.198],.027);
    p.box('hide',[-1.844,.874,s*.538],[.381,.18,.024],.011);
    p.box('ceramic',[-1.911,1.015,s*.562],[.086,.022,.021],.008);
    for(const x of [-2.077,-1.343]){
      p.box('trim',[x,.653,s*.353],[.077,.012,.063],.006);
      p.ring('steel',[x,.661,s*.353],.022,.004,[Math.PI/2,0,0],18);
    }
    p.box('trim',[-1.958,.653,s*.506],[.415,.012,.019]);
    p.box('alloy',[-1.958,.66,s*.506],[.417,.005,.006]);
  }
  p.join();return {floor,dash,cargo,seating,wheel,hand,seats};
}
