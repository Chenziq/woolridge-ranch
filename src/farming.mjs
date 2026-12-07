import {heldForOrders} from './seasonal-stock.mjs';
import {compostUnlocked} from './compost.mjs';
import {rainedToday} from './daylight.mjs';
export const shop={name:'溪谷商店',x:-36.5,z:-6,halfX:3.2,halfZ:2.3,door:{x:-36.5,z:-2.4}};
export const nearShop=game=>Math.hypot(game.player.x-shop.door.x,game.player.z-shop.door.z)<=4.4;
export const farmPlots=[
  {id:'east-1',name:'东岸一号田',x:30.2,z:-20.5,halfX:2.65,halfZ:2.15,cost:35},
  {id:'east-2',name:'东岸二号田',x:30.2,z:-27,halfX:2.65,halfZ:2.15,cost:35},
  {id:'ridge-1',name:'高地一号田',x:44,z:-20.2,halfX:2.65,halfZ:2.15,land:'ridge',cost:95},
  {id:'ridge-2',name:'高地二号田',x:52,z:-20.2,halfX:2.65,halfZ:2.15,land:'ridge',cost:0},
  {id:'pines-1',name:'松林一号饲料田',x:32,z:46.7,halfX:2.65,halfZ:2.15,land:'pines',cost:0,largeFarm:true},
  {id:'pines-2',name:'松林二号饲料田',x:32,z:52.3,halfX:2.65,halfZ:2.15,land:'pines',cost:0,largeFarm:true},
];
export const crops={
  corn:{name:'玉米',rank:6,days:3,cost:8,yield:4,price:5,seasons:[0,1]},
  potato:{name:'土豆',rank:7,days:2,cost:10,yield:4,price:6,seasons:[0,2]},
  wheat:{name:'小麦',rank:8,days:4,cost:12,yield:5,price:6,seasons:[0,2]},
};
export const cropEntries=Object.entries(crops);
export const farmPlot=id=>farmPlots.find(plot=>plot.id===id);
const blankField=()=>({crop:null,growth:0,moisture:0,dryDays:0,loss:0,covered:false,composted:false});

export function initializeFarm(game){
  game.farm??={
    fields:{},seeds:{corn:0,potato:0,wheat:0},batches:[],nextBatch:1,
    cornSale:false,manualHarvests:{},soldCycles:0,firstHarvest:false,
    bookedPasture:Boolean(game.lastPlotDay!=null||game.task?.rotationPlot!=null),
    firstSeed:false,firstPlot:false,warehouse:false,orderPeriod:-1,
    workers:{},pastureJobDone:false,farmJobDone:false,
  };
  game.farm.shiftUse??={
    day:game.day,
    herded:game.farm.workers.pasture?.herdedDay===game.day,
    fields:game.farm.workers.farm?.paid===game.day?[...(game.farm.workers.farm.usedFields??[])]:[],
  };
}

export function farmAccess(game,plot){
  if(game.rank<6)return '牧场达到 6 级后开放。';
  if(!game.built.barn)return '先启用谷仓。';
  if(plot?.largeFarm)return game.largeFarm?.built?'':'先建成松林大农场。';
  if(!plot?.land)return '';
  if(game.rank<9||!game.land?.ridge)return '牧场达到 9 级并购入东部高地后开放。';
  if(game.farm.soldCycles<2)return '完成两轮作物收获与出售后开放。';
  return '';
}
export function cropAccess(game,id){
  const crop=Object.hasOwn(crops,id)?crops[id]:null;
  if(!crop)return '请选择一种作物。';
  if(game.rank<crop.rank)return '牧场达到 '+crop.rank+' 级后开放。';
  if(!game.built.barn)return '先启用谷仓。';
  if(id==='potato'&&!game.farm.cornSale)return '先收获并出售玉米。';
  if(id==='wheat'&&!game.farm.manualHarvests.potato)return '先亲手收获一次土豆。';
  return '';
}
export function giveStarterSeed(game){
  if(game.rank<6||!game.built.barn||game.farm.firstSeed)return false;
  game.farm.firstSeed=true;
  game.farm.seeds.corn++;
  return true;
}
export function buySeeds(game,id,count){
  const reason=cropAccess(game,id);
  if(reason)return reason;
  if(!Number.isSafeInteger(count)||count<1||count>99)return '每次可购买 1–99 包种子。';
  const total=crops[id].cost*count;
  if(game.coins<total)return '需要 '+total+' 金币。';
  game.coins-=total;
  game.farm.seeds[id]+=count;
  return '';
}
export const cropStock=(game,id)=>{
  const total=game.farm.batches.reduce((sum,batch)=>sum+(!id||batch.crop===id?batch.remaining:0),0);
  return id?Math.max(0,total-heldForOrders(game,id)):total;
};
export const cropCapacity=game=>game.farm.warehouse?48:24;
export const fieldCost=(game,plot)=>!plot.land&&!game.farm.firstPlot?0:plot.cost;
export const harvestQuantity=field=>Math.max(1,crops[field.crop].yield-field.loss)+Number(Boolean(field.composted));
export const isRipe=field=>Boolean(field?.crop&&field.growth>=crops[field.crop].days);
export const fieldMoisture=(game,field)=>rainedToday(game)&&field.crop?2:field.moisture;
const firstLesson=(game,id)=>id!=='wheat'&&!game.farm.manualHarvests[id];
export const canSowSeason=(game,id)=>crops[id].seasons.includes(game.season)||firstLesson(game,id);

export function fieldActionReason(game,id,action,cropId,worker){
  const plot=farmPlot(id);
  if(!plot)return '请选择一块农田。';
  const reason=farmAccess(game,plot);
  if(reason)return reason;
  if(Object.values(game.farm.workers).some(w=>w!==worker&&w.targetField===id))return '工人正在这块田工作，可先接手。';
  const field=game.farm.fields[id];
  if(action==='till'){
    if(field)return '这块田已开垦。';
    if(id==='ridge-2'&&!game.farm.fields['ridge-1'])return '先开垦高地一号田。';
    return game.coins<fieldCost(game,plot)?'开垦需要 '+fieldCost(game,plot)+' 金币。':'';
  }
  if(!field)return '请先开垦农田。';
  if(action==='sow'){
    if(field.crop)return '这块田已有作物。';
    return cropAccess(game,cropId)||(game.farm.seeds[cropId]<1?'请先购买种子。':
      !canSowSeason(game,cropId)?'当前季节不适合播种。':'');
  }
  if(!field.crop)return '地里还没有作物。';
  if(action==='compost'){
    if(!compostUnlocked(game))return '先建成松林孵化间。';
    if(field.composted)return '这茬作物已经施过堆肥。';
    if(isRipe(field))return '作物已成熟，下茬可以施肥。';
    return game.compost.stock>0?'':'堆肥库存不足。';
  }
  if(action==='water')return isRipe(field)?'作物已成熟，可以收获。':fieldMoisture(game,field)>=2?'土壤水分充足。':'';
  if(action==='harvest'){
    if(!isRipe(field))return '作物还未成熟。';
    return cropStock(game)+harvestQuantity(field)>cropCapacity(game)?'谷仓已满，请先出售或加工。':'';
  }
  return action==='clear'?'':'请选择农事操作。';
}

export function performFieldAction(game,id,action,cropId,{worker,record}={}){
  const reason=fieldActionReason(game,id,action,cropId,worker);
  if(reason)return reason;
  const field=game.farm.fields[id];
  const plot=farmPlot(id);
  if(action==='till'){
    game.coins-=fieldCost(game,plot);
    game.farm.fields[id]=blankField();
    if(!plot.land)game.farm.firstPlot=true;
    record?.('开垦了'+plot.name);
  }else if(action==='sow'){
    game.farm.seeds[cropId]--;
    Object.assign(field,blankField(),{crop:cropId,covered:firstLesson(game,cropId)});
  }else if(action==='water'){
    field.moisture=2;
  }else if(action==='compost'){
    game.compost.stock--;game.compost.applied=true;field.composted=true;
    record?.('给'+plot.name+'施了堆肥，预计收成增加 1 份。');
  }else if(action==='harvest'){
    pinCropOrder(game);
    const crop=crops[field.crop];
    const quantity=harvestQuantity(field);
    game.farm.batches.push({id:game.farm.nextBatch++,crop:field.crop,remaining:quantity,sold:false});
    if(!worker)game.farm.manualHarvests[field.crop]=true;
    if(!game.farm.firstHarvest)record?.('首份农田收成已入库，原有谷物补贴结束');
    game.farm.firstHarvest=true;
    record?.(plot.name+'收获 '+quantity+' 份'+crop.name);
    Object.assign(field,blankField());
  }else{
    Object.assign(field,blankField());
  }
  return '';
}

export function advanceFields(game){
  for(const field of Object.values(game.farm.fields)){
    if(!field.crop||isRipe(field))continue;
    if(rainedToday(game))field.moisture=2;
    if(!field.covered&&!crops[field.crop].seasons.includes(game.season))continue;
    const need=game.season===1&&game.weather==='sun'?2:1;
    if(field.moisture>=need){
      field.growth++;
      field.dryDays=0;
    }else{
      field.dryDays++;
      if(field.dryDays%2===0)field.loss=Math.min(crops[field.crop].yield-1,field.loss+1);
    }
    field.moisture=Math.max(0,field.moisture-need);
  }
}

function removeCrops(game,id,count,selling){
  for(const batch of game.farm.batches){
    if(batch.crop!==id||!count)continue;
    const used=Math.min(batch.remaining,count);
    if(used&&selling&&!batch.sold){
      batch.sold=true;
      game.farm.soldCycles++;
    }
    batch.remaining-=used;
    count-=used;
  }
  game.farm.batches=game.farm.batches.filter(batch=>batch.remaining);
}
export function useCropStock(game,id,count,{selling=false}={}){
  if(!Object.hasOwn(crops,id)||!Number.isSafeInteger(count)||count<1||cropStock(game,id)<count)return false;
  removeCrops(game,id,count,selling);
  if(selling&&id==='corn')game.farm.cornSale=true;
  return true;
}
const orderPeriod=game=>Math.floor((game.day-1)/3);
function currentOffer(game){
  const period=orderPeriod(game);
  const pinned=game.farm.orderOffer;
  if(pinned?.period===period&&Object.hasOwn(crops,pinned.id))return pinned;
  const available=cropEntries.map(([id])=>id).filter(id=>!cropAccess(game,id));
  if(!available.length)return null;
  const beforeUpdateCorn=game.farm.orderPeriod===period&&game.diary?.some(entry=>
    Math.floor((entry.day-1)/3)===period&&entry.note==='作物订单已交付，收入 24 金币。');
  return {period,id:beforeUpdateCorn?'corn':available[period%available.length]};
}
export function pinCropOrder(game){
  game.farm.orderOffer=currentOffer(game);
}
export function cropOrder(game){
  const offer=currentOffer(game);
  if(!offer)return null;
  const {period,id}=offer;
  return {period,id,count:3,price:crops[id].price+3,through:(period+1)*3,done:game.farm.orderPeriod===period};
}
export function sellCrops(game,id,count,order=false){
  if(game.rank<6||!Object.hasOwn(crops,id)||!Number.isSafeInteger(count)||count<1||cropStock(game,id)<count)return 0;
  const offer=order?cropOrder(game):null;
  if(order&&(!offer||offer.done||offer.id!==id||offer.count!==count))return 0;
  pinCropOrder(game);
  const total=(offer?.price??crops[id].price)*count;
  useCropStock(game,id,count,{selling:true});
  if(offer)game.farm.orderPeriod=offer.period;
  game.coins+=total;
  return total;
}
export function warehouseReason(game){
  if(game.farm.warehouse)return '库位已扩建。';
  if(game.rank<11||!game.built.barn)return '牧场达到 11 级并启用谷仓后开放。';
  if(game.coins<140)return '扩建需要 140 金币。';
  return '';
}
export function expandWarehouse(game){
  const reason=warehouseReason(game);
  if(reason)return reason;
  game.coins-=140;
  game.farm.warehouse=true;
  return '';
}
