import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,step,upgradeSave} from '../src/game.mjs';
import {coop,careForChickens} from '../src/chickens.mjs';
import {startCompost} from '../src/compost.mjs';
import {performFieldAction,harvestQuantity} from '../src/farming.mjs';
import {assignWorker,hireWorker,nextWorkerDay,stepWorkers,takeoverWorker} from '../src/workers.mjs';
import {duskStart} from '../src/daylight.mjs';

const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
function farm(){
  const game=newGame();
  Object.assign(game,{rank:12,free:true,coins:100,land:{pines:true}});
  game.nursery.built=true;game.chickens.built=true;game.ducks.built=true;game.geese.built=true;
  game.built.barn=true;
  return game;
}
test('旧铺料只收一次，两次日结熟成，刷新后只能给本茬施肥一次',()=>{
  let game=farm();
  game.chickens.bedding=3;
  Object.assign(game.player,coop.door);
  assert(careForChickens(game,'clean'));
  assert.equal(careForChickens(game,'clean'),'');
  assert.equal(game.compost.litter,3);
  assert(startCompost(game));
  assert.equal(startCompost(game),false);
  for(let day=1;day<=2;day++){
    for(const sheep of game.sheep)sheep.home=true;
    assert(evening(game));
    game=reload(game);
    assert.equal(game.compost.stock,day===2?1:0);
  }
  assert.equal(performFieldAction(game,'east-1','till'),'');
  game.farm.seeds.corn=1;
  assert.equal(performFieldAction(game,'east-1','sow','corn'),'');
  assert.equal(performFieldAction(game,'east-1','compost'),'');
  game=reload(game);
  assert.equal(harvestQuantity(game.farm.fields['east-1']),5);
  assert.match(performFieldAction(game,'east-1','compost'),/已经施过/);
  game.farm.fields['east-1'].growth=3;
  assert.equal(performFieldAction(game,'east-1','harvest'),'');
  assert.equal(game.farm.batches[0].remaining,5);
  assert.equal(game.farm.fields['east-1'].composted,false);
});
test('禽务帮工跨日保留排班，已处理状态与工资跨刷新且不会一天扣两次',()=>{
  let game=farm();
  game.farm.farmJobDone=game.farm.pastureJobDone=true;
  game.chickens.feed=4;game.chickens.nest=2;game.ducks.nest=1;game.geese.nest=1;
  assert.equal(hireWorker(game,'poultry',game.day,3),'');
  const plan={yards:['chicken','duck','goose'],tasks:['feed','water','collect','roundup'],reserve:1};
  assert.equal(assignWorker(game,'poultry',plan),'');
  const nav={move(worker,target){Object.assign(worker,target);return true;}};
  const run=()=>stepWorkers(game,nav,1,()=>{});
  run();game=reload(game);run();run();
  assert.equal(game.farm.workers.poultry.phase,'poultryDusk');
  assert.equal(game.chickens.feed,1);
  assert.deepEqual([game.chickens.eggs,game.ducks.eggs,game.geese.eggs],[2,1,1]);
  assert(game.chickens.watered&&game.geese.watered&&game.ducks.water===100);
  game.clockMinutes=duskStart;run();run();game=reload(game);run();
  assert.equal(game.geese.countedDay,game.day);
  assert.equal(game.coins,88);
  assert.equal(game.farm.workers.poultry.phase,'done');
  game.day++;nextWorkerDay(game);
  assert.equal(game.farm.workers.poultry.phase,'scheduled');
  assert.deepEqual(game.farm.workers.poultry.plan.yards,plan.yards);
  run();
  assert(takeoverWorker(game,'poultry',true));
  assert.match(hireWorker(game,'poultry',game.day,1),/已报到/);
});

test('只有禽务帮工时，牧场帧循环也会把工人从商店派到禽栏',()=>{
  const game=farm();
  game.chickens.feed=2;
  assert.equal(hireWorker(game,'poultry',game.day,1),'');
  assert.equal(assignWorker(game,'poultry',{yards:['chicken'],tasks:['feed','water'],reserve:1}),'');
  const worker=game.farm.workers.poultry;
  for(let frame=0;frame<1800&&worker.phase!=='done';frame++)step(game,1/30);
  assert.equal(worker.phase,'done');
  assert(game.chickens.fed&&game.chickens.watered);
  assert(Math.hypot(worker.x-coop.door.x,worker.z-coop.door.z)<.85);
});
