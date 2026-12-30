const pi=Math.PI,both=[-1,1];
const alongX=[0,pi/2,0],alongY=[pi/2,0,0];

// Tyre reinforcement travels with the rim. The wheel bearing's signal ring and
// the rear parking brake actuator deliberately remain on the fixed hub side.
export function tyreDetail({lathe,box,ring,cyl},s,polar){
  lathe('tyre-belt','cast',[[.347,-.101],[.354,-.098],[.354,.098],[.347,.101],[.347,-.101]],s);
  for(let j=0;j<46;j++){
    const a=2*pi*j/46;
    for(const side of both){
      const b=a+.043*side;
      cyl('tyre-belt','alloy',polar(a,.354,0),polar(b,.354,.097*side),.002,.002,5);
    }
  }
  const half=[[.261,.101],[.299,.119],[.33,.115],[.345,.098],[.347,.07]];
  const cord=[...half.map(([r,z])=>[r,-z]),...half.slice().reverse()];
  lathe('carcass','iron',[...cord,...cord.slice().reverse().map(([r,z])=>[r-.005,z*.98]),cord[0]],s);
  for(const side of both){
    lathe('runflat','copper',[[.262,.102],[.29,.114],[.329,.112],[.346,.095],[.307,.088],[.262,.102]],side);
    ring('bead','alloy',[0,0,.106*side],.265,.008);
    ring('bead','cast',[0,0,.1*side],.264,.005);
  }
  box('tpms','iron',polar(.85,.267,.065),[.022,.059,.033],.005,[0,0,.85]);
  cyl('tpms','cast',polar(.85,.232,.074),polar(.85,.269,.062),.006);
}
export function outboardDetail({box,ring,cyl,tube},x,h,dz,rear){
  ring('speed','iron',[x,h,dz(-.071)],.065,.006);
  cyl('speed','cast',[x,h+.06,dz(-.071)],[x,h+.098,dz(-.087)],.011);
  tube('speed','dark',[[x,h+.095,dz(-.087)],[x+.03,h+.112,dz(-.1)],[x+.066,h+.182,dz(-.174)]],.005);
  if(rear){
    box('epb','dark',[x-.139,h+.052,dz(-.081)],[.084,.125,.046],.017);
    cyl('epb','cast',[x-.14,h+.071,dz(-.09)],[x-.14,h+.071,dz(-.168)],.036);
  }
}
function brakes({cyl,box,ring,tube,setPlace},front,rear,h){
  // Left-hand drive: the accelerator pad is to the right of the brake pad.
  box('accelerator','dark',[.77,.491,-.299],[.024,.151,.064],.009,[0,0,-.39]);
  for(let j=0;j<6;j++)box('accelerator','iron',[.735+j*.008,.437+j*.019,-.299],[.009,.008,.059],0,[0,0,-.39]);
  cyl('accelerator','cast',[.792,.555,-.347],[.792,.555,-.264],.025);
  box('accelerator','motor',[.814,.568,-.299],[.047,.064,.042],.008);
  box('pedal','rubber',[.741,.512,-.458],[.031,.081,.136],.01,[0,0,-.39]);
  cyl('pedal','cast',[.746,.516,-.458],[.833,.785,-.458],.015);
  cyl('pedal','cast',[.819,.736,-.458],[.969,.736,-.458],.009);
  cyl('booster','iron',[.942,.736,-.458],[1.061,.736,-.458],.124,.11,40);
  ring('booster','dark',[1.011,.736,-.458],.118,.007,alongX);
  cyl('master','alloy',[1.061,.736,-.458],[1.249,.736,-.458],.042,.026);
  cyl('master','cast',[1.061,.736,-.458],[1.079,.736,-.458],.062);
  box('fluid','body',[1.136,.811,-.458],[.145,.094,.112],.022);
  cyl('fluid','dark',[1.102,.855,-.458],[1.102,.88,-.458],.039);
  box('abs','alloy',[1.156,.665,-.58],[.145,.139,.089],.008);
  box('abs','dark',[1.154,.661,-.645],[.155,.149,.056],.01);
  for(let i=0;i<4;i++)for(const side of both){
    const x=1.105+i*.034,y=.67+side*.023;
    cyl('solenoids','copper',[x,y,-.625],[x,y,-.579],.013,.013,16);
    cyl('solenoids','iron',[x,y,-.587],[x,y,-.563],.007);
  }
  cyl('returnpump','cast',[1.156,.666,-.538],[1.156,.666,-.448],.048);
  for(const s of both)tube('pipes','cast',[[1.148+s*.032,.736,-.464],[1.137+s*.043,.745,-.54],[1.153+s*.053,.707,-.569]],.005);
  for(const [i,x] of [front,rear].entries())for(const s of both){
    setPlace((i?'rear':'front')+(s<0?'-left':'-right'));
    const ax=x-.14,near=s*.51;
    tube('pipes','cast',[[1.126+.036*i,.672,-.58+.018*s],[1.093,.503,-.547],[1.01,.343,near],[ax,.343,near]],.005);
    tube('pipes','rubber',[[ax,.343,near],[ax-.06,.526,near+s*.045],[ax-.039,h+.125,s*.699],[ax,h+.043,s*.767]],.009);
  }
  setPlace('');
  box('yaw','cast',[.026,.44,0],[.102,.053,.091],.011);
  box('yaw','dark',[.08,.44,0],[.042,.03,.051],.005);
}
function steering({cyl,box}){
  cyl('angle','dark',[.595,.893,-.429],[.635,.861,-.429],.067);
  cyl('angle','copper',[.598,.891,-.429],[.613,.879,-.429],.069);
  cyl('torque','cast',[1.403,.421,-.394],[1.474,.387,-.39],.044);
  cyl('torque','heat',[1.421,.413,-.392],[1.434,.406,-.391],.047);
  cyl('rack-pinion','polished',[1.512,.367,-.383],[1.614,.318,-.383],.025,.025,18);
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    box('rack-pinion','alloy',[1.562+.012*Math.cos(a),.343+.022*Math.cos(a),-.383+.026*Math.sin(a)],[.086,.007,.007],0,[a,0,-.449,'ZXY']);
  }
}
function electrics({box,cyl,tube,ring}){
  box('fuses','dark',[.876,.865,.607],[.238,.047,.114],.012);
  for(let j=0;j<9;j++)for(const side of both)box('fuses',j%2?'blue':'red',[.793+j*.02,.884,.606+side*.023],[.012,.024,.031]);
  box('relay','dark',[1.039,.866,.608],[.061,.073,.061],.006);
  for(const side of both)cyl('relay','copper',[1.029,.83,.608+side*.011],[1.029,.801,.608+side*.011],.004);
  tube('ground','iron',[[.78,.815,.558],[.747,.755,.576],[.792,.525,.374],[1.015,.544,.304],[1.161,.55,.161]],.011);
  cyl('starter','cast',[1.156,.485,-.232],[1.3,.485,-.232],.054);
  cyl('starter','iron',[1.123,.485,-.232],[1.167,.485,-.232],.041,.055);
  cyl('solenoid','copper',[1.163,.545,-.257],[1.275,.545,-.257],.033);
  cyl('solenoid','dark',[1.266,.545,-.257],[1.286,.545,-.257],.034);
  cyl('startergear','iron',[1.1,.485,-.232],[1.156,.485,-.232],.014);
  cyl('startergear','alloy',[1.099,.485,-.232],[1.119,.485,-.232],.021);
  for(let i=0;i<10;i++){
    const a=i*pi/5;
    box('startergear','heat',[1.109,.485+.022*Math.cos(a),-.232+.022*Math.sin(a)],[.018,.006,.006],0,[a,0,0]);
  }
  ring('rectifier','cast',[1.664,.638,-.1],.046,.011,alongX);
  for(let i=0;i<6;i++){
    const a=i*pi/3,y=.638+.046*Math.cos(a),z=-.1+.046*Math.sin(a);
    cyl('rectifier','iron',[1.641,y,z],[1.662,y,z],.008);
  }
  box('regulator','dark',[1.623,.641,-.102],[.038,.073,.064],.007);
  const route=[[1.656,.809,-.4],[1.387,.762,-.358],[1.044,.595,-.374],[.8,.384,-.199],[.769,.239,-.161],[.638,.229,-.145]];
  for(const s of both)tube('can','motor',route.map(([x,y,z])=>[x,y+s*.007,z]),.005);
}
function climate({box,cyl,tube,ring,core}){
  core('condenser',[2.114,.54,0],[.027,.434,.914],'alloy');
  cyl('receiver','cast',[2.113,.329,.506],[2.113,.721,.506],.029);
  box('txv','alloy',[.885,.813,.138],[.067,.076,.061],.008);
  cyl('txv','iron',[.883,.849,.138],[.883,.88,.138],.031);
  core('evaporator',[.803,.824,.034],[.074,.205,.266],'blue');
  tube('suction','iron',[[.837,.847,.102],[.944,.839,.106],[1.251,.568,.369],[1.489,.47,.259],[1.709,.453,.162]],.016);
  core('cabin-filter',[.857,.836,.346],[.049,.172,.239],'body');
  cyl('blower','iron',[.743,.733,.332],[.743,.774,.332],.079);
  ring('blower','cast',[.743,.872,.332],.087,.008,alongY);
  for(let j=0;j<24;j++){
    const a=j*pi/12;
    box('blower','cast',[.743+.081*Math.sin(a),.822,.332+.081*Math.cos(a)],[.009,.097,.022],0,[0,a+.43,0]);
  }
  box('recirc','motor',[.82,.956,.336],[.106,.012,.212],0,[0,0,.43]);
  cyl('recirc','cast',[.82,.956,.215],[.82,.956,.453],.008);
  core('matrix',[.653,.793,.032],[.049,.144,.241],'heat');
  box('blend','motor',[.715,.864,.034],[.101,.013,.238],0,[0,0,-.9]);
  cyl('blend','cast',[.715,.864,-.102],[.715,.864,.168],.009);
  for(const z of [-.635,-.126,0,.126,.635]){
    tube('vent','iron',[[.652,.827,0],[.652,.96,z*.41],[.636,.967,z]],.036);
    ring('vent','polished',[.602,.974,z],.05,.008,alongX);
    for(let j=-2;j<=2;j++)box('vent','dark',[.606,.974+j*.015,z],[.022,.006,.09-Math.abs(j)*.008]);
  }
  tube('drain','dark',[[.807,.746,.117],[.871,.608,.154],[.888,.471,.196],[.821,.257,.212]],.012);
}
export function controlsDetail(draw,front,rear,h){
  brakes(draw,front,rear,h);steering(draw);electrics(draw);climate(draw);
}
export function accessDetail({box,tube,cyl}){
  for(const i of [0,1])tube('kick','motor',[[-2.114,.362+i*.037,-.646],[-2.232,.332+i*.037,-.346],[-2.251,.33+i*.037,.286],[-2.134,.361+i*.037,.603]],.011);
  box('kick','dark',[-2.219,.365,0],[.055,.053,.11],.01);
  cyl('washer','motor',[1.764,.463,.563],[1.764,.536,.563],.031);
  for(const s of both){
    tube('washer','dark',[[1.764,.526,.563],[1.718,.86,.585],[1.344,.938,.515],[.947,1.042,.463],[.907,1.077,.318*s]],.006);
    box('washer','iron',[.907,1.077,s*.318],[.032,.022,.035],.004);
  }
}
