import * as T from 'three';
import {cylinderPitch,sleeve} from './crank.mjs';
import {vehicle} from './vehicle.mjs';

// Location models, not production geometry. All four bores, the gasket, the cams
// and the valve groups use the same longitudinal pitch as the moving crank train.
const normalX=[0,Math.PI/2,0],normalY=[Math.PI/2,0,0];
const cylinders=Array.from({length:4},(_,i)=>1.39+(1.5-i)*cylinderPitch);
const sides=[-1,1];

function valveTrain({box,cyl,tube,ring,add}){
  const plate=new T.Shape();
  plate.moveTo(-.25,-.14);plate.lineTo(.25,-.14);plate.lineTo(.25,.14);plate.lineTo(-.25,.14);plate.closePath();
  for(const x of cylinders){
    const hole=(dx,z,r)=>{const arc=new T.Path();arc.absarc(x-1.39+dx,z,r,0,2*Math.PI);plate.holes.push(arc);};
    hole(0,0,vehicle.bore/2000+.0005);
    for(const sign of sides){hole(.048,.096*sign,.008);hole(-.01,.066*sign,.006);}
  }
  add('gasket','heat',new T.ExtrudeGeometry(plate,{depth:.003,curveSegments:16,bevelEnabled:false}),[1.39,.698,0],normalY);
  for(const sign of sides){
    const z=sign*.071,id=sign<0?'intake-cam':'exhaust-cam';
    cyl(id,'polished',[1.13,.823,z],[1.652,.823,z],.013);
    for(const [i,x] of cylinders.entries()){
      for(const offset of [-.019,.019]){
        const v=x+offset,valve=sign<0?'inlet':'outlet';
        // Four valves per cylinder; on this static locator all are drawn seated.
        cyl(valve,'polished',[v,.701,.017*sign],[v,.711,.021*sign],.015,.005);
        cyl(valve,'polished',[v,.709,.02*sign],[v,.795,.05*sign],.0038,.0038,12);
        ring('seat','heat',[v,.703,.017*sign],.0155,.0028,[Math.PI/2+.34*sign,0,0]);
        tube('spring-v','spring',Array.from({length:41},(_,j)=>[v+.013*Math.cos(j*Math.PI/4),.735+.00132*j,.029*sign+.00048*j*sign+.013*Math.sin(j*Math.PI/4)]),.00215,6);
        cyl('spring-v','cast',[v,.784,.046*sign],[v,.789,.048*sign],.016);
        box('follower','alloy',[v,.796,.081*sign],[.012,.01,.072],.003);
        cyl('follower','iron',[v-.008,.802,z],[v+.008,.802,z],.008,.008,12);
        cyl('lash','cast',[v,.75,.109*sign],[v,.789,.109*sign],.009);
        cyl('lash','polished',[v,.787,.109*sign],[v,.795,.109*sign],.005);
        const angle=(i%2?1:-1)*.65;
        cyl(id,'alloy',[v-.007,.823,z],[v+.007,.823,z],.014);
        cyl(id,'alloy',[v-.007,.833,z+.011*angle],[v+.007,.833,z+.011*angle],.012);
      }
      cyl(id,'cast',[x-.04,.823,z],[x-.031,.823,z],.018);
    }
    cyl('phaser','cast',[1.605,.823,z],[1.65,.823,z],.055);
    ring('phaser','copper',[1.65,.823,z],.045,.006,normalX);
    cyl('camvalve','alloy',[1.641,.823,z],[1.699,.823,z],.022);
    box('camvalve','dark',[1.698,.845,z],[.025,.047,.029],.005);
    cyl('camsensor','iron',[1.573,.834,z],[1.573,.887,z],.012);
    box('camsensor','dark',[1.561,.887,z],[.045,.023,.025],.004);
    tube('guide','iron',[[1.625,.498,.054*sign],[1.625,.624,.089*sign],[1.625,.765,.125*sign]],.011);
  }
  // Chain pitch radii of the cam sprockets are twice that of the crank sprocket.
  const x=1.625,top=.823,bottom=.463,offset=.071,r=.059;
  const a=Math.atan2(offset,top-bottom)+Math.asin((r/2)/Math.hypot(offset,top-bottom));
  const loop=[];
  function arc(y,z,r,start,end){
    for(let i=0;i<=14;i++){
      const t=start+(end-start)*i/14;loop.push([x,y+r*Math.cos(t),z+r*Math.sin(t)]);
    }
  }
  arc(top,offset,r,0,Math.PI/2+a);arc(bottom,0,r/2,Math.PI/2+a,Math.PI*1.5-a);arc(top,-offset,r,Math.PI*1.5-a,Math.PI*2);
  loop.forEach(([x,y,z],j)=>{
    const [,yy,zz]=loop[(j+1)%loop.length];
    box('chain','alloy',[x,(y+yy)/2,(z+zz)/2],[.017,Math.hypot(yy-y,zz-z)+.001,.009],0,[Math.atan2(zz-z,yy-y),0,0]);
  });
  ring('chain','iron',[x,bottom,0],r/2-.006,.006,normalX);
  cyl('tension','cast',[x,.644,-.154],[x,.644,-.115],.018);
  cyl('tension','polished',[x,.644,-.117],[x,.644,-.089],.011);
}

function injection({box,cyl,tube,ring}){
  tube('level','cast',[[-.884,.514,.415],[-.864,.418,.404],[-.958,.391,.302]],.006);
  box('level','motor',[-.965,.389,.302],[.09,.045,.051],.012);
  cyl('fuelfilter','alloy',[-.887,.349,.436],[-.887,.485,.436],.057);
  for(const y of [.352,.485])ring('fuelfilter','cast',[-.887,y,.436],.056,.006,normalY);
  box('canister','dark',[-1.035,.431,-.696],[.264,.15,.116],.024);
  for(const x of [1.186,1.259])cyl('purge','dark',[x,.692,-.309],[x,.692,-.28],.013);
  cyl('purge','cast',[1.18,.691,-.308],[1.269,.691,-.308],.024);
  cyl('hpfp','alloy',[1.138,.817,-.071],[1.138,.931,-.071],.036);
  cyl('hpfp','iron',[1.138,.839,-.071],[1.138,.851,-.071],.049);
  // Topological routing to distinguish the two sides of the pump, not a service diagram.
  tube('lp-line','motor',[[-.887,.48,.436],[-.887,.568,.436],[-.746,.567,.415],[-.49,.339,.359],[-.451,.322,-.466],
    [-.301,.306,-.524],[.664,.307,-.524],[.836,.353,-.473],[.924,.658,-.362],[1.003,.83,-.251],[1.083,.876,-.103],[1.138,.876,-.086]],.009);
  tube('hp-line','heat',[[1.138,.921,-.088],[1.132,.924,-.168],[1.127,.798,-.176]],.008);
  for(const y of [.914,.817])cyl('hp-line','polished',[1.128,y,-.175],[1.128,y+.011,-.175],.014,.014,6);
  cyl('meter','dark',[1.138,.905,-.071],[1.083,.905,-.071],.021);
  cyl('railpressure','alloy',[1.64,.798,-.176],[1.673,.798,-.176],.018,.018,6);
  box('railpressure','dark',[1.682,.798,-.176],[.026,.027,.028],.004);
  for(const x of cylinders){
    cyl('injector','cast',[x,.796,-.17],[x,.727,-.058],.014,.01);
    cyl('injector','polished',[x,.727,-.058],[x,.706,-.034],.008,.004);
    box('injector','dark',[x,.796,-.143],[.024,.035,.028],.004);
    cyl('plug','polished',[x,.701,0],[x,.729,0],.007);
    cyl('plug','cast',[x,.721,0],[x,.742,0],.011,.011,6);
    cyl('plug','body',[x,.742,0],[x,.793,0],.009,.006);
    cyl('plug','copper',[x,.79,0],[x,.842,0],.005);
    for(let k=0;k<5;k++)ring('plug','body',[x,.758+k*.005,0],.007,.0016,normalY);
  }
  for(const x of [1.273,1.488]){
    cyl('knock','dark',[x,.575,-.16],[x,.575,-.19],.026);
    cyl('knock','polished',[x,.575,-.18],[x,.575,-.197],.01,.01,6);
    box('knock','dark',[x+.024,.59,-.185],[.038,.022,.017],.003);
  }
  cyl('ckp','cast',[1.127,.455,.19],[1.155,.455,.225],.012);
  box('ckp','dark',[1.166,.456,.233],[.037,.025,.027],.006);
  box('ecu','alloy',[1.72,.798,-.399],[.201,.043,.186],.008);
  for(let i=0;i<11;i++)box('ecu','cast',[1.64+i*.016,.825,-.401],[.005,.02,.154]);
  for(const z of [-.35,-.45])box('ecu','dark',[1.608,.797,z],[.046,.044,.069],.008);
}

function charging({box,cyl,tube,ring,core}){
  cyl('vacpump','cast',[1.055,.818,.071],[1.128,.818,.071],.059);
  ring('vacpump','alloy',[1.056,.818,.071],.045,.007,normalX);
  tube('vacpump','dark',[[1.079,.85,.096],[1.052,.878,-.096],[1.117,.711,-.243],[1.217,.668,-.257]],.008);
  cyl('vacpump','dark',[1.216,.668,-.257],[1.387,.668,-.257],.032);
  cyl('wastegate','cast',[1.435,.734,.331],[1.524,.734,.331],.042,.036);
  cyl('wastegate','polished',[1.436,.734,.331],[1.326,.697,.318],.007);
  cyl('wastegate','heat',[1.326,.697,.318],[1.319,.635,.28],.012);
  cyl('wastegate','alloy',[1.317,.635,.274],[1.317,.635,.29],.024);
  cyl('diverter','dark',[1.495,.649,.338],[1.515,.69,.401],.029);
  box('diverter','cast',[1.517,.69,.399],[.057,.047,.029],.007);
  core('intercooler',[1.484,.511,-.312],[.139,.148,.209],'blue');
  tube('intercooler','iron',[[1.467,.568,.327],[1.574,.456,.286],[1.81,.421,.131],[1.808,.397,-.192],[1.561,.517,-.306]],.032);
  ring('throttle','cast',[1.394,.561,-.278],.048,.01,normalX);
  cyl('throttle','copper',[1.406,.548,-.278],[1.411,.551,-.278],.043);
  cyl('throttle','iron',[1.397,.494,-.278],[1.397,.626,-.278],.009);
  box('throttle','dark',[1.397,.613,-.287],[.057,.047,.067],.008);
  cyl('map','dark',[1.333,.58,-.273],[1.333,.627,-.273],.014);
  box('map','iron',[1.32,.627,-.274],[.049,.03,.027],.004);
  for(const [id,x,y] of [['o2front',1.298,.601],['o2rear',1.048,.418]]){
    cyl(id,'cast',[x,y,.31],[x,y+.035,.374],.013);
    cyl(id,'alloy',[x,y+.014,.337],[x,y+.023,.35],.019,.019,6);
    tube(id,'iron',[[x,y+.035,.374],[x-.016,y+.054,.395],[x-.046,y+.091,.388]],.005);
  }
  core('lt-rad',[2.159,.599,0],[.03,.2,.775],'blue');
  cyl('lt-pump','iron',[1.854,.521,-.46],[1.926,.521,-.46],.045);
  cyl('lt-pump','motor',[1.925,.521,-.46],[1.965,.521,-.46],.055);
  for(const x of [1.925,1.96])ring('lt-pump','cast',[x,.521,-.46],.054,.003,normalX);
  box('lt-pump','dark',[1.879,.562,-.46],[.037,.028,.035],.004);
  cyl('lt-pump','cast',[1.965,.521,-.46],[1.988,.521,-.46],.015);
  cyl('lt-pump','cast',[1.94,.501,-.43],[1.94,.455,-.43],.015);
  tube('lt-hose','blue',[[1.985,.521,-.46],[2.086,.52,-.462],[2.156,.545,-.378]],.012);
  tube('lt-hose','blue',[[1.94,.46,-.43],[1.919,.437,-.43],[1.655,.469,-.418],[1.503,.497,-.401]],.012);
  tube('lt-hose','blue',[[2.156,.666,.378],[2.176,.753,.39],[2.164,.78,-.412],[1.938,.719,-.55],[1.659,.481,-.535],[1.482,.54,-.409]],.011);
}

function fluids({add,box,cyl,tube,ring,core}){
  cyl('pickup','cast',[1.337,.264,0],[1.337,.287,0],.059,.027);
  tube('pickup','iron',[[1.337,.282,0],[1.433,.302,0],[1.562,.303,0]],.013);
  for(const y of [.31,.463])ring('oilchain','cast',[1.602,y,0],.033,.005,normalX);
  for(const s of sides)box('oilchain','iron',[1.602,.386,s*.033],[.012,.154,.008]);
  cyl('oilpump','alloy',[1.493,.31,0],[1.586,.31,0],.059);
  cyl('oilpump','iron',[1.58,.31,0],[1.613,.31,0],.018);
  cyl('oilvalve','dark',[1.538,.314,.047],[1.538,.314,.109],.02);
  cyl('oilfilter','cast',[1.579,.621,-.202],[1.579,.757,-.202],.045);
  cyl('oilfilter','dark',[1.579,.745,-.202],[1.579,.778,-.202],.048,.048,12);
  cyl('bypass','heat',[1.579,.696,-.202],[1.579,.758,-.202],.012);
  ring('bypass','iron',[1.579,.736,-.202],.015,.004,normalY);
  core('oilcooler',[1.575,.559,-.187],[.11,.124,.081],'alloy');
  cyl('gallery','heat',[1.158,.519,.094],[1.611,.519,.094],.009);
  for(const x of cylinders){
    cyl('gallery','heat',[x-.046,.519,.094],[x-.046,.47,0],.006);
    tube('jet','copper',[[x,.519,.094],[x,.525,.049],[x,.533,.034],[x,.55,.028]],.004);
    ring('jet','alloy',[x,.522,.089],.01,.004,normalX);
    add('jacket','blue',sleeve(.0475,.052,.125),[x,.6275,0]);
  }
  for(const s of sides)cyl('jacket','blue',[1.199,.665,.059*s],[1.568,.665,.059*s],.01);
  tube('turbobearing','copper',[[1.423,.519,.094],[1.415,.766,.206],[1.425,.705,.273],[1.425,.64,.28]],.007);
  tube('turbobearing','heat',[[1.424,.62,.28],[1.412,.471,.252],[1.37,.389,.147]],.011);
  box('pcv','dark',[1.292,.602,-.173],[.171,.137,.057],.025);
  tube('pcv','iron',[[1.225,.442,-.129],[1.236,.518,-.15],[1.236,.552,-.179]],.016);
  tube('pcv-part','dark',[[1.234,.596,-.173],[1.229,.613,-.201],[1.24,.597,-.28]],.013);
  cyl('pcv-part','motor',[1.24,.611,-.217],[1.24,.611,-.256],.024);
  tube('pcv-full','dark',[[1.355,.624,-.176],[1.404,.673,-.204],[1.619,.688,-.23],[1.827,.748,-.211]],.014);
  cyl('pcv-full','motor',[1.675,.704,-.232],[1.734,.72,-.225],.023);
  cyl('thermostat','cast',[1.624,.507,-.183],[1.711,.507,-.183],.043);
  ring('thermostat','polished',[1.691,.507,-.183],.047,.006,normalX);
  tube('bypass-hose','iron',[[1.675,.534,-.186],[1.645,.595,-.129],[1.635,.755,.017]],.017);
  box('reservoir','body',[1.757,.727,.462],[.219,.162,.204],.047);
  box('reservoir','cast',[1.757,.709,.462],[.224,.018,.208],.008);
  cyl('cap','dark',[1.783,.804,.469],[1.783,.842,.469],.041,.041,12);
  ring('cap','copper',[1.783,.841,.469],.024,.005,normalY);
  cyl('ect','heat',[1.169,.726,-.154],[1.169,.726,-.213],.012);
  box('ect','dark',[1.169,.727,-.218],[.026,.028,.032],.004);
  tube('cool-hose','rubber',[[1.685,.509,-.182],[1.787,.477,-.167],[1.832,.333,-.49],[2.027,.348,-.519]],.022);
  tube('cool-hose','rubber',[[1.661,.747,.042],[1.865,.8,.16],[1.909,.785,.503],[2.028,.707,.521]],.023);
  for(const s of sides)tube('heater-feed','iron',[[1.132,.723,.121+s*.018],[1.01,.752,.193+s*.027],[.913,.825,.136+s*.024],[.636,.824,.067+s*.025]],.013);
}

export function engineDetail(draw){
  const {box,cyl,setPlace}=draw;
  valveTrain(draw);injection(draw);charging(draw);fluids(draw);
  for(const s of sides){
    cyl('balancer','cast',[1.179,.37,s*.066],[1.592,.37,s*.066],.017);
    for(const x of cylinders)cyl('balancer','iron',[x-.029,.37,.076*s],[x+.029,.37,.076*s],.024);
    setPlace(s<0?'left':'right');
    box('mount','cast',[1.306,.472,.249*s],[.118,.056,.198],.012,[s*-.34,0,0]);
    cyl('mount','rubber',[1.306,.377,.314*s],[1.306,.454,.314*s],.073,.054);
    cyl('mount','alloy',[1.306,.361,.314*s],[1.306,.379,.314*s],.077);
    setPlace('');
  }
}
