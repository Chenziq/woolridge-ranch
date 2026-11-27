export const patrolSites=[
  {id:'brook-west',name:'溪桥西岸',x:-15,z:5.8},
  {id:'north-east',name:'北溪桥东侧',x:-5.8,z:-10.5},
  {id:'north-west',name:'北溪桥西侧',x:-17,z:-7.1},
];
export const patrolReward=60;
export const patrolRange=2.55;
export const activePatrol=game=>Boolean(game.free&&game.patrol&&game.patrol.cleared.length<patrolSites.length);
export const patrolSitePending=(game,site)=>activePatrol(game)&&!game.patrol.cleared.includes(site.id);
export const nearPatrolSite=(game,site)=>Math.hypot(game.player.x-site.x,game.player.z-site.z)<=patrolRange;

export function startRainPatrol(game){
  if(!game.free||activePatrol(game))return false;
  const seasonStart=game.day-game.seasonDay+1;
  if(game.patrol?.seasonStart===seasonStart)return false;
  game.patrol={seasonStart,cleared:[]};
  return true;
}

export function clearPatrolSite(game,id){
  const site=patrolSites.find(point=>point.id===id);
  if(!site||!patrolSitePending(game,site)||game.event||!nearPatrolSite(game,site))return null;
  game.patrol.cleared.push(id);
  const reward=activePatrol(game)?0:patrolReward;
  game.coins+=reward;
  return {site,reward};
}
