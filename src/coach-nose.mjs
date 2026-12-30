import {tau,sides,nose,panels} from './coach-shape.mjs';
import {side,belt,frontCut as edge} from './coach-sides.mjs';
import {screen} from './coach-crown.mjs';
import {mix,mid,oval,offset,profile,badge,smooth} from './coach-kit.mjs';

// Laterally curved bumper. q measures distance around the corner, not Z.
const bulge=profile([[.222,.133],[.257,.074],[.31,.035],[.487,.009],[.534,0],[.564,.002],[.62,.026],[.68,.032],[.778,.028],[.854,.035],[.886,.055],[.93,.083]]);
const lip=q=>.888+.038*q*q;
const bumperDatum=nose-.03764; // forward point is the raised star, not the inset mesh
function fascia(q,y,depth=0){
  const z=side(edge,y,1)[2],x0=bumperDatum-bulge(y),f=.246*q*q+.162*q**4+.592*q**10;
  const tip=.018*smooth(.35,.25,y);
  return [mix(x0,edge,f)+depth*(1-.7*q**8),y,(z+tip)*(q+.138*q**4*q*(1-q**4))+q**7*depth];
}
const hoodQ=.746;
function loft(u,t,d=0){
  const front=fascia(hoodQ*t,lip(t*hoodQ)),rear=screen(t,0);
  const [x,y,z]=mid(rear,front,u),a=Math.abs(t),k=Math.sin(Math.PI*u);
  const ridge=Math.exp(-(((a-.555+.17*u)/.042)**2))*.008+.014*smooth(.72,.488,a+.17*u);
  return [x,y+d+k*(.049-.018*a*a+ridge+.006*a**5)+.038*(1-u**8)*u*u-.018*u**12*(1-u),z*(1+.051*k)];
}
// The cowl stays at the base of the screen when the hood opens. Extending
// the moving skin all the way to the glass sweeps it through the parked arms.
const cut=.062;
const bonnet=(u,t,d=0)=>loft(mix(cut,1,u),t,d);
function cowl(f){
  f.id='unibody';f.feature='cowl';
  const deck=(u,t,h=0)=>loft(u*(cut-.008),t,h-.005);
  // The brackets travel in two recessed channels, not through the grille.
  const inner=.895,outer=.956,span=t=>(t*2-1)*inner;
  f.sheet('trim',7,70,(u,v)=>deck(u,span(v)));
  f.strip('graphite',52,u=>deck(1,span(u)),u=>deck(1,span(u),-.037));
  f.edge('rubber',54,u=>deck(.95,span(u),-.002),.005);
  for(const s of sides){
    f.sheet('paint',8,8,(u,v)=>deck(u,s*mix(outer,1,v),.004));
    f.edge('graphite',8,u=>deck(u,s*outer,.003),.003);
    f.sheet('void',8,5,(u,v)=>deck(u,s*mix(inner,outer,v),-.078));
    for(const t of [inner,outer])f.strip('trim',8,u=>deck(u,s*t),u=>deck(u,s*t,-.078));
    for(let i=0;i<30;i++){
      const t=s*(.044+.027*i);
      f.edge('void',4,u=>deck(.24+.45*u,t+.012*u,.0002),.0034);
    }
  }
  f.feature='';
}
export function makeBonnet(f,p){
  cowl(f);
  p.id='hinge';
  p.sheet('paint',42,74,(u,v)=>bonnet(u,v*2-1));
  p.sheet('jamb',24,30,(u,v)=>bonnet(u,v*2-1,-.022));
  p.sheet('textile',20,32,(u,v)=>bonnet(.064+.829*u,(v*2-1)*(.865-.08*u**7),-.034));
  for(const i of [0,1]){
    p.strip('jamb',54,u=>bonnet(i,u*2-1),u=>bonnet(i,u*2-1,-.022));
    p.edge('paint',50,u=>bonnet(i,u*2-1,-.004),.005);
    p.edge('jamb',32,u=>bonnet(.029+.922*i,u*1.72-.86,-.026),.014);
    if(i)f.edge('rubber',46,u=>bonnet(1,2*u-1,-.01),.009);
  }
  for(const s of sides){
    p.strip('jamb',30,u=>bonnet(u,s),u=>bonnet(u,s,-.022));
    p.edge('paint',32,u=>bonnet(u,s,-.003),.003);
    p.edge('jamb',24,u=>bonnet(u,.934*s,-.026),.014);
    p.edge('trim',22,u=>bonnet(.11+.701*u,(.74-.37*u)*s,-.034),.007);
    for(const q of [.196,.661])for(const u of [.138,.76])p.ball('void',bonnet(u,s*q,-.035),[.012,.006,.012]);
    const pin=[panels.hood.pivot[0],panels.hood.pivot[1],s*.8];
    const bracket=(u,h)=>{const [x,y]=bonnet(u,s*.922,h);return [x,y,pin[2]];};
    const elbow=bracket(.064,-.041);
    p.feature='hoodHinge';
    p.tube('steel',[bracket(.13,-.025),elbow,mid(pin,elbow,.075)],.009);
    // Annular eye rotates around the pin fixed to the body.
    const eye=(u,v,w)=>{
      const r=mix(.0073,.014,w);
      return offset(pin,r*Math.cos(tau*u),r*Math.sin(tau*u),mix(-.011,.011,v));
    };
    for(const i of [0,1]){
      p.sheet('steel',32,1,(u,v)=>eye(u,v,i));
      p.sheet('steel',32,1,(u,w)=>eye(u,i,w));
    }
    p.feature='';
    f.id='unibody';
    f.box('graphite',offset(pin,.04,-.039,s*.02),[.112,.019,.036],.005);
    f.tube('steel',[offset(pin,0,0,s*.019),offset(pin,.035,-.039,s*.019)],.007);
    f.cyl('machined',offset(pin,0,0,-s*.014),offset(pin,0,0,s*.024),.007);
    // A second longitudinal loft fills the front wing to the headlamp.
    const shoulder=u=>side(mix(.885,edge,u),belt(mix(.885,edge,u)),s);
    const wing=(u,v)=>{
      const a=loft(u,s),b=shoulder(u),c=fascia(s*mix(hoodQ,1,v),lip(mix(hoodQ,1,v)));
      const correction=mid(bonnet(1,s),shoulder(1),v);
      const pt=mid(a,b,v);
      return [pt[0]+(c[0]-correction[0])*u**2,pt[1]+(c[1]-correction[1])*u**2+.011*Math.sin(v*Math.PI)*Math.sin(u*Math.PI),pt[2]+(c[2]-correction[2])*u**2];
    };
    f.sheet('paint',40,16,wing);f.edge('void',36,u=>loft(u,s,-.001),.0033);
    f.strip('jamb',24,u=>wing(u,0),u=>offset(wing(u,0),0,-.047,-s*.014));
    f.edge('rubber',32,u=>offset(wing(u,0),0,-.031,-s*.029),.011);
  }
  const latch=bonnet(.944,0,-.032);
  p.tube('steel',[[0,0,-.03],[0,-.022,-.028],[0,-.022,.028],[0,0,.03]].map(v=>offset(latch,...v)),.005);
  badge(p,bonnet(.905,0,.007),.029,[.37,1,0]);
}

// The lattice has real ribs on the compound surface. Clip each diagonal to
// the superellipse so no loose ends protrude through the body at glancing views.
function port(t){
  // Radial parameterisation keeps edge samples near the centres of the
  // straight runs, where signed square roots would undersample the chrome.
  const x=Math.cos(t*tau),y=Math.sin(t*tau),r=(x**4+y**4)**-.25;
  return [x*r,y*r];
}
function intake(p,f,w,h,pitch,trim=false){
  const circle=(t,r,d)=>{const [u,v]=port(t);return f(u*r,v*r,d);};
  p.sheet('void',72,8,(u,v)=>circle(u,v,.005));
  for(const s of sides){
    const m=w/h*.626;
    for(let b=-m-.99;b<=m+.99;b+=pitch/h){
      let l=1,r=-1;
      for(let i=0;i<=180;i++){
        const x=i/90-1,y=b+s*m*x;
        if(x**4+y**4<.965){l=Math.min(l,x);r=x;}
      }
      if(r<=l)continue;
      const n=Math.max(3,Math.ceil((r-l)*w*24));
      p.edge('trim',n,t=>{const u=mix(l,r,t);return f(u,b+s*m*u,.007);},.0021,false,5);
    }
  }
  p.strip('piano',76,t=>circle(t,.99,.008),t=>circle(t,1.021,.015));
  p.edge(trim?'chrome':'paint',74,t=>circle(t,1.044,.01),trim?.008:.009,true);
  p.edge('void',78,t=>circle(t,1.016,.012),.004,true);
}
function lamps(p,s){
  const f=(u,v,d=0)=>{
    const q=.78+.165*u+.032*v+.006*u*v;
    const y=.802+.032*u+v*(.091-.007*u)-.005*u*u;
    const base=fascia(q*s,y);const x=base[0],z=base[2];
    return [x+d*(.77-.466*u),y,z+d*(.5+.39*u)*s];
  };
  const line=(t,r,d)=>{const [u,v]=oval(t*tau,r,r,.407);return f(u,v,d);};
  p.sheet('piano',80,12,(u,v)=>line(u,v,.004));
  p.sheet('graphite',80,6,(u,v)=>line(u,.82+.18*v,.006+.014*v));
  p.edge('void',84,u=>line(u,1.01,.009),.006,true);
  p.strip('smoke',80,t=>line(t,1.015,.009),t=>line(t,.99,.023));
  // Recessed, faceted bowls and lenses follow the glass envelope. A sphere
  // facing forward would poke through the wraparound section in a side view.
  for(const i of [-1,1]){
    const u=i>0?.405:-.374,span=i>0?.285:.375;
    const optic=(a,r,d)=>{
      const h=Math.sin(a)*r,c=Math.cos(a)*r;
      return f(u+span*(c-.202*h),-.17+.614*h-.126*c,d);
    };
    for(let j=0;j<16;j++){
      p.sheet(j%3===0?'steel':'smoke',3,3,(x,y)=>optic((j+x)*tau/16,.597+.49*y,.013+.009*y*y+.002*x));
    }
    for(const sign of sides){
      for(let j=0;j<4;j++){
        const a=(sign<0?2.75:-.39)+j*.236;
        p.edge(j%2?'chrome':'alloy',5,t=>optic(a+.032*t,.671+t*.323,.0225),.0012,false,5);
      }
    }
    p.edge('piano',42,t=>optic(t*tau,1.06,.018),.0038,true);
    p.sheet('chrome',44,4,(x,y)=>optic(tau*x,.54+.123*y,.021-.009*y));
    p.edge('void',38,t=>optic(t*tau,.541,.019),.0034,true);
    p.sheet('projector',56,11,(x,y)=>optic(tau*x,.51*y,.029-.012*y*y));
    p.edge('steel',24,t=>optic(1.392+t*1.307,.461,.021),.0013);
    p.edge('chrome',19,t=>optic(.304+1.849*t,.753,.022),.0015);
    p.edge('alloy',24,t=>optic(-.61-t*1.994,.95,.024),.0018);
  }
  const arc=(u,v=0)=>f(-.896+1.711*u,.657+.105*u-.086*u**9-1.266*(1-u)**6+v,.025);
  p.sheet('chrome',46,6,(u,v)=>arc(u,.216*v-.107));
  p.edge('dayLed',46,u=>arc(u,.008),.0062);
  p.edge('dayLed',22,u=>f(.681+.121*u,.673-1.342*u,.027),.006);
  for(let j=0;j<6;j++)p.edge('alloy',6,t=>f(.798+.021*j,.606-.85*t-.026*j,.023),.002);
  p.edge('void',82,u=>line(u,.982,.022),.0038,true);
  p.sheet('lens',88,18,(u,v)=>line(u,v,.026+.014*(1-v*v)));
}

// Plate letters are raised geometry, so they stay crisp without a font request.
export function plate(p,pos,s){
  const at=(x,y,d)=>offset(pos,s*d,y,-s*x);
  p.box('piano',pos,[.032,.136,.394],.01);
  p.box('ceramic',at(0,0,.017),[.004,.109,.343],.001);
  for(const z of [-.179,.179])p.cyl('alloy',at(z,0,.017),at(z,0,.019),.005);
  for(const x of [-.066,.066]){
    p.edge('piano',22,u=>{const [a,b]=oval(.567+u*(tau-1.113),.023,.031,.74);return at(x+a,b,.02);},.004,false,6);
  }
  p.tube('piano',[at(-.047,-.018,.02),at(-.047,-.004,.02),at(-.062,-.004,.02)],.004);
  p.box('piano',at(-.012,0,.02),[.003,.066,.008]);p.box('piano',at(.005,-.029,.02),[.003,.008,.039]);
}
export function makeNose(p){
  p.id='bumper';p.feature='frontBumper';
  p.sheet('paint',110,46,(u,v)=>fascia(2*u-1,mix(.27,lip(u*2-1),v)));
  p.sheet('rubber',82,5,(u,v)=>fascia(2*u-1,mix(.233,.291,v),.005));
  p.edge('graphite',68,u=>fascia(2*u-1,.247,.008),.011);
  p.strip('rubber',82,u=>fascia(2*u-1,.233,.005),u=>{
    const q=2*u-1,[x,,z]=fascia(q,.233,.005);
    return [x-.137*(1-.78*q**8),.225+.009*q**4,z*.945];
  });
  p.feature='grille';p.id='radiator';
  const grille=(u,v,d)=>fascia((.553+.036*v)*u,.735+.147*v+.009*u*u,d);
  intake(p,grille,.49,.147,.031,true);
  for(const s of sides){
    p.feature='grille';p.id='radiator';
    for(const sign of sides){
      const bar=(t,a,d)=>grille(s*(.21+t*.769),.352*sign+.02*t+a*(1+.67*(1-t)**10),d-.012*(1-t)**9);
      p.sheet('alloy',38,10,(u,v)=>bar(u,(v-.5)*.326,.026+.022*Math.sin(Math.PI*v)));
      p.sheet('piano',32,4,(u,v)=>bar(.109+.875*u,(v-.5)*.115*(1-.709*u**16-.83*(1-u)**18),.049));
      p.edge('chrome',32,t=>bar(t,.128,.037),.0034);
      p.edge('chrome',32,t=>bar(t,-.137,.036),.0034);
    }
    p.feature=s<0?'headlampL':'headlampR';p.id='unibody';lamps(p,s);
    p.feature='frontBumper';p.id='bumper';
    const vent=(u,v,d)=>fascia(s*(.824+.116*u-.032*v-.004*u*v),.414+.079*v+.003*u,d);
    intake(p,vent,.159,.084,.024);
    // Flush parking sensor in the curved fascia, not a protruding sphere.
    const sensor=(t,r,d)=>fascia(s*(.969+.0067*r*Math.cos(t*tau)),.57+.013*r*Math.sin(t*tau),d);
    p.edge('jamb',24,t=>sensor(t,1,.0012),.0013,true);
    p.sheet('paint',24,3,(t,r)=>sensor(t,r,.0014));
    p.edge('jamb',38,t=>{const [u,v]=oval(tau*t,.052,.022,.38);return fascia(s*(.642+u-v),.609+v+.134*u,.001);},.0013,true);
  }
  const lower=(u,v,d)=>fascia((.607-.063*v)*u,.373+.093*v,d);
  intake(p,lower,.52,.093,.022);
  const rim=(t,d)=>{const [u,v]=port(t);return lower(u*1.08,v*1.099,d);};
  p.edge('smoke',100,t=>rim(t,.008),.021,true,10);
  p.edge('chrome',112,t=>rim(t,.017),.019,true,12);
  p.edge('machined',72,t=>rim(.5+t*.5,.014),.022);
  p.edge('chrome',54,t=>rim(.561+.378*t,.036),.003);
  for(let i=-2;i<=2;i++){
    const x=.32*i;
    p.strip('smoke',8,t=>lower(x-.083+.166*t,-1.31,.025),t=>lower(x-.068+.136*t,-1.246,.036));
  }
  p.feature='grille';p.id='radiator';
  p.cyl('alloy',[bumperDatum-.03,.739,0],[bumperDatum+.007,.739,0],.144,.118,64);
  badge(p,[bumperDatum+.014,.739,0],.121,[1,0,0]);
  p.feature='frontBumper';p.id='bumper';
  plate(p,[bumperDatum+.019,.513,0],1);
  for(const s of sides)p.box('rubber',[bumperDatum-.013,.5,s*.194],[.042,.124,.019],.004);
  p.id='rail-body';p.feature='';
  p.box('trim',[2.069,.516,0],[.125,.108,1.476],.023);
  p.box('trim',[2.068,.852,0],[.125,.057,1.378],.011);
  p.box('rubber',[2.067,.88,0],[.021,.016,1.312],.007);
  p.id='latch';p.box('steel',[2.064,.887,0],[.101,.027,.104],.009);
  p.box('void',[2.06,.901,0],[.032,.007,.064],.002);
}
