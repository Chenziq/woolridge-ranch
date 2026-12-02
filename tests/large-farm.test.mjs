import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {coopCapacity,millChickenFeed} from '../src/chickens.mjs';
import {cropStock,farmAccess,farmPlot,performFieldAction,shop} from '../src/farming.mjs';
import {flockCapacity} from '../src/nursery.mjs';
import * as large from '../src/large-farm.mjs';

const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
function farm(){
  const game=newGame();
  Object.assign(game,{rank:12,coins:600,free:true,land:{pines:true},day:47});
  Object.assign(game.built,{barn:true,mill:true});
  game.chickens.built=true;
  game.nursery.built=true;
  game.nursery.birds.push({id:1,kind:'chicken',stage:'young',progress:0});
  return game;
}
test('青年禽和施肥都完成才可扩建，分期读档后解锁两块饲料田及三栏容量',()=>{
  let game=farm();
  const initial=game.coins;
  delete game.largeFarm;
  game=reload(game);
  assert.equal(large.buildLargeFarm(game,true),false);
  game.compost.applied=true;
  game.nursery.birds[0].stage='chick';
  assert.equal(large.buildLargeFarm(game,true),false);
  assert.equal(game.coins,initial);
  game.nursery.birds[0].stage='young';
  assert.equal(flockCapacity(game,'chicken'),coopCapacity);
  assert(farmAccess(game,farmPlot('pines-1')));
  assert(large.buildLargeFarm(game,true));
  assert.equal(game.largeFarm.deposit,260);
  game=reload(game);
  assert(large.buildLargeFarm(game));
  assert.equal(large.buildLargeFarm(game),false);
  assert.equal(game.coins,initial-520);
  for(const kind of ['chicken','duck','goose'])assert.equal(flockCapacity(game,kind),8);
  for(const id of ['pines-1','pines-2']){
    assert.equal(farmAccess(game,farmPlot(id)),'');
    assert.equal(performFieldAction(game,id,'till'),'');
  }
});
test('批量磨禽粮全量扣料，预留跨冬且到店每冬交付一次',()=>{
  let game=farm();
  game.compost.applied=true;
  game.farm.batches=[{id:1,crop:'corn',remaining:4},{id:2,crop:'wheat',remaining:4}];
  assert.equal(millChickenFeed(game,2),false);
  assert(large.buildLargeFarm(game));
  assert.equal(millChickenFeed(game,3),false);
  assert.equal(cropStock(game,'corn'),4);
  assert(millChickenFeed(game,2));
  assert.equal(game.chickens.feed,8);
  assert.equal(cropStock(game,'corn'),0);
  assert.equal(cropStock(game,'wheat'),2);
  assert(large.reserveWinterFeed(game));
  assert.equal(large.reserveWinterFeed(game),false);
  assert.equal(game.chickens.feed,0);
  game.season=2;game.seasonDay=7;game.chickens.eggs=2;
  game=reload(game);
  assert.equal(large.winterOffer(game).ready,false);
  for(const sheep of game.sheep)sheep.home=true;
  assert(evening(game));
  game=reload(game);
  assert.equal(game.season,3);
  assert.equal(large.winterOffer(game).ready,true);
  assert.equal(large.deliverWinterSupply(game),0);
  Object.assign(game.player,shop.door);
  const coins=game.coins;
  assert.equal(large.deliverWinterSupply(game),140);
  assert.equal(large.deliverWinterSupply(reload(game)),0);
  assert.equal(game.coins,coins+140);
  assert.equal(cropStock(game,'wheat'),0);
  assert.equal(game.chickens.eggs,0);
  assert(game.largeFarm.crossSeason);
});
