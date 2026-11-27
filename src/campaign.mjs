const work = (id,name,cost,detail) => ({id,name,cost,detail});
export const ranks = [
  {name:'接手木栏',goal:'从远离木栏的一侧靠近羊群，把羊慢慢赶向木栏。靠近围栏后，羊会从门口进圈。'},
  {name:'学会放牧',goal:'在日记里安排放牧地。次日吹口哨，把羊带到安排的草场吃草。'},
  {name:'第一单羊毛',goal:'交付两份羊毛，完成遮雨羊棚。',works:[work('shelter','遮雨羊棚',95,'提高容量至 6，减轻小雨的影响。')]},
  {name:'麦芽到家',goal:'建犬舍、领养麦芽并训练，让它协助至少一只羊回圈。',works:[work('drive','驱赶训练',65,'派麦芽绕到羊群外侧。')]},
  {name:'少了一只羊',goal:'搜寻并带回少掉的羊，整平北桥的桥基。',works:[work('base','北溪桥 · 桥基',35,'平整北面已经损坏的桥基。')]},
  {name:'两岸草地',goal:'修好北桥和轮牧地，轮换一次草场并交付订单。',works:[work('bridge','北溪桥 · 桥面',75,'开放北面第二条过溪路线。'),work('rotate','轮牧草场',105,'开放西岸轮牧，容量升至 8。')]},
  {name:'家谱的第一笔',goal:'建好待产间，训练集合，并确认第一组配对。',works:[work('nursery','待产间',60,'可配对并为第一只羔羊留位。'),work('gather','集合训练',105,'在落点聚集小群羊。')]},
  {name:'牧场有羔羊了',goal:'把一只自家出生的羔羊养到青年，清理果园地。',works:[work('orchardBase','果园 · 清地',40,'清理西岸的果园地。')]},
  {name:'果园与山泉',goal:'完成果园和引水渠，再找回一次西岸走失羊。',works:[work('orchard','果园 · 栽树',85,'增加容量和秋日果园收入。'),work('ditch','水槽 · 引水渠',45,'挖出通向圈侧的水渠。')]},
  {name:'林边有动静',goal:'准备暖草羊舍，清点羊群并完成首次狼来访。',works:[work('warm','暖草羊舍',170,'保持冬季温暖，开放警戒与巡查灯。')]},
  {name:'看好两片坡',goal:'完成三项升级，用麦芽护送至少一只羊。',works:[work('lush','丰草牧场',185,'开放北坡草场，提高草场恢复量，容量升至 12。'),work('escort','护送训练',150,'带最多四只同组羊回圈。'),work('trough','水槽 · 安放石槽',90,'日结恢复 8 点羊群舒适度和 4 点草量。')]},
  {name:'山谷牧场',goal:'提交一份订单，查看青年羊的谱系，完成牧场年检。'},
];
const requires = {bridge:'base',orchard:'orchardBase',trough:'ditch',warm:'shelter',gather:'drive',escort:'gather',lush:'rotate'};
export const profile = game => ranks[game.rank-1];
export const pending = game => (profile(game).works||[]).filter(item=>!game.built[item.id]);
export function construct(game,id) {
  const item=pending(game).find(w=>w.id===id);
  if(!item || (id==='drive'&&!game.dogOwned) || (requires[id] && !game.built[requires[id]]))return false;
  game.built[id]=true;
  if(id==='shelter')game.pen=1;
  if(id==='warm')game.pen=2;
  if(id==='drive')game.dog=1;
  if(id==='gather')game.dog=2;
  if(id==='escort')game.dog=3;
  if(id==='base')game.projects.bridge=1;
  if(id==='bridge')game.projects.bridge=2;
  if(id==='orchardBase')game.projects.orchard=1;
  if(id==='orchard')game.projects.orchard=2;
  if(id==='ditch')game.projects.trough=1;
  if(id==='trough')game.projects.trough=2;
  if(id==='rotate')game.pasture=1;
  if(id==='lush')game.pasture=2;
  return true;
}
const milestone=(id,label,done)=>({id,label,done:Boolean(done)});
function milestones(game){
  const t=game.task;
  const order=milestone('order','交付一份羊毛订单',t.order);
  switch(game.rank){
    case 1:return [milestone('home','让所有羊归圈',t.home),milestone('feed','喂一次基础草料',t.fed)];
    case 2:return [milestone('plan','在日记里安排放牧地',game.lastPlotDay!=null),milestone('day','结束今天，让羊次日出圈',t.days>0),
      milestone('whistle','用口哨召集羊群',t.whistled),milestone('graze','让羊吃到一次草',t.grazed)];
    case 3:return [order];
    case 4:return [milestone('dog','建犬舍并领养麦芽',game.dogOwned),milestone('drive','让麦芽驱赶至少一只羊回圈',t.driven)];
    case 5:case 9:return [milestone('found','找回走失的羊',t.found)];
    case 6:return [milestone('rotate','让羊在新安排的草场吃草',t.rotated),order];
    case 7:return [milestone('pair','确认第一组配对',t.paired)];
    case 8:return [milestone('lamb','把自家羔羊养到青年',game.sheep.some(s=>s.parents&&s.age>=3))];
    case 10:return [milestone('wolf','处理首次狼来访',t.wolf)];
    case 11:return [milestone('escort','让麦芽护送至少一只羊回圈',t.escorted)];
    case 12:return [order,milestone('family','查看青年羊的谱系',t.family),milestone('check','完成设施巡查',t.checked)];
    default:return [];
  }
}
export function chapterChecklist(game){
  return [...milestones(game),...(profile(game).works||[]).map(w=>milestone('build','完成'+w.name,game.built[w.id]))];
}
export const objective=game=>!!profile(game)&&milestones(game).every(item=>item.done);
export const ready = game => !game.free && !game.event && !!objective(game) && !pending(game).length;
