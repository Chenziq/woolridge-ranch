import {cropStock,crops,nearShop,pinCropOrder,useCropStock} from './farming.mjs?v=0.6.6';
import {freeSeasonDays,recordDiary,seasons} from './game.mjs?v=0.7.0';

export const supplyStages=[
  {id:'first',name:'溪谷初供',items:{corn:2,wool:2},reward:68},
  {id:'mill',name:'磨坊备粮',items:{wheat:3,meal:1},reward:98},
  {id:'valley',name:'山谷联供',items:{corn:3,wheat:2,wool:6,meal:1},reward:185},
];
const seasonalOrders=[
  {name:'春耕备货',items:{potato:3,wool:3},reward:93},
  {name:'夏日集市',items:{corn:3,wool:3},reward:90},
  {name:'秋收储粮',items:{wheat:3,potato:3,meal:1},reward:110},
  {name:'冬日备料',items:{meal:3,wool:4},reward:128},
];
const materialNames={wool:'羊毛',meal:'谷物饲料'};

function unmetRequirements(game,id){
  if(id==='first')return game.built.barn?[]:['在「磨坊与谷仓」启用谷仓'];
  if(id==='mill')return game.built.mill?[]:['在「磨坊与谷仓」启用风车磨坊'];
  if(id==='valley')return [
    game.enclosure.stage<3&&'完工山谷羊圈',
    !game.farm.pastureJobDone&&'让放牧帮工完成一次任务',
    !game.farm.farmJobDone&&'让农事帮工完成一次任务',
  ].filter(Boolean);
  return [];
}

export function supplyPlan(game){
  if(!game.free)return null;
  const completed=game.supply?.completed??0;
  const seasonal=!supplyStages[completed];
  const startDay=game.day-game.seasonDay+1;
  const order=seasonal?seasonalOrders[game.season]:supplyStages[completed];
  const id=seasonal?'season-'+startDay:order.id;
  const items=Object.entries(order.items).map(([key,count])=>({
    key,count,name:materialNames[key]||crops[key].name,
    stock:materialNames[key]?game[key]:cropStock(game,key),
  }));
  const requirements=unmetRequirements(game,id);
  const done=seasonal&&game.supply?.lastSeasonStart===startDay;
  return {...order,id,items,requirements,done,seasonal,completed,startDay,
    name:seasonal?seasons[game.season].name+'季 · '+order.name:order.name,
    through:seasonal?startDay+freeSeasonDays-1:null,
    deliveries:game.supply?.seasonalDeliveries??0,
    ready:!done&&!requirements.length&&items.every(item=>item.stock>=item.count)};
}

export function deliverSupply(game,id){
  const offer=supplyPlan(game);
  if(!offer?.ready||offer.id!==id||!nearShop(game))return 0;
  pinCropOrder(game);
  for(const item of offer.items){
    if(materialNames[item.key])game[item.key]-=item.count;
    else useCropStock(game,item.key,item.count,{selling:true});
  }
  const progress=game.supply??={completed:0,seasonalDeliveries:0};
  if(offer.seasonal){
    progress.lastSeasonStart=offer.startDay;
    progress.seasonalDeliveries++;
  }else progress.completed++;
  game.coins+=offer.reward;
  recordDiary(game,'交付供货计划「'+offer.name+'」，收入 '+offer.reward+' 金币');
  return offer.reward;
}
