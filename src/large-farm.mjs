import {payPoultryConstruction} from './chickens.mjs?v=0.6.6';
import {cropStock,nearShop,useCropStock} from './farming.mjs?v=0.6.6';
import {nurseryBuilt} from './nursery.mjs?v=0.6.6';

export const largeFarmCost=520;
export const winterSupply={feed:8,wheat:2,eggs:2,reward:140};
export const largeFarmBuilt=game=>Boolean(game.largeFarm?.built);
export const hasRaisedPoultry=game=>Boolean(game.nursery?.birds.some(bird=>bird.stage==='young'||bird.stage==='adult'));
export const largeFarmUnlocked=game=>nurseryBuilt(game)&&hasRaisedPoultry(game)&&Boolean(game.compost?.applied);

export function initializeLargeFarm(game){
  game.largeFarm??={built:false,deposit:0,reserved:null,lastWinter:null,deliveries:0,crossSeason:false};
}
export function buildLargeFarm(game,installment=false){
  return largeFarmUnlocked(game)&&payPoultryConstruction(game,game.largeFarm,largeFarmCost,installment);
}
export function reserveWinterFeed(game){
  if(!largeFarmBuilt(game)||game.largeFarm.deliveries||game.largeFarm.reserved||game.chickens.feed<winterSupply.feed)return false;
  if(game.season===3&&game.largeFarm.lastWinter===game.day-game.seasonDay+1)return false;
  game.chickens.feed-=winterSupply.feed;
  game.largeFarm.reserved={day:game.day,count:winterSupply.feed};
  return true;
}
export function releaseWinterFeed(game){
  if(!largeFarmBuilt(game)||!game.largeFarm.reserved)return false;
  game.chickens.feed+=game.largeFarm.reserved.count;
  game.largeFarm.reserved=null;
  return true;
}
export function winterOffer(game){
  if(!largeFarmBuilt(game))return null;
  const {reserved,lastWinter,deliveries,crossSeason}=game.largeFarm;
  const start=game.day-game.seasonDay+1,winter=game.season===3,done=winter&&lastWinter===start;
  const items=[
    {name:'预留禽粮',stock:reserved?.count??0,count:winterSupply.feed,unit:'份'},
    {name:'小麦',stock:cropStock(game,'wheat'),count:winterSupply.wheat,unit:'份'},
    {name:'鸡蛋',stock:game.chickens.eggs,count:winterSupply.eggs,unit:'枚'},
  ];
  return {winter,start,done,items:items,deliveries,crossSeason,
    ready:!deliveries&&winter&&!done&&items.every(item=>item.stock>=item.count)};
}
export function deliverWinterSupply(game){
  const offer=winterOffer(game);
  if(!offer?.ready||!nearShop(game))return 0;
  const plan=game.largeFarm;
  useCropStock(game,'wheat',winterSupply.wheat,{selling:true});
  game.chickens.eggs-=winterSupply.eggs;
  plan.crossSeason||=plan.reserved.day<offer.start;
  plan.reserved=null;
  plan.lastWinter=offer.start;
  plan.deliveries++;
  if(plan.seasonal)plan.seasonal.firstWinter=true;
  game.coins+=winterSupply.reward;
  return winterSupply.reward;
}
