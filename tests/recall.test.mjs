import test from 'node:test';
import assert from 'node:assert/strict';
import {systems,parts,systemByKey,partById} from '../src/catalog.mjs';
import {resolveRoute} from '../src/learning.mjs';

test('局部放大框保留标记与实物周边，不越过图纸边界',async()=>{
  const {drawing}=await import('../src/plates.mjs');
  const {frameAt}=await import('../src/recall-page.mjs');
  const [left,top,w,h]=frameAt();
  for(const s of systems){
    const {anchors}=drawing(s.key);
    for(const [x,y] of Object.values(anchors)){
      const [a,b,width,height]=frameAt([x,y]);
      assert.ok(Math.abs(width/height-w/h)<.00001&&width<w*.45&&height<h*.45);
      assert.ok(a>=left&&a+width<=left+w+.001&&b>=top&&b+height<=top+h+.001);
      assert.ok(x-a>28&&y-b>28&&a+width-x>28&&b+height-y>28);
    }
  }
});

test('两种图练覆盖所有条目。标记沿用结构图锚点，答错时对照两者，不泄露答案或虚构控制件',async t=>{
  const {startRound,answerRound,nextRoundItem}=await import('../src/recall.mjs');
  const {recallPage}=await import('../src/recall-page.mjs');
  const {drawing}=await import('../src/plates.mjs');
  let count=0,control=0;
  for(const mode of ['name','use'])for(const s of systems){
    const route={mode,id:s.key},r=startRound(s),rounds={[`${mode}/${s.key}`]:r};
    const {anchors}=drawing(s.key);
    for(const [i,id] of r.ids.entries()){
      const p=partById.get(id),other=r.choices.find(k=>k!==id),q=partById.get(other);
      const before=recallPage(route,rounds);
      assert.ok(before.includes(`data-aim transform="translate(${anchors[id].join(' ')})"`),id);
      assert.ok(!before.includes('data-mistake')&&!before.includes(p.how));
      assert.ok(before.includes(p.role)&&before.includes(p.name),id);
      assert.equal((before.match(/data-response=/g)||[]).length,4);
      for(const c of r.choices){
        const peer=partById.get(c);
        assert.ok(before.includes(mode==='name'?peer.name:peer.role),c);
      }
      answerRound(r,i%2?id:other);
      const after=recallPage(route,rounds);
      assert.ok(after.includes(p.how)&&after.includes(p.where)&&after.includes(p.en),p.name);
      assert.ok(after.includes(`href="#part/${id}"`));
      if(i%2===0){
        assert.ok(after.includes(`data-mistake transform="translate(${anchors[other].join(' ')})"`),id);
        assert.ok(after.includes(q.name)&&after.includes(q.role));
      }else assert.ok(!after.includes('data-mistake'));
      if(['ets','eco','bas','dsr','hold','esp'].includes(id)){
        assert.ok(before.includes('控制功能'));control++;
      }
      assert.ok(nextRoundItem(r));count++;
    }
    const summary=recallPage(route,rounds);
    assert.ok(summary.includes('data-recall-retry')&&summary.includes('data-recall-reset'));
  }
  t.diagnostic(`名称与用途 ${count} 个题面，含 ${control} 个控制功能题面`);
  assert.equal(count,parts.length*2);assert.equal(control,12);
});

test('只复练本轮错题，记住已选项和选项顺序，损坏或跨系统的数据不能成为题目',async()=>{
  const {startRound,answerRound,nextRoundItem,misses,restoreRounds}=await import('../src/recall.mjs');
  const s=systemByKey.get('wheel'),r=startRound(s),key='name/wheel',use='use/wheel';
  const stored=(x,k=key)=>restoreRounds(JSON.parse(JSON.stringify({[k]:x})));
  for(const id of r.ids){
    assert.ok(answerRound(r,r.i===2||r.i===4?r.choices.find(k=>k!==id):id));
    assert.deepEqual(stored(r)[key],r);
    nextRoundItem(r);
  }
  assert.deepEqual(stored(r)[key],r);
  assert.deepEqual(misses(r),[r.ids[2],r.ids[4]]);
  const review=startRound(s,misses(r));
  assert.deepEqual(review.ids.slice().sort(),misses(r).sort());
  assert.equal(review.choices.length,4);assert.equal(review.i,0);
  assert.equal(stored(review)[use],undefined);assert.deepEqual(stored(review)[key],review);
  assert.equal(stored(review,'use/engine')['use/engine'],undefined);
  assert.equal(stored(r,'hi/wheel')['hi/wheel'],undefined);
  for(const row of [null,{},[],{ids:[]},{i:-1},{ids:['piston']},{choices:['#']},{choices:Array(4).fill(review.ids[0])},{answers:['bad']},{answers:review.ids.slice()},{ids:review.ids.concat(review.ids)}]){
    const value=row&&Object.keys(row).length?{...review,...row}:row;
    assert.equal(stored(value)[key],undefined);
  }
  for(const invalid of [null,0,'?',false,undefined])assert.equal(Object.keys(restoreRounds(invalid)).length,0);
});

test('每轮每项恰好考一次；选项均来自同系统，名称和用途都只有一个正确答案',async()=>{
  const {startRound,answerRound,nextRoundItem,misses}=await import('../src/recall.mjs');
  const seen=new Set();
  for(const s of systems){
    const r=startRound(s);
    assert.deepEqual([...r.ids].sort(),s.parts.map(p=>p.id).sort());
    assert.equal(r.i,0);assert.equal(nextRoundItem(r),false);
    for(const [i,id] of r.ids.entries()){
      assert.equal(r.i,i);seen.add(id);
      const list=r.choices.map(key=>partById.get(key));
      assert.equal(list.length,4);assert.ok(r.choices.includes(id));
      assert.ok(list.every(p=>p.system===s.key));
      for(const field of ['name','role'])assert.equal(new Set(list.map(p=>p[field])).size,4);
      assert.equal(answerRound(r,'not-in-choices'),false);
      assert.ok(answerRound(r,id));assert.equal(answerRound(r,r.choices[0]),false);
      assert.equal(r.answers[i],id);assert.equal(r.i,i);assert.ok(nextRoundItem(r));
    }
    assert.equal(r.i,s.parts.length);assert.deepEqual(misses(r),[]);
    assert.equal(nextRoundItem(r),false);assert.equal(answerRound(r,r.ids.at(-1)),false);
  }
  assert.equal(seen.size,parts.length);
});

test('按系统练名称、练用途是独立地址，原有综合题与非法地址不受影响',()=>{
  for(const s of systems)for(const mode of ['name','use']){
    assert.deepEqual(resolveRoute(`#quiz/${mode}/${s.key}`),{view:'quiz',mode,id:s.key});
  }
  assert.deepEqual(resolveRoute('#quiz'),{view:'quiz'});
  for(const hash of ['#quiz//wheel','#quiz/name/engine/1','#quiz/use/__proto__','#quiz/toString/air']){
    assert.equal(resolveRoute(hash).view,'home',hash);
  }
});
