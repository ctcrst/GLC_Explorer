import {axle,hub,tau,sides,panels} from './coach-shape.mjs';
import {profile,mix,smooth,pts,offset,oval,patch} from './coach-kit.mjs';

// Datums are shared by the outer panels, their returns and the weather strips.
export const arch=.437,sill=.35,frontCut=1.94,rearCut=-2.035;
const rise=profile([[-2.08,1.128],[-1.86,1.177],[-1.3,1.174],[-.32,1.144],[.76,1.114],[.903,1.113],[1.437,1.044],[1.73,.986],[1.94,.926]]);
const base=profile([[-2.1,.866],[-1.79,.921],[-1.52,.925],[-.65,.913],[.4,.912],[1.37,.925],[1.68,.923],[1.94,.898]]);
const inset=profile([[0,.054,-.61],[.077,.017,-.345],[.129,.0006,-.25],[.14,.0009,.36],[.18,.014,.139],[.255,.016,.012],[.42,.013,-.048],[.6,.012]]);
const lower=profile([[.235,.066],[.326,.056,-.167],[.412,.032,-.329],[.511,.005,-.222],[.519,.004,.124],[.615,.015],[.746,.012],[.85,.016]]);
export const belt=x=>rise(x);
export const brow=profile([[-2.1,1.49],[-1.75,1.551],[-1.49,1.585],[-.72,1.608],[-.23,1.595],[.098,1.551],[.67,1.504],[1,1.487]]);
export function side(x,y,s,out=0){
  const dist=Math.hypot(Math.abs(x)-axle,y-hub);
  const d=belt(x)-y;
  const f=smooth(.73,.438,dist);
  const crease=inset(d*(1+.081*x));
  // Fade the rising crease into each arch without bending the sill or the shoulder.
  const slope=.048*x*smooth(1.89,1.21,Math.abs(x));
  const shape=lower(y+slope*smooth(.839,.586,y)*smooth(.297,.467,y))+(crease-.016)*smooth(.64,.839,y);
  const w=base(x)-shape*(1-.58*f)+.0185*f+.006*smooth(.516,.452,dist);
  return [x,y,s*(w+out)];
}
export function glass(x,v,s,out=0){
  const edge=side(x,belt(x),1)[2];
  return [x,mix(belt(x),brow(x),v),s*(mix(edge,.688,v)-.025*v*v+.032*Math.sin(v*Math.PI)+out)];
}
export const apron=v=>.885-.752*v+.013*Math.sin(Math.PI*v)-.035*v**8+.035*v;
export const rearPost=v=>rearCut+.319*v-.035*Math.sin(Math.PI*v);
const doorHead=[v=>-1.305+.162*v-.026*Math.sin(v*Math.PI),v=>-.337-.073*v+.014*Math.sin(v*Math.PI),v=>.764-.699*v+.013*Math.sin(v*Math.PI)];
const backEnd=profile([[.35,-axle+arch],[hub,-axle+arch],[.54,-1.034],[.68,-1.129,-1.02],[.813,-1.23],[1.025,-1.328],[belt(-1.305),-1.305]]);
const bEnd=profile([[sill,-.289],[.7,-.282],[1.144,-.337,-.14]]);
const aEnd=profile([[sill,.739],[.71,.793],[.943,.792],[1.114,.764,-.29]]);
const bottoms=[backEnd,bEnd,aEnd];
const backArcEnd=.68;
function splitX(y){return -axle+Math.sqrt(Math.max(0,arch**2-(Math.max(y,hub)-hub)**2));}
function seam(i,t){
  const end=doorHead[i](0),y=mix(sill,belt(end),t);
  if(i===0&&y<=backArcEnd)return splitX(y);
  return bottoms[i](y);
}
// Side closure below the belt: one ruled panel, returned edges, complete inner trim.
function door(p,fixed,s,i){
  const hole=(u,v,inset=0)=>{
    const l=seam(i,v),r=seam(i+1,v),x=mix(l,r,u);
    return side(x,mix(sill,belt(x),v),s,inset);
  };
  const skin=(u,v,out=0)=>hole(.0015+u*.997,v,out);
  const inside=(u,v)=>skin(u,v,-.066-.013*v);
  p.id='latch';
  p.sheet('paint',34,82,skin);p.sheet('hide',16,22,inside);
  for(const t of [0,1]){
    p.strip('jamb',38,v=>skin(t,v),v=>inside(t,v));
    p.strip('jamb',23,u=>skin(u,t),u=>inside(u,t));
    p.edge('rubber',36,v=>skin(t,v,-.058),.006);
    p.edge('rubber',68,v=>skin(t,v,-.00042),.00135);
  }
  fixed.id='seal';
  fixed.edge('void',42,v=>hole(1,v,-.005),.005);
  fixed.edge('rubber',23,u=>hole(u,0,-.006),.006);
  if(!i)fixed.edge('void',42,v=>hole(0,v,-.005),.005);
  // Inner door insert follows the taper behind the rear wheel opening.
  const lining=(u,v,d)=>skin(.075+.85*u,.16+.692*v,-.082-d);
  p.id='latch';
  p.sheet('leather',18,13,(u,v)=>lining(u,v,.008*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)));
  p.edge('alloy',16,u=>lining(u,1,.001),.005);
  p.edge('wood',19,u=>lining(u,.909,.005),.037);
  p.edge('chrome',22,u=>lining(u,.86,.027),.0038);
  p.edge('hide',26,u=>lining(u,.465+.067*Math.sin(4*u),.033),.046);
  p.edge('leather',25,u=>lining(u,.5+.067*Math.sin(4*u),.049),.036);
  p.edge('alloy',21,u=>lining(.42+.3*u,.72-.16*Math.sin(Math.PI*u),.04),.011);
  p.edge('trim',23,u=>lining(u,.08,.008),.032);
  // Cable release above the fixed grab handle, and the window rocker on
  // the armrest. Keep these with the rigid door, not the sliding glass.
  p.feature='doorRelease';
  const pull=lining(.735,.875,.042);
  p.box('alloy',pull,[.157,.063,.014],.007);
  p.box('piano',offset(pull,0,0,-s*.006),[.149,.057,.012],.006);
  p.edge('chrome',18,t=>offset(pull,.057-.112*t,.002+.013*Math.sin(Math.PI*t),-s*(.018+.011*Math.sin(Math.PI*t))),.009);
  p.cyl('steel',offset(pull,.051,-.018,-s*.015),offset(pull,.051,.017,-s*.015),.01);
  p.feature='doorSwitch';p.id='windowmotor';
  const many=s<0&&i===1,rocker=lining(.703,.585,.063);
  p.box('piano',rocker,[many?.113:.064,.025,.058],.008);
  for(const x of many?[-.022,.022]:[0])for(const z of many?[-.013,.013]:[0]){
    const a=offset(rocker,x,.015,z);
    p.box('trim',a,[.034,.014,.022],.004,[0,0,-.16]);
    p.box('alloy',offset(a,-.014,.007,0),[.004,.003,.019]);
  }
  p.id='latch';p.feature='';
  if(i===1){
    // Seat silhouette on the front door insert.
    const q=lining(.493,.925,.055);
    p.box('smoke',offset(q,0,0,.012*s),[.138,.07,.014],.007);
    p.box('alloy',offset(q,-.038,.001,0),[.018,.041,.011],.005,[0,0,.32]);
    p.box('alloy',offset(q,.009,-.017,0),[.064,.016,.011],.005,[0,0,.075]);
    p.box('alloy',offset(q,-.048,.027,0),[.018,.011,.011],.004);
    for(let k=0;k<3;k++)p.box('graphite',offset(q,.047,.021-.013*k,-.002*s),[.019,.01,.011],.003);
  }
  p.feature='doorAudio';p.id='can';
  const speaker=lining(.81,.25,.012);
  p.cyl('piano',speaker,offset(speaker,0,0,-s*.015),.073,.069,36);
  for(let r=.014;r<.071;r+=.007)p.ring(r>.063?'alloy':'graphite',offset(speaker,0,0,-s*.016),r,.0015,null,36);
  p.feature='';p.id='latch';
  // Recess, handle, lock barrel and soft return shadows, all travel with the panel.
  const x=i?-.147:-1.104, y=belt(x)-.068;
  const h=side(x,y,s);
  p.ball('jamb',offset(h,0,0,-.005*s),[.103,.048,.014]);
  p.ball('void',offset(h,0,0,.006*s),[.082,.019,.009]);
  const handle=u=>side(x-.094+u*.188,y+.004*Math.sin(Math.PI*u),s,.008+.026*Math.sin(u*Math.PI)**.52);
  p.edge('paint',24,handle,.0165,false,14);
  p.edge('chrome',22,u=>offset(handle(u),0,.005,.013*s),.0055);
  p.cyl('graphite',offset(handle(.13),0,0,.014*s),offset(handle(.13),0,0,.016*s),.005);
  p.id='hinge';
  for(const v of [.17,.74]){
    const o=hole(.985,v,-.048);p.cyl('jamb',offset(o,0,-.027,0),offset(o,0,.027,0),.013);
    fixed.box('steel',offset(o,-.012,.007,-.034*s),[.06,.036,.085],.004);
  }
}
// An asymmetric teardrop: a shallow mirror dish and rubber return at the back,
// tapering towards the painted nose. Coordinates follow the left/right hinge.
function mirror(p,s){
  const at=(t,r,d)=>{
    const [z,y]=oval(t*tau,r,r,.632);
    return [.562+d-.021*z+.009*y,1.199+y*(.069+.003*z)-.009*z*z+.008*z,
      s*(.959+.106*z+.012*y+.031*d)];
  };
  p.cyl('piano',[.617,1.143,s*.833],at(.551,.68,.05),.046,.031);
  const surface=(mat,a,b,n=8)=>p.sheet(mat,56,n,(u,v)=>at(u,mix(a[0],b[0],v),mix(a[1],b[1],v)));
  p.sheet('glassMirror',54,8,(u,v)=>at(u,.912*v,.006*v*v));
  surface('rubber',[.895,.006],[.927,-.004]);
  surface('piano',[.927,-.004],[.983,-.004]);
  surface('piano',[.983,-.004],[1.021,.028]);
  const cap=(u,v,add=0)=>at(u,1.015*Math.cos(v*1.57)+add,.025+.119*Math.sin(v*1.57));
  p.sheet('paint',56,18,(u,v)=>cap(u,v));
  p.edge('piano',56,t=>cap(t,0),.003,true);
  p.sheet('piano',26,22,(u,v)=>cap(.518+.455*u,v,.01));
  const lamp=(t,h)=>{
    const v=.039+.643*t;
    return cap(.987+.046*t-.014*t*t+h,v,.008);
  };
  p.edge('graphite',32,u=>lamp(u,0),.008);
  p.edge('dayLed',32,u=>{const [x,y,z]=lamp(u,.003);return [x+.006*u,y,z+s*.006*(1-u*u)];},.004);
  p.ball('piano',at(.78,.915,.068),[.018,.012,.017]);
}
function pane(p,s,i,sliders){
  const quarter=i===-1,front=i===1;
  const left=quarter?rearPost:doorHead[i],right=doorHead[i+1];
  const boundary=(v,k)=>{
    if(k){
      const clearance=front?.035+.011*v+.104*v**12+.044*(1-v)**12:.037;
      return right(v)-clearance;
    }
    return quarter?mix(-1.901,-1.218,v)-.108*Math.sin(Math.PI*v)+.04*v**9:left(v)+(front?.033:.026)+.012*v**12;
  };
  const base=.019,top=front?.933:quarter?.922:.933;
  const point=(u,v,d=0)=>{
    const t=mix(base,top,v);
    return glass(mix(boundary(t,0),boundary(t,1),u),t,s,d);
  };
  p.id=quarter?'pillar-c':'guide-window';
  if(quarter)p.sheet('privacy',22,18,(u,v)=>point(u,v,-.009));
  else{
    const key=(front?'f':'r')+(s<0?'l':'r');
    if(!front){
      p.feature='fixedGlass';
      p.sheet('glazing',6,18,(u,v)=>point(u*.14,v,-.009));
    }
    p.feature='sideGlass';
    const n=22,m=18;
    const moving=(u,v,drop=0)=>{
      // Clip the moving outline to the lower seal. Translate the B-pillar
      // guide along the rail; the raked leading edge follows into the door.
      const t=mix(base,top,v*(1-drop)),old=t+drop*(top-base);
      const l=boundary(t,0),r=boundary(t,1);
      const width=boundary(old,1)-boundary(old,0);
      const x=front?mix(l,l+Math.min(width,r-l),u):mix(r-Math.min(width,r-l)*.86,r,u);
      return glass(x,t,s,-.009);
    };
    const g=patch(n,m,moving),pos=g.attributes.position;
    p.add('glazing',g);p.feature='';
    let last=-1,original,mesh;
    sliders[key]=(value,door)=>{
      if(value===last)return;
      if(!mesh){
        mesh=door.children.find(o=>o.geometry===g);
        original=pos.array.slice();
      }
      last=value;mesh.visible=!front||value<.999;
      const drop=Math.min(.998,value*(front?1:.86));
      if(!drop)pos.array.set(original);
      else{
        // Pen.join translated the coordinates to the hinge's rest origin.
        const [px,py,pz]=panels[key].pivot;
        for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
          const [x,y,z]=moving(i/n,j/m,drop);
          pos.setXYZ(j*(n+1)+i,x-px,y-py,z-pz);
        }
      }
      pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    };
  }
  for(const k of [0,1]){
    const frame=quarter&&!k||front&&k?'paint':'piano';
    const line=v=>glass((k?right:left)(v),v,s);
    const inside=v=>glass(boundary(v,k),v,s);
    p.sheet(frame,8,22,(u,v)=>glass(mix((k?right:left)(v),boundary(v,k),u),v,s));
    p.strip('hide',22,line,v=>offset(line(v),0,0,-.035*s));
    p.strip('hide',22,v=>offset(line(v),0,0,-.035*s),v=>offset(inside(v),0,0,-.018*s));
    p.edge('rubber',24,v=>point(k,v,-.005),.0085);
    if((!quarter||k)&&frame!=='paint')p.edge('void',22,v=>offset(line(v),0,0,-s*.003),.004);
    if(frame==='paint')p.edge('chrome',24,v=>point(k,v,.002),.0058);
  }
  for(const k of [0,1]){
    const t=k?top:base;
    p.sheet('paint',28,4,(u,v)=>{
      const h=mix(k,t,v);return glass(mix(boundary(h,0),boundary(h,1),u),h,s);
    });
    p.edge('rubber',28,u=>point(u,k,-.006),.01);
    p.edge('chrome',32,u=>point(u,k,.002),k?.007:.009);
    p.edge('hide',28,u=>point(u,k,-.022),.014);
  }
  if(i===0)p.edge('piano',20,v=>point(.14,v,0),.007);
  if(front){
    // Triangle at the mirror foot.
    p.sheet('piano',9,8,(u,v)=>point(1-u*(1-v)*.161,v*.308,.001));
    p.feature=s<0?'mirrorL':'mirrorR';mirror(p,s);p.feature='';
  }
}
function fenders(p,s){
  p.id='unibody';
  const edge=(x,u)=>side(x,mix(sill,belt(x),u),s);
  const middle=(u,v)=>edge(mix(seam(2,v),axle-arch,u),v);
  p.sheet('paint',14,52,middle);
  for(const sign of sides){
    const center=sign*axle;
    const x0=sign<0?rearCut:axle+arch,x1=sign<0?-axle-arch:frontCut;
    p.sheet('paint',12,48,(u,v)=>edge(mix(x0,x1,u),v));
    const tailAngle=Math.asin((backArcEnd-hub)/arch);
    const arc=t=>mix(Math.PI,sign<0?tailAngle:0,t);
    const lip=(angle,r=arch,dy=0,d=0)=>side(center+r*Math.cos(angle),hub+r*Math.sin(angle)+dy,s,d);
    // The back door shares the leading portion of the rear wheel arch.
    const crop=(v,x)=>{
      if(sign>0)return x;
      const l=(x+axle+arch)/(arch*(1+Math.cos(tailAngle)));
      const max=backEnd(mix(backArcEnd,belt(-1.305),v));
      return x+(max+axle-arch*Math.cos(tailAngle))*l;
    };
    p.sheet('paint',88,48,(u,v)=>{
      const a=arc(u),x=crop(v,center+arch*Math.cos(a));
      return side(x,mix(hub+arch*Math.sin(a),belt(x),v),s);
    });
    // Black lip with two moulded ridges and an opaque arch liner.
    const archP=(u,v)=>lip(Math.PI*u,.406+.031*v,0,.004*Math.sin(Math.PI*v)+.001);
    p.sheet('rubber',66,4,archP);
    p.edge('trim',64,u=>archP(u,.9),.003);
    p.edge('void',60,u=>archP(u,0),.006);
    p.strip('void',60,t=>archP(t,0),t=>[center+.406*Math.cos(Math.PI*t),hub+.406*Math.sin(Math.PI*t),s*.603]);
    p.sheet('void',52,1,(u,v)=>[center+.406*Math.cos(Math.PI*u),hub+v*.406*Math.sin(Math.PI*u),s*.603]);
    for(const k of sides){
      const a=k>0?0:Math.PI;
      const at=(t,v)=>lip(a,.406+v*.031,-t*(hub-.252),.003+.013*t*t);
      p.sheet('rubber',4,1,(u,v)=>at(v,u));
      p.strip('void',4,v=>at(v,0),v=>[center+k*.406,mix(hub,.252,v),s*.603]);
      // Lower splash guard returns inboard, behind the corner of the bumper.
      p.strip('rubber',5,t=>at(1,t),t=>[center+k*(.406+.031*t),.234,s*.611]);
    }
    p.strip('void',12,u=>[center+.406*(u*2-1),hub,s*.603],u=>[center+.406*(u*2-1),.247,s*.603]);
    // Continue the painted and black lower returns to the bumper corners.
    const corner=(u,y)=>{
      const x=mix(x0,x1,u),d=sign>0?.018*smooth(.35,.25,y):0;
      return side(x,y,s,d+.004*Math.sin(u*Math.PI)*smooth(.35,.27,y));
    };
    p.sheet(sign<0?'rubber':'paint',14,8,(u,v)=>corner(u,mix(sign<0?.244:.281,sill,v)));
    if(sign>0)p.sheet('rubber',14,6,(u,v)=>{
      const y=mix(.233,.291,v);return offset(corner(u,y),0,0,s*.005);
    });
    else p.sheet('rubber',14,8,(u,v)=>offset(corner(u,mix(sill,.444-.086*u,v)),0,0,s*.005));
  }
  p.id='sill';
  p.box('rubber',[0,.299,s*.823],[2.01,.101,.148],.023);
  p.box('steel',[0,.29,s*.924],[2.008,.034,.094],.016);
  p.box('chrome',[0,.284,s*.955],[1.97,.01,.034],.005);
  for(let j=-19;j<=19;j++)for(const h of [0,1])p.box('rubber',[.049*j+h*.017,.307,s*(.915+.029*h)],[.027,.003,.013]);
  p.id='unibody';
  const a=f=>glass(apron(f),f,s),r=f=>glass(rearPost(f),f,s);
  p.strip('paint',28,a,v=>glass(doorHead[2](v),v,s));
  p.edge('paint',24,v=>offset(a(v),0,0,-s*.015),.016);
  p.edge('hide',24,v=>offset(a(v),0,0,-s*.038),.029);
  p.edge('hide',24,v=>offset(r(v),.018,0,-s*.061),.043);
  // Fixed pillars and weatherstrips remain on the body when all four doors leave.
  for(const i of [0,1,2]){
    const l=pts(18,v=>side(seam(i,v),mix(sill,belt(seam(i,v)),v),s,-.102));
    const t=pts(16,v=>glass(doorHead[i](v),v,s,-.055));
    const path=l.concat(t);p.id=['pillar-c','pillar-b','pillar-a'][i];
    p.tube('hide',path,i===2?.044:.049);
    for(const k of sides)p.tube('rubber',path.map(pt=>offset(pt,.035*k,0,.024*s)),.009);
  }
  p.id='seal';p.edge('hide',54,u=>offset(glass(mix(-1.716,.133,u),1,s,-.044),0,-.032,0),.033);
  // Filler flap on the vehicle's right.
  if(s===1){
    p.feature='flap';p.id='tank';p.edge('jamb',44,t=>{const [x,y]=oval(t*tau,.105,.087,.43);return side(-1.53+x,1.003+y,s,.0006);},.002,true);p.feature='';
  }
}
export function makeSides(fixed,pens,sliders){
  for(const s of sides){
    fenders(fixed,s);pane(fixed,s,-1);
    for(const i of [0,1]){
      const p=pens[(i?'f':'r')+(s<0?'l':'r')];
      door(p,fixed,s,i);pane(p,s,i,sliders);
    }
  }
}
