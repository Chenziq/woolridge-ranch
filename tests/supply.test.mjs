import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {cropOrder,cropStock,shop} from '../src/farming.mjs';
import {deliverSupply,supplyPlan} from '../src/supply.mjs';

const copy=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
const batch=(id,crop,remaining)=>({id,crop,remaining,sold:false});

test('供货仅在年检后开放，备齐库存并到店才能一次性结算',()=>{
  const game=newGame();
  game.rank=12;
  game.day=5;
  game.wool=2;
  game.farm.batches.push(batch(1,'corn',2));
  assert.equal(supplyPlan(game),null);
  game.free=true;
  assert.deepEqual(supplyPlan(game).requirements,['在「磨坊与谷仓」启用谷仓']);
  game.built.barn=true;
  const ordinaryOrder=cropOrder(game);
  assert.equal(deliverSupply(game,'first'),0);
  assert.equal(game.wool,2);
  assert.equal(cropStock(game,'corn'),2);

  Object.assign(game.player,shop.door);
  game.wool=1;
  assert.equal(deliverSupply(game,'first'),0);
  assert.equal(cropStock(game,'corn'),2);
  game.wool=2;
  assert.equal(deliverSupply(game,'first'),68);
  assert.equal(deliverSupply(game,'first'),0);
  assert.equal(game.coins,68);
  assert.equal(game.wool,0);
  assert.equal(cropStock(game,'corn'),0);
  assert.equal(game.farm.soldCycles,1);
  assert.equal(game.farm.cornSale,true);
  assert.deepEqual(cropOrder(game),ordinaryOrder);
});

test('顺序完成磨坊和山谷供货，既有设施、雇工记录和存档进度可沿用',()=>{
  const game=newGame();
  Object.assign(game,{rank:12,free:true,wool:8,meal:2});
  Object.assign(game.player,shop.door);
  Object.assign(game.built,{barn:true,mill:true});
  game.farm.batches.push(batch(1,'corn',5),batch(2,'wheat',5));
  assert.equal(deliverSupply(game,'mill'),0);
  assert.equal(deliverSupply(game,'first'),68);
  game.built.mill=false;
  assert.equal(deliverSupply(game,'mill'),0);
  game.built.mill=true;
  assert.equal(deliverSupply(game,'mill'),98);
  const restored=copy(game);
  assert.equal(supplyPlan(restored).id,'valley');
  assert.equal(supplyPlan(restored).requirements.length,3);
  restored.enclosure.stage=3;
  restored.farm.pastureJobDone=true;
  assert.equal(deliverSupply(restored,'valley'),0);
  restored.farm.farmJobDone=true;
  assert.equal(deliverSupply(restored,'valley'),185);
  assert.equal(supplyPlan(restored).seasonal,true);
  assert.equal(restored.coins,351);
  assert.equal(restored.wool,0);
  assert.equal(restored.meal,0);
  assert.equal(restored.farm.soldCycles,2);
});

test('季节订单仅结算一次，换季后旧订单失效且不扣金币或库存',()=>{
  const game=newGame();
  Object.assign(game,{rank:12,free:true,day:29,season:1,seasonDay:7,wool:3});
  Object.assign(game.player,shop.door);
  game.supply={completed:3,seasonalDeliveries:0};
  game.farm.batches.push(batch(1,'corn',3));
  const offer=supplyPlan(game);
  assert.equal(offer.through,29);
  assert.equal(offer.id,'season-23');
  assert.equal(deliverSupply(game,offer.id),90);
  assert.equal(supplyPlan(copy(game)).done,true);
  for(const sheep of game.sheep)sheep.home=true;
  assert.ok(evening(game));
  Object.assign(game.player,shop.door);
  assert.equal(supplyPlan(game).through,36);
  assert.equal(supplyPlan(game).id,'season-30');
  assert.equal(supplyPlan(game).deliveries,1);
  assert.equal(deliverSupply(game,offer.id),0);
  assert.equal(game.coins,110);
});
