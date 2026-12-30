import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {rad,tau} from '../src/coach-shape.mjs';
import {createTiming,mainLoop,pumpLoop} from '../src/coach-timing.mjs';

const rig=createTiming(new Group(),coachMaterials());
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const loops=[[mainLoop,rig.main],[pumpLoop,rig.oil]];

test('正时链与机油泵链各自闭合；逐个检查实物链板两销孔跨距，直段、绕包及接缝无跳齿',t=>{
  assert.deepEqual(mainLoop.wheels.map(w=>w.teeth),[18,36,36]);
  assert.deepEqual(pumpLoop.wheels.map(w=>w.teeth),[18,22]);
  assert.ok(Math.abs(rig.main.position.z-rig.oil.position.z)>.015);
  let worst=0,total=0;
  for(const [loop,chain] of loops){
    assert.equal(loop.count%2,0);
    assert.equal(chain.children.length,loop.count);
    const point=(i,x)=>new Vector3(x,0,0).applyMatrix4(chain.children[(i+loop.count)%loop.count].matrix);
    let home;
    for(let i=0;i<=100;i++){
      rig.setAngle(i*.2);chain.updateMatrixWorld(true);
      for(let j=0;j<loop.count;j++){
        const gap=point(j,loop.pitch).distanceTo(point(j+1,0));
        worst=Math.max(worst,gap);total++;
      }
      if(i===0)home=chain.children.map((_,k)=>point(k,0));
      if(i===100)for(let k=0;k<loop.count;k++)close(point(k,0).distanceTo(home[(k+loop.count-1)%loop.count]),0);
    }
    rig.setAngle(720);chain.updateMatrixWorld(true);
    // The camshaft has returned but the marked link has NOT: the chain is
    // not a 720° texture loop. After N pitches the same pin must return.
    close(point(0,0).distanceTo(home[loop.count-36]),0);
    assert.ok(point(0,0).distanceTo(home[0])>.032);
    rig.setAngle(20*loop.count);chain.updateMatrixWorld(true);
    close(point(0,0).distanceTo(home[0]),0);
  }
  t.diagnostic(`${total} 个跨距，最大销孔中心偏差 ${(worst*1000).toFixed(4)} mm`);
  assert.ok(worst<.000064);
});

test('独立调相：改变凸轮相对链轮角度，不能改变链节、曲轴或油泵位置；曲轴转两圈凸轮转一圈',()=>{
  for(const angle of [0,109.4,360,719,720,1138.5]){
    const plain=rig.setAngle(angle,0,0);
    const wheels=[rig.drive,rig.inGear,rig.outGear,rig.pumpGear];
    const marks=[...wheels,...rig.main.children,...rig.oil.children];
    const pose=()=>{rig.root.updateMatrixWorld(true);return marks.map(m=>m.matrixWorld.toArray());};
    const at=pose(),prev=[rig.inCam.rotation.z,rig.outCam.rotation.z];
    const data=rig.setAngle(angle,20,14);
    assert.deepEqual(at,pose());
    close(plain.intake,angle/2);close(plain.exhaust,angle/2);
    close(data.intake,angle/2+10);close(data.exhaust,angle/2-7);
    close((rig.inCam.rotation.z-prev[0])/rad,-10);
    close((rig.outCam.rotation.z-prev[1])/rad,7);
    const before=wheels.map(m=>m.rotation.z);
    rig.setAngle(angle+720,20,14);
    [2,1,1,2*18/22].forEach((n,i)=>close(wheels[i].rotation.z-before[i],-tau*n));
    close(rig.inCam.rotation.z-prev[0],-tau-10*rad);
    close(rig.outCam.rotation.z-prev[1],-tau+7*rad);
  }
});

// Section through the manufactured mesh, not a second ideal gear formula.
// Project the facing tooth edges into each link frame. Linear segments can
// attain their closest signed separation only at a projected endpoint.
function vertices(m,filter){
  const a=m.geometry.attributes.position,unique=new Map();
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i);
    if(filter(x,y,a.getZ(i)))unique.set([x,y].join(','),[x,y]);
  }
  return [...unique.values()];
}
function toothGap(chain,gear,loop,i){
  const {r,teeth}=loop.wheels[i],p=loop.pitch;
  const cog=gear.children.find(m=>m.userData.feature==='tooth');
  const tooth=vertices(cog,(x,y,z)=>Math.abs(z+gear.position.z-chain.position.z)<.006&&Math.hypot(x,y)>r-p*.645).sort(([x,y],[u,v])=>Math.atan2(y,x)-Math.atan2(v,u));
  assert.equal(tooth.length,teeth*7);
  const toe=vertices(chain.children[1].children[0],(x,y)=>y>0&&Math.hypot(x,y)>.0013&&Math.hypot(x-p,y)>.0013).sort(([x],[u])=>x-u);
  assert.equal(toe.length,8);
  let min=Infinity;
  for(const link of chain.children){
    const dx=gear.position.x-link.position.x,dy=gear.position.y-link.position.y;
    if(Math.hypot(dx,dy)>r+p)continue;
    const a=-link.rotation.z,t=a+gear.rotation.z,c=Math.cos(t),s=Math.sin(t);
    const ox=Math.cos(a)*dx-Math.sin(a)*dy,oy=Math.sin(a)*dx+Math.cos(a)*dy;
    const ring=tooth.map(([x,y])=>[ox+x*c-y*s,oy+x*s+y*c]);
    for(let j=0;j<ring.length;j++){
      let [x0,y0]=ring[j],[x1,y1]=ring[(j+1)%ring.length];
      if(x0>x1){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];}
      if(x1<-.22*p||x0>1.22*p||Math.min(y0,y1)>p)continue;
      for(let k=1;k<toe.length;k++){
        const [u,v]=toe[k-1],[w,q]=toe[k];
        if(u>x1||w<x0)continue;
        for(const x of [Math.max(x0,u),Math.min(x1,w)]){
          const h=x1===x0?Math.min(y1,y0):y0+(y1-y0)*(x-x0)/(x1-x0);
          min=Math.min(min,h-v-(q-v)*(x-u)/(w-u));
        }
      }
    }
  }
  return min*1000;
}

test('五处齿形链啮合：实际链板和齿形间隙为正且足够小；错半齿时能检出干涉',t=>{
  const gaps=[];
  for(const [loop,chain] of loops){
    const sprockets=loop===mainLoop?[rig.drive,rig.inGear,rig.outGear]:[rig.drive,rig.pumpGear];
    for(const [i,gear] of sprockets.entries()){
      const values=[];
      for(let k=0;k<=64;k++){
        rig.setAngle(k*20/64);values.push(toothGap(chain,gear,loop,i));
      }
      const low=Math.min(...values),high=Math.max(...values);
      t.diagnostic(`${chain.name} × ${gear.name}：${low.toFixed(3)}–${high.toFixed(3)} mm`);
      gear.rotation.z+=Math.PI/loop.wheels[i].teeth;
      assert.ok(toothGap(chain,gear,loop,i)<-1,'错齿未检出');
      gaps.push(...values);
    }
  }
  assert.ok(gaps.every(mm=>mm>.025&&mm<.85));
});

test('链板与链轮孔边无共线零面积三角形，避免产生虚假接触',()=>{
  const known=new Set();
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const g of [rig.main,rig.oil,rig.drive,rig.pumpGear,rig.inGear,rig.outGear])g.traverse(o=>{
    if(!o.isMesh||known.has(o.geometry))return;
    known.add(o.geometry);
    const {index,attributes:{position:p}}=o.geometry;
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(p,index.getX(i));b.fromBufferAttribute(p,index.getX(i+1));c.fromBufferAttribute(p,index.getX(i+2));
      assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-13,`${o.name} #${i}`);
    }
  });
});

test('同步观察：同一转角下，正时台、四冲程和直行传动采用相同前端旋向；16 个从动件跟随调相后的实际凸轮',async t=>{
  const {createMotor,roller,driveAt}=await import('../src/coach-motion.mjs');
  const {buildCoach}=await import('../src/coach.mjs');
  const car=buildCoach(),motor=createMotor(car.materials);
  let min=Infinity,max=0,contact=0;
  for(const [advance,retard] of [[0,0],[20,20],[7,16]]){
    for(let a=0;a<=720;a+=3){
      rig.setAngle(a,advance,retard);motor.setAngle(a,true,advance,retard);driveAt(car,a,6);
      close(motor.train.rotor.rotation.x,rig.drive.rotation.z);
      close(motor.cams[0].rotation.x,rig.inCam.rotation.z);
      close(motor.cams[1].rotation.x,rig.outCam.rotation.z);
      close(car.road.converter.rotation.x,rig.drive.rotation.z);
      close(car.road.shafts[1].rotation.x,rig.drive.rotation.z);
      for(const v of motor.valves){
        const alpha=v.cam.rotation.x,cos=Math.cos(alpha),sin=Math.sin(alpha);
        let nearest=Infinity;
        for(const [y,z] of v.profile){
          const dy=v.cam.position.y+y*cos-z*sin-v.follower.position.y;
          nearest=Math.min(nearest,Math.hypot(dy,y*sin+z*cos));
        }
        max=Math.max(max,Math.abs(nearest-roller));contact++;
        const top=motor.train.cylinders[v.cylinder-1].piston.position.y+.0317;
        min=Math.min(min,v.head.position.y-.0022-top);
      }
    }
    const lifted=motor.valves.filter(v=>v.cylinder===1&&v.lift>1e-8);
    assert.equal(lifted.length,advance?4:0);
    for(const v of lifted)close(v.lift,.0068*Math.sin((v.phase?retard:advance)*rad)**2);
  }
  t.diagnostic(`${contact} 处滚子接触，最大离散偏差 ${(max*1e6).toFixed(2)} μm；气门与活塞最小轴向距离 ${(min*1000).toFixed(2)} mm`);
  assert.ok(max<.000021&&min>.006);
});
