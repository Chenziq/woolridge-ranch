import {annualPineReward,pineAnnualProgress,pineSupplyOffers,pineSupplyUnlocked} from './seasonal-supply.mjs?v=0.6.7';
import {freeEggStock} from './seasonal-stock.mjs';
import * as large from './large-farm.mjs?v=0.6.6';
import * as compost from './compost.mjs';
import * as N from './nursery.mjs?v=0.6.6';
import * as geese from './geese.mjs?v=0.6.6';
import * as ducks from './ducks.mjs?v=0.6.6';
import * as poultry from './chickens.mjs?v=0.6.6';
import * as F from './farming.mjs?v=0.6.6';
import * as W from './workers.mjs?v=0.6.6';
import * as E from './enclosure.mjs';
import {supplyPlan,supplyStages} from './supply.mjs?v=0.6.6';

const fieldNames={till:'开垦',sow:'播种',water:'浇水',harvest:'收获'};
const seasons=['春','夏','秋','冬'];
const option=(id,label)=>'<option value="'+id+'">'+label+'</option>';
const heading=label=>'<h3>'+label+'</h3>';
const button=(label,disabled=false)=>'<button type="submit" class="primary"'+(disabled?' disabled':'')+'>'+label+'</button>';
const fieldReading=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>';
const orderDeadline=offer=>'第 '+offer.through+' 天结束前';

export function fieldStatus(game,plot){
  const field=game.farm.fields[plot.id];
  if(!field)return F.farmAccess(game,plot)?'待解锁':'待开垦';
  if(!field.crop)return '待播种';
  if(F.isRipe(field))return F.crops[field.crop].name+'可收获';
  return F.crops[field.crop].name+' '+field.growth+' / '+F.crops[field.crop].days;
}

export function farmPanel(game,selected,ui){
  const {row,stack,action}=ui;
  if(!selected){
    return '<p>四季农田 · 谷仓作物 '+F.cropStock(game)+' / '+F.cropCapacity(game)+' 份</p>'+
      stack(action('溪谷商店','openShop',{primary:true}),action('雇工排班','openCrew'),...(compost.compostUnlocked(game)?[action('堆肥','openCompost')]:[]))+
      (!game.built.barn?row('农田','牧场 6 级启用谷仓后，领取第一包玉米种子和免费开垦额度。',action('查看谷仓','diaryChapter',{value:2})):
        F.farmPlots.filter(plot=>!plot.largeFarm||large.largeFarmBuilt(game)).map(plot=>row(plot.name,F.farmAccess(game,plot)||fieldStatus(game,plot),action('查看','openField',{value:plot.id}))).join(''))+
      (game.built.barn?row('谷仓库位',F.warehouseReason(game)||'将作物库位扩至 48。',action('扩建 · 140','expandWarehouse',{disabled:!!F.warehouseReason(game)})):'');
  }
  const field=game.farm.fields[selected.id],reason=F.farmAccess(game,selected);
  const header=stack(action('返回农田','openFarm'),action('溪谷商店','openShop'),action('前往田块','walkField',{value:selected.id,disabled:!!reason}));
  const doField=(name,id,primary=false)=>{
    const error=F.fieldActionReason(game,selected.id,id);
    return action(name,'farmField',{value:selected.id+','+id,disabled:!!error,primary});
  };
  if(reason)return header+'<p>'+reason+'</p>';
  if(!field){
    const cost=F.fieldCost(game,selected),error=F.fieldActionReason(game,selected.id,'till');
    return header+row('荒地',error||'开垦后可播种。仓边设有取水桶，浇水免费。',doField(cost?'开垦 · '+cost:'免费开垦','till',true));
  }
  if(!field.crop){
    return header+heading('选择种子')+F.cropEntries.map(([id,crop])=>{
      const error=F.fieldActionReason(game,selected.id,'sow',id);
      return row(crop.name,'库存 '+game.farm.seeds[id]+' 包 · '+crop.days+' 个生长日 · '+crop.seasons.map(i=>seasons[i]).join('、')+(error?' · '+error:''),
        action('播种','farmField',{value:selected.id+',sow,'+id,disabled:!!error,primary:true}));
    }).join('');
  }
  const crop=F.crops[field.crop],ripe=F.isRipe(field);
  const description=ripe?'预计收获 '+(F.harvestQuantity(field))+' 份，采收后入谷仓。':
    field.covered?'首轮教学有育苗罩，可跨季生长。':
      crop.seasons.includes(game.season)?'水分充足时，日结推进 1 个生长日。':'当前季节暂停生长。';
  const status=ripe?F.fieldActionReason(game,selected.id,'harvest'):F.fieldActionReason(game,selected.id,'water');
  return header+heading(crop.name+(ripe?'已成熟':''))+
    '<dl class="farm-readings">'+fieldReading('生长',field.growth+' / '+crop.days+' 天')+
    fieldReading('土壤水分',F.fieldMoisture(game,field)+' / 2')+fieldReading('预计减产',field.loss+' 份')+'</dl>'+
    '<p>'+description+(status?' '+status:'')+'</p>'+stack(ripe?doField('收获入仓','harvest',true):doField('浇水','water',true))+
    (compost.compostUnlocked(game)?row('堆肥',field.composted?'本茬已施肥 · 收成 +1':
      '库存 '+game.compost.stock+' 份 · 播种后每茬限施一次，收成 +1',
      doField(field.composted?'已施堆肥':'施堆肥','compost')):'')+
    '<details class="settings-section"><summary>清理作物</summary><p>清理会失去地里的'+crop.name+'和已投入的种子。</p>'+doField('确认清理','clear')+'</details>';
}

const shopLabels={buy:'买种子',sell:'卖作物',hire:'雇工',supply:'供货计划'};
function tradeForm(mode,id,count,rate,disabled){
  return '<form class="ranch-form trade-form" data-ranch-form="'+mode+'" data-crop="'+id+'" data-unit="'+rate+'">'+
    '<label>数量 <input name="quantity" type="number" min="1" max="'+Math.max(1,count)+'" value="1" required inputmode="numeric"'+(disabled?' disabled':'')+'></label>'+
    '<output aria-live="polite">'+rate+' 金币</output>'+button(mode==='buy'?'购买':'出售',disabled)+'</form>';
}
export function batchFeedPanel(game,{row,stack,action}){
  if(!poultry.coopBuilt(game)||!game.built.mill)return '';
  const corn=F.cropStock(game,'corn'),wheat=F.cropStock(game,'wheat');
  if(!large.largeFarmBuilt(game))return row('加工禽粮','2 玉米 + 1 小麦 → 4 份禽粮',
    action('加工','millChickenFeed',{disabled:corn<2||wheat<1}));
  return row('批量磨禽粮','库存玉米 '+corn+' 份 · 小麦 '+wheat+' 份 · 每批用 2 玉米、1 小麦，产 4 份禽粮。')+
    stack(...Array.from({length:poultry.maxPoultryBatches(game)},(_,index)=>{
      const count=index+1;
      return action('磨 '+count+' 批','millChickenFeed',{value:count,disabled:corn<2*count||wheat<count});
    }));
}

export function winterSupplyPanel(game,{row,stack,action},indoors=false){
  if(pineSupplyUnlocked(game))return (indoors?'':pineAnnualPanel(game,{stack,action}))+pineSupplyPanel(game,{stack,action},indoors);
  const offer=large.winterOffer(game);
  if(!offer)return '';
  const {feed,reward}=large.winterSupply;
  return '<section class="supply-plan"><h3>松林冬季供货</h3>'+
    '<p class="supply-timing">'+(offer.done?'本季已交付。':offer.winter?'本季可到阿棠柜台交付。':'可提前备粮，入冬后到阿棠柜台交付。')+
    ' 已完成 '+offer.deliveries+' 次。'+(offer.crossSeason?' 已完成跨季备粮。':'')+'</p>'+
    '<dl class="supply-stock">'+offer.items.map(item=>'<div data-ready="'+(offer.done||item.stock>=item.count)+'"><dt>'+item.name+'</dt><dd>'+
      (offer.done?item.count:item.stock)+' / '+item.count+' '+item.unit+'</dd></div>').join('')+'</dl>'+
    '<div class="supply-payment"><strong>'+reward+' 金币</strong><span>交付报酬</span></div>'+
    (offer.done?'':stack(
      ...(game.largeFarm.reserved?[action('取回预留禽粮','releaseWinterFeed')]:[
        action('预留 '+feed+' 份禽粮','reserveWinterFeed',{disabled:game.chickens.feed<feed})]),
      indoors?action('交付冬季供货','deliverWinterSupply',{disabled:!offer.ready||!F.nearShop(game),primary:true}):
        action('前往商店','winterSupplyTrip',{disabled:!offer.ready,primary:true})))+
    '<p>预留的禽粮单独保管，喂养和帮工使用共享库存。</p></section>';
}

function pineAnnualPanel(game,{stack,action}){
  const {seasons,count,canClaim,advancedStart}=pineAnnualProgress(game);
  const claimed=advancedStart!==null;
  return '<section class="supply-plan pine-annual"><h3>松林年度供货</h3>'+
    '<p class="supply-timing">已交齐 '+count+' / '+seasons.length+' 季 · 可跨年累计</p>'+
    '<dl class="supply-stock">'+seasons.map(({name,done})=>'<div data-ready="'+done+'"><dt>'+name+'</dt><dd>'+
      (done?'已交付':'待交付')+'</dd></div>').join('')+'</dl>'+
    '<div class="supply-payment"><strong>'+annualPineReward+' 金币</strong><span>'+
      (claimed?'年度奖励已领取':'一次性年度奖励')+'</span></div>'+
    (claimed?'<p>进阶订单已解锁 · 第 '+advancedStart+' 天起开放</p>':
      '<p>交齐春夏秋冬各一单，即可领奖并解锁进阶供货。</p>'+
      (canClaim?stack(action('领取年度奖励','claimPineAnnual',{primary:true})):''))+'</section>';
}

function pineSupplyPanel(game,{stack,action},indoors){
  return pineSupplyOffers(game).map(offer=>{
    if(offer.legacy)return '<section class="supply-plan"><h3>首单冬季供货</h3><p class="supply-timing">已交付 · 松林四季供货已开放。</p></section>';
    const schedule=offer.start===null?'年检后确定开始日和截止日。':
      (offer.preview?'第 '+offer.start+' 天开放 · ':'')+'截止第 '+offer.through+' 天结束前';
    const controls=offer.done?'':stack(
      action('预留现有库存','reservePineSupply',{value:offer.key,disabled:!offer.canReserve}),
      ...(offer.canRelease?[action('释放备货','releasePineSupply',{value:offer.key})]:[]),
      ...(offer.preview?[]:[action(indoors?'交付四季供货':'前往商店',indoors?'deliverPineSupply':'pineSupplyTrip',
        {value:offer.start,disabled:!offer.ready,primary:true})]));
    return '<section class="supply-plan pine-supply"><h3>'+(offer.preview?'下季预告 · ':'本季订单 · ')+offer.seasonName+' '+offer.name+'</h3>'+
      '<p class="supply-timing">'+schedule+(offer.done?' · 本季已交付':'')+'</p>'+
      '<dl class="supply-stock">'+offer.lines.map(line=>'<div data-ready="'+(offer.done||line.held+line.free>=line.count)+'"><dt>'+
        line.name+' '+line.count+line.unit+'</dt><dd>'+(offer.done?'已交付':'预留 '+line.held+' · 可用 '+line.free)+'</dd></div>').join('')+'</dl>'+
      '<div class="supply-payment"><strong>'+offer.reward+' 金币</strong><span>交付报酬</span></div>'+controls+
      (offer.canRelease?'<p>预留品保留至订单截止，期间不可出售或加工。</p>':'')+'</section>';
  }).join('');
}

export function largeFarmPanel(game,ui){
  const {row,stack,action}=ui;
  if(!large.largeFarmUnlocked(game))return '<p>先养出一只青年禽，并给农田施过一次堆肥。两项都完成后可建造松林大农场。</p>'+
    row('青年禽',large.hasRaisedPoultry(game)?'已完成':'继续照料幼禽',action('查看孵化间','openNursery'))+
    row('首次施肥',game.compost?.applied?'已完成':'需给一块已播种的田施用堆肥',action('查看堆肥','openCompost'));
  if(!large.largeFarmBuilt(game)){
    const paid=game.largeFarm.deposit,balance=large.largeFarmCost-paid;
    return '<p>完工后开放两块饲料田，鸡舍、鸭栏和鹅苑均扩至 8 位，磨坊可以批量加工禽粮。</p>'+
      row('松林大农场',(paid?'已付 '+paid+' · 尾款 ':'造价 ')+balance+' 金币',
        action(paid?'付尾款建成':'建造大农场','buildLargeFarm',{disabled:game.coins<balance,primary:true}))+
      (paid?'':stack(action('先付 260 金币订金','buildLargeFarm',{value:'deposit',disabled:game.coins<260})));
  }
  return '<p>两块饲料田已开放，三处禽舍各容 8 只。饲料田沿用原有作物和季节规则。</p>'+
    F.farmPlots.filter(plot=>plot.largeFarm).map(plot=>row(plot.name,fieldStatus(game,plot),
      action('查看田块','openField',{value:plot.id}))).join('')+
    batchFeedPanel(game,ui)+winterSupplyPanel(game,ui);
}

export function compostPanel(game,{row,action,stack}){
  if(!compost.compostUnlocked(game))return '<p>建成松林孵化间后，可以把鸡舍换下的铺料做成堆肥。</p>';
  const {litter,stock,readyDay}=game.compost;
  return '<p>去松林鸡舍更换旧铺料。每 3 份旧铺料堆放 2 个经营日，熟成后自动入库。</p>'+
    row('堆肥箱','旧铺料 '+litter+' 份 · '+(readyDay===null?'当前没有熟成中的堆肥':'熟成中 · 第 '+readyDay+' 天可用'),
      action('开始堆肥','startCompost',{disabled:readyDay!==null||litter<compost.compostMaterials,primary:true}))+
    row('成品堆肥','库存 '+stock+' 份 · 在生长中的作物上施用，收成加 1 份。')+
    stack(action('查看鸡舍','openCoop'),action('查看农田','openFarm'));
}

export function chickenOrderRow(game,{row,action},indoors=false){
  const flock=game.chickens;
  if(!poultry.coopBuilt(game))return '';
  return row('第一篮鸡蛋',flock.orderDone?'已交付 · 收到 '+poultry.eggOrderReward+' 金币':
    '库存 '+flock.eggs+' / '+poultry.eggOrderCount+' 枚 · '+poultry.eggOrderReward+' 金币 · 无截止日',
    flock.orderDone?'':action(indoors?'交付鸡蛋':'前往商店',indoors?'eggOrder':'eggTrip',{
      disabled:indoors&&!F.nearShop(game)||!poultry.eggOrderReady(game),primary:true}));
}

export function chickenPanel(game,ui,{remote=false}={}){
  const {row,action,stack}=ui;
  const flock=game.chickens;
  if(!poultry.coopUnlocked(game))return '<p>购入南部松林后，可以建造鸡舍。</p>';
  if(!flock.built){
    const balance=poultry.coop.cost-flock.deposit;
    return '<p>南桥东侧的林边空地可建一座木鸡舍。完工后领两只母鸡和三份禽粮。</p>'+
      row('木鸡舍','4 个鸡位 · '+(flock.deposit?'已付 '+flock.deposit+' · 尾款 ':'造价 ')+balance+' 金币',
        action(flock.deposit?'付尾款建成':'建造鸡舍','buildCoop',{disabled:game.coins<balance,primary:true}))+
      stack(...(flock.deposit?[]:[action('先付 90 金币订金','buildCoop',{value:'deposit',disabled:game.coins<90})]),
        action('前往鸡舍工地','walkCoop'));
  }
  const accessible=!remote&&poultry.nearCoop(game);
  const state=poultry.chickensOutside(game)?'在围场活动':'在棚内休息';
  return '<p>'+N.flockUsed(game,'chicken')+' / '+N.flockCapacity(game,'chicken')+' 个鸡位（含预留） · 鸡群'+state+'。喂食、饮水和干铺料齐备后，下一次日结产蛋。</p>'+
    (accessible?'':stack(action('前往松林鸡舍','walkCoop',{primary:true})))+
    row('禽粮','库存 '+flock.feed+' 份 · '+(flock.fed?'今天已喂':'今天未喂'),action(flock.fed?'已喂食':'喂禽粮','chickenCare',{value:'feed',disabled:!accessible||flock.fed||flock.feed<N.flockFeedCost(game,'chicken')}))+
    row('饮水',flock.watered?'水盆已添满':'今天还没添水',action('添水','chickenCare',{value:'water',disabled:!accessible||flock.watered}))+
    row('铺料',flock.bedding>=3?'铺料潮脏，换好才能继续产蛋':flock.bedding?'还能使用，可以提前更换':'干燥整洁',action('更换铺料','chickenCare',{value:'clean',disabled:!accessible||!flock.bedding}))+
    row('鸡栏',poultry.canLetOut(game)?'可以放到围场活动':'天色或天气不适合出栏',action(flock.door?'清点回栏':'打开鸡栏','chickenCare',{value:'door',disabled:!accessible||!flock.door&&!poultry.canLetOut(game)}))+
    row('鸡窝','待捡 '+flock.nest+' 枚 · 已入库 '+flock.eggs+' 枚',action('捡鸡蛋','chickenCare',{value:'collect',disabled:!accessible||!flock.nest,primary:!!flock.nest}))+
    row('合格照料日',flock.careDays+' 天 · 每只成年母鸡在合格日可产 1 枚蛋')+
    chickenOrderRow(game,ui);
}

export function duckOrderRow(game,{row,action},indoors=false){
  if(!ducks.duckYardBuilt(game))return '';
  const flock=game.ducks;
  return row('第一篮鸭蛋',flock.orderDone?'已交付 · 收到 '+ducks.duckOrderReward+' 金币':
    '库存 '+flock.eggs+' / '+ducks.duckOrderCount+' 枚 · '+ducks.duckOrderReward+' 金币 · 无截止日',
    flock.orderDone?'':action(indoors?'交付鸭蛋':'前往商店',indoors?'duckOrder':'duckTrip',{
      disabled:indoors&&!F.nearShop(game)||!ducks.duckOrderReady(game),primary:true}));
}

export function duckPanel(game,ui,{remote=false}={}){
  const {row,action,stack}=ui;
  if(!ducks.duckYardUnlocked(game))return '<p>到阿棠柜台交付第一篮鸡蛋后，才可建造溪边鸭栏。</p>';
  const flock=game.ducks;
  if(!flock.built){
    const balance=ducks.duckYard.cost-flock.deposit;
    return '<p>南桥东侧的溪边可建鸭栏和浅水池。完工后领两只母鸭和三份禽粮。</p>'+
      row('溪边鸭栏','4 个鸭位 · '+(flock.deposit?'已付 '+flock.deposit+' · 尾款 ':'造价 ')+balance+' 金币',
        action(flock.deposit?'付尾款建成':'建造鸭栏','buildDuckYard',{disabled:game.coins<balance,primary:true}))+
      stack(...(flock.deposit?[]:[action('先付 120 金币订金','buildDuckYard',{value:'deposit',disabled:game.coins<120})]),
        action('前往鸭栏工地','walkDuckYard'));
  }
  const accessible=!remote&&ducks.nearDuckYard(game);
  const state=ducks.ducksOutside(game)?'在围场活动':'在棚内休息';
  const dirty=flock.dirt>ducks.pondMaxDirt;
  const feed=game.chickens.feed,feedCost=N.flockFeedCost(game,'duck');
  return '<p>'+N.flockUsed(game,'duck')+' / '+N.flockCapacity(game,'duck')+' 个鸭位（含预留） · 鸭群'+state+'。禽粮充足、水位至少 '+ducks.pondMinWater+'% 且池水干净，日结才记作合格照料。</p>'+
    (accessible?'':stack(action('前往溪边鸭栏','walkDuckYard',{primary:true})))+
    row('禽粮','共用库存 '+feed+' 份 · '+(flock.fed?'今天已喂':'今天未喂'),
      action(flock.fed?'已喂食':'喂禽粮','duckCare',{value:'feed',disabled:!accessible||flock.fed||feed<feedCost}))+
    (feed<feedCost?stack(action('去阿棠处买禽粮','poultryFeedTrip')):'')+
    row('浅水池水位',flock.water+'% · '+(flock.water<ducks.pondMinWater?'水量不足':'水量充足')+'。夏季晴天消耗更快。',
      action('给浅水池添水','duckCare',{value:'water',disabled:!accessible||flock.water===100}))+
    row('浅水池清洁',dirty?'泥叶积得太多，清理后才会产蛋':flock.dirt?'有少许泥叶，可以提前清理':'池水干净',
      action('清理浅水池','duckCare',{value:'clean',disabled:!accessible||!flock.dirt}))+
    row('鸭栏',poultry.canLetOut(game)?'可放到围场和浅池活动':'天色或天气不适合出栏',
      action(flock.door?'清点回栏':'打开鸭栏','duckCare',{value:'door',disabled:!accessible||!flock.door&&!poultry.canLetOut(game)}))+
    row('鸭窝','待捡 '+flock.nest+' 枚 · 已入库 '+flock.eggs+' 枚',
      action('捡鸭蛋','duckCare',{value:'collect',disabled:!accessible||!flock.nest,primary:!!flock.nest}))+
    row('合格照料日',flock.careDays+' 天 · 每累计 2 个合格日，每只成年母鸭产 1 枚蛋')+
    duckOrderRow(game,ui);
}

export function gooseOrderRow(game,{row,action},indoors=false){
  if(!geese.gooseYardBuilt(game))return '';
  const flock=game.geese;
  const checks=flock.roundups<2?' · 黄昏清点 '+flock.roundups+' / 2 次':'';
  return row('第一篮鹅蛋',flock.orderDone?'已交付 · 收到 '+geese.gooseOrderReward+' 金币':
    '库存 '+flock.eggs+' / '+geese.gooseOrderCount+' 枚 · '+geese.gooseOrderReward+' 金币 · 无截止日'+checks,
    flock.orderDone?'':action(indoors?'交付鹅蛋':'前往商店',indoors?'gooseOrder':'gooseTrip',{
      disabled:indoors&&!F.nearShop(game)||!geese.gooseOrderReady(game),primary:true}));
}
export function goosePanel(game,ui,{remote=false}={}){
  const {row,action,stack}=ui;
  if(!geese.gooseYardUnlocked(game))return '<p>到阿棠柜台交付第一篮鸭蛋后，才可建造林缘鹅苑。</p>';
  const flock=game.geese;
  if(!flock.built){
    const balance=geese.gooseYard.cost-flock.deposit;
    return '<p>在鸡舍南边沿松林小路走，可建带宽栏门的鹅苑。完工后领两只母鹅和三份禽粮。</p>'+
      row('林缘鹅苑','4 个鹅位 · '+(flock.deposit?'已付 '+flock.deposit+' · 尾款 ':'造价 ')+balance+' 金币',
        action(flock.deposit?'付尾款建成':'建造鹅苑','buildGooseYard',{disabled:game.coins<balance,primary:true}))+
      stack(...(flock.deposit?[]:[action('先付 155 金币订金','buildGooseYard',{value:'deposit',disabled:game.coins<155})]),
        action('前往鹅苑工地','walkGooseYard'));
  }
  const accessible=!remote&&geese.nearGooseYard(game);
  const alert=geese.gooseAlert(game);
  const due=geese.geeseDue(game);
  const checked=flock.countedDay===game.day;
  const feed=game.chickens.feed,feedCost=N.flockFeedCost(game,'goose');
  return '<p>'+N.flockUsed(game,'goose')+' / '+N.flockCapacity(game,'goose')+' 个鹅位（含预留） · '+(flock.door?'鹅群在围场活动':'母鹅在栏内休息')+'。</p>'+
    (accessible?'':stack(action('前往林缘鹅苑','walkGooseYard',{primary:true})))+
    (alert?'<div class="event"><strong>鹅鸣提醒 · 林边有动静</strong><p>先关好栏门，再点灯查看围栏。</p>'+
      stack(action(alert.lit?'灯已点亮':'点亮鹅苑的灯','gooseCare',{value:'light',disabled:!accessible||alert.lit}),
        action('查看围栏','gooseCare',{value:'inspect',disabled:!accessible||!alert.lit||flock.door,primary:true}))+'</div>':'')+
    row('黄昏清点',checked?'今天已清点，'+N.flockPresent(game,'goose')+' 只在栏内':due?'现在可以把两只母鹅清点回栏':'17:20 后开放 · 已完成 '+flock.roundups+' 次',
      action(checked?'今天已清点':'清点回栏','gooseCare',{value:'roundup',disabled:!accessible||!due,primary:due}))+
    row('栏门',flock.door?'已打开':'已关闭',action(flock.door?'关门回栏':'打开宽栏门','gooseCare',
      {value:flock.door?'close':'door',disabled:!accessible||!flock.door&&(!poultry.canLetOut(game)||Boolean(alert))}))+
    row('禽粮','共用库存 '+feed+' 份 · '+(flock.fed?'今天已喂':'今天未喂'),
      action(flock.fed?'已喂食':'喂禽粮','gooseCare',{value:'feed',disabled:!accessible||flock.fed||feed<feedCost}))+
    (feed<feedCost?stack(action('去阿棠处买禽粮','poultryFeedTrip')):'')+
    row('饮水',flock.watered?'已添满饮水':'今天还没添水',
      action('给鹅苑添水','gooseCare',{value:'water',disabled:!accessible||flock.watered}))+
    row('鹅窝','待捡 '+flock.nest+' 枚 · 已入库 '+flock.eggs+' 枚',
      action('捡鹅蛋','gooseCare',{value:'collect',disabled:!accessible||!flock.nest,primary:!!flock.nest}))+
    row('合格照料日',flock.careDays+' 天 · 喂食和添水齐备，每累计 3 天，每只成年母鹅产 1 枚蛋')+
    gooseOrderRow(game,ui);
}

const fertileEggRows=(game,{row,action},atDoor)=>!N.nurseryBuilt(game)?'':
  Object.entries(N.poultrySpecies).map(([kind,species])=>row('受精'+species.name+'蛋',
    '阿棠代邻场供货 · '+species.price+' 金币 · 已领取 '+game.nursery.eggs[kind]+' 枚',
    action('领取受精'+species.name+'蛋','fertileEgg',{value:kind,disabled:!atDoor||!species.built(game)||game.coins<species.price}))).join('');

export function nurseryPanel(game,ui,{remote=false}={}){
  const {row,action,stack}=ui;
  if(!N.nurseryUnlocked(game))return '<p>交付第一篮鹅蛋后，才可建造松林孵化间。</p>';
  const data=game.nursery;
  if(!data.built){
    const balance=N.nurserySite.cost-data.deposit;
    return '<p>孵化间可照料鸡、鸭和鹅。完工后有两个育幼位，并领取两份禽粮。</p>'+
      row('松林孵化间',(data.deposit?'已付 '+data.deposit+' · 尾款 ':'造价 ')+balance+' 金币',
        action(data.deposit?'付尾款建成':'建造孵化间','buildNursery',{disabled:game.coins<balance,primary:true}))+
      stack(...(data.deposit?[]:[action('先付 190 金币订金','buildNursery',{value:'deposit',disabled:game.coins<190})]),
        action('前往孵化间工地','walkNursery'));
  }
  const accessible=!remote&&N.nearNursery(game);
  const eggs=N.untendedBirds(game,'egg').length,chicks=N.untendedBirds(game,'chick').length;
  return '<p>育幼位 '+N.nurseryUsed(game)+' / '+N.nurseryCapacity+'。每放入一枚受精蛋，就同时预留一个对应禽栏位和一个育幼位。</p>'+
    stack(...(accessible?[]:[action('前往松林孵化间','walkNursery',{primary:true})]),action('去阿棠处领受精蛋','fertileEggTrip'))+
    (data.birds.length?row('今日照料','待照看 '+eggs+' 枚蛋 · 待照料 '+chicks+' 只幼禽 · 禽粮 '+game.chickens.feed+' 份')+
      stack(action('照看孵化箱','tendNursery',{value:'egg',disabled:!accessible||!eggs,primary:!!eggs}),
        action('喂幼禽并添水','tendNursery',{value:'chick',disabled:!accessible||!chicks||!game.chickens.feed,primary:!!chicks}),
        ...(!game.chickens.feed&&chicks?[action('去阿棠处买禽粮','poultryFeedTrip')]:[])):'')+
    Object.entries(N.poultrySpecies).map(([kind,species])=>{
      const reason=N.placementReason(game,kind);
      return row('受精'+species.name+'蛋',
        '库存 '+data.eggs[kind]+' 枚 · '+species.name+'栏 '+N.flockUsed(game,kind)+' / '+N.flockCapacity(game,kind)+
        ' 位 · 孵化 '+species.hatch+' 天 · 育幼 '+species.young+' 天'+(reason?' · '+reason:''),
        action('放入'+species.name+'蛋','setFertileEgg',{value:kind,disabled:!accessible||!!reason}));
    }).join('')+
    data.birds.map(bird=>{
      const species=N.poultrySpecies[bird.kind];
      const stage={egg:'孵化中',chick:'幼禽',young:'青年',adult:'成年'}[bird.stage];
      const total={egg:species.hatch,chick:species.young,young:3}[bird.stage];
      const details=stage+(total?' '+bird.progress+' / '+total+' 个照料日':'')+
        (['egg','chick'].includes(bird.stage)?' · '+(bird.tendedDay===game.day?'今天已照料':'预留'+species.name+'栏位'):
          ' · 已入住'+species.name+'栏')+(bird.bornDay?' · 第 '+bird.bornDay+' 天出生':'');
      return row(bird.name,details+' · 亲代来源 '+bird.parents);
    }).join('');
}

export function shopPanel(game,tab,ui,indoors=false,greeting=''){
  const {row,action,stack}=ui;
  if(game.rank<6)return '<p>溪谷商店在牧场 6 级开放。</p>';
  const atDoor=F.nearShop(game),showSupply=game.free||large.largeFarmBuilt(game);
  if(!indoors)return '<p>商店在西岸磨坊往西，过木桥后沿路就到。阿棠在店里卖种子、收作物，也帮忙联系工人。</p>'+
    stack(action('返回农田','openFarm'),atDoor?action('进入商店','enterShop',{primary:true}):action('走到店门','walkShop',{primary:true}));
  const top='<p id="counter-greeting" class="counter-greeting"><strong>阿棠</strong>　'+greeting+'</p>'+
    '<p class="counter-balance">持有 <strong>'+game.coins+'</strong> 金币</p>'+
    '<div class="section-switch" data-supply="'+showSupply+'" aria-label="商店柜台">'+Object.entries(shopLabels).filter(([id])=>id!=='supply'||showSupply).map(([id,name])=>
      '<button type="button" data-action="shopTab" data-value="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('')+'</div>';
  if(tab==='supply'&&showSupply)return top+winterSupplyPanel(game,ui,true)+supplyPanel(game,ui,true);
  if(tab==='buy')return top+fertileEggRows(game,ui,atDoor)+(poultry.coopBuilt(game)?row('基础禽粮','库存 '+game.chickens.feed+' 份 · '+poultry.feedPrice+' 金币 / 份',
    action('买禽粮','buyChickenFeed',{disabled:!atDoor||game.coins<poultry.feedPrice})): '')+F.cropEntries.map(([id,crop])=>{
    const reason=F.cropAccess(game,id);
    const count=Math.min(99,Math.floor(game.coins/crop.cost));
    return row(crop.name+'种子','有 '+game.farm.seeds[id]+' 包 · '+crop.cost+' 金币 / 包'+(reason?' · '+reason:''))+
      (!reason?tradeForm('buy',id,count,crop.cost,!atDoor||count===0):'');
  }).join('');
  if(tab==='sell'){
    const offer=F.cropOrder(game);
    const inventory=F.cropEntries.map(([id,crop])=>{
      const amount=F.cropStock(game,id);
      return amount?row(crop.name,'库存 '+amount+' 份 · '+crop.price+' 金币 / 份')+tradeForm('sell',id,amount,crop.price,!atDoor):'';
    }).join('');
    const eggs=game.chickens;
    const freeEggs=freeEggStock(game,'chicken');
    const sellable=freeEggs>(eggs.orderDone?0:poultry.eggOrderCount);
    const duckEggs=freeEggStock(game,'duck');
    const sellableDuck=duckEggs>(game.ducks?.orderDone?0:ducks.duckOrderCount);
    const gooseEggs=freeEggStock(game,'goose');
    const sellableGoose=gooseEggs>(game.geese?.orderDone?0:geese.gooseOrderCount);
    return top+gooseOrderRow(game,ui,true)+duckOrderRow(game,ui,true)+(geese.gooseYardBuilt(game)?row('出售剩余鹅蛋',
      '可售 '+gooseEggs+' 枚 · '+geese.gooseEggPrice+' 金币 / 枚',
      action('卖 1 枚鹅蛋','sellGooseEgg',{disabled:!atDoor||!sellableGoose})): '')+chickenOrderRow(game,ui,true)+(ducks.duckYardBuilt(game)?row('出售剩余鸭蛋',
      '可售 '+duckEggs+' 枚 · '+ducks.duckEggPrice+' 金币 / 枚',
      action('卖 1 枚鸭蛋','sellDuckEgg',{disabled:!atDoor||!sellableDuck})): '')+(poultry.coopBuilt(game)?row('出售剩余鸡蛋','可售 '+freeEggs+' 枚 · '+poultry.eggPrice+' 金币 / 枚',
      action('卖 1 枚','sellChickenEgg',{disabled:!atDoor||!sellable})): '')+(offer?row('商店收购单',F.crops[offer.id].name+' '+offer.count+' 份 · 共 '+(offer.count*offer.price)+' 金币 · '+orderDeadline(offer),
      action(offer.done?'已交付':'交付','cropOrder',{value:offer.id,disabled:!atDoor||offer.done||F.cropStock(game,offer.id)<offer.count})): '')+
      (inventory||'<p>谷仓还没有可出售的作物。</p>');
  }
  const limit=W.workerLimit(game),count=Object.keys(game.farm.workers).length;
  return top+'<p>登记 '+count+' / '+limit+' 个岗位。工人实际报到时按天付薪。</p>'+Object.entries(W.jobs).map(([role,job])=>{
    const worker=game.farm.workers[role],reason=W.roleReason(game,role);
    if(worker)return row(job.name,'合同第 '+worker.start+'–'+worker.end+' 天 · '+job.wage+' 金币 / 天',action('排班','openCrew'));
    const other=Object.values(game.farm.workers)[0];
    const switchRole=count>=limit&&other&&!W.workerWorking(other)&&other.paid!==game.day;
    return row(job.name,job.wage+' 金币 / 天'+(reason?' · '+reason:''))+
      (switchRole&&!reason?stack(action('改派岗位','switchWorker',{value:role,disabled:!atDoor})):
        reason||count>=limit?'':'<form class="ranch-form" data-ranch-form="hire" data-role="'+role+'">'+
        '<label>报到 <select name="start">'+option(game.day,'今天')+option(game.day+1,'明天')+'</select></label>'+
        '<label>合同 <select name="days">'+option(1,'1 天')+(W.longContracts(game)?option(3,'3 天'):'')+'</select></label>'+
        button('签约',!atDoor)+'</form>');
  }).join('');
}

export function shopConversation(game,topic,ui,greeting){
  const {row,stack,action}=ui;
  let reply=greeting+' 想问问种子，还是看看今儿的收购单？',details='';
  if(topic==='seeds'){
    const available=F.cropEntries.filter(([id])=>!F.cropAccess(game,id));
    reply=available.length?'今天这些种子都有。想现在种，可以先看看适合哪个季节。':'启用谷仓时会送你一包玉米种子，到时也能来我这里添种子。';
    details=available.map(([id,crop])=>row(crop.name+'种子',crop.cost+' 金币 / 包 · 适合'+crop.seasons.map(i=>seasons[i]).join('、')+'季'+
      (F.canSowSeason(game,id)&&!crop.seasons.includes(game.season)?' · 首轮可用育苗罩':''))).join('');
    if(available.length)details+=stack(action('去买种子','shopTab',{value:'buy',primary:true}));
  }
  if(topic==='orders'){
    const offer=F.cropOrder(game);
    if(!offer)reply='现在还没有收购单。启用谷仓后，种下第一茬作物再来看看吧。';
    else if(offer.done)reply='这期的'+F.crops[offer.id].name+'已经收齐了。第 '+(offer.through+1)+' 天会换一张新单。';
    else{
      reply='今天收 '+offer.count+' 份'+F.crops[offer.id].name+'，合计 '+offer.count*offer.price+' 金币。'+orderDeadline(offer)+'交来就行。';
      details=row('谷仓现有',F.cropStock(game,offer.id)+' 份'+F.crops[offer.id].name)+
        stack(action('查看收购单','shopTab',{value:'sell',primary:true}));
    }
  }
  return '<section class="counter-chat" aria-labelledby="counter-conversation-title">'+
    '<h3 id="counter-conversation-title" tabindex="-1">和阿棠聊天</h3>'+
    stack(action('今天有什么种子？','shopReply',{value:'seeds'}),action('今天收什么作物？','shopReply',{value:'orders'}))+
    '<p id="counter-reply" tabindex="-1"><strong>阿棠</strong>　'+reply+'</p>'+details+
    stack(action('返回柜台','closeShopTalk'))+'</section>';
}

export function diaryShopOrder(game,{action}){
  const start='<section class="diary-shop-order" aria-labelledby="diary-shop-order-title">'+
    '<h3 id="diary-shop-order-title">阿棠的收购单</h3>';
  const offer=F.cropOrder(game);
  if(!offer){
    const hint=game.rank<6?'牧场达到 6 级并启用谷仓后开放。':'启用谷仓后，就能在这里看到商店收购单。';
    return start+'<p>'+hint+'</p></section>';
  }
  const stock=F.cropStock(game,offer.id);
  const ready=stock>=offer.count;
  const status=offer.done?'本期已交付。第 '+(offer.through+1)+' 天换新单。':
    '谷仓现有 '+stock+' 份，'+(ready?'可以交付。':'还差 '+(offer.count-stock)+' 份。');
  return start+'<dl class="diary-order-readings">'+
    fieldReading('收购作物',F.crops[offer.id].name)+fieldReading('数量',offer.count+' 份')+
    fieldReading('报酬',offer.count*offer.price+' 金币')+fieldReading('截止日期',orderDeadline(offer))+
    '</dl><div class="diary-order-status"><p>'+status+'</p>'+
    (offer.done?'':action('前往商店','orderTrip',{primary:true,disabled:!ready}))+'</div></section>';
}

export function supplyPanel(game,{action},indoors=false){
  const offer=supplyPlan(game);
  if(!offer)return '';
  const timing=offer.seasonal?(offer.done?'下期第 '+(offer.through+1)+' 天开放':'第 '+offer.through+' 天结束前交付'):'长期订单 · 按顺序解锁';
  const summary=offer.done?'本季已交付。':offer.requirements.length?'先'+offer.requirements.join('、')+'。':
    offer.ready?'库存已备齐。':'还需要准备标出缺量的货品。';
  const status=offer.seasonal?'已完成 '+offer.deliveries+' 季供货':'计划进度 '+offer.completed+' / '+supplyStages.length;
  const control=offer.done?'':indoors?action('交付供货','deliverSupply',{value:offer.id,disabled:!offer.ready||!F.nearShop(game),primary:true}):
    action('前往商店','supplyTrip',{value:offer.id,disabled:!offer.ready,primary:true});
  return '<section class="supply-plan" aria-labelledby="supply-order-title"><h3 id="supply-order-title">'+offer.name+'</h3>'+
    '<p class="supply-timing">'+status+' · '+timing+'</p>'+
    '<dl class="supply-stock" aria-label="供货库存">'+offer.items.map(item=>
      '<div data-ready="'+(item.stock>=item.count)+'"><dt>'+item.name+'</dt><dd>'+item.stock+' / '+item.count+' 份'+
      (!offer.done&&item.stock<item.count?'<small>缺 '+(item.count-item.stock)+'</small>':'')+'</dd></div>').join('')+
    '</dl><div class="supply-payment"><strong>'+offer.reward+' 金币</strong><span>交付报酬</span></div>'+
    '<div class="diary-order-status"><p>'+summary+'</p>'+control+'</div>'+
    (offer.seasonal?'':'<ol class="supply-stages" aria-label="供货阶段">'+supplyStages.map((stage,index)=>
      '<li '+(index===offer.completed?'aria-current="step"':'')+'>'+stage.name+
      '<small>'+(index<offer.completed?'已交付':index===offer.completed?'当前':'待解锁')+'</small></li>').join('')+'</ol>')+
    '</section>';
}

const workerPhases={idle:'等待排班',scheduled:'待出发',gather:'集合羊群',pasture:'前往草场',graze:'正在放牧',water:'前往水槽',drink:'羊群饮水',return:'正在归圈',field:'前往田块',working:'正在田里工作',poultryTravel:'巡回禽栏',poultryDusk:'等待黄昏清点',done:'完成',blocked:'已暂停'};
export function workerStatus(game,worker){
  if(worker.start>game.day)return '第 '+worker.start+' 天报到'+(worker.plan?' · 任务已安排':'');
  return (workerPhases[worker.phase]||'等待排班')+(worker.reason?' · '+worker.reason:'');
}
export function crewPanel(game,ui,world){
  const {action,stack,row}=ui;
  const workers=Object.values(game.farm.workers);
  const budget=day=>workers.reduce((n,w)=>n+(day>=w.start&&day<=w.end&&w.plan?W.jobs[w.role].wage:0),0);
  const summary=workers.length?'<p>今日已付 '+workers.reduce((n,w)=>n+(w.paid===game.day?W.jobs[w.role].wage:0),0)+' 金币 · 明日排班预算 '+budget(game.day+1)+' 金币。'+
    (W.longContracts(game)?'三日合同可在后续日期重复执行同一安排。':'')+'</p>':'<p>牧场 7 级起可在商店签订放牧合同，8 级起可雇农事帮工。</p>';
  return stack(action('到商店雇工','hireTab'))+summary+workers.map(w=>{
    const role=w.role;
    const schedule=w.plan?(role==='pasture'?w.plan.ids.length+' 只羊 · '+world.grazingPlots[w.plan.plot]?.name:
      role==='poultry'?w.plan.yards.map(id=>W.poultryYards[id].site.name).join('、')+' · '+w.plan.tasks.map(id=>W.poultryTasks[id]).join('、'):
      w.plan.fields.map(id=>F.farmPlot(id)?.name).join('、')+' · '+W.workerTasks[w.plan.action]):'尚未安排任务';
    const controls=stack(action('接手任务','takeoverWorker',{value:role,disabled:!w.plan}),
      action(w.paid===game.day?'结束合同':'取消合同','cancelWorker',{value:role}));
    if(W.workerWorking(w))return row(W.jobs[role].name,'<span data-worker-status="'+role+'">'+workerStatus(game,w)+'</span> · '+schedule)+controls;
    const start='<label>出发 <select name="later">'+option(0,'立即')+option(1,'上午稍晚')+'</select></label>';
    const form='<form class="ranch-form job-form" data-ranch-form="assign" data-role="'+role+'">';
    const top=row(W.jobs[role].name,'<span data-worker-status="'+role+'">'+workerStatus(game,w)+'</span> · '+schedule+' · '+W.jobs[role].wage+' 金币 / 天')+controls+form;
    if(role==='pasture'){
      const flock=game.sheep.filter(W.workerEligibleSheep);
      const checkboxes=flock.map((s,i)=>'<label class="ranch-check"><input type="checkbox" name="sheep" value="'+s.id+'"'+
        ((w.plan?w.plan.ids.includes(s.id):i<4)?' checked':'')+'> '+s.name+'</label>').join('');
      const fieldOptions=world.grazingPlots.flatMap((place,i)=>world.pastureOpen(game,i)?[option(i,place.name+' · 草量 '+world.grassAmount(game,i))]:[]).join('');
      const waterOptions=world.ranchWaterPoints(game).filter(place=>!place.pen&&world.waterOpen(game,place)).map(place=>option(place.id,place.name)).join('');
      return top+'<fieldset><legend>羊群（最多 4 只）</legend><div class="ranch-checks">'+checkboxes+'</div></fieldset>'+
        '<label>草场 <select name="pasture">'+fieldOptions+'</select></label>'+
        '<label>饮水 <select name="water">'+option('','自行就近饮水')+waterOptions+'</select></label>'+start+button('安排放牧',!flock.length)+'</form>';
    }
    if(role==='poultry'){
      const checkboxes=(entries,name,selected)=>entries.map(([id,label])=>
        '<label class="ranch-check"><input type="checkbox" name="'+name+'" value="'+id+'"'+(selected?.includes(id)!==false?' checked':'')+'> '+label+'</label>').join('');
      const yards=Object.entries(W.poultryYards).filter(([,yard])=>yard.built(game)).map(([id,yard])=>[id,yard.site.name]);
      return top+'<fieldset><legend>巡回禽栏</legend><div class="ranch-checks">'+checkboxes(yards,'yard',w.plan?.yards)+'</div></fieldset>'+
        '<fieldset><legend>工作内容</legend><div class="ranch-checks">'+checkboxes(Object.entries(W.poultryTasks),'poultry-task',w.plan?.tasks)+'</div></fieldset>'+
        '<label>至少保留禽粮 <input name="reserve" type="number" min="0" max="99" required value="'+(w.plan?.reserve??0)+'"></label>'+
        start+button('安排禽务',!yards.length)+'</form>';
    }
    const fieldOptions=F.farmPlots.filter(p=>!F.farmAccess(game,p)).map(p=>option(p.id,p.name)).join('');
    const cropOptions=F.cropEntries.filter(([id])=>!F.cropAccess(game,id)).map(([id,crop])=>option(id,crop.name+' · '+game.farm.seeds[id]+' 包')).join('');
    return top+'<label>田块 <select name="field">'+fieldOptions+'</select></label>'+
      (W.longContracts(game)?'<label>再安排 <select name="field">'+option('','无')+fieldOptions+'</select></label>':'')+
      '<label>工作 <select name="task">'+Object.entries(W.workerTasks).map(([id,name])=>option(id,name)).join('')+'</select></label>'+
      '<label>种子 <select name="crop">'+cropOptions+'</select></label>'+start+button('安排农事',!fieldOptions)+'</form>';
  }).join('');
}

export function enclosureConditions(game,world){
  return {pastureCount:world.grazingPlots.filter((_,i)=>world.pastureOpen(game,i)).length,
    waterCount:world.ranchWaterPoints(game).filter(point=>world.waterOpen(game,point)).length};
}
export function enclosurePanel(game,ui,world){
  const {row,action,stack}=ui;
  const enclosure=game.enclosure,conditions=enclosureConditions(game,world);
  const water=world.ranchWaterPoints(game).filter(p=>world.waterOpen(game,p)).sort((a,b)=>Math.hypot(a.x-14.5,a.z+3)-Math.hypot(b.x-14.5,b.z+3))[0];
  return '<dl class="farm-readings">'+fieldReading('在场羊',game.sheep.length+' 只')+
    fieldReading('待产预留',world.reservedLambs(game)+' 位')+fieldReading('常住容量',world.capacity(game)+' 位')+'</dl>'+
    '<p>开放草场 '+conditions.pastureCount+' 片'+(water?' · 最近水槽 '+water.name:'')+'。施工在结算后完工。</p>'+
    (enclosure.stage?stack(action(enclosure.group.length?'分批归圈中':'分批归圈 · 最多 4 只','recallPenGroup',{disabled:!!enclosure.group.length||!!game.event||game.sheep.every(s=>s.home)}),
      ...(enclosure.stage>=2?[action(enclosure.secondOpen?'关闭第二道门':'打开第二道门','toggleSideGate')]:[])):'')+
    E.enclosureProjects.map((project,i)=>{
      const stage=i+1,reason=E.expansionReason(game,stage,conditions);
      return row(project.name,project.description+' '+(enclosure.pending===stage?'正在施工，明早启用。':reason||'可开工。')+
        (stage>enclosure.stage?' 完工后 '+(world.capacity(game)-E.capacityBonus(game)+project.bonus)+' 位。':''),
        stage<=enclosure.stage?'':'<div class="row-buttons">'+action('预览','previewEnclosure',{value:stage})+
        action('施工 · '+project.cost,'startEnclosure',{value:stage,disabled:!!reason,primary:true})+'</div>');
    }).join('');
}
