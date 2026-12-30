// Rigid teaching cutaways, +Z toward the observer. Dimensions are examples.
// Each joint owns its meshes in both the operating view and the parts tray.
import {Float32BufferAttribute} from 'three';
import {Pen,group,mix,mid} from './coach-kit.mjs';
import {tau,limit} from './coach-shape.mjs';
import {windowLift as lift,windowAt,tailAt,spindle,wiperAt,wiperLink as w} from './closures.mjs';

import {cutaway} from './coach-cutaway.mjs';
const disk=(p,m,x,y,z,h,r,n=32)=>p.cyl(m,[x,y,z],[x,y,z+h],r,r,n);
function bolt(p,x,y,z,r=.006){
  disk(p,'steel',x,y,z,.002,r*1.24);disk(p,'machined',x,y,z+.002,.004,r,6);
  disk(p,'graphite',x,y,z+.006,.0002,r*.51,6);
}
function cubic(a,b,c,d){
  return t=>mid(mid(mid(a,b,t),mid(b,c,t),t),mid(mid(b,c,t),mid(c,d,t),t),t);
}
// Two eyelets have different depths because the crossed runs are not
// coplanar. Keep one circular bore at the cable centre in each eyelet;
// project rays to the outside rectangle, sampling all four corners too.
function eyelet(p,z){
  const angles=Array.from({length:49},(_,i)=>i*tau/48);
  for(const x of [-.011,.011])for(const h of [-.029-z,.007])angles.push((Math.atan2(h,x)+tau)%tau);
  angles.sort((a,b)=>a-b);
  const n=angles.length-1,point=(u,v,k)=>{
    const t=angles[Math.round(u*n)],x=Math.cos(t),h=Math.sin(t);
    const outside=Math.min(.011/Math.abs(x),(h>0?.007:z+.029)/Math.abs(h));
    const r=mix(.00308,outside,k);
    return [r*x,mix(-.017,.017,v),z+r*h];
  };
  for(const s of [0,1]){
    p.sheet('amber',n,1,(u,v)=>point(u,v,s));
    p.sheet('amber',n,1,(u,k)=>point(u,s,k));
  }
  bolt(p,0,0,z+.007,.007);
}
function regulatorCable(p){
  const {span:x,halfHeight:y,roller:r,radius}=lift,b=y+r,z=.022;
  for(const s of [-1,1]){
    p.cyl('honey',[s*(x+r),-y,-s*z],[s*(x+r),y,-s*z],.003);
    for(const end of [-1,1])p.edge('honey',24,t=>[
      s*(x+r*Math.cos(t*tau/4)),end*(y+r*Math.sin(t*tau/4)),-s*z],.003);
  }
  // The two diagonals run in different planes. All four outer tangencies
  // meet the pulleys horizontally. Keep the wound turns on the drum visible.
  const tangent=radius-.1;
  for(const f of [cubic([-x,b,z],[.011,b,z],[.029,-b,-z],[x,-b,-z]),
    cubic([x,b,-z],[.067,b,-z],[tangent,.234,-z],[tangent,0,-z]),
    cubic([tangent,0,z],[tangent,-.177,z],[-.045,-b,z],[-x,-b,z])]){
    p.edge('honey',64,f,.003);
    p.edge('trim',54,t=>f(.12+t*.76),.0057);
    for(const t of [.12,.88])p.cyl('alloy',f(t-.018),f(t+.018),.0075);
  }
  p.edge('copper',280,t=>[-.1+radius*Math.cos(5*tau*t),-radius*Math.sin(5*tau*t),mix(-z,z,t)],.0029);
}
function roller(p){
  disk(p,'graphite',0,0,-.008,.016,lift.roller-.00322,64);
  for(const z of [-.009,.004])disk(p,'polymer',0,0,z,.005,.028,48);
  disk(p,'teal',0,0,.009,.002,.022);p.ring('alloy',[0,0,.011],.016,.001);
  p.box('amber',[.017,0,.012],[.015,.004,.002],.0007);bolt(p,0,0,.011,.008);
}
export function createLifter(parent,materials){
  const a=cutaway(parent,materials,'双轨拉索升降器'),{span:x,halfHeight:y,roller:r}=lift;
  a.add('pane','侧窗玻璃','guide-window',[0,0,-.101],[0,.159,-.795],
    '两处夹座共同托住玻璃下沿，左右移动量一致，窗面才不会歪斜。',p=>{
      const profile=(u,v)=>[mix(-.349+.012*v,.476-.216*v**1.7,u),.421*v-.01-.022*u**4*v,.004*u*(1-u)];
      p.sheet('lens',32,16,profile);
      for(const s of [0,1]){
        p.edge('steel',32,t=>profile(t,s),.0027);p.edge('steel',24,t=>profile(s,t),.0027);
      }
      p.edge('frit',28,t=>profile(t,.976),.004);
      for(const s of [-1,1])p.box('rubber',[s*(x+r),.001,0],[.079,.024,.008],.003);
    });
  for(const s of [-1,1]){
    const k=s<0?'L':'R',side=s<0?'左':'右',z=-s*.022,u=s*(x+r);
    a.add('rail'+k,side+'导轨','guide-window',[u,0,-.061],[s*.036,0,-.536],
      '冲压导轨约束滑块的侧移和转动，端部的轴座支承导向轮。',p=>{
        p.box('graphite',[0,0,0],[.049,.579,.008],.003);
        for(const f of [-1,1]){
          p.box('steel',[f*.019,0,.009],[.007,.565,.014],.002);
          p.box('alloy',[f*.018,0,.015],[.011,.562,.002],.0007);
          p.box('teal',[-s*.014,f*y,.012],[.066,.046,.015],.007);
          disk(p,'steel',-s*r,f*y,.018,z+.033,.009);bolt(p,s*.007,f*(y+.017),.019);
        }
        for(let j=-3;j<=3;j++)p.box('trim',[0,j*.068,.004],[.013,.031,.001],.001);
      });
    for(const sign of [-1,1])a.add((sign>0?'upper':'lower')+k,side+(sign>0?'上':'下')+'导向轮','regulator-door',
      [s*x,sign*y,z],[s*.103,sign*.127,.248],
      '导向轮以轮缘凹槽约束拉索，改变拉力方向。琥珀色短线标出同一处轮缘。',roller);
    a.add('slide'+k,side+'滑块与夹座','guide-window',[u,0,0],[s*.095,-.047,.692],
      '夹座压住玻璃垫块，滑块扣在导轨上；外侧直索通过固定端头带着滑块走。',p=>{
        p.box('teal',[0,0,-.036],[.082,.046,.014],.006);
        for(const f of [-1,1]){
          p.box('teal',[f*.033,0,-.068],[.014,.045,.057],.004);
          p.box('polymer',[f*.0262,0,-.047],[.0045,.042,.012],.001);
          bolt(p,f*.028,0,-.027,.006);
        }
        p.box('steel',[0,0,-.092],[.076,.03,.008],.002);
        eyelet(p,z);
      });
  }
  a.add('cable','拉索与护套','regulator-door',[0,0,0],[0,0,0],
    '黑色护套固定，金色内索在里面滑动。交叉的两段一前一后经过，不在交点连接。卷筒上的五圈只表示缠绕路径。',regulatorCable);
  a.add('drum','收放卷筒','regulator-door',[-.1,0,0],[.035,.096,.527],
    '减速输出带动卷筒转动。索在一端收进、另一端放出。忽略打滑时，收索长度为节圆半径乘转角（弧度）。',p=>{
      disk(p,'graphite',0,0,-.028,.056,.039,64);
      for(const z of [-.032,.028])disk(p,'steel',0,0,z,.004,.047,64);
      disk(p,'teal',0,0,.032,.004,.039,64);
      p.ring('alloy',[0,0,.036],.032,.0015);
      for(let i=0;i<8;i++){
        const t=i*tau/8;p.box(i?'machined':'amber',[.024*Math.cos(t),.024*Math.sin(t),.037],[.024,.005,.003],.001,[0,0,t]);
      }
      bolt(p,0,0,.036,.012);
    });
  a.add('motor','电机与减速座','windowmotor',[-.1,0,-.062],[0,-.069,-.555],
    '电机经减速器带动卷筒。开关或控制器改变电机方向，夹座随之改变升降方向。',p=>{
      disk(p,'trim',0,0,-.028,.055,.056,48);disk(p,'alloy',0,0,.027,.00292,.045);
      p.cyl('alloy',[.044,0,0],[.149,0,0],.028);
      for(const x of [.054,.14])p.cyl('steel',[x,0,0],[x+.006,0,0],.029);
      p.cyl('trim',[.149,0,0],[.166,0,0],.027,.022);
      p.box('graphite',[.054,-.043,0],[.088,.035,.045],.006);
      for(let j=0;j<5;j++)p.box('steel',[.04+.01*j,-.043,.023],[.004,.029,.003],.001);
      for(const f of [-1,1]){
        p.box('graphite',[0,f*.055,0],[.033,.044,.034],.011);bolt(p,0,f*.064,.017,.008);
      }
    });
  a.setAngle=angle=>{
    const m=windowAt(angle);a.pane.position.y=a.slideL.position.y=a.slideR.position.y=m.y;
    a.drum.rotation.z=m.drum;a.upperL.rotation.z=a.lowerL.rotation.z=m.left;
    a.upperR.rotation.z=a.lowerR.rotation.z=m.right;return m;
  };
  return a;
}

// Motor end to hinge end is the actuator's +X axis. A section through the
// near wall exposes the *mating* helical surfaces, not just a rotating stripe.
const along=(p,m,x,u,r,n=40)=>p.cyl(m,[x,0,0],[u,0,0],r,r,n);
const radial=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];
function thread(x,t){
  const f=x/spindle.lead-t/tau;
  return .006+.002*limit((.353-Math.abs(f-Math.round(f)))*4.65);
}
function halfShell(p,mat,x,u,inner,outer,n=1){
  const pos=(v,w,k)=>{
    const angle=Math.PI*(1+w),at=mix(x,u,v),r=typeof inner==='function'?inner(at,angle):inner;
    return radial(at,mix(r,outer,k),angle);
  };
  for(const s of [0,1]){
    p.sheet(mat,n,32,(v,w)=>pos(v,w,s));
    p.sheet('machined',n,1,(v,k)=>pos(v,s,k));
    p.sheet(mat,32,1,(w,k)=>pos(s,w,k));
  }
}
export function createTail(parent,materials){
  const a=cutaway(parent,materials,'尾门驱动 · 丝杠剖面'),{nut,rest}=spindle;
  a.add('motor','电机与减速端','lift-motor',[0,0,0],[-.062,.014,0],
    '驱动器固定端通过球窝连接车身。为突出直线传动，电机和减速器沿轴向缩短表示。',p=>{
      p.ball('graphite',[0,0,0],[.012,.013,.012]);disk(p,'steel',0,0,.008,.004,.008);
      p.ring('alloy',[0,0,.012],.006,.0012);along(p,'graphite',.006,.013,.01);
      along(p,'trim',.013,.028,.019);along(p,'teal',.015,.022,.0195);
      along(p,'steel',.028,.0295,.012);along(p,'alloy',.0295,.02995,.005);
      for(let j=0;j<12;j++){
        const t=tau*j/12;p.box('graphite',radial(.025,.019,t),[.005,.002,.003],.0007,[t,0,0]);
      }
    });
  a.add('case','固定外筒与导向槽','lift-motor',[0,0,0],[0,.11,-.023],
    '外筒承受反力。沿筒身的直槽限制螺母随轴转动，螺母只能沿轴线移动。近侧筒壁剖去。',p=>{
      halfShell(p,'graphite',.028,.3,.0153,.0188);
      for(const x of [.029,.035,.29,.295])halfShell(p,'steel',x,x+.004,.0189,.02);
      // Two longitudinal ribs leave a keyway for the nut lug.
      for(const t of [-.596,-.236])p.box('steel',radial(.163,.01461,t),[.268,.00138,.00256],.00023,[t,0,0]);
      for(let i=0;i<=25;i++){
        const x=nut+i*.01;p.box(i%5?'alloy':'amber',[x,-.017,.0003],[i%5?.0007:.0014,.003,.0006]);
      }
    });
  a.add('screw','旋转丝杠','lift-motor',[0,0,0],[0,.041,0],
    '右旋螺纹沿轴线盘绕。固定电机端看向伸出端，转向改变时，螺母也改变移动方向。',p=>{
      p.sheet('threadSteel',570,44,(v,w)=>{
        const x=mix(.032,.2959,v),t=w*tau;return radial(x,thread(x,t),t);
      });
      for(const x of [.032,.2959])p.sheet('machined',1,44,(v,w)=>radial(x,v*thread(x,w*tau),w*tau));
      along(p,'teal',.03,.032,.009);along(p,'graphite',.2959,.2971,.006);
    });
  // Darken the roots, not the whole part. The groove then stays legible
  // even when a studio reflection is square to the exposed flank.
  const jacket=a.screw.children.find(o=>o.userData.finish==='threadSteel').geometry;
  const points=jacket.attributes.position,tones=new Float32Array(points.count*3);
  for(let i=0;i<points.count;i++){
    const height=limit((Math.hypot(points.getY(i),points.getZ(i))-.006)/.002);
    tones.fill(.19+.81*height,i*3,i*3+3);
  }
  jacket.setAttribute('color',new Float32BufferAttribute(tones,3));
  a.add('nut','防转螺母','lift-motor',[nut,0,0],[0,-.013,.04],
    '内螺纹与丝杠外螺纹配合。丝杠每转一圈，防转螺母移动一个导程；此处以 14 mm 为例。',p=>{
      halfShell(p,'honey',-.009,.009,(x,t)=>thread(x+nut,t)+.00053,.0137,48);
      p.box('amber',radial(0,.01402,-.416),[.016,.002,.00224],.00035,[-.416,0,0]);
      for(const s of [-1,1])p.box('amber',[0,s*.0115,.0004],[.017,.0046,.0008],.0003);
      p.box('red',[0,-.015,.0012],[.002,.006,.001]);
    });
  a.add('sleeve','伸缩套筒','lift-motor',[0,0,0],[0,-.071,-.022],
    '套筒随螺母移动，套在丝杠外面。它的长度不变，变化的是与外筒重叠的长度。',p=>{
      halfShell(p,'teal',nut+.00908,rest-.008,.009,.0124);
      for(const x of [nut+.00908,rest-.022,rest-.016])halfShell(p,'steel',x,x+.005,.0124,.0133);
    });
  a.add('tip','尾门端球窝','tailgate',[rest,0,0],[.069,-.039,0],
    '球窝把轴向推力传给尾门，又允许撑杆随开度改变方向。切回全景，观察上端绕铰链走过的圆弧。',p=>{
      p.ball('graphite',[0,0,0],[.01,.011,.011]);disk(p,'machined',0,0,.007,.004,.0075);
      p.ring('steel',[0,0,.011],.006,.0013);along(p,'graphite',-.009,-.005,.0089);
    });
  a.setAngle=angle=>{
    const m=tailAt(angle);a.screw.rotation.x=m.spin;a.tip.position.x=m.length;
    a.nut.position.x=nut+m.extension;a.sleeve.position.x=m.extension;return m;
  };
  return a;
}

function bar(p,mat,length,width){
  p.box(mat,[length/2,0,0],[length,width,.012],.004);
  if(length>.12)p.box('graphite',[length/2,0,.006],[length-.056,width*.45,.0016],.0007);
  for(const x of [0,length]){
    disk(p,mat,x,0,-.007,.014,width*.79);bolt(p,x,0,.007,width*.42);
  }
}
export function createWiper(parent,materials){
  const a=cutaway(parent,materials,'曲柄摇杆与双刮臂'),mount=(pt,z)=>[...pt,z];
  a.add('motor','电机与固定支架','wipermotor',mount(w.motor,-.104),[0,-.2,-.14],
    '支架固定两根刮臂轴与电机中心，构成四杆机构中的机架。减速输出轴始终向同一方向旋转。',p=>{
      disk(p,'graphite',0,0,-.038,.061,.066);disk(p,'steel',0,0,.023,.007,.059);
      disk(p,'machined',0,0,.03,.0149,.018);p.cyl('steel',[0,-.032,-.009],[.177,-.032,-.009],.043);
      p.cyl('trim',[.155,-.032,-.009],[.19,-.032,-.009],.044,.036);
      for(const pt of [w.left,w.right]){
        const x=pt[0]-w.motor[0],y=-w.motor[1];
        p.cyl('steel',[0,0,-.022],[x,y,-.022],.017);
        disk(p,'graphite',x,y,-.046,.065,.032);disk(p,'alloy',x,y,.019,.0099,.019);
        p.box('steel',[x,y-.044,-.019],[.046,.061,.017],.007);bolt(p,x,y-.055,-.01,.011);
      }
      for(let i=0;i<6;i++)bolt(p,.049*Math.cos(tau*i/6),.049*Math.sin(tau*i/6),.03,.0055);
    });
  a.add('crank','输入曲柄','wiperlink',mount(w.motor,-.052),[.015,-.055,.16],
    '短臂随电机输出轴转过完整一圈，偏心销走圆周，带动长连杆。',p=>{
      bar(p,'copper',w.crank,.025);disk(p,'machined',w.crank,0,.013,.0019,.008);
    });
  a.add('link','驱动连杆','wiperlink',[0,0,-.03],[-.085,-.166,.064],
    '两端铰接使连杆既平移又转动。它只传递推、拉，两个销孔中心之间的距离不变。',p=>{
      bar(p,'honey',w.link,.021);disk(p,'machined',w.link,0,.013,.0019,.008);
    });
  a.add('bridge','同步横杆','wiperlink',[0,0,-.008],[0,-.283,.305],
    '横杆与两支等长、同向的摇臂构成平行四边形。这里两侧扫角相等，实际车型也有不等幅设计。',p=>bar(p,'teal',w.right[0]-w.left[0],.021));
  for(const s of [-1,1]){
    const k=s<0?'L':'R',side=s<0?'左':'右',pt=s<0?w.left:w.right;
    a.add('rock'+k,side+'摇臂','wiperlink',mount(pt,-.068),[s*.095,.015,.034],
      '摇臂与刮臂共用一根轴，摆角相同，安装方向不同。到达行程端点时，摇臂瞬间停止并反向。',p=>{
        bar(p,'teal',w.arm,.028);disk(p,'steel',0,0,.013,.0729,.011);
        disk(p,'machined',w.arm,0,.013,s<0?.0179:.0399,.0085);
      });
    a.add('arm'+k,side+'刮臂','blade',mount(pt,.03),[0,.162,.067],
      '轴端带动刮臂摆动。铰接和弹簧预紧帮助刮片压向玻璃；此图为平面运动，未模拟刮片挠曲。',p=>{
        disk(p,'graphite',0,0,-.012,.027,.024);bolt(p,0,0,.015,.012);
        p.box('trim',[.081,0,0],[.15,.031,.023],.007);
        p.box('steel',[.084,0,.011],[.102,.015,.005],.002);
        p.box('steel',[.258,0,0],[.26,.017,.014],.004);bolt(p,.142,0,.01,.007);
        p.box('trim',[.39,0,0],[.036,.028,.019],.005);bolt(p,.335,0,.007,.006);
      });
    a.add('blade'+k,side+'柔性刮片','blade',mount(pt,.054),[0,.342,.246],
      '刮片中部卡接在刮臂下方。柔性骨架把集中载荷分布到胶条，使刃口能沿玻璃带走水膜。',p=>{
        const length=w.end-w.start,x=(w.start+w.end)/2;
        p.box('graphite',[x,0,0],[length,.02,.012],.005);
        p.box('rubber',[x,0,.011],[length,.008,.011],.002);
        for(const f of [-1,1]){
          p.box('steel',[x,f*.009,.004],[length-.014,.002,.003],.001);
          p.box('trim',[x+f*(length/2-.01),0,.002],[.022,.022,.019],.004);
        }
        p.box('trim',[x,0,-.0044],[.073,.032,.02],.006);p.box('teal',[x,0,.006],[.06,.023,.007],.003);
      });
  }
  const background=group(a.root,'示例扫掠区'),p=new Pen(background,materials,'blade');
  // Put the trace on the plane of the rubber edge to avoid parallax.
  for(const pt of [w.left,w.right]){
    const sector=(u,v)=>{const t=w.park+u*w.maxSweep*tau/360,r=mix(w.start,w.end,v);
      return [pt[0]+r*Math.cos(t),r*Math.sin(t),.0708];};
    p.sheet('sweep',48,1,sector);
    for(const j of [0,1]){
      p.edge('sweepEdge',48,u=>sector(u,j),.00155);p.edge('sweepEdge',2,v=>sector(j,v),.00142);
    }
  }
  for(const mesh of p.join())delete mesh.userData.part;
  a.setAngle=(angle,compact=false)=>{
    const m=wiperAt(angle);background.visible=!compact;
    a.crank.rotation.z=m.spin;a.link.position.set(...m.crank,-.03);a.link.rotation.z=m.link;
    a.bridge.position.set(...m.pin,-.008);a.rockL.rotation.z=a.rockR.rotation.z=m.rocker;
    a.armL.rotation.z=a.bladeL.rotation.z=a.armR.rotation.z=a.bladeR.rotation.z=m.blade;return m;
  };
  return a;
}
