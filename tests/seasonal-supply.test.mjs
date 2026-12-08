import assert from 'node:assert/strict';
import test from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {cropStock,shop,useCropStock} from '../src/farming.mjs';
import {sellDuckEgg} from '../src/ducks.mjs';
import {pineSupplyOffers,reservePineSupply,releasePineSupply,deliverPineSupply,
  pineAnnualProgress,claimAnnualPineReward,annualPineReward} from '../src/seasonal-supply.mjs';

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

test('旧回执计入各季，重复春单不多算，集齐后才能领奖',()=>{
  const old=winterSave();
  Object.assign(old,{day:91,season:1,seasonDay:1});
  old.largeFarm.seasonal={reservations:{},lastDelivered:84,deliveries:4,firstWinter:false};
  old.diary=[
    {day:56,season:0,note:'已交付「春苗与鸭蛋」，收入 105 金币。'},
    {day:63,season:1,note:'已交付「夏日玉米篮」，收入 110 金币。'},
    {day:74,season:2,note:'已交付「秋收鹅蛋单」，收入 135 金币。'},
    {day:84,season:0,note:'已交付「春苗与鸭蛋」，收入 105 金币。'},
  ];
  const partial=reload(old);
  assert.deepEqual(pineAnnualProgress(partial).seasons.map(season=>season.done),[true,true,true,false]);
  assert.equal(claimAnnualPineReward(partial),0);
  old.diary=[];
  old.largeFarm.seasonal.deliveries=5;
  let game=reload(old);
  assert.equal(pineAnnualProgress(game).count,4);
  const coins=game.coins;
  assert.equal(claimAnnualPineReward(game),annualPineReward);
  assert.equal(claimAnnualPineReward(game),0);
  game=reload(game);
  assert.equal(claimAnnualPineReward(game),0);
  assert.equal(game.coins,coins+annualPineReward);
  assert.equal(pineAnnualProgress(game).advancedStart,98);
  assert.equal(pineSupplyOffers(game)[0].advanced,false);
  assert.equal(pineSupplyOffers(game)[1].advanced,true);
});

test('已预留的下季基础单保持原配方，进阶单从再下一季起开放并可结算',()=>{
  const old=winterSave();
  Object.assign(old,{day:84,season:0,seasonDay:1});
  old.largeFarm.seasonal={reservations:{},lastDelivered:84,deliveries:5,firstWinter:false};
  let game=reload(old);
  game.farm.batches.push({id:2,crop:'corn',remaining:4,sold:true});
  assert(reservePineSupply(game,91));
  assert.equal(claimAnnualPineReward(game),annualPineReward);
  assert.equal(pineAnnualProgress(game).advancedStart,98);
  assert.equal(pineSupplyOffers(game)[1].advanced,false);
  assert.equal(pineSupplyOffers(game)[1].lines[0].held,4);
  Object.assign(game,{day:98,season:2,seasonDay:1});
  game=reload(game);
  assert.equal(cropStock(game,'corn'),4);
  const [current]=pineSupplyOffers(game);
  assert(current.advanced);
  assert.deepEqual(current.lines.map(({key,count})=>[key,count]),[['wheat',6],['potato',3],['goose',4]]);
  game.farm.batches.push({id:3,crop:'wheat',remaining:6,sold:true});
  game.geese.eggs=4;
  assert(reservePineSupply(game,98));
  assert.equal(deliverPineSupply(game,98),300);
  assert.equal(deliverPineSupply(reload(game),98),0);
});
