import {freeEggStock} from './seasonal-stock.mjs';
import {canLetOut,coopBuilt,coopUnlocked,payPoultryConstruction} from './chickens.mjs?v=0.6.6';
import {nearShop} from './farming.mjs?v=0.6.6';
import {rainedToday} from './daylight.mjs';

export const duckYard={name:'溪边鸭栏',x:1.6,z:26.9,halfX:3.1,halfZ:2.65,door:{x:1.6,z:30.4},cost:240};
export const duckCount=2,duckCapacity=4,duckOrderCount=4,duckOrderReward=60,duckEggPrice=13;
export const pondMinWater=50,pondMaxDirt=1;
export const duckYardUnlocked=game=>coopUnlocked(game)&&coopBuilt(game)&&game.chickens.orderDone;
export const duckYardBuilt=game=>Boolean(game.ducks?.built);
export const nearDuckYard=(game,actor=game.player)=>Math.hypot(actor.x-duckYard.door.x,actor.z-duckYard.door.z)<=4;
export const ducksOutside=game=>duckYardBuilt(game)&&game.ducks.door&&canLetOut(game);
export const pondReady=game=>game.ducks.water>=pondMinWater&&game.ducks.dirt<=pondMaxDirt;
export function initializeDucks(game){
  game.ducks??={built:false,deposit:0,fed:false,door:false,water:0,dirt:2,careDays:0,nest:0,eggs:0,orderDone:false};
}
export function buildDuckYard(game,installment=false){
  const ducks=game.ducks;
  if(!duckYardUnlocked(game)||!payPoultryConstruction(game,ducks,duckYard.cost,installment))return false;
  if(ducks.built)game.chickens.feed+=3;
  return true;
}
export function careForDucks(game,action,feedCost=1,actor=game.player){
  if(!duckYardBuilt(game)||!nearDuckYard(game,actor))return '';
  const ducks=game.ducks;
  switch(action){
    case 'feed':
      if(ducks.fed||game.chickens.feed<feedCost)return '';
      game.chickens.feed-=feedCost;ducks.fed=true;
      return '鸭群已吃上禽粮。';
    case 'water':
      if(ducks.water===100)return '';
      ducks.water=100;return '浅水池已添满。';
    case 'clean':
      if(!ducks.dirt)return '';
      ducks.dirt=0;return '清走了浅水池里的泥叶。';
    case 'door':
      if(!ducks.door&&!canLetOut(game))return '';
      ducks.door=!ducks.door;
      return ducks.door?'打开了鸭栏门。':'清点完毕，两只母鸭已回棚。';
    case 'collect': {
      if(!ducks.nest)return '';
      const count=ducks.nest;
      ducks.eggs+=count;ducks.nest=0;
      return '捡了 '+count+' 枚鸭蛋。';
    }
    default:return '';
  }
}
export function finishDuckDay(game,adults=duckCount){
  if(!duckYardBuilt(game))return 0;
  const ducks=game.ducks;
  let eggs=0;
  if(ducks.fed&&pondReady(game)){
    ducks.careDays++;
    if(ducks.careDays%2===0){eggs=adults;ducks.nest+=eggs;}
  }
  ducks.dirt=Math.min(3,ducks.dirt+(rainedToday(game)?2:1));
  ducks.water=Math.max(0,ducks.water-(game.season===1&&game.weather==='sun'?70:45));
  ducks.fed=false;ducks.door=false;
  return eggs;
}
export const duckOrderReady=game=>duckYardBuilt(game)&&!game.ducks.orderDone&&freeEggStock(game,'duck')>=duckOrderCount;
export function deliverDuckOrder(game){
  if(!nearShop(game)||!duckOrderReady(game))return false;
  game.ducks.eggs-=duckOrderCount;game.ducks.orderDone=true;game.coins+=duckOrderReward;
  return true;
}
export function sellDuckEgg(game){
  if(!duckYardBuilt(game)||!nearShop(game)||freeEggStock(game,'duck')<=(game.ducks.orderDone?0:duckOrderCount))return false;
  game.ducks.eggs--;game.coins+=duckEggPrice;
  return true;
}
