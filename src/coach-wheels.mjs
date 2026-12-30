import * as T from 'three';
import {axle,hub,track,tau,sides} from './coach-shape.mjs';
import {Pen,group,mix,badge,offset} from './coach-kit.mjs';
import {stamp} from './coach-letters.mjs';
import {vehicle} from './vehicle.mjs';
import {mountingFace,lugAngle} from './wheel-end.mjs';

const polar=(a,r,d=0)=>[Math.cos(a)*r,Math.sin(a)*r,d];
function lathe(p,mat,section,n=88){
  p.sheet(mat,n,section.length-1,(u,v)=>{
    const [r,z]=section[Math.round(v*(section.length-1))];
    return polar(u*tau,r,z);
  });
}
function shoe(p){
  p.id='sidewall';
  // Cross section through bead, bulge and the start of the contact band.
  for(const s of sides){
    lathe(p,'tyre',[[.251,.098],[.265,.111],[.275,.119],[.29,.124],[.312,.1275],[.332,.126],[.35,.121],[.362,.114],[.366,.106],[hub,.094]].map(([a,b])=>[a,s*b]),104);
    for(const [r,z] of [[.269,.114],[.293,.125],[.326,.1266],[.35,.121]])p.ring('rubber',[0,0,s*z],r,.0013,null,86);
  }
  const [width,aspect,inches]=vehicle.tyre;
  stamp(p,'emboss',`${width}/${aspect} R${inches}`,.019,.016,.0013,(x,y)=>
    polar(Math.PI/2-x/.31,.311+y,.1276-.12*Math.abs(y)));
  for(const a of [-.44,.44])for(let j=0;j<9;j++){
    const t=Math.PI/2+a*(1+j*.051);
    p.strip('emboss',2,u=>polar(t+.011*u,.299,.1259),u=>polar(t+.011*u+.022,.322,.1272));
  }
  p.id='tread';
  const grooves=[[-.094,-.061],[-.052,-.023],[-.015,.015],[.023,.052],[.061,.094]];
  lathe(p,'void',[[hub-.007,-.104],[hub-.007,.104]]);
  for(const [a,b] of grooves)lathe(p,'tyre',[[hub-.007,a-.002],[hub,a],[hub,b],[hub-.007,b+.002]],96);
  // Fine chevron cuts follow each shoulder. The outer knurl wraps onto the sidewall.
  for(const s of sides)for(let j=0;j<76;j++){
    const theta=(j+s*.18)*tau/76;
    p.sheet('void',5,1,(t,k)=>{
      const r=hub+.0004-.0136*t**2.82;
      const h=(k-.5)*(.011+.005*t);
      return polar(theta+h+.031*t,r,s*(.068+.051*t));
    });
    if(j%2===0)p.strip('rubber',4,u=>polar(theta+u*.048,.335,.1256*s),u=>polar(theta+.012+u*.048,.343,.1237*s));
  }
}
function alloy(p){
  p.id='rim';
  lathe(p,'barrel',[[.227,-.104],[.238,-.111],[.26,-.111],[.26,.109],[.243,.112],[.235,.103],[.229,.09],[.222,.063],[.224,0],[.227,-.104]]);
  lathe(p,'alloy',[[.235,.109],[.239,.116],[.254,.117],[.258,.112],[.259,.095]]);
  p.ring('chrome',[0,0,.117],.253,.0027,null,88);
  p.ring('smoke',[0,0,.115],.239,.004,null,88);
  p.id='spokes';
  p.add('alloy',mountingFace(.069,.028,.04),[0,0,.075]);
  lathe(p,'alloy',[[.062,.094],[.068,.099],[.073,.101],[.077,.097],[.068,.065]],72);
  for(let i=0;i<5;i++){
    const a=lugAngle(i)+Math.PI/5;
    for(const s of sides){
      // Diamond-cut faces and deep painted returns share the same boundary.
      // A silver decal over the whole blade would flicker at grazing angles.
      const blade=(u,v,h=0)=>{
        const r=.058+.184*u,center=.147+.143*u-.039*u*u,width=(.0081+.0298*u+.006*u**4)/r;
        const theta=a+s*(center+v*width),z=.095+.021*Math.sin(u*2.05)+.002*u+.0017*v-.0018*v*v;
        return polar(theta,r,z+h);
      };
      const lip=u=>-.56+.03*u;
      const back=(u,v)=>blade(u,v,-.026-.006*u);
      const face=(u,v,h)=>blade(u,mix(lip(u),.91,v),h);
      p.sheet('graphite',22,4,(u,v)=>back(u,v*2-1));
      p.strip('smoke',22,u=>back(u,1),u=>blade(u,1,-.002));
      p.strip('graphite',22,u=>back(u,-1),u=>blade(u,-1,-.01));
      p.strip('piano',22,u=>blade(u,-1,-.01),u=>blade(u,lip(u)-.095,-.005));
      p.strip('smoke',22,u=>blade(u,lip(u)-.095,-.005),u=>face(u,0));
      p.sheet('machined',22,5,(u,v)=>face(u,v));
      p.strip('chrome',22,u=>face(u,1),u=>blade(u,1,-.002));
    }
    p.id='bolts';p.feature='bolt'+i;
    const bolt=d=>polar(lugAngle(i),.051,d);
    p.cyl('steel',bolt(.026),bolt(.096),.0057,.0057,18);
    p.edge('steel',106,t=>{
      const [x,y,z]=bolt(.026+.028*t);
      return [x+.00574*Math.cos(14*t*tau),y+.00574*Math.sin(14*t*tau),z];
    },.00061,false,4);
    p.cyl('smoke',bolt(.095),bolt(.097),.0118,.0115,19);
    p.cyl('machined',bolt(.097),bolt(.103),.0092,.0083,6);
    p.cyl('steel',bolt(.103),bolt(.1036),.0067,.0059,14);p.id='spokes';p.feature='';
  }
  p.id='valve';
  p.cyl('rubber',polar(.027,.213,.101),polar(.027,.235,.11),.0055);
  p.cyl('steel',polar(.027,.213,.101),polar(.027,.206,.098),.004);
  p.cyl('piano',polar(.027,.206,.098),polar(.027,.199,.095),.005,.005,10);
  p.id='rim';
  p.feature='hubCap';badge(p,[0,0,.099],.031,[0,0,1]);
}
function brake(p,front){
  const r=front?.169:.154;
  p.id='disc';
  // Adjacent, coplanar bands meet at the same sampled radii. Neither raised
  // grooves nor a second face over the first (which flickers at grazing angles).
  for(const s of sides){
    const z=discFace(s);
    lathe(p,'steel',[[.094,z],[.083,z],[.083,z-s*.008],[r-.001,z-s*.008],[r,z-s*.007],[r,z-s*.001],[r-.001,z],[r-.004,z]],96);
    for(let j=0;j<13;j++){
      const a=mix(.094,r-.004,j/13),b=mix(.094,r-.004,(j+.79+.15*Math.sin(2*j))/13);
      lathe(p,'friction',[[a,z],[b,z]],96);
      lathe(p,'steel',[[b,z],[mix(.094,r-.004,(j+1)/13),z]],96);
    }
  }
  // Open passages between the two swept rings, not a solid drum with fins.
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    p.box('steel',polar(a,(r+.086)/2,.015),[r-.088,.003,.016],0,[0,0,a-.12]);
  }
  for(const q of [.091,r-.003])p.ring('graphite',[0,0,.03068],q,.00034,null,80);
  p.id='hub';
  lathe(p,'graphite',[[.025,-.058],[.035,-.058],[.041,-.025],[.041,.045],[.032,.045],[.027,.053],[.025,.05],[.025,-.058]],56);
  p.add('graphite',mountingFace(.072,.026,.011),[0,0,.0495]);
  lathe(p,'steel',[[.071,.055],[.075,.054],[.089,.03],[.089,0],[.083,0],[.083,.028],[.071,.045]],80);
  p.ring('alloy',[0,0,.055],.071,.001,null,80);
  p.ring('steel',[0,0,.055],.031,.0016,null,80);
  p.strip('index',12,t=>polar(.821+.149*t,.036,.05532),t=>polar(.821+.149*t,.07,.05532));
  p.strip('index',12,t=>polar(.821+.149*t,.075,.0545),t=>polar(.821+.149*t,.0895,.03));
  for(let i=0;i<5;i++){
    p.ring('steel',polar(lugAngle(i),.051,.0546),.008,.0013,null,22);
  }
}
function clamp(p,front){
  const r=front?.169:.154;
  const shoe=(t,d,z)=>polar((front?Math.PI:0)+.055+.516*t,d,z);
  p.id='caliper';
  const side=(u,d,z)=>shoe(u*2-1,r+d-.009*(2*u-1)**8,z);
  for(const z of [-.033,.063]){
    p.strip('alloy',26,u=>side(u,-.05,z),u=>side(u,.023,z));
    p.edge('steel',26,u=>side(u,-.05,z),.003);
    p.edge('steel',26,u=>side(u,.022,z),.004);
    for(const t of [-.53,.53])p.cyl('steel',shoe(t,r-.022,z),shoe(t,r-.022,z+.005),.016,.015,14);
  }
  for(const j of [0,.74])p.strip('graphite',12,u=>side(j+.26*u,.023,-.033),u=>side(j+.26*u,.023,.063));
  p.box('smoke',[front?-r+.012:r-.012,0,.064],[.031,.091,.005],.002);
  for(let j=-1;j<=1;j++)p.box('chrome',[front?-r+.012:r-.012,.014*j,.067],[.021,.004,.002],0,[0,0,.24]);
}

// Face of the lining is local z=0. Positive distance from either side of
// the disc opens the running clearance; the carrier stays on the upright.
export const discFace=s=>.015+s*.016;
function makePads(caliper,m,front){
  const r=front?.169:.154,angle=front?Math.PI:0;
  const frame=new Pen(caliper,m,'caliper');
  const at=(t,d,z)=>polar(angle+.055+t,r+d,z);
  for(const s of sides){
    const z=discFace(s)+s*.029;
    frame.strip('graphite',32,u=>at(.932*u-.466,-.052,z),u=>at(.932*u-.466,.015,z));
    frame.edge('steel',22,u=>at(.932*u-.466,.011,z),.003);
    for(const a of [-.197,.197]){
      frame.cyl('graphite',at(a,-.03,z),at(a,-.03,z-s*.009),.022,.021);
      frame.ring('steel',at(a,-.03,z-s*.009),.019,.0018);
      frame.cyl('steel',at(a,-.03,z),at(a,-.03,z+s*.0025),.020,.018,32);
      frame.ring('alloy',at(a,-.03,z+s*.0025),.0165,.0011);
      frame.cyl('graphite',at(a,-.03,z+s*.0025),at(a,-.03,z+s*.003),.013,.013,24);
      frame.cyl('alloy',at(a,-.03,z+s*.003),at(a,-.03,z+s*.005),.007,.006,6);
    }
  }
  for(const a of [-.464,.464]){
    frame.cyl('steel',at(a,.011,-.031),at(a,.011,.061),.007);
    for(const z of [-.033,.063])frame.cyl('alloy',at(a,.011,z-.005),at(a,.011,z+.005),.009,.009,6);
  }
  frame.join();
  return sides.map(s=>{
    const part=group(caliper,s<0?'内侧制动片':'外侧制动片');
    part.position.z=discFace(s)+s*.00045;
    const p=new Pen(part,m,'pads');
    function arc(mat,a,b,inner,outer,lo,hi){
      const pt=(t,u,v)=>at(mix(a,b,t),mix(inner,outer,u),s*mix(lo,hi,v));
      for(const i of [0,1]){
        p.strip(mat,26,t=>pt(t,i,0),t=>pt(t,i,1));
        p.strip(mat,26,t=>pt(t,0,i),t=>pt(t,1,i));
        p.strip(mat,1,t=>pt(i,0,t),t=>pt(i,1,t));
      }
    }
    for(const j of [-.409,.012])arc('copper',j,j+.397,-.055,-.005,0,.009);
    arc('teal',-.435,.435,-.059,-.002,.009,.013);
    p.id='caliper';
    for(const a of [-.197,.197])p.cyl('chrome',at(a,-.03,s*.013),at(a,-.03,s*.021),.0175,.0175,28);
    p.join();return part;
  });
}
export function makeWheels(root,materials){
  // Common geometry is shared, not copied at each corner. A mirror lives below
  // the spin joint so all four rolling directions agree in body coordinates.
  const stations=[];
  const component=(name,draw)=>{
    const g=new T.Group();g.name=name;
    const p=new Pen(g,materials);draw(p);p.join();return g;
  };
  const tire=component('轮胎',shoe),rim=component('轮圈',alloy);
  for(const [i,x] of [axle,-axle].entries()){
    const disk=component('通风盘与轮毂',p=>brake(p,!i)),bracket=component('制动钳',p=>clamp(p,!i));
    for(const s of sides){
      const name=(s<0?'左':'右')+(i?'后':'前'),base=group(root,name+'轮端');
      base.position.set(x,hub,s*track[i]);
      const spin=group(base,'滚动'),wheel=group(spin,'车轮'),rubber=tire.clone(),alloy=rim.clone();
      wheel.add(rubber,alloy);
      const caliper=group(base,'制动钳总成'),shell=bracket.clone(),rotor=disk.clone();
      caliper.add(shell);const pads=makePads(caliper,materials,!i);
      spin.add(rotor);base.add(caliper);wheel.scale.z=rotor.scale.z=caliper.scale.z=s;
      stations.push({base,spin,wheel,caliper,pads,shell,rotor,rubber,alloy,s,front:!i});
    }
  }
  return stations;
}
