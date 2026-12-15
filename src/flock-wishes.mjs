const reward=8;
const bondGain=3;
const kinds=['pet','eat','drink','home'];
const petRequests={
  温顺:'想让你摸摸额头。',
  机敏:'竖起耳朵，等你摸摸。',
  好奇:'凑过来，想蹭蹭你的手。',
};

function canRequest(game,sheep,kind){
  if(kind==='pet')return sheep.petted!==game.day;
  if(kind==='eat')return sheep.hunger>=14&&!game.fed;
  if(kind==='drink')return sheep.thirst>=25&&sheep.penWatered!==game.day;
  return !sheep.home;
}

// Keep today's sheep fixed across reloads. An unfulfilled wish can move to
// another sheep if its owner sends it to the neighbouring farm.
export function ensureFlockWish(game){
  const current=game.flockWish;
  if(current?.day===game.day&&(current.done||game.sheep.some(s=>s.id===current.sheepId)))return current;
  game.flockWish=null;
  const available=game.sheep.filter(s=>!s.missing);
  if(!available.length)return null;
  const day=game.day-1;
  const start=(day+Math.floor(day/kinds.length))%available.length;
  const flock=available.slice(start).concat(available.slice(0,start));
  const options=game.rank===1?['pet']:kinds;
  for(let offset=0;offset<options.length;offset++){
    const kind=options[(day+offset)%options.length];
    const sheep=flock.find(s=>canRequest(game,s,kind));
    if(sheep){
      game.flockWish={day:game.day,sheepId:sheep.id,kind,progress:0,done:false,claimed:false};
      return game.flockWish;
    }
  }
  return null;
}

export function recordFlockCare(game,sheep,kind,amount=1){
  const wish=game.flockWish;
  if(!wish||wish.day!==game.day||wish.done||sheep.id!==wish.sheepId||sheep.missing)return false;
  // Feeding may have been used on other sheep before this one arrived.
  if(wish.kind==='eat'&&kind==='home'&&game.fed){
    wish.kind='pet';
    wish.progress=0;
    if(sheep.petted!==game.day)return false;
    kind='pet';
  }
  if(kind!==wish.kind||!Number.isFinite(amount)||amount<=0)return false;
  const target=kind==='eat'||kind==='drink'?4:1;
  wish.progress=Math.min(target,wish.progress+amount);
  // A sheep that has drunk below the pen-water threshold is already satisfied.
  wish.done=wish.progress>=target||kind==='drink'&&sheep.thirst<25;
  return wish.done;
}

export function claimFlockWish(game){
  const wish=game.flockWish;
  if(!wish||wish.day!==game.day||!wish.done||wish.claimed)return 0;
  const sheep=game.sheep.find(s=>s.id===wish.sheepId)??game.boarded.find(s=>s.id===wish.sheepId);
  if(!sheep)return 0;
  wish.claimed=true;
  sheep.bond=Math.min(100,sheep.bond+bondGain);
  game.coins+=reward;
  return reward;
}

function promptFor(sheep,kind,action){
  if(sheep.missing)return ['先跟着线索找回它。',action('去找它','event')];
  if(kind==='pet')return [petRequests[sheep.temper]??'想让你摸摸它。',action('摸摸它','pet',{value:sheep.id})];
  if(kind==='home')return ['想跟伙伴们一起回圈。',action('召回羊群','recall')];
  if(kind==='eat')return sheep.home?
    ['想在圈里吃些草料。',action('喂基础草料','feed')]:
    ['想吃几口青草，回圈补饲也行。',action('找草场','chapterMap')];
  return sheep.home?
    ['想在圈里喝口水。',action('给羊补水','waterPen')]:
    ['想喝水，带它去附近的水槽吧。',action('找水槽','chapterMap')];
}

export function flockWishPanel(game,{action},selectedId=null){
  const wish=ensureFlockWish(game);
  if(!wish||selectedId!==null&&selectedId!==wish.sheepId)return '';
  const sheep=game.sheep.find(s=>s.id===wish.sheepId)??game.boarded.find(s=>s.id===wish.sheepId);
  if(!sheep)return '';
  const state=wish.claimed?'claimed':wish.done?'ready':'active';
  let detail,control='';
  if(wish.claimed)detail='心愿已完成，明天再见。';
  else if(wish.done){
    detail='心愿达成，今天记得领奖。';
    control=action('领取 '+reward+' 金币','claimFlockWish',{primary:true});
  }else [detail,control]=promptFor(sheep,wish.kind,action);
  return '<section class="row flock-wish" data-state="'+state+'"><div><strong>'+sheep.name+'的心愿</strong>'+
    '<small>'+detail+'</small></div>'+control+'</section>';
}
