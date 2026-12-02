import {coopBuilt,coopCapacity,henCount,payPoultryConstruction} from './chickens.mjs?v=0.6.5';
import {duckYardBuilt,duckCapacity,duckCount,pondReady} from './ducks.mjs?v=0.6.5';
import {gooseYardBuilt,gooseYardUnlocked,gooseCapacity,gooseCount} from './geese.mjs?v=0.6.5';
import {nearShop} from './farming.mjs?v=0.6.5';

export const nurserySite={name:'松林孵化间',x:13,z:47.2,halfX:2.55,halfZ:2.15,door:{x:13,z:44.2},cost:380};
export const nurseryCapacity=2;
export const poultrySpecies={
  chicken:{name:'鸡',starter:henCount,capacity:coopCapacity,built:coopBuilt,hatch:2,young:2,price:24,parent:'谷家鸡群',
    cared:game=>game.chickens.fed&&game.chickens.watered&&game.chickens.bedding<3},
  duck:{name:'鸭',starter:duckCount,capacity:duckCapacity,built:duckYardBuilt,hatch:3,young:3,price:32,parent:'溪边鸭群',
    cared:game=>game.ducks.fed&&pondReady(game)},
  goose:{name:'鹅',starter:gooseCount,capacity:gooseCapacity,built:gooseYardBuilt,hatch:4,young:4,price:40,parent:'林西鹅群',
    cared:game=>game.geese.fed&&game.geese.watered},
};
export const nurseryUnlocked=game=>Boolean(gooseYardUnlocked(game)&&gooseYardBuilt(game)&&game.geese.orderDone);
export const nurseryBuilt=game=>Boolean(game.nursery?.built);
export const nearNursery=game=>Math.hypot(game.player.x-nurserySite.door.x,game.player.z-nurserySite.door.z)<=4;
export const birdsIn= (game,stage)=>game.nursery?.birds.filter(bird=>bird.stage===stage)??[];
export const nurseryUsed=game=>birdsIn(game,'egg').length+birdsIn(game,'chick').length;
export const birdsOf=(game,kind)=>game.nursery?.birds.filter(bird=>bird.kind===kind)??[];
export const flockCapacity=(game,kind)=>game.largeFarm?.built?8:poultrySpecies[kind].capacity;
export const flockUsed=(game,kind)=>poultrySpecies[kind].starter+birdsOf(game,kind).length;
export const flockAdults=(game,kind)=>poultrySpecies[kind].starter+birdsOf(game,kind).filter(bird=>bird.stage==='adult').length;
export const settledBirds=(game,kind)=>birdsOf(game,kind).filter(bird=>bird.stage==='young'||bird.stage==='adult');
export const flockPresent=(game,kind)=>poultrySpecies[kind].starter+settledBirds(game,kind).length;
export const flockFeedCost=(game,kind)=>Math.ceil(flockPresent(game,kind)/2);

export function initializeNursery(game){
  game.nursery??={built:false,deposit:0,eggs:{chicken:0,duck:0,goose:0},birds:[],nextId:1};
}
export function buildNursery(game,installment=false){
  const nursery=game.nursery;
  if(!nurseryUnlocked(game)||!payPoultryConstruction(game,nursery,nurserySite.cost,installment))return false;
  if(nursery.built)game.chickens.feed+=2;
  return true;
}
export function buyFertileEgg(game,kind){
  const species=Object.hasOwn(poultrySpecies,kind)&&poultrySpecies[kind];
  if(!nurseryBuilt(game)||!species||!species.built(game)||!nearShop(game)||game.coins<species.price)return false;
  game.coins-=species.price;
  game.nursery.eggs[kind]++;
  return true;
}
export function placementReason(game,kind){
  const species=Object.hasOwn(poultrySpecies,kind)&&poultrySpecies[kind];
  if(!nurseryBuilt(game)||!species||!species.built(game))return '先完成孵化间和对应禽舍。';
  if(!game.nursery.eggs[kind])return '先到阿棠柜台领取这种受精蛋。';
  if(flockUsed(game,kind)>=flockCapacity(game,kind))return '对应禽栏已满。';
  if(nurseryUsed(game)>=nurseryCapacity)return '两处育幼位都已预留。';
  return '';
}
export function setEgg(game,kind){
  if(!nearNursery(game)||placementReason(game,kind))return false;
  const id=game.nursery.nextId++;
  game.nursery.eggs[kind]--;
  game.nursery.birds.push({id,kind,stage:'egg',progress:0,tendedDay:null,bornDay:null,shade:id%2,
    name:'小'+poultrySpecies[kind].name+' '+id,parents:poultrySpecies[kind].parent});
  return true;
}
export function untendedBirds(game,stage){
  return birdsIn(game,stage).filter(bird=>bird.tendedDay!==game.day);
}
export function tendNursery(game,stage){
  if(!nurseryBuilt(game)||!nearNursery(game)||!['egg','chick'].includes(stage))return false;
  const birds=untendedBirds(game,stage);
  if(!birds.length||stage==='chick'&&!game.chickens.feed)return false;
  if(stage==='chick')game.chickens.feed--;
  for(const bird of birds)bird.tendedDay=game.day;
  return true;
}
export function finishNurseryDay(game,speciesCare,record){
  if(!nurseryBuilt(game))return;
  for(const bird of game.nursery.birds){
    const species=poultrySpecies[bird.kind];
    if(bird.stage==='adult'||(bird.stage==='young'?!speciesCare[bird.kind]:bird.tendedDay!==game.day))continue;
    bird.progress++;
    const target=bird.stage==='egg'?species.hatch:bird.stage==='chick'?species.young:3;
    if(bird.progress<target)continue;
    bird.progress=0;
    if(bird.stage==='egg'){
      bird.stage='chick';bird.bornDay=game.day+1;
      record(bird.name+'将在清晨破壳，继续占用已预留的栏位。');
    }else if(bird.stage==='chick'){
      bird.stage='young';
      record(bird.name+'长到青年，已入住'+species.name+'栏并腾出育幼位。');
    }else{
      bird.stage='adult';
      record(bird.name+'已成年，加入产蛋禽群。');
    }
  }
}
