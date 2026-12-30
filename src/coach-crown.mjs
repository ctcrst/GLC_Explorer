import {CylinderGeometry,Mesh,Vector3} from 'three';
import {sides,tau} from './coach-shape.mjs';
import {glass,apron,brow,rearPost} from './coach-sides.mjs';
import {mix,offset,oval,smooth,V} from './coach-kit.mjs';

// Both windscreens and the roof end on the same rails as the door frames.
export function screen(t,v){
  const [x,y,w]=glass(apron(v),v,1),k=1-t*t;
  return [x+k*(.114-.049*v+.028*Math.sin(Math.PI*v)),y+k*(.043+.028*v),w*t];
}
export function backGlass(t,v){
  const [x,y,w]=glass(rearPost(v),v,1),k=1-t*t;
  return [x-k*(.173-.133*v+.03*Math.sin(Math.PI*v)),y+k*(.01+.044*v),w*t];
}
function crown(t,u){
  const k=1-t*t,x=mix(rearPost(1),apron(1),u);
  return [x+k*mix(-.04,.065,u),brow(x)+k*mix(.054,.071,u)-.03*k*Math.sin(u*Math.PI),t*.663];
}
export function makeCrown(p){
  p.id='pillar-a';
  p.feature='windscreen';p.sheet('windshield',38,18,(u,v)=>screen(2*u-1,v));
  for(const s of sides){
    p.sheet('void',3,28,(u,v)=>offset(screen(s*(1-(.032+.008*v)*u),v),.0015,.0015,0));
    p.edge('rubber',28,v=>screen(s,v),.009);
    p.edge('paint',28,v=>offset(screen(s,v),0,0,s*.001),.005);
  }
  for(const i of [0,1]){
    p.sheet('piano',68,6,(u,v)=>offset(screen(u*2-1,mix(i,i?.95:.114-.024*(u*2-1)**2,v)),.00014,.00026,0));
    p.edge('rubber',42,u=>screen(u*2-1,i),.006);
  }
  // Ceramic margin around the interior mirror mount. Follow the curved screen
  // rather than using a flat black square that protrudes at certain angles.
  const border=(u,v,d=.00029)=>offset(screen(u,v),d*.5,d,0);
  p.sheet('frit',36,10,(u,v)=>{
    const z=2*u-1,h=mix(.815+.021*z**6,.961,v);
    return border(z*(.125+.081*v+.01*v**5),h);
  });
  for(const s of sides){
    const disc=(t,r,d)=>border(s*.043+.023*r*Math.cos(t*tau),.874+.015*r*Math.sin(t*tau),d);
    p.sheet('smoke',24,3,(u,v)=>disc(u,v,.0026));
    p.sheet('projector',24,4,(u,v)=>disc(u,.73*v,.0032-.0004*v*v));
  }
  p.feature='innerMirror';p.id='unibody';
  p.box('trim',[.258,1.526,0],[.246,.069,.151],.024,[0,0,-.46]);
  p.cyl('hide',[.252,1.49,0],[.189,1.407,0],.018);
  p.box('hide',[.174,1.414,0],[.044,.083,.252],.026,[0,-.13,0]);
  p.box('glassMirror',[.151,1.414,-.002],[.005,.066,.227],.003,[0,-.13,0]);
  p.feature='';
  const roof=(t,u,h=0)=>offset(crown(t,u),0,h,0);
  // Cut the headliner as well as the outer skin. With the glass retracted
  // a ray from above must first reach the seats, not another solid roof.
  for(const [a,b,l,r,n,m] of [[0,.162,-1,1,38,9],[.162,.979,-1,-.795,7,32],[.162,.979,.795,1,7,32],[.979,1,-1,1,38,4]]){
    for(const [finish,h] of [['paint',0],['hide',-.038]]){
      p.sheet(finish,n,m,(u,v)=>roof(mix(l,r,u),mix(a,b,v),h));
    }
  }
  for(const k of [.162,.979])p.strip('hide',32,t=>roof(.795*(2*t-1),k),t=>roof(.795*(2*t-1),k,-.038));
  p.strip('hide',36,u=>roof(u*2-1,0),u=>roof(u*2-1,0,-.045));
  for(const s of sides){
    p.edge('paint',42,u=>roof(s*.993,u,-.009),.012);
    p.edge('trim',40,u=>roof(s*.888,u,.003),.013);
    const rail=(u,v)=>{
      const f=Math.min(1,u*10,(1-u)*9);
      return offset(roof(s*(.896-.013*Math.sin(Math.PI*u)),.037+.94*u),0,mix(.003,.009+.023*f,v),-s*.007*v);
    };
    p.feature='roofBars';
    p.strip('alloy',48,t=>rail(t,0),t=>rail(t,1));
    p.edge('chrome',48,u=>rail(u,1),.012);
    p.edge('alloy',48,u=>rail(u,0),.012);
    p.feature='';p.edge('rubber',38,u=>roof(.837*s,u,.001),.003);
  }
  p.id='sunroof';p.feature='roofGlass';
  const pane=(t,u,h=.003)=>roof(.81*t,u,h);
  p.sheet('panorama',36,19,(u,v)=>pane(u*2-1,mix(.161,.555,v)));
  for(const q of [.162,.555])p.edge('rubber',32,u=>pane(2*u-1,q,.004),.004);
  for(const s of sides)p.edge('trim',24,u=>pane(s,mix(.162,.555,u)),.004);
  p.feature='roofPanel';
  p.sheet('panorama',36,22,(u,v)=>pane(u*2-1,mix(.557,.984,v),.005));
  for(const q of [.557,.984]){
    p.edge('rubber',32,u=>pane(2*u-1,q,.002),.0045);
    p.strip('piano',38,t=>pane(2*t-1,q,.003),t=>pane(2*t-1,q,-.009));
  }
  for(const s of sides){
    p.edge('trim',26,u=>pane(s,mix(.557,.984,u),.002),.004);
    p.strip('piano',24,t=>pane(s,mix(.557,.984,t),.005),t=>pane(s,mix(.557,.984,t),-.009));
  }
  p.feature='roofTrack';
  for(const s of sides){
    p.strip('hide',38,t=>roof(s*.795,mix(.161,.98,t)),t=>roof(s*.79,mix(.161,.98,t),-.039));
    p.strip('trim',38,t=>roof(s*.794,mix(.161,.98,t),-.035),t=>roof(s*.742,mix(.161,.98,t),-.035));
    p.edge('steel',36,t=>roof(s*.777,mix(.166,.971,t),-.031),.003);
  }
  p.edge('hide',36,t=>pane(2*t-1,.555,-.019),.016);
  p.feature='';
  // Fin antenna, aft of the dark glass panel.
  p.id='unibody';
  const foot=roof(0,.086);
  p.sheet('paint',30,9,(u,v)=>{
    const [x,z]=oval(tau*u,.089*(1-v),.032*(1-v),.77);
    return offset(foot,x-.058*v,.049*v-.008,z);
  });
}

// X253 manual, sliding roof: raise, slide, close. Pivot, stroke and link
// lengths below are illustrative, not measurements for a service procedure.
export function roofSlide(fixed,m){
  const front=fixed.children.filter(o=>o.userData.feature==='roofPanel');
  const hinge=V(crown(0,.984)),lift=new Vector3(),ax=new Vector3(0,1,0);
  const links=[],len=.132;
  const arm=new CylinderGeometry(.006,.007,len,9);
  for(const s of sides)for(const u of [.6,.882]){
    const body=new Mesh(arm,m.graphite);
    body.userData={part:'sunroof',finish:'graphite',feature:'roofTrack'};
    body.name='天窗举升臂';fixed.add(body);
    links.push({body,anchor:V(offset(crown(.777*s,u),0,-.007,0))});
  }
  let last=-1;
  return value=>{
    if(last===value)return;
    last=value;
    const tilt=smooth(0,.25,value),slide=smooth(.25,1,value);
    const angle=-.069*tilt+.032*slide;
    lift.copy(hinge).applyAxisAngle(new Vector3(0,0,1),angle).negate().add(hinge);
    lift.x-=.645*slide;lift.y+=.004*tilt+.067*smooth(.25,.82,value);
    for(const mesh of front){mesh.rotation.z=angle;mesh.position.copy(lift);}
    // Each rigid arm ends on a sliding shoe. Solve its foot on the curved
    // rail instead of scaling a rod that should have constant length.
    for(const {body,anchor} of links){
      const a=anchor.clone().applyQuaternion(front[0].quaternion).add(lift);
      let lo=.16,hi=.977,b;
      for(let j=0;j<22;j++){
        const u=(lo+hi)/2;b=V(offset(crown(a.z/.663,u),0,-.03,0));
        if(b.x<a.x||a.distanceTo(b)<len)lo=u;else hi=u;
      }
      body.position.copy(a).lerp(b,.5);
      body.quaternion.setFromUnitVectors(ax,b.sub(a).normalize());
    }
  };
}
