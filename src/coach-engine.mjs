import * as T from 'three';
import {sides,tau,panels} from './coach-shape.mjs';
import {V,Pen,group,offset,badge,mix,smooth} from './coach-kit.mjs';
import {cylinderPitch} from './crank.mjs';
import {casting,headFace} from './coach-casting.mjs';
import {accessories} from './coach-accessory.mjs';
import {hatchAnchors} from './closures.mjs';

const across=[0,Math.PI/2,0],level=[Math.PI/2,0,0];
const hex=(p,c,d=.009)=>p.cyl('alloy',c,offset(c,0,.009,0),d,d,6);
function cap(p,base,r){
  const at=(y,x=0,z=0)=>offset(base,x,y,z);
  p.cyl('rubber',base,at(.016),r*.851,r*.91,36);
  p.cyl('trim',at(.012),at(.035),r*.992,r*.974,44);
  p.cyl('trim',at(.035),at(.038),r*.974,r*.896,44);
  for(let i=0;i<28;i++){
    const a=tau*i/28;
    p.cyl('trim',at(.014,r*.976*Math.cos(a),r*.976*Math.sin(a)),at(.034,r*.966*Math.cos(a),r*.966*Math.sin(a)),.0031,.0027,7);
  }
  p.ring('graphite',at(.0379),r*.783,.0008,level,46);
  if(p.id==='oilfilter'){
    p.cyl('trim',at(.038),at(.051),.022,.021,6);
    p.cyl('graphite',at(.051),at(.052),.012,.012,26);
  }else p.box('trim',at(.041),[r*.418,.011,r*1.836],.004);
  if(p.id==='cap'){
    // A simplified spring valve in cutaway. The seal seats on the filler
    // rim; the moving disc and return spring fit through the open bore.
    p.ring('rubber',at(.0004),.032,.0019,level,44);
    p.cyl('graphite',at(-.025),at(.001),.006,.007,28);
    p.edge('steel',88,t=>at(-.021+t*.021,.012*Math.cos(tau*t*4),.012*Math.sin(tau*t*4)),.00135,false,8);
    p.cyl('alloy',at(-.025),at(-.021),.019,.019,36);
    p.ring('rubber',at(-.025),.0156,.0021,level,40);
    p.cyl('steel',at(-.027),at(-.025),.008,.009,36);
    const mark=(x,z)=>at(.0386,x,z);
    p.tube('amber',[mark(.014,.011),mark(.014,-.011),mark(.032,0)],.001,true,6,12);
    p.cyl('amber',mark(.018,0),mark(.024,0),.0009);
    p.ball('amber',mark(.027,0),[.001,.001,.001],null,8);
    for(const z of [-.006,0,.006])p.edge('ceramic',14,u=>mark(-.03+.012*u,z+.0009*Math.sin(tau*u)),.0007);
  }
}
function shroud(p){
  // M274-family outline only. No hybrid equipment is copied from the photo.
  p.feature='cover';p.id='head';
  p.box('rubber',[1.388,.894,0],[.654,.082,.405],.041,[0,0,-.047]);
  const shell=(u,v,h=0)=>{
    const cap=.985-.039*u-.017*(2*u-1)**8;
    return [1.063+.662*u-.034*v*v*(2*u-1)**7,cap-.039*v**4+h,v*(.216-.021*u-.039*(2*u-1)**8)];
  };
  p.sheet('trim',32,27,(u,v)=>shell(u,v*2-1));
  for(const k of [0,1])p.strip('trim',30,t=>shell(k,2*t-1),t=>shell(k,2*t-1,-.048));
  for(const s of sides){
    p.strip('trim',30,t=>shell(t,s),t=>shell(t,s,-.052));
    p.edge('graphite',21,t=>shell(t,.927*s,.002),.003);
    for(let i=0;i<2;i++)p.sheet('graphite',14,6,(u,v)=>shell(.069+.122*u+.112*i+.042*v,(.045+.784*u)*s,.001+.006*Math.sin(v*Math.PI)));
  }
  p.cyl('piano',shell(.521,-.502,.001),shell(.521,-.502,.01),.063,.062,32);
  p.feature='oilCap';p.id='pcv';
  cap(p,shell(.521,-.502,.01),.048);
  const mark=(x,z)=>offset(shell(.521,-.502,.057),x,0,z);
  const line=(...points)=>{
    for(const [i,point] of points.entries())if(i)p.cyl('amber',mark(...points[i-1]),mark(...point),.00105,.00105,8);
  };
  line([-.003,-.011],[.004,-.011],[.004,.006],[-.004,.018],[-.004,.015],[-.001,.006],[-.003,.005],[-.003,-.011]);
  line([-.003,-.011],[-.004,-.017],[.002,-.015],[.002,-.011]);
  line([-.003,-.003],[-.006,-.003]);line([-.006,-.007],[-.006,.001]);
  p.ball('amber',mark(.002,.019),[.0024,.0011,.00165],null,12);
  p.feature='cover';p.id='head';
  p.strip('alloy',26,t=>shell(.648,t-.5,.003),t=>shell(.702,t-.5,.003));
  p.strip('steel',26,t=>shell(.644,t-.5,.004),t=>shell(.649,t-.5,.004));
  badge(p,shell(.817,0,.006),.059,[.094,1,0]);
}
// Follow the centreline for both the hose and its crimps. The joints are
// oriented to the local tangent, not a world axis at the end of the bend.
function conduit(p,mat,points,r,clamps,turns=0){
  const path=new T.CatmullRomCurve3(points.map(V),false,'centripetal');
  p.add(mat,new T.TubeGeometry(path,44,r,18));
  function band(t,w,scale,metal){
    const a=path.getPointAt(t),b=path.getTangentAt(t);
    const pt=k=>a.clone().addScaledVector(b,k*w).toArray();
    p.cyl(metal,pt(-.5),pt(.5),r*scale,r*scale,20);
  }
  for(const t of clamps){
    band(t,r*.96,1.088,'graphite');
    band(t,r*.61,1.129,'alloy');
    band(t+.005,r*.11,1.138,'steel');
  }
  for(let i=0;i<turns;i++)band(.091+i*.147/turns,.006,1.06,'trim');
}
function plenum(p){
  conduit(p,'rubber',[[1.599,.822,.364],[1.817,.799,.396],[1.91,.798,.297],[1.928,.798,-.097],[2.013,.811,-.162]],.066,[.058,.274,.935],11);
  const inlet=(u,v,d=0)=>{
    const t=Math.PI*(.5-u)*.65;
    return [1.921-.021*v+.069*Math.sin(t),.798+.069*Math.cos(t)+d,.294-.36*v];
  };
  p.sheet('meshGrid',23,27,inlet);
  for(const s of [0,1]){
    p.edge('trim',22,t=>inlet(s,t),.004);
    p.edge('trim',22,t=>inlet(t,s),.004);
  }
  for(const z of [.221,.455])for(const x of [1.255,1.563]){
    p.box('graphite',[x,.862,z],[.029,.055,.013],.003);
    p.box('steel',[x,.869,z],[.018,.029,.015],.003);
    p.cyl('alloy',[x-.013,.873,z],[x+.013,.873,z],.0037);
  }
  // Molded caution mark and filter cover screws; no invented part number.
  p.tube('trim',[[1.273,.916,.37],[1.294,.916,.383],[1.273,.916,.396]],.0015,true,5,18);
  for(let j=0;j<4;j++)p.box('trim',[1.302+.007*j,.916,.383],[.003,.001,.031]);
  for(const x of [1.237,1.591])for(const z of [.259,.409])hex(p,[x,.902,z],.006);
}
function ventilate(p){
  p.id='filter';
  p.box('trim',[1.421,.803,.338],[.424,.204,.225],.034);
  p.box('rubber',[1.414,.864,.338],[.447,.016,.236],.006);
  for(let j=0;j<7;j++)p.box('graphite',[1.407,.903,.264+.026*j],[.341,.018,.012],.006);
  p.box('amber',[1.302,.914,.383],[.076,.003,.045]);
  plenum(p);
  p.tube('rubber',[[1.526,.806,.258],[1.595,.728,.252],[1.565,.645,.281],[1.505,.626,.284]],.038);
  p.ring('alloy',[1.593,.719,.253],.039,.006,level,22);
  p.id='compressor';
  p.cyl('graphite',[1.458,.624,.28],[1.52,.624,.28],.077,.045);
  p.ring('alloy',[1.472,.624,.28],.066,.032,across,42);
  p.tube('graphite',[[1.472,.543,.288],[1.778,.526,.252],[1.821,.433,.038],[1.817,.423,-.158],[1.756,.397,-.319],[1.619,.472,-.325],[1.566,.534,-.308]],.033);
  p.id='turbo-shaft';p.cyl('steel',[1.353,.624,.28],[1.487,.624,.28],.036);
  p.id='turbine';p.ring('honey',[1.359,.624,.28],.069,.034,across,42);
  p.cyl('steel',[1.287,.624,.28],[1.41,.624,.28],.054,.07);
  p.id='intercooler';p.box('steel',[1.512,.579,-.298],[.167,.167,.165],.018);
  for(let j=0;j<9;j++)p.box('alloy',[1.515,.516+.015*j,-.38],[.15,.006,.011]);
  p.id='throttle';p.cyl('alloy',[1.48,.648,-.293],[1.48,.754,-.293],.047);
  p.id='manifold';p.box('graphite',[1.389,.768,-.303],[.421,.086,.121],.039);
  p.id='rail';p.cyl('steel',[1.17,.772,-.149],[1.63,.772,-.149],.016);
  for(let j=0;j<4;j++){
    const x=1.39+cylinderPitch*(1.5-j);
    p.id='manifold';p.tube('trim',[[x,.782,-.301],[x,.827,-.258],[x,.801,-.193],[x,.748,-.104]],.03);
    p.id='ex-manifold';p.tube('honey',[[x,.75,.116],[x,.729,.194],[x,.688,.249],[1.369,.628,.273]],.023);
    p.id='injector';p.cyl('steel',[x,.767,-.143],[x,.715,-.032],.009);
  }
  p.id='ecu';p.box('alloy',[1.438,.857,-.293],[.342,.051,.178],.014);
  for(let j=0;j<8;j++)p.box('steel',[1.444,.884,-.363+j*.02],[.292,.011,.004]);
  for(const x of [1.29,1.587])for(const s of sides)hex(p,[x,.881,-.293+s*.066],.007);
  p.box('trim',[1.393,.861,-.413],[.202,.062,.067],.011);
  for(let j=0;j<4;j++)p.tube('rubber',[[1.32+j*.043,.86,-.442],[1.34+j*.043,.841,-.461],[1.583,.789-j*.012,-.45],[1.738,.745,-.431]],.008);
  for(let i=0;i<4;i++){
    const x=1.324+.043*i;
    p.box('graphite',[x,.88,-.421],[.034,.033,.061],.005);
    p.box('rubber',[x,.897,-.414],[.022,.007,.042],.003);
  }
  conduit(p,'rubber',[[1.392,.825,-.437],[1.277,.855,-.438],[1.222,.917,-.393],[1.199,.935,-.311],[1.129,.936,-.252],[1.074,.926,-.259]],.012,[.06,.68]);
  p.id='oilfilter';p.cyl('steel',[1.66,.679,-.197],[1.66,.761,-.197],.046);
  cap(p,[1.66,.76,-.197],.047);
}
function bayLiners(p){
  p.id='unibody';p.feature='undertray';
  // The tray dips beneath the converter housing and rises behind the splitter.
  const at=(x,z,d=0)=>[x,.181+.013*smooth(1.13,1.37,x)+.018*smooth(1.877,2.106,x)+.002*(z/.64)**6+d,z];
  const tray=(u,v,d=0)=>at(mix(.919+.035*v**6,2.085-.046*v*v-.039*v**8,u),.64*v,d);
  for(const d of [0,.011])p.sheet('textile',42,24,(u,v)=>tray(u,2*v-1,d));
  for(const s of sides){
    p.strip('trim',42,u=>tray(u,s),u=>tray(u,s,.011));
    const k=(s+1)/2;
    p.strip('trim',24,u=>tray(k,2*u-1),u=>tray(k,2*u-1,.011));
    for(const x of [1.077,1.512,1.951])hex(p,at(x,.562*s,-.006),.011);
    for(let j=0;j<3;j++)p.edge('rubber',22,t=>at(1.624+.345*t,(.385-.079*j)*s),.006);
  }
  p.feature='';
  for(const s of sides){
    p.id='unibody';
    const cover=(u,v,d=0)=>{
      const x=1.055+u*.469-.026*v**4;
      return [x,.991-(x-1.055)*.139-.007*(2*v-1)**6+d,s*(.435+v*.282-.122*(1-u)**4*(1-v))];
    };
    p.sheet('meshGrid',34,28,(u,v)=>cover(u,v));
    for(const k of [0,1]){
      p.strip('trim',28,t=>cover(t,k),t=>cover(t,k,-.054));
      p.strip('trim',28,t=>cover(k,t),t=>cover(k,t,-.048));
      p.edge('graphite',28,t=>cover(t,k),.006);
      p.edge('graphite',28,t=>cover(k,t),.006);
    }
    p.edge('rubber',20,t=>cover(t,0,.003),.011);
    for(const u of [.167,.925])hex(p,cover(u,.891),.009);
    p.box('trim',[1.123,.894,s*.314],[.175,.119,.331],.024);
    p.tube('rubber',[[1.561,.93,s*.469],[1.524,.937,s*.442],[1.197,.989,s*.411],[1.129,1.02,s*.318],[1.098,1.038,s*.099],[1.097,1.039,0]],.012,false,10,26);
    p.id='tower';
    p.cyl('trim',[1.441,.933,.578*s],[1.441,.95,.578*s],.083,.072,40);
    p.cyl('rubber',[1.441,.95,.578*s],[1.441,.955,.578*s],.043,.041,32);
    hex(p,[1.441,.954,.578*s],.013);
  }
  p.id='suction';
  // Low side goes from the bulkhead to the compressor, not the condenser.
  conduit(p,'alloy',[[1.021,.845,-.402],[1.205,.814,-.445],[1.532,.818,-.427],[1.623,.86,-.406],[1.672,.863,-.357],[1.677,.831,-.318]],.014,[.71,.92]);
  conduit(p,'rubber',[[1.677,.831,-.318],[1.751,.816,-.321],[1.808,.702,-.315],[1.775,.548,-.289],[1.705,.472,-.302],[1.66,.46,-.288],[1.654,.456,-.251]],.014,[.038,.877]);
  p.cyl('steel',[1.621,.848,-.405],[1.621,.898,-.405],.011);
  p.cyl('trim',[1.621,.889,-.405],[1.621,.905,-.405],.016,.016,12);
}
function enclose(p){
  bayLiners(p);
  p.id='unibody';
  p.box('trim',[.971,.729,0],[.127,.701,1.521],.054);
  p.box('rubber',[1.005,1.054,0],[.217,.068,1.439],.026);
  for(let i=-21;i<=21;i++)p.box('void',[1.028,1.089,i*.03],[.068,.003,.011]);
  p.edge('rubber',36,t=>[1.048+.072*(2*t-1)**4,1.079-.049*(2*t-1)**2,(2*t-1)*.78],.012);
  for(const s of sides){
    p.id='rail-body';p.box('jamb',[1.505,.542,.534*s],[1.032,.139,.125],.024);
    p.box('void',[1.479,.634,.728*s],[1.012,.368,.191],.041);
    p.box('trim',[1.34,.822,.622*s],[.726,.138,.322],.047,[0,0,-.096]);
    p.box('rubber',[1.228,.917,.599*s],[.521,.073,.32],.025,[0,0,-.124]);
    p.tube('alloy',[[1.028,1.014,.404*s],[1.133,.947,.509*s],[1.375,.898,.565*s]],.015);
    p.id='tower';p.cyl('jamb',[1.441,.718,.578*s],[1.441,.914,.578*s],.134,.096,36);
    p.cyl('trim',[1.441,.914,.578*s],[1.441,.947,.578*s],.082,.074,32);
    p.ring('graphite',[1.441,.947,.578*s],.071,.004,level,32);
    for(let k=0;k<3;k++)hex(p,[1.441+.074*Math.cos(k*tau/3),.947,.578*s+.074*Math.sin(k*tau/3)]);
    p.id='cool-hose';
    p.tube('rubber',[[1.759,.764,.586*s],[1.851,.734,.499*s],[1.855,.721,.172*s],[1.793,.702,.139*s],[1.708,.702,.157*s],[1.608,.678,.124*s]],.015);
    p.tube('alloy',[[1.114,.722,.432*s],[1.499,.736,.434*s],[1.662,.844,.442*s],[1.814,.798,.427*s],[1.943,.454,.492*s]],.011);
    p.id='unibody';
    p.box('void',[1.863,.6,.632*s],[.246,.368,.273],.038);
    p.box('textile',[1.53,.274,.4*s],[1.023,.036,.422],.012);
  }
  reservoirs(p);electrical(p);
}
// Separate filler necks and symbols, not a colour-only distinction. Position
// reference: X253 owner's manual, illustrations on PDF pp. 351–352.
function reservoirs(p){
  p.id='reservoir';
  const c=[1.738,.772,.558];
  // Cut the ellipsoid at the shoulder, then loft to the off-centre neck.
  // A capped cylinder here would hide a second lid below the removable cap.
  const start=Math.acos(.074/.089),n=48,neck=[1.728,.865,.555];
  p.add('polymer',new T.SphereGeometry(1,n,22,0,tau,start,Math.PI-start).scale(.114,.089,.107),c);
  const shoulder=t=>offset(c,-.114*Math.sin(start)*Math.cos(tau*t),.074,.107*Math.sin(start)*Math.sin(tau*t));
  const loop=(y,r)=>t=>offset(neck,-r*Math.cos(tau*t),y,r*Math.sin(tau*t));
  const rim=loop(0,.039),lip=loop(0,.0268);
  p.strip('polymer',n,shoulder,loop(-.012,.042));
  p.strip('polymer',n,loop(-.012,.042),rim);
  p.strip('polymer',n,rim,lip);
  p.strip('trim',n,lip,loop(-.04,.0268));
  p.ring('polymer',offset(neck,0,-.005,0),.041,.00175,level,n);
  p.edge('polymer',50,t=>offset(c,.1145*Math.cos(tau*t),.003,.1077*Math.sin(tau*t)),.004,true);
  for(const s of sides){
    const at=[1.737,.776,.558+s*.111];
    p.box('polymer',at,[.038,.018,.029],.006);hex(p,offset(at,0,.008,s*.004),.007);
  }
  conduit(p,'rubber',[[1.636,.782,.574],[1.593,.86,.557],[1.611,.913,.491],[1.724,.889,.457],[1.817,.862,.449],[1.951,.744,.514],[2,.725,.502]],.011,[.073,.282,.843]);
  p.cyl('trim',[1.81,.738,.523],[1.883,.722,.501],.017);
  p.cyl('alloy',[1.849,.729,.511],[1.859,.727,.508],.019);
  p.id='cap';cap(p,neck,.046);
  p.id='washer';
  p.box('polymer',[1.744,.741,-.556],[.136,.146,.141],.032);
  p.box('polymer',[1.744,.751,-.556],[.141,.007,.145],.003);
  p.cyl('polymer',[1.744,.795,-.552],[1.756,.839,-.552],.046,.035,36);
  p.cyl('polymer',[1.756,.834,-.552],[1.756,.848,-.552],.038);
  for(const s of sides){
    const at=[1.724,.783,-.556+s*.076];
    p.box('polymer',at,[.034,.013,.034],.005);hex(p,offset(at,0,.005,s*.006),.006);
  }
  // A cylindrical electric pump plugs into a grommet beside the lower sump.
  const pump=(y,z=0)=>[1.824,y,-.568+z];
  p.cyl('rubber',[1.791,.7,-.568],pump(.7),.012);
  p.cyl('trim',pump(.689),pump(.715),.017);
  p.cyl('alloy',pump(.715),pump(.774),.013);
  p.cyl('trim',pump(.766),pump(.784),.014,.011,12);
  p.box('trim',pump(.79),[.017,.018,.019],.003);
  p.cyl('blue',pump(.701,.012),pump(.701,.026),.005);
  conduit(p,'rubber',[pump(.701,.021),pump(.702,.039),pump(.721,.051),pump(.75,.052),[1.809,.796,-.501],[1.783,.817,-.492]],.0037,[.163,.57]);
  const at=(x,y,z)=>[1.756+x,.854+y,-.552+z];
  p.cyl('blue',at(0,-.01,0),at(0,.001,0),.043,.042,46);
  p.ring('blue',at(0,.0004,0),.038,.001,level,48);
  p.box('blue',at(.043,-.003,0),[.022,.008,.026],.003);
  p.box('blue',at(-.04,-.011,0),[.016,.017,.023],.004);
  p.cyl('blue',at(-.043,-.005,-.017),at(-.043,-.005,.017),.004);
  const w=(x,z)=>at(x,.0015,z);
  for(const k of [0,1])p.edge('ceramic',22,u=>w(.008-.018*k-.005*Math.sin(Math.PI*u),(.016+.009*k)*(2*u-1)),.00135);
  for(const s of sides){
    p.cyl('ceramic',w(.008,.016*s),w(-.01,.025*s),.00135);
    for(let i=0;i<4;i++)p.edge('ceramic',5,t=>{
      const u=(i+.565*t)/4;
      return w(.009-.037*u+.011*u*u,.018*s*u*u);
    },.0012);
  }
}
function electrical(p){
  p.id='battery';
  p.box('rubber',[1.123,.802,-.538],[.25,.137,.191],.007);
  for(const y of [.742,.862,.873])p.box('trim',[1.123,y,-.538],[.258,.009,.197],.003);
  for(let j=0;j<6;j++){
    const x=1.024+.0396*j;
    p.box('graphite',[x,.809,-.444],[.006,.1,.009],.002);
    p.cyl('trim',[x,.876,-.556],[x,.881,-.556],.012);
    p.box('rubber',[x,.881,-.556],[.018,.001,.002]);
  }
  for(const s of sides){
    const x=1.12+.073*s,at=(u,h,z)=>[x+u,.877+h,-.601+z];
    p.cyl(s>0?'red':'trim',at(0,0,0),at(0,.005,0),.019);
    p.cyl('steel',at(0,.005,0),at(0,.02,0),.011,.009);
    p.ring('alloy',at(0,.011,0),.011,.0034,level,20);
    p.box('trim',at(.011*s,.01,.011),[.016,.008,.009]);
    p.box('ceramic',at(0,.0015,.055),[.019,.002,.003]);
    if(s>0){
      p.box('ceramic',at(0,.0015,.055),[.003,.002,.019]);
      p.box('red',at(0,.02,0),[.043,.009,.038],.003);
    }
    p.box('graphite',at(0,.003,.104),[.014,.007,.074],.003);
  }
  p.box('trim',[1.12,.882,-.472],[.159,.011,.019],.004);
  p.id='fuses';
  p.box('trim',[1.155,.947,-.585],[.219,.089,.228],.012);
  p.box('rubber',[1.155,.977,-.585],[.224,.008,.23],.003);
  p.box('graphite',[1.155,.991,-.585],[.224,.013,.23],.005);
  for(let i=0;i<7;i++)p.box('trim',[1.092+i*.011,.998,-.573],[.004,.005,.143],.002);
  for(const x of [1.078,1.221])for(const s of sides){
    const z=-.585+.115*s;
    p.box('graphite',[x,.974,z],[.026,.042,.01],.003);
    p.box('rubber',[x,.966,z],[.028,.009,.014],.003);
  }
  p.box('rubber',[1.204,.998,-.565],[.073,.012,.112],.005);
  p.box('red',[1.204,1.007,-.565],[.061,.015,.101],.005);
  p.box('ceramic',[1.204,1.015,-.565],[.031,.003,.006]);p.box('ceramic',[1.204,1.015,-.565],[.006,.003,.031]);
  p.box('red',[1.236,1.008,-.565],[.01,.009,.024],.003);
}
function cooling(p){
  p.id='radiator';p.box('graphite',[1.999,.571,0],[.061,.453,1.038],.015);
  for(let i=0;i<=46;i++)p.box('steel',[2.033,.362+i*.0091,0],[.011,.003,1.008]);
  for(const s of sides)p.box('trim',[1.997,.587,.529*s],[.085,.457,.052],.01);
  p.id='fan';p.ring('trim',[1.936,.535,0],.197,.013,across,54);
  p.cyl('trim',[1.879,.535,0],[1.984,.535,0],.063);
  for(let j=0;j<9;j++)p.sheet('trim',11,6,(u,v)=>{
    const a=j*tau/9-.504*u*u+.308*v,r=.047+u*.146;
    return [1.911+v*.028,.535+Math.cos(a)*r,r*Math.sin(a)];
  });
  p.id='condenser';p.box('steel',[2.064,.591,0],[.034,.422,.964],.01);
  p.id='lt-rad';p.box('graphite',[2.084,.412,0],[.036,.176,.61],.012);
  p.id='cool-hose';
  conduit(p,'rubber',[[1.974,.73,.523],[1.757,.636,.472],[1.736,.632,.279],[1.678,.625,.212],[1.658,.621,.166]],.018,[.061,.873]);
  conduit(p,'rubber',[[1.988,.382,-.52],[1.811,.329,-.449],[1.76,.32,-.188],[1.665,.344,-.14],[1.558,.401,-.133]],.021,[.088,.777]);
}
function motor(p){
  casting(p);
  for(const s of sides){
    p.id='mount';p.box('graphite',[1.401,.467,.184*s],[.227,.034,.123],.008);
    p.cyl('trim',[1.399,.396,.218*s],[1.399,.47,.218*s],.052,.061);
  }
  p.id='sump';p.box('graphite',[1.39,.317,0],[.472,.114,.258],.034);
  p.box('steel',[1.39,.368,0],[.504,.039,.291],.009);
  for(let j=0;j<7;j++)p.box('steel',[1.39,.264,(j-3)*.028],[.368,.014,.009]);
  for(const s of sides)for(let j=0;j<7;j++){
    const a=[1.17+j*.0734,.353,.133*s];
    p.cyl('steel',a,offset(a,0,-.006,0),.012);
    p.cyl('alloy',offset(a,0,-.006,0),offset(a,0,-.012,0),.007,.007,6);
  }
  p.cyl('alloy',[1.571,.277,.093],[1.571,.254,.093],.014);
  p.cyl('copper',[1.571,.254,.093],[1.571,.252,.093],.013);
  p.cyl('steel',[1.571,.252,.093],[1.571,.244,.093],.011,.011,6);
}
function cylinderHead(p){
  headFace(p);
  p.box('graphite',[1.39,.817,0],[.514,.061,.294],.022);
  for(const s of sides){
    p.cyl('trim',[1.154,.838,s*.071],[1.623,.838,s*.071],.039);
    for(let j=0;j<=4;j++)hex(p,[1.183+.104*j,.841,.121*s]);
  }
  for(let i=0;i<4;i++){
    const x=1.39+cylinderPitch*(1.5-i);
    p.id='coil';p.box('trim',[x,.863,0],[.061,.066,.07],.009);
    p.tube('rubber',[[x,.877,.028],[x-.015,.886,.1],[x-.086,.865,.141]],.007);
    p.id='plug';p.cyl('ceramic',[x,.812,0],[x,.867,0],.011);
  }
  p.feature='chainCover';p.id='chain';
  p.box('steel',[1.64,.647,0],[.011,.406,.198],.005);
  for(const s of sides){
    p.box('alloy',[1.645,.633,.081*s],[.007,.342,.012],.003);
    for(let j=0;j<6;j++){
      const a=[1.645,.466+j*.071,.089*s];
      p.cyl('alloy',a,offset(a,.005,0,0),.008,.008,6);
    }
  }
}
export function makeBay(root,m){
  const parts={};
  for(const [key,label,draw] of [['cover','发动机装饰罩',shroud],['air','进排气与增压',ventilate],['radiator','冷却模块',cooling],['walls','机舱边梁及附件',enclose],['block','缸体与油底壳',motor],['head','缸盖与点火线圈',cylinderHead],['accessory','附件轮系',accessories]]){
    const g=parts[key]=group(root,label);const p=new Pen(g,m);draw(p);p.join();
  }
  return parts;
}

// Rigid pivot plus telescopic joint. Coordinates are local to the coach, so
// rotating the entire exhibit does not move a floor anchor or stretch a strut.
export function makeSupports(root,leaves,m){
  const supports=[],holder=group(root,'两盖伸缩支撑杆');
  const up=new T.Vector3(0,1,0);
  for(const s of sides)for(const hood of [false,true]){
    const id=hood?'hood':'hatch',leaf=leaves[id];
    const [anchor,tip]=hood?[[1.656,.912,s*.673],[1.167,1.079,s*.684]]:hatchAnchors(s);
    const body=V(anchor),moving=V(tip).sub(V(panels[id].pivot));
    const part=hood?'hinge':'lift-motor';
    const link=(r,mat)=>{
      const mesh=new T.Mesh(new T.CylinderGeometry(r,r,1,12),mat);mesh.userData.part=part;
      if(hood)mesh.userData.feature='hoodProp';
      mesh.name=part;holder.add(mesh);return mesh;
    };
    supports.push({body,moving,leaf,tube:link(hood?.012:.019,m.trim),rod:link(hood?.006:.009,m.alloy),end:new T.Vector3()});
  }
  const delta=new T.Vector3();
  function updateSupports(){
    for(const {body,moving,leaf,tube,rod,end} of supports){
      leaf.updateMatrix();end.copy(moving).applyMatrix4(leaf.matrix);delta.subVectors(end,body);
      const len=delta.length(),bore=Math.min(leaf===leaves.hood?.417:.283,len*.931);
      tube.position.copy(body).lerp(end,.5*bore/len);tube.scale.y=bore;
      rod.position.copy(body).lerp(end,.5+.5*bore/len);rod.scale.y=len-bore;
      tube.quaternion.setFromUnitVectors(up,delta.normalize());rod.quaternion.copy(tube.quaternion);
    }
  }
  updateSupports();return {supports,holder,updateSupports};
}
