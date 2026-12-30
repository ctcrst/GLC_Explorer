import {test} from 'node:test';
import assert from 'node:assert/strict';
import {systems, parts} from '../src/catalog.mjs';
import {drawing, renderPlate} from '../src/plates.mjs';
import {hot,cold} from '../src/draft.mjs';

test('每个零件都有唯一、位于图内、可点击的引线端点，每张图都有图注',()=>{
  let total=0;
  for(const s of systems){
    const {anchors,art,note}=drawing(s.key);
    assert.ok(art.length>500 && note.length>5,s.key);
    assert.deepEqual(Object.keys(anchors).sort(),s.parts.map(p=>p.id).sort(),s.key);
    assert.equal(new Set(Object.values(anchors).map(a=>a.join())).size,s.parts.length,s.key);
    const html=renderPlate(s,s.parts[0].id);
    assert.doesNotMatch(html,/NaN|undefined|Infinity/);
    for(const p of s.parts){
      const [x,y]=anchors[p.id];
      assert.ok(x>=210 && x<=790 && y>12 && y<566,`${p.id} ${x},${y}`);
      assert.ok(html.includes(`data-pin="${p.id}"`) && html.includes(p.name),p.name);
      total++;
    }
  }
  assert.equal(total,parts.length);
});

function leaderPoints(d){
  const [x,y,bend,...coords]=d.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi).map(Number);
  const points=[[x,y],[bend,y]];
  for(let i=0;i<coords.length;i+=2)points.push(coords.slice(i,i+2));
  return points;
}
function intersects(a,b,c,e){
  const orient=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x);
  const overlap=(i)=>Math.max(Math.min(a[i],b[i]),Math.min(c[i],e[i]))<=Math.min(Math.max(a[i],b[i]),Math.max(c[i],e[i]));
  return overlap(0)&&overlap(1)&&orient(a,b,c)*orient(a,b,e)<=0&&orient(c,e,a)*orient(c,e,b)<=0;
}

test('引线终点检查保留负号',()=>{
  assert.deepEqual(leaderPoints('M100 100H200L-300 100').at(-1),[-300,100]);
});
test('不同引线在折点、端点及共线处接触也算相交',()=>{
  const a=[100,100],b=[300,100];
  assert.ok(intersects(a,b,[250,80],[250,100]));
  assert.ok(intersects(a,b,[300,100],[350,101]));
  assert.ok(intersects(a,b,[200,100],[240,100]));
  assert.ok(!intersects(a,b,[301,100],[350,100]));
  assert.ok(!intersects(a,b,[250,80],[250,99]));
});

test('引线不相交，终点与对应定位点一致',()=>{
  for(const s of systems){
    const lines=renderPlate(s,'').matchAll(/data-wire="([^"]+)"><path d="([^"]+)"/g);
    const {anchors}=drawing(s.key),edges=[];
    for(const [,id,d] of lines){
      const points=leaderPoints(d);
      assert.deepEqual(points.at(-1),anchors[id]);
      for(let j=1;j<points.length;j++){
        const a=points[j-1],b=points[j];
        for(const [other,c,e] of edges){
          if(id!==other)assert.ok(!intersects(a,b,c,e),`${id} × ${other}`);
        }
        edges.push([id,a,b]);
      }
    }
    assert.equal(new Set(edges.map(e=>e[0])).size,s.parts.length);
  }
});

test('散热器入口是发动机流出的较热冷却液，出口回泵为较冷支路',()=>{
  const {art}=drawing('cool');
  const strokeAt=(x,y,color)=>[...art.matchAll(/<path d="([^"]+)" fill="none" stroke="([^"]+)"/g)].some(([,d,c])=>{
    if(c!==color)return false;
    const segment=/^M([\d.]+) ([\d.]+)H([\d.]+)/.exec(d);
    return segment&&+segment[2]===y&&(+segment[1]-x)*(+segment[3]-x)<0;
  });
  assert.ok(strokeAt(393,159,hot),'入口没有标注为热端');
  assert.ok(strokeAt(393,364,cold),'回泵管没有标注为冷端');
});
