import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {vehicle} from './vehicle.mjs';
import {tyreSize} from './physics.mjs';
import {makeCrankTrain,cylinderPitch,sleeve} from './crank.mjs';
import {addStructure} from './structure.mjs';
import {engineDetail} from './engine-detail.mjs';
import {transmissionDetail} from './transmission-detail.mjs';
import {tyreDetail,outboardDetail,controlsDetail,accessDetail} from './control-detail.mjs';
import {wheelCentre,wheelEnd,lugAngle} from './wheel-end.mjs';

// Coordinate convention in metres: +X towards the nose, +Y up, Z across the car.
// Wheel and overall envelopes are constrained. Other volumes explain packaging, not OEM clearances.
const [F,R]=[vehicle.wheelbase/2000,-vehicle.wheelbase/2000];
const H=tyreSize().diameter/2000,W=vehicle.tyre[0]/2000,B=tyreSize().rim/2000;
const pi=Math.PI, tau=pi*2,vec=a=>new T.Vector3(...a);
const colors={
  rubber:[0x1b242d,.01,.73],ridge:[0x38444c,.03,.67],iron:[0x344857,.53,.46],alloy:[0xc3cdd2,.63,.34],
  polished:[0xdce6ec,.82,.21],cast:[0x849ba7,.54,.48],motor:[0x087575,.37,.35],body:[0xacc5cd,.38,.43],
  copper:[0xc68041,.57,.31],heat:[0xa78361,.71,.39],red:[0xcc4524,.33,.32],blue:[0x3f8397,.43,.28],
  dark:[0x222f36,.23,.42],spring:[0xca5926,.38,.36],black:[0x0d161b,.13,.43],
  safe:[0x5553b3,.28,.38],outline:[0x41727b,.32,.41],band:[0x334561,.1,.68]
};
export function makeChassis(){
  const root=new T.Group(), wheels=[], batches=new Map(),materials=new Map();
  // Keep the instances at each wheel/side separate for picking and close-ups. Cross-car
  // assemblies remain one part even if built in multiple passes over the two sides.
  const shared=new Set(['subfront','subrear','tank','rail-body','unibody','sunroof']);
  let parent=root,place='',detail=false;
  function add(part,material,geometry,xyz,rotation){
    const station=shared.has(part)?'':place;
    // Bake the small inserts' colours so each selectable instance only needs one draw call.
    if(detail){
      const c=new T.Color(colors[material][0]);
      const rgb=new T.BufferAttribute(new Uint8Array(geometry.attributes.position.count*3),3,true);
      for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,c.r,c.g,c.b);
      geometry.setAttribute('color',rgb);material='section';
    }
    const key=`${parent.id}:${station}:${part}:${material}`;
    if(!batches.has(key))batches.set(key,{part,station,material,parent,detail,geos:[]});
    // Untextured guides combine custom sheets (no UV) with rounded primitives.
    if(material==='ghost')geometry.deleteAttribute('uv');
    if(Array.isArray(rotation))geometry.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
    else if(rotation)geometry.applyQuaternion(rotation);
    geometry.translate(...xyz);
    batches.get(key).geos.push(geometry.index?geometry.toNonIndexed():geometry);
  }
  const box=(id,m,p,size,b=0,rot)=>add(id,m,b?new RoundedBoxGeometry(...size,2,b):new T.BoxGeometry(...size),p,rot);
  const blob=(id,m,p,r)=>add(id,m,new T.SphereGeometry(r,14,10),p);
  const cyl=(id,m,a,b,r,r2=r,n=24)=>{
    const start=vec(a),end=vec(b),v=end.clone().sub(start);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
    add(id,m,new T.CylinderGeometry(r2,r,v.length(),n),start.lerp(end,.5).toArray(),q);
  };
  const tube=(id,m,points,r,n=10)=>add(id,m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),Math.max(18,points.length*3),r,n,false),[0,0,0]);
  const ring=(id,m,p,r,t,rot=[0,0,0])=>add(id,m,new T.TorusGeometry(r,t,10,56),p,rot);
  const helix=(id,p,r,l,turns)=>tube(id,'spring',Array.from({length:turns*12+1},(_,j)=>[p[0]+r*Math.cos(j*pi/6),p[1]+l*j/(12*turns),p[2]+r*Math.sin(j*pi/6)]),.009,8);
  function lathe(id,m,profile,sign){
    const pts=profile.map(([r,z])=>new T.Vector2(r,z));
    add(id,m,new T.LatheGeometry(pts,80),[0,0,0],[sign*pi/2,0,0]);
  }
  function core(id,[x,y,z],[d,h,w],color){
    box(id,'iron',[x,y,z],[d,h,w],.006);
    const rows=Math.max(6,Math.round(h/.014));
    for(let i=0;i<rows;i++)box(id,color,[x+d*.51,y+h*((i+.5)/rows-.5),z],[.005,h/rows*.51,w*.93]);
    for(const s of [-1,1])box(id,'cast',[x,y,z+s*w*.472],[d+.006,h+.006,.012],.003);
  }
  const draw={add,box,blob,cyl,tube,ring,core,lathe,setPlace:p=>{place=p;},setDetail:on=>{detail=on;}};
  function wheel(x,z,s){
    const item=new T.Group();item.position.set(x,H,z);item.userData.side=s;
    root.add(item);wheels.push(item);parent=item;
    const lip=W-.028;
    lathe('tread','rubber',[[.351,-lip],[H-.002,-lip],
      ...[-.066,-.022,.022,.066].flatMap(a=>[[H,a-.006],[H-.007,a-.004],[H-.007,a+.004],[H,a+.006]]),
      [H-.002,lip],[.351,lip],[.351,-lip]],s);
    for(const side of [-1,1]){
      lathe('sidewall','rubber',[[B,-W],[.301,-W],[.331,-W+.005],[.357,-W+.014],[H-.002,-lip],[.351,-lip],[B,-lip],[B,-W]],side);
      ring('sidewall','ridge',[0,0,side*(W-.002)],.315,.0018);
      ring('rim','alloy',[0,0,side*.105],B-.005,.011);
    }
    for(let j=0;j<72;j++){
      const a=tau*j/72;
      for(const e of [-1,1])box('tread','black',[Math.cos(a)*(H-.0018),Math.sin(a)*(H-.0018),e*.087],[.003,.006,.031],0,[0,.015,a]);
    }
    lathe('rim','iron',[[B-.02,-.106],[B,-.106],[B,.106],[B-.02,.106],[B-.02,-.106]],s);
    const polar=(a,r,d)=>[Math.cos(a)*r,Math.sin(a)*r,s*d];
    for(let j=0;j<5;j++){
      const a=lugAngle(j);
      for(const k of [1,-1]){
        const b=a+k*.17;
        box('spokes','polished',polar(b,.156,.10),[.187,.028,.024],.007,[0,0,b+k*.10]);
        box('spokes','iron',polar(b,.157,.084),[.19,.04,.019],.004,[0,0,b+k*.1]);
      }
      cyl('bolts','iron',polar(a,.051,.098),polar(a,.051,.119),.009,.009,6);
      cyl('bolts','iron',polar(a,.051,.019),polar(a,.051,.098),.006);
    }
    add('spokes','alloy',wheelCentre(),[0,0,s*.0725]);
    cyl('spokes','dark',[0,0,s*.098],[0,0,s*.114],.035,.035,40);
    ring('spokes','polished',[0,0,s*.113],.033,.0025);
    cyl('valve','black',polar(.85,.235,.071),polar(.85,.215,.104),.005);
    cyl('valve','polished',polar(.85,.215,.104),polar(.85,.211,.112),.0055);
    detail=true;tyreDetail(draw,s,polar);
    parent=root;
    const dz=d=>z+s*d;
    outboardDetail(draw,x,H,dz,x===R);detail=false;
    const outer=.56,jointLength=.1;
    wheelEnd(draw,x,H,dz,s*(outer+jointLength));
    box('caliper','red',[x-.143,H+.028,dz(-.004)],[.087,.17,.099],.021,[0,0,-.19]);
    for(const d of [-.029,.015])box('pads','dark',[x-.135,H+.027,dz(d)],[.043,.129,.01],.004,[0,0,-.19]);
    cyl('halfshaft','copper',[x,H,(x===F?-.268:0)+s*.11],[x,H,s*(outer+jointLength/2)],.025);
    for(const d of [(x===F?-.268*s:0)+.127,outer]){
      cyl('cv','iron',[x,H,d*s],[x,H,(d+jointLength)*s],.046,.046);
      for(let k=0;k<5;k++)ring('boot','rubber',[x,H,(d+.019*k)*s],.044-k*.002,.009);
    }
  }
  function corner(x,i,s){
    const z=s*vehicle.track[i]/2000,sub=i?'subrear':'subfront';
    wheel(x,z,s);
    box(i?'carrier-r':'knuckle','cast',[x,H,s*.632],[.107,.252,.071],.021);
    const arms=i?[[-.29,.24,.37,-.07,.27],[-.22,.42,.34,0,.45],[.1,.32,.34,.02,.29],[.27,.46,.4,.05,.451],[.31,.25,.408,.08,.36]]:
      [[-.17,.483,.35,.01,.486],[.12,.49,.353,.01,.486],[-.18,.235,.295,-.018,.263],[.28,.229,.318,.025,.271]];
    arms.forEach(([a,h,b,c,d],j)=>{
      const id=i?(j===4?'toe':'five'):['wishbone','wishbone','lower','radius'][j];
      const p=[x+a,h,s*b],q=[x+c,d,s*.636];
      cyl(id,j===2?'cast':'alloy',p,q,j===2?.038:.023,.021,12);
      blob('ball','iron',q,.032);blob('bush','rubber',p,.033);
    });
    box(sub,'iron',[x,.23,s*.306],[.56,.073,.08],.019);
    const cx=x-.084,cz=.528*s;
    cyl('damper','iron',[cx,.276,cz],[cx,.595,cz],.036);
    cyl('damper','polished',[cx,.59,cz],[cx,.81,cz],.017);
    cyl('topmount','iron',[cx,.786,cz],[cx,.826,cz],.088);
    cyl('damper','cast',[cx,.461,cz],[cx,.481,cz],.086);
    helix('coil-spring',[cx,.487,cz],.068,.296,7);
    cyl('drop','alloy',[x-.208,.262,s*.492],[x-.208,.416,s*.492],.011);
    if(!i){
      cyl('trackrod','alloy',[x+.145,.337,s*.364],[x+.12,.356,s*.645],.014);
      blob('end','dark',[x+.12,.356,s*.645],.031);
      cyl('arm','cast',[x+.12,.356,s*.645],[x,H,s*.632],.024);
    }
  }
  for(const [i,x] of [F,R].entries()){
    const sub=i?'subrear':'subfront';
    for(const s of [-1,1]){
      place=(i?'rear':'front')+(s<0?'-left':'-right');
      corner(x,i,s);
      box('rail-body','cast',[x,.491,s*.362],[1.17,.101,.083],.02);
      box('tower','body',[x-.08,.758,s*.528],[.284,.069,.234],.025);
      cyl('tower','body',[x-.08,.515,s*.371],[x-.08,.765,s*.512],.042);
      box(sub,'iron',[x+.212*s,.235,0],[.082,.081,.725],.021);
    }
    place=i?'rear':'front';
    tube('antiroll','blue',[[x-.21,.257,-.492],[x-.311,.24,-.397],[x-.334,.24,0],[x-.311,.24,.397],[x-.21,.257,.492]],.016);
    const dz=i?0:-.268;
    const diff=i?'reardiff':'frontdiff';
    box(diff,'cast',[x,H,dz],[.258,.214,.208],.053);
    cyl(diff,'iron',[x-.075,H,dz],[x+.085,H,dz],.116,.113,36);
    for(let k=0;k<6;k++)ring(diff,'cast',[x-.066+k*.027,H,dz],.115,.006,[0,pi/2,0]);
    cyl(diff,'cast',[x,H,dz-.136],[x,H,dz+.136],.075);
  }
  for(const s of [-1,1]){
    place=s<0?'left':'right';
    box('sill','body',[0,.37,s*.741],[1.98,.117,.072],.023);
    box('sill','cast',[0,.44,s*.741],[1.97,.019,.049],.006);
    for(const x of [-.925,.925]){
      cyl('rail-body','body',[x,.37,s*.735],[x*1.3,.49,s*.366],.052);
      box('cross','body',[x*.62,.31,s*.474],[.111,.058,.501],.012);
    }
    box('tank','dark',[-.88,.403,s*.429],[.548,.259,.42],.088);
    for(let j=0;j<2;j++)box('tank','cast',[-1.056+j*.354,.403,s*.429],[.031,.264,.425],.017);
  }
  place='';
  box('tank','dark',[-.846,.497,0],[.285,.103,.556],.036);
  cyl('lowpump','iron',[-.887,.526,.436],[-.887,.56,.436],.106);
  cyl('lowpump','cast',[-.887,.552,.436],[-.887,.568,.436],.082);
  // Longitudinal straight four, cam cover and its removable bolt-on equipment.
  const train=makeCrankTrain();train.root.position.set(1.39,.463,0);root.add(train.root);
  for(const [id,m] of train.materials)materials.set('motor-'+id,m);
  box('block','cast',[1.39,.548,0],[.565,.303,.331],.033);
  box('sump','iron',[1.368,.305,0],[.477,.126,.284],.032);
  for(let i=0;i<4;i++){
    const x=1.39+(1.5-i)*cylinderPitch;
    add('liner','alloy',sleeve(vehicle.bore/2000,.047,.155),[x,.6175,0]);
    tube('manifold','dark',[[x,.746,-.102],[x,.78,-.22],[x,.735,-.29],[x,.59,-.265]],.042);
    tube('ex-manifold','heat',[[x,.712,.123],[x,.7,.223],[1.413,.623,.271]],.027);
    box('coil','black',[x,.863,0],[.061,.055,.096],.012);
    for(const s of [-1,1]){
      cyl('block','alloy',[x-.046,.456,.165*s],[x-.046,.712,.165*s],.012);
      cyl('head','polished',[x,.822,.137*s],[x,.849,.137*s],.012,.012,6);
    }
  }
  box('head','alloy',[1.388,.758,0],[.61,.138,.373],.025);
  box('head','motor',[1.39,.835,0],[.598,.09,.308],.035);
  for(const s of [-1,1]){
    for(let j=1;j<=3;j++)box('head','alloy',[1.386,.882,(.05+j*.019)*s],[.481,.009,.008],.003);
  }
  cyl('head','black',[1.598,.862,.083],[1.598,.902,.083],.033);
  cyl('rail','copper',[1.125,.798,-.176],[1.636,.798,-.176],.014);
  box('filter','dark',[1.765,.669,-.398],[.33,.195,.283],.037);
  for(let j=0;j<7;j++)box('filter','iron',[1.65+j*.037,.77,-.402],[.016,.019,.212],.006);
  tube('compressor','dark',[[1.772,.68,-.41],[1.863,.748,-.278],[1.838,.766,.17],[1.621,.655,.261],[1.492,.63,.279]],.047);
  ring('turbine','heat',[1.375,.627,.28],.071,.042,[0,pi/2,0]);
  ring('compressor','alloy',[1.47,.627,.28],.065,.041,[0,pi/2,0]);
  cyl('turbo-shaft','iron',[1.32,.627,.28],[1.53,.627,.28],.033);
  const pulleyCenters=[['pulley',.463,0,.098],['alternator',.638,-.1,.06],['pump',.764,.005,.057],['tensioner',.698,.122,.056],['acpump',.453,.162,.05]];
  for(const [id,y,z,r] of pulleyCenters){
    cyl(id,'dark',[1.666,y,z],[1.748,y,z],r);
    cyl(id,'cast',[1.744,y,z],[1.76,y,z],r*.68);
  }
  // Straight belt runs tangent to consecutive pulleys, plus the wrap arcs on each rim.
  const tangents=pulleyCenters.map(([,y,z,r],i)=>{
    const [,ny,nz,nr]=pulleyCenters[(i+1)%pulleyCenters.length];
    return Math.atan2(nz-z,ny-y)-Math.acos((r-nr)/Math.hypot(ny-y,nz-z));
  });
  const contour=[];
  pulleyCenters.forEach(([,y,z,r],i)=>{
    const from=tangents.at(i-1),sweep=(tangents[i]-from+tau)%tau;
    for(let j=0;j<=9;j++){
      const a=from+sweep*j/9;
      contour.push([y+(r+.002)*Math.cos(a),z+(r+.002)*Math.sin(a)]);
    }
  });
  contour.forEach(([y,z],i)=>{
    const [ny,nz]=contour[(i+1)%contour.length];
    box('belt','rubber',[1.727,(y+ny)/2,(z+nz)/2],[.028,Math.hypot(ny-y,nz-z)+.001,.004],0,[Math.atan2(nz-z,ny-y),0,0]);
  });
  box('radiator','iron',[2.026,.535,0],[.078,.49,1.125],.018);
  box('radiator','cast',[2.049,.54,0],[.063,.423,1.025],.015);
  for(let j=0;j<33;j++)box('radiator','iron',[2.087,.343+.012*j,0],[.014,.004,1.015]);
  for(const s of [-1,1]){
    ring('fan','dark',[1.97,.542,.278*s],.198,.013,[0,pi/2,0]);
    cyl('fan','cast',[1.926,.542,.278*s],[1.983,.542,.278*s],.055);
    for(let j=0;j<8;j++)box('fan','dark',[1.961,.542+Math.cos(j*pi/4)*.116,s*.278+Math.sin(j*pi/4)*.116],[.019,.139,.05],.004,[j*pi/4,.28,0]);
  }
  box('bumper','alloy',[2.178,.436,0],[.091,.103,1.424],.02);
  for(const s of [-1,1])box('crashbox','cast',[2.082,.436,.451*s],[.188,.085,.075],.012);
  box('battery','dark',[.882,.675,.48],[.275,.206,.24],.018);
  box('battery','black',[.882,.785,.48],[.296,.037,.267],.01);
  box('battery','red',[.962,.819,.415],[.067,.046,.056],.01);
  box('battery','polished',[.78,.812,.557],[.042,.035,.039],.012);
  cyl('rack','iron',[1.579,.335,-.392],[1.579,.335,.392],.043);
  cyl('eps','alloy',[1.683,.318,-.318],[1.683,.318,-.108],.061);
  cyl('joint-steer','cast',[1.58,.335,-.384],[.832,.701,-.428],.019);
  cyl('column','iron',[.832,.701,-.428],[.565,.917,-.429],.031);
  const centre=vec([.565,.917,-.429]);
  const rot=new T.Quaternion().setFromUnitVectors(vec([0,0,1]),vec([-.267,.216,0]).normalize());
  ring('wheel-steer','rubber',centre.toArray(),.161,.018,rot);
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    const edge=vec([.16*Math.cos(a),.16*Math.sin(a),0]).applyQuaternion(rot).add(centre);
    cyl('wheel-steer','iron',centre.toArray(),edge.toArray(),.014);
  }
  // Converter, 9-speed train, transfer case and both axle drives.
  cyl('converter','alloy',[.872,.463,0],[1.104,.463,0],.167,.235,48);
  ring('converter','cast',[1.079,.463,0],.228,.012,[0,pi/2,0]);
  cyl('flexplate','iron',[1.101,.463,0],[1.114,.463,0],.208,.208,60);
  ring('flexplate','heat',[1.109,.463,0],.206,.005,[0,pi/2,0]);
  cyl('input','polished',[.48,.44144,0],[.924,.46497,0],.031,.035,32);
  cyl('output','polished',[.112,.42194,0],[.48,.44144,0],.029,.031,32);
  box('valvebody','alloy',[.543,.284,0],[.648,.085,.313],.023);
  box('vgs','dark',[.54,.233,0],[.585,.024,.289],.007);
  box('transfer','motor',[.052,.385,-.126],[.237,.251,.449],.065);
  cyl('center','copper',[-.107,.369,0],[.06,.369,0],.093,.088);
  cyl('rear-shaft','copper',[-1.34,H,0],[-.098,H,0],.042);
  cyl('front-shaft','copper',[.092,H,-.268],[1.38,H,-.268],.031);
  for(const [x,z] of [[-.137,0],[-.658,0],[-1.235,0],[.212,-.268],[1.22,-.268]]){
    cyl('coupling','iron',[x-.048,H,z],[x+.048,H,z],.058);
    ring('coupling','alloy',[x,H,z],.058,.007,[0,pi/2,0]);
  }
  tube('flex','heat',[[1.373,.627,.28],[1.258,.574,.29],[1.07,.432,.286],[.972,.254,.258],[.64,.198,.242],[.014,.192,.173],[-1.02,.185,.148],[-1.396,.18,.204],[-1.875,.244,.318]],.039);
  cyl('catalyst','heat',[1.26,.576,.29],[1.078,.435,.286],.084,.088);
  for(let j=0;j<8;j++)ring('flex','cast',[.65+.011*j,.201,.244],.044,.004,[0,pi/2,0]);
  box('muffler','cast',[-1.874,.287,0],[.363,.202,1.119],.075);
  for(const s of [-1,1]){
    cyl('muffler','polished',[-2.25,.263,s*.533],[-1.868,.271,s*.533],.054);
    cyl('muffler','black',[-2.252,.263,s*.533],[-2.248,.263,s*.533],.045);
    box('muffler','alloy',[-1.874,.288,s*.359],[.368,.209,.05],.024);
  }
  detail=true;
  engineDetail(draw);transmissionDetail(draw,F,R,H);controlsDetail(draw,F,R,H);
  const structure=new T.Group();structure.name='Cabin & openings';structure.visible=false;
  root.add(structure);parent=structure;
  accessDetail(draw);detail=false;addStructure(draw);
  materials.set('section',new T.MeshStandardMaterial({vertexColors:true,metalness:.4,roughness:.36,side:T.DoubleSide}));
  materials.set('ghost',new T.MeshBasicMaterial({color:0x5699a9,transparent:true,opacity:.112,side:T.DoubleSide,depthWrite:false}));
  for(const {part,station,material,parent,geos,detail} of batches.values()){
    if(!materials.has(material)){
      const [color,metalness,roughness]=colors[material];
      materials.set(material,new T.MeshStandardMaterial({color,metalness,roughness,side:material==='band'?T.DoubleSide:T.FrontSide}));
    }
    const mesh=new T.Mesh(mergeGeometries(geos),materials.get(material));
    if(material==='ghost')mesh.userData.guide=true;
    if(detail){mesh.userData.detail=true;mesh.visible=false;}
    mesh.userData.part=part;mesh.userData.station=station;mesh.name=part;parent.add(mesh);
  }
  return {root,wheels,materials,structure};
}
