import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {cropStock,shop,useCropStock} from '../src/farming.mjs';
import {sellDuckEgg} from '../src/ducks.mjs';
import {pineSupplyOffers,reservePineSupply,releasePineSupply,deliverPineSupply} from '../src/seasonal-supply.mjs';

function winterSave(){
  const game=newGame();
  Object.assign(game,{day:49,season:3,seasonDay:1,rank:12,free:true,coins:300});
  game.largeFarm={built:true,deposit:0,lastWinter:49,deliveries:1,reserved:null,crossSeason:true};
  game.ducks.built=game.ducks.orderDone=true;game.ducks.eggs=2;
  game.farm.batches=[{id:1,crop:'potato',remaining:3,sold:true}];
  Object.assign(game.player,shop.door);
  return game;
}
const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
test('冬季旧档解锁春季预告，预留保护库存并随跨季保留',()=>{
  let game=winterSave();
  game.largeFarm.deliveries=0;
  assert.deepEqual(pineSupplyOffers(game),[]);
  game.largeFarm.deliveries=1;
  game=reload(game);
  const [winter,spring]=pineSupplyOffers(game);
  assert(winter.legacy&&winter.done);
  assert.equal(spring.start,56);
  assert.equal(spring.through,62);
  assert(reservePineSupply(game,spring.start));
  assert.equal(reservePineSupply(game,spring.start),false);
  assert.equal(useCropStock(game,'potato',1),false);
  assert.equal(sellDuckEgg(game),false);
  assert.equal(cropStock(game),3);
  assert.equal(deliverPineSupply(game,spring.start),0);
  game.day=55;game.seasonDay=7;
  for(const sheep of game.sheep)sheep.home=true;
  assert(evening(game));
  game=reload(game);
  assert.equal(game.season,0);
  const [current,next]=pineSupplyOffers(game);
  assert(current.ready);
  assert.equal(next.season,1);
  assert.deepEqual(current.lines.map(line=>line.held),[3,2]);
  assert.equal(deliverPineSupply(game,spring.start),0);
  Object.assign(game.player,shop.door);
  const coins=game.coins;
  assert.equal(deliverPineSupply(game,spring.start),105);
  game=reload(game);
  assert.equal(deliverPineSupply(game,spring.start),0);
  assert.equal(game.coins,coins+105);
  assert.equal(game.largeFarm.seasonal.deliveries,1);
  assert.equal(game.ducks.eggs,0);
  assert.equal(cropStock(game),0);
});

test('允许补齐部分备货和释放，过期备货恢复可售且旧订单失效',()=>{
  let game=reload(winterSave());
  game.farm.batches[0].remaining=1;
  const spring=pineSupplyOffers(game)[1];
  assert(reservePineSupply(game,spring.start));
  assert.equal(game.largeFarm.seasonal.reservations[spring.start].items.potato,1);
  assert(releasePineSupply(game,spring.start));
  assert.equal(cropStock(game,'potato'),1);
  assert(reservePineSupply(game,spring.start));
  game.farm.batches[0].remaining+=2;
  assert(reservePineSupply(game,spring.start));
  assert.equal(cropStock(game,'potato'),0);
  game.day=63;game.season=1;game.seasonDay=1;
  game=reload(game);
  assert.equal(cropStock(game,'potato'),3);
  assert.equal(deliverPineSupply(game,spring.start),0);
  assert.equal(Object.keys(game.largeFarm.seasonal.reservations).length,0);
  assert.equal(pineSupplyOffers(game)[0].name,'夏日玉米篮');
});

test('四季订单各有配方，相邻订单不会重复预留同一份小麦',()=>{
  const game=reload(winterSave());
  game.largeFarm.seasonal.firstWinter=false;
  const expected=['春苗与鸭蛋','夏日玉米篮','秋收鹅蛋单','冬日双蛋篮'];
  for(let season=0;season<4;season++){
    game.season=season;
    const [current,next]=pineSupplyOffers(game);
    assert.equal(current.name,expected[season]);
    assert.equal(next.name,expected[(season+1)%4]);
    assert.equal(current.through-current.start,6);
  }
  game.season=2;
  game.farm.batches.push({id:2,crop:'wheat',remaining:4,sold:true});
  game.geese.eggs=2;
  const [autumn,winter]=pineSupplyOffers(game);
  assert(reservePineSupply(game,autumn.start));
  assert(reservePineSupply(game,winter.start));
  assert.equal(game.largeFarm.seasonal.reservations[winter.start].items.wheat,1);
  assert.equal(cropStock(game,'wheat'),0);
});

test('年检前也能预留下季物资，进入四季日历时自动绑定实际订单',()=>{
  let game=winterSave();
  game.free=false;
  game=reload(game);
  const [preview]=pineSupplyOffers(game);
  assert(preview.preview);
  assert.equal(preview.start,null);
  assert(reservePineSupply(game,preview.key));
  game=reload(game);
  assert.equal(cropStock(game,'potato'),0);
  game.free=true;game.seasonDay=1;
  game=reload(game);
  const [winter,spring]=pineSupplyOffers(game);
  assert(winter.done);
  assert.equal(spring.lines[0].held,3);
});
