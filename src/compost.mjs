export const compostUnlocked=game=>Boolean(game.nursery?.built);
export const compostMaterials=3,compostDays=2;
export function initializeCompost(game){
  game.compost??={litter:0,stock:0,readyDay:null,applied:false};
}
export function collectLitter(game,amount){
  if(compostUnlocked(game))game.compost.litter+=amount;
}
export function startCompost(game){
  if(!compostUnlocked(game)||game.compost.litter<compostMaterials||game.compost.readyDay!==null)return false;
  game.compost.litter-=compostMaterials;
  game.compost.readyDay=game.day+compostDays;
  return true;
}
export function finishCompost(game){
  if(!compostUnlocked(game)||game.compost.readyDay===null||game.day<game.compost.readyDay)return false;
  game.compost.readyDay=null;
  game.compost.stock++;
  return true;
}
