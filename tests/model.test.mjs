import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Raycaster} from 'three';
import {makeChassis} from '../src/model.mjs';
import {partById} from '../src/catalog.mjs';
import {vehicle as v} from '../src/vehicle.mjs';
import {tyreSize} from '../src/physics.mjs';
const near=(a,b)=>assert.ok(Math.abs(a*1000-b)<.1,`${a*1000} ≠ ${b} mm`);
test('3D 车架教学模型所有网格关联有效条目；轴距、轮距、名义轮径和胎宽与资料一致',()=>{
  const {root,wheels}=makeChassis();
  assert.equal(wheels.length,4);
  const ids=new Set();let n=0,base=0;
  root.updateMatrixWorld();
  root.traverse(o=>{
    if(!o.isMesh) return;
    n++; if(!o.userData.detail)base++; ids.add(o.userData.part);
    assert.ok(partById.has(o.userData.part),o.userData.part);
    o.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius),o.userData.part);
  });
  assert.ok(ids.size>=230 && base<480 && n<650,`${ids.size} parts / ${base} regular and ${n-base} on-demand meshes`);
  for(const id of ['tread','rim','disc','damper','rack','tank','muffler','radiator','block','converter','transfer','frontdiff','reardiff','rear-shaft','front-shaft','halfshaft','battery'])assert.ok(ids.has(id),id);
  for(const id of ['hub','tread','sidewall','bolts','valve','belt','input','annulus','output','flexplate','crank'])assert.ok(ids.has(id),id);
  // When the four wheels move outwards, the flange stays attached to its bearing.
  for(const wheel of wheels){
    const own=wheel.children.map(o=>o.userData.part);
    assert.ok(own.includes('spokes')&&own.includes('rim')&&own.includes('sidewall'));
    assert.ok(!own.some(id=>['hub','hub-bearing','disc','pads','caliper'].includes(id)));
  }
  const centers=wheels.map(g=>{
    const b=new Box3().setFromObject(g,true), size=b.getSize(new Vector3());
    near(size.x,tyreSize().diameter);near(size.z,v.tyre[0]); near(b.min.y,0);
    return b.getCenter(new Vector3());
  }).sort((a,b)=>b.x-a.x);
  near(centers[0].x-centers[3].x,v.wheelbase);
  near(Math.abs(centers[0].z-centers[1].z),v.track[0]);
  near(Math.abs(centers[2].z-centers[3].z),v.track[1]);
});

test('近看按完整零件取景，不按原点切断门槛、侧帘或跨过中线的半轴',()=>{
  const {root}=makeChassis();root.updateMatrixWorld();
  const stations=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o.userData.guide)return;
    const {part,station}=o.userData;
    if(!stations.has(part))stations.set(part,new Map());
    const regions=stations.get(part);
    if(!regions.has(station))regions.set(station,new Box3());
    regions.get(station).expandByObject(o,true);
  });
  for(const id of ['halfshaft','disc','damper','rim','cv','boot'])assert.equal(stations.get(id).size,4,id);
  for(const id of ['sill','curtain','pillar-a','pillar-b','sidebag','antiroll'])assert.equal(stations.get(id).size,2,id);
  for(const id of ['subfront','subrear','tank','sunroof','unibody'])assert.equal(stations.get(id).size,1,id);
  for(const id of ['sill','curtain'])for(const b of stations.get(id).values()){
    assert.ok(b.max.x-b.min.x>1.9 && b.min.z*b.max.z>0,id);
  }
  const shafts=[...stations.get('halfshaft').values()];
  assert.ok(shafts.some(b=>b.min.x>1 && b.min.z<0 && b.max.z>.6));
});

test('四个轮端：等速节轴头伸进轮毂，轴承和制动盘不堵轴心，螺栓孔贯通',()=>{
  const {root,wheels}=makeChassis();root.updateMatrixWorld();
  for(const wheel of wheels){
    const {x,y,z}=wheel.position,s=Math.sign(z),station=`${x>0?'front':'rear'}-${s<0?'left':'right'}`;
    const byPart=new Map();
    root.traverse(o=>{
      if(!o.isMesh||o.userData.station!==station)return;
      const id=o.userData.part;
      if(!byPart.has(id))byPart.set(id,[]);
      byPart.get(id).push(o);
    });
    const hit=(id,r=0,a=0)=>{
      const ray=new Raycaster(new Vector3(x+Math.cos(a)*r,y+Math.sin(a)*r,z+s*.2),new Vector3(0,0,-s),0,.42);
      return ray.intersectObjects(byPart.get(id),false).length>0;
    };
    const box=id=>byPart.get(id).reduce((b,o)=>b.expandByObject(o,true),new Box3());
    assert.ok(box('cv').intersectsBox(box('hub')),station+' 轴头与轮毂脱开');
    assert.ok(hit('cv')&&!hit('hub')&&!hit('hub-bearing')&&!hit('disc'),station+' 轴头穿过轮端');
    assert.ok(hit('hub',.028)&&!hit('hub-bearing',.028)&&hit('hub-bearing',.036),station+' 轴承套在轮毂外面');
    assert.ok(hit('disc',.15)&&!hit('disc',.025));
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5+.3;
      assert.ok(hit('bolts',.051,a)&&!hit('disc',.051,a)&&!hit('hub',.051,a)&&!hit('spokes',.051,a),station+' 螺栓孔 '+j);
      assert.ok(hit('hub',.051,a+.3)&&hit('disc',.051,a+.3),station+' 法兰与制动盘接触面');
    }
  }
});
