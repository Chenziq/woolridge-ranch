import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import * as poultry from '../src/chickens.mjs';
import {shop} from '../src/farming.mjs';

test('松林鸡舍按阶段扣款，旧档迁移和重复操作不会重复发放母鸡与禽粮',()=>{
  const game=newGame();
  delete game.chickens;
  game.coins=200;
  upgradeSave(game);
  assert.equal(poultry.buildCoop(game),false);
  game.land.pines=true;
  assert.equal(poultry.buildCoop(game,true),true);
  assert.equal(game.coins,110);
  assert.equal(game.chickens.built,false);
  const reloaded=upgradeSave(JSON.parse(JSON.stringify(game)));
  assert.equal(poultry.buildCoop(reloaded,true),true);
  assert.equal(poultry.buildCoop(reloaded),false);
  assert.equal(reloaded.coins,20);
  assert.equal(reloaded.chickens.feed,3);
});

test('喂食与添水各记一次，日结产蛋，鸡蛋只能在阿棠店门处交一次',()=>{
  const game=newGame();
  Object.assign(game,{rank:12,free:true,coins:180,land:{pines:true}});
  for(const sheep of game.sheep)sheep.home=true;
  assert.equal(poultry.buildCoop(game),true);
  for(let day=0;day<2;day++){
    Object.assign(game.player,poultry.coop.door);
    assert(poultry.careForChickens(game,'feed'));
    assert.equal(poultry.careForChickens(game,'feed'),'');
    assert(poultry.careForChickens(game,'water'));
    assert(evening(game));
    for(const sheep of game.sheep)sheep.home=true;
  }
  Object.assign(game.player,poultry.coop.door);
  assert(poultry.careForChickens(game,'collect'));
  assert.equal(poultry.careForChickens(game,'collect'),'');
  assert.equal(game.chickens.eggs,4);
  assert.equal(poultry.deliverEggOrder(game),false);
  const reloaded=upgradeSave(JSON.parse(JSON.stringify(game)));
  Object.assign(reloaded.player,shop.door);
  const coins=reloaded.coins;
  assert.equal(poultry.sellChickenEgg(reloaded),false);
  assert.equal(poultry.deliverEggOrder(reloaded),true);
  assert.equal(poultry.deliverEggOrder(reloaded),false);
  assert.equal(reloaded.coins,coins+34);
  assert.equal(reloaded.chickens.eggs,0);
});
