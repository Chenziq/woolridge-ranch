import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {shop} from '../src/farming.mjs';
import {buildCoop,deliverEggOrder} from '../src/chickens.mjs';
import * as ducks from '../src/ducks.mjs';

const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));

function chickenFarm(){
  const game=newGame();
  Object.assign(game,{rank:12,free:true,coins:500,land:{pines:true}});
  assert(buildCoop(game));
  return game;
}
function unlockDucks(game){
  game.chickens.careDays=2;
  game.chickens.eggs=4;
  Object.assign(game.player,shop.door);
  assert(deliverEggOrder(game));
}
test('旧档只在鸡蛋交单后解锁鸭栏，订金、尾款与起步禽粮只记一次',()=>{
  let game=chickenFarm();
  delete game.ducks;
  game=reload(game);
  const before=game.coins;
  assert.equal(ducks.buildDuckYard(game),false);
  assert.equal(ducks.buildDuckYard(game,true),false);
  assert.equal(game.coins,before);
  unlockDucks(game);
  assert(ducks.duckYardUnlocked(game));
  assert(ducks.buildDuckYard(game,true));
  assert.equal(game.ducks.deposit,120);
  assert.equal(game.chickens.feed,3);
  game=reload(game);
  assert(ducks.buildDuckYard(game));
  assert.equal(ducks.buildDuckYard(game),false);
  assert.equal(game.coins,before+34-240);
  assert.equal(game.chickens.feed,6);
});

test('泥叶或缺水会暂停产蛋，跨日累计两批鸭蛋后可到店领一次奖',()=>{
  let game=chickenFarm();
  unlockDucks(game);
  assert(ducks.buildDuckYard(game));
  const close=()=>{
    game.sheep.forEach(s=>s.home=true);
    assert(evening(game));
  };
  Object.assign(game.player,ducks.duckYard.door);
  game.weather='rain';
  assert(ducks.careForDucks(game,'water'));
  assert(ducks.careForDucks(game,'feed'));
  close();
  assert.equal(game.ducks.careDays,0);
  assert.equal(game.ducks.dirt,3);
  for(let day=1;day<=4;day++){
    Object.assign(game.player,ducks.duckYard.door);
    assert(ducks.careForDucks(game,'clean'));
    assert(ducks.careForDucks(game,'water'));
    assert(ducks.careForDucks(game,'feed'));
    assert.equal(ducks.careForDucks(game,'feed'),'');
    if(day===1)game=reload(game);
    close();
    assert.equal(game.ducks.careDays,day);
    assert.equal(game.ducks.nest,Math.floor(day/2)*2);
  }
  Object.assign(game.player,ducks.duckYard.door);
  assert(ducks.careForDucks(game,'collect'));
  assert.equal(ducks.careForDucks(game,'collect'),'');
  assert.equal(ducks.deliverDuckOrder(game),false);
  game=reload(game);
  Object.assign(game.player,shop.door);
  assert.equal(ducks.sellDuckEgg(game),false);
  const balance=game.coins;
  assert(ducks.deliverDuckOrder(game));
  assert.equal(ducks.deliverDuckOrder(reload(game)),false);
  assert.equal(game.coins,balance+60);
  assert.equal(game.ducks.eggs,0);
});
