import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const out=new URL('../.test-build/',import.meta.url);await fs.mkdir(out,{recursive:true});
const src=await fs.readFile(new URL('../lib/journey.ts',import.meta.url),'utf8');
await fs.writeFile(new URL('journey.js',out),ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText);
const j=await import(new URL('journey.js',out));let n=0;
const test=(name,fn)=>{fn();n++;console.log('PASS '+name)};
test('82 unique active missions cover all goals and stages',()=>{
 const counts={rhythm:[7,7,7,6],outside:[7,6,7,7],connect:[7,7,7,7]};
 assert.equal(j.springMissions.length,82);
 assert.equal(new Set(j.springMissions.map(m=>m.id)).size,82);
 for(const g of j.goals){
  const actual=counts[g.id].map((_,stage)=>j.springMissions.filter(m=>m.goal===g.id&&m.springStage===stage).length);
  assert.deepEqual(actual,counts[g.id],g.id);
 }
 assert(j.springMissions.every(m=>m.steps.length===3&&m.title&&m.minutes));
});
test('retired missions keep earned progress but cannot be recommended or completed anew',()=>{
 for(const [goal,stage,id] of [['outside',1,'outside-living'],['rhythm',3,'rhythm-hobby']]){
  const fresh={...j.createProfile(1,0,goal),stage};
  const restored=j.validProfile({...fresh,completed:[id]});
  assert.deepEqual(restored.completed,[id]);
  assert.equal(j.canJump(restored),stage<3);
  assert.deepEqual(j.markSpringComplete(fresh,id),fresh);
  assert(j.springMissions.every(m=>m.id!==id));
 }
});
test('‘다른 미션’ walks the whole pool once before anything repeats, and reshuffles by day',()=>{const day=new Date(2026,9,27);for(const goal of j.goals)for(let stage=0;stage<4;stage++)for(let energy=1;energy<=3;energy++){const p={...j.createProfile(3,3,goal.id),stage};const pool=j.missionPool(p,energy,day);const expected=j.springMissions.filter(m=>m.goal===goal.id&&m.springStage<=j.energyCeiling(energy,stage)).length;assert.equal(pool.length,expected,goal.id+stage+energy);const seen=pool.map((_,o)=>j.pickMission(p,energy,o,day).id);assert.equal(new Set(seen).size,expected,goal.id+stage+energy);assert.equal(j.pickMission(p,energy,pool.length,day).id,seen[0]);assert.equal(j.pickMission(p,energy,-1,day).id,seen.at(-1))}const p={...j.createProfile(3,3,'outside'),stage:2};assert.equal(j.pickMission(p,3,0,day).springStage,2);assert.deepEqual(j.missionPool(p,3,day).map(m=>m.id),j.missionPool(p,3,day).map(m=>m.id));assert.notDeepEqual(j.missionPool(p,3,day).map(m=>m.id),j.missionPool(p,3,new Date(2026,9,28)).map(m=>m.id))});
test('starting point uses relevant self-selected comfort and goal',()=>{assert.equal(j.createProfile(3,0,'outside').stage,3);assert.equal(j.createProfile(3,0,'connect').stage,0);assert.equal(j.createProfile(3,3,'rhythm').stage,0)});
test('every state and energy stays within both the chosen stage and today\'s ceiling',()=>{for(const goal of j.goals)for(let stage=0;stage<4;stage++)for(let energy=1;energy<=3;energy++){const p={...j.createProfile(3,3,goal.id),stage};const pool=j.missionPool(p,energy);assert(pool.length>=7);assert.equal(new Set(pool.map(m=>m.id)).size,pool.length);assert(pool.every(m=>m.goal===goal.id&&m.springStage<=stage&&m.springStage<=j.energyCeiling(energy,stage)))}});
test('lower energy reduces mission size without losing progress',()=>{const p={...j.createProfile(3,3,'outside'),completed:['outside-shop']};assert(j.missionPool(p,1).every(m=>m.springStage===0));assert.equal(p.stage,3);assert.deepEqual(p.completed,['outside-shop'])});
test('three energy levels are relative to my own stage: the smallest, one stage below mine, up to mine',()=>{const table=[[0,0,0],[0,0,1],[0,1,2],[0,2,3]];for(let stage=0;stage<4;stage++)assert.deepEqual([1,2,3].map(e=>j.energyCeiling(e,stage)),table[stage],'stage '+stage);for(let stage=0;stage<4;stage++)for(let e=1;e<=3;e++){assert(j.energyCeiling(e,stage)<=stage);if(e>1)assert(j.energyCeiling(e,stage)>=j.energyCeiling(e-1,stage))}});
test('a middle day starts one stage below mine and a fuller day starts at my stage',()=>{const day=new Date(2026,10,10);for(const goal of j.goals)for(let stage=0;stage<4;stage++){const p={...j.createProfile(3,3,goal.id),stage};assert.equal(j.pickMission(p,2,0,day).springStage,Math.max(0,stage-1));assert.equal(j.pickMission(p,3,0,day).springStage,stage);const stages=j.missionPool(p,3,day).map(m=>m.springStage);assert.deepEqual(stages,[...stages].sort((a,b)=>b-a))}});
test('a 쉬어갈래요 day offers only the smallest missions, shortest first',()=>{const day=new Date(2026,10,10);const mins=m=>parseInt(m.minutes,10);for(const goal of j.goals)for(let stage=0;stage<4;stage++){const p={...j.createProfile(3,3,goal.id),stage};const pool=j.missionPool(p,1,day);assert.equal(pool.length,7);assert(pool.every(m=>m.springStage===0));assert.deepEqual(pool.map(mins),pool.map(mins).sort((a,b)=>a-b));assert.equal(mins(j.pickMission(p,1,0,day)),1)}});
test('completion unlocks but never automatically advances a stage',()=>{let p=j.createProfile(0,0,'outside');assert.equal(j.canJump(p),false);assert.equal(j.jump(p).stage,0);p=j.markSpringComplete(p,'outside-window');assert.equal(p.stage,0);assert.equal(j.canJump(p),true);assert.equal(j.jump(p).stage,1)});
test('rest, other goals and earlier/elevated stage completions cannot unlock a jump',()=>{let p={...j.createProfile(1,1,'connect')};for(const id of ['rest','outside-door','connect-word','connect-thanks'])p=j.markSpringComplete(p,id);assert.equal(j.canJump(p),false);assert.equal(j.jump(p).stage,1)});
test('duplicate completion is idempotent and final pond has no forced next level',()=>{let p=j.createProfile(3,3,'outside');p=j.markSpringComplete(j.markSpringComplete(p,'outside-shop'),'outside-shop');assert.deepEqual(p.completed,['outside-shop']);assert.equal(j.canJump(p),false);assert.equal(j.jump(p).stage,3)});
test('profile restores valid progress and rejects corrupted or unknown state',()=>{const p=j.markSpringComplete(j.createProfile(0,0,'outside'),'outside-window');assert.deepEqual(j.validProfile(JSON.parse(JSON.stringify(p))),p);for(const bad of [null,{}, {...p,stage:4},{...p,goal:'bad'},{...p,connection:-1},{...p,completed:null}])assert.equal(j.validProfile(bad),null);assert.deepEqual(j.validProfile({...p,completed:['unknown',null,'outside-window']}).completed,['outside-window'])});
test('revisiting onboarding with unchanged answers preserves earned progress',()=>{let p=j.markSpringComplete(j.createProfile(0,0,'outside'),'outside-window');p=j.jump(p);const next=j.profileFromChoices(p,0,0,'outside');assert.equal(next.stage,1);assert.deepEqual(next.completed,['outside-window']);assert.notEqual(next.completed,p.completed)});
test('changing an onboarding goal or comfort starts the newly chosen journey',()=>{const p=j.jump(j.markSpringComplete(j.createProfile(0,0,'outside'),'outside-window'));const next=j.profileFromChoices(p,0,2,'connect');assert.equal(next.goal,'connect');assert.equal(next.stage,2);assert.deepEqual(next.completed,[]);assert.deepEqual(j.profileFromChoices(null,1,0,'outside'),j.createProfile(1,0,'outside'))});
test('oscillating daily-life answer starts at the widest pond and is stored as its own choice',()=>{assert.equal(j.outsideOptions.length,5);assert.equal(j.outsideOptions[4],'일상 생활을 잘 지내고 있지만 가끔 다시 혼자 있고 싶어요');const p=j.createProfile(4,1,'outside');assert.equal(p.stage,3);assert.equal(p.outside,4);assert(j.isWave(p));assert(!j.isWave(j.createProfile(3,1,'outside')));assert.equal(j.createProfile(4,1,'connect').stage,1);assert.deepEqual(j.validProfile(JSON.parse(JSON.stringify(p))),p);assert.equal(j.validProfile({...p,outside:5}),null)});
test('rest-rhythm missions are separate from stage progress',()=>{assert.equal(j.waveMissions.length,4);assert(j.waveMissions.every(m=>m.id.startsWith('wave-')&&m.steps.length===3));const p=j.createProfile(4,0,'rhythm');assert.equal(j.markSpringComplete(p,'wave-plan'),p)});
console.log(`${n} Poljjak journey checks passed.`);
{
 const lsrc=await fs.readFile(new URL('../lib/loneliness.ts',import.meta.url),'utf8');
 await fs.writeFile(new URL('loneliness.js',out),ts.transpileModule(lsrc,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText);
 const l=await import(new URL('loneliness.js',out));
 test('the loneliness scale scores each option as printed, reversed items included',()=>{assert.equal(l.scaleItems.length,6);assert.equal(l.scaleTotal([0,0,3,3,3,3]),0);assert.equal(l.scaleTotal([3,3,0,0,0,0]),18);assert.equal(l.scaleTotal([2,1,1,2,1,2]),2+1+2+1+2+1);assert.deepEqual(l.scaleItems[4].options.map(o=>[o.label,o.score]),[['0명',3],['1-2명',2],['3-6명',1],['7명 이상',0]]);assert.deepEqual(l.scaleItems[5].options.map(o=>o.score),[3,2,1,0]);assert.equal(l.scaleTotal([0,0,0]),null);assert.equal(l.scaleTotal([0,0,0,0,0,4]),null)});
 test('five levels cover 0–18 without gaps and map to a connection step',()=>{const levels=Array.from({length:19},(_,t)=>l.scaleLevel(t));assert.deepEqual(levels,[1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5]);assert.deepEqual([1,2,3,4,5].map(l.connectionFromLevel),[3,3,2,1,0]);for(const lv of [1,2,3,4,5])assert(l.levelLines[lv]&&!/\d/.test(l.levelLines[lv]))});
 test('a scale result is kept with the profile, and a broken one is dropped',()=>{const r=l.scaleResult([3,3,0,0,0,0],new Date('2026-11-12T03:00:00Z'));assert.deepEqual(r,{answers:[3,3,0,0,0,0],total:18,level:5,at:'2026-11-12'});const p={...j.createProfile(1,l.connectionFromLevel(r.level),'rhythm'),scale:r};assert.deepEqual(j.validProfile(p).scale,r);assert.equal('scale' in j.validProfile({...p,scale:{answers:[9],total:1,level:1,at:'x'}}),false);assert.equal('scale' in j.validProfile(j.createProfile(1,1,'rhythm')),false);assert.equal(l.validScale({answers:[0,0,3,3,3,3],total:99,level:5,at:'2026-11-12'}).level,1)});
 console.log(`${n} journey tests passed (with scale)`);
}
// ‘해볼게요’ → ‘해봤어요’ (0.57.0): the mission being tried is remembered for the day only.
{
 await fs.writeFile(new URL('doing.js',out),ts.transpileModule(await fs.readFile(new URL('../lib/doing.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText);
 const d=await import(new URL('doing.js',out));
 test('a mission being tried is kept for its own day, and anything else is let go',()=>{
  assert.equal(d.doingToday({id:'outside-walk',day:'2026-11-27'},'2026-11-27'),'outside-walk');assert.equal(d.doingToday({id:'outside-walk',day:'2026-11-26'},'2026-11-27'),null);
  for(const bad of [null,'outside-walk',{},{id:5,day:'2026-11-27'},{id:'<b>',day:'2026-11-27'},{id:'a-'+'b'.repeat(60),day:'2026-11-27'},{id:'outside-walk'}])assert.equal(d.doingToday(bad,'2026-11-27'),null);
  for(const m of j.springMissions)assert.equal(d.doingToday({id:m.id,day:'x'},'x'),m.id,m.id);
 });
 console.log('1 mission-in-progress test passed');
}
