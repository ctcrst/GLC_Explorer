// Keep this table independent of Three.js. The dictionary, the static fallback
// and the WebGL room should agree on the same lesson, even if WebGL is denied.
export const sources={
  oil:[9,40],fuel:[9,69],
  lifter:[3,44,47,75],tail:[5,6,75,77],wiper:[3,45,76],
  engine:[9,16,30,37,73],timing:[9,69,72,73],accessory:[9,69,74],boost:[9,17,68],fluid:[12,38],gear:[12,65],nine:[12,65],
  diff:[22,70,71],drive:[4,12,22],steer:[20,36,63],susp:[4,21,29],brake:[19,54],wheel:[35,46,59]
};
export const watch=new Map();
function motion(demo,lab,ids){
  for(const id of ids.split(' '))watch.set(id,{demo,href:'#lab/'+lab});
}
motion('engine','cycle','piston rings oilring pin rod rod-bearing crankpin crank counter main-bearing liner intake-cam exhaust-cam inlet outlet seat spring-v follower plug');
motion('timing','vvt','chain guide tension phaser camvalve');
motion('timing','oil','oilchain');
motion('oil','oil','oilpump oilvalve');
motion('fuel','fuel','hpfp meter');
motion('accessory','cycle','pulley belt alternator tensioner');
motion('accessory','cool','pump');
motion('accessory','climate','acpump');
motion('boost','boost','compressor turbine turbo-shaft turbobearing');
motion('fluid','gears','converter impeller stator runner lockup');
motion('gear','gears/planetary','sun planet carrier annulus');
motion('nine','gears','input output clutches brakepacks vgs valvebody');
motion('drive','split','transfer front-shaft rear-shaft frontdiff halfshaft cv');
motion('diff','turn','reardiff pinion crown spider sidegear');
motion('steer','turn','wheel-steer column joint-steer rack rack-pinion trackrod end arm');
motion('susp','spring','wishbone lower radius knuckle coil-spring damper topmount');
motion('lifter','closures','windowmotor regulator-door guide-window');
motion('tail','closures','tailgate lift-motor');
motion('wiper','closures','blade wiperlink wipermotor');
motion('brake','brake','disc pads caliper hub');
for(const id of ['transfer','rear-shaft','frontdiff'])watch.get(id).station=id;
for(const id of ['piston','inlet','outlet','follower','spring-v','lockup','rack-pinion','damper','pads','spider','sidegear','lift-motor','windowmotor','wipermotor','meter'])watch.get(id).close=true;

// An index term can denote many physical instances. Pick one representative
// explicitly; never infer the identity from a nearby mesh or a paint finish.
export const tools=new Map();
function tray(scope,items){
  for(const [id,tool] of Object.entries(items))tools.set(id,{scope,tool});
}
const direct=`sill seal latch column vent pedal accelerator filter intercooler throttle manifold rail ex-manifold injector ecu oilfilter radiator fan condenser lt-rad cool-hose head coil block mount sump gasket tower suction rail-body reservoir cap washer fuses battery subfront antiroll drop bush subrear five toe catalyst flex muffler tank output converter flexplate rack transfer`;
tray('car',{
  ...Object.fromEntries(direct.split(' ').map(id=>[id,id])),
  hinge:'fl',check:'rr',tailgate:'hatch',unibody:'body',sunroof:'roofPanel','wheel-steer':'hand','belt-seat':'belts',
  halfshaft:'axle1','carrier-r':'knuckle3',eps:'steeringBox',frontdiff:'diff0',reardiff:'diff1','front-shaft':'shaft0','rear-shaft':'shaft1'
});
tray('lifter',{windowmotor:'motor','guide-window':'railL','regulator-door':'drum'});
tray('tail',{'lift-motor':'nut'});
tray('wiper',{blade:'bladeL',wiperlink:'link',wipermotor:'motor'});
tray('wheel',{tread:'tyre',rim:'rim',bolts:'bolt0',valve:'valve'});
tray('engine',{piston:'piston0',rod:'rod0',crank:'crank','main-bearing':'bearings',liner:'liners','intake-cam':'cam0',
  'exhaust-cam':'cam1',inlet:'valve0',outlet:'valve8',seat:'valveSeats','spring-v':'spring0',plug:'plugs'});
tray('accessory',{pulley:'pulley',belt:'belt',alternator:'alternator',pump:'pump',tensioner:'tensioner',acpump:'acpump'});
tray('timing',{chain:'main',guide:'fixed',tension:'tension',phaser:'inGear',camvalve:'inValve',oilchain:'oil'});
tray('oil',{oilpump:'rotor',oilvalve:'pilot'});
tray('fuel',{hpfp:'plunger',meter:'needle'});
tray('diff',{pinion:'pinion',crown:'crown',spider:'upper',sidegear:'right'});
tray('gear',{sun:'sun',planet:'planet1',carrier:'carrier',annulus:'ring'});
tray('boost',{compressor:'cold',turbine:'hot','turbo-shaft':'shaft',turbobearing:'bearing'});
tray('brake',{caliper:'outer',pads:'pad1',disc:'disc',hub:'hub'});
tray('fluid',{input:'shaft',impeller:'pump',runner:'runner',stator:'stator',lockup:'plate1'});
tray('susp',{wishbone:'fork',lower:'arm',radius:'radius',knuckle:'corner',trackrod:'tie','coil-spring':'spring',damper:'rod',topmount:'top'});

export function exhibitEntry({part,entry}={}){
  if(entry==='spread')return {mode:'steps',guide:false,spread:100};
  if(entry==='watch'&&watch.has(part)){
    const {demo,station='',close}=watch.get(part);
    if(demo==='accessory')return {mode:'motion',demo,angle:0,pulley:part==='belt'?'alternator':part,shot:part==='belt'?'auto':'macro'};
    if(demo==='timing'){
      const focus=({phaser:'pair',camvalve:'inGear',oilchain:'pumpGear',tension:'tension',guide:'main'})[part];
      return {mode:'motion',demo,angle:0,chainFocus:focus||'pair',shot:focus?'macro':'auto'};
    }
    const angle=part==='outlet'?630:demo==='engine'?65:demo==='brake'?94:demo==='tail'?102:demo==='wiper'?72:demo==='fuel'?124:demo==='oil'?222:0;
    return {mode:'motion',demo,angle,station,shot:close?'macro':'auto',single:!!close&&(demo==='susp'||demo==='diff'||demo==='tail'),coupling:part==='lockup'?2:1};
  }
  if(entry==='bench'&&tools.has(part)){
    const {scope,tool}=tools.get(part);
    return {mode:'steps',bench:true,scope,tool,inspect:scope==='car',separation:scope==='car'?{}:{[scope]:100}};
  }
  return {};
}
