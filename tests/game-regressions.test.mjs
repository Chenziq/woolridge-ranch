import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as game from '../src/game.mjs';
import {chapterChecklist} from '../src/campaign.mjs';
import {cropOrder,sellCrops} from '../src/farming.mjs';
import {assignWorker,hireWorker,takeoverWorker} from '../src/workers.mjs';

const tick=(state,until,seconds=120)=>{
  for(let frame=0;frame<seconds*30&&!until();frame++)game.step(state,1/30);
  assert.ok(until(),'状态应在限定的游戏时间内推进');
};

function prepared(rank,day=5){
  const state=game.newGame();
  Object.assign(state,{rank,day,coins:300});
  return state;
}

test('解锁新的种子时，当期订单继续收购原作物',()=>{
  const state=prepared(7);
  state.built.barn=true;
  state.farm.batches=[{id:1,crop:'corn',remaining:5,sold:false}];
  const before=cropOrder(state);
  assert.equal(before.id,'corn');
  assert.equal(sellCrops(state,'corn',3,true),24);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(cropOrder(saved),{...before,done:true});
  assert.equal(sellCrops(saved,'corn',3,true),0);

  state.day=7;
  assert.equal(cropOrder(state).done,false);
  assert.equal(cropOrder(state).through,9);
});

test('旧档可找回本期已完成的玉米订单',()=>{
  const state=prepared(7);
  state.built.barn=true;
  state.farm.cornSale=true;
  state.farm.orderPeriod=1;
  game.recordDiary(state,'作物订单已交付，收入 24 金币。');
  game.upgradeSave(state);
  assert.equal(cropOrder(state).id,'corn');
  assert.equal(cropOrder(state).done,true);
});

test('补水只处理圈内缺水羊，读档后当天不能重复补水',()=>{
  const state=prepared(8);
  const [ewe,lamb,outside,missing]=state.sheep;
  Object.assign(ewe,{home:true,thirst:100,pregnancy:{days:0}});
  Object.assign(lamb,{home:true,thirst:95,age:0});
  Object.assign(outside,{home:false,thirst:100});
  Object.assign(missing,{home:true,missing:true,thirst:90});

  assert.equal(game.waterPen(state),2);
  assert.deepEqual(state.sheep.map(s=>s.thirst),[45,40,100,90]);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(state)));
  assert.equal(game.waterPen(saved),0);
  saved.day++;
  assert.equal(game.waterPen(saved),2);
});

test('断水后的待产羊可通过补饲和补水恢复进度',()=>{
  const state=prepared(8,9);
  state.pen=1;
  state.built.shelter=state.built.nursery=true;
  state.lastEvent=1000;
  const ewe=state.sheep[0];
  ewe.comfort=60;
  assert.equal(game.pair(state,ewe.id,null),'');
  Object.assign(ewe,{hunger:100,thirst:100,comfort:15});
  for(let i=0;i<8&&!state.sheep.some(s=>s.parents);i++){
    for(const [n,s] of state.sheep.entries())Object.assign(s,{home:true,x:11+n*2.4,z:-8});
    state.weather='rain';
    game.feed(state);
    game.waterPen(state);
    assert.ok(game.evening(state));
  }
  assert.ok(ewe.pregnancy?.days>0||state.sheep.some(s=>s.parents));
});

test('解约和读档不会重置放牧班次',()=>{
  const state=prepared(8,6);
  state.farm.bookedPasture=true;
  assert.equal(hireWorker(state,'pasture',state.day,1),'');
  assert.equal(assignWorker(state,'pasture',{ids:[0,1,2,3],plot:0}),'');
  const worker=state.farm.workers.pasture;
  tick(state,()=>worker.phase==='done');
  assert.ok(takeoverWorker(state,'pasture',true));
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(state)));
  const coins=saved.coins;
  assert.match(hireWorker(saved,'pasture',saved.day,1),/今天已完成/);
  assert.equal(saved.coins,coins);
  assert.equal(hireWorker(saved,'pasture',saved.day+1,1),'');
});

test('更换农事帮工当天仍最多处理两块田',()=>{
  const state=prepared(11);
  state.built.barn=true;
  state.farm.manualHarvests={corn:true,potato:true};
  state.farm.farmJobDone=state.farm.pastureJobDone=true;
  state.farm.soldCycles=2;
  state.land.ridge=true;
  assert.equal(hireWorker(state,'farm',state.day,1),'');
  assert.equal(assignWorker(state,'farm',{fields:['east-1','east-2'],action:'till'}),'');
  tick(state,()=>state.farm.workers.farm.phase==='done');
  assert.ok(takeoverWorker(state,'farm',true));
  assert.equal(hireWorker(state,'farm',state.day,1),'');
  assert.equal(assignWorker(state,'farm',{fields:['ridge-1'],action:'till'}),'');
  const coins=state.coins;
  game.step(state,1/30);
  assert.match(state.farm.workers.farm.reason,/今日已处理两块田/);
  assert.deepEqual(Object.keys(state.farm.fields),['east-1','east-2']);
  assert.equal(state.coins,coins);
});

test('协寻等待到期后只会结算一次',()=>{
  const state=prepared(5);
  assert.ok(game.makeEvent(state,'missing'));
  state.seconds=49.5;
  assert.equal(game.assistWait(state),1);
  assert.equal(game.assist(state),false);
  state.seconds=50;
  assert.equal(game.assistWait(state),0);
  assert.ok(game.assist(state));
  assert.equal(state.event,null);
  assert.equal(game.assist(state),false);
});

test('放牧教学先安排，再日结、出圈',()=>{
  const state=game.newGame();
  assert.equal(game.plot(state,0),false);
  state.sheep[0].home=true;
  assert.equal(game.feed(state),false);
  for(const s of state.sheep)s.home=true;
  assert.equal(game.feed(state),true);
  assert.equal(game.evening(state),false);
  state.rank=2;
  assert.deepEqual(chapterChecklist(state).map(item=>item.id),['plan','day','whistle','graze']);
  assert.equal(game.evening(state),false);
  assert.ok(game.plot(state,0));
  for(const [i,s] of state.sheep.entries())Object.assign(s,{home:true,x:11+i*2,z:-8});
  assert.ok(game.evening(state));
  assert.ok(state.sheep.some(s=>!s.home));
  assert.ok(game.whistle(state));
});

test('初次放牧时，赶到木栏前的羊可以找到圈门',()=>{
  const state=game.newGame();
  const sheep=state.sheep[0];
  Object.assign(sheep,{x:10.8,z:game.pen.front+1.2});
  Object.assign(state.player,{x:10.8,z:game.pen.front+3.1});
  tick(state,()=>sheep.home,15);
});

test('放牧教学只计入吹过口哨后在安排草场吃到的草',()=>{
  const state=prepared(2);
  const field=game.grazingPlots[0];
  assert.ok(game.plot(state,0));
  Object.assign(state.player,{x:field.x,z:field.z+1});
  Object.assign(state.sheep[0],{x:field.x,z:field.z,hunger:70});
  const grass=state.forage[0];
  tick(state,()=>state.forage[0]<grass,3);
  assert.equal(state.task.grazed,false);
  assert.ok(game.whistle(state));
  assert.ok(game.leadToPasture(state,0));
  tick(state,()=>state.task.grazed,12);
});

test('帮工未指定水槽时会带口渴的羊到草场附近建好的水槽',()=>{
  const state=prepared(8);
  state.farm.bookedPasture=true;
  const trough=game.buildWaterTrough(state,7,17);
  assert.ok(trough);
  for(const sheep of state.sheep)Object.assign(sheep,{thirst:98,hunger:80});
  assert.equal(hireWorker(state,'pasture',state.day,1),'');
  assert.equal(assignWorker(state,'pasture',{ids:[0,1,2,3],plot:0}),'');
  const worker=state.farm.workers.pasture;
  tick(state,()=>worker.phase==='drink');
  assert.equal(worker.waterPoint,trough.id);
  const saved=game.upgradeSave(JSON.parse(JSON.stringify(state)));
  tick(saved,()=>saved.farm.workers.pasture.phase==='done');
  assert.ok(saved.sheep.every(s=>s.home&&s.thirst<30));
});
