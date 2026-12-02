import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {shop} from '../src/farming.mjs';
import * as N from '../src/nursery.mjs';

const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
function gooseFarm(){
  const game=newGame();
  Object.assign(game,{rank:12,free:true,coins:600,land:{pines:true},day:32});
  Object.assign(game.chickens,{built:true,orderDone:true});
  Object.assign(game.ducks,{built:true,orderDone:true});
  game.geese.built=true;
  return game;
}
function finish(game){
  for(const sheep of game.sheep)sheep.home=true;
  assert(evening(game));
}
function stockEgg(game,kind){
  Object.assign(game.player,shop.door);
  assert(N.buyFertileEgg(game,kind));
  Object.assign(game.player,N.nurserySite.door);
}
test('孵化间由首单鹅蛋解锁，读旧档可分两笔付款且起步禽粮只发一次',()=>{
  let game=gooseFarm();
  delete game.nursery;
  game=reload(game);
  assert.equal(N.buildNursery(game,true),false);
  assert.equal(game.coins,600);
  game.geese.orderDone=true;
  assert(N.buildNursery(game,true));
  assert.equal(game.nursery.deposit,190);
  game=reload(game);
  assert(N.buildNursery(game));
  assert.equal(N.buildNursery(game),false);
  assert.equal(game.coins,220);
  assert.equal(game.chickens.feed,2);
});
test('入孵同时锁定禽栏和育幼位，满位时蛋不会被扣掉',()=>{
  const game=gooseFarm();
  game.geese.orderDone=true;
  assert(N.buildNursery(game));
  for(const kind of ['chicken','chicken','duck'])stockEgg(game,kind);
  assert(N.setEgg(game,'chicken'));
  assert(N.setEgg(game,'chicken'));
  assert.equal(N.flockUsed(game,'chicken'),4);
  assert.equal(N.nurseryUsed(game),2);
  assert.equal(N.setEgg(game,'duck'),false);
  assert.equal(game.nursery.eggs.duck,1);
  assert.deepEqual(game.nursery.birds.map(bird=>bird.id),[1,2]);
});
test('鸡鸭鹅各按照料天数破壳和成长，刷新不掉进度，达青年时释放育幼位',()=>{
  for(const kind of ['chicken','duck','goose']){
    let game=gooseFarm();
    game.geese.orderDone=true;
    assert(N.buildNursery(game));
    stockEgg(game,kind);
    assert(N.setEgg(game,kind));
    const config=N.poultrySpecies[kind];
    game.chickens.feed=config.young;
    for(let day=0;day<config.hatch;day++){
      Object.assign(game.player,N.nurserySite.door);
      assert(N.tendNursery(game,'egg'));
      assert.equal(N.tendNursery(game,'egg'),false);
      game=reload(game);
      finish(game);
      if(day===0)assert.equal(reload(game).nursery.birds[0].progress,1);
    }
    assert.equal(game.nursery.birds[0].stage,'chick');
    const born=game.day;
    assert.equal(N.nurseryUsed(game),1);
    Object.assign(game.player,N.nurserySite.door);
    finish(game);
    assert.equal(game.nursery.birds[0].progress,0);
    for(let day=0;day<config.young;day++){
      Object.assign(game.player,N.nurserySite.door);
      assert(N.tendNursery(game,'chick'));
      game=reload(game);
      finish(game);
    }
    assert.equal(game.nursery.birds[0].stage,'young');
    assert.equal(game.nursery.birds[0].bornDay,born);
    assert.equal(N.nurseryUsed(game),0);
    assert.equal(N.flockUsed(game,kind),3);
    assert.equal(N.flockAdults(game,kind),2);
  }
});
