export const mainGate={x:14.5,z:-3,opening:2.4};
export const sideGate={x:9.4,z:-3,opening:1.45};
const base={left:8,right:22,back:-12,front:-3,gate:mainGate.x,opening:mainGate.opening};
export const enclosureLayouts=[
  base,
  {...base,left:7.3,back:-15.8},
  {...base,left:7.1,back:-19.4},
  {...base,left:6.4,right:23,back:-22.5},
];
export const enclosureProjects=[
  {name:'侧院',rank:9,cost:120,bonus:2,description:'向北扩展围栏，增加 2 个常住位。'},
  {name:'双院羊圈',rank:11,cost:220,bonus:4,description:'增设第二道圈门、休息区和饮水槽，累计增加 4 个常住位。'},
  {name:'山谷羊圈',rank:12,cost:360,bonus:8,description:'接通北侧围场和夜间清点区，累计增加 8 个常住位。'},
];
export const penBounds=game=>enclosureLayouts[game?.enclosure?.stage||0];
export const capacityBonus=game=>enclosureProjects[(game?.enclosure?.stage||0)-1]?.bonus??0;
export function initializeEnclosure(game){
  game.enclosure??={stage:0,pending:0,secondOpen:true,roundups:0,group:[],returned:Boolean(game.task?.home||game.reward||game.rank>=2)};
}
export function insidePen(x,z,game){
  const p=penBounds(game);
  return x>p.left&&x<p.right&&z>p.back&&z<p.front;
}
export const openPenGates=game=>game?.enclosure?.stage>=2&&game.enclosure.secondOpen?[mainGate,sideGate]:[mainGate];
export const gateFor=(game,actor)=>openPenGates(game).reduce((a,b)=>
  Math.abs(actor.x-a.x)<=Math.abs(actor.x-b.x)?a:b);
export function restInPen(game,id){
  const p=penBounds(game);
  if(!game.enclosure?.stage)return {x:10.4+(id%4)*3.1,z:-8.9+(Math.floor(id/4)%3)*2};
  return {x:p.left+1.95+(id%5)*(p.right-p.left-3.9)/4,z:p.back+2.4+(Math.floor(id/5)%4)*(p.front-p.back-5.6)/3};
}
export function expansionReason(game,stage,{waterCount=0,pastureCount=0}={}){
  const project=enclosureProjects[stage-1],current=game.enclosure.stage;
  if(!project)return '请选择扩建阶段。';
  if(stage<=current)return '已完工。';
  if(game.enclosure.pending)return '羊圈正在施工，明早启用。';
  if(stage!==current+1)return '先完工上一期。';
  if(game.rank<project.rank||stage===3&&!game.free)return stage===3?'通过牧场年检后开放。':'牧场达到 '+project.rank+' 级后开放。';
  if(stage===1&&(!game.built.shelter||!game.built.nursery||!game.enclosure.returned))return '先建遮雨棚和待产间，并完整归圈一次。';
  if(stage===2&&(!game.built.warm||game.enclosure.roundups<2))return '先建暖草羊舍，并完成两次分批归圈（'+Math.min(2,game.enclosure.roundups)+' / 2）。';
  if(stage===3&&(pastureCount<2||!waterCount))return '准备至少两片开放草场和一处可用饮水点。';
  if(game.coins<project.cost)return '需要 '+project.cost+' 金币。';
  return '';
}
export function startExpansion(game,stage,conditions){
  const reason=expansionReason(game,stage,conditions);
  if(reason)return reason;
  game.coins-=enclosureProjects[stage-1].cost;
  game.enclosure.pending=stage;
  return '';
}
export function finishExpansion(game){
  if(!game.enclosure.pending)return '';
  game.enclosure.stage=game.enclosure.pending;
  game.enclosure.pending=0;
  game.enclosure.secondOpen=true;
  return enclosureProjects[game.enclosure.stage-1].name+'已完工';
}
export function toggleSideGate(game){
  if(game.enclosure.stage<2)return '双院羊圈完工后可使用第二道圈门。';
  const occupied=[game.player,game.dogOwned?game.pup:null,...game.sheep,...Object.values(game.farm.workers)].filter(Boolean)
    .some(actor=>Math.abs(actor.x-sideGate.x)<sideGate.opening+.55&&Math.abs(actor.z-sideGate.z)<.92);
  if(game.enclosure.secondOpen&&occupied)return '第二道门口有人或羊，等他们通过再关闭。';
  game.enclosure.secondOpen=!game.enclosure.secondOpen;
  return '';
}
