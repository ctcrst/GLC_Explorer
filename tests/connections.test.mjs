import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partById} from '../src/catalog.mjs';
import {resolveRoute} from '../src/learning.mjs';
import {buildCoach} from '../src/coach.mjs';
import {exhibition} from '../src/coach-sequence.mjs';
import {demos} from '../src/show-ui.mjs';
import {driveStops} from '../src/show-pins.mjs';
import {references} from '../src/vehicle.mjs';
import {card} from '../src/pages.mjs';
import {flatShowroom,modelReading} from '../src/home.mjs';

test('结构卡和三维定位的拆解入口落到同一个真实零件，重复件落到有名称的工位',async()=>{
  const {tools,watch}=await import('../src/show-topics.mjs');
  const rig=exhibition(buildCoach()),trays=new Map();
  for(const [id,{scope,tool}] of tools){
    if(!trays.has(scope))trays.set(scope,rig.bench(scope));
    const p=trays.get(scope).find(p=>p.key===tool);
    assert.ok(p?.bodies.length,`${scope}: ${tool}`);
    assert.equal(p.part,id,p.name);
    assert.equal(partById.has(id),true,id);
  }
  for(const [id,key] of [['outlet','valve8'],['piston','piston0'],['tailgate','hatch'],['bolts','bolt0'],['runner','runner'],['reardiff','diff1']]){
    assert.equal(tools.get(id)?.tool,key,id);
  }
  globalThis.atlasModelParts=new Set(partById.keys());
  try{
    for(const [id,p] of partById){
      for(const html of [card(p,{books:new Set(),done:new Set()}),modelReading(id)]){
        for(const [entry,map] of [['watch',watch],['bench',tools]]){
          const hash=`#home/${entry}/${id}`;
          assert.equal(html.includes(`href="${hash}"`),map.has(id),hash);
          if(map.has(id))assert.deepEqual(resolveRoute(hash),{view:'home',id:'show',entry,part:id});
        }
      }
    }
  }finally{delete globalThis.atlasModelParts;}
  console.log('Verified deep links:',tools.size,'parts → bench and',watch.size,'parts → operation');
});

test('运转入口只使用有效的演示、观察点、出处与降级实验；不把抽象控制项当成实体',async t=>{
  globalThis.atlasImages={vehicle:new URL('../media/vehicle.webp',import.meta.url).href};
  t.after(()=>{delete globalThis.atlasImages;});
  const {watch,sources,tools}=await import('../src/show-topics.mjs');
  const seen=new Set();
  for(const [id,{demo,station}] of watch){
    const d=demos[demo];seen.add(demo);
    assert.ok(d&&partById.has(id),id);
    if(station)assert.ok(demo==='drive'&&driveStops[station],station);
    for(const ref of sources[demo])assert.ok(references[ref],ref);
    const fallback=flatShowroom({part:id,entry:'watch'});
    for(const link of [watch.get(id).href,'#part/'+id,'#home/model/'+id])assert.ok(fallback.includes(`href="${link}"`),link);
  }
  assert.deepEqual(seen,new Set(Object.keys(demos)));
  assert.equal(watch.get('oilpump').href,'#lab/oil');assert.equal(watch.get('pump').href,'#lab/cool');
  assert.equal(watch.get('acpump').href,'#lab/climate');
  for(const [id,key,tool] of [['hpfp','fuel','plunger'],['meter','fuel','needle'],['oilpump','oil','rotor'],['oilvalve','oil','pilot'],['oilchain','timing','oil']]){
    assert.deepEqual(tools.get(id),{scope:key,tool});assert.equal(watch.get(id).demo,key);
  }
  assert.equal(watch.get('damper').demo,'susp');assert.equal(watch.get('converter').demo,'fluid');
  assert.equal(watch.get('rack-pinion').demo,'steer');assert.equal(watch.get('clutches').demo,'nine');
  for(const entry of ['watch','bench'])for(const id of ['esp','__proto__','constructor','missing','piston/more','']){
    assert.deepEqual(resolveRoute(`#home/${entry}/${id}`),{view:'home',id:'show'});
  }
  for(const key of ['can','esp','eco','ets','bas','hold','dsr'])assert.ok(!tools.has(key));
});

test('取件详情的每个跳转都有对应工位，按钮不会选择另一种总成里的同名件',async t=>{
  const {watchPiece,trayPiece,benchBody,chainLooks}=await import('../src/show-ui.mjs');
  const {byWheel}=await import('../src/poly-v.mjs');
  const rig=exhibition(buildCoach());
  const scopes=['car','wheel','engine','timing','accessory','oil','fuel','lifter','tail','wiper','boost','gear','brake','fluid','susp','diff'];
  const trays=new Map(scopes.map(k=>[k,rig.bench(k)]));let count=0;
  for(const [scope,tray] of trays)for(const p of tray){
    const markup=benchBody(scope,p,false);
    const demo=markup.match(/data-watch="([^" ]+)"/)?.[1];
    const target=markup.match(/data-tray="([^" ]+)"/)?.[1];
    const state={scope,tool:p.key,mode:'steps'};
    if(target){
      const tool=trayPiece(target,state,p);
      assert.ok(!tool||trays.get(target).some(item=>item.key===tool),p.name);
    }
    if(!demo)continue;
    count++;assert.ok(demos[demo]);
    const focus=watchPiece(demo,scope,p);
    if(focus.chainFocus)assert.ok(chainLooks[focus.chainFocus]);
    if(focus.pulley)assert.ok(byWheel[focus.pulley]);
    if(focus.cylinder)assert.ok([1,2,3,4].includes(focus.cylinder));
    if(focus.station)assert.ok(driveStops[focus.station]);
    if(scope!==demo)continue;
    const back=trayPiece(demo,{...state,...focus,mode:'motion',demo});
    assert.ok(tray.some(item=>item.key===back),p.name);
    if(demo!=='accessory'||p.key!=='belt')assert.equal(back,p.key,p.name);
  }
  t.diagnostic(`${count} 个可从取件详情进入的运转场景链接`);
});
