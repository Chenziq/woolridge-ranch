import {coop,coopBuilt,careForChickens} from './chickens.mjs?v=0.6.6';
import {duckYard,duckYardBuilt,careForDucks} from './ducks.mjs?v=0.6.6';
import {gooseYard,gooseYardBuilt,careForGeese} from './geese.mjs?v=0.6.6';
import {flockFeedCost,nurseryBuilt} from './nursery.mjs?v=0.6.6';
import {duskStart} from './daylight.mjs';
import {shop,cropAccess,farmPlot,farmAccess,fieldCost,fieldActionReason,performFieldAction,isRipe} from './farming.mjs?v=0.6.6';
import {restInPen} from './enclosure.mjs';

export const jobs={pasture:{name:'放牧帮工',wage:12},farm:{name:'农事帮工',wage:10},poultry:{name:'禽务帮工',wage:12}};
export const workerTasks={care:'按田况照料',till:'开垦',sow:'播种与浇水',water:'浇水',harvest:'收获'};
export const poultryTasks={feed:'喂禽粮',water:'添水',collect:'捡蛋',roundup:'黄昏清点'};
export const poultryYards={
  chicken:{site:coop,built:coopBuilt,care:careForChickens,state:'chickens'},
  duck:{site:duckYard,built:duckYardBuilt,care:careForDucks,state:'ducks'},
  goose:{site:gooseYard,built:gooseYardBuilt,care:careForGeese,state:'geese'}
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const atShop=()=>({x:shop.door.x,z:shop.door.z,heading:0});
export const workerLimit=game=>game.rank>=9?2:1;
export const longContracts=game=>game.rank>=11&&game.farm.pastureJobDone&&game.farm.farmJobDone;
export const workerWorking=w=>Boolean(w?.targetField||w&&['gather','pasture','graze','water','drink','return','poultryTravel','poultryDusk'].includes(w.phase));
export const todayShifts=game=>Object.values(game.farm.workers).filter(w=>w.start<=game.day&&w.end>=game.day&&w.plan);
export const outstandingShifts=game=>todayShifts(game).filter(w=>workerWorking(w)||w.phase==='scheduled');
export const workerEligibleSheep=s=>!s.missing&&!s.pregnancy&&s.age>=3;
export const workersPresent=game=>Object.values(game.farm.workers).filter(w=>w.paid===game.day);
function shiftUse(game){
  if(game.farm.shiftUse?.day!==game.day)game.farm.shiftUse={day:game.day,herded:false,fields:[]};
  return game.farm.shiftUse;
}
export const pastureShiftFinished=game=>game.farm.shiftUse?.day===game.day&&game.farm.shiftUse.herded;

export function roleReason(game,role){
  if(!Object.hasOwn(jobs,role))return '请选择工人岗位。';
  if(role==='poultry')return nurseryBuilt(game)?'':'先建成松林孵化间。';
  if(role==='pasture'){
    if(game.rank<7)return '牧场达到 7 级后可雇放牧帮工。';
    if(!game.farm.bookedPasture)return '先亲自安排一次放牧地。';
  }else{
    if(game.rank<8)return '牧场达到 8 级后可雇农事帮工。';
    if(Object.values(game.farm.manualHarvests).filter(Boolean).length<2)return '先亲手收获两种作物。';
  }
  return '';
}
export function hireWorker(game,role,start,days){
  const reason=roleReason(game,role);
  if(reason)return reason;
  const {workers}=game.farm;
  if(workers[role])return '这个岗位已经有人。';
  if(Object.keys(workers).length>=workerLimit(game))return '当前雇工名额已满。';
  if(!Number.isInteger(start)||start<game.day||start>game.day+1)return '请选择今天或明天报到。';
  if(role==='poultry'&&start===game.day&&shiftUse(game).poultryPaid)return '禽务帮工今天已报到，可安排明天开始的新合同。';
  if(role==='pasture'&&start===game.day&&pastureShiftFinished(game))return '今天已完成一支羊群，可安排明天报到。';
  if(days!==1&&!(days===3&&longContracts(game)))return '目前仅开放单日合同。';
  workers[role]={role,start,end:start+days-1,paid:0,phase:'idle',reason:'',plan:null,...atShop()};
  return '';
}
export function takeoverWorker(game,role,remove=false){
  const worker=game.farm.workers[role];
  if(!worker)return false;
  worker.plan=null;
  worker.phase='idle';
  worker.reason='';
  worker.targetField=null;
  worker.followers=[];
  worker.workSince=null;
  worker.travelSince=null;
  worker.waterPoint=null;
  worker.poultryPass=null;
  if(remove)delete game.farm.workers[role];
  return true;
}
export function switchWorkerRole(game,role){
  const reason=roleReason(game,role);
  if(reason)return reason;
  const {workers}=game.farm;
  if(workers[role])return '该岗位已经有人。';
  const worker=Object.values(workers)[0];
  if(!worker||workerWorking(worker)||worker.paid===game.day)return '只能改派今天尚未报到的工人。';
  if(role==='poultry'&&worker.start<=game.day&&shiftUse(game).poultryPaid)return '禽务帮工今天已报到，可安排明天开始的新合同。';
  takeoverWorker(game,worker.role,true);
  worker.role=role;
  workers[role]=worker;
  return '';
}
export function assignWorker(game,role,plan){
  const worker=game.farm.workers[role];
  if(!worker)return '请先在商店签订合同。';
  if(workerWorking(worker))return '工人正在工作，请先接手。';
  if(role==='pasture'){
    if(pastureShiftFinished(game)&&worker.start<=game.day)return '今天已完成一支羊群，明天可以再安排。';
    const ids=Array.isArray(plan.ids)?[...new Set(plan.ids)]:[];
    if(ids.length<1||ids.length>4||ids.some(id=>!game.sheep.some(s=>s.id===id&&workerEligibleSheep(s))))return '请选择 1–4 只可出牧的羊。';
    if(!Number.isInteger(plan.plot)||plan.plot<0)return '请选择一片草场。';
    worker.plan={ids,plot:plan.plot,water:plan.water||null,at:plan.later?18:0};
  }else if(role==='poultry'){
    const yards=Array.isArray(plan.yards)?[...new Set(plan.yards)]:[];
    const tasks=Array.isArray(plan.tasks)?[...new Set(plan.tasks)]:[];
    const reserve=plan.reserve;
    if(!yards.length||yards.some(id=>!Object.hasOwn(poultryYards,id)||!poultryYards[id].built(game)))return '请选择已开放的禽栏。';
    if(!tasks.length||tasks.some(id=>!Object.hasOwn(poultryTasks,id)))return '请选择至少一项禽务。';
    if(!Number.isInteger(reserve)||reserve<0||reserve>99)return '禽粮保留量须为 0–99 份。';
    worker.plan={yards,tasks,reserve,at:plan.later?18:0};
    worker.poultryPass=null;worker.poultryShort=[];
  }else{
    if(!Object.hasOwn(workerTasks,plan.action))return '请选择一种农事。';
    const fields=Array.isArray(plan.fields)?[...new Set(plan.fields)]:[];
    const reason=fields.some(id=>!farmPlot(id)||farmAccess(game,farmPlot(id)));
    if(!fields.length||fields.length>(longContracts(game)?2:1)||reason)return '请选择当前可排班的农田。';
    if(['sow','care'].includes(plan.action)){
      const error=cropAccess(game,plan.crop);
      if(error)return error;
    }
    worker.plan={fields,crop:plan.crop,action:plan.action,at:plan.later?18:0};
  }
  worker.phase='scheduled';
  worker.reason='';
  worker.queue=null;
  worker.safety=false;
  worker.workSince=null;
  worker.travelSince=null;
  worker.waterPoint=null;
  return '';
}

export function nextWorkerDay(game){
  shiftUse(game);
  for(const worker of Object.values(game.farm.workers)){
    if(worker.end<game.day){delete game.farm.workers[worker.role];continue;}
    Object.assign(worker,atShop(),{phase:worker.plan?'scheduled':'idle',reason:'',waterPoint:null,targetField:null,
      queue:null,followers:[],safety:false,workSince:null,travelSince:null,poultryPass:null,poultryShort:[]});
  }
}

const groupFor=(game,w)=>game.sheep.filter(s=>w.plan?.ids.includes(s.id)&&workerEligibleSheep(s));
function hold(worker,reason,{finish=false}={}){
  worker.phase=finish?'done':'blocked';
  worker.reason=reason;
  worker.targetField=null;
  worker.followers=[];
}
function clockIn(game,w,record){
  if(w.paid===game.day)return true;
  const job=jobs[w.role];
  if(game.coins<job.wage){hold(w,'余额不足，需要 '+job.wage+' 金币。');return false;}
  game.coins-=job.wage;
  w.paid=game.day;
  if(w.role==='poultry')shiftUse(game).poultryPaid=true;
  record(job.name+'报到，支出 '+job.wage+' 金币');
  return true;
}
function farmAction(game,w,id){
  const field=game.farm.fields[id],{action,crop}=w.plan;
  const task=action==='care'?(!field?'till':!field.crop?'sow':isRipe(field)?'harvest':'water'):action;
  const error=fieldActionReason(game,id,task,crop,w);
  return {task,error};
}
function chooseFarmField(game,w,record){
  w.queue??=[...w.plan.fields];
  const {fields}=shiftUse(game);
  let lastReason='';
  for(const id of w.queue){
    const {task,error}=farmAction(game,w,id);
    if(error){lastReason=error;continue;}
    if(!fields.includes(id)&&fields.length>=2){lastReason='今日已处理两块田。';continue;}
    const required=(w.paid===game.day?0:jobs[w.role].wage)+(task==='till'?fieldCost(game,farmPlot(id)):0);
    if(game.coins<required){lastReason='此项工作需要 '+required+' 金币，包含尚未支付的工资和开垦费。';continue;}
    if(!clockIn(game,w,record))return;
    w.queue=w.queue.slice(w.queue.indexOf(id)+1);
    w.targetField=id;
    w.phase='field';
    return;
  }
  if(lastReason)hold(w,lastReason);
  else hold(w,'今天的农事已完成。',{finish:true});
}
function stepFarm(game,w,nav,dt,record){
  if(w.phase==='scheduled'){
    if(w.queue?.length===0){hold(w,'今天的农事已完成。',{finish:true});return;}
    chooseFarmField(game,w,record);
  }
  if(!w.targetField)return;
  const site=farmPlot(w.targetField);
  if(!nav.move(w,site,4.3,dt,.65)){
    if(game.seconds-(w.travelSince??game.seconds)>90)hold(w,'农田路线受阻，请调整任务。');
    w.travelSince??=game.seconds;
    return;
  }
  w.travelSince=null;
  w.phase='working';
  w.workSince??=game.seconds;
  if(game.seconds-w.workSince<1.35)return;
  const {task,error}=farmAction(game,w,site.id);
  w.workSince=null;
  if(error){hold(w,error);return;}
  performFieldAction(game,site.id,task,w.plan.crop,{worker:w,record});
  if(task==='sow'&&!fieldActionReason(game,site.id,'water',null,w))performFieldAction(game,site.id,'water',null,{worker:w});
  if(w.plan.action==='care'&&task==='till'){
    if(!fieldActionReason(game,site.id,'sow',w.plan.crop,w)){
      performFieldAction(game,site.id,'sow',w.plan.crop,{worker:w});
      performFieldAction(game,site.id,'water',null,{worker:w});
    }
  }
  const {fields}=shiftUse(game);
  if(!fields.includes(site.id))fields.push(site.id);
  game.farm.farmJobDone=true;
  w.targetField=null;
  w.phase='scheduled';
  if(!w.queue.length)hold(w,'今天的农事已完成。',{finish:true});
}

function stepPasture(game,w,nav,dt,record){
  const group=groupFor(game,w),plot=nav.plot(w.plan.plot),water=nav.water(w.waterPoint||w.plan.water);
  if(w.phase==='scheduled'){
    if(game.event){hold(w,'牧场有突发事件，处理后再排班。');return;}
    if(pastureShiftFinished(game)){hold(w,'今天已完成一支羊群，明天可以再安排。');return;}
    if(!plot||!nav.hasGrass(w.plan.plot)){hold(w,'草场尚未开放或草量不足。');return;}
    if(w.plan.water&&!water){hold(w,'所选水槽不可用。');return;}
    if(!group.length){hold(w,'没有可以出牧的羊。');return;}
    if(!clockIn(game,w,record))return;
    w.phase='gather';
    w.followers=[];
  }
  if(!workerWorking(w))return;
  if(game.event&&!w.safety){
    w.safety=true;
    w.phase='return';
    w.followers=group.map(s=>s.id);
    w.reason='牧场有突发事件，正在送可归圈的羊回去。';
  }
  if(w.phase==='gather'){
    const remaining=group.filter(s=>!w.followers.includes(s.id)).sort((a,b)=>distance(a,w)-distance(b,w));
    for(const s of remaining)if(distance(s,w)<2.65)w.followers.push(s.id);
    const target=remaining.find(s=>!w.followers.includes(s.id));
    if(target){nav.move(w,target,3.8,dt,1.2);return;}
    w.phase='pasture';
  }
  if(w.phase==='pasture'){
    if(!plot||!nav.hasGrass(w.plan.plot)){
      w.phase='return';w.reason='草量不足，羊群正在返回，可接手换草场。';w.safety=true;
    }else{
      const speed=group.some(s=>distance(s,w)>5)?1.35:3.15;
      const arrived=nav.move(w,plot,speed,dt,.66);
      if(arrived&&group.every(s=>nav.atPasture(s,w.plan.plot))){w.phase='graze';w.since=game.seconds;}
      return;
    }
  }
  if(w.phase==='graze'){
    if(!nav.hasGrass(w.plan.plot)){w.reason='草量不足，羊群正在返回，可接手换草场。';}
    else if(game.seconds-w.since<8&&group.some(s=>s.hunger>12))return;
    const stop=water||nav.waterFor(group);
    w.waterPoint=stop?.id??null;
    w.phase=stop?'water':'return';
    if(stop)return;
  }
  if(w.phase==='water'){
    if(!water)w.phase='return';
    else{
      const speed=group.some(s=>distance(s,w)>5)?1.35:3.15;
      const arrived=nav.move(w,water,speed,dt,.65);
      if(arrived&&group.every(s=>distance(s,water)<4)){w.phase='drink';w.since=game.seconds;}
      return;
    }
  }
  if(w.phase==='drink'){
    if(game.seconds-w.since<34&&group.some(s=>s.thirst>18))return;
    w.phase='return';
  }
  if(w.phase==='return'){
    nav.move(w,restInPen(game,0),4,dt,1.1);
    if(!group.every(s=>s.home))return;
    if(!w.safety&&group.length){
      shiftUse(game).herded=true;
      game.farm.pastureJobDone=true;
      game.enclosure.roundups++;
      record('放牧帮工带 '+group.length+' 只羊回圈');
    }
    hold(w,w.reason||(w.safety?'已送可归圈的羊回去。':'羊群已归圈。'),{finish:true});
  }
}

function stepPoultry(game,w,nav,dt,record){
  const {yards,tasks,reserve}=w.plan;
  if(w.phase==='scheduled'||w.phase==='poultryDusk'){
    const daylight=w.phase==='scheduled'&&tasks.some(task=>task!=='roundup');
    if(!daylight&&game.clockMinutes<duskStart){w.phase='poultryDusk';return;}
    if(!clockIn(game,w,record))return;
    w.poultryPass=daylight?'care':'roundup';
    w.queue=[...yards];
    w.poultryShort??=[];
    w.phase='poultryTravel';
  }
  const kind=w.queue?.[0];
  if(!kind)return;
  const {site,care,state}=poultryYards[kind];
  if(!nav.move(w,site.door,4.5,dt,.8)){
    w.travelSince??=game.seconds;
    if(game.seconds-w.travelSince>90)hold(w,'前往'+site.name+'的路线受阻，请重新排班。');
    return;
  }
  w.travelSince=null;
  const flock=game[state],changes=[];
  const doCare=(task,cost)=>{
    const note=care(game,task,cost,w);
    if(note)changes.push(note);
  };
  if(w.poultryPass==='roundup'){
    if(kind==='goose')doCare('roundup');
    else if(flock.door)doCare('door');
    record('禽务帮工在'+site.name+'完成黄昏清点。'+changes.join(''));
  }else{
    if(tasks.includes('feed')&&!flock.fed){
      const cost=flockFeedCost(game,kind);
      if(game.chickens.feed-cost>=reserve)doCare('feed',cost);
      else{
        w.poultryShort.push(site.name);
        record('禽务帮工暂缓给'+site.name+'喂食，需补充禽粮。');
      }
    }
    for(const task of ['water','collect'])if(tasks.includes(task))doCare(task);
    if(kind==='duck'&&tasks.includes('water')&&flock.dirt>1)changes.push('浅水池还需要清理泥叶。');
    if(changes.length)record('禽务帮工在'+site.name+'照料。'+changes.join(''));
  }
  w.queue.shift();
  if(w.queue.length)return;
  if(w.poultryPass==='care'&&tasks.includes('roundup')){
    w.phase='poultryDusk';
    w.reason=w.poultryShort.length?'等待黄昏 · '+w.poultryShort.join('、')+'缺禽粮。':'日间工作已完成。';
    return;
  }
  hold(w,w.poultryShort.length?w.poultryShort.join('、')+'缺禽粮，可补充后重新排班。':'禽务已完成。',
    {finish:!w.poultryShort.length});
}

export function stepWorkers(game,nav,dt,record){
  for(const w of Object.values(game.farm.workers)){
    if(!w.plan||game.day<w.start||game.day>w.end||['idle','done','blocked'].includes(w.phase))continue;
    if(w.phase==='scheduled'&&game.seconds<w.plan.at)continue;
    if(w.role==='poultry')stepPoultry(game,w,nav,dt,record);
    else if(w.role==='farm')stepFarm(game,w,nav,dt,record);
    else stepPasture(game,w,nav,dt,record);
  }
}

export function workerSheepDirective(game,s,nav){
  const w=game.farm.workers.pasture;
  if(!workerWorking(w)||!w.followers?.includes(s.id)||!workerEligibleSheep(s))return null;
  if(w.phase==='graze')return nav.atPasture(s,w.plan.plot)?{graze:true}:{target:nav.plot(w.plan.plot)};
  if(w.phase==='drink'){
    const water=nav.water(w.waterPoint||w.plan.water);
    return water?{water}:{target:w};
  }
  if(w.phase==='return')return s.home?null:{target:restInPen(game,s.id)};
  const target=w.phase==='pasture'&&distance(w,nav.plot(w.plan.plot))<1?nav.plot(w.plan.plot):w;
  return {target,leaving:true};
}
