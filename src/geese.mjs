import {freeEggStock} from './seasonal-stock.mjs';
import {canLetOut,payPoultryConstruction} from './chickens.mjs?v=0.6.6';
import {duckYardBuilt,duckYardUnlocked} from './ducks.mjs?v=0.6.6';
import {dayStart,duskStart,isNight,ranchMinute} from './daylight.mjs';
import {nearShop} from './farming.mjs?v=0.6.6';

export const gooseYard={name:'林缘鹅苑',x:5.2,z:48.5,halfX:3.4,halfZ:2.75,door:{x:5.2,z:44.8},cost:310};
export const gooseCount=2,gooseCapacity=4,gooseOrderCount=2,gooseOrderReward=49,gooseEggPrice=21;
export const gooseAlertTime=19*60+25;
export const gooseYardUnlocked=game=>duckYardUnlocked(game)&&duckYardBuilt(game)&&game.ducks.orderDone;
export const gooseYardBuilt=game=>Boolean(game.geese?.built);
export const nearGooseYard=(game,actor=game.player)=>Math.hypot(actor.x-gooseYard.door.x,actor.z-gooseYard.door.z)<=4;
export const geeseOutside=game=>gooseYardBuilt(game)&&game.geese.door;
export const geeseDue=game=>gooseYardBuilt(game)&&game.geese.countedDay!==game.day&&
  game.clockMinutes>=duskStart&&(ranchMinute(game)>=duskStart||ranchMinute(game)<dayStart);
export const gooseAlert=game=>game.geese?.alert||null;

export function initializeGeese(game){
  game.geese??={built:false,deposit:0,fed:false,watered:false,door:false,careDays:0,roundups:0,countedDay:null,
    nest:0,eggs:0,orderDone:false,alert:null,lastAlertDay:null};
}
export function buildGooseYard(game,installment=false){
  const flock=game.geese;
  if(!gooseYardUnlocked(game)||!payPoultryConstruction(game,flock,gooseYard.cost,installment))return false;
  if(flock.built)game.chickens.feed+=3;
  return true;
}
export function careForGeese(game,action,feedCost=1,actor=game.player){
  if(!gooseYardBuilt(game)||!nearGooseYard(game,actor))return '';
  const flock=game.geese;
  switch(action){
    case 'feed':
      if(flock.fed||game.chickens.feed<feedCost)return '';
      game.chickens.feed-=feedCost;flock.fed=true;
      return '鹅群已吃上禽粮。';
    case 'water':
      if(flock.watered)return '';
      flock.watered=true;return '给鹅苑添满了饮水。';
    case 'door':
      if(flock.door||!canLetOut(game)||flock.alert)return '';
      flock.door=true;return '打开了宽栏门，两只母鹅在围场活动。';
    case 'close':
      if(!flock.door)return '';
      flock.door=false;return '母鹅已回到围栏内。';
    case 'roundup':
      if(!geeseDue(game))return '';
      flock.countedDay=game.day;flock.roundups++;flock.door=false;
      return '黄昏清点完成，鹅群已全部回栏。';
    case 'light':
      if(!flock.alert||flock.alert.lit)return '';
      flock.alert.lit=true;return '点亮了林缘鹅苑的灯。';
    case 'inspect':
      if(!flock.alert?.lit||flock.door)return '';
      flock.alert=null;return '巡查完成，围栏完好，鹅群平安。';
    case 'collect': {
      if(!flock.nest)return '';
      const count=flock.nest;
      flock.eggs+=count;flock.nest=0;
      return '捡了 '+count+' 枚鹅蛋。';
    }
    default:return '';
  }
}
export function checkGooseNight(game){
  if(!gooseYardBuilt(game)||game.event||gooseAlert(game)||!isNight(game)||game.clockMinutes<gooseAlertTime)return false;
  const flock=game.geese;
  if(flock.lastAlertDay!==null&&(game.day-flock.lastAlertDay<3||(game.day+game.season)%5!==0))return false;
  flock.lastAlertDay=game.day;
  flock.alert={day:game.day,lit:false};
  return true;
}
export function finishGooseDay(game,adults=gooseCount){
  if(!gooseYardBuilt(game))return 0;
  const flock=game.geese;
  let eggs=0;
  if(flock.fed&&flock.watered){
    flock.careDays++;
    if(flock.careDays%3===0){eggs=adults;flock.nest+=eggs;}
  }
  flock.fed=false;flock.watered=false;flock.door=false;
  return eggs;
}
export const gooseOrderReady=game=>gooseYardBuilt(game)&&!game.geese.orderDone&&game.geese.roundups>=2&&freeEggStock(game,'goose')>=gooseOrderCount;
export function deliverGooseOrder(game){
  if(!nearShop(game)||!gooseOrderReady(game))return false;
  game.geese.eggs-=gooseOrderCount;game.geese.orderDone=true;game.coins+=gooseOrderReward;
  return true;
}
export function sellGooseEgg(game){
  if(!gooseYardBuilt(game)||!nearShop(game)||freeEggStock(game,'goose')<=(game.geese.orderDone?0:gooseOrderCount))return false;
  game.geese.eggs--;game.coins+=gooseEggPrice;
  return true;
}
