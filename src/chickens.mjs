import {freeEggStock} from './seasonal-stock.mjs';
import {collectLitter} from './compost.mjs';
// The reserved site sits on the east approach to the southern bridge.
import {cropStock,nearShop,useCropStock} from './farming.mjs?v=0.6.6';
import {currentWeather,duskStart,ranchMinute} from './daylight.mjs';

export const coop={name:'松林鸡舍',x:2.7,z:38,halfX:3.1,halfZ:2.6,door:{x:2.7,z:34.6},cost:180};
export const henCount=2,coopCapacity=4,eggOrderCount=4,eggOrderReward=34,feedPrice=6,eggPrice=7;
export const coopUnlocked=game=>Boolean(game.land?.pines);
export const nearCoop=(game,actor=game.player)=>Math.hypot(actor.x-coop.door.x,actor.z-coop.door.z)<=4;
export const coopBuilt=game=>Boolean(game.chickens?.built);
export function initializeChickens(game){
  game.chickens??={built:false,deposit:0,feed:0,eggs:0,nest:0,careDays:0,bedding:0,fed:false,watered:false,door:false,orderDone:false};
}
export function payPoultryConstruction(game,flock,cost,installment){
  if(flock.built)return false;
  const outstanding=cost-flock.deposit;
  const price=installment&&!flock.deposit?cost/2:outstanding;
  if(game.coins<price)return false;
  game.coins-=price;
  flock.deposit+=price;
  if(flock.deposit===cost)Object.assign(flock,{built:true,deposit:0});
  return true;
}
export function buildCoop(game,installment=false){
  const flock=game.chickens;
  if(!coopUnlocked(game)||!payPoultryConstruction(game,flock,coop.cost,installment))return false;
  if(flock.built)flock.feed=3;
  return true;
}
export const canLetOut=game=>ranchMinute(game)>=8*60&&ranchMinute(game)<duskStart&&['sun','cloud'].includes(currentWeather(game));
export const chickensOutside=game=>coopBuilt(game)&&game.chickens.door&&canLetOut(game);
export const eggOrderReady=game=>coopBuilt(game)&&!game.chickens.orderDone&&game.chickens.careDays>=2&&freeEggStock(game,'chicken')>=eggOrderCount;

export function careForChickens(game,action,feedCost=1,actor=game.player){
  if(!coopBuilt(game)||!nearCoop(game,actor))return '';
  const flock=game.chickens;
  switch(action){
    case 'feed':
      if(flock.fed||flock.feed<feedCost)return '';
      flock.feed-=feedCost;flock.fed=true;
      return '鸡群已吃上禽粮。';
    case 'water':
      if(flock.watered)return '';
      flock.watered=true;return '给鸡舍添满了水。';
    case 'clean':
      if(!flock.bedding)return '';
      const litter=flock.bedding;
      collectLitter(game,litter);
      flock.bedding=0;
      return '换好了干铺料。'+(game.nursery?.built?'收集了 '+litter+' 份旧铺料。':'');
    case 'door':
      if(!flock.door&&!canLetOut(game))return '';
      flock.door=!flock.door;return flock.door?'打开了鸡栏门，母鸡在围场活动。':'清点完毕，两只母鸡已回棚。';
    case 'collect': {
      const count=flock.nest;
      if(!count)return '';
      flock.eggs+=count;flock.nest=0;
      return '捡了 '+count+' 枚鸡蛋。';
    }
    default:return '';
  }
}

export function finishChickenDay(game,adults=henCount){
  if(!coopBuilt(game))return 0;
  const flock=game.chickens;
  const eggs=flock.fed&&flock.watered&&flock.bedding<3?adults:0;
  if(eggs){
    flock.careDays++;
    flock.nest+=eggs;
  }
  flock.bedding=Math.min(3,flock.bedding+1);
  flock.fed=false;flock.watered=false;flock.door=false;
  return eggs;
}

export function buyChickenFeed(game){
  if(!coopBuilt(game)||!nearShop(game)||game.coins<feedPrice)return false;
  game.coins-=feedPrice;game.chickens.feed++;
  return true;
}
export const maxPoultryBatches=game=>game.largeFarm?.built?5:1;
export function millChickenFeed(game,batches=1){
  if(!Number.isInteger(batches)||batches<1||batches>maxPoultryBatches(game))return false;
  if(!coopBuilt(game)||!game.built.mill||cropStock(game,'corn')<2*batches||cropStock(game,'wheat')<batches)return false;
  useCropStock(game,'corn',2*batches);useCropStock(game,'wheat',batches);game.chickens.feed+=4*batches;
  return true;
}
export function deliverEggOrder(game){
  if(!nearShop(game)||!eggOrderReady(game))return false;
  game.chickens.eggs-=eggOrderCount;
  game.chickens.orderDone=true;
  game.coins+=eggOrderReward;
  return true;
}
export function sellChickenEgg(game){
  if(!coopBuilt(game)||!nearShop(game))return false;
  const flock=game.chickens;
  if(freeEggStock(game,'chicken')<=(flock.orderDone?0:eggOrderCount))return false;
  flock.eggs--;game.coins+=eggPrice;
  return true;
}
