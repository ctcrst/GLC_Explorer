// Local-space finishes move with each door, seat or rotating disc. Fine details
// are attenuated below a pixel, avoiding glitter and moiré while orbiting.
const grain=`
float seed(vec3 p) {
  p = fract(p * vec3(.1031, .11369, .13787));
  p += dot(p, p.yxz + 19.19);
  return fract((p.x + p.y) * p.z);
}
float fleck(vec3 p) {
  vec3 ip = floor(p), f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(mix(mix(seed(ip),seed(ip+vec3(1,0,0)),f.x),
                 mix(seed(ip+vec3(0,1,0)),seed(ip+vec3(1,1,0)),f.x),f.y),
             mix(mix(seed(ip+vec3(0,0,1)),seed(ip+vec3(1,0,1)),f.x),
                 mix(seed(ip+vec3(0,1,1)),seed(ip+vec3(1,1,1)),f.x),f.y),f.z);
}`;
const finishes={
  wood:`
    float z = vLocal.y + .217*vLocal.z + .183*vLocal.x;
    float knot = fleck(vec3(vLocal.x*9.0, z*29.0, vLocal.z*8.0));
    float g = z + .012*knot + .003*fleck(vLocal*27.0);
    float line = sin(g*768.) + .4*sin(g*1620.);
    float fine = (fleck(vec3(vLocal.x*21.0,g*610.,vLocal.z*15.))-.5);
    diffuseColor.rgb *= vec3(1.33,1.13,.95) * (.55 + .75*knot + detail*(.275*line+.44*fine));`,
  meshGrid:`
    vec2 cell = vLocal.xz*66.;
    vec2 repeat = vec2(1.,1.73205);
    vec2 c = abs(mod(cell,repeat) - repeat*.5);
    vec2 d = abs(mod(cell+repeat*.5,repeat) - repeat*.5);
    vec2 p = dot(c,c)<dot(d,d)?c:d;
    float edge = max(p.x,dot(p,vec2(.5,.866025)));
    float aa = clamp(fwidth(edge)*.56,.018,.27);
    float mesh = smoothstep(.383-aa,.383+aa,edge);
    diffuseColor.rgb *= .027 + 1.16*mesh;
    diffuseColor.rgb += .035*mesh*(1.-smoothstep(.38,.48,edge));`,
  seatInsert:`
    vec2 p=vec2(vLocal.z, vLocal.x+vLocal.y)*173.;
    float t=length(fract(p)-.5);
    float visible = 1.-smoothstep(.20,.94,length(fwidth(p)));
    diffuseColor.rgb *= (1. + detail*.39*(fleck(vLocal*604.)-.5))*(1.-.83*visible*(1.-smoothstep(.075,.293,t)));`,
  friction:`
    float r = length(vLocal.xy);
    float t = min(1.,max(0.,1.-fwidth(r)*1400.));
    diffuseColor.rgb *= 1. + t * (.068*sin(r*5934.0)+.047*sin(r*14671.0));`,
  leather:`diffuseColor.rgb *= 1. + detail*.31*(fleck(vLocal*786.)-.5);`,
  hide:`diffuseColor.rgb *= 1. + detail*.319*(fleck(vLocal*608.)-.5);`,
  textile:`diffuseColor.rgb *= 1. + detail*.54*(fleck(vLocal*515.)-.5);`,
  tyre:`diffuseColor.rgb *= 1. + detail*.28*(fleck(vLocal*760.)-.5);`,
  paint:`diffuseColor.rgb *= 1. + detail*.053*(fleck(vLocal*1380.)-.5);`
};
function surface(shader){
  const finish=finishes[this.name];
  shader.vertexShader='varying vec3 vLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;');
  shader.fragmentShader='varying vec3 vLocal;\n'+(finish.includes('fleck')?grain:'')+'\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      float detail = 1.0-smoothstep(.0004,.0034,length(fwidth(vLocal)));
      ${finish}`);
}

// Long windows reflected in the glass. Use world space, not screen UVs, so
// the reflection moves when either the camera or a hinge is moved.
function fenestration(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
    vec3 p = cameraPosition - inverseTransformDirection(geometryViewDir,viewMatrix)*length(vViewPosition);
    vec2 dist = (vec2(9.,6.5)-p.xz*sign(ray.xz))/max(vec2(.001), abs(ray.xz));
    vec3 hit = p+min(dist.x,dist.y)*ray;
    float u = dist.x < dist.y ? sign(hit.x)*(15.5-hit.z) : (hit.z>0.?hit.x:31.-hit.x);
    float v = hit.y-.14*hit.x;
    vec2 q = vec2(u*(27./62.),v*.84);
    vec2 aa = clamp(fwidth(q)*.55,vec2(.003),vec2(.308));
    vec2 b = abs(fract(q)-.5);
    vec2 panes = smoothstep(vec2(.021,.014)-aa,vec2(.021,.014)+aa,b);
    float grid = (.25+.75*panes.x)*(.48+.52*panes.y);
    float wall = smoothstep(1.5,1.75,hit.y)*(1.-smoothstep(7.,7.4,hit.y));
    float sky = smoothstep(4.75,4.96,v);
    float strength = .2+.8*pow(1.-min(1.,abs(dot(geometryViewDir,normal))),2.);
    vec3 glow = mix(vec3(.038,.037,.036),vec3(.182,.212,.24),sky);
    outgoingLight = mix(outgoingLight,glow*grid,wall*(.21+.52*strength));
    #include <opaque_fragment>`);
}
export function detailFinishes(m){
  for(const name of Object.keys(finishes)){
    m[name].onBeforeCompile=surface;
    m[name].customProgramCacheKey=function(){return 'finish:'+this.name;};
  }
  for(const name of ['glazing','privacy','windshield'])m[name].onBeforeCompile=fenestration;
}
