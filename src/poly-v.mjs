// Front elevation of a longitudinal M274-family drive. The order and which
// side touches each pulley follow [9] printed p.23. Effective radii and centre
// coordinates are examples, not belt-size or service data. Front view: u=-Z,
// v=Y above crank centre, sign=+1 is counterclockwise (smooth belt back).
const tau=2*Math.PI;
const wheel=(id,name,u,v,r,sign=-1)=>({id,name,u:u/1000,v:v/1000,r:r/1000,sign});
export const pulleys=[
  wheel('pulley','曲轴带轮',0,0,74),wheel('tensioner','张紧轮',121,56,32,1),
  wheel('pump','水泵带轮',-99,157,34),wheel('guideRoller','导向轮',132,132,32,1),
  wheel('alternator','发电机带轮',206,144,27),wheel('acpump','空调压缩机带轮',201,-23,53)
];
export const byWheel=Object.fromEntries(pulleys.map(w=>[w.id,w]));
function tangent(a,b){
  const u=b.u-a.u,v=b.v-a.v,d=Math.hypot(u,v),h=b.sign*b.r-a.sign*a.r;
  const theta=Math.atan2(v,u)-Math.asin(h/d),du=Math.cos(theta),dv=Math.sin(theta);
  const length=Math.sqrt(d*d-h*h);
  return {length,from:theta-a.sign*Math.PI/2,to:theta-b.sign*Math.PI/2,
    point:t=>({u:a.u+a.sign*a.r*dv+du*t*length,v:a.v-a.sign*a.r*du+dv*t*length,du,dv})};
}
function wrap(w,from,to){
  const sweep=w.sign*((w.sign*(to-from)+tau*2)%tau);
  return {sweep,length:w.r*Math.abs(sweep),point(t){
    const a=from+t*sweep,c=Math.cos(a),s=Math.sin(a);
    return {u:w.u+w.r*c,v:w.v+w.r*s,du:-w.sign*s,dv:w.sign*c};
  }};
}
function construct(){
  const lines=pulleys.map((a,i)=>tangent(a,pulleys[(i+1)%pulleys.length]));
  const segments=pulleys.flatMap((w,i)=>[wrap(w,lines.at(i-1).to,lines[i].from),lines[i]]);
  let length=0;
  for(const p of segments){p.start=length;length+=p.length;}
  function at(s){
    const distance=((s%length)+length)%length;
    const p=segments.findLast(p=>p.start<=distance);
    return p.point((distance-p.start)/p.length);
  }
  return {segments,length,at};
}
export const drivePath=construct();
export function beltMotion(angle,rpm=1800){
  const distance=angle*Math.PI/180*byWheel.pulley.r;
  const state={distance,speed:tau*byWheel.pulley.r*rpm/60,rpm:{},spin:{}};
  for(const w of pulleys){
    state.spin[w.id]=w.sign*distance/w.r;
    // Relative to crankshaft direction; a negative result means belt back.
    state.rpm[w.id]=-w.sign*rpm*byWheel.pulley.r/w.r;
  }
  return state;
}
