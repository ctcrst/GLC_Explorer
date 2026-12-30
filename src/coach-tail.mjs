import {tail,sides,tau} from './coach-shape.mjs';
import {side,belt,rearCut as edge} from './coach-sides.mjs';
import {backGlass} from './coach-crown.mjs';
import {plate} from './coach-nose.mjs';
import {stamp} from './coach-letters.mjs';
import {mix,offset,profile,badge,oval,smooth} from './coach-kit.mjs';

const ytop=belt(edge),start=.588,split=.703,gap=.004;
const haunch=profile([[.24,.151],[.316,.051],[.449,.037],[.508,.012],[.54,0],[.574,.007],[.585,.048],[.605,.066],[.712,.049],[.742,.045],[.81,.062],[.98,.068],[1.022,.059],[1.08,.095],[ytop,.1785]]);
function face(t,y,d=0){
  const w=side(edge,y,1)[2],f=.27*t*t+.12*t**4+.61*t**10;
  const v=smooth(1.048,ytop,y);
  const x=mix(mix(tail+haunch(y),edge,f),edge-.173*(1-t*t),v);
  const recess=.04*smooth(.747,.808,y)*smooth(1.012,.962,y)*smooth(.468,.335,Math.abs(t));
  return [x+recess-d*(1-.55*t**8),y+.01*v*(1-t*t),w*(t+.122*t**5*(1-t**4)*(1-v))+t**7*d];
}
function backlight(p,s,outer){
  p.feature=(outer?'lampOuter':'lampInner')+(s<0?'L':'R');
  const position=(u,v,d=0)=>{
    const t=outer?mix(split+.002,.997,u):mix(.426+.043*v,split-.002,u);
    const r=outer?1-.33*u**5:.926+.074*u;
    const y=.919+.018*(t-.53)+.079*r*v+.019*t**4;
    return face(s*t,y,d);
  };
  p.sheet('void',25,6,(u,v)=>position(u,v*2.1-1.05,.009));
  p.sheet('ruby',30,9,(u,v)=>position(u,v*2-1,.016+.01*Math.sin(v*Math.PI)));
  for(const k of sides){
    p.edge('rearLed',26,u=>position(u,k*(.691-.31*(outer?u:1-u)**8),.024),.007);
    p.edge('red',26,u=>position(u,k*.444,.024),.004);
    p.edge('ruby',26,u=>position(u,k,.012),.006);
  }
  p.strip('alloy',26,u=>position(u,-.069,.028),u=>position(u,.173,.028));
  const n=outer?14:11;
  for(let i=0;i<n;i++)p.edge('ceramic',3,t=>position((i+.5)/n,t*.22-.066,.03),.003,false,5);
  if(outer)p.edge('rearLed',12,u=>position(.937+.036*Math.sin(Math.PI*u),.53-1.06*u,.026),.007);
  p.feature='';
}
function bumper(p){
  p.feature='rearBumper';
  p.id='bumper';
  p.sheet('paint',104,17,(u,v)=>face(2*u-1,mix(.396,start,v)));
  p.sheet('rubber',80,17,(u,v)=>face(2*u-1,mix(.244,.444,v),.005));
  p.edge('trim',68,u=>face(2*u-1,.453,.012),.014);
  p.sheet('alloy',56,8,(u,v)=>face((2*u-1)*.862,.253+.093*v,.016));
  p.edge('chrome',50,u=>face((2*u-1)*.862,.346,.018),.009);
  for(const s of sides){
    p.id='bumper';
    p.edge('piano',22,t=>face(s*(.432+.427*t),.463+.011*t,.016),.024);
    p.edge('rearLed',22,t=>face(s*(.51+.341*t),.465+.011*t,.045),.008);
    for(const t of [.288,.884])p.ball('jamb',face(s*t,.529,.004),[.007,.014,.014]);
    p.id='muffler';
    const exit=(t,k=1)=>{const [u,v]=oval(t*tau,.128*k,.042*k,.506);return face(s*(.646+u+.452*v),.3+v,.043);};
    p.sheet('void',40,6,(u,v)=>exit(u,v));p.edge('chrome',44,t=>exit(t),.011,true);
    p.edge('steel',40,t=>exit(t,.8),.003,true);
  }
}
export function makeTail(f,p){
  bumper(f);f.feature='';
  p.id='tailgate';
  const yAt=v=>mix(start+.004,ytop,v);
  const main=(t,v,d)=>face((split-gap)*t,yAt(v),d);
  p.sheet('paint',62,40,(u,v)=>main(2*u-1,v,0));
  p.sheet('hide',26,21,(u,v)=>main(2*u-1,v,-.085));
  p.edge('rubber',50,t=>main(t*2-1,0,-.007),.007);
  p.strip('jamb',42,u=>main(2*u-1,0,0),u=>main(2*u-1,0,-.085));
  p.edge('chrome',50,t=>face(-.615+t*1.23,1.013,.014),.01);
  p.edge('piano',38,t=>face(-.5+t,1.001,.008),.005);
  p.box('trim',[-2.206,.815,0],[.026,.22,.41],.012);
  badge(p,face(0,1.077,.014),.048,[-1,.41,0],false);
  for(const s of sides){
    const pad=(x,y,d)=>face(s*.492+x*1.097,1.065+y,d);
    const name=s<0?'GLC 300':'4MATIC';
    stamp(p,'graphite',name,.027,.022,.0025,(x,y)=>pad(x,y-.001,.0025));
    stamp(p,'letter',name,.027,.022,.0022,(x,y)=>pad(x,y,.005));
  }
  plate(p,face(0,.886,.013),-1);
  p.box('rubber',[-2.209,.626,.347],[.023,.063,.151],.011);
  p.box('red',[-2.215,.653,-.361],[.008,.033,.051],.004);
  const glassSplit=v=>split+.225*v-.019*Math.sin(Math.PI*v);
  const pane=(t,v)=>backGlass(t*(glassSplit(v)-gap),v);
  const clear=(t,v)=>{
    const h=.052+.842*v;
    return pane(t*(.938-.065*(1-v)**9-.047*v**9),h);
  };
  p.sheet('glazing',40,24,(u,v)=>clear(2*u-1,v));
  for(const k of [0,1]){
    p.strip('paint',40,t=>pane(2*t-1,k),t=>clear(t*2-1,k));
    p.edge('piano',40,t=>clear(2*t-1,k),.01);
    p.edge('hide',40,t=>offset(pane(t*2-1,k),.031,-.013,0),.034);
  }
  for(const s of sides){
    p.strip('paint',24,v=>pane(s,v),v=>clear(s,v));
    p.edge('piano',25,v=>clear(s,v),.012);
    p.edge('hide',26,v=>offset(pane(s,v),.031,-.012,-s*.012),.029);
    p.strip('jamb',24,v=>main(s,v,0),v=>main(s,v,-.085));
    f.id='unibody';
    f.sheet('paint',26,34,(u,v)=>face(s*mix(split,1,u),mix(start,ytop,v)));
    f.sheet('paint',15,26,(u,v)=>backGlass(s*mix(glassSplit(v),1,u),v));
    f.strip('jamb',32,v=>face(s*split,mix(start,ytop,v)),v=>face(s*split,mix(start,ytop,v),-.135));
    f.strip('hide',28,v=>backGlass(s*glassSplit(v),v),v=>offset(backGlass(s*glassSplit(v),v),.077,-.019,-s*.004));
    f.edge('rubber',30,v=>face(s*split,mix(start,ytop,v),-.014),.009);
    f.edge('rubber',28,v=>offset(backGlass(s*glassSplit(v),v),.015,-.004,0),.01);
    f.edge('hide',30,v=>face(s*split,mix(start,ytop,v),-.137),.027);
    backlight(p,s,false);backlight(f,s,true);
  }
  p.id='blade';p.feature='rearBlade';
  p.edge('trim',28,t=>offset(clear(-.721*t,.057+.006*t),-.014,.004,0),.011);
  p.cyl('rubber',pane(0,.078),offset(pane(0,.078),-.026,0,0),.02);
  // Wing and high-mounted stop lamp travel with the glass, not the roof.
  p.id='tailgate';p.feature='';
  const wing=(u,v,h=0)=>offset(pane(2*u-1,1),-v*.14*(.86+.14*Math.sin(Math.PI*u)),.006+.007*Math.sin(v*Math.PI)-.014*v+h,0);
  p.sheet('paint',36,10,(u,v)=>wing(u,v));p.sheet('trim',36,8,(u,v)=>wing(u,v,-.04));
  p.strip('paint',36,u=>wing(u,1),u=>wing(u,1,-.04));
  for(const i of [0,1])p.strip('paint',10,v=>wing(i,v),v=>wing(i,v,-.04));
  p.edge('rearLed',30,t=>offset(wing(.283+.434*t,1,-.025),-.003,0,0),.007);
  f.id='seal';f.edge('rubber',32,t=>face((2*t-1)*split,start,-.042),.012);
  f.strip('jamb',38,t=>face((2*t-1)*split,start),t=>face((2*t-1)*split,start,-.203));
}
