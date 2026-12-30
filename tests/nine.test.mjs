import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {coachMaterials} from '../src/coach-paint.mjs';
import {gearAt} from '../src/physics.mjs';
import {rad} from '../src/coach-shape.mjs';
import {createNine,states725,shift725,series} from '../src/coach-nine.mjs';

const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} ≠ ${b}`);
const expected=[5.503,3.333,2.315,1.661,1.211,1,.865,.717,.601,-4.932];
const sample=()=>createNine(new Group(),coachMaterials());

test('725.011 示例：从 P1–P4 的独立连接约束算出各挡，舍入三位与资料表相同',()=>{
  const brake={B08:[0,8],B05:[0,5],B06:[0,6],K81:[8,1],K38:[3,8],K27:[2,7]};
  for(const [j,i] of expected.entries()){
    const {speed,active}=states725[j],n=j+1;
    near(speed[0],0);near(speed[1],1);near(+((1/speed[2]).toFixed(3)),i);
    if(n<10)assert.deepEqual(active,gearAt(n,1).active);
    for(const e of active){const [a,b]=brake[e];near(speed[a],speed[b]);}
    // Check signed tangential speeds at both contacts in the moving frame.
    const members=[[1,4,8],[5,3,4],[3,6,2],[3,7,1]];
    for(const [k,{sun,ring,planet}] of series.entries()){
      const [s,r,c]=members[k].map(i=>speed[i]);
      near((s-c)*sun,(c-r)*ring);near(sun+2*planet,ring);
      assert.equal((ring+sun)%4,0);
    }
    if(n===6)speed.slice(1).forEach(v=>near(v,1));
    if(n===9)assert.ok(speed[3]<0);
  }
});

test('四排转速与网格实转一致；换挡相位连续，行星轮轴心沿行星架公转、销轴不偏离',()=>{
  const set=sample();let bias,angle=47,prev=1;
  const rotations=()=>set.rows.flatMap(({sun,ring,carrier,planets})=>[sun,ring,carrier,...planets].map(o=>o.rotation.z));
  for(const gear of [1,2,3,4,5,6,7,8,9,10,1]){
    set.setAngle(angle,prev,bias);const before=rotations();
    bias=shift725(angle,prev,gear,bias);set.setAngle(angle,gear,bias);
    rotations().forEach((v,i)=>near(v,before[i]));
    const {rates}=set.setAngle(angle+7,gear,bias);
    const now=rotations();
    set.rows.forEach(({planets,pins},i)=>{
      const {sun,ring,carrier,spin}=rates[i];
      [sun,ring,carrier,spin,spin,spin,spin].forEach((v,j)=>near((now[7*i+j]-before[7*i+j])/(7*rad),v));
      planets.forEach((p,k)=>near(p.getWorldPosition(new Vector3()).distanceTo(pins[k].getWorldPosition(new Vector3())),0));
    });
    prev=gear;angle+=911;
  }
});

test('四排特写只隔离当前一组；标记随输入和输出转动，回全景不遗留隐藏组',()=>{
  const set=sample();
  for(let j=1;j<=4;j++){
    set.setAngle(180,3,undefined,j);
    assert.deepEqual(set.rows.map(r=>r.root.visible),set.rows.map((_,i)=>i+1===j));
  }
  set.setAngle(90,1);assert.ok(set.rows.every(r=>r.root.visible));
  near(set.rows[0].sun.rotation.z,Math.PI/2);
  near(set.rows[2].carrier.rotation.z,Math.PI/2/5.503,.0001);
});
