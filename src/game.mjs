import {ensureFlockWish,recordFlockCare} from './flock-wishes.mjs';
import {expirePineSupply,initializePineSupply} from './seasonal-supply.mjs?v=0.6.7';
import {freeSeasonDays} from './seasonal-stock.mjs';
import {initializeLargeFarm,largeFarmBuilt} from './large-farm.mjs?v=0.6.6';
import {finishCompost,initializeCompost} from './compost.mjs';
import {finishNurseryDay,flockAdults,initializeNursery,nurseryBuilt,nurserySite,poultrySpecies} from './nursery.mjs?v=0.6.6';
import {checkGooseNight,finishGooseDay,gooseAlert,gooseYard,gooseYardBuilt,initializeGeese} from './geese.mjs?v=0.6.6';
import {duckYard,duckYardBuilt,finishDuckDay,initializeDucks} from './ducks.mjs?v=0.6.6';
import {coop,coopBuilt,finishChickenDay,initializeChickens} from './chickens.mjs?v=0.6.6';
import {profile,ready} from './campaign.mjs';
import {markGrazing,pastureDistance,pastureGridSize,recoverGrazing} from './pasture-growth.mjs';
import {advanceWildGrowth,biteWildGrass,createWildGrassLayout,finishWildGrassDay} from './wild-grass.mjs';
import {sheepBodyReach,sheepFootprint} from './sheep-body.mjs';
import {advanceFields,giveStarterSeed,initializeFarm,pinCropOrder,shop,farmPlots,cropStock,useCropStock} from './farming.mjs?v=0.6.6';
import {capacityBonus,enclosureLayouts,finishExpansion,gateFor,initializeEnclosure,insidePen,openPenGates,penBounds,restInPen} from './enclosure.mjs';
import {nextWorkerDay,outstandingShifts,stepWorkers,takeoverWorker,workerSheepDirective,workerWorking} from './workers.mjs?v=0.6.6';
import {startRainPatrol} from './patrol.mjs';
import {advanceRanchClock,currentWeather,dayEnd,dayStart,duskStart,formatRanchTime,isNight,migrateRanchClock,overnightWeather,ranchLight,ranchMinute,rainedToday,wolfCheckTime} from './daylight.mjs';
export const seasons = [
  { name:'春',grass:'#82b95d',meadow:'#bcd86b',trees:'#609c46',grow:16 },
  { name:'夏',grass:'#65af56',meadow:'#a8ce5c',trees:'#488843',grow:12 },
  { name:'秋',grass:'#b39852',meadow:'#cea75f',trees:'#bd7847',grow:8 },
  { name:'冬',grass:'#bcc7b8',meadow:'#dce1d4',trees:'#738e87',grow:4 },
];
export const weather = {
  sun:{name:'晴朗',icon:'sun',pace:1,sky:'#f3eddb',light:2.35},
  cloud:{name:'多云',icon:'cloud',pace:1,sky:'#e9e6d9',light:1.7},
  rain:{name:'小雨',icon:'rain',pace:.9,sky:'#d5e2df',light:1.15},
  snow:{name:'小雪',icon:'snow',pace:.85,sky:'#e7edec',light:1.5},
};
const names=['雪球','布丁','芝麻','奶盖','栗子','小芋','棉桃','松子','云朵','花生','糯糯','豆包','团团','橡果','毛豆','糯米'];
export const mapBounds={center:-4,halfWidth:70,centerZ:18,halfDepth:56};
export const landLimits={west:-40.4,east:34.4,south:21.2};
export function terrainPoint(u,v){
  const z=mapBounds.centerZ+v*mapBounds.halfDepth+Math.cos(u*2.85)*.55;
  const x=mapBounds.center+u*(mapBounds.halfWidth-1.5*Math.abs(v)**17)+(Math.sin(z*.69)*.19+Math.cos(z*.31)*.35)*Math.abs(u)**3;
  return [x,z];
}
export const lands=[
  {id:'flower',name:'西岸花坡',rank:6,cost:120,gate:{x:-38.8,z:5},detail:'开放西岸花坡草场。'},
  {id:'ridge',name:'东部高地',rank:9,cost:200,gate:{x:33.1,z:6},detail:'开放东部高地草场和野径。'},
  {id:'pines',name:'南部松林',rank:12,cost:290,gate:{x:9,z:20.1},detail:'开放松林草场、林间水槽、南桥和松林鸡舍。'},
];
export function regionAt(x,z){
  if(z>landLimits.south)return 'pines';
  if(x<landLimits.west)return 'flower';
  if(x>landLimits.east)return 'ridge';
  return null;
}
export const landOpen=(game,id)=>!id||Boolean(game.land?.[id]);
export const mushroomPlots=[
  {id:'oak',name:'东岸树林',x:27.2,z:10.8,yield:3},
  {id:'west',name:'西岸林缘',x:-19.5,z:10.3,yield:3},
  {id:'flower',name:'花坡林间',x:-49.8,z:12.4,land:'flower',yield:4},
  {id:'ridge',name:'高地树林',x:48.1,z:12.4,land:'ridge',yield:4},
  {id:'pines',name:'南部松林',x:10.8,z:42.1,land:'pines',yield:5},
];
export const mushroomPrice=4;
export const mushroomsRipe=(game,plot)=>landOpen(game,plot.land)&&(game.mushroomPatches?.[plot.id]??0)>game.day;
export const ripeMushroomPlots=game=>mushroomPlots.filter(plot=>mushroomsRipe(game,plot));
export function sellMushrooms(game){
  const earnings=game.mushrooms*mushroomPrice;
  if(!earnings)return 0;
  recordDiary(game,'出售 '+game.mushrooms+' 朵蘑菇，收入 '+earnings+' 金币');
  game.mushrooms=0;
  game.coins+=earnings;
  return earnings;
}
export function canBuyLand(game,id){
  const index=lands.findIndex(land=>land.id===id),land=lands[index];
  return !!land&&!landOpen(game,id)&&game.rank>=land.rank&&(index===0||landOpen(game,lands[index-1].id))&&game.coins>=land.cost;
}
export function buyLand(game,id){
  if(!canBuyLand(game,id))return false;
  const land=lands.find(area=>area.id===id);
  game.coins-=land.cost;
  game.land[id]=true;
  recordDiary(game,'购入'+land.name+'，支出 '+land.cost+' 金币');
  return true;
}
export const waterPoints=[
  {id:'yard',name:'东岸饮水槽',x:19.4,z:.4,tankX:19.4,tankZ:-.78,radius:3.45},
  {id:'spring',name:'山泉水槽',x:19.3,z:-5.7,tankX:20,tankZ:-4.8,radius:3,pen:true},
  {id:'woodland',name:'松林饮水槽',x:12.4,z:34,tankX:12.4,tankZ:35.15,radius:3.6,land:'pines'},
  {id:'annex',name:'侧院饮水槽',x:10.1,z:-14.35,tankX:10.1,tankZ:-15.5,radius:3.1,pen:true,extension:true},
];
export const waterOpen=(game,point)=>point.extension?game.enclosure?.stage>=2:point.pen?game.projects.trough===2:landOpen(game,point.land);
export const waterSearchDistance=10,waterBuildCost=60,waterBuildRank=2;
const autoWaterThirst=48,urgentThirst=75;
export const ranchWaterPoints=game=>game.builtTroughs?.length?[...waterPoints,...game.builtTroughs]:waterPoints;
export const findWaterPoint=(game,id)=>ranchWaterPoints(game).find(point=>point.id===id);
export const underBuiltTrough=(game,x,z)=>game.builtTroughs?.some(point=>Math.abs(x-point.tankX)<1.68&&Math.abs(z-point.tankZ)<.7);
export const thirstLabel=animal=>animal.thirst>=urgentThirst?'很渴':animal.thirst>=autoWaterThirst?'口渴':animal.thirst>=24?'有些渴':'水分充足';
export const meanThirst=game=>Math.round(game.sheep.reduce((sum,s)=>sum+s.thirst,0)/(game.sheep.length||1));
export function thirstRate(game){
  const sky=currentWeather(game),night=isNight(game);
  return (1+(game.season===1?(night?.25:.58):0)+(sky==='sun'&&!night?.36:0))*(sky==='rain'?.86:1);
}
export const kennel={name:'犬舍',x:24.55,z:-5.8,rank:4,cost:80};
export const facilities={
  barn:{name:'谷仓',x:28,z:-13.8,halfX:3.8,halfZ:2.7,rank:6,cost:55},
  mill:{name:'风车磨坊',x:-31,z:-9.6,halfX:2.2,halfZ:2.2,rank:7,cost:80},
};
export const grazingPlots=[
  {name:'东岸草地',x:6.5,z:10.8,rx:5.25,rz:3.85},
  {name:'西岸轮牧地',x:-26,z:7.1,rx:5.5,rz:4.7,pasture:1},
  {name:'坡顶草地',x:24,z:17,rx:7.1,rz:3.85,rank:2},
  {name:'花坡草场',x:-55,z:7,rx:9.5,rz:7.6,land:'flower'},
  {name:'高地草场',x:51,z:9,rx:10.8,rz:7.8,land:'ridge'},
  {name:'松林草场',x:24,z:35.2,rx:9.4,rz:8,land:'pines'},
  {name:'北坡草场',x:10.2,z:-29.8,rx:9.2,rz:6.45,pasture:2},
  {name:'松林深处草场',x:21.4,z:59.2,rx:9.4,rz:8,land:'pines'},
];
export function pastureOpen(game,id){
  const field=grazingPlots[id];
  return !!field&&game.rank>=(field.rank??1)&&game.pasture>=(field.pasture??0)&&landOpen(game,field.land);
}
export const hasGrass=(game,id)=>game.forage[id]>.1;
export const grassAmount=(game,id)=>hasGrass(game,id)?Math.ceil(game.forage[id]):0;
export const lowGrassAmount=20;
export const pastureDrought=game=>game.season===1?clamp(((game.soilDryness??0)-28)/65,0,1):0;
export const rainGrowth=11;
export function pastureClimate(game){
  const {season}=game,dryness=game.soilDryness??0;
  const weather=rainedToday(game)?'rain':overnightWeather(game)==='snow'?'snow':game.weather;
  const change=weather==='rain'?-78:season===1&&weather==='sun'?29:season===1?-8:-24;
  const nextDryness=clamp(dryness+change,0,100);
  const heat=season===1?Math.max(0,nextDryness-33):0;
  const facilities=[0,5,9][game.pasture]+(game.built.trough?4:0);
  const growth=seasons[season].grow+facilities+(weather==='rain'?rainGrowth:weather==='snow'?-3:0)-Math.round(heat*.47);
  const fallow=[12,10,8,4][season];
  const recovery=[56,52,46,28][season]+(weather==='rain'?10:weather==='snow'?-10:0)-Math.round(heat*.52);
  return {growth,fallow,recovery:Math.max(15,recovery),nextDryness};
}
export const hungerLabel=s=>s.hunger>=75?'很饿':s.hunger>=49?'肚子饿':s.hunger>=23?'有些饿':'吃饱了';
export const meanHunger=game=>Math.round(game.sheep.reduce((total,s)=>total+s.hunger,0)/(game.sheep.length||1));
export const grainCapacity=18,mealCapacity=8;
export const hayCapacity=6,hayCutCost=24,hayMinimumGrass=60;
const harvestRates=[2,3,4,0];
export const harvestRate=game=>harvestRates[game.season];
export const pen=enclosureLayouts[0];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const river=z=>-10.1+Math.sin((z+4)*.19)*2.05+Math.sin(z*.35)*.6;
export const projectDone=(game,id)=>game.projects[id]===2;
export const inside=insidePen;
const sites=[...Object.values(facilities),shop];
const reservedGround=[...sites,...farmPlots,coop,duckYard,gooseYard,nurserySite];
const occupies=(place,x,z,extra=0)=>Math.abs(place.x-x)<place.halfX+extra&&Math.abs(place.z-z)<place.halfZ+extra;
const inWalkableBounds=(x,z)=>((x-mapBounds.center)/(mapBounds.halfWidth-1.2))**8+((z-mapBounds.centerZ)/(mapBounds.halfDepth-1))**8<=1;
export function track(x,z){
  const front=z>-4?Math.abs(x-(13.9+Math.sin((z+2)*.16)*2.45)):100;
  const crossing=x<12&&x>-61?Math.abs(z-(4.4+Math.sin((x+10)*.17)*1.12)):100;
  const millTrack=z<5&&z>-10?Math.abs(x-(-30.7+Math.sin(z*.24)*.65)):100;
  const shopTrack=x>shop.door.x-.6&&x<-30?Math.abs(z-shop.door.z):100;
  const barnTrack=x>20&&x<29?Math.abs(z-(-4.4-(x-20)*.77)):100;
  const east=x>29&&x<61?Math.abs(z-(4.7+Math.sin((x-30)*.13)*4.1)):100;
  const south=x>-32&&x<29?Math.abs(z-(32.4+Math.sin((x-river(z))*.18)*.6)):100;
  const north=z<12&&z>-34?Math.abs(x-(3.1+Math.sin(z*.1)*2.85)):100;
  const woods=z>31&&z<67?Math.abs(x-(15.6+Math.sin((z-35)*.095)*4.3)):100;
  return Math.min(front,crossing,millTrack,shopTrack,barnTrack,east,south,north,woods);
}
export function meadowGround(x,z){
  return Math.abs(x-river(z))>=2.1&&track(x,z)>=1.01&&!inside(x,z)&&
    !(x<-33.5&&x>-38&&z>2.7&&z<13)&&
    !reservedGround.some(f=>occupies(f,x,z,.4));
}
export function waterPlacement(game,x,z){
  if(game.rank<waterBuildRank)return {error:'牧场达到 '+waterBuildRank+' 级后可以建水槽。'};
  if(!Number.isFinite(x)||!Number.isFinite(z)||!inWalkableBounds(x,z))return {error:'请在牧场边界内选位置。'};
  if(!landOpen(game,regionAt(x,z)))return {error:'这片土地还没有解锁。'};
  const west=x<river(z);
  let plot=-1,nearest=7;
  for(const [i,field] of grazingPlots.entries()){
    const ratio=pastureDistance(field,x,z);
    const edge=ratio>1?Math.hypot(x-field.x,z-field.z)*(1-1/ratio):0;
    if(edge<1.65)return {error:pastureOpen(game,i)?'请把水槽放在草场边缘外，给羊留出吃草的地方。':'这片草场还没有解锁。'};
    if(pastureOpen(game,i)&&(field.x<river(field.z))===west&&edge<nearest){nearest=edge;plot=i;}
  }
  if(plot<0)return {error:'请在已解锁草场的边上选一块空地。'};
  for(const [dx,dz] of [[0,0],[-1.75,-1.55],[1.75,-1.55],[-1.75,1.55],[1.75,1.55],[0,-1.55],[0,1.55]]){
    const a=x+dx,b=z+dz;
    if(!inWalkableBounds(a,b)||!landOpen(game,regionAt(a,b)))return {error:'离边界太近了，请留出羊可以走到水槽边的空地。'};
    if(!meadowGround(a,b)||inside(a,b,{enclosure:{stage:3}})||dist({x:a,z:b},kennel)<2||dist({x:a,z:b},{x:pen.gate,z:pen.front})<2.8||
      Math.abs(a+20)<3&&Math.abs(b-8)<2.2)return {error:'这里靠近道路、水道或设施，请换一块空地。'};
  }
  if(ranchWaterPoints(game).some(point=>Math.hypot(x-point.tankX,z-point.tankZ)<5.5))return {error:'这里离现有水槽太近。'};
  return {plot,z:z+(z<grazingPlots[plot].z?1.48:-1.48)};
}
export function buildWaterTrough(game,x,z){
  const site=waterPlacement(game,x,z);
  if(site.error||game.coins<waterBuildCost)return null;
  const built=game.builtTroughs??=[];
  const number=built.filter(point=>point.plot===site.plot).length+1;
  const name=grazingPlots[site.plot].name+'水槽'+(number>1?' '+number:'');
  const point={id:'built-'+(built.length+1),name,plot:site.plot,x,z:site.z,tankX:x,tankZ:z,radius:3.45,land:regionAt(x,z)};
  game.coins-=waterBuildCost;built.push(point);
  recordDiary(game,'建好'+name+'，支出 '+waterBuildCost+' 金币');
  return point;
}
const wildGrass=createWildGrassLayout(terrainPoint,(x,z)=>meadowGround(x,z)&&
  !grazingPlots.some(field=>pastureDistance(field,x,z)<1.06)&&
  dist({x,z},kennel)>1.65&&!waterPoints.some(point=>Math.hypot(x-point.tankX,z-point.tankZ)<1.45),regionAt);
export const wildGrassPatches=wildGrass.patches;
export function nearbyWildGrass(game,actor){
  const region=regionAt(actor.x,actor.z);
  if(!landOpen(game,region))return null;
  const west=actor.x<river(actor.z);
  return wildGrass.nearest(game,actor,region,patch=>(patch.x<river(patch.z))===west&&!underBuiltTrough(game,patch.x,patch.z));
}
export const inRiver=(x,z,bridge,south=false)=>Math.abs(x-river(z))<1.65&&Math.abs(z-4.4)>1.38&&!(bridge&&Math.abs(z+8.5)<1.38)&&!(south&&Math.abs(z-32.4)<1.38);
export const homeCount=game=>game.sheep.filter(s=>s.home).length;
export const capacity=game=>(game.pasture===2?12:game.projects.orchard===2?10:game.pasture===1?8:game.pen?6:4)+capacityBonus(game);
export const reservedLambs=game=>game.sheep.filter(s=>s.pregnancy).length;
export const orderAmount=game=>game.rank===3?2:game.rank===12?3:2+game.day%3;
const task=()=>({home:false,fed:false,grazed:false,whistled:false,days:0,order:false,driven:false,found:false,rotated:false,paired:false,wolf:false,escorted:false,family:false,checked:false});
const spots=[[11.6,1.5],[14.2,2.2],[16.2,3],[12.7,4.8],[17.5,6.1],[8.2,6.3],[19.2,9.7],[5,9],[2,4],[21,6]];
const highlands=[[17,16],[19,18],[21,17],[24,17.5],[26,16],[28,17.5],[30,15.8]];
const west=[[-18,-5],[-20,-4],[-21,-6],[-21,6],[-22,3]];
const seedNames=names.length;
function sheepModel(id,{parents=null,coat=id%4,sex=id%3===2?'公':'母',x=14,z=-7}={}){
  return {id,name:names[id]||'羊羊 '+(id+1-seedNames),coat,sex,parents,age:parents?0:7,bond:parents?2:14,temper:['温顺','机敏','好奇'][id%3],comfort:76,
    pregnancy:null,recovery:0,hunger:parents?20:35+id%4*7,thirst:parents?16:27+id%4*5,x,z,vx:0,vz:0,heading:Math.PI,mood:0,guided:0,wool:parents?0:68+id%3*11,home:!!parents,missing:false};
}
const defaultVolumes={music:100,ambience:100,effects:100};
export function newGame(){
  const game={version:2,rank:1,day:1,season:0,seasonDay:1,weather:'sun',coins:0,wool:0,dog:0,dogOwned:false,pen:0,pasture:0,
    built:{},projects:{bridge:0,orchard:0,trough:0},sheep:spots.slice(0,4).map(([x,z],i)=>sheepModel(i,{x,z})),boarded:[],
    player:{x:12.7,z:8.5,heading:Math.PI,target:null},pup:{x:11.5,z:9.1,heading:Math.PI,command:null,readyAt:0,bond:14},
    task:task(),seconds:0,clockMinutes:dayStart,reward:false,fed:false,order:false,event:null,lastEvent:-5,plot:0,forage:[84,88,78,90,95,94,91,96],pastureWear:[],soilDryness:0,herdPlot:null,waterStop:null,land:{},
    nightWatch:null,wildGrowth:0,wildGrassWear:{},builtTroughs:[],whistleAt:-10,mute:false,musicEnabled:true,effectsEnabled:true,ambienceEnabled:true,audioVolumes:{...defaultVolumes},nextId:4,free:false,firstPair:false,runningIn:false,grain:0,meal:0,hay:0,mushrooms:0,mushroomPatches:{},rainForMushrooms:false,diary:[]};
  initializeChickens(game);
  initializeDucks(game);
  initializeGeese(game);
  initializeNursery(game);
  initializeCompost(game);
  initializeLargeFarm(game);
  initializePineSupply(game);
  expirePineSupply(game);
  initializeFarm(game);
  initializeEnclosure(game);
  ensureFlockWish(game);
  return game;
}
export function upgradeSave(game){
  migrateRanchClock(game);
  game.musicEnabled??=true;
  game.effectsEnabled??=true;
  game.ambienceEnabled??=game.effectsEnabled;
  const volumes=game.audioVolumes;
  game.audioVolumes=Object.fromEntries(Object.entries(defaultVolumes).map(([channel,fallback])=>{
    const value=volumes?.[channel];
    return [channel,Number.isFinite(value)?clamp(Math.round(value),0,100):fallback];
  }));
  game.nightWatch??=null;
  game.grain??=0;
  game.meal??=0;
  game.hay??=0;
  game.mushrooms??=0;
  game.mushroomPatches??={};
  game.rainForMushrooms??=false;
  game.diary??=[];
  game.herdPlot??=null;
  game.pastureWear??=[];
  game.soilDryness??=0;
  game.wildGrowth??=0;
  game.wildGrassWear??={};
  game.builtTroughs??=[];
  game.waterStop??=null;
  game.land??={};
  game.minimapCollapsed??=false;
  game.dogOwned??=game.rank>=kennel.rank||game.dog>0;
  game.pup.bond??=14;
  initializeChickens(game);
  initializeDucks(game);
  initializeGeese(game);
  initializeNursery(game);
  initializeCompost(game);
  initializeLargeFarm(game);
  initializePineSupply(game);
  expirePineSupply(game);
  initializeFarm(game);
  initializeEnclosure(game);
  giveStarterSeed(game);
  pinCropOrder(game);
  if(game.player.target?.x===31&&game.player.target.z===-.9)game.player.target={...shop.door};
  for(const actor of [game.player,game.pup,...game.sheep]){
    if(occupies(shop,actor.x,actor.z))Object.assign(actor,shop.door);
  }
  for(const [i,amount] of [84,88,78,90,95,94,91,96].entries())game.forage[i]??=amount;
  for(const sheep of [...game.sheep,...game.boarded]){
    sheep.hunger??=35+sheep.id%4*7;
    sheep.thirst??=27+sheep.id%4*5;
  }
  separateSheep(game,game.sheep.filter(s=>!s.missing),14);
  ensureFlockWish(game);
  return game;
}
export function facilityReady(game,id){
  const place=facilities[id];
  return !!place&&!game.built[id]&&game.rank>=place.rank&&(id==='barn'||(game.built.barn&&game.built.bridge));
}
export function commissionFacility(game,id){
  if(!facilityReady(game,id))return false;
  game.built[id]=true;
  if(id==='barn'){game.grain=4;giveStarterSeed(game);pinCropOrder(game);}
  recordDiary(game,facilities[id].name+'已启用');
  return true;
}
export function millGrain(game,id='grain'){
  if(!game.built.mill||game.meal>=mealCapacity)return false;
  if(id==='grain'){
    if(game.grain<2)return false;
    game.grain-=2;
  }else if(!['corn','wheat'].includes(id)||cropStock(game,id)<2||!useCropStock(game,id,2))return false;
  game.meal++;
  return true;
}
export function recordDiary(game,note){
  game.diary.unshift({day:game.day,season:game.season,note});
  game.diary=game.diary.slice(0,48);
}
export const canAdoptDog=game=>!game.dogOwned&&game.rank>=kennel.rank&&game.coins>=kennel.cost;
export function adoptDog(game){
  if(!canAdoptDog(game))return false;
  game.coins-=kennel.cost;
  game.dogOwned=true;
  Object.assign(game.pup,{x:kennel.x,z:kennel.z+1.5,heading:0});
  recordDiary(game,'建好犬舍并领养麦芽，支出 '+kennel.cost+' 金币');
  return true;
}
export const dogTreatCost=5;
export const dogOnDuty=game=>Boolean(game.pup.command||game.pup.trail||game.pup.foraging||dogWatching(game));
function clearDogLeisure(pup){Object.assign(pup,{waiting:false,fetch:null,foraging:null,affectionUntil:0});}
export function dogActionReason(game,action){
  const {pup}=game;
  if(!game.dogOwned)return '先领养麦芽。';
  if(action==='call'&&game.nightWatch?.patrol&&!game.event)return '';
  if(action==='call'&&pup.foraging)return '';
  if(dogOnDuty(game))return '麦芽正在执行任务。';
  if(action==='call')return '';
  if(pup.fetch)return '麦芽正在捡球。';
  if(action==='stay')return pup.waiting?'麦芽正在原地等候。':'';
  if(dist(game.player,pup)>3)return '先走近麦芽，或叫它回来。';
  if(action==='pet'&&pup.pettedDay===game.day)return '今天已摸过麦芽。';
  if(action==='treat'&&pup.treatedDay===game.day)return '麦芽今天已经吃过零食。';
  if(action==='treat'&&game.coins<dogTreatCost)return '金币不足。';
  return '';
}
export function mushroomCommandReason(game){
  if(!game.dogOwned)return '先领养麦芽。';
  if(game.event)return '处理完牧场事件后再去采蘑菇。';
  if(dogOnDuty(game)||game.pup.fetch)return '麦芽正在忙。';
  if(!ripeMushroomPlots(game).length)return '雨停后，树林才会长出新一批蘑菇。';
  return '';
}
export function sendDogForMushrooms(game,id){
  const reason=mushroomCommandReason(game);
  if(reason)return reason;
  const plots=ripeMushroomPlots(game);
  const plot=id?plots.find(place=>place.id===id):plots.reduce((nearest,place)=>dist(game.pup,place)<dist(game.pup,nearest)?place:nearest);
  if(!plot)return '这片树林的蘑菇已经采完了。';
  clearDogLeisure(game.pup);
  game.pup.foraging={id:plot.id,pickAt:null,returning:false};
  return '';
}
function dogFetchSpot(game){
  const {player}=game;
  for(const turn of [0,.72,-.72,1.45,-1.45,Math.PI]){
    const heading=player.heading+turn;
    const dx=Math.sin(heading),dz=Math.cos(heading);
    const clear=[1.5,3,4.5,6].every(distance=>{
      const x=player.x+dx*distance,z=player.z+dz*distance;
      return !blocked(player,x,z,game)&&!inRiver(x,z,false)&&!underBuiltTrough(game,x,z);
    });
    if(clear)return {x:player.x+dx*6,z:player.z+dz*6};
  }
  return null;
}
export function interactDog(game,action){
  const reason=dogActionReason(game,action);
  if(reason)return reason;
  const {pup,player}=game;
  if(action==='call'){
    if(game.nightWatch?.patrol)game.nightWatch.patrol=false;
    clearDogLeisure(pup);
    return '';
  }
  if(action==='stay'){pup.waiting=true;return '';}
  if(action==='fetch'){
    const spot=dogFetchSpot(game);
    if(!spot)return '换一块开阔的草地再丢球。';
    clearDogLeisure(pup);
    pup.fetch={...spot,fromX:player.x,fromZ:player.z,start:game.seconds,returning:false};
    return '';
  }
  if(action==='pet'){pup.pettedDay=game.day;pup.bond=Math.min(100,pup.bond+5);}
  else if(action==='treat'){
    game.coins-=dogTreatCost;pup.treatedDay=game.day;pup.bond=Math.min(100,pup.bond+8);
  }else return '现在还无法完成这项操作。';
  pup.affection=action;pup.affectionUntil=game.seconds+2.2;
  pup.heading=Math.atan2(player.x-pup.x,player.z-pup.z);
  return '';
}
function adult(s){return s.age>=7;}
export const ageText=s=>s.age>=7?'成年':s.age>=3?'青年':'羔羊';
export const clockTime=game=>formatRanchTime(ranchLight(game).minute);
export function feed(game,extra=false){
  const meal=extra==='meal',hay=extra==='hay',bonus=extra===true;
  const present=game.sheep.filter(s=>s.home&&!s.missing);
  if(!present.length||game.rank===1&&present.length!==game.sheep.length||game.fed||(meal&&(!game.built.mill||game.meal<1))||
    (hay&&(!game.built.barn||game.hay<1))||(bonus&&game.coins<15))return false;
  if(meal)game.meal--;
  else if(hay){game.hay--;recordDiary(game,'用 1 捆储备干草给圈内羊补饲');}
  else if(bonus)game.coins-=15;
  game.fed=true;game.task.fed=true;
  for(const s of present){
    s.comfort=clamp(s.comfort+(meal?12:hay?9:bonus?15:7),0,100);
    const before=s.hunger;
    s.hunger=clamp(s.hunger-(meal?45:hay?42:bonus?53:28),0,100);
    recordFlockCare(game,s,'eat',before-s.hunger);
  }
  return true;
}
export const canWaterInPen=(game,s)=>game.rank>=2&&s.home&&!s.missing&&s.thirst>=25&&s.penWatered!==game.day;
export function waterPen(game){
  const animals=game.sheep.filter(s=>canWaterInPen(game,s));
  for(const s of animals){
    const before=s.thirst;
    s.thirst=Math.max(8,s.thirst-55);
    recordFlockCare(game,s,'drink',before-s.thirst);
    s.penWatered=game.day;
  }
  return animals.length;
}
export function hayHarvest(game){
  if(game.rank<facilities.barn.rank||!game.built.barn)return {reason:'启用谷仓后可以把多余的牧草存成干草。'};
  if(game.hay>=hayCapacity)return {reason:'干草架满了，补饲后可继续收割。'};
  if(game.lastHayDay===game.day)return {reason:'今天已收割，明天可再收一捆。'};
  if(game.season===3||['rain','snow'].includes(currentWeather(game)))return {reason:'春、夏、秋的晴天或多云天适合收草晒干。'};
  const index=grazingPlots.findIndex((field,i)=>pastureOpen(game,i)&&pastureDistance(field,game.player.x,game.player.z)<1.16);
  if(index<0)return {reason:'让牧羊人走到一片已开放的草场，再打开这一页。'};
  const field=grazingPlots[index];
  if(game.forage[index]<hayMinimumGrass)return {reason:field.name+'需要至少 '+hayMinimumGrass+' 点草量才能收割，剩下的草留给羊吃。'};
  return {index,field};
}
export function cutHay(game){
  const {index,field}=hayHarvest(game);
  if(!field)return false;
  game.forage[index]-=hayCutCost;
  game.hay++;game.lastHayDay=game.day;
  const cells=game.pastureWear[index]??=Array(pastureGridSize**2).fill(0);
  const x=game.player.x,z=game.player.z,edge=Math.max(1,pastureDistance(field,x,z)/.78);
  const centerX=field.x+(x-field.x)/edge,centerZ=field.z+(z-field.z)/edge;
  for(const [dx,dz] of [[0,0],[-.9,0],[.9,0],[0,-.7],[0,.7]])markGrazing(cells,field,centerX+dx,centerZ+dz,hayCutCost/5);
  recordDiary(game,'在'+field.name+'收了 1 捆干草，存入谷仓');
  return true;
}
export function pet(game,id){
  const s=game.sheep.find(a=>a.id===id);
  if(!s || s.petted===game.day || s.missing)return false;
  recordFlockCare(game,s,'pet');
  s.petted=game.day;s.bond=clamp(s.bond+5,0,100);s.comfort=clamp(s.comfort+4,0,100);
  return true;
}
export const shearMinimumWool=65;
export const canShear=(game,s)=>game.rank>=3&&!!s?.home&&!s.missing&&adult(s)&&s.wool>=shearMinimumWool;
function shearSheep(game,s){
  if(!canShear(game,s))return 0;
  const n=s.wool>=90?2:1;game.wool+=n;s.wool=5;return n;
}
export function shear(game,id){return shearSheep(game,game.sheep.find(s=>s.id===id));}
export function shearFlock(game){
  let count=0,wool=0;
  for(const s of game.sheep){
    const amount=shearSheep(game,s);
    if(amount){count++;wool+=amount;}
  }
  return {count,wool};
}
export function woolOrder(game){
  const count=orderAmount(game);
  return {count,payout:count*24+15*game.pen,available:game.rank>=3&&!game.order&&game.wool>=count};
}
export const woolSalePrice=15;
export const canSellSurplusWool=game=>game.rank>=3&&game.order&&game.wool>0;
export function sell(game,order=true){
  const quote=order?woolOrder(game):null;
  const count=quote?.count??game.wool;
  if(quote?!quote.available:game.rank<3||!count)return 0;
  const amount=quote?.payout??count*woolSalePrice;
  game.wool-=count;game.coins+=amount;
  if(order){game.order=true;game.task.order=true;}
  return amount;
}
export function sellSurplusWool(game){return canSellSurplusWool(game)?sell(game,false):0;}
export function whistle(game){
  if(game.rank<2 || game.seconds-game.whistleAt<5)return 0;
  let count=0;
  for(const s of game.sheep)if(!s.home&&!s.missing&&!staffHasSheep(game,s)&&dist(s,game.player)<10.5){
    s.mood=10+s.bond*.02;
    s.roundupUntil=s.grazing||s.pasturing!=null||s.drinking||s.waterApproach?game.seconds+7:0;
    s.pasturing=null;s.grazing=false;s.drinking=false;s.waterApproach=null;s.waterSeat=null;s.waterDepart=null;
    count++;
  }
  if(count){game.whistleAt=game.seconds;game.task.whistled=true;}
  return count;
}
export function recall(game){
  if(game.rank<2 || game.sheep.every(s=>s.home))return false;
  if(workerWorking(game.farm.workers.pasture))takeoverWorker(game,'pasture');
  game.runningIn=true;game.herdPlot=null;game.waterStop=null;return true;
}
function staffHasSheep(game,s){
  const worker=game.farm.workers.pasture;
  return workerWorking(worker)&&worker.plan?.ids.includes(s.id);
}
export function recallPenGroup(game){
  if(!game.enclosure.stage||game.enclosure.group.length||game.event)return false;
  const group=game.sheep.filter(s=>!s.home&&!s.missing&&!staffHasSheep(game,s)).sort((a,b)=>dist(a,game.player)-dist(b,game.player)).slice(0,4);
  if(!group.length)return false;
  game.enclosure.group=group.map(s=>s.id);
  for(const s of group){s.guided=90;s.guidedBy=0;s.rally=null;}
  return true;
}
export function plot(game,to){
  if(game.rank<2||!Number.isInteger(to)||!pastureOpen(game,to)||game.lastPlotDay===game.day)return false;
  if(to!==game.plot)game.task.rotationPlot=to;
  game.plot=to;game.lastPlotDay=game.day;game.farm.bookedPasture=true;
  return true;
}
function onGrass(actor,place){
  return pastureDistance(place,actor.x,actor.z)<1;
}
export function leadToPasture(game,id,{nearbyOnly=false}={}){
  const place=grazingPlots[id];
  if(!pastureOpen(game,id)||!hasGrass(game,id)||game.runningIn)return false;
  const outside=game.sheep.filter(s=>!s.home&&!s.missing&&!staffHasSheep(game,s));
  const nearby=outside.filter(s=>dist(game.player,s)<10.5);
  if(!(nearbyOnly?nearby:outside).length)return false;
  game.herdPlot=id;game.waterStop=null;game.farm.bookedPasture=true;
  game.player.target={x:place.x,z:place.z};
  for(const s of nearby){
    s.mood=Math.max(s.mood,32);
    s.pasturing=null;s.grazing=false;s.roundupUntil=0;
    s.guided=0;s.rally=null;s.drinking=false;s.waterApproach=null;s.waterSeat=null;s.waterDepart=null;
  }
  return true;
}
export function leadToWater(game,id){
  const point=findWaterPoint(game,id);
  if(!point||!waterOpen(game,point)||game.runningIn)return false;
  const followers=game.sheep.filter(s=>!s.missing&&!staffHasSheep(game,s)&&(point.pen&&s.home||!s.home&&dist(game.player,s)<11.8));
  if(!followers.length)return false;
  game.waterStop=id;game.herdPlot=null;
  game.player.target={x:point.x,z:point.z};
  for(const sheep of followers){
    sheep.mood=Math.max(sheep.mood,25);
    sheep.guided=0;sheep.rally=null;sheep.pasturing=null;sheep.roundupUntil=0;
  }
  return true;
}
const sheepCanUseWater=(game,s,point)=>waterOpen(game,point)&&Boolean(point.pen)===s.home;
const waterSeats=[[-1.11,1.46],[1.11,1.46],[-1.11,-1.46],[1.11,-1.46]];
const waterReach=(point,approach)=>waterSearchDistance+(point.id===approach?4:0);
export function nearbyWater(game,s,points=ranchWaterPoints(game),approach=s.waterApproach){
  let nearest=null,distance=Infinity;
  const west=s.x<river(s.z);
  for(const point of points){
    if(!sheepCanUseWater(game,s,point)||(point.x<river(point.z))!==west)continue;
    const reach=dist(s,point);
    if(reach<=waterReach(point,approach)&&reach<=distance){nearest=point;distance=reach;}
  }
  return nearest;
}
export function needsWaterEscort(game,s){
  return !s.home&&!s.missing&&!s.guided&&!game.runningIn&&s.thirst>=urgentThirst&&
    !(game.waterStop&&s.mood>0)&&!nearbyWater(game,s);
}
function chooseWaterSeat(s,well,claims,previous){
  let best=null,nearest=Infinity;
  const side=s.z<well.tankZ?-1:1;
  for(const [i,[dx,dz]] of waterSeats.entries()){
    if(Math.sign(dz)!==side)continue;
    const key=well.id+':'+i;
    if(claims.has(key))continue;
    const place={x:well.tankX+dx,z:well.tankZ+dz,key};
    if(key===previous)return place;
    const distance=dist(s,place);
    if(distance<nearest){best=place;nearest=distance;}
  }
  return best;
}
function drink(game,s,dt,walking,points,claims,assignedWell){
  const wasDrinking=s.drinking,approach=s.waterApproach,continuing=wasDrinking||!!approach;
  const previous=s.waterSeat;
  if(claims.get(previous)===s.id)claims.delete(previous);
  s.waterSeat=null;
  s.drinking=false;
  s.waterApproach=null;
  if(game.runningIn||s.guided||s.mood>0&&game.seconds<(s.roundupUntil??0)){
    s.waterDepart=null;return null;
  }
  if(wasDrinking&&previous&&s.thirst<=8){
    const well=points.find(point=>previous.startsWith(point.id+':'));
    if(well){
      const side=s.z<well.tankZ?-1:1,offset=s.x<well.tankX?-1:1;
      const until=game.seconds+2.2;
      const exits=[{x:s.x,z:well.tankZ+side*3.55,until},{x:s.x+offset*2.3,z:s.z,until}];
      s.waterDepart=exits.find(p=>inside(p.x,p.z,game)===s.home&&!blocked(s,p.x,p.z,game))||null;
    }
  }
  if(s.waterDepart){
    if(!walking&&game.seconds<s.waterDepart.until&&dist(s,s.waterDepart)>.52)return s.waterDepart;
    s.waterDepart=null;
  }
  const manual=assignedWell||((s.home||s.mood>0)&&game.waterStop?
    points.find(point=>point.id===game.waterStop&&sheepCanUseWater(game,s,point)):null);
  const thirstyAt=game.rank===1&&!game.task.home?urgentThirst:autoWaterThirst;
  if(s.thirst<=(continuing?8:manual?19:thirstyAt))return null;
  if(!s.home&&s.mood>0&&game.waterStop&&!manual)return null;
  const beingHerded=!s.home&&(walking||game.rank===1)&&dist(s,game.player)<4.3;
  if(!manual&&(beingHerded||walking&&s.mood>0))return null;
  const well=manual||nearbyWater(game,s,points,approach);
  if(!well||!s.home&&dist(s,well)>waterReach(well,approach))return null;
  s.pasturing=null;s.grazing=s.wildGrazing=false;
  const place=chooseWaterSeat(s,well,claims,previous);
  if(!place){
    s.waterApproach=well.id;
    const gap=s.z-well.tankZ,z=well.tankZ+(gap<0?-3.7:3.7);
    return Math.abs(gap)<3.7&&inside(s.x,z,game)===s.home?{x:s.x,z}:s;
  }
  s.waterSeat=place.key;claims.set(place.key,s.id);
  if(dist(s,place)>.87||Math.abs(s.z-well.tankZ)<.84){
    s.waterApproach=well.id;
    return place;
  }
  s.drinking=true;s.heading=Math.atan2(clamp(s.x,well.tankX-1.3,well.tankX+1.3)-s.x,well.tankZ-s.z);
  if(Math.hypot(s.vx,s.vz)<.85){
    const before=s.thirst;
    s.thirst=Math.max(7,s.thirst-dt*7);
    recordFlockCare(game,s,'drink',before-s.thirst);
  }
  return null;
}
export function sheepPasture(game,sheep){
  return grazingPlots.findIndex((place,index)=>pastureOpen(game,index)&&onGrass(sheep,place));
}
function graze(game,s,dt,walking,assigned=false){
  const plot=sheepPasture(game,s);
  if(s.pasturing!==plot||s.home)s.pasturing=null;
  const appetite=s.hunger-6,wasGrazing=s.grazing;
  s.grazing=s.wildGrazing=false;
  const roundingUp=s.mood>0&&game.seconds<(s.roundupUntil??0);
  if(s.home||s.guided||game.runningIn||roundingUp||appetite<=(wasGrazing?0:7))return null;
  const requested=plot>=0&&(assigned||plot===game.herdPlot);
  const followingOther=s.mood>0&&walking&&game.herdPlot!==null&&!requested;
  const shepherdDistance=dist(s,game.player);
  const waitingWithShepherd=!walking&&shepherdDistance<2.75;
  const canSettle=requested||s.pasturing===plot||!s.mood||waitingWithShepherd;
  const mealSize=Math.min(appetite,dt*(currentWeather(game)==='snow'?2.15:3.25));
  const stopped=Math.hypot(s.vx,s.vz)<.86;
  if(plot>=0&&hasGrass(game,plot)&&canSettle&&!followingOther&&!(game.waterStop&&s.mood&&walking)){
    s.grazing=true;s.pasturing=plot;s.mood=0;
    const meal=stopped?Math.min(mealSize,game.forage[plot]/.27):0;
    if(meal>0){
      const consumed=meal*.27;
      game.forage[plot]=Math.max(0,game.forage[plot]-consumed);
      const cells=game.pastureWear[plot]??=Array(pastureGridSize**2).fill(0);
      const field=grazingPlots[plot],reach=s.age<3?.34:s.age<7?.50:.67;
      const x=s.x+Math.sin(s.heading)*reach,z=s.z+Math.cos(s.heading)*reach;
      const inField=pastureDistance(field,x,z)<1;
      markGrazing(cells,field,inField?x:s.x,inField?z:s.z,consumed);
      s.hunger-=meal;
      recordFlockCare(game,s,'eat',meal);
      if(game.rank!==2||game.task.whistled&&plot===game.plot&&dist(game.player,field)<field.rx+2.8)game.task.grazed=true;
      if(game.task.rotationPlot===plot)game.task.rotated=true;
    }
    return null;
  }
  const driven=(walking||game.rank===1)&&shepherdDistance<4.3;
  const following=s.mood>0&&(!waitingWithShepherd||game.waterStop&&s.thirst>19);
  if(driven||following)return null;
  const patch=nearbyWildGrass(game,s);
  if(!patch)return null;
  const reach=dist(s,patch);
  if(reach>1.12){
    if(game.rank===1)return null;
    s.mood=0;
    return patch;
  }
  s.grazing=s.wildGrazing=true;s.mood=0;
  if(reach>.15)s.heading=Math.atan2(patch.x-s.x,patch.z-s.z);
  if(stopped&&mealSize>0){
    const eaten=biteWildGrass(game,patch,mealSize*.27);
    s.hunger-=eaten/.27;
    recordFlockCare(game,s,'eat',eaten/.27);
    if(eaten>0&&game.rank!==2)game.task.grazed=true;
  }
  return null;
}
const reservations=reservedLambs;
const genetics=(game,s)=>{
  const parents=s.parents||[];
  return [s.id,...parents.flatMap(id=>{
    const p=[...game.sheep,...game.boarded].find(a=>a.id===id);
    return [id,...(p?.parents||[])];
  })];
};
export function pair(game,motherId,fatherId){
  const ewe=game.sheep.find(s=>s.id===motherId);
  const dad=game.sheep.find(s=>s.id===fatherId);
  if(!game.built.nursery || !ewe || ewe.sex!=='母' || !adult(ewe) || ewe.comfort<60 || ewe.pregnancy || ewe.recovery || ewe.missing)return '请选择舒适度至少 60、可配对的成年母羊。';
  if(staffHasSheep(game,ewe)||dad&&staffHasSheep(game,dad))return '先等帮工把这只羊带回圈，再安排配对。';
  if(game.sheep.length+reservations(game)>=capacity(game))return '常住位置已满，请先寄养一只成年羊。';
  if(reservations(game)+game.sheep.filter(s=>s.age<3).length>=(game.pen===2?2:1))return '待产间目前没有空位。';
  if(dad && (dad.sex!=='公'||!adult(dad)||dad.comfort<60||dad.missing))return '请选择舒适度至少 60 的成年公羊。';
  if(dad && genetics(game,ewe).some(id=>genetics(game,dad).includes(id)))return '请改选一只没有近亲关系的种公羊。';
  const cost=dad||!game.firstPair?0:45;
  if(game.coins<cost)return '预约邻场种公羊需要 45 金币。';
  game.coins-=cost;
  const tokens=(ewe.id*37+game.day*67+game.nextId*23)%100;
  const father=dad?.id??-(100+game.nextId);
  const fatherCoat=dad?.coat??(tokens+2)%4;
  ewe.pregnancy={days:0,parents:[ewe.id,father],coat:tokens<45?ewe.coat:tokens<90?fatherCoat:(ewe.coat+1)%4,sex:tokens%2?'母':'公'};
  game.firstPair=true;game.task.paired=true;
  return '';
}
export function adopt(game){
  if(game.rank<6 || game.coins<70 || game.sheep.length+reservations(game)>=capacity(game)-(game.firstPair?0:1))return false;
  game.coins-=70;
  const id=game.nextId++;
  game.sheep.push({...sheepModel(id,restInPen(game,id)),home:true});
  return true;
}
export function board(game,id,back=false){
  if(back){
    const s=game.boarded.find(a=>a.id===id);
    if(!s || game.sheep.length+reservations(game)>=capacity(game)-(game.firstPair?0:1))return false;
    game.boarded=game.boarded.filter(a=>a!==s);game.sheep.push({...s,home:true,x:14,z:-7});return true;
  }
  const s=game.sheep.find(a=>a.id===id);
  const cost=game.firstPair?12:0;
  if(game.rank<7 || !s?.home || !adult(s) || s.pregnancy || s.missing || staffHasSheep(game,s) || game.sheep.length<=2 || game.coins<cost)return false;
  game.coins-=cost;game.sheep=game.sheep.filter(a=>a!==s);game.boarded.push(s);
  ensureFlockWish(game);
  return true;
}
const cluesEast=[{x:6,z:5},{x:3,z:.7},{x:5,z:-5}];
const cluesWest=[{x:-15,z:3.6},{x:-19,z:1},{x:-22,z:-3.2}];
export function makeEvent(game,kind,afterWolf=false){
  if(game.event)return false;
  if(kind==='wolf'){
    game.event={type:'wolf',stage:'warning',x:23,z:-12,at:game.seconds,guard:false,lit:false};game.lastEvent=game.day;return true;
  }
  const s=game.sheep.find(a=>adult(a)&&!a.pregnancy&&!a.missing&&(!afterWolf||!a.home));
  if(!s)return false;
  const sites=game.rank>=9&&game.built.bridge?cluesWest:cluesEast;
  const point=sites.at(-1);
  Object.assign(s,{x:point.x,z:point.z,home:false,missing:true});
  game.event={type:'missing',sheep:s.id,clue:0,sites,at:game.seconds,afterWolf};game.reward=false;game.lastEvent=game.day;
  return true;
}
export function inspectClue(game){
  const e=game.event;
  if(e?.type!=='missing'||e.clue>=e.sites.length)return '';
  const current=e.sites[e.clue];
  if(dist(game.player,current)>2.55)return '走近标记后查看线索。';
  e.clue++;game.pup.trail=null;
  if(e.clue===e.sites.length){
    const s=game.sheep.find(a=>a.id===e.sheep);
    s.missing=false;s.mood=0;return '找到 '+s.name+' 了。安抚它，再带它回圈。';
  }
  return e.clue===1?'草叶上留着几根羊毛。沿足迹去下一处。':'前面有羊叫声。到最后一处确认。';
}
export function soothe(game){
  const e=game.event;
  const s=game.sheep.find(a=>a.id===e?.sheep);
  if(e?.type!=='missing'||!s||s.missing||dist(game.player,s)>4)return false;
  s.mood=18;return true;
}
export function searchWithDog(game){
  const e=game.event,spot=e?.sites?.[e.clue];
  if(!spot || !game.dogOwned || !game.dog)return false;
  clearDogLeisure(game.pup);
  game.pup.trail=spot;game.player.target=spot;
  return true;
}

export const nightDefenseRank=10;
export const watchLampOn=game=>Boolean(isNight(game)&&game.nightWatch?.lit||game.event?.type==='wolf'&&game.event.lit);
export const dogWatching=game=>Boolean(isNight(game)&&game.nightWatch?.patrol||game.event?.type==='wolf'&&game.event.guard);
function nightWatch(game){
  return game.nightWatch??={lit:false,patrol:false,route:0,checked:false};
}
function startGuard(game){
  game.pup.command=null;
  game.pup.trail=null;
  clearDogLeisure(game.pup);
}
export function setNightDefense(game,kind){
  if(!isNight(game)||game.rank<nightDefenseRank||!game.built.warm||game.event)return false;
  const watch=nightWatch(game);
  if(kind==='patrol'){
    if(!game.dogOwned)return false;
    watch.patrol=!watch.patrol;
    watch.route=0;
    if(watch.patrol)startGuard(game);
  }else if(kind==='light')watch.lit=!watch.lit;
  else return false;
  return true;
}
function checkNightWolf(game){
  if(game.rank<nightDefenseRank||!game.built.warm||!game.dogOwned||game.event||gooseAlert(game)?.day===game.day||
    game.day-game.lastEvent<3||!isNight(game)||game.clockMinutes<wolfCheckTime||game.nightWatch?.checked)return;
  const watch=nightWatch(game);
  watch.checked=true;
  const risk=(game.sheep.some(s=>!s.home)?.58:.22)*(watch.lit?.55:1)*(watch.patrol?.55:1);
  // Decisions are tied to the date so reopening a save cannot reroll the night.
  const roll=((game.day*37+game.season*17)%101)/101;
  if(watch.lit&&watch.patrol||roll>=risk)return;
  if(makeEvent(game,'wolf')){
    Object.assign(game.event,{night:true,lit:watch.lit,guard:watch.patrol});
  }
}
export function nightPatrolPoint(game,index){
  const bounds=penBounds(game);
  return {x:index?bounds.left+.35:bounds.right-.35,z:bounds.front+1.45};
}
function dogWatchTarget(game){
  const bounds=penBounds(game);
  if(!game.nightWatch?.patrol)return {x:bounds.gate+2,z:bounds.front+1.2};
  const watch=game.nightWatch;
  const target=nightPatrolPoint(game,watch.route);
  if(dist(game.pup,target)>=.8)return target;
  watch.route=1-watch.route;
  return nightPatrolPoint(game,watch.route);
}

export function handleWolf(game,action){
  const e=game.event;
  if(e?.type!=='wolf')return false;
  if(!game.built.warm&&(action==='guard'||action==='light'))return false;
  if(action==='guard'&&!game.dogOwned)return false;
  if(action==='guard'){
    if(e.guard)return false;
    e.guard=true;
    startGuard(game);
    if(e.night)nightWatch(game).patrol=true;
  }else if(action==='light'){
    if(e.lit)return false;
    e.lit=true;
    if(e.night)nightWatch(game).lit=true;
  }else if(action==='close'&&e.guard&&e.lit&&game.sheep.every(s=>s.home)){
    game.event=null;game.task.wolf=true;game.lastEvent=game.day;recordDiary(game,'平安度过一次林边狼来访');
  }else return false;
  return true;
}
export const assistWait=game=>game.event?.type==='missing'?Math.max(0,Math.ceil(50+game.event.at-game.seconds)):0;
export function assist(game){
  const e=game.event;
  if(e?.type!=='missing'||assistWait(game))return false;
  const s=game.sheep.find(a=>a.id===e.sheep);
  Object.assign(s,{home:true,missing:false,x:13,z:-8,comfort:Math.max(20,s.comfort-7)});
  recordFlockCare(game,s,'home');
  game.event=null;game.pup.trail=null;recordDiary(game,'邻居协助找回了'+s.name);game.task.found=true;if(e.afterWolf)game.task.wolf=true;game.lastEvent=game.day;return true;
}
const summerWeather=['rain','cloud','sun','sun','sun','cloud','rain'];
function weatherAtDawn(game){
  if(game.rank<4)return game.rank>=2&&game.day%4===0?'rain':game.day%3===0?'cloud':'sun';
  if(game.season===3)return game.day%3===0?'cloud':'snow';
  if(game.season===1)return summerWeather[(game.seasonDay-1)%summerWeather.length];
  return ['rain','cloud','sun'][game.day%3];
}
export {freeSeasonDays};
function nextSeasonDay(game){
  return game.free&&game.seasonDay>=freeSeasonDays
    ?{season:(game.season+1)%seasons.length,seasonDay:1}
    :{season:game.season,seasonDay:game.seasonDay+1};
}
export function weatherForecast(game){
  const next=nextSeasonDay(game);
  return {season:next.season,weather:weatherAtDawn({...next,rank:game.rank,day:game.day+1})};
}
export function mushroomsExpected(game){
  const next=weatherForecast(game);
  return next.season!==3&&['sun','cloud'].includes(next.weather)&&(game.rainForMushrooms||rainedToday(game));
}
function stageWeather(game){
  if(game.rank===4)game.weather='rain';
  if(game.rank===10)game.weather='snow';
}
function rankEvent(game){
  if([5,9].includes(game.rank))makeEvent(game,'missing');
  if(game.rank===10)makeEvent(game,'wolf');
}
export function promote(game){
  if(!ready(game))return false;
  if(game.rank===12){game.free=true;game.seasonDay=1;expirePineSupply(game);return true;}
  pinCropOrder(game);
  game.rank++;game.task=task();
  if([4,7,10].includes(game.rank)){
    game.season=Math.floor((game.rank-1)/3);game.seasonDay=1;game.soilDryness=0;stageWeather(game);
  }
  if(game.rank===3)for(const s of game.sheep)s.wool=Math.max(68,s.wool);
  if(game.rank===4||game.rank===11)spread(game);
  rankEvent(game);
  return true;
}
function spread(game){
  game.sheep.forEach((s,i)=>{
    if(s.missing)return;
    const group=game.rank>=11&&!game.free&&i>=Math.ceil(game.sheep.length/2)?(game.plot===1?0:1):game.plot;
    const field=[spots,west,highlands][group];
    const plot=grazingPlots[group];
    const [x,z]=field?field[i%field.length]:[plot.x+(i%4-1.5)*1.8,plot.z+(Math.floor(i/4)-1)*1.65];
    if(s.age<3||s.pregnancy){Object.assign(s,{x:10+i%7,z:-9+Math.floor(i/7),home:true});return;}
    Object.assign(s,{x:x+(i>=10?1.8:0),z:z+(i>=10?1.6:0),home:false,vx:0,vz:0,guided:0,guidedBy:0,rally:null,mood:0,pasturing:null,grazing:false,wildGrazing:false,drinking:false,waterApproach:null,waterSeat:null,waterDepart:null,roundupUntil:0});
  });
  separateSheep(game,game.sheep.filter(s=>!s.missing),14);
  game.reward=false;
}
function dayCloseBlocker(game){
  if(game.rank<2)return '先完成新手引导';
  if(game.rank===2&&game.lastPlotDay==null)return '先在日记本安排放牧地';
  if(game.event)return '先处理牧场事件';
  if(game.sheep.some(s=>!s.home))return '等待羊群归圈';
  return '';
}
export function automaticDayCloseStatus(game){
  if(game.clockMinutes<dayEnd)return null;
  const minute=ranchMinute(game);
  return dayCloseBlocker(game)||(outstandingShifts(game).length?'等待工人收工':
    minute<dayStart||minute>=duskStart?'等待下一次天亮':'');
}
export function evening(game,{automatic=false}={}){
  if(automatic?automaticDayCloseStatus(game)!=='':dayCloseBlocker(game))return false;
  advanceFields(game);
  const speciesCare=Object.fromEntries(Object.entries(poultrySpecies).map(([kind,species])=>[kind,species.cared(game)]));
  const eggs=finishChickenDay(game,flockAdults(game,'chicken'));
  if(eggs)recordDiary(game,'松林鸡舍产出 '+eggs+' 枚鸡蛋，清晨可以去捡');
  const duckEggs=finishDuckDay(game,flockAdults(game,'duck'));
  if(duckEggs)recordDiary(game,'溪边鸭栏产出 '+duckEggs+' 枚鸭蛋，清晨可以去捡');
  const gooseEggs=finishGooseDay(game,flockAdults(game,'goose'));
  if(gooseEggs)recordDiary(game,'林缘鹅苑产出 '+gooseEggs+' 枚鹅蛋，清晨可以去捡');
  finishNurseryDay(game,speciesCare,note=>recordDiary(game,note));
  const wetWeather=[game.weather,overnightWeather(game)];
  const loss=wetWeather.includes('snow')?(game.pen===2?2:10):wetWeather.includes('rain')?(game.pen?4:8):0;
  const {growth:grow,fallow,recovery:depletedRecovery,nextDryness}=pastureClimate(game);
  game.soilDryness=nextDryness;
  finishWildGrassDay(game,pastureDrought(game));
  game.forage=game.forage.map((v,i)=>{
    const growth=v+grow+(game.plot===i?0:fallow);
    const recovery=pastureOpen(game,i)&&!hasGrass(game,i)?depletedRecovery:0;
    const amount=clamp(Math.max(growth,recovery),0,100);
    const wear=game.pastureWear[i];
    if(wear)recoverGrazing(wear,amount-v);
    return amount;
  });
  for(const s of [...game.sheep]){
    const hungerLoss=Math.max(0,(s.hunger-48)*.13);
    const thirstLoss=Math.max(0,(s.thirst-52)*.09);
    s.comfort=clamp(Math.round(s.comfort+5+(game.built.trough?8:0)-loss-hungerLoss-thirstLoss),15,100);
    s.hunger=clamp(s.hunger+(s.age<3?12:19),0,100);
    s.thirst=clamp(s.thirst+(s.age<3?6:9)*thirstRate(game),0,100);
    if(s.age<7){if(s.comfort>=40)s.age++;}
    else s.wool=clamp(s.wool+25+(s.comfort>=75?6:-4)-(game.forage[game.plot]<25?8:0),0,100);
    if(s.recovery)s.recovery--;
    if(s.pregnancy && s.comfort>=55){
      s.pregnancy.days++;
      if(s.pregnancy.days>=3){
        const lamb=sheepModel(game.nextId++,s.pregnancy);
        game.sheep.push(lamb);recordDiary(game,lamb.name+'出生了');
        s.pregnancy=null;s.recovery=4;
      }
    }
  }
  const payment=20+(game.built.orchard&&game.season===2&&game.day%3===0?30:0);
  game.coins+=payment;
  const harvest=game.built.barn&&!game.farm.firstHarvest?Math.min(harvestRate(game),Math.max(0,grainCapacity-game.grain)):0;
  game.grain+=harvest;
  recordDiary(game,'日结收入 '+payment+' 金币，清点 '+game.sheep.length+' 只羊'+(harvest?'，谷仓入库 '+harvest+' 份谷物':''));
  const next=nextSeasonDay(game);
  const growMushrooms=mushroomsExpected(game);
  game.rainForMushrooms=next.season!==3&&(game.rainForMushrooms||rainedToday(game))&&!growMushrooms;
  if(game.season!==next.season)game.soilDryness=0;
  Object.assign(game,next);
  game.day++;game.task.days++;
  expirePineSupply(game);
  if(finishCompost(game))recordDiary(game,'堆肥已熟成，获得 1 份，可在农田施用');
  pinCropOrder(game);
  game.weather=weatherAtDawn(game);
  const completed=finishExpansion(game);
  if(completed)recordDiary(game,completed+'，常住容量升至 '+capacity(game));
  game.enclosure.group=[];
  nextWorkerDay(game);
  if(next.season===3)game.mushroomPatches={};
  else if(growMushrooms){
    for(const plot of mushroomPlots)if(landOpen(game,plot.land))game.mushroomPatches[plot.id]=game.day+2;
    recordDiary(game,'雨停后，树林里长出了蘑菇');
    if(startRainPatrol(game))recordDiary(game,'雨后溪边发现三处落枝，可以安排巡护');
  }
  for(const [id,expires] of Object.entries(game.mushroomPatches))if(expires<=game.day)delete game.mushroomPatches[id];
  game.order=false;game.fed=false;game.seconds=0;game.whistleAt=-10;game.runningIn=false;game.herdPlot=null;game.waterStop=null;
  game.clockMinutes=automatic?ranchMinute(game)+game.clockMinutes%1:dayStart;
  if(!automatic){
    Object.assign(game.player,{x:12.7,z:8.5,heading:Math.PI,target:null});
    Object.assign(game.pup,{x:11.5,z:9.1,heading:Math.PI});
  }
  Object.assign(game.pup,{command:null,readyAt:0,trail:null});
  clearDogLeisure(game.pup);
  spread(game);
  game.nightWatch=null;
  if(game.rank>=5&&game.day-game.lastEvent>=3&&game.day%11===8)makeEvent(game,'missing');
  ensureFlockWish(game);
  return true;
}
export function resetFlock(game){
  if(game.event?.type==='missing')return false;
  if(workerWorking(game.farm.workers.pasture))takeoverWorker(game,'pasture');
  game.pup.command=null;
  game.enclosure.group=[];
  for(const [i,s] of game.sheep.entries()){
    if(s.home)continue;
    const [x,z]=spots[i%spots.length];
    Object.assign(s,{x,z,vx:0,vz:0,mood:0,guided:0,guidedBy:0,rally:null,pasturing:null,grazing:false,wildGrazing:false,
      drinking:false,waterApproach:null,waterSeat:null,waterDepart:null,roundupUntil:0});
  }
  separateSheep(game,game.sheep.filter(s=>!s.missing),14);
  return true;
}
export {profile};
const activeAdultsOutside = game => game.sheep.some(s=>!s.home&&adult(s)&&!s.pregnancy&&!s.missing);
function steer(actor, target, amount) {
  const dx=target.x-actor.x,dz=target.z-actor.z,d=Math.hypot(dx,dz);
  return d>.03 ? {x:dx/d*amount,z:dz/d*amount} : {x:0,z:0};
}
function blocked(old,x,z,game){
  if (((x-mapBounds.center)/(mapBounds.halfWidth-1.2))**8+((z-mapBounds.centerZ)/(mapBounds.halfDepth-1))**8>1 ||
    !landOpen(game,regionAt(x,z)) || inRiver(x,z,projectDone(game,'bridge'),landOpen(game,'pines')))return true;
  if(sites.some(place=>occupies(place,x,z)))return true;
  for(const pen of pensWithUpgrades){
    const place=largeFarmBuilt(game)?pen.wider:pen.site;
    if(pen.built(game)&&occupies(place,x,z)&&!occupies(place,old.x,old.z))return true;
  }
  if(nurseryBuilt(game)&&occupies(nurserySite,x,z)&&!occupies(nurserySite,old.x,old.z))return true;
  if (inside(old.x,old.z,game)===inside(x,z,game))return false;
  return !openPenGates(game).some(gate=>Math.abs(x-gate.x)<gate.opening&&Math.abs(z-gate.z)<.6);
}
function walk(actor,dx,dz,game){
  if(!blocked(actor,actor.x+dx,actor.z+dz,game)){actor.x+=dx;actor.z+=dz;return;}
  if(!blocked(actor,actor.x+dx,actor.z,game))actor.x+=dx;
  if(!blocked(actor,actor.x,actor.z+dz,game))actor.z+=dz;
}
function moveSheepAside(game,s,dx,dz){
  const inPen=inside(s.x,s.z,game);
  for(const [x,z] of [[s.x+dx,s.z+dz],[s.x+dx,s.z],[s.x,s.z+dz]]){
    if(x===s.x&&z===s.z||inside(x,z,game)!==inPen||blocked(s,x,z,game))continue;
    s.x=x;s.z=z;
    return true;
  }
  return false;
}
function bridgeApproach(game,s){
  if(!s.guided&&!s.mood||Math.abs(s.x-river(s.z))>6.5)return Infinity;
  let distance=Math.abs(s.z-4.4);
  if(projectDone(game,'bridge'))distance=Math.min(distance,Math.abs(s.z+8.5));
  if(landOpen(game,'pines'))distance=Math.min(distance,Math.abs(s.z-32.4));
  return distance<3.8?distance:Infinity;
}
function separateSheep(game,flock,passes){
  const bodies=flock.map(sheepFootprint);
  for(let pass=0;pass<passes;pass++){
    let moved=false;
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const a=bodies[i],b=bodies[j],one=a.sheep,two=b.sheep;
      const dx=two.x-one.x,dz=two.z-one.z,distance=Math.hypot(dx,dz);
      if(distance>=a.length+b.length+.07)continue;
      const angle=(one.id*.83+two.id*2.40);
      const x=distance>.0001?dx/distance:Math.cos(angle),z=distance>.0001?dz/distance:Math.sin(angle);
      const overlap=sheepBodyReach(a,x,z)+sheepBodyReach(b,x,z)+.07-distance;
      if(overlap<.018)continue;
      const first=bridgeApproach(game,one),second=bridgeApproach(game,two);
      const priorityOne=one.drinking?2:one.waterSeat?1:0,priorityTwo=two.drinking?2:two.waterSeat?1:0;
      let share=priorityOne===priorityTwo?.5:priorityOne>priorityTwo?.12:.88;
      if(first!==second&&Number.isFinite(first)&&Number.isFinite(second))share=first<second?.05:.95;
      if((one.bridgeLeading!=null)!==(two.bridgeLeading!=null))share=one.bridgeLeading!=null?.05:.95;
      const push=Math.min(.68,overlap);
      const shiftedOne=moveSheepAside(game,one,-x*push*share,-z*push*share);
      const partTwo=shiftedOne?1-share:1;
      const shiftedTwo=moveSheepAside(game,two,x*push*partTwo,z*push*partTwo);
      const backfill=!shiftedTwo&&moveSheepAside(game,one,-x*push*partTwo,-z*push*partTwo);
      moved ||= shiftedOne||shiftedTwo||backfill;
    }
    if(!moved)break;
  }
}
function crossesBox(a,b,box){
  let front=0,back=1;
  for(const [start,end,low,high] of [[a.x,b.x,box.left,box.right],[a.z,b.z,box.back,box.front]]){
    const delta=end-start;
    if(Math.abs(delta)<.0001){
      if(start<low||start>high)return false;
      continue;
    }
    const t1=(low-start)/delta,t2=(high-start)/delta;
    front=Math.max(front,Math.min(t1,t2));
    back=Math.min(back,Math.max(t1,t2));
    if(front>back)return false;
  }
  return true;
}
const boxCorners=box=>[box.left-.7,box.right+.7].flatMap(x=>[box.front+.7,box.back-.7].map(z=>({x,z})));
const siteBox=({x,z,halfX,halfZ})=>({left:x-halfX,right:x+halfX,back:z-halfZ,front:z+halfZ});
const structureBoxes=sites.map(siteBox),nurseryBox=siteBox(nurserySite);
const pensWithUpgrades=[[coop,coopBuilt],[duckYard,duckYardBuilt],[gooseYard,gooseYardBuilt]].map(([site,built])=>{
  const wider={...site,x:site.x-1.3,halfX:site.halfX+1.3};
  return {site,built,wider,box:siteBox(site),wideBox:siteBox(wider)};
});
function aroundBox(actor,target,box){
  if(!crossesBox(actor,target,box))return target;
  const corners=boxCorners(box);
  const starts=corners.filter(c=>dist(actor,c)>.28&&!crossesBox(actor,c,box));
  const exits=corners.filter(c=>!crossesBox(c,target,box));
  let best=Infinity,waypoint=target;
  for(const start of starts)for(const exit of exits){
    const cost=dist(actor,start)+Math.abs(start.x-exit.x)+Math.abs(start.z-exit.z)+dist(exit,target);
    if(cost<best){best=cost;waypoint=start;}
  }
  return waypoint;
}
function aroundPen(actor,target,game){
  if(inside(actor.x,actor.z,game)||inside(target.x,target.z,game))return target;
  return aroundBox(actor,target,penBounds(game));
}
function crossingBridge(actor,target,game){
  if((actor.x<river(actor.z))===(target.x<river(target.z)))return null;
  const bridges=[4.4];
  if(projectDone(game,'bridge'))bridges.push(-8.5);
  if(landOpen(game,'pines'))bridges.push(32.4);
  const cost=z=>Math.abs(actor.z-z)*1.08+Math.abs(target.z-z);
  return bridges.reduce((a,b)=>cost(a)<=cost(b)?a:b);
}
function bridgeQueue(game,flock,directives){
  const groups=new Map(),waiting=new Map();
  for(const s of flock){
    const previous=s.bridgeLeading;
    s.bridgeLeading=null;
    const target=directives.get(s.id)?.target||(s.guided||game.runningIn?s.rally||restInPen(game,s.id):s.mood?game.player:null);
    if(!target)continue;
    let z=crossingBridge(s,target,game);
    if(z===null&&previous!=null&&Math.abs(s.x-river(s.z))<2.35)z=previous;
    if(z===null)continue;
    const x=river(z),score=Math.hypot(s.x-x,s.z-z);
    if(score>8.8)continue;
    if(!groups.has(z))groups.set(z,[]);
    groups.get(z).push({s,score:score-(previous===z?5:0),west:s.x<river(s.z),x});
  }
  for(const [z,group] of groups){
    group.sort((a,b)=>a.score-b.score||a.s.id-b.s.id);
    group[0].s.bridgeLeading=z;
    for(const {s,west,x} of group.slice(1)){
      const lane=s.z-z,bank=(s.x-x)*(west?-1:1);
      waiting.set(s,Math.abs(lane)<3.75&&bank<5.65?
        {x:x+(west?-5.8:5.8),z:z+(lane<0?-3.9:3.9)}:s);
    }
  }
  return waiting;
}
function routePastPen(actor,target,game){
  const z=crossingBridge(actor,target,game);
  if(z!==null){
    const onWest=actor.x<river(actor.z),offset=Math.abs(actor.z-z);
    const align=offset>1.25||offset>.55&&Math.abs(actor.x-river(actor.z))>1.8;
    const approachZ=align?actor.z+clamp(z-actor.z,-2.6,2.6):z;
    const bank=(onWest?-1:1)*(align?2.8:-2.6);
    return aroundPen(actor,{x:river(approachZ)+bank,z:approachZ},game);
  }
  if(inside(actor.x,actor.z,game)!==inside(target.x,target.z,game)){
    const inPen=inside(actor.x,actor.z,game),gate=gateFor(game,actor);
    if(Math.abs(actor.x-gate.x)>1.2 || Math.abs(actor.z-gate.z)>1.55)return aroundPen(actor,{x:gate.x,z:gate.z+(inPen?-1.1:1.1)},game);
    return {x:gate.x,z:gate.z+(inPen?1.6:-1.6)};
  }
  return aroundPen(actor,target,game);
}
function route(actor,target,game){
  let waypoint=routePastPen(actor,target,game);
  for(const box of structureBoxes)waypoint=aroundBox(actor,waypoint,box);
  for(const pen of pensWithUpgrades)if(pen.built(game))waypoint=aroundBox(actor,waypoint,largeFarmBuilt(game)?pen.wideBox:pen.box);
  return nurseryBuilt(game)?aroundBox(actor,waypoint,nurseryBox):waypoint;
}
function workerNavigation(game,pace){
  return {
    move(actor,target,speed,dt,range){
      if(dist(actor,target)<=range)return true;
      const v=steer(actor,route(actor,target,game),speed*pace);
      actor.heading=Math.atan2(v.x,v.z);
      walk(actor,v.x*dt,v.z*dt,game);
      return dist(actor,target)<=range;
    },
    plot:index=>pastureOpen(game,index)?grazingPlots[index]:null,
    hasGrass:index=>hasGrass(game,index),
    atPasture:(s,index)=>onGrass(s,grazingPlots[index]),
    water:id=>ranchWaterPoints(game).find(point=>point.id===id&&!point.pen&&waterOpen(game,point)),
    waterFor:group=>group.filter(s=>s.thirst>=autoWaterThirst).sort((a,b)=>b.thirst-a.thirst)
      .map(s=>nearbyWater(game,s)).find(Boolean),
  };
}
export function sendDog(game,x,z,skill){
  if(!game.dogOwned || !skill || skill>game.dog || dogOnDuty(game) || game.seconds<(game.pup.readyAt||0))return false;
  clearDogLeisure(game.pup);
  game.pup.command={x,z,skill,seconds:[0,13,18,25][skill], marked:[]};
  return true;
}
// Mark the far side of a straggler. Walking there still uses normal navigation.
export function herdingStep(game){
  if(game.rank!==1||game.reward)return null;
  const gate={x:pen.gate,z:pen.front};
  const sheep=game.sheep.filter(s=>!s.home&&!s.guided&&!s.missing)
    .sort((a,b)=>dist(b,gate)-dist(a,gate))[0];
  if(!sheep)return null;
  for(const reach of [1.85,1.25,.7]){
    const away=steer(gate,sheep,reach);
    const x=sheep.x+away.x,z=sheep.z+away.z;
    if(!blocked(sheep,x,z,game))return {x,z};
  }
  return {x:sheep.x,z:sheep.z};
}
export function step(game,dt,direction={x:0,z:0}){
  const {player,pup,sheep}=game;
  const needsTime=dt*.80;
  const points=ranchWaterPoints(game);
  game.seconds+=dt;
  advanceRanchClock(game,dt);
  advanceWildGrowth(game,dt,pastureDrought(game));
  checkNightWolf(game);
  if(checkGooseNight(game))recordDiary(game,'林缘响起鹅鸣，围栏外有动静');
  const e=game.event;
  if(e?.type==='wolf'&&!e.guard&&!e.lit&&game.seconds-e.at>65&&activeAdultsOutside(game)){
    game.event=null;
    if(!makeEvent(game,'missing',true))game.event=e;
  }
  const pace=weather[currentWeather(game)].pace,hydrationRate=thirstRate(game);
  if(direction.x||direction.z){player.target=null;game.herdPlot=null;game.waterStop=null;}
  else if(player.target){
    if(dist(player,player.target)<.35)player.target=null;
    else direction=steer(player,route(player,player.target,game),1);
  }
  const speed=5.8*pace;
  if(direction.x||direction.z){
    player.heading=Math.atan2(direction.x,direction.z);
    walk(player,direction.x*speed*dt,direction.z*speed*dt,game);
  }
  const walking=!!(direction.x||direction.z);
  const workers=game.farm.workers;
  const nav=workers.pasture||workers.farm||workers.poultry?workerNavigation(game,pace):null;
  if(nav)stepWorkers(game,nav,dt,note=>recordDiary(game,note));
  const visible=sheep.filter(s=>!s.missing);
  const active=visible.filter(s=>!s.home);
  const starts=visible.map(s=>({x:s.x,z:s.z}));
  const claims=new Map(visible.filter(s=>s.waterSeat).map(s=>[s.waterSeat,s.id]));
  let dogTarget=dogWatching(game)?dogWatchTarget(game):pup.trail||{x:player.x-.9,z:player.z+.72};
  if(game.dogOwned&&pup.foraging){
    const job=pup.foraging;
    const plot=mushroomPlots.find(place=>place.id===job.id);
    if(!plot||!mushroomsRipe(game,plot))pup.foraging=null;
    else if(job.returning){
      if(dist(pup,player)<1.65){
        delete game.mushroomPatches[plot.id];
        game.mushrooms+=plot.yield;
        pup.foraging=null;
        recordDiary(game,'麦芽从'+plot.name+'带回 '+plot.yield+' 朵蘑菇');
      }else dogTarget=player;
    }else{
      dogTarget=plot;
      if(dist(pup,plot)<.72){
        job.pickAt??=game.seconds+1.35;
        if(game.seconds>=job.pickAt)job.returning=true;
      }
    }
  }
  if(game.dogOwned&&!dogOnDuty(game)){
    const fetch=pup.fetch,age=fetch?game.seconds-fetch.start:0;
    if(fetch&&age>24)pup.fetch=null;
    else if(fetch){
      if(!fetch.returning&&age>=.45&&dist(pup,fetch)<.85)fetch.returning=true;
      if(fetch.returning&&dist(pup,player)<1.65){
        if(pup.playedDay!==game.day){pup.playedDay=game.day;pup.bond=Math.min(100,pup.bond+4);}
        pup.fetch=null;pup.affection='pet';pup.affectionUntil=game.seconds+1.4;
      }else dogTarget=fetch.returning?player:fetch;
    }else if(pup.waiting||game.seconds<(pup.affectionUntil||0))dogTarget=pup;
  }
  if(game.dogOwned&&pup.command){
    const c=pup.command;
    c.seconds-=dt;
    const nearby=active.filter(s=>!staffHasSheep(game,s)&&dist(s,c)<10).sort((a,b)=>dist(a,c)-dist(b,c));
    const target=nearby[0];
    if(target && c.seconds>0 && !c.marked.length){
      const skill=c.skill;
      const away=steer({x:pen.gate,z:pen.front},target,2);
      dogTarget=skill===2?{x:target.x,z:target.z}:{x:target.x+away.x,z:target.z+away.z};
      if(dist(target,pup)<(skill===2?6:3.8)){
        const group=nearby.filter(s=>dist(s,target)<[0,4,7,5][skill]).slice(0,skill===3?4:undefined);
        for(const s of group){
          s.guided=skill===2?9:20;
          s.guidedBy=skill;
          s.rally=skill===2?{x:c.x,z:c.z}:null;
          c.marked.push(s.id);
        }
        if(skill===2)game.task.gathered=Math.max(game.task.gathered,group.length);
      }
    }else{
      pup.command=null;
      pup.readyAt=game.seconds+(c.marked.length?[0,12,18,22][c.skill]*(1-(pup.bond||0)*.002):2);
    }
  }
  if(game.dogOwned&&dist(pup,dogTarget)>.72){
    const patrolPace=game.nightWatch?.patrol&&Math.abs(pup.z-dogTarget.z)<2?3.65:6.5;
    const v=steer(pup,route(pup,dogTarget,game),patrolPace*pace);
    pup.heading=Math.atan2(v.x,v.z);
    walk(pup,v.x*dt,v.z*dt,game);
  }
  const directives=new Map();
  if(workerWorking(game.farm.workers.pasture)){
    for(const s of visible){
      const order=workerSheepDirective(game,s,nav);
      if(order)directives.set(s.id,order);
    }
  }
  const crossingWait=bridgeQueue(game,active,directives);
  for(const s of visible){
    s.hunger=clamp(s.hunger+needsTime*(s.home?.09:.29),0,100);
    s.thirst=clamp(s.thirst+needsTime*(s.home?.085:.22)*hydrationRate,0,100);
    if(game.runningIn && !s.home)s.guided=15;
    s.mood=Math.max(0,s.mood-dt);
    s.guided=Math.max(0,(s.guided||0)-dt);
    if(game.rank===1&&!s.home&&!s.guided){
      const distance=dist(s,player);
      const towardGate=steer(s,{x:pen.gate,z:pen.front},1);
      const alignment=(s.x-player.x)*towardGate.x+(s.z-player.z)*towardGate.z;
      const inQueue=s.x>pen.left&&s.x<pen.right&&s.z>=pen.front&&s.z<pen.front+2.65;
      // In the tutorial, approaching from behind teaches the flock which gate to use.
      if(inQueue&&player.z>s.z+.65&&distance<4.3||
          distance<3.25&&alignment>distance*.56&&(walking||player.motion))s.guided=18;
    }
    const order=directives.get(s.id);
    if(order){
      s.mood=0;s.guided=0;s.rally=null;
      if(order.target){
        s.pasturing=null;s.grazing=false;s.wildGrazing=false;s.drinking=false;
        if(claims.get(s.waterSeat)===s.id)claims.delete(s.waterSeat);
        s.waterSeat=null;s.waterApproach=null;s.waterDepart=null;
      }
    }
    const waterTarget=order?.target||order?.graze?null:drink(game,s,dt,walking,points,claims,order?.water);
    const browse=waterTarget||s.drinking||order?.target||order?.water?null:graze(game,s,dt,walking,order?.graze);
    const stop=s.drinking||s.grazing,bridgeWait=stop?null:crossingWait.get(s),needsTarget=waterTarget||browse||bridgeWait;
    const rest=restInPen(game,s.id);
    const aim = stop||needsTarget?null:s.home ? rest
      : s.guided ? route(s,s.rally||rest,game) : s.mood ? route(s,player,game) : null;
    let v=stop?{x:0,z:0}:aim ? steer(s,aim, s.home?Math.min(2,dist(s,aim)*1.5):s.guided?(s.rally?Math.min(3.8,dist(s,s.rally)*2):3.8):dist(s,player)>2.1?3.7:0) : {x:Math.sin(s.id*2.36+game.seconds*.38)*.29,z:Math.cos(s.id*1.29+game.seconds*.36)*.29};
    if(needsTarget)v=steer(s,route(s,needsTarget,game),waterTarget?3.2:2.2);
    if(order?.target&&!bridgeWait){
      const distance=dist(s,order.target);
      v=steer(s,route(s,order.target,game),Math.min(3.95,Math.max(0,(distance-(order.leaving?.58:0))*2.5)));
    }else if(order?.water&&!waterTarget&&!stop)v={x:0,z:0};
    const push=dist(s,player);
    if(!order&&!needsTarget && !s.home && !stop && !s.mood && !s.guided && push<4.3){
      const force=steer(player,s,(4.3-push)*1.35);
      v.x+=force.x;v.z+=force.z;
    }
    if(!s.home&&!stop){
      for(const neighbor of active){
        const d=dist(s,neighbor);
        if(d>.05 && d<1.55){
          const force=steer(neighbor,s,(1.55-d)*(waterTarget?1.05:2.45));
          v.x+=force.x;v.z+=force.z;
        }
      }
      // Align queued sheep with the open gate. Entering the pen is the only way to count.
      const gate=gateFor(game,s);
      if((aim&&!order||order?.target&&!order.leaving)&&Math.abs(s.x-gate.x)<1.48&&Math.abs(s.z-gate.z)<1.7){
        v.x+=(gate.x-s.x)*1.8;
        if(s.guided||order?.target||player.z<gate.z)v.z=Math.min(v.z,-2.8);
      }
    }
    s.vx+=(v.x*pace-s.vx)*Math.min(1,dt*5);s.vz+=(v.z*pace-s.vz)*Math.min(1,dt*5);
    const oldX=s.x,oldZ=s.z;
    walk(s,s.vx*dt,s.vz*dt,game);
    if(Math.hypot(s.x-oldX,s.z-oldZ)>.007)s.heading=Math.atan2(s.x-oldX,s.z-oldZ);
    if(s.home&&order?.leaving&&!inside(s.x,s.z,game)){s.home=false;game.reward=false;}
    if(!s.home&&inside(s.x,s.z,game)){
      s.home=true;s.guided=0;s.mood=0;
      if(game.event?.type==='missing' && game.event.sheep===s.id){game.task.found=true;recordDiary(game,'找回了'+s.name);if(game.event.afterWolf)game.task.wolf=true;game.event=null;game.pup.trail=null;}
      recordFlockCare(game,s,'home');
      if(s.guidedBy===1)game.task.driven=true;
      if(s.guidedBy===3)game.task.escorted=true;
    }
  }
  if(game.enclosure.group.length&&game.enclosure.group.every(id=>sheep.find(s=>s.id===id)?.home)){
    game.enclosure.group=[];
    game.enclosure.roundups++;
    recordDiary(game,'完成一次分批归圈');
  }
  separateSheep(game,visible,5);
  for(const [i,s] of visible.entries())s.strideSpeed=dt>0?Math.min(5.5,dist(s,starts[i])/dt):0;
  if(!game.reward && sheep.every(s=>s.home)){
    game.reward=true;game.runningIn=false;game.task.home=true;game.enclosure.returned=true;
    game.coins+=game.day===1?45:0;
    return true;
  }
  return false;
}

