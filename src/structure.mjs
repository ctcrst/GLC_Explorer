import * as T from 'three';
import {vehicle} from './vehicle.mjs';
import {tyreSize} from './physics.mjs';

// Transparent teaching cutaway. The envelope is constrained, but the split between overhangs,
// individual sections, door hardware, ghost seat forms and restraint volumes are illustrative.
// Coordinates: m; +X front; +Y up; -Z driver's side on a left-hand-drive vehicle.
export function addStructure({add,box,cyl,tube,setPlace}){
  const [length,width,height]=vehicle.dimensions.map(n=>n/1000);
  const axle=vehicle.wheelbase/2000,back=-axle-.95,nose=back+length,edge=width/2,hub=tyreSize().diameter/2000;
  const origin=[0,0,0];
  function beam(id,m,p,q,dy,dz,round=.009){
    const a=new T.Vector3(...p),b=new T.Vector3(...q),delta=b.clone().sub(a);
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),delta.clone().normalize());
    box(id,m,a.lerp(b,.5).toArray(),[delta.length(),dy,dz],round,rot);
  }
  // By default this makes non-pickable translucent sheets that never block cabin selection.
  function sheet(pairs,id='unibody',finish='ghost'){
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(pairs.flat(2),3));
    const triangles=[];
    for(let i=0;i<2*(pairs.length-1);i+=2)triangles.push(i,i+1,i+2,i+2,i+1,i+3);
    mesh.setIndex(triangles);mesh.computeVertexNormals();add(id,finish,mesh,origin);
  }
  const span=([x,y,z])=>[[x,y,-z],[x,y,z]];
  const roof=[[-1.885,1.568,.65],[-1.55,1.616,.673],[-.67,height,.683],[-.18,1.652,.68],[.19,1.593,.653]];
  const bonnet=[[.895,1.078,.81],[1.63,.977,.788],[2.035,.877,.707],[nose,.714,.596],[nose,.327,.605]];
  const rear=[[back,.316,.659],[back,.751,.703],[-2.299,1.092,.783],roof[0]];
  sheet(roof.map(span));sheet(bonnet.map(span));sheet(rear.map(span));sheet([roof.at(-1),bonnet[0]].map(span));
  // Arched roof bows, cowl, rear opening and cross-car links. Leave the centre tunnel open.
  for(const [x,y,z] of [roof[0],roof.at(-1),[.887,1.062,.806],[-2.292,1.086,.789],[-2.284,.53,.786]]){
    box('unibody','body',[x,y-.016,0],[.064,.048,2*z],.015);
  }
  for(const [x,y] of [[-.39,1.59],[-1.343,1.583]])box('unibody','cast',[x,y,0],[.079,.041,1.33],.011);
  box('unibody','body',[-2.278,.418,0],[.086,.104,1.484],.018);
  for(const s of [-1,1]){
    setPlace(s<0?'left':'right');
    const point=(x,y,z)=>[x,y,s*z];
    const side=points=>points.map(p=>point(...p));
    const frame=(id,points,h,w,m='body')=>{
      const row=side(points);
      for(let j=1;j<row.length;j++)beam(id,m,row[j-1],row[j],h,w);
    };
    const pillarFoot=point(.898,.398,.818);
    const arch=roof.map(([x,y,z])=>[x,Math.min(y-.02,1.614),z]);
    frame('unibody',arch,.061,.075);
    frame('pillar-a',[[.9,.365,.816],[.899,.982,.848],[.853,1.079,.804],[.304,1.519,.686],[.173,1.57,.646]],.086,.064);
    frame('pillar-b',[[-.29,.372,.819],[-.311,1.047,.861],[-.363,1.597,.68]],.107,.059,'cast');
    frame('pillar-c',[[-.925,.374,.804],[-1.051,.744,.833],[-1.248,.978,.879],[-1.401,1.591,.67]],.103,.068);
    frame('pillar-c',[[-2.264,.455,.768],[-2.23,1.06,.789],[-1.878,1.545,.651]],.11,.083);
    frame('unibody',[[-2.25,.604,.763],[-2.033,.714,.79],[-1.874,.888,.808],[-1.213,.888,.856]],.11,.06);
    frame('unibody',[[.888,1.005,.833],[1.619,.895,.838],[2.018,.816,.746],[2.167,.547,.663]],.062,.056);
    frame('unibody',[[.843,.373,.75],[.893,.382,.82]],.087,.09);
    box('unibody','body',point(.018,.374,.809),[1.945,.106,.096],.023);
    cyl('unibody','cast',pillarFoot,point(.86,.579,.673),.039);
    // Shoulder, window glazing, shallow crown of the bonnet, tail and front edges.
    const shoulder=[[-2.286,1.053,.807],[-1.298,1.017,.884],[-.311,1.024,.902],[.893,1.041,.854]];
    sheet(shoulder.map((p,i)=>[point(...p),point(...[roof[0],arch[1],arch[3],arch[4]][i])]));
    sheet([[-.926,.335,.916],[-.28,.334,.922],[.909,.33,.918]].map(([x,y,z],i)=>[point(x,y,z),point(...shoulder[i+1])]));
    const character=[[-2.343,.929,.765],[-1.584,.963,.908],[-.33,.984,edge-.009],[.89,.988,.92],[1.735,.907,.884],[2.168,.76,.746]];
    // Straight segments on this one crease preserve the specified maximum width.
    const beltLine=side(character);
    for(let k=1;k<beltLine.length;k++)cyl('unibody','outline',beltLine[k-1],beltLine[k],.009,.009,12);
    tube('unibody','outline',side(shoulder),.012);
    tube('unibody','outline',side(bonnet.slice(0,4).map(([x,y,z])=>[x-.018,y,z])),.008);
    tube('unibody','outline',side([[nose-.018,.714,.596],[nose-.009,.515,.605],[nose-.02,.322,.615]]),.008);
    tube('unibody','outline',side([[-2.363,.316,.659],[-2.349,.748,.718],[-2.281,1.096,.778],[-1.877,1.568,.65]]),.011);
    for(const x of [-axle,axle]){
      const arc=Array.from({length:21},(_,j)=>{
        const a=Math.PI*j/20;
        return point(x+.427*Math.cos(a),hub+.453*Math.sin(a),edge-.018);
      });
      tube('unibody','cast',arc,.017);
      sheet(arc.map(p=>[p,[p[0],p[1]+.067,p[2]-.016*s]]));
    }
    tube('unibody','outline',side([[-2.364,.31,.657],[-2.282,.305,.822],[-1.866,.367,.93]]),.012);
    tube('unibody','outline',side([[1.864,.364,.93],[2.117,.291,.843],[nose-.02,.322,.615]]),.012);
    tube('unibody','outline',side([[-1.008,.37,.924],[-.74,.278,.912],[.75,.278,.912],[1.008,.37,.924]]),.016);
    sheet([[point(1.056,1.05,.816),point(1.054,.948,.904)],[point(1.636,.979,.79),point(1.64,.872,.911)],[point(2.034,.877,.706),point(2.079,.752,.812)]]);
    // Side closure: hinges, check strap, lock, cable regulator and guides on a typical front door.
    for(const y of [.534,.884]){
      box('hinge','alloy',point(.859,y,.869),[.103,.058,.051],.009);
      cyl('hinge','copper',point(.87,y-.049,.883),point(.87,y+.049,.883),.017);
    }
    beam('check','iron',point(.91,.723,.845),point(.751,.736,.884),.026,.024,.004);
    box('latch','iron',point(-.234,.887,.886),[.082,.102,.048],.015);
    box('latch','polished',point(-.263,.884,.913),[.039,.035,.018],.004);
    frame('seal',[[.819,.966,.886],[.768,1.102,.804],[.182,1.515,.692],[-.283,1.544,.694],[-.249,1.025,.874]],.021,.022,'rubber');
    for(const x of [.013,.594]){
      box('guide-window','alloy',point(x,.72,.875),[.032,.458,.026],.007);
      for(const y of [.512,.924])cyl('regulator-door','iron',point(x,y,.874),point(x,y,.895),.021);
      box('regulator-door','copper',point(x,.857,.872),[.068,.048,.035],.008);
    }
    for(const d of [-1,1])cyl('regulator-door','iron',point(.013,.718+d*.206,.891),point(.594,.718-d*.206,.891),.004);
    box('windowmotor','motor',point(.283,.617,.86),[.084,.134,.045],.018);
    cyl('regulator-door','cast',point(.291,.696,.844),point(.291,.696,.897),.059);
    cyl('regulator-door','copper',point(.291,.696,.897),point(.291,.696,.91),.03);
    // Tailgate supports and a rotation marker at the hinge, not the motor's OEM mounting point.
    cyl('tailgate','dark',point(-2.185,1.07,.746),point(-2.041,1.326,.682),.022);
    cyl('tailgate','polished',point(-2.041,1.326,.682),point(-1.958,1.468,.643),.012);
    cyl('lift-motor','motor',point(-1.874,1.558,.456),point(-1.874,1.558,.585),.037);
    // Restraints: the coloured objects mark packing regions, not inflated bags or deployment paths.
    tube('curtain','safe',side([[.692,1.207,.737],[.224,1.513,.638],[-.41,1.55,.639],[-1.423,1.538,.608]]),.021);
    box('sidebag','safe',point(-.168,.995,.676),[.075,.209,.046],.019,[0,0,.141]);
    box('pretensioner','safe',point(-.29,.508,.775),[.109,.126,.068],.021);
    box('belt-seat','iron',point(-.338,1.261,.74),[.078,.061,.053],.013);
    for(const d of [-1,1]){
      const z=s*.438+d*.14;
      tube('isofix','copper',[[-1.189,.72,z-.024],[-1.133,.72,z-.024],[-1.133,.72,z+.024],[-1.189,.72,z+.024]],.007);
    }
    const belt=[[-.28,.517,.767],[-.338,1.265,.737],[-.147,1.203,.672],[.082,.597,.167],[.085,.546,.712]];
    const beltPairs=side(belt).map(([x,y,z])=>[[x-.021,y,z],[x+.021,y,z]]);
    sheet(beltPairs,'belt-seat','band');
    // Ghost seats make the location of the restraints legible while keeping drivetrain visible.
    for(const [x,y] of [[.066,.553],[-.987,.677]]){
      box('unibody','ghost',point(x,y,.432),[.438,.129,.506],.055);
      box('unibody','ghost',point(x-.232,y+.332,.432),[.126,.612,.476],.059,[0,0,.18]);
      box('unibody','ghost',point(x-.295,y+.703,.432),[.115,.167,.243],.049,[0,0,.15]);
    }
    frame('sunroof',[[.055,1.589,.519],[-.64,1.612,.531],[-1.416,1.592,.524]],.028,.03,'iron');
  }
  setPlace('');
  // Steering wheel centre + passenger dash + driver's lower dashboard.
  cyl('frontbag','safe',[.57,.911,-.429],[.539,.938,-.429],.079);
  box('frontbag','safe',[.773,.964,.414],[.124,.084,.31],.028);
  box('knee','safe',[.697,.719,-.43],[.073,.09,.277],.021);
  box('srs','safe',[.676,.681,0],[.137,.055,.137],.014);
  for(const [x,y] of [[.04,1.591],[-1.428,1.593]])box('sunroof','iron',[x,y,0],[.036,.021,1.037],.008);
  // Two near-horizontal parked wipers on the sloping windscreen.
  for(const z of [-.642,.017]){
    cyl('blade','iron',[.881,1.083,z+.513],[.805,1.154,z+.268],.012);
    cyl('blade','rubber',[.829,1.134,z],[.781,1.174,z+.531],.012);
    cyl('wiperlink','cast',[.881,1.083,z+.513],[.851,1.012,z+.513],.015);
  }
  cyl('wiperlink','iron',[.85,1.012,-.13],[.85,1.012,.53],.009);
  cyl('wipermotor','motor',[.851,1.01,.045],[.851,.976,.184],.041);
}
