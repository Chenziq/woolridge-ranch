import {cropStock,crops,nearShop,useCropStock} from './farming.mjs?v=0.6.6';
import {eggFlocks,freeEggStock,freeSeasonDays} from './seasonal-stock.mjs';

const orders=[
  {name:'春苗与鸭蛋',reward:105,items:{potato:3,duck:2}},
  {name:'夏日玉米篮',reward:110,items:{corn:4,chicken:4}},
  {name:'秋收鹅蛋单',reward:135,items:{wheat:3,goose:2}},
  {name:'冬日双蛋篮',reward:145,items:{wheat:2,chicken:2,duck:2}},
];
const advancedOrders=[
  {name:'进阶春耕礼篮',reward:235,items:{potato:6,duck:4,chicken:2}},
  {name:'进阶盛夏玉米篮',reward:250,items:{corn:8,chicken:6,duck:2}},
  {name:'进阶秋收丰年单',reward:300,items:{wheat:6,potato:3,goose:4}},
  {name:'进阶冬储三蛋篮',reward:325,items:{wheat:5,chicken:4,duck:4,goose:2}},
];
const eggNames={chicken:'鸡蛋',duck:'鸭蛋',goose:'鹅蛋'};
const names=['春季','夏季','秋季','冬季'];
export const annualPineReward=300;
const seasonStart=game=>game.day-game.seasonDay+1;
const seasonAt=(game,start)=>{
  const cycles=(seasonStart(game)-start)/freeSeasonDays;
  return Number.isInteger(cycles)&&cycles>=0?(game.season-cycles%4+4)%4:null;
};
// Keep delivery history separate from the original winter order and valley supply.
export const pineSupplyUnlocked=game=>Boolean(game.largeFarm?.built&&game.largeFarm.deliveries>0);
export function initializePineSupply(game){
  const plan=game.largeFarm;
  plan.seasonal??={reservations:{},lastDelivered:null,deliveries:0,
    firstWinter:pineSupplyUnlocked(game)&&game.season===3&&(!game.free||plan.lastWinter===seasonStart(game))};
  const progress=plan.seasonal;
  if(progress.annual)return;
  const completed=orders.map(({name,reward},season)=>progress.deliveries>0&&
    game.diary.some(entry=>entry.season===season&&entry.note==='已交付「'+name+'」，收入 '+reward+' 金币。'));
  if(game.free&&progress.deliveries>0&&Number.isSafeInteger(progress.lastDelivered)){
    const latest=seasonAt(game,progress.lastDelivered);
    if(latest!==null){
      completed[latest]=true;
      // The old diary keeps only recent receipts. Infer a season only if the
      // recorded total could not have been reached while skipping that season.
      const slots=Number.isSafeInteger(plan.lastWinter)?
        Math.ceil((progress.lastDelivered-plan.lastWinter)/freeSeasonDays):0;
      if(progress.deliveries<=slots){
        for(let season=0;season<4;season++){
          const offset=(latest-season+4)%4;
          const possible=Math.max(0,Math.ceil((slots-offset)/4));
          if(progress.deliveries>slots-possible)completed[season]=true;
        }
      }
    }
  }
  progress.annual={completed,advancedStart:null};
}
export function pineAnnualProgress(game){
  if(!pineSupplyUnlocked(game))return null;
  const {completed,advancedStart}=game.largeFarm.seasonal.annual;
  return {seasons:names.map((name,i)=>({name,done:completed[i]})),
    count:completed.filter(Boolean).length,advancedStart,
    canClaim:game.free&&advancedStart===null&&completed.every(Boolean)};
}
export function claimAnnualPineReward(game){
  if(!pineAnnualProgress(game)?.canClaim)return 0;
  const {annual,reservations}=game.largeFarm.seasonal;
  const next=seasonStart(game)+freeSeasonDays;
  // Honor any stock already committed to next season's original order.
  annual.advancedStart=next+(reservations[next]?freeSeasonDays:0);
  game.coins+=annualPineReward;
  return annualPineReward;
}
export function expirePineSupply(game){
  const progress=game.largeFarm.seasonal;
  if(game.season!==3)progress.firstWinter=false;
  const draft=progress.reservations.next;
  if(game.free&&draft){
    const start=seasonStart(game)+freeSeasonDays;
    progress.reservations[start]={...draft,through:start+freeSeasonDays-1};
    delete progress.reservations.next;
  }
  for(const [start,reservation] of Object.entries(progress.reservations)){
    if(reservation.through!==null&&reservation.through<game.day)delete progress.reservations[start];
  }
}
function offerFor(game,season,start,{preview=false,done=false,legacy=false}={}){
  const {advancedStart}=game.largeFarm.seasonal.annual;
  const advanced=start!==null&&advancedStart!==null&&start>=advancedStart;
  const {name,reward,items}=(advanced?advancedOrders:orders)[season];
  const through=start===null?null:start+freeSeasonDays-1;
  const key=start??'next';
  const reservation=game.largeFarm.seasonal.reservations[key];
  const held=reservation&&(reservation.through===null||reservation.through>=game.day)?reservation.items:{};
  const lines=Object.entries(items).map(([key,count])=>{
    const heldCount=held[key]??0;
    const egg=Object.hasOwn(eggFlocks,key);
    const free=egg?freeEggStock(game,key):cropStock(game,key);
    return {key,name:egg?eggNames[key]:crops[key].name,count,unit:egg?'枚':'份',held:heldCount,free};
  });
  return {key,start,through,season,seasonName:names[season],name,reward,lines,preview,done,legacy,advanced,
    ready:!preview&&!done&&lines.every(line=>line.held+line.free>=line.count),
    canReserve:!done&&lines.some(line=>line.held<line.count&&line.free>0),
    canRelease:!done&&lines.some(line=>line.held>0)};
}
export function pineSupplyOffers(game){
  if(!pineSupplyUnlocked(game))return [];
  const {lastDelivered,firstWinter}=game.largeFarm.seasonal;
  if(!game.free)return [offerFor(game,(game.season+1)%4,null,{preview:true})];
  const start=seasonStart(game);
  const legacy=firstWinter&&game.season===3;
  return [
    offerFor(game,game.season,start,{done:legacy||(lastDelivered!==null&&lastDelivered>=start),legacy}),
    offerFor(game,(game.season+1)%4,start+freeSeasonDays,{preview:true}),
  ];
}
export function reservePineSupply(game,key){
  const offer=pineSupplyOffers(game).find(order=>order.key===key);
  if(!offer?.canReserve)return false;
  const items={};
  for(const line of offer.lines)items[line.key]=line.held+Math.min(line.count-line.held,line.free);
  game.largeFarm.seasonal.reservations[key]={through:offer.through,items};
  return true;
}
export function releasePineSupply(game,key){
  if(!pineSupplyOffers(game).some(order=>order.key===key&&order.canRelease))return false;
  delete game.largeFarm.seasonal.reservations[key];
  return true;
}
export function deliverPineSupply(game,start){
  const offer=pineSupplyOffers(game).find(order=>order.start===start&&!order.preview);
  if(!offer?.ready||!nearShop(game))return 0;
  const progress=game.largeFarm.seasonal;
  // This order can now consume its own reserved goods. Other orders stay protected.
  delete progress.reservations[start];
  for(const {key,count} of offer.lines){
    if(Object.hasOwn(eggFlocks,key))game[eggFlocks[key]].eggs-=count;
    else useCropStock(game,key,count,{selling:true});
  }
  progress.lastDelivered=start;
  progress.deliveries++;
  progress.annual.completed[offer.season]=true;
  game.coins+=offer.reward;
  return offer.reward;
}
