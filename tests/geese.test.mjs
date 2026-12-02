import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,step,upgradeSave} from '../src/game.mjs';
import {duskStart} from '../src/daylight.mjs';
import {shop} from '../src/farming.mjs';
import * as geese from '../src/geese.mjs';

const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
function farm(){
  const game=newGame();
  Object.assign(game,{rank:12,free:true,coins:400,land:{pines:true}});
  game.chickens.built=true;game.chickens.orderDone=true;game.ducks.built=true;
  return game;
}
test('鹅苑需交过鸭蛋才可建造，旧档和重复付款不会重复发放母鹅禽粮',()=>{
  let game=farm();
  delete game.geese;
  game=reload(game);
  assert.equal(geese.buildGooseYard(game,true),false);
  assert.equal(game.coins,400);
  game.ducks.orderDone=true;
  assert(geese.buildGooseYard(game,true));
  assert.equal(game.geese.deposit,155);
  assert.equal(game.chickens.feed,0);
  game=reload(game);
  assert(geese.buildGooseYard(game));
  assert.equal(geese.buildGooseYard(game),false);
  assert.equal(game.coins,90);
  assert.equal(game.chickens.feed,3);
});
test('鹅鸣等当前事件结束才触发，跨日与刷新保留点灯进度且同夜不重响',()=>{
  let game=farm();
  game.ducks.orderDone=true;assert(geese.buildGooseYard(game));
  game.clockMinutes=geese.gooseAlertTime;
  game.event={type:'missing'};
  assert.equal(geese.checkGooseNight(game),false);
  game.event=null;
  step(game,.016);
  assert(geese.gooseAlert(game));
  Object.assign(game.player,geese.gooseYard.door);
  assert.equal(geese.careForGeese(game,'inspect'),'');
  assert(geese.careForGeese(game,'light'));
  game=reload(game);
  assert(geese.gooseAlert(game).lit);
  game.sheep.forEach(s=>s.home=true);
  assert(evening(game));
  assert(geese.gooseAlert(game).lit);
  Object.assign(game.player,geese.gooseYard.door);
  assert(geese.careForGeese(game,'inspect'));
  game.clockMinutes=geese.gooseAlertTime;
  assert.equal(geese.checkGooseNight(game),false);
});
test('三天照料产两枚鹅蛋，两个不同黄昏清点后才能到店领 49 金币一次',()=>{
  let game=farm();
  game.ducks.orderDone=true;assert(geese.buildGooseYard(game));
  for(let day=1;day<=3;day++){
    Object.assign(game.player,geese.gooseYard.door);
    assert.equal(geese.careForGeese(game,'roundup'),'');
    assert(geese.careForGeese(game,'feed'));
    assert(geese.careForGeese(game,'water'));
    if(day<3){
      game.clockMinutes=duskStart;
      assert(geese.careForGeese(game,'roundup'));
      assert.equal(geese.careForGeese(game,'roundup'),'');
    }
    game.sheep.forEach(s=>s.home=true);assert(evening(game));
  }
  assert.equal(game.geese.nest,2);
  Object.assign(game.player,geese.gooseYard.door);
  assert(geese.careForGeese(game,'collect'));
  assert.equal(geese.deliverGooseOrder(game),false);
  game=reload(game);
  Object.assign(game.player,shop.door);
  const coins=game.coins;
  assert(geese.deliverGooseOrder(game));
  assert.equal(geese.deliverGooseOrder(reload(game)),false);
  assert.equal(game.geese.eggs,0);
  assert.equal(game.coins,coins+49);
});
