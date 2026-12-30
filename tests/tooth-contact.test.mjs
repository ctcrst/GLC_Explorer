import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outline,planetPose} from '../src/planetary.mjs';
import {teeth} from '../src/physics.mjs';
import {makeChassis} from '../src/model.mjs';
import {Vector3} from 'three';

// Look at the plotted flanks in a rotating frame: the planet's centre is always (105,0).
const profiles=Object.fromEntries(Object.entries(teeth).map(([k,n])=>[k,outline(n,k==='ring')]));
const deg=Math.PI/180;
function nearMesh(profile,angle,offset,x){
  const c=Math.cos(angle),s=Math.sin(angle);
  const vertices=profile.map(([u,v])=>[u*c-v*s+offset,u*s+v*c]);
  const segments=[];
  for(let j=0;j<vertices.length;j++){
    const a=vertices[j],b=vertices[(j+1)%vertices.length];
    if(Math.abs(a[0]-x)<12&&Math.abs(a[1])<42)segments.push([a,b]);
  }
  return segments;
}
const orient=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
function pointGap([x,y],[a,b],[c,d]){
  const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v)));
  return Math.hypot(x-a-t*u,y-b-t*v);
}
function gap(main,planet,phaseError=0,shape=profiles,counts=teeth){
  const [name,,,rotation]=main,[,x,y,spin]=planet;
  const bearing=Math.atan2(y,x),r=Math.hypot(x,y),contact=counts[name]*2.5;
  const gear=nearMesh(shape[name],rotation*deg-bearing,0,contact);
  const sat=nearMesh(shape.planet,(spin+phaseError)*deg-bearing,r,contact);
  let gap=Infinity;
  for(const [a,b] of gear){
    for(const [c,d] of sat){
      if(Math.abs(a[1]-c[1])>13)continue;
      if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0)return 0;
      gap=Math.min(gap,pointGap(a,c,d),pointGap(b,c,d),pointGap(c,a,b),pointGap(d,a,b));
    }
  }
  return gap;
}

test('演示轮系的真实绘制齿廓：三行星的内外啮合均不相穿，故意错半齿时能检出',t=>{
  const reference=planetPose(0,0).bodies;
  for(const main of reference.slice(0,2))assert.equal(gap(main,reference[2],180/teeth.planet),0);
  let min=Infinity,max=0,pairs=0;
  // For each different constraint sweep one relative sun tooth pitch. Also test rigid rotation.
  for(let mode=0;mode<4;mode++){
    const unit=planetPose(1,mode),period=mode===3?360:360/teeth.sun/Math.abs(unit.sun-unit.carrier);
    for(let j=0;j<=36;j++){
      const {bodies}=planetPose(period*j/36,mode);
      for(const main of bodies.slice(0,2))for(const planet of bodies.slice(2,5)){
        const clearance=gap(main,planet);
        min=Math.min(min,clearance);max=Math.max(max,clearance);pairs++;
        assert.ok(clearance>.56&&clearance<.82,`${main[0]}, mode ${mode}, sample ${j}, gap ${clearance}`);
      }
    }
  }
  t.diagnostic(`${pairs} 对采样，最小齿面间隙 ${min.toFixed(3)}–${max.toFixed(3)} 绘图单位（模数 5）`);
});

test('三维底盘四排行星机构的实际网格与已校验的齿廓及装配相位一致',t=>{
  const {root}=makeChassis(),p=new Vector3();root.updateMatrixWorld();
  const tilt=Math.atan(.053),c=Math.cos(tilt),s=Math.sin(tilt);
  let count=0;
  for(let j=0;j<4;j++){
    const row=`row-${4-j}`,x=.257+j*.168,y=.416+.053*x,k=(.114+.044*x)/179;
    const faces={annulus:new Set(),sun:new Set(),planet:new Set()};
    // Project the forward face of each actual merged mesh onto the train's local plane.
    root.traverse(mesh=>{
      const {part,station}=mesh.userData;
      if(station!==row||!Object.hasOwn(faces,part))return;
      const pos=mesh.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        const a=p.x-x,b=p.y-y,d=a*c+b*s;
        if(Math.abs(d-(part==='annulus'?.0545:.033))>1e-6)continue;
        faces[part].add(`${Math.round(-p.z*1000/k)},${Math.round((b*c-a*s)*1000/k)}`);
      }
    });
    for(const [key,dx,dy,angle] of planetPose(0,0).bodies){
      if(key==='carrier')continue;
      const samples=faces[key==='ring'?'annulus':key],cs=Math.cos(angle*deg),sn=Math.sin(angle*deg);
      for(const [a,b] of profiles[key]){
        const u=Math.round((dx+cs*a-sn*b)*1000),v=Math.round((dy+sn*a+cs*b)*1000);
        // Float32 geometry: allow one thousandth of a diagram unit on each axis.
        const present=[0,-1,1].some(i=>[0,-1,1].some(j=>samples.has(`${u+i},${v+j}`)));
        assert.ok(present,`${row} ${key} missing tooth point: ${u},${v}`);count++;
      }
    }
  }
  t.diagnostic(`四排实测齿廓点：${count}`);
});

test('联动四排行星：从实际网格还原齿面，换挡前后扫过全部啮合相位，错齿可检出',async t=>{
  const {createNine,series,states725,shift725}=await import('../src/coach-nine.mjs');
  const {Group}=await import('three');
  const {coachMaterials}=await import('../src/coach-paint.mjs');
  const kit=createNine(new Group(),coachMaterials());
  let pairs=0,low=Infinity,high=0;
  for(const [rowIndex,counts] of series.entries()){
    const {planets,sun,ring,scale}=kit.rows[rowIndex];
    const profiles={};
    for(const [key,g] of Object.entries({sun,ring,planet:planets[0]})){
      const pos=g.children[0].geometry.attributes.position;
      const profile=profiles[key]=outline(counts[key],key==='ring');
      const verts=new Set();
      for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)-.0195)<1e-6){
        verts.add(`${Math.round(pos.getX(i)/scale*1000)},${Math.round(pos.getY(i)/scale*1000)}`);
      }
      for(const [x,y] of profile)assert.ok(verts.has(`${Math.round(x*1000)},${Math.round(y*1000)}`),`${rowIndex} ${key}: ${x},${y}`);
    }
    let bias,angle=0;
    // Sweep one complete relative tooth pitch. Then follow the actual unit
    // through every discrete change including direct drive and reverse.
    const speed=states725[0].rates[rowIndex];
    const period=360/(counts.sun*Math.abs(speed.sun-speed.carrier));
    for(let j=0;j<=46;j++){
      const gear=Math.max(1,j-36);
      if(gear>1)bias=shift725(angle,gear-1,gear,bias);
      angle=j<=36?j*period/36:angle+127.8;
      kit.setAngle(angle,gear,bias);
      for(const [name,g] of [['sun',sun],['ring',ring]])for(const p of planets){
        const main=[name,0,0,g.rotation.z/deg],sat=['planet',p.position.x/scale,p.position.y/scale,p.rotation.z/deg];
        if(!j)assert.equal(gap(main,sat,180/counts.planet,profiles,counts),0);
        const d=gap(main,sat,0,profiles,counts);pairs++;low=Math.min(low,d);high=Math.max(high,d);
        assert.ok(d>.56&&d<.82,`P${rowIndex+1} ${j}: ${name} gap ${d}`);
      }
    }
  }
  t.diagnostic(`P1–P4 共 ${pairs} 对采样，间隙 ${low.toFixed(3)}–${high.toFixed(3)} 绘图单位（模数 5）`);
});
