import {loadModels} from './model-library.mjs?v=0.7.1';
import {flockWishPanel,claimFlockWish} from './flock-wishes.mjs';
import {makePostcard} from './postcard.mjs';
import * as pineSupply from './seasonal-supply.mjs?v=0.6.7';
import * as large from './large-farm.mjs?v=0.6.6';
import * as compost from './compost.mjs';
import * as nursery from './nursery.mjs?v=0.6.6';
import * as geese from './geese.mjs?v=0.6.6';
import * as ducks from './ducks.mjs?v=0.6.6';
import * as poultry from './chickens.mjs?v=0.6.6';
import * as gameApi from './game.mjs?v=0.7.0';
import {construct,pending,profile,ready,objective,ranks,chapterChecklist} from './campaign.mjs';
import {createWorld} from './world.mjs?v=0.7.1';
import {createMinimap} from './minimap.mjs?v=0.7.0';
import * as farm from './farming.mjs?v=0.6.6';
import * as staff from './workers.mjs?v=0.6.6';
import * as enclosure from './enclosure.mjs';
import {chickenOrderRow,chickenPanel,duckOrderRow,duckPanel,gooseOrderRow,goosePanel,nurseryPanel,compostPanel,largeFarmPanel,batchFeedPanel,winterSupplyPanel,crewPanel,diaryShopOrder,enclosureConditions,enclosurePanel,farmPanel,fieldStatus,shopConversation,shopPanel,supplyPanel,workerStatus} from './farm-ui.mjs?v=0.7.0';
import {deliverSupply,supplyPlan} from './supply.mjs?v=0.7.0';
import {activePatrol,clearPatrolSite,nearPatrolSite,patrolReward,patrolSitePending,patrolSites} from './patrol.mjs';
import {clockProgress,currentWeather,dayStart,duskStart,formatRanchTime,isNight,nightForecast,nightStart,ranchLight,ranchMinute} from './daylight.mjs';
import {createRanchAudio} from './audio.mjs?v=0.7.0';

const svg = {
  photo:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/><path d="M19 10h.1"/>',
  expand:'<path d="M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4"/>',
  chicken:'<path d="M17.4 12.5c2.7 4.3-.9 7-5 7-4.5 0-7.3-2.7-7.9-7.6l3.5 2c1.4-2 3.5-3 5.1-2.5V8.2c0-2 1.6-3.7 3.5-3.7 2 0 3.3 1.4 3.3 3.4l2 1.3-2.6 1.2-1.9 2.1ZM15 4.8V3m2 1.5V2.7m.6 5h.1M10 19.2v2m4-1.8v1.8"/>',
  duck:'<path d="M5.4 14.1c1.4-.6 2.9-2.7 6.5-2.4l.2-3.2a3.7 3.7 0 0 1 7.1-.7L22 9l-2.1 2.4-2.3.2c2.2 1.9 2.2 4.3-.3 6H9.1c-2.9 0-4.8-1.4-6.4-3.8l2.7.3Zm10.3-5.8h.1M3 21c1.5-1 3-1 4.5 0 1.5-1 3-1 4.5 0 1.5-1 3-1 4.5 0 1.5-1 3-1 4.5 0"/>',
  goose:'<path d="M3 15c2.1-.8 5.3-3 8.9-1.6-.7-2.4-.9-4.7.5-7a3.5 3.5 0 0 1 6.1.1L22 8l-3.5 1.1c-.9 1.2-2.3 1.5-3.4 1.1-.4 2.2.7 3.4 1.9 4.9 1.3 1.5.2 4.1-2.3 4.1H9.2C6.4 19.2 4.4 17.7 3 15Zm13.3-8.3h.1M9 19.5v2.1m3.7-2.1v2.1"/>',
  egg:'<path d="M18.6 14.5a6.6 6.6 0 1 1-13.2 0c0-4.2 3.2-10.9 6.6-10.9s6.6 6.7 6.6 10.9ZM7.5 13.3l3.2 1.7 2-2.3 3.8 1.8"/>',
  drop:'<path d="M12 3C9 7.3 6.5 10.5 6.5 14a5.5 5.5 0 0 0 11 0C17.5 10.5 15 7.3 12 3Z"/>',
  grass:'<path d="M12 20v-6c0-5 3-8 7-10-1.2 4.7-3 7.5-7 9m0 3C11 12.2 8.4 9.5 5 8c.5 4.6 2.9 7.6 7 8M7 20h10"/>',
  mushroom:'<path d="M3.5 12.5c0-4.4 3.8-8 8.5-8s8.5 3.6 8.5 8c-2.4 1.5-14.6 1.5-17 0Zm6 1.1-.7 4a1.7 1.7 0 0 0 1.7 2h3a1.7 1.7 0 0 0 1.7-2l-.7-4M8 9.7h.1m4.7-2h.1m3.2 2.3h.1"/>',
  shop:'<path d="M4 10.5h16l-2-5H6l-2 5Zm1 0V20h14v-9.5M9.5 20v-5h5v5M4 10.5l1 2h3l1-2m6 0 1 2h3l1-2"/>',
  chat:'<path d="M4 5h16v11h-9l-5 4v-4H4V5Zm4 5h8"/>',
  field:'<path d="m3 16 6-8 12 2-6 10L3 16Zm4 1 6-8m-2 9 6-8m-2 9 6-8"/>',
  worker:'<circle cx="12" cy="7.5" r="2.6"/><path d="M6 19v-2c0-3 2.4-4.2 6-4.2s6 1.2 6 4.2v2M7 5h10M4 20h16"/>',
  lock:'<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5m-3.5 3.7v2"/>',
  sheep:'<path d="M9 17H6a3 3 0 0 1-2-5.2 3.5 3.5 0 0 1 3-5.5 3.5 3.5 0 0 1 6.3-.3 3.1 3.1 0 0 1 5 2.5M8 18v2m5-2v2"/><path d="M15 11c1-2 4.5-2 5.5-.2 1.5 2 .3 5.2-2.6 5.2-3 0-4.1-3.6-2.9-5Z"/><path d="M15.4 11.2 13 9.7m7.6 1.5 1.7-1.4m-3.8 2.9h.1"/>',
  coin:'<circle cx="12" cy="12" r="8"/><path d="M12 8v8m-3.4-4h6.8"/>',
  wool:'<circle cx="12" cy="12" r="8"/><path d="M5 15c4 0 9-4 11-9m-9 12c5 0 10-5 12-9M6 10l3 3m-1-6 4 4m0 7 2 2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1.8v3m0 14.4v3M1.8 12h3m14.4 0h3M4.8 4.8l2.1 2.1m10.2 10.2 2.1 2.1M4.8 19.2l2.1-2.1m10.2-10.2 2.1-2.1"/>',
  cloud:'<path d="M7 18a4 4 0 1 1 .7-7.9 5.3 5.3 0 0 1 10.4 1.5 3.3 3.3 0 1 1 .6 6.5H7Z"/>',
  rain:'<path d="M6.4 14.5a3.2 3.2 0 1 1 1-6.2A5.2 5.2 0 0 1 17 9.6a2.7 2.7 0 1 1 .3 5H6.4ZM9 17l-1 3m5-3-1 3m5-3-1 3"/>',
  snow:'<path d="M12 3v18M4.2 7.5l15.6 9m0-9-15.6 9M9.7 5.5 12 8l2.3-2.5m-4.6 13 2.3-2.5 2.3 2.5"/>',
  moon:'<path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z"/>',
  paw:'<ellipse cx="5.9" cy="9.2" rx="1.9" ry="2.5" transform="rotate(-24 5.9 9.2)"/><ellipse cx="10.1" cy="6.7" rx="1.7" ry="2.5"/><ellipse cx="14.4" cy="6.9" rx="1.7" ry="2.5"/><ellipse cx="18.1" cy="9.4" rx="1.8" ry="2.5" transform="rotate(24 18.1 9.4)"/><path d="M6.8 16.1c0-2 2.4-3.6 3.5-4.7 1-1 2.4-1 3.4 0 1.1 1.1 3.5 2.7 3.5 4.7 0 1.8-1.7 2.8-3.1 2.1-1.6-.9-2.5-.9-4.2 0-1.4.7-3.1-.3-3.1-2.1Z"/>',
  hammer:'<path d="m9.7 12.1-6 6a1.6 1.6 0 1 0 2.3 2.3l6-6m-4.1-4.3 6.1 6 3-3-2-2 2.1-2 2.1.8L21 7.9l-3-3a4.4 4.4 0 0 0-5.7-.4l-2 1.6 1.1 1.1-1 1.5-1.8-.1Z"/>',
  book:'<path d="M12 6.6C9.5 4.9 6.2 4.7 3.5 5.5v12.2c3-.8 6.1-.5 8.5 1.2 2.4-1.7 5.5-2 8.5-1.2V5.5c-2.7-.8-6-.6-8.5 1.1Zm0 0v12.3M6.7 9.5c1-.1 1.8 0 2.7.4m5.2 0c.9-.4 1.7-.5 2.7-.4"/>',
  pause:'<path d="M9 5v14M15 5v14"/>',
  play:'<path d="m8 5 11 7-11 7V5Z"/>',
  sound:'<path d="M4 10h4l5-4v12l-5-4H4Zm12-1c2 1.6 2 4.4 0 6m2.5-8.5c3.1 3 3.1 8 0 11"/>',
  mute:'<path d="M4 10h4l5-4v12l-5-4H4Zm12 0 4 4m0-4-4 4"/>',
  view:'<path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M6 14l3.2-4 2.2 2.3 2.8-4 3.8 5.7H6Z"/>',
  hand:'<path d="M8.5 13V6a1.4 1.4 0 0 1 2.8 0v5.2-7a1.4 1.4 0 0 1 2.8 0v7-5.4a1.4 1.4 0 0 1 2.8 0v5.9-3a1.4 1.4 0 0 1 2.8 0V15a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4.1-2.1l-3.7-5.2a1.5 1.5 0 0 1 2.1-2.1L10 14"/>',
  pin:'<path d="M18 10c0 4-6 10-6 10s-6-6-6-10a6 6 0 1 1 12 0Z"/><circle cx="12" cy="10" r="2"/>',
  plus:'<path d="M5 12h14m-7-7v14"/>',
  minus:'<path d="M5 12h14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  settings:'<path d="m10 3-.6 2.5-2 .9L5 5.3 3.3 8.2l1.9 1.9v2.2l-1.9 1.9L5 17.1l2.4-.8 2 .9.6 2.5h3.5l.7-2.5 2-.9 2.4.8 1.7-2.9-1.9-1.9v-2.2l1.9-1.9-1.7-2.9-2.4.9-2-.9-.7-2.5Z"/><circle cx="11.8" cy="11.4" r="2.8"/>',
  mouse:'<rect x="6.2" y="3" width="11.6" height="18" rx="5"/><path d="M12 3v6"/>',
  whistle:'<path d="m4 12 7-4h8l2 3-7 1a5 5 0 0 1-4 5.5H6a3 3 0 0 1-2-5.5Z"/><circle cx="8" cy="14" r="1.5"/><path d="m18 5 1-2m2 3 2-.8"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+(svg[name]||'')+'</svg>';
const $ = id => document.getElementById(id);
for(const span of document.querySelectorAll('[data-icon]'))span.innerHTML=icon(span.dataset.icon);
const storageKey='woolridge-ranch-2';
let game,savedValue=null,saveStale=false;
try{savedValue=localStorage.getItem(storageKey);game=JSON.parse(savedValue);}catch{}
let firstOpening=game?.version!==2||!ranks[game.rank-1]||!Array.isArray(game.sheep)||!game.sheep.length;
if(firstOpening)game=gameApi.newGame();
gameApi.upgradeSave(game);
if(firstOpening){
  const art=new Image();
  art.src=matchMedia('(max-aspect-ratio:9/10)').matches?'./cover-tall.jpg':'./cover-wide.jpg';
}
const canvas=$('world');
let world;
const minimap=createMinimap($('minimap-canvas'),{viewport:()=>world?.viewFootprint?.()});
const mapDialog=$('world-map'),mapCanvas=$('world-map-canvas');
const sceneDialog=$('scene-transition'),photoDialog=$('postcard-dialog');
const largeMap=createMinimap(mapCanvas,{large:true});
let mapPins=[],mapLinks=[],mapPlacement=null;
await loadModels();
try{world=createWorld(canvas);}catch(error){console.error(error);$('fallback').hidden=false;}
let selected=null, panel='', command=0, paused=false, near=false, atlas=false, observing='', noticeTime, previous=performance.now(), lastWrite=0,lastUi=0, pointerDown=null;
let grabbing=false;
let storageWarning=false;
const audio=createRanchAudio();
let diaryPage=0,diaryOrigin,diarySwipe;
let selectedField=null,shopTab='buy',lastShopRange=null,crewSignature='',fieldSignature='',enclosureSignature='',workCloseSignature='';
let patrolSignature='',weatherSignature='',dogNightSignature='',watchPhase='';
let shopTopic=null,shopHotspot=null,dogMenuAnchor=null;
const diaryChapters=['放牧日程','订单','磨坊与谷仓','牧场纪事','雇工排班','四季供货'];
const supplyPage=diaryChapters.length-1;
const coopDiaryPage=()=>game.free?diaryChapters.length:game.rank>=7?5:4;
const duckDiaryPage=()=>coopDiaryPage()+1;
const gooseDiaryPage=()=>duckDiaryPage()+1;
const nurseryDiaryPage=()=>gooseDiaryPage()+1;
const largeFarmDiaryPage=()=>nurseryDiaryPage()+1;
const diaryLength=()=>coopDiaryPage()+Number(poultry.coopUnlocked(game))+Number(ducks.duckYardUnlocked(game))+Number(geese.gooseYardUnlocked(game))+Number(nursery.nurseryUnlocked(game))+Number(large.largeFarmUnlocked(game));
const birdNames={chicken:'小鸡',duck:'鸭子',goose:'白鹅'};
const releaseVersion='0.7.1';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const openingScenes=[
  {title:'沿溪而来',story:'你沿着溪流走进山谷，来接手一座空置的老牧场。',
    camera:{x:-7,z:5,size:17,width:13,angle:.50,panX:8,panZ:-7,turn:-.20}},
  {title:'牧场的旧木栏',story:'旧木栏还能用。把羊赶到圈门前，它们今晚就有地方歇脚。',
    camera:{x:13,z:-4,size:12,width:10,angle:.56,panX:2,panZ:2,turn:-.20}},
  {title:'山谷的第一天',story:'雪球、布丁、芝麻和奶盖就在附近。先把四只羊赶回木栏，再喂它们一顿草料。',
    camera:{portrait:true,x:14,z:4.8,size:6.6,width:5.7,angle:-.56,turn:.53}},
];
let scene=null,sceneTimer;
const keys=new Set();
const pointers=new Map();
let pinch=null;
const title={care:'羊群',dog:'麦芽',dogQuick:'麦芽',build:'牧场改造',book:'牧场日记',lands:'土地扩建',event:'牧场事件',settings:'游戏设置',weather:'时钟与天气',
  farm:'农田',shop:'溪谷商店',crew:'雇工排班',enclosure:'羊圈扩建',workclose:'今日排班',dayclose:'结束今天',patrol:'溪边巡护',night:'夜间值守',coop:'松林鸡舍',ducks:'溪边鸭栏',geese:'林缘鹅苑',nursery:'松林孵化间',compost:'堆肥',largeFarm:'松林大农场'};
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value;};
const show=(id,value)=>{$(id).hidden=!value;};
function save(){
  if(saveStale||firstOpening)return;
  try{
    if(localStorage.getItem(storageKey)!==savedValue){stopStaleSave();return;}
    const next=JSON.stringify(game);
    if(next===savedValue)return;
    localStorage.setItem(storageKey,next);
    savedValue=next;
  }catch{if(!storageWarning){storageWarning=true;notify('浏览器暂时无法保存牧场进度。');}}
}
function stopStaleSave(){
  if(saveStale)return;
  saveStale=true;
  syncAudio();
  keys.clear();
  $('save-conflict').showModal();
}
window.addEventListener('storage',event=>{
  if(event.storageArea===localStorage&&(event.key===storageKey||event.key===null)&&localStorage.getItem(storageKey)!==savedValue)stopStaleSave();
});
$('save-conflict').addEventListener('cancel',event=>event.preventDefault());
$('reload-save').onclick=()=>location.reload();
function notify(value){
  text('notice',value);show('notice',true);
  clearTimeout(noticeTime);noticeTime=setTimeout(()=>show('notice',false),3500);
}
function showOpeningBeat(index){
  clearTimeout(sceneTimer);
  const beat=openingScenes[index];
  scene.index=index;
  text('scene-chapter','牧场好手');
  text('scene-title',beat.title);
  text('scene-story',beat.story);
  text('scene-next',index===openingScenes.length-1?'开始经营':'继续');
  const camera=reducedMotion.matches?{...beat.camera,panX:0,panZ:0,turn:0}:beat.camera;
  world?.cinematic?.(camera);
  if(!reducedMotion.matches){
    $('scene-copy').animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],420);
    if(index<openingScenes.length-1)sceneTimer=setTimeout(()=>showOpeningBeat(index+1),4300);
  }
}
function showScene(kind){
  keys.clear();
  pointers.clear();
  pointerDown=null;
  delete canvas.dataset.dragging;
  pinch=null;
  clearTimeout(noticeTime);
  show('notice',false);
  document.body.dataset.scene=kind;
  sceneDialog.dataset.kind=kind;
  sceneDialog.showModal();
  sceneDialog.setAttribute('aria-labelledby',kind==='title'?'game-title':'scene-title');
  $(kind==='title'?'start-ranch':'scene-next').focus({preventScroll:true});
}
function startOpening(replay=false){
  if(scene||saveStale)return;
  if(panel)setPanel(panel);
  scene={kind:'opening',ranch:gameApi.newGame(),replay,index:-1};
  show('scene-skip',true);
  showScene('title');
}
$('start-ranch').onclick=()=>{
  if(scene?.index!==-1)return;
  document.body.dataset.scene=sceneDialog.dataset.kind='opening';
  sceneDialog.setAttribute('aria-labelledby','scene-title');
  syncAudio(true);
  showOpeningBeat(0);
  $('scene-next').focus({preventScroll:true});
};
function finishScene(){
  if(!scene)return;
  const ending=scene;
  scene=null;
  clearTimeout(sceneTimer);
  sceneDialog.close();
  delete document.body.dataset.scene;
  world?.cinematic?.(null);
  if(ending.kind==='opening'){
    if(firstOpening){firstOpening=false;save();}
    if(ending.replay){
      openPanel('settings');
      $('panel-body').querySelector('[data-action="replayOpening"]')?.focus({preventScroll:true});
    }else canvas.focus({preventScroll:true});
  }else{
    if(game.event?.type==='wolf'){
      openPanel('event');
      $('close-panel').focus({preventScroll:true});
    }else $('evening').focus({preventScroll:true});
    if(ending.message)notify(ending.message);
  }
}
function startDawn(message){
  const season=gameApi.seasons[game.season].name;
  const conditions=gameApi.weather[game.weather];
  scene={kind:'dawn',message};
  text('scene-chapter','溪谷牧场 · '+season+'季');
  text('scene-title','第 '+game.day+' 天');
  text('scene-story','清晨 · '+conditions.name);
  text('scene-next','继续经营');
  show('scene-skip',false);
  world?.cinematic?.({x:game.player.x,z:game.player.z-5,size:22,width:17,angle:.42,
    panZ:reducedMotion.matches?0:-5,turn:reducedMotion.matches?0:-.20});
  showScene('dawn');
  sceneTimer=setTimeout(finishScene,1600);
}
$('scene-next').onclick=()=>{
  if(scene?.kind==='opening'&&scene.index<openingScenes.length-1)showOpeningBeat(scene.index+1);
  else finishScene();
};
$('scene-skip').onclick=finishScene;
sceneDialog.addEventListener('cancel',event=>{event.preventDefault();finishScene();});
function syncAudio(gesture=false){
  audio.configure({muted:game.mute,music:game.musicEnabled,effects:game.effectsEnabled,ambience:game.ambienceEnabled,volumes:game.audioVolumes,active:!paused&&!saveStale&&!document.hidden});
  if(gesture)audio.unlock();
}
for(const type of ['pointerup','keydown','click'])window.addEventListener(type,event=>{
  if(event.isTrusted)audio.unlock();
},{capture:true});
document.addEventListener('visibilitychange',()=>syncAudio());
function volumeControl(channel,label,toggle){
  const volume=game.audioVolumes[channel];
  const id='volume-'+channel;
  return '<div class="audio-channel"><label for="'+id+'">'+label+'</label>'+toggle+
    '<div class="audio-level"><input id="'+id+'" type="range" min="0" max="100" step="1" value="'+volume+
    '" data-volume="'+channel+'" aria-label="'+label+'音量" aria-valuetext="'+volume+
    '%"><output id="'+id+'-reading" for="'+id+'" aria-hidden="true">'+volume+'%</output></div></div>';
}
function setPanel(name){
  if(inPortrait()&&name&&panel!==name)setFollowView(true);
  if(panel==='enclosure'&&name!=='enclosure')world?.previewEnclosure(0);
  const wasDiary=panel==='book',wasCounter=panel==='counter';
  panel=panel===name?'':name;
  if(!panel)world?.previewEnclosure(0);
  const isDiary=panel==='book',isCounter=panel==='counter';
  if(isCounter&&!wasCounter)shopTopic=null;
  if(isDiary&&!wasDiary)diaryOrigin=document.activeElement;
  $('panel').hidden=!panel||isDiary||isCounter;
  $('panel').dataset.kind=panel;
  $('minimap').hidden=Boolean(panel)||!minimap;
  $('diary').hidden=!isDiary;
  $('shop-interior').hidden=!isCounter;
  $('date').setAttribute('aria-expanded',String(panel==='weather'));
  $('settings').setAttribute('aria-expanded',String(panel==='settings'));
  world?.book(isDiary);
  world?.shopCounter?.(isCounter);
  if(wasDiary!==isDiary||wasCounter!==isCounter){
    const modal=isDiary||isCounter;
    document.querySelector('.header').inert=modal;
    document.querySelector('.footer').inert=modal;
    canvas.inert=modal;
    keys.clear();
  }
  for(const b of document.querySelectorAll('[data-panel]'))b.setAttribute('aria-pressed',String(b.dataset.panel===panel));
  if(isDiary){
    renderDiary();
    if(!wasDiary)$('diary-page').focus();
  }else if(isCounter){
    renderPanel();
    if(!wasCounter)$('leave-shop').focus({preventScroll:true});
  }else{
    if(wasDiary&&diaryOrigin instanceof HTMLElement)diaryOrigin.focus();
    if(panel){text('panel-title',title[panel]);renderPanel();}
    if(wasCounter&&panel==='shop')$('panel-body').querySelector('[data-action="enterShop"]')?.focus({preventScroll:true});
  }
}
function openPanel(name){if(panel!==name)setPanel(name);else renderPanel();}
const action=(label,name,{value='',disabled=false,primary=false}={}) =>
  '<button type="button" data-action="'+name+'" data-value="'+value+'" '+(disabled?'disabled ':'')+(primary?'class="primary"':'')+'>'+label+'</button>';
const row=(heading,detail,button='') => '<div class="row"><div><strong>'+heading+'</strong><small>'+detail+'</small></div>'+button+'</div>';
const stack=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>';
const panelUi={row,stack,action};
const crewState=()=>Object.values(game.farm.workers).map(w=>w.role+':'+staff.workerWorking(w)).join('|');
const enclosureState=()=>[game.enclosure.stage,game.enclosure.pending,game.enclosure.group.length,game.enclosure.roundups,
  game.enclosure.secondOpen,game.sheep.every(s=>s.home),!!game.event,game.coins].join(':');
const todayShifts=()=>staff.todayShifts(game);
const outstandingShifts=()=>staff.outstandingShifts(game);
const workCloseState=()=>todayShifts().map(w=>[w.role,w.phase,w.reason].join(':')).join('|');
const goingToPatrol=site=>game.player.target?.x===site.x&&game.player.target?.z===site.z;
const patrolState=()=>[game.patrol?.seasonStart,game.patrol?.cleared.join(','),!!game.event,
  ...patrolSites.map(site=>nearPatrolSite(game,site)?'near':goingToPatrol(site)?'travel':'away')].join(':');
const coopState=()=>[poultry.nearCoop(game),poultry.canLetOut(game)].join(':');
const duckState=()=>[ducks.nearDuckYard(game),poultry.canLetOut(game)].join(':');
const gooseState=()=>[geese.nearGooseYard(game),geese.geeseDue(game),poultry.canLetOut(game),geese.gooseAlert(game)?.day].join(':');
let coopSignature='',duckSignature='',gooseSignature='',nurseryNearby=false;
const logNote=note=>gameApi.recordDiary(game,note);
function shopGreeting(){
  const hour=ranchMinute(game)/60;
  return (hour<11?'早上好！':hour>=17?'傍晚好！':'你好！')+'欢迎来溪谷商店。';
}
function updateShopHotspot(){
  if(panel!=='counter')return;
  const area=world?.counterHotspot?.();
  if(!area||area===shopHotspot)return;
  shopHotspot=area;
  const target=$('shopkeeper-model');
  target.hidden=false;
  for(const [property,value] of Object.entries(area))target.style[property]=value+'px';
}
function fieldState(){
  const active=game.farm.workers.farm?.targetField;
  if(!selectedField)return [game.farm.nextBatch,farm.cropStock(game),...farm.farmPlots.map(plot=>!!game.farm.fields[plot.id])].join(':');
  const field=game.farm.fields[selectedField.id];
  return [selectedField.id,active,field?.crop,field?.moisture,field?.growth,!!field,farm.cropStock(game)].join(':');
}
function woolOrderRow(){
  const {count,payout,available}=gameApi.woolOrder(game);
  const stock='库存 '+game.wool+' 份';
  const detail=game.order?'今日已交付 · '+stock:stock+' · 需 '+count+' 份 · '+payout+' 金币';
  return row('羊毛订单',detail,action('交付订单','order',{disabled:!available,primary:true}));
}
function surplusWoolRow(){
  if(!game.order)return '';
  const available=gameApi.canSellSurplusWool(game);
  const detail=available?game.wool+' 份 · '+game.wool*gameApi.woolSalePrice+' 金币':'暂无剩余羊毛';
  return row('剩余羊毛',detail,action('出售剩余羊毛','sellSurplus',{disabled:!available,primary:available}));
}
const animalName=id=>game.sheep.find(s=>s.id===id)?.name||game.boarded.find(s=>s.id===id)?.name||'邻场种公羊';
const liveSheep=(key,value)=>'<span data-sheep-live="'+key+'">'+value+'</span>';
const hungerReading=s=>'饥饿 '+Math.round(s.hunger)+' / 100';
const thirstReading=s=>'口渴 '+Math.round(s.thirst)+' / 100';
const thirstDetail=s=>gameApi.thirstLabel(s)+(s.missing?'':s.drinking?' · 正在喝水':s.waterApproach?' · 正走向水槽':
  gameApi.needsWaterEscort(game,s)?' · 附近没有水槽':'');
function hungerDetail(s){
  const hunger=gameApi.hungerLabel(s);
  if(s.missing)return hunger+' · 等待找回';
  if(s.grazing)return hunger+(s.wildGrazing?' · 正在吃野草':' · 正在吃草');
  if(s.home)return hunger+' · 可在羊圈补饲';
  if(game.runningIn)return hunger+' · 正在归圈';
  if(s.guided)return hunger+' · 响应麦芽的指令';
  const plot=gameApi.sheepPasture(game,s);
  if(plot<0)return hunger+(s.mood?' · 跟随牧羊人':gameApi.nearbyWildGrass(game,s)?' · 附近有野草':' · 附近没有可吃的草');
  if(!gameApi.hasGrass(game,plot))return hunger+' · 这片草已经吃完';
  return hunger+(s.mood?' · 跟随牧羊人':'');
}
const sheepSummary=s=>gameApi.ageText(s)+' · '+(s.missing?'走失':s.home?'在羊圈':s.grazing?(s.wildGrazing?'正在吃野草':'正在吃草'):'在草地')+
  (s.pregnancy?' · 待产':'')+' · '+gameApi.hungerLabel(s)+' · '+thirstDetail(s);
const shearableCount=()=>game.sheep.filter(s=>gameApi.canShear(game,s)).length;
const shearingSummary=count=>count?count+' 只成年羊可剪毛':'归圈的成年羊毛量达到 '+gameApi.shearMinimumWool+' 可剪毛';
function updateSheepReadings(){
  if(panel!=='care')return;
  const body=$('panel-body');
  const sheep=game.sheep.find(s=>s.id===selected);
  if(sheep){
    const values={hunger:hungerReading(sheep),'hunger-detail':hungerDetail(sheep),thirst:thirstReading(sheep),'thirst-detail':thirstDetail(sheep)};
    for(const item of body.querySelectorAll('[data-sheep-live]')){
      const value=values[item.dataset.sheepLive];
      if(item.textContent!==value)item.textContent=value;
    }
    return;
  }
  for(const waterButton of body.querySelectorAll('[data-action="waterPen"]'))waterButton.disabled=!game.sheep.some(s=>gameApi.canWaterInPen(game,s));
  const shearButton=body.querySelector('[data-action="shearFlock"]');
  if(shearButton){
    const count=shearableCount();
    shearButton.disabled=!count;
    const summary=body.querySelector('#shear-summary'),label=shearingSummary(count);
    if(summary.textContent!==label)summary.textContent=label;
  }
  for(const item of body.querySelectorAll('[data-sheep-summary]')){
    const s=game.sheep.find(a=>a.id===Number(item.dataset.sheepSummary));
    if(s){const value=sheepSummary(s);if(item.textContent!==value)item.textContent=value;}
  }
}
function animalPanel(s){
  const wool=game.rank>=3?row('毛量 '+s.wool+' / 100',s.home?'成年羊的毛量达到 '+gameApi.shearMinimumWool+' 后可以剪毛。':'回到圈里才能剪毛。',action('剪毛','shear',{value:s.id,disabled:!gameApi.canShear(game,s)})):'';
  const family = s.parents?row('亲代','母羊 '+animalName(s.parents[0])+' · 公羊 '+animalName(s.parents[1]),action('查看家谱','family',{value:s.id})):'';
  const parenting=game.built.nursery&&s.sex==='母'&&s.age>=7 ?
    '<h3>繁殖</h3>'+(s.pregnancy?'<p>待产第 '+s.pregnancy.days+' / 3 日。'+(s.comfort<55?'舒适度达到 55 后才会继续待产。可以补饲和补水。':'每天日结推进，保持舒适度至少 55。')+'</p>':s.recovery?'<p>产后恢复还需 '+s.recovery+' 日。</p>':
    '<p>成年亲代舒适度至少 60。羔羊出生后需 3 个照料日长成青年。</p>'+row('邻场预约',game.firstPair?'45 金币。优先使用无近亲记录的公羊。':'首胎可免费预约。',action('确认配对','pair',{value:s.id+',neighbor',disabled:s.comfort<60||s.missing}))+
    game.sheep.filter(a=>a.age>=7&&a.sex==='公').map(a=>row(a.name,'本场公羊 · 舒适度 '+a.comfort,action('配对','pair',{value:s.id+','+a.id}))).join('')):'';
  return action('返回羊群','group')+'<div class="hero-row"><span class="portrait">'+icon('sheep')+'</span><div><strong>'+s.name+'</strong><small>'+gameApi.ageText(s)+' · '+s.sex+' · '+s.temper+'</small></div></div>'+
    flockWishPanel(game,panelUi,s.id)+
    row('舒适度 '+s.comfort+' / 100','亲密度 '+s.bond+' / 100',game.flockWish?.sheepId===s.id&&game.flockWish.kind==='pet'&&!game.flockWish.done?'':action('摸摸它','pet',{value:s.id,disabled:s.petted===game.day||s.missing}))+
    row(liveSheep('hunger',hungerReading(s)),liveSheep('hunger-detail',hungerDetail(s)))+
    row(liveSheep('thirst',thirstReading(s)),liveSheep('thirst-detail',thirstDetail(s)))+
    stack(action('近看这只羊','inspectSheep',{value:s.id,disabled:s.missing}))+wool+family+parenting+(game.rank>=7?row('邻场寄养',game.firstPair?'12 金币 · 保留个体与家谱':'首胎准备期间免费',action('寄养','board',{value:s.id,disabled:!s.home||s.age<7||s.pregnancy||s.missing})):'');
}
function eventPanel(){
  const e=game.event;
  if(!e)return '<p>羊群和林地都很平静。</p>';
  if(e.type==='missing'){
    const c=e.clue,found=c>=e.sites.length;
    return '<div class="event"><strong>'+animalName(e.sheep)+' 还没回来</strong><p>'+(found?'已经找到它。走近安抚，跟着一起回圈。':'沿草地上的金色标记找线索。已查看 '+c+' / '+e.sites.length+'。')+'</p></div>'+
      stack(action(found?'安抚绵羊':'查看线索',found?'soothe':'clue',{primary:true}),action('让麦芽带路','trail',{disabled:found||!game.dog}),action('请邻居协寻','assist',{disabled:!!gameApi.assistWait(game)}))+
      '<p id="assist-wait"></p>';
  }
  const warmed=game.built.warm;
  return '<div class="event"><strong>'+(e.night?'夜里有狼靠近':'林边有狼')+'</strong><p'+(warmed?'':' id="wolf-setup-hint"')+'>'+
    (warmed?'点灯并派麦芽警戒，羊全部归圈后关门。':'先搭暖草羊舍，即可在下方点灯和派麦芽警戒。')+'</p></div>'+
    (!warmed?stack(action('搭建暖草羊舍','build',{value:'warm',disabled:!pending(game).some(work=>work.id==='warm'),primary:true})):'')+
    '<div class="wolf-defenses" role="group" aria-label="圈门布防"'+(warmed?'':' aria-describedby="wolf-setup-hint"')+'>'+
    '<div><strong>巡查灯</strong>'+action(e.lit?'已点亮':'点亮巡查灯','light',{disabled:e.lit||!warmed,primary:warmed&&!e.lit})+'</div>'+
    '<div><strong>麦芽警戒</strong>'+action(e.guard?'警戒中':e.night?'派麦芽巡逻':'让麦芽警戒','guard',{disabled:e.guard||!warmed||!game.dogOwned,primary:warmed&&!e.guard})+'</div></div>'+
    row('羊群清点','<span id="wolf-home-count" aria-live="polite"></span>',action('召回羊群','wolfRecall'))+
    stack(action('关闭圈门','close',{primary:true,disabled:!e.lit||!e.guard||gameApi.homeCount(game)<game.sheep.length}));
}
const watchUnlocked=()=>game.rank>=gameApi.nightDefenseRank&&game.built.warm;
const dogWatchAvailable=()=>isNight(game)&&watchUnlocked()&&!game.event&&game.dogOwned;
const dogNightState=()=>String(dogWatchAvailable());
function dogWatchButton(){
  return action(game.nightWatch?.patrol?'结束巡逻':'派麦芽巡逻','nightDefense',{value:'patrol',primary:!game.nightWatch?.patrol});
}
const watchStage=()=>isNight(game)?'night':ranchLight(game).phase==='dusk'?'dusk':'return';
function nightPanel(stage){
  const night=stage==='night';
  const text=stage==='dusk'?'19:10 入夜。可以趁天亮把羊群赶回圈。':!night||game.rank<gameApi.nightDefenseRank?'羊群归圈、牧场事务办完后，可在白天自动日结。':
    !game.built.warm?'搭建暖草羊舍后，可以在夜里点灯并安排麦芽巡逻。':
    '夜里狼容易靠近。羊回到圈里会更安全，圈门亮灯、麦芽巡逻也能降低来访机会。';
  return '<p>'+text+'</p>'+row('羊群归圈','<span id="night-home-count" class="night-watch-count" aria-live="polite"></span>',
    action('召回羊群','nightRecall',{primary:true}))+
    (night&&watchUnlocked()?'<div class="wolf-defenses" role="group" aria-label="夜间布防"><div><strong>圈门巡查灯</strong>'+
      action(game.nightWatch?.lit?'熄灭巡查灯':'点亮巡查灯','nightDefense',{value:'light',primary:!game.nightWatch?.lit})+
      '</div><div><strong>麦芽巡逻</strong>'+(game.dogOwned?dogWatchButton():'<small>领养麦芽后开放</small>')+'</div></div>':'');
}
function updateNightActions(home,total,light,closeStatus){
  const stage=watchStage(),night=stage==='night',dusk=stage==='dusk';
  const wolf=game.event?.type==='wolf';
  const canWatch=watchUnlocked();
  const visible=game.rank>=2&&!panel&&(wolf||!game.event&&(night&&canWatch||home<total&&(night||dusk||closeStatus!==null)));
  show('night-reminder',visible);
  if(visible){
    $('night-reminder').dataset.wolf=String(wolf);
    const timeHint=dusk?'天快黑了':night?(light.minute<dayStart?(light.phase==='dawn'?'天快亮了':'已过午夜'):'天黑了'):'';
    text('night-reminder-text',wolf?'狼靠近牧场了':home<total?(timeHint?timeHint+'，':'')+'还有 '+(total-home)+' 只羊在圈外':'羊群已归圈');
    text('open-night-watch',wolf?'处理狼来访':dusk?'黄昏归圈':night?'夜间值守':'羊群归圈');
  }
  if(panel!=='night'||!$('night-home-count'))return;
  if(watchPhase!==stage){renderPanel();return;}
  text('night-home-count',home+' / '+total+' 只已归圈');
  const button=$('panel-body').querySelector('[data-action="nightRecall"]');
  button.disabled=home===total||game.runningIn;
  if(button.textContent!==(game.runningIn?'归圈中':'召回羊群'))button.textContent=game.runningIn?'归圈中':'召回羊群';
}
function updateEventActions(){
  if(panel!=='event'||!game.event)return;
  const body=$('panel-body');
  if(game.event.type==='wolf'){
    const count=$('wolf-home-count');
    if(!count)return;
    const home=gameApi.homeCount(game),all=home===game.sheep.length;
    text('wolf-home-count',home+' / '+game.sheep.length+' 只已归圈');
    const recallButton=body.querySelector('[data-action="wolfRecall"]');
    recallButton.disabled=all||game.runningIn;
    const label=game.runningIn?'归圈中':'召回羊群';
    if(recallButton.textContent!==label)recallButton.textContent=label;
    body.querySelector('[data-action="close"]').disabled=!all||!game.event.lit||!game.event.guard;
    return;
  }
  const wait=gameApi.assistWait(game);
  const control=body.querySelector('[data-action="assist"]');
  if(!control)return;
  control.disabled=!!wait;
  text('assist-wait',wait?'再等 '+wait+' 秒即可请邻居协寻。':'');
  show('assist-wait',!!wait);
}
function facilityRow(id){
  const place=gameApi.facilities[id];
  const active=game.built[id];
  const text=active?(id==='barn'?'谷物库存 '+game.grain+' / '+gameApi.grainCapacity+'。'+(game.farm.firstHarvest?'谷物补贴已结束，可以种植作物或使用现有库存。':gameApi.harvestRate(game)?'每天日结时入库 '+gameApi.harvestRate(game)+' 份，额满为止。':'冬季休耕，可以使用库存。'):'饲料库存 '+game.meal+' / '+gameApi.mealCapacity+'。两份谷物磨成一袋。')
    :game.rank<place.rank?'牧场 '+place.rank+' 级开放。':id==='mill'&&(!game.built.barn||!game.built.bridge)?'先启用谷仓，再修通北桥。':'专项 '+place.cost+' 金币，由牧场拨款。';
  return row(place.name,text,active?'':action('启用','commission',{value:id,disabled:!gameApi.facilityReady(game,id)}));
}
const chapterLinks={
  home:['查看羊群','openCare'],feed:['查看羊群','openCare'],graze:['查看草场','chapterMap'],rotate:['查看草场','chapterMap'],
  order:['查看订单','diaryChapter',1],dog:['查看麦芽','openDog'],drive:['查看麦芽','openDog'],escort:['查看麦芽','openDog'],
  found:['查看事件','event'],wolf:['查看事件','event'],pair:['查看羊群','openCare'],lamb:['查看羊群','openCare'],
  family:['查看羊群','openCare'],check:['去巡查','diaryChapter',3],build:['查看改造','openBuild'],
};
function chapterGuide(){
  if(game.free)return row('自由经营','继续轮牧、照料羊群和改造牧场。');
  const tasks=chapterChecklist(game);
  const count=tasks.filter(item=>item.done).length;
  return '<h3 class="diary-section-title">'+profile(game).name+' <small>'+count+' / '+tasks.length+'</small></h3><ul class="chapter-tasks">'+
    tasks.map(({id,label,done})=>{
      const [link,command,value]=chapterLinks[id]||[];
      const detail=id==='order'&&!done?'<small>已有 '+game.wool+' 份 · 需 '+gameApi.orderAmount(game)+' 份羊毛</small>':'';
      return '<li data-done="'+done+'"><span class="task-mark" role="img" aria-label="'+(done?'已完成':'待完成')+'">'+(done?'✓':'')+'</span><span>'+label+detail+'</span>'+
        (!done&&link?action(link,command,{value}):'')+'</li>';
    }).join('')+'</ul>'+(ready(game)?stack(action('申请评级','promote',{primary:true})):'');
}
function hayFeedButton(){return action('用干草补饲','feedHay',{disabled:game.fed||!game.hay||!gameApi.homeCount(game)});}
function hayBarnRow(){
  if(!game.built.barn)return '';
  const {field,reason}=gameApi.hayHarvest(game);
  return row('储备干草 '+game.hay+' / '+gameApi.hayCapacity+' 捆',reason||field.name+'可收 1 捆，消耗 '+gameApi.hayCutCost+' 点草量。',
    action('收割','cutHay',{disabled:!field}))+
    '<p>一捆干草可让圈内羊的饥饿值各降 42 点，适合留到雨雪天。与基础草料共用每天一次的补饲额度。</p>'+
    stack(hayFeedButton());
}
function renderDiary(){
  const area=$('diary-page');
  diaryPage=Math.min(diaryPage,diaryLength()-1);
  const original=area.contains(document.activeElement)?document.activeElement:null;
  const focusToken=original?.dataset?.action?[original.dataset.action,original.dataset.value]:null;
  const sections=[
    ()=>'<p>第 '+game.day+' 天 · '+gameApi.seasons[game.season].name+'季 · '+gameApi.weather[currentWeather(game)].name+'</p>'+
      flockWishPanel(game,panelUi)+chapterGuide()+
      '<p>羊会自己吃正式草场的草，也会吃已开放土地上的野草。野草草量较少，吃完会在原地慢慢长回来。</p>'+
      (game.pasture<1?'<p>西岸轮牧地在牧场 6 级建设轮牧草场后开放。</p>':'')+
      gameApi.grazingPlots.map((field,i)=>gameApi.pastureOpen(game,i)?row(field.name,
        (gameApi.hasGrass(game,i)?'草量 '+gameApi.grassAmount(game,i)+' / 100':'草已吃完，次日会恢复')+
        (game.plot===i?' · 已安排为放牧地':''),
        action('安排','plot',{value:i,disabled:game.rank<2||game.lastPlotDay===game.day||game.plot===i&&game.task.rotationPlot===i})):'' ).join('')+
      stack(...gameApi.grazingPlots.flatMap((field,i)=>gameApi.pastureOpen(game,i)?[action('带羊去'+field.name,'lead',{value:i,disabled:game.reward||!gameApi.hasGrass(game,i)})]:[]))+
      '<p>羊渴了会自己去附近的水槽。离水槽太远时，可以打开大地图，带羊过去喝水。夏季和晴天口渴更快。</p>'+
      stack(...gameApi.ranchWaterPoints(game).filter(point=>gameApi.waterOpen(game,point)).map(point=>action('去'+point.name,'water',{value:point.id,disabled:game.reward&&!point.pen})))+
      stack(action('简易归圈','recall',{disabled:game.rank<2||game.reward})),
    ()=>(game.rank>=3?woolOrderRow()+stack(action('普通出售','sell',{disabled:!game.wool}),action('查看羊群','openCare')):'<p>牧场达到 3 级后开放剪毛和羊毛订单。</p>')+
      diaryShopOrder(game,panelUi)+chickenOrderRow(game,panelUi)+duckOrderRow(game,panelUi)+gooseOrderRow(game,panelUi),
    ()=>'<p>谷仓储存收成，磨坊把原粮加工成羊群饲料。</p>'+
      facilityRow('barn')+hayBarnRow()+facilityRow('mill')+
      (game.rank>=6?row('农田与仓储',farm.cropStock(game)+' / '+farm.cropCapacity(game)+' 份作物'+
        (game.built.barn&&!game.farm.firstHarvest?' · 首次收获前仍有谷物补贴':''),
        action('查看农田','openFarm',{primary:true}))+row('种子',farm.cropEntries.map(([id,c])=>c.name+' '+game.farm.seeds[id]).join(' · ')):'')+
      batchFeedPanel(game,panelUi)+
      (game.built.mill?stack(action('磨一袋饲料','grind',{disabled:game.grain<2||game.meal>=gameApi.mealCapacity,primary:true}),
        action('加工玉米','grind',{value:'corn',disabled:farm.cropStock(game,'corn')<2||game.meal>=gameApi.mealCapacity}),
        action('加工小麦','grind',{value:'wheat',disabled:farm.cropStock(game,'wheat')<2||game.meal>=gameApi.mealCapacity}),
        action('用谷物饲料喂羊','meal',{disabled:game.fed||!game.meal||!gameApi.homeCount(game)})):''),
    ()=>(game.event?'<div class="event"><strong>今天有一件事等你处理</strong>'+stack(action('查看事件','event',{primary:true}))+'</div>':'')+
      row(game.free?'自由经营':objective(game)?'经营里程碑已完成':'完成本级经营目标',game.free?'可继续培养羊群。':'牧场 '+game.rank+' 级 · '+profile(game).goal,ready(game)?action('申请评级','promote',{primary:true}):'')+
      (game.free?row('溪边巡护',activePatrol(game)?'雨后发现落枝，已清理 '+game.patrol.cleared.length+' / '+patrolSites.length+' 处。':
        '雨停后的清晨可发现落枝。',action('查看巡护','openPatrol')):'')+
      (game.rank===12?row('牧场年检','确认桥、果园、水槽皆已交付。',action(game.task.checked?'已检查':'设施巡查','check',{disabled:game.task.checked})):'' )+
      (game.diary.length?game.diary.slice(0,10).map(entry=>row('第 '+entry.day+' 天 · '+gameApi.seasons[entry.season].name+'季',entry.note)).join(''):'<p>完成第一次日结后，经营记录会写在这里。</p>'),
    ()=>crewPanel(game,panelUi,gameApi),
    ()=>winterSupplyPanel(game,panelUi)+supplyPanel(game,panelUi),
  ];
  area.innerHTML=diaryPage===largeFarmDiaryPage()?'<h2>松林大农场</h2>'+largeFarmPanel(game,panelUi):
    diaryPage===nurseryDiaryPage()?'<h2>松林孵化间</h2>'+nurseryPanel(game,panelUi,{remote:true})+(compost.compostUnlocked(game)?row('堆肥','用旧铺料熟成堆肥，给农田施用。',action('查看堆肥','openCompost')):''):
    diaryPage===gooseDiaryPage()?'<h2>林缘鹅苑</h2>'+goosePanel(game,panelUi,{remote:true}):
    diaryPage===duckDiaryPage()?'<h2>溪边鸭栏</h2>'+duckPanel(game,panelUi,{remote:true}):
    diaryPage===coopDiaryPage()?'<h2>松林鸡舍</h2>'+chickenPanel(game,panelUi,{remote:true}):
    '<h2>'+diaryChapters[diaryPage]+'</h2>'+sections[diaryPage]();
  const chapters=diaryChapters.slice(0,coopDiaryPage()).concat('松林鸡舍','溪边鸭栏','林缘鹅苑','松林孵化间','松林大农场').slice(0,diaryLength());
  const menu=$('diary-chapters');
  menu.replaceChildren(...chapters.map((label,i)=>new Option((i+1)+' · '+label,i)));
  menu.value=String(diaryPage);
  text('page-index',String(diaryPage+1)+' / '+diaryLength());
  $('prev-page').disabled=diaryPage===0;
  $('next-page').disabled=diaryPage===diaryLength()-1;
  if(focusToken){
    const replacement=[...area.querySelectorAll('[data-action]')].find(b=>b.dataset.action===focusToken[0]&&b.dataset.value===focusToken[1]);
    (replacement&&!replacement.disabled?replacement:area).focus({preventScroll:true});
  }
}
function turnDiary(direction){
  const target=diaryPage+direction;
  if(target<0||target>=diaryLength())return;
  diaryPage=target;
  const area=$('diary-page');
  renderDiary();
  area.scrollTop=0;
  area.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const cover=document.querySelector('.diary-cover');
    cover.querySelector('.diary-sheet')?.remove();
    const leaf=document.createElement('div');
    leaf.className='diary-sheet';leaf.style.transformOrigin=direction>0?'left center':'right center';
    cover.append(leaf);
    const motion=leaf.animate([{transform:'rotateY(0deg)',opacity:.98,offset:0},{transform:'rotateY(0deg)',opacity:.98,offset:.14},{transform:'rotateY('+(-direction*112)+'deg)',opacity:.16,offset:1}],{duration:535,easing:'cubic-bezier(.24,.69,.3,1)'});
    motion.finished.then(()=>leaf.remove(),()=>leaf.remove());
  }
}
function openDiaryChapter(page){
  if(!Number.isInteger(page)||page<0||page>=diaryLength())return;
  diaryPage=page;
  openPanel('book');
  const area=$('diary-page');
  area.scrollTop=0;
  area.focus({preventScroll:true});
}
function dogEnrollmentRow(){
  const {rank,cost}=gameApi.kennel;
  if(game.dogOwned)return row('犬舍','已建成 · 麦芽已加入牧场。');
  const detail=game.rank<rank?'牧场达到 '+rank+' 级后开放。':'需要 '+cost+' 金币，当前有 '+game.coins+' 金币。';
  return row('犬舍与麦芽',detail,
    action('建犬舍并领养','adoptDog',{primary:true,disabled:!gameApi.canAdoptDog(game)}));
}
const dogInteractions=[['摸摸麦芽','pet'],['喂零食 · '+gameApi.dogTreatCost+' 金币','treat'],['丢球','fetch'],['原地等候','stay'],['叫回来','call']];
function dogStatus(){
  const pup=game.pup;
  if(pup.command)return '正在执行训练指令';
  if(pup.trail)return '正在循线索找羊';
  if(game.nightWatch?.patrol)return '正在圈门外来回巡逻';
  if(gameApi.dogWatching(game))return '正在羊圈外警戒';
  if(pup.foraging)return pup.foraging.returning?'正叼着蘑菇回来':pup.foraging.pickAt?'正在采蘑菇':'正在跑向树林';
  if(pup.fetch)return pup.fetch.returning?'正叼着球回来':'正在追球';
  if(pup.waiting)return '正在原地等候';
  if(game.seconds<(pup.affectionUntil||0))return pup.affection==='treat'?'正在吃零食':'正在开心地摇尾巴';
  return '跟在牧羊人身边';
}
function updateDogReadings(){
  if((panel!=='dog'&&panel!=='dogQuick')||!game.dogOwned||!$('dog-status'))return;
  text('dog-status',dogStatus());
  text('dog-bond',game.pup.bond+' / 100');
  const mushroomButton=$('panel-body').querySelector('[data-action="forageMushrooms"]');
  if(mushroomButton){
    const reason=gameApi.mushroomCommandReason(game);
    mushroomButton.disabled=Boolean(reason);
    mushroomButton.title=reason;
    const plots=gameApi.ripeMushroomPlots(game).length;
    text('mushroom-availability',game.pup.foraging?'麦芽正在采集这一批蘑菇。':reason&&plots?reason:plots?plots+' 片树林有蘑菇。麦芽会去最近的一片。':'雨停后的两天里，可以在树林采蘑菇。');
  }
  const away=gameApi.dist(game.player,game.pup)>3;
  text('dog-interaction-hint',away?'麦芽离得有点远，可以先叫它回来。':'每天第一次摸摸、喂零食或捡球都会增加亲密度。');
  for(const button of $('panel-body').querySelectorAll('[data-action="dogInteraction"]')){
    const reason=gameApi.dogActionReason(game,button.dataset.value);
    button.disabled=Boolean(reason);
    button.title=reason;
  }
}
function positionDogMenu(){
  if(panel!=='dogQuick'||!dogMenuAnchor)return;
  const card=$('panel'),width=canvas.clientWidth,height=canvas.clientHeight;
  const x=dogMenuAnchor.x*width,y=dogMenuAnchor.y*height;
  const above=y-card.offsetHeight-14;
  card.style.setProperty('--dog-left',Math.round(gameApi.clamp(x-card.offsetWidth*.5,8,width-card.offsetWidth-8))+'px');
  card.style.setProperty('--dog-top',Math.round(gameApi.clamp(above>=8?above:y+16,8,height-card.offsetHeight-8))+'px');
}
function openDogMenu(event){
  const rect=canvas.getBoundingClientRect();
  dogMenuAnchor={x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height};
  openPanel('dogQuick');
  $('close-panel').focus({preventScroll:true});
}
window.addEventListener('resize',positionDogMenu);
function renderPanel(){
  if(panel==='book'){renderDiary();return;}
  if(panel==='counter'){
    const body=$('shop-counter-body');
    const before=document.activeElement?.dataset?.action;
    const greeting=shopGreeting();
    body.innerHTML=shopTopic?shopConversation(game,shopTopic,panelUi,greeting):shopPanel(game,shopTab,panelUi,true,greeting);
    if(before==='shopTab')body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    return;
  }
  let html='';
  if(panel==='care'){
    const s=game.sheep.find(a=>a.id===selected);
    const home=gameApi.homeCount(game);
    const feedReady=game.rank===1?home===game.sheep.length:home>0;
    const shearable=game.rank>=3&&!s?shearableCount():0;
    html=s?animalPanel(s):flockWishPanel(game,panelUi)+
      '<p>'+game.sheep.length+' / '+gameApi.capacity(game)+' 个在场羊位。'+(game.rank===1?'等四只羊都进圈，再一起喂草。':'回圈后可以补饲，点「档案」可查看个体状态。')+'</p>'+
      stack(action(game.fed?'今天已喂草':'喂基础草料','feed',{disabled:game.fed||!feedReady,primary:true}),
        ...(game.rank>=2?[action('给圈内羊补水','waterPen',{disabled:!game.sheep.some(s=>gameApi.canWaterInPen(game,s))})]:[]),
        action('加餐 · 15','extra',{disabled:game.fed||game.coins<15||!feedReady}),action('简易归圈','recall',{disabled:game.rank<2||game.reward}),...(game.built.barn&&game.hay?[hayFeedButton()]:[]),...(game.built.mill?[action('用谷物饲料喂羊','meal',{disabled:game.fed||!game.meal||!home})]:[]))+
      (game.rank>=3?row('剪毛','<span id="shear-summary" aria-live="polite">'+shearingSummary(shearable)+'</span>',action('一键剪毛','shearFlock',{disabled:!shearable}))+woolOrderRow()+surplusWoolRow():'' )+
      game.sheep.map(a=>row(a.name,'<span data-sheep-summary="'+a.id+'">'+sheepSummary(a)+'</span>',action('档案','select',{value:a.id}))).join('')+
      (game.rank>=6?row('引入成年羊','70 金币 · 需要空余位置',action('引入','adopt',{disabled:game.coins<70})):'' )+
      game.boarded.map(a=>row(a.name,'邻场寄养',action('接回','unboard',{value:a.id}))).join('');
  }
  if(panel==='dog'){
    dogNightSignature=dogNightState();
    html=!game.dogOwned?dogEnrollmentRow():
      '<div class="hero-row"><span class="portrait">'+icon('paw')+'</span><div><strong>麦芽</strong><small id="dog-status">'+dogStatus()+'</small></div></div>'+
      row('亲密度 <span id="dog-bond">'+game.pup.bond+' / 100</span>','亲密度越高，执行放牧指令后的休息越短。')+
      row('<span class="mushroom-heading">'+icon('mushroom')+'雨后采菇</span>','<span id="mushroom-availability"></span>',action('派麦芽采蘑菇','forageMushrooms',{primary:true,disabled:!!gameApi.mushroomCommandReason(game)}))+
      (game.mushrooms?row('采回的蘑菇',game.mushrooms+' 朵 · 每朵 '+gameApi.mushroomPrice+' 金币',action('出售蘑菇','sellMushrooms')):'')+
      (dogWatchAvailable()?row('夜间巡逻','麦芽会沿圈门前的围栏来回巡逻。',dogWatchButton()):'')+
      '<h3>日常互动</h3><p id="dog-interaction-hint"></p>'+
      stack(...dogInteractions.map(([label,value])=>action(label,'dogInteraction',{value,disabled:!!gameApi.dogActionReason(game,value)})),action('近看麦芽','inspectDog'))+
      '<h3>放牧指令</h3>'+
      (pending(game).some(work=>['drive','gather','escort'].includes(work.id))?stack(action('查看训练','openBuild')):'')+
      ['驱赶','集合','护送'].map((label,i)=>row(label,['绕到羊群外侧，帮它们向圈门移动。','在标记处集合分散的小队。','沿安全路线护送最多 4 只羊。'][i],action(i<game.dog?'下达指令':'待训练','dog',{value:i+1,disabled:i>=game.dog}))).join('')+
      (game.rank>=5?row('找羊','循线索带路。',action('找羊','trail',{disabled:game.event?.type!=='missing'})):'');
  }
  if(panel==='coop'){
    coopSignature=coopState();
    html=(poultry.coopBuilt(game)?stack(action('近看小鸡','inspectBird',{value:'chicken'})):'')+chickenPanel(game,panelUi);
  }
  if(panel==='ducks'){
    duckSignature=duckState();
    html=(ducks.duckYardBuilt(game)?stack(action('近看鸭子','inspectBird',{value:'duck'})):'')+duckPanel(game,panelUi);
  }
  if(panel==='geese'){
    gooseSignature=gooseState();
    html=(geese.gooseYardBuilt(game)?stack(action('近看白鹅','inspectBird',{value:'goose'})):'')+goosePanel(game,panelUi);
  }
  if(panel==='nursery'){
    nurseryNearby=nursery.nearNursery(game);
    html=nurseryPanel(game,panelUi);
  }
  if(panel==='compost')html=compostPanel(game,panelUi);
  if(panel==='largeFarm')html=largeFarmPanel(game,panelUi);
  if(panel==='build'){
    const items=pending(game);
    html=stack(action('土地扩建','openLands'),action('羊圈扩建','openEnclosure'),...(poultry.coopUnlocked(game)?[action('松林鸡舍','openCoop'),action('溪边鸭栏','openDuckYard')]:[]),...(ducks.duckYardUnlocked(game)?[action('林缘鹅苑','openGooseYard')]:[]),...(geese.gooseYardUnlocked(game)?[action('松林孵化间','openNursery')]:[]),...(compost.compostUnlocked(game)?[action('堆肥','openCompost'),action('松林大农场','openLargeFarm')]:[]),...(game.rank>=6?[action('农田与商店','openFarm',{primary:true})]:[]))+dogEnrollmentRow()+
      row('建饮水槽',game.rank<gameApi.waterBuildRank?'牧场 '+gameApi.waterBuildRank+' 级开放。':
        gameApi.waterBuildCost+' 金币 / 座 · 在已解锁草场附近选址'+(game.builtTroughs.length?' · 已建 '+game.builtTroughs.length+' 座':''),
        action('选择位置','planWater',{disabled:game.rank<gameApi.waterBuildRank||!largeMap}))+
      '<p>下列训练与工程由专项拨款覆盖。</p>'+
      (items.length?items.map(w=>row(w.name,w.detail+' 专项 '+w.cost+' 金币。'+(w.id==='drive'&&!game.dogOwned?' 先建犬舍并领养麦芽。':''),action(w.id==='drive'||w.id==='gather'||w.id==='escort'?'训练':'施工','build',{value:w.id,primary:true,disabled:w.id==='drive'&&!game.dogOwned}))).join(''):'<p>本级没有待做的建设或训练。</p>')+
      '<h3>牧场进度</h3>'+
      row('羊圈',['木栏羊圈','遮雨羊棚','暖草羊舍'][game.pen]+' · '+gameApi.capacity(game)+' 位')+
      row('草场',['山谷牧地','轮牧草场','丰草牧场'][game.pasture])+
      row('北溪桥',['待修复','桥基已平整','已通行'][game.projects.bridge])+
      row('野花果园',['待规划','已清理','已栽种'][game.projects.orchard])+
      row('山泉水槽',['待规划','引水渠完工','水槽已完工'][game.projects.trough])+facilityRow('barn')+facilityRow('mill');
  }
  if(panel==='dogQuick'){
    dogNightSignature=dogNightState();
    const rescue=game.event?.type==='missing'&&game.event.clue<game.event.sites.length&&game.dog;
    const wolf=game.event?.type==='wolf';
    html='<p class="dog-quick-status"><span id="dog-status"></span> · 亲密度 <strong id="dog-bond"></strong></p>'+
      stack(...dogInteractions.map(([label,value])=>action(label,'dogInteraction',{value,disabled:!!gameApi.dogActionReason(game,value)})),
        ...(rescue?[action('找羊带路','trail',{primary:true})]:[]),
        ...(dogWatchAvailable()?[dogWatchButton()]:[]),
        ...(wolf?[game.built.warm?action(game.event.guard?'警戒中':'让麦芽警戒','guard',{primary:true,disabled:game.event.guard}):
          action('处理狼来访','event',{primary:true})]:[]))+
      '<p class="dog-quick-hint" id="dog-interaction-hint"></p>'+
      stack(action('近看麦芽','inspectDog'),action('更多指令','openDog'));
  }
  if(panel==='farm'){
    fieldSignature=fieldState();
    text('panel-title',selectedField?.name||title.farm);
    html=farmPanel(game,selectedField,panelUi);
  }
  if(panel==='shop'){
    lastShopRange=farm.nearShop(game);
    html=shopPanel(game,shopTab,panelUi);
  }
  if(panel==='crew'){
    crewSignature=crewState();
    html=crewPanel(game,panelUi,gameApi);
  }
  if(panel==='enclosure'){
    enclosureSignature=enclosureState();
    html=enclosurePanel(game,panelUi,gameApi);
  }
  if(panel==='dayclose'){
    const outside=game.sheep.length-gameApi.homeCount(game);
    html='<p>'+(outside?'还有 '+outside+' 只羊在外面。可以直接召回，归圈后再结束今天。':'羊群已全部归圈，可以结束今天。')+'</p>'+
      stack(outside?action('召回羊群','recall',{primary:true}):action('结束今天','finishDay',{primary:true}),action('查看羊群','openCare'));
  }
  if(panel==='workclose'){
    workCloseSignature=workCloseState();
    const shifts=todayShifts();
    const summary=outstandingShifts().length?'仍有待开始或进行中的任务。可以等工人完成，或结束今天并保留已完成的工作。':
      shifts.some(w=>w.phase==='blocked')?'有任务已暂停，可以查看排班再调整。':'今天的排班任务已完成。';
    html='<p>'+summary+' 羊全部归圈后即可日结。</p>'+
      shifts.map(w=>row(staff.jobs[w.role].name,workerStatus(game,w))).join('')+
      stack(action('查看排班','openCrew'),action('结算今天','finishWorkDay',{primary:true}));
  }
  if(panel==='lands'){
    html='<p>现有金币 '+game.coins+'。购入土地后可以进入该区域，并使用新草场。</p>'+
      gameApi.lands.map((land,i)=>{
        if(gameApi.landOpen(game,land.id))return row(land.name,'已解锁 · '+land.detail);
        const need=game.rank<land.rank?'牧场 '+land.rank+' 级开放。':
          i>0&&!gameApi.landOpen(game,gameApi.lands[i-1].id)?'先购入'+gameApi.lands[i-1].name+'。':'';
        return row(land.name,land.cost+' 金币 · '+land.detail+(need?' '+need:''),
          action('购入','buyLand',{value:land.id,disabled:!gameApi.canBuyLand(game,land.id),primary:true}));
      }).join('')+stack(action('查看土地全览','atlas'))+
      (poultry.coopUnlocked(game)?row('松林鸡舍','鸡舍工程与养殖日程',action('查看鸡舍','openCoop')):'');
  }
  if(panel==='weather'){
    const sky=currentWeather(game),today=gameApi.weather[sky];
    const tonightSky=nightForecast(game),tonight=gameApi.weather[tonightSky];
    const tomorrow=gameApi.weatherForecast(game);
    const forecast=gameApi.weather[tomorrow.weather];
    const {growth,fallow,recovery}=gameApi.pastureClimate(game);
    const soil=game.season===1?' · 土壤干燥 '+game.soilDryness+' / 100':'';
    const actual={
      sun:game.season===1?'夏季晴天会加快羊群口渴。持续晴朗时土壤会变干，草场会发黄。':'晴天会加快羊群口渴。',
      cloud:'阴影变柔和，移动速度照常。',
      rain:'移动速度为晴天的 90%。雨水可缓解干旱，日结草量额外恢复 '+gameApi.rainGrowth+' 点。天气舒适度损耗为 '+(game.pen?4:8)+' 点。',
      snow:'移动速度为晴天的 85%，积雪时草场恢复更慢。天气舒适度损耗为 '+(game.pen===2?2:10)+' 点。',
    };
    const light=ranchLight(game);
    weatherSignature=sky+':'+light.phase;
    const clearNight=light.phase==='night'&&sky==='sun';
    html='<div class="weather-now"><span class="weather-art" id="weather-now-icon">'+icon(clearNight?'moon':today.icon)+'</span><div><strong id="weather-now-phase">'+today.name+' · '+light.label+'</strong><small>'+
      gameApi.seasons[game.season].name+'季 · 第 '+game.day+' 天 · <time id="weather-now-time">'+formatRanchTime(light.minute)+'</time></small></div></div><p>'+(clearNight?'晴夜可见月亮和星星。':actual[sky])+'</p>'+
      row('今日时钟','<span class="clock-detail" id="clock-detail">'+clockDetail(light)+'</span>')+
      row('今夜天气',tonight.name,'<span class="weather-tomorrow">'+icon(tonightSky==='sun'?'moon':tonight.icon)+'</span>')+
      row('草场日结', (growth<0?'常规草量减少 '+(-growth):'常规草量恢复 '+growth)+' 点 · 休耕额外恢复 '+fallow+' 点'+soil)+
      row('耗尽草场', '过夜后恢复至至少 '+recovery+' 点')+
      row('明日天气',gameApi.seasons[tomorrow.season].name+'季 · '+forecast.name+(gameApi.mushroomsExpected(game)?' · 林间预计长出蘑菇':''),'<span class="weather-tomorrow">'+icon(forecast.icon)+'</span>');
  }
  if(panel==='event')html=eventPanel();
  if(panel==='night'){
    watchPhase=watchStage();
    text('panel-title',watchPhase==='dusk'?'黄昏归圈':watchPhase==='night'?title.night:'羊群归圈');
    html=nightPanel(watchPhase);
  }
  if(panel==='patrol'){
    patrolSignature=patrolState();
    if(activePatrol(game))html='<p>已清理 '+game.patrol.cleared.length+' / '+patrolSites.length+' 处。全部清理可领取 '+patrolReward+' 金币。</p>'+
      stack(action('看大地图','patrolMap',{disabled:!largeMap||!!game.event}))+
      patrolSites.map(site=>{
        if(!patrolSitePending(game,site))return row(site.name,'已清理');
        const near=nearPatrolSite(game,site),traveling=!near&&goingToPatrol(site);
        return row(site.name,near?'已到达':traveling?'牧羊人正在路上':'有落枝待清理',
          action(near?'清理落枝':traveling?'前往中':'前往','patrolSite',{value:site.id,disabled:!!game.event||traveling,primary:near}));
      }).join('')+(game.event?'<p>请先处理当前的牧场事件。</p>':'');
    else html=game.patrol?'<p>最近一次巡护已完成，已领取 '+patrolReward+' 金币。下一季雨停后可安排新的巡护。</p>':'<p>雨停后，溪水可能把落枝带到两座木桥附近。</p>';
  }
  if(panel==='settings')html=
    row('游戏声音',game.mute?'已静音':'已开启',action(game.mute?'开启声音':'全部静音','audio'))+
    volumeControl('music','背景音乐',action(game.musicEnabled?'关闭音乐':'开启音乐','audioMusic'))+
    volumeControl('ambience','环境音',action(game.ambienceEnabled?'关闭环境音':'开启环境音','audioAmbience'))+
    volumeControl('effects','游戏音效',action(game.effectsEnabled?'关闭音效':'开启音效','audioEffects'))+
    '<details class="settings-section"><summary>操作说明</summary><p>用 WASD 或方向键移动，滚轮或双指缩放。点地行走，拖动可转动视角。开启「抓手」后可拖动画面，也可以在抓手按钮上用方向键平移。</p></details>'+
    stack(action('重看开场','replayOpening'))+
    '<section class="settings-about" aria-label="开发者信息"><h3>开发者信息</h3><dl><div><dt>开发协作</dt><dd>Codex</dd></div><div><dt>3D 引擎</dt><dd>Three.js</dd></div><div><dt>当前版本</dt><dd><strong>v'+releaseVersion+'</strong></dd></div></dl></section>'+
    '<details class="settings-section" open><summary>更新日志</summary><strong class="release-version">v'+releaseVersion+'</strong><ul>'+
    '<li>鸡鸭鹅换上新羽毛。在建好的禽舍面板点「近看」，观察它们啄食、游水和鸣叫。</li>'+
    '<li>重建木栏、羊舍、谷仓、风车和溪谷商店，合并绘制围栏。</li></ul>'+
    '<strong class="release-version">v0.7.0</strong><ul>'+
    '<li>新绘开场、四季花木与溪流。用 Blender 重做羊群、牧羊人、麦芽、水槽和牧场道具。</li>'+
    '<li>第一天跟着金色脚印学赶羊，点羊群里的「近看这只羊」观察它的动作。</li>'+
    '<li>每天在「羊群」里看看谁有新心愿。完成心愿可以增加亲密度并领取金币。</li>'+
    '<li>用相机保存牧场明信片。翻开日记本，点上方目录就能跳到任意已开放章节。</li></ul>'+
    '<strong class="release-version">v0.6.7</strong><ul>'+
    '<li>累计交齐春夏秋冬四种松林订单，可在日记领取年度奖励并解锁进阶供货。</li></ul>'+
    '<strong class="release-version">v0.6.6</strong><ul>'+
    '<li>首单冬季供货后开放四季订单，日记可查看下季预告并提前备货。</li></ul>'+
    '<strong class="release-version">v0.6.5</strong><ul>'+
    '<li>青年禽和首次施肥完成后可扩建松林大农场，开放饲料田、批量磨粮和冬季供货。</li></ul>'+
    '<strong class="release-version">v0.6.4</strong><ul>'+
    '<li>建成孵化间后可雇禽务帮工，并把旧铺料堆肥后施给农田。</li></ul>'+
    '<strong class="release-version">v0.6.3</strong><ul>'+
    '<li>交付首单鹅蛋后开放松林孵化间，支持受精蛋、预留栏位和跨日育幼。</li></ul>'+
    '<strong class="release-version">v0.6.2</strong><ul>'+
    '<li>交付首单鸭蛋后解锁林缘鹅苑，新增黄昏清点、夜间鹅鸣和鹅蛋订单。</li></ul>'+
    '<strong class="release-version">v0.6.1</strong><ul>'+
    '<li>交付第一篮鸡蛋后解锁溪边鸭栏。可照料母鸭、维护浅水池，并到阿棠柜台交鸭蛋订单。</li></ul>'+
    '<strong class="release-version">v0.6.0</strong><ul>'+
    '<li>购入南部松林后可建造鸡舍、照料母鸡并到溪谷商店交付第一篮鸡蛋。</li></ul>'+
    '<strong class="release-version">v0.5.18</strong><ul>'+
    '<li>场景地点改用小图标，减少对牧场画面的遮挡。大地图仍显示地点名称和草量。</li></ul>'+
    '<strong class="release-version">v0.5.17</strong><ul>'+
    '<li>手机窄屏的场景标签自动错开，草场和水槽优先显示，更容易点选。</li></ul>'+
    '<strong class="release-version">v0.5.16</strong><ul>'+
    '<li>新版卡通牧场界面随设备切换浅色和深色。改进任务卡、工具栏、小地图和日记本的显示。</li></ul>'+
    '<strong class="release-version">v0.5.15</strong><ul>'+
    '<li>小地图新增镜头视野框，随拖动、旋转和缩放更新。</li></ul>'+
    '<strong class="release-version">v0.5.14</strong><ul>'+
    '<li>修复双指缩放经过场景标记时误开面板的问题。</li></ul>'+
    '<strong class="release-version">v0.5.13</strong><ul>'+
    '<li>视角工具栏新增抓手，可用鼠标或手指拖动牧场画面。</li></ul>'+
    '<strong class="release-version">v0.5.12</strong><ul>'+
    '<li>午夜后继续经营，凌晨天色渐亮。早上 08:00 起可自动日结，时钟持续运行。</li></ul>'+
    '<strong class="release-version">v0.5.11</strong><ul>'+
    '<li>时间自然走到午夜。羊群归圈、事件处理完、工人收工后自动日结。</li></ul>'+
    '<strong class="release-version">v0.5.10</strong><ul>'+
    '<li>修复窄屏大地图上农田标记挡住饮水槽的问题。标记较密时可在下方选择目的地。</li></ul>'+
    '<strong class="release-version">v0.5.9</strong><ul>'+
    '<li>手机和电脑常显昼夜时钟。白天留出更多经营时间，黄昏提示归圈，日结进入次日清晨。</li></ul>'+
    '<strong class="release-version">v0.5.8</strong><ul>'+
    '<li>背景音乐、环境音和游戏音效可分别调节音量，刷新后会记住设置。</li></ul>'+
    '<strong class="release-version">v0.5.7</strong><ul>'+
    '<li>加入昼夜和天气环境音。白天有鸟鸣和风吹草地声，雨天有雨声，晴夜有虫鸣。吹口哨时会自动压低环境音。</li></ul>'+
    '<strong class="release-version">v0.5.6</strong><ul>'+
    '<li>加入原创牧场背景音乐，以及口哨、归圈、剪毛、交易和麦芽指令等音效。音乐与音效可在设置中单独开关。</li></ul>'+
    '<strong class="release-version">v0.5.5</strong><ul>'+
    '<li>修复窄屏 WebKit 在开场或清晨过渡结束后可能压缩牧场画面的问题，触屏和地图可继续使用。</li></ul>'+
    '<strong class="release-version">v0.5.4</strong><ul>'+
    '<li>小地图标出狼的位置和麦芽的值守状态。麦芽巡逻时，小地图用蓝色虚线显示圈门前的巡逻路线。</li></ul>'+
    '<strong class="release-version">v0.5.3</strong><ul>'+
    '<li>天黑后提示羊群归圈，10 级后可点亮巡查灯并派麦芽巡视圈门。狼来访集中在夜晚，提前布防可保护羊群。</li><li>可预报今夜天气。晴夜可见月亮和星星，阴雨和下雪有各自的夜景与移动效果。</li></ul>'+
    '<strong class="release-version">v0.5.2</strong><ul>'+
    '<li>加入清晨、白天、黄昏和夜晚，晴夜可见月亮和星光。</li><li>大地图可查看和导航到待清理的落枝，巡护面板会显示在途、到达和领取状态。</li></ul>'+
    '<strong class="release-version">v0.5.1</strong><ul>'+
    '<li>自由经营新增雨后溪边巡护，清理三处落枝可领取报酬。</li><li>点灯和麦芽警戒并排显示，减少动态效果时保留清晨卡片的阅读时间。</li></ul>'+
    '<strong class="release-version">v0.5.0</strong><ul>'+
    '<li>加入接手牧场的 3D 开场和每日清晨过渡，可在设置重看开场。</li><li>点击场景里的麦芽可就地打开互动菜单。狼来访的布防与清点操作集中在事件面板。</li><li>年检后可按阶段完成阿棠的供货计划，解锁每季更换的订单。</li></ul>'+
    '<strong class="release-version">v0.4.7</strong><ul>'+
    '<li>每批羊归圈后，扩建面板会立即更新分批归圈按钮和下一期施工条件。</li><li>日结时可以在今日排班面板看到帮工的实时进度、完成状态或暂停原因。</li></ul>'+
    '<strong class="release-version">v0.4.6</strong><ul>'+
    '<li>手机首日默认跟随牧羊人，跟随视野更宽，点按羊群附近可直接移动。</li><li>触屏大地图直接显示目的地名称。日结时可召回羊群，并查看归圈状态。</li></ul>'+
    '<strong class="release-version">v0.4.5</strong><ul>'+
    '<li>羊被赶到木栏前会自行进门。手机竖屏默认展开前两级引导，提示喂草、评级、安排草场和日结。</li><li>放牧教学按安排的草场判定进度，领养麦芽后立即显示指令面板。</li></ul>'+
    '<strong class="release-version">v0.4.4</strong><ul>'+
    '<li>修复收购单提前换单、重复雇工绕过每日工量及协寻按钮未解锁。</li><li>新增圈内补水，完善放牧教学和多标签页存档保护。</li></ul>'+
    '<strong class="release-version">v0.4.3</strong><ul><li>收购单备齐后，可从日记本直接出发去溪谷商店。</li></ul>'+
    '<strong class="release-version">v0.4.2</strong><ul><li>日记本可查看阿棠的收购单与谷仓库存。</li></ul>'+
    '<strong class="release-version">v0.4.1</strong><ul><li>溪谷商店搬到西岸磨坊附近，阿棠会问候并介绍种子与收购单。</li></ul>'+
    '<strong class="release-version">v0.4.0</strong><ul><li>开放农田、溪谷商店、雇工排班和三期羊圈扩建。</li></ul>'+
    '<strong class="release-version">v0.3.0</strong><ul><li>优化任务卡、小地图和触屏工具栏，增加游戏设置。</li><li>雨停后树林长出蘑菇，麦芽可前往采集。</li></ul>'+
    '<strong class="release-version">此前更新</strong><ul><li>麦芽可以互动、接球、等候和返回。</li><li>羊群面板可一键剪毛、交付订单和出售余下羊毛。</li></ul></details>'+
    stack(action('重整未归圈的羊','reset'),...(paused?[action('继续游戏','resume',{primary:true})]:[]));
  $('panel-body').innerHTML=html;
  updateDogReadings();
  updateEventActions();
  if(panel==='night')updateNightActions(gameApi.homeCount(game),game.sheep.length,watchPhase);
  positionDogMenu();
}
const mapTags=[];
const touchMapTags=matchMedia('(max-width:570px), (pointer:coarse)');
const mapTagIcons={nursery:'egg',coop:'chicken',ducks:'duck',geese:'goose',water:'drop',land:'lock',patrol:'hammer'};
const mapTagHud=[...$('playfield').querySelectorAll('.assignment,.right-top,.minimap,.view,.field-messages,.panel,#postcard,#herding-step')];
const mapTagOffsets=[0,-34,34,-54,54].flatMap(x=>[0,-25,25,-50,50,-75,75,-100,100].map(y=>[x,y]));
mapTagOffsets.sort(([ax,ay],[bx,by])=>ax*ax+ay*ay-bx*bx-by*by);
const grazingTagOffsets=mapTagOffsets.concat(mapTagOffsets.filter(([x,y])=>x||y).map(([x,y])=>[x*3,y*3]));
function waterTag(point){return {kind:'water',place:{x:point.tankX,z:point.tankZ,height:1.42},
  label:()=>point.name,aria:()=>point.name+'，带羊饮水',
  visible:()=>gameApi.waterOpen(game,point),active:()=>game.waterStop===point.id,run:()=>runAction('water',point.id)};}
const initialMapTags=[
  {kind:'nursery',place:{...nursery.nurserySite.door,height:.95},label:()=>nursery.nurserySite.name,aria:()=>nursery.nurserySite.name+'，查看孵化和育幼',
    visible:()=>nursery.nurseryUnlocked(game),active:()=>panel==='nursery',run:()=>openPanel('nursery')},
  {kind:'geese',place:{...geese.gooseYard.door,height:.95},label:()=>geese.gooseYard.name+(geese.gooseAlert(game)?' · 林边有动静':''),
    aria:()=>geese.gooseAlert(game)?'林缘鹅苑，鹅鸣提醒':'林缘鹅苑，查看鹅苑',alert:()=>geese.gooseAlert(game),
    visible:()=>geese.gooseYardUnlocked(game),active:()=>panel==='geese',run:()=>openPanel('geese')},
  {kind:'ducks',place:{...ducks.duckYard.door,height:.95},label:()=>ducks.duckYard.name,aria:()=>ducks.duckYard.name+'，查看鸭栏',
    visible:()=>ducks.duckYardUnlocked(game),active:()=>panel==='ducks',run:()=>openPanel('ducks')},
  {kind:'coop',place:{...poultry.coop.door,height:.95},label:()=>poultry.coop.name,aria:()=>poultry.coop.name+'，查看鸡舍',
    visible:()=>poultry.coopUnlocked(game),active:()=>panel==='coop',run:()=>openPanel('coop')},
  {kind:'shop',place:{...farm.shop,height:3.35},label:()=>farm.shop.name,aria:()=>farm.shop.name+'，打开商店',
    visible:()=>true,active:()=>panel==='shop',run:()=>runAction('openShop','')},
  ...farm.farmPlots.map(plot=>({kind:'field',place:{...plot,height:.35},
    label:()=>plot.name+' · '+fieldStatus(game,plot),aria:()=>plot.name+'，'+fieldStatus(game,plot),
    visible:()=>game.rank>=6&&gameApi.landOpen(game,plot.land)&&(!plot.largeFarm||large.largeFarmBuilt(game)),active:()=>panel==='farm'&&selectedField===plot,
    run:()=>runAction('openField',plot.id)})),
  ...gameApi.grazingPlots.map((field,i)=>({kind:'grass',place:field,index:i,
    label:()=>field.name+' · '+(gameApi.hasGrass(game,i)?gameApi.grassAmount(game,i):'草已吃完'),
    aria:()=>field.name+(gameApi.hasGrass(game,i)?'，草量 '+gameApi.grassAmount(game,i)+'，带羊前往':'，草已吃完，点击查看恢复办法'),
    forage:()=>!gameApi.hasGrass(game,i)?'empty':gameApi.grassAmount(game,i)<=gameApi.lowGrassAmount?'low':'normal',
    visible:()=>gameApi.pastureOpen(game,i),active:()=>game.herdPlot===i,run:()=>runAction('lead',String(i))})),
  ...gameApi.ranchWaterPoints(game).map(waterTag),
  ...gameApi.mushroomPlots.map(plot=>({kind:'mushroom',place:{...plot,height:.58},
    label:()=>plot.name+' · 蘑菇',aria:()=>plot.name+'，派麦芽采蘑菇',
    visible:()=>gameApi.mushroomsRipe(game,plot)&&!(game.pup.foraging?.id===plot.id&&game.pup.foraging.returning),
    active:()=>game.pup.foraging?.id===plot.id,run:()=>runAction('forageMushrooms',plot.id)})),
  ...patrolSites.map(site=>({kind:'patrol',place:{...site,height:.65},
    label:()=>site.name+(nearPatrolSite(game,site)?' · 清理':' · 落枝'),aria:()=>site.name+'，'+(nearPatrolSite(game,site)?'清理落枝':'前往巡护'),
    visible:()=>patrolSitePending(game,site)&&!game.event,active:()=>nearPatrolSite(game,site),run:()=>runAction('patrolSite',site.id)})),
  ...gameApi.lands.map(land=>({kind:'land',place:{...land.gate,height:.25},
    label:()=>null,aria:()=>land.name+'，查看扩建条件',
    visible:()=>!gameApi.landOpen(game,land.id),active:()=>false,run:()=>runAction('openLands','')})),
];
function addMapTag(tag){
  const b=document.createElement('button');
  b.className='pasture-tag';b.dataset.kind=tag.kind;b.type='button';
  const leader=document.createElementNS('http://www.w3.org/2000/svg','line');
  leader.setAttribute('visibility','hidden');
  $('pasture-leaders').appendChild(leader);
  b.innerHTML=icon(mapTagIcons[tag.kind]??tag.kind);
  b.setAttribute('aria-label',tag.aria());
  let lastTouch=-Infinity;
  b.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch')return;
    lastTouch=e.timeStamp;
    if(pointerDown?.tag===b&&isWorldTap(e,11))tag.run();
  });
  b.addEventListener('click',e=>{
    if(!e.detail||e.pointerType!=='touch'&&e.timeStamp-lastTouch>600)tag.run();
  });
  $('pasture-labels').appendChild(b);
  tag.node=b;
  tag.leader=leader;
  mapTags.push(tag);
}
initialMapTags.forEach(addMapTag);
const playing=()=>!document.hidden&&!saveStale&&!scene&&!paused&&!mapDialog.open&&!photoDialog.open&&panel!=='book'&&panel!=='counter'&&panel!=='settings';
const clockPercent=minute=>clockProgress(minute)*100+'%';
$('date').style.setProperty('--dusk-point',clockPercent(duskStart));
$('date').style.setProperty('--night-point',clockPercent(nightStart));
function clockDetail(light,closeStatus=gameApi.automaticDayCloseStatus(game)){
  let detail='早上 08:00 起自动日结，也可以提前结束今天。';
  if(closeStatus)detail=closeStatus+'后自动日结，时钟继续运行。';
  else if(light.minute<dayStart)detail='凌晨可以继续经营。早上 08:00 起自动日结。';
  else if(light.minute<nightStart){
    const left=nightStart-light.minute,hours=Math.floor(left/60),minutes=left%60;
    detail='距入夜 '+(hours?hours+' 小时 ':'')+minutes+' 分钟。'+(light.phase==='dusk'?'可以准备归圈。':'');
  }
  return playing()?detail:detail+' 时间已暂停。';
}
let dateIcon='';
function updateClock(light,weatherIcon,weatherName){
  const clock=formatRanchTime(light.minute);
  const date=$('date'),time=$('clock-time');
  text('date-label',gameApi.seasons[game.season].name+' · 第 '+game.day+' 天');
  text('date-weather',weatherName);
  text('clock-phase',light.label);
  if(time.dateTime!==clock){
    text('clock-time',clock);
    time.dateTime=clock;
    date.style.setProperty('--clock-point',clockPercent(light.minute));
  }
  date.dataset.phase=light.phase;
  date.dataset.running=String(playing());
  if(weatherIcon!==dateIcon){$('date-icon').innerHTML=icon(weatherIcon);dateIcon=weatherIcon;}
  const label='时钟和天气，'+light.label+' '+clock+'，'+weatherName+(playing()?'':'，时间已暂停');
  if(date.getAttribute('aria-label')!==label)date.setAttribute('aria-label',label);
}
let wishState='';
const careTab=document.querySelector('[data-panel="care"]');
function updateWish(){
  const w=game.flockWish;
  const owner=w&&game.sheep.find(s=>s.id===w.sheepId);
  const key=[game.day,w?.sheepId,w?.kind,w?.done,w?.claimed,owner?.home,owner?.missing].join('/');
  if(key===wishState)return;
  const ready=w?.done&&!w.claimed;
  careTab.classList.toggle('wish-ready',!!ready);
  careTab.title=ready?'心愿达成，点击领取奖励':'羊群和今日心愿';
  if(wishState&&ready&&!game.event&&!panel&&!scene)notify('心愿达成，去「羊群」领取奖励吧。');
  wishState=key;
  if(panel==='care')renderPanel();
}
function updateUi(){
  updateWish();
  if(observing==='sheep'&&!game.sheep.some(s=>s.id===selected&&!s.missing)){
    observing='';
    world?.view('follow');
    text('view-label','跟随视角');
  }
  updatePortrait();
  const total=game.sheep.length, home=gameApi.homeCount(game);
  text('rank',game.free?'自由经营':'牧场 '+game.rank+' 级');
  text('chapter',profile(game).name);
  let goal=profile(game).goal;
  if(game.rank===1&&home<total)goal=grabbing||observing||!near||atlas||world?.isPanned()?'切回跟随视角，点金色脚印赶羊。':gameApi.herdingStep(game)?
    '点金色脚印，从羊背后靠近，赶它回圈。':'羊群在进圈，稍等一会儿。';
  if(game.rank===1&&home===total)goal=game.task.fed?'羊群已经安顿好。申请评级，开放日结和口哨。':'四只羊已归圈。打开「羊群」，喂一次基础草料。';
  if(game.rank===2&&game.lastPlotDay==null)goal='打开日记本，在放牧日程里安排草场，再结束今天。';
  if(game.rank===2&&game.lastPlotDay!=null)goal=game.task.days===0?'放牧地已安排。结束今天，明早羊群会出圈。':
    !game.task.whistled?'走到羊群附近，吹口哨召集它们。':
    game.task.grazed?'已学会放牧。申请评级，开放剪毛和羊毛订单。':
    '在日记本点「带羊去'+gameApi.grazingPlots[game.plot].name+'」，等羊群低头吃草。';
  if(game.event?.type==='wolf')goal=!game.built.warm?'点「处理狼来访」，先搭暖草羊舍。点灯和警戒也在同一个面板里。':
    !game.event.lit||!game.event.guard?'点「处理狼来访」，点亮巡查灯并派麦芽警戒。':
    home<total?'灯已亮，麦芽已就位。还需把羊召回圈里。':'羊已归圈。打开「处理狼来访」，关闭圈门。';
  else if(game.event?.type==='missing')goal=animalName(game.event.sheep)+' 尚未归圈。打开事件查看线索。';
  else if(game.free)goal='安排放牧、照料羊群，继续你的四季经营。';
  text('goal',goal);
  text('home',home+' / '+total);
  const returning=game.runningIn&&home<total&&!game.event;
  const closeStatus=gameApi.automaticDayCloseStatus(game);
  $('evening').disabled=returning;
  text('evening-label',returning?'归圈中':closeStatus?'待日结':'结束今天');
  updateSheepReadings();
  updateDogReadings();
  updateEventActions();
  updateGrazingWarning();
  updateThirstWarning();
  show('patrol-reminder',activePatrol(game)&&!game.event&&!panel);
  if(activePatrol(game))text('patrol-reminder-text','溪边巡护 · '+game.patrol.cleared.length+' / '+patrolSites.length);
  const hungry=gameApi.meanHunger(game);
  text('hunger',hungry+' / 100');
  $('hunger').dataset.hungry=String(hungry>=70);
  const thirsty=gameApi.meanThirst(game);
  text('thirst',thirsty+' / 100');
  $('thirst').dataset.hungry=String(thirsty>=70);
  $('thirst').title=gameApi.thirstRate(game)>1?'炎热天气，口渴上升较快':'羊群平均口渴';
  $('bar').style.width=(home/total*100)+'%';
  text('coins',game.coins);text('wool',game.wool);
  if(!game.free||game.event){
    const tasks=chapterChecklist(game);
    const canDeliver=gameApi.woolOrder(game).available&&tasks.some(item=>item.id==='order'&&!item.done);
    const entry=game.event?'event':ready(game)?'promote':canDeliver?'order':'progress';
    const label=entry==='event'?(game.event.type==='wolf'?'处理狼来访':'查看事件'):entry==='promote'?'申请评级':entry==='order'?'查看羊毛订单':
      '本级进度 '+tasks.filter(item=>item.done).length+' / '+tasks.length;
    $('promote').dataset.entry=entry;
    text('promote',label);
  }else{
    $('promote').dataset.entry='supply';
    text('promote','四季供货计划');
  }
  show('promote',true);
  const sky=currentWeather(game),w=gameApi.weather[sky];
  const light=ranchLight(game),night=light.phase==='night';
  audio.setEnvironment(sky,night);
  const weatherIcon=night&&sky==='sun'?'moon':w.icon;
  updateNightActions(home,total,light,closeStatus);
  const gooseAlert=geese.gooseAlert(game);
  const gooseReminder=!panel&&!game.event&&(gooseAlert||geese.geeseDue(game));
  show('goose-reminder',gooseReminder);
  if(gooseReminder)text('goose-reminder-text',gooseAlert?'鹅鸣提醒 · 林边有动静':'林缘鹅苑 · 等待黄昏清点');
  updateClock(light,weatherIcon,w.name);
  if(panel==='weather'&&$('weather-now-time')){
    if(weatherSignature!==sky+':'+light.phase)renderPanel();
    else{
      text('weather-now-time',formatRanchTime(light.minute));
      text('clock-detail',clockDetail(light,closeStatus));
    }
  }
  $('whistle').disabled=game.rank<2||game.seconds-game.whistleAt<5||paused;
  const pauseLabel=paused?'继续游戏':'暂停';
  if($('pause').getAttribute('aria-label')!==pauseLabel||!$('pause').firstChild){$('pause').innerHTML=icon(paused?'play':'pause');$('pause').setAttribute('aria-label',pauseLabel);}
  $('pause').dataset.paused=String(paused);
  const hint=grabbing?'拖动画面 · 再点抓手退出':command?'点选羊群附近，派出麦芽 · Esc 取消':game.event?.type==='missing'?'点击金色标记附近，走近后查看线索':game.rank===1?'点草地移动 · 从羊群背后慢慢靠近':'点草地移动 · 空格吹口哨';
  $('hint').querySelector('span:last-child').textContent=hint;
  $('minimap').dataset.farming=String(game.rank>=6);
  updateWatchMap();
  if(panel==='coop'&&coopSignature!==coopState())renderPanel();
  if(panel==='ducks'&&duckSignature!==duckState())renderPanel();
  if(panel==='geese'&&gooseSignature!==gooseState())renderPanel();
  if(panel==='nursery'&&nurseryNearby!==nursery.nearNursery(game))renderPanel();
  if(panel==='shop'&&lastShopRange!==farm.nearShop(game))renderPanel();
  if(panel==='farm'&&fieldSignature!==fieldState())renderPanel();
  if(panel==='enclosure'&&enclosureSignature!==enclosureState())renderPanel();
  if(panel==='workclose'&&workCloseSignature!==workCloseState())renderPanel();
  if(panel==='patrol'&&patrolSignature!==patrolState())renderPanel();
  if(panel==='crew'){
    if(crewSignature!==crewState()&&!document.activeElement?.closest('input,select'))renderPanel();
    for(const node of $('panel-body').querySelectorAll('[data-worker-status]')){
      const w=game.farm.workers[node.dataset.workerStatus];
      if(w){const label=workerStatus(game,w);if(node.textContent!==label)node.textContent=label;}
    }
  }
}
function advance(acceptWork=false,automatic=false){
  if(scene||saveStale)return;
  if(game.event){openPanel('event');notify('请先处理今天的牧场事件。');return;}
  if(game.rank===1){
    if(gameApi.homeCount(game)!==game.sheep.length)notify('把全部羊赶回圈里，再结束今天。');
    else if(!game.task.fed){openPanel('care');notify('请先给圈内羊喂一次基础草料。');}
    else notify('先申请评级，升到 2 级后即可日结。');
    return;
  }
  if(game.rank===2&&game.lastPlotDay==null){
    openDiaryChapter(0);notify('先安排放牧地，日结后羊群会去那里。');return;
  }
  if(!acceptWork&&outstandingShifts().length){openPanel('workclose');return;}
  if(gameApi.homeCount(game)<game.sheep.length){
    clearTimeout(noticeTime);show('notice',false);
    openPanel('dayclose');return;
  }
  const mushroomsOnNextDay=gameApi.mushroomsExpected(game);
  const building=game.enclosure.pending;
  const previousPatrol=game.patrol;
  const previousNest=game.chickens.nest,previousDuckNest=game.ducks.nest,previousGooseNest=game.geese.nest;
  const previousHatches=nursery.birdsIn(game,'egg').length,previousYouth=nursery.birdsIn(game,'young').length;
  const previousCompost=game.compost.stock,previousSeason=game.season;
  if(!gameApi.evening(game,{automatic}))return;
  if(inPortrait())setFollowView(true);
  selected=null;
  if(automatic&&panel&&!['night','dayclose','workclose'].includes(panel))renderPanel();
  else setPanel(panel);
  save();updateUi();audio.play('dawn');
  const message=building?enclosure.enclosureProjects[building-1].name+'完工。当前可住 '+gameApi.capacity(game)+' 只羊。':
    game.patrol!==previousPatrol?'雨停了，桥边有落枝。可打开「溪边巡护」查看。':
    mushroomsOnNextDay?(game.dogOwned?'雨停了，树林长出了蘑菇。可以派麦芽去采。':'雨停了，树林长出了蘑菇。领养麦芽后可派它采集。'):'';
  const chickenNote=game.chickens.nest>previousNest?'松林鸡舍有鸡蛋可以捡。':'';
  const duckNote=game.ducks.nest>previousDuckNest?'溪边鸭栏有鸭蛋可以捡。':'';
  const gooseNote=game.geese.nest>previousGooseNest?'林缘鹅苑有鹅蛋可以捡。':'';
  const nurseryNote=nursery.birdsIn(game,'egg').length<previousHatches?'有幼禽在孵化间破壳了。':
    nursery.birdsIn(game,'young').length>previousYouth?'有幼禽长到青年，已入住对应禽栏。':'';
  const compostNote=game.compost.stock>previousCompost?'有一份堆肥已熟成。':'';
  const winterNote=previousSeason===game.season?'':pineSupply.pineSupplyUnlocked(game)?'松林四季供货已换单，可打开日记本查看。':
    game.season===3&&large.largeFarmBuilt(game)?'松林冬季供货已开放。':'';
  const morning=[message,chickenNote,duckNote,gooseNote,nurseryNote,compostNote,winterNote].filter(Boolean).join(' ');
  if(automatic)notify('第 '+game.day+' 天开始了。'+morning);
  else startDawn(morning);
}
function whistle(){
  if(game.rank<2||game.seconds-game.whistleAt<5||paused||scene||saveStale)return;
  audio.play('whistle');
  if(!gameApi.whistle(game)){notify('附近没有能回应口哨的羊。');return;}
  notify('附近的羊正在跟随你。你可以带它们去草场、水槽或圈门。');save();updateUi();
}
const fail='现在还无法完成这项操作。';
const actionSounds={
  feed:'feed',extra:'feed',meal:'feed',feedHay:'feed',waterPen:'water',grind:'feed',
  shear:'shear',shearFlock:'shear',sell:'coins',order:'coins',sellSurplus:'coins',cropOrder:'coins',
  deliverSupply:'coins',sellMushrooms:'coins',buyLand:'coins',
  build:'gate',commission:'gate',toggleSideGate:'gate',close:'gate',pet:'sheep',soothe:'sheep',
  adoptDog:'dog',guard:'dog',trail:'dog',forageMushrooms:'dog',pair:'dawn',promote:'dawn',
};
function runAction(name,v){
  if(saveStale||scene)return;
  let result=true;
  let message='';
  let cue=actionSounds[name];
  const id=Number(v);
  switch(name){
    case 'diaryChapter':openDiaryChapter(id);return;
    case 'chapterMap':if(panel)setPanel(panel);openWorldMap();return;
    case 'openLargeFarm':openPanel('largeFarm');return;
    case 'buildLargeFarm':
      result=large.buildLargeFarm(game,v==='deposit');
      if(result){message=large.largeFarmBuilt(game)?'松林大农场完工。两块饲料田和三座扩建禽栏已开放。':'已支付大农场订金。';logNote(message);}
      break;
    case 'reservePineSupply':
      result=pineSupply.reservePineSupply(game,v==='next'?v:id);
      if(result)message='已按订单预留现有库存。';
      break;
    case 'claimPineAnnual':{
      const earned=pineSupply.claimAnnualPineReward(game);
      result=Boolean(earned);
      if(result){
        message='领取年度供货奖励 '+earned+' 金币，松林进阶订单已解锁。';
        logNote(message);
        cue='build';
      }
      break;
    }
    case 'releasePineSupply':
      result=pineSupply.releasePineSupply(game,v==='next'?v:id);
      if(result)message='已释放这单的预留库存。';
      break;
    case 'pineSupplyTrip':
      if(!pineSupply.pineSupplyOffers(game).some(offer=>offer.start===id&&offer.ready))return;
      shopTab='supply';goToDestination('shop');return;
    case 'deliverPineSupply':{
      const offer=pineSupply.pineSupplyOffers(game).find(order=>order.start===id);
      const earned=panel==='counter'&&pineSupply.deliverPineSupply(game,id);
      result=Boolean(earned);
      if(result){message='已交付「'+offer.name+'」，收入 '+earned+' 金币。';logNote(message);}
      break;
    }
    case 'reserveWinterFeed':
      result=large.reserveWinterFeed(game);
      if(result){message='已预留 '+large.winterSupply.feed+' 份冬季供货禽粮。';logNote(message);}
      break;
    case 'releaseWinterFeed':
      result=large.releaseWinterFeed(game);
      if(result)message='预留禽粮已返回共享库存。';
      break;
    case 'winterSupplyTrip':
      if(!large.winterOffer(game)?.ready)return;
      shopTab='supply';goToDestination('shop');return;
    case 'deliverWinterSupply':{
      const earned=panel==='counter'&&large.deliverWinterSupply(game);
      result=Boolean(earned);
      if(result){message='松林冬季供货已交付，收入 '+earned+' 金币。四季供货已开放。';logNote(message);}
      break;
    }
    case 'openCompost':openPanel('compost');return;
    case 'startCompost':
      result=compost.startCompost(game);
      if(result){message='已放入 3 份旧铺料，第 '+game.compost.readyDay+' 天熟成。';logNote(message);}
      break;
    case 'openNursery':openPanel('nursery');return;
    case 'walkNursery':goToDestination('nursery');return;
    case 'buildNursery':
      result=nursery.buildNursery(game,v==='deposit');
      if(result){
        message=nursery.nurseryBuilt(game)?'松林孵化间完工，可去阿棠柜台领取受精蛋。':'已支付孵化间订金。';
        logNote(message);
      }
      break;
    case 'fertileEggTrip':
      if(!nursery.nurseryBuilt(game))return;
      shopTab='buy';goToDestination('shop');return;
    case 'fertileEgg':
      result=panel==='counter'&&nursery.buyFertileEgg(game,v);
      if(result)message='已领取一枚受精'+nursery.poultrySpecies[v].name+'蛋。';
      break;
    case 'setFertileEgg':
      result=nursery.setEgg(game,v);
      message=result?'已放入受精蛋，并预留禽栏位和育幼位。':nursery.placementReason(game,v);
      if(result)logNote(message);
      break;
    case 'tendNursery':
      result=nursery.tendNursery(game,v);
      if(result)message=v==='egg'?'已检查孵化箱，日结时推进孵化。':'幼禽已吃饱喝足，日结时推进成长。';
      break;
    case 'openGooseYard':openPanel('geese');return;
    case 'walkGooseYard':goToDestination('geese');return;
    case 'buildGooseYard':
      result=geese.buildGooseYard(game,v==='deposit');
      if(result){
        message=game.geese.built?'林缘鹅苑完工，两只母鹅和三份禽粮已到场。':'已支付鹅苑订金。';
        if(game.geese.built)cue='build';
        logNote(message);
      }
      break;
    case 'gooseCare':
      message=geese.careForGeese(game,v,nursery.flockFeedCost(game,'goose'));result=Boolean(message);
      if(result&&['collect','roundup','inspect'].includes(v))logNote(message);
      if(result&&['roundup','close'].includes(v))cue='gate';
      break;
    case 'gooseTrip':
      if(!geese.gooseOrderReady(game))return;
      shopTab='sell';goToDestination('shop');return;
    case 'gooseOrder':
      result=panel==='counter'&&geese.deliverGooseOrder(game);
      if(result){message='阿棠收下了第一篮鹅蛋，收入 '+geese.gooseOrderReward+' 金币，松林孵化间工程已解锁。';logNote(message);}
      break;
    case 'sellGooseEgg':
      result=panel==='counter'&&geese.sellGooseEgg(game);
      if(result)message='卖出 1 枚鹅蛋，收入 '+geese.gooseEggPrice+' 金币。';
      break;
    case 'openDuckYard':openPanel('ducks');return;
    case 'walkDuckYard':goToDestination('ducks');return;
    case 'buildDuckYard':
      result=ducks.buildDuckYard(game,v==='deposit');
      if(result){
        message=game.ducks.built?'溪边鸭栏完工，两只母鸭和三份禽粮已到场。':'已支付鸭栏订金。';
        if(game.ducks.built)cue='build';
        logNote(message);
      }
      break;
    case 'duckCare':
      message=ducks.careForDucks(game,v,nursery.flockFeedCost(game,'duck'));result=Boolean(message);
      if(result&&v==='collect')logNote(message);
      break;
    case 'duckTrip':
      if(!ducks.duckOrderReady(game))return;
      shopTab='sell';goToDestination('shop');return;
    case 'poultryFeedTrip':
      if(!poultry.coopBuilt(game))return;
      shopTab='buy';goToDestination('shop');return;
    case 'duckOrder':
      result=panel==='counter'&&ducks.deliverDuckOrder(game);
      if(result){message='阿棠收下了第一篮鸭蛋，收入 '+ducks.duckOrderReward+' 金币，林缘鹅苑工程已解锁。';logNote(message);}
      break;
    case 'sellDuckEgg':
      result=panel==='counter'&&ducks.sellDuckEgg(game);
      if(result)message='卖出 1 枚鸭蛋，收入 '+ducks.duckEggPrice+' 金币。';
      break;
    case 'openCoop':openPanel('coop');return;
    case 'walkCoop':goToDestination('coop');return;
    case 'buildCoop':
      result=poultry.buildCoop(game,v==='deposit');
      if(result){
        message=game.chickens.built?'松林鸡舍完工，两只母鸡和三份禽粮已到场。':'已支付鸡舍订金。';
        cue=game.chickens.built?'build':undefined;
        logNote(message);
      }
      break;
    case 'chickenCare':
      message=poultry.careForChickens(game,v,nursery.flockFeedCost(game,'chicken'));result=Boolean(message);
      if(result&&v==='collect')logNote(message);
      break;
    case 'eggTrip':
      if(!poultry.eggOrderReady(game))return;
      shopTab='sell';goToDestination('shop');return;
    case 'buyChickenFeed':
      result=panel==='counter'&&poultry.buyChickenFeed(game);
      if(result)message='买了 1 份禽粮。';
      break;
    case 'millChickenFeed':
      result=poultry.millChickenFeed(game,v===''?1:id);
      if(result){message='磨坊加工了 '+4*(v===''?1:id)+' 份禽粮。';logNote(message);}
      break;
    case 'eggOrder':
      result=panel==='counter'&&poultry.deliverEggOrder(game);
      if(result){message='阿棠收下了第一篮鸡蛋，收入 '+poultry.eggOrderReward+' 金币，溪边鸭栏工程已解锁。';logNote(message);}
      break;
    case 'sellChickenEgg':
      result=panel==='counter'&&poultry.sellChickenEgg(game);
      if(result)message='卖出 1 枚鸡蛋，收入 '+poultry.eggPrice+' 金币。';
      break;
    case 'openFarm':selectedField=null;openPanel('farm');return;
    case 'openField':{
      const plot=farm.farmPlot(v);
      if(!plot)return;
      selectedField=plot;openPanel('farm');return;
    }
    case 'walkField':{
      const plot=farm.farmPlot(v);
      if(!plot||farm.farmAccess(game,plot))return;
      game.player.target={x:plot.x,z:plot.z+plot.halfZ+.45};
      game.herdPlot=null;game.waterStop=null;
      message='牧羊人正前往'+plot.name+'。';
      break;
    }
    case 'openShop':case 'hireTab':if(name==='hireTab')shopTab='hire';openPanel('shop');return;
    case 'orderTrip':{
      const offer=farm.cropOrder(game);
      if(panel!=='book'||!offer||offer.done||farm.cropStock(game,offer.id)<offer.count)return;
      shopTab='sell';
      goToDestination('shop');
      return;
    }
    case 'supplyTrip':{
      const offer=supplyPlan(game);
      if(panel!=='book'||!offer?.ready||offer.id!==v)return;
      shopTab='supply';
      goToDestination('shop');
      return;
    }
    case 'enterShop':
      if(game.rank<6||!farm.nearShop(game)){notify('走到店门口后就能进入。');return;}
      clearTimeout(noticeTime);show('notice',false);
      game.player.target=null;game.player.motion=false;openPanel('counter');save();return;
    case 'exitShop':openPanel('shop');return;
    case 'shopTalk':
      if(panel!=='counter')return;
      shopTopic='intro';renderPanel();$('counter-conversation-title').focus();return;
    case 'shopReply':
      if(panel!=='counter'||!['seeds','orders'].includes(v))return;
      shopTopic=v;renderPanel();$('counter-reply').focus();return;
    case 'closeShopTalk':
      shopTopic=null;renderPanel();$('shopkeeper-chat').focus({preventScroll:true});return;
    case 'shopTab':
      if(['buy','sell','hire'].includes(v)||v==='supply'&&(game.free||large.largeFarmBuilt(game))){shopTopic=null;shopTab=v;renderPanel();}
      return;
    case 'walkShop':
      if(game.rank<6)return;
      game.player.target={...farm.shop.door};game.herdPlot=null;game.waterStop=null;
      message='牧羊人正在走向溪谷商店。';
      break;
    case 'farmField':{
      const [plot,task,crop]=v.split(',');
      const error=farm.performFieldAction(game,plot,task,crop,{record:logNote});
      result=!error;
      message=error||({till:'已完成开垦。',sow:'种子已播下。',water:'已浇水。',harvest:'作物已收获入仓。',compost:'已施堆肥，这茬作物收成增加 1 份。',clear:'已清理这块田。'}[task]);
      break;
    }
    case 'expandWarehouse':
      message=farm.expandWarehouse(game);result=!message;
      if(result){message='谷仓已扩建至 48 个作物库位。';logNote('完成谷仓扩建');}
      break;
    case 'cropOrder':{
      const offer=farm.cropOrder(game);
      const earned=panel==='counter'&&offer&&farm.sellCrops(game,v,offer.count,true);
      result=!!earned;
      message=result?'作物订单已交付，收入 '+earned+' 金币。':'请在商店门口交付所需作物。';
      if(result)logNote(message);
      break;
    }
    case 'deliverSupply':{
      const earned=panel==='counter'&&deliverSupply(game,v);
      result=!!earned;
      message=result?'供货已交付，收入 '+earned+' 金币。':'请核对当前订单、库存和交付条件。';
      break;
    }
    case 'openCrew':openPanel('crew');return;
    case 'openPatrol':if(game.free)openPanel('patrol');return;
    case 'patrolMap':if(activePatrol(game)&&!game.event)openWorldMap('patrol');return;
    case 'patrolSite':{
      const site=patrolSites.find(point=>point.id===v);
      if(!site||game.event||!patrolSitePending(game,site))return;
      if(!nearPatrolSite(game,site)){
        game.player.target={x:site.x,z:site.z};game.herdPlot=null;game.waterStop=null;
        openPanel('patrol');message='正前往'+site.name+'。';
        break;
      }
      const cleared=clearPatrolSite(game,v);
      if(!cleared)return;
      message=cleared.reward?'溪边巡护完成，获得 '+cleared.reward+' 金币。':site.name+'的落枝已清理。';
      logNote(message);
      break;
    }
    case 'takeoverWorker':case 'cancelWorker':
      result=staff.takeoverWorker(game,v,name==='cancelWorker');
      message=result?(name==='cancelWorker'?'合同已结束。':'已接手。工人完成的工作会保留。'):'当前没有这项安排。';
      break;
    case 'switchWorker':
      message=panel==='counter'?staff.switchWorkerRole(game,v):'请先进入商店。';result=!message;
      if(result)message='工人已改派，可重新排班。';
      break;
    case 'openEnclosure':openPanel('enclosure');return;
    case 'previewEnclosure':{
      const layout=enclosure.enclosureLayouts[id];
      if(!layout)return;
      world?.previewEnclosure(id);
      world?.inspectPlace({x:(layout.left+layout.right)*.5,z:(layout.front+layout.back)*.5});
      near=true;atlas=false;observing='enclosure';
      $('atlas-view').setAttribute('aria-pressed','false');text('view-label','查看羊圈');
      $('camera').setAttribute('aria-label','切换全景');
      return;
    }
    case 'startEnclosure':
      message=enclosure.startExpansion(game,id,enclosureConditions(game,gameApi));result=!message;
      if(result){world?.previewEnclosure(0);message='已开工，明早扩建完成。';logNote('开工扩建'+enclosure.enclosureProjects[id-1].name);}
      break;
    case 'toggleSideGate':
      message=enclosure.toggleSideGate(game);result=!message;
      if(result)message=game.enclosure.secondOpen?'第二道圈门已打开。':'第二道圈门已关闭。';
      break;
    case 'recallPenGroup':
      result=gameApi.recallPenGroup(game);
      message=result?'已安排附近最多 4 只羊分批归圈。':'没有可分批归圈的羊。';
      break;
    case 'finishWorkDay':advance(true);return;
    case 'finishDay':advance();return;
    case 'openDog':openPanel('dog');break;
    case 'select':selected=id;openPanel('care');break;
    case 'group':selected=null;break;
    case 'feed':case 'extra':result=gameApi.feed(game,name==='extra');if(result)message='圈内羊群吃上了草料。';break;
    case 'waterPen':{
      const count=gameApi.waterPen(game);
      result=count>0;
      message=result?'已给圈内 '+count+' 只羊补水。':'圈内暂时没有需要补水的羊。';
      break;
    }
    case 'cutHay':result=gameApi.cutHay(game);message=result?'收好 1 捆干草，已存入谷仓。':gameApi.hayHarvest(game).reason;break;
    case 'feedHay':result=gameApi.feed(game,'hay');message=result?'已用 1 捆干草给圈内羊补饲。':'需要有羊归圈，并且今天还没补饲。';break;
    case 'claimFlockWish':{
      const n=claimFlockWish(game);
      result=n>0;
      if(result){
        const sheep=[...game.sheep,...game.boarded].find(s=>s.id===game.flockWish.sheepId);
        message='完成了'+sheep.name+'的心愿，收下 '+n+' 金币。';
        logNote(message);
        cue='coins';
      }
      break;
    }
    case 'pet':result=gameApi.pet(game,id);break;
    case 'shear':{const n=gameApi.shear(game,id);result=n>0;message='收好 '+n+' 份羊毛。';break;}
    case 'shearFlock':{
      const {count,wool}=gameApi.shearFlock(game);
      result=count>0;
      message=result?'已给 '+count+' 只羊剪毛，收好 '+wool+' 份羊毛。':'当前没有符合条件的羊。';
      break;
    }
    case 'sell':case 'order':{
      const isOrder=name==='order',n=gameApi.sell(game,isOrder);
      result=n>0;
      if(result)message=(isOrder?'订单已交付，':'')+'收入 '+n+' 金币。';
      break;
    }
    case 'sellSurplus':{
      const count=game.wool,payout=gameApi.sellSurplusWool(game);
      result=payout>0;
      message=result?'卖出 '+count+' 份剩余羊毛，收入 '+payout+' 金币。':'暂无可出售的剩余羊毛。';
      break;
    }
    case 'recall':result=gameApi.recall(game);if(result){command=0;message='羊群正在归圈。';if(panel)setPanel(panel);}break;
    case 'nightRecall':result=!game.event&&gameApi.recall(game);if(result){command=0;message='羊群正在归圈。';}break;
    case 'nightDefense':
      result=gameApi.setNightDefense(game,v);
      if(result){
        command=0;
        if(v==='patrol'&&game.nightWatch.patrol)cue='dog';
        message=v==='light'?(game.nightWatch.lit?'圈门的巡查灯已点亮。':'巡查灯已熄灭。'):
          (game.nightWatch.patrol?'麦芽去圈门外巡逻了。':'麦芽结束巡逻，回到你身边。');
      }
      break;
    case 'wolfRecall':result=game.event?.type==='wolf'&&gameApi.recall(game);if(result){command=0;message='羊群正在归圈。';}break;
    case 'plot':result=gameApi.plot(game,id);if(result)message=game.sheep.every(s=>s.home)?'已安排放牧地。结束今天后，羊群次日会出圈。':'已安排放牧地。可以带羊过去。';break;
    case 'water':{
      result=gameApi.leadToWater(game,v);
      if(result&&panel)setPanel(panel);
      message=result?'带羊去'+gameApi.findWaterPoint(game,v).name+'。羊靠近水槽后会自行喝水。':'先走到羊群附近，再带它们去水槽。';
      break;
    }
    case 'adoptDog':{
      result=gameApi.adoptDog(game);
      if(result)message='犬舍建好了，麦芽加入牧场。';
      break;
    }
    case 'openBuild':openPanel('build');break;
    case 'planWater':openWorldMap('build');return;
    case 'openLands':openPanel('lands');break;
    case 'atlas':toggleAtlas(true);if(panel)setPanel(panel);break;
    case 'buyLand':{
      result=gameApi.buyLand(game,v);
      if(result){
        message='已购入'+gameApi.lands.find(land=>land.id===v).name+'。';
        if(v==='pines')message+='日记本已加入松林鸡舍工程。';
        toggleAtlas(true);
      }
      break;
    }
    case 'lead':{
      result=gameApi.leadToPasture(game,id);
      if(result&&panel)setPanel(panel);
      message=result?'往'+gameApi.grazingPlots[id].name+'走。'+(game.rank>=2?'没跟上的羊可以用口哨召集。':'走到羊身后，把落单的羊慢慢赶过去。')
        :!gameApi.hasGrass(game,id)?'这片草已经吃完了。归圈后可以补饲，次日草场会恢复。':'要先有羊在圈外，才能带它们去吃草。';
      break;
    }
    case 'build':result=construct(game,v);if(result)message='已完成，用专项拨款结算。';break;
    case 'commission':result=gameApi.commissionFacility(game,v);if(result)message=gameApi.facilities[v].name+'已启用。';break;
    case 'grind':result=gameApi.millGrain(game,v||'grain');if(result)message='磨出一袋谷物饲料。';break;
    case 'meal':result=gameApi.feed(game,'meal');if(result)message='羊群吃上了谷物饲料，舒适度 +12。';break;
    case 'inspectSheep':{
      const sheep=game.sheep.find(s=>s.id===id&&!s.missing);
      if(!sheep){result=false;break;}
      selected=id;observeCharacter('sheep','观察羊只');
      break;
    }
    case 'inspectBird':{
      const bird=portraitSubjects().find(p=>p.mode===v&&birdNames[v]);
      if(!bird)return;
      selected=null;observeCharacter(v,'近看'+bird.name);break;
    }
    case 'inspectDog':
      if(!game.dogOwned){result=false;break;}
      selected=null;observeCharacter('dog','观察麦芽');break;
    case 'openCare':selected=null;openPanel('care');break;
    case 'forageMushrooms':
      if(!game.dogOwned)openPanel('dog');
      message=gameApi.sendDogForMushrooms(game,v);result=!message;
      if(result){
        command=0;
        message='麦芽去'+gameApi.mushroomPlots.find(place=>place.id===game.pup.foraging.id).name+'采蘑菇了。';
      }
      break;
    case 'sellMushrooms':{
      const earned=gameApi.sellMushrooms(game);
      result=Boolean(earned);
      message='蘑菇已出售，收入 '+earned+' 金币。';
      break;
    }
    case 'dogInteraction':{
      const previousBond=game.pup.bond;
      message=gameApi.interactDog(game,v);result=!message;
      if(result){
        if(['call','fetch','treat'].includes(v))cue='dog';
        const gain=game.pup.bond-previousBond;
        message={pet:'麦芽开心地摇着尾巴',treat:'麦芽吃了零食',fetch:'球丢出去了，麦芽去捡了',stay:'麦芽会在这里等你',call:'麦芽向你跑来了'}[v]+(gain?'，亲密度 +'+gain:'')+'。';
      }
      break;
    }
    case 'dog':if(gameApi.dogOnDuty(game)||game.seconds<game.pup.readyAt){result=false;message='麦芽正在执行任务或休息。';break;}command=id;setPanel(panel);message='点击草地，标记要处理的羊群。';break;
    case 'pair':{const [a,b]=v.split(',');message=gameApi.pair(game,Number(a),b==='neighbor'?null:Number(b));result=!message;if(result)message='配对档案已登记，待产开始。';break;}
    case 'family':{
      const lamb=game.sheep.find(s=>s.id===id&&s.parents&&!s.missing);
      result=Boolean(lamb);
      if(lamb?.age>=3){game.task.family=true;message='家谱已记入经营档案。';}
      else if(lamb)message='已查看亲代。羔羊长到青年后，这份家谱可计入年检。';
      break;
    }
    case 'adopt':result=gameApi.adopt(game);message=result?'新成员已在羊圈里。':'需要 70 金币和可用常住位置。';break;
    case 'board':case 'unboard':result=gameApi.board(game,id,name==='unboard');if(result)selected=null;break;
    case 'promote':result=gameApi.promote(game);message=game.free?'首年结业，开放自由经营。':'牧场升到 '+game.rank+' 级。';if(result&&game.event)openPanel('event');break;
    case 'check':game.task.checked=true;break;
    case 'event':openPanel('event');break;
    case 'clue':message=gameApi.inspectClue(game);break;
    case 'soothe':result=gameApi.soothe(game);message=result?'它平静了，带它回羊圈。':'先走到羊的身边。';if(result)setPanel(panel);break;
    case 'trail':result=gameApi.searchWithDog(game);if(result)setPanel(panel);break;
    case 'assist':result=gameApi.assist(game);message=result?'邻居带回了绵羊。':'';break;
    case 'light':case 'guard':case 'close':
      result=gameApi.handleWolf(game,name);
      if(result&&name==='light')message='圈门的巡查灯已点亮。';
      if(result&&name==='guard')message=game.nightWatch?.patrol?'麦芽去圈门外巡逻了。':'麦芽正在圈门外警戒。';
      if(result&&name==='close'){message='羊群平安，狼退回了林地。';if(panel==='event')setPanel(panel);}
      break;
    case 'audio':game.mute=!game.mute;syncAudio(true);break;
    case 'audioMusic':game.musicEnabled=!game.musicEnabled;syncAudio(true);break;
    case 'audioEffects':game.effectsEnabled=!game.effectsEnabled;syncAudio(true);break;
    case 'audioAmbience':game.ambienceEnabled=!game.ambienceEnabled;syncAudio(true);break;
    case 'replayOpening':startOpening(true);return;
    case 'resume':pause(false);break;
    case 'reset':result=gameApi.resetFlock(game);message=result?'未归圈的羊已回到出发草地。':'先处理当前的寻羊事件。';break;
  }
  if(message||!result)notify(message||fail);
  if(result&&cue)audio.play(name==='promote'&&game.event?.type==='wolf'?'alert':cue);
  save();updateUi();if(panel)renderPanel();
  if(result&&name==='build'&&v==='warm'&&panel==='event')$('panel-body').querySelector('[data-action="light"]')?.focus({preventScroll:true});
}
function pause(to){
  paused=to;keys.clear();syncAudio();
  if(to)openPanel('settings');
  else if(panel==='settings')setPanel('settings');
  updateUi();
}
$('diary-page').addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');
  if(b)runAction(b.dataset.action,b.dataset.value);
});
$('shop-counter-body').addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');
  if(b)runAction(b.dataset.action,b.dataset.value);
});
$('leave-shop').onclick=()=>runAction('exitShop','');
$('shopkeeper-chat').onclick=$('shopkeeper-model').onclick=()=>runAction('shopTalk','');
$('diary-chapters').onchange=e=>openDiaryChapter(Number(e.target.value));
$('prev-page').onclick=()=>turnDiary(-1);
$('next-page').onclick=()=>turnDiary(1);
function updateWatchMap(){
  const wolf=game.event?.type==='wolf';
  const watch=game.dogOwned&&gameApi.dogWatching(game);
  const patrol=watch&&Boolean(game.nightWatch?.patrol);
  show('watch-map-legend',wolf||watch);
  show('wolf-map-key',wolf);
  show('dog-map-key',watch);
  $('watch-map-legend').dataset.patrol=String(patrol);
  if(watch)text('dog-map-label',patrol?'麦芽巡逻':'麦芽警戒');
  show('minimap-wolf-badge',wolf&&game.minimapCollapsed);
}
function syncMinimap(){
  const expanded=!game.minimapCollapsed;
  $('minimap-toggle').setAttribute('aria-expanded',String(expanded));
  $('minimap-content').hidden=!expanded;
  $('minimap').dataset.collapsed=String(!expanded);
  updateWatchMap();
}
$('minimap-toggle').onclick=()=>{
  game.minimapCollapsed=!game.minimapCollapsed;
  syncMinimap();save();
};
function accessibleDestinations(){
  return [
    ...(nursery.nurseryUnlocked(game)?[{type:'nursery',key:'nursery',point:{...nursery.nurserySite.door,name:nursery.nurserySite.name},
      x:nursery.nurserySite.door.x,z:nursery.nurserySite.door.z}]:[]),
    ...(geese.gooseYardUnlocked(game)?[{type:'geese',key:'geese',point:{...geese.gooseYard.door,name:geese.gooseYard.name},
      x:geese.gooseYard.door.x,z:geese.gooseYard.door.z}]:[]),
    ...(ducks.duckYardUnlocked(game)?[{type:'ducks',key:'ducks',point:{...ducks.duckYard.door,name:ducks.duckYard.name},
      x:ducks.duckYard.door.x,z:ducks.duckYard.door.z}]:[]),
    ...(poultry.coopUnlocked(game)?[{type:'coop',key:'coop',point:{...poultry.coop.door,name:poultry.coop.name},
      x:poultry.coop.door.x,z:poultry.coop.door.z}]:[]),
    ...gameApi.grazingPlots.flatMap((plot,i)=>gameApi.pastureOpen(game,i)?[{type:'grass',key:'grass:'+i,index:i,point:plot,x:plot.x,z:plot.z}]:[]),
    ...gameApi.ranchWaterPoints(game).flatMap(well=>gameApi.waterOpen(game,well)?[{type:'water',key:'water:'+well.id,point:well,x:well.tankX,z:well.tankZ}]:[]),
    ...(!game.event?patrolSites.filter(site=>patrolSitePending(game,site)).map(point=>({type:'patrol',key:'patrol:'+point.id,point,x:point.x,z:point.z})):[]),
    ...(game.rank>=6?[{type:'shop',key:'shop',point:{...farm.shop.door,name:farm.shop.name},x:farm.shop.x,z:farm.shop.z},
      ...farm.farmPlots.filter(plot=>!farm.farmAccess(game,plot)).map(plot=>({type:'field',key:'field:'+plot.id,point:plot,x:plot.x,z:plot.z}))]:[]),
  ];
}
function goToDestination(key){
  const destination=accessibleDestinations().find(place=>place.key===key);
  if(!destination)return;
  const {x,z,name}=destination.point;
  const leading=destination.type==='grass'?gameApi.leadToPasture(game,destination.index,{nearbyOnly:true}):
    destination.type==='water'&&gameApi.leadToWater(game,destination.point.id);
  if(!leading){
    game.player.target={x,z:destination.type==='field'?z+destination.point.halfZ+.45:z};
    game.herdPlot=destination.index??null;game.waterStop=null;
  }
  if(mapDialog.open)mapDialog.close();
  if(destination.type==='shop')openPanel('shop');
  if(destination.type==='coop')openPanel('coop');
  if(destination.type==='ducks')openPanel('ducks');
  if(destination.type==='geese')openPanel('geese');
  if(destination.type==='nursery')openPanel('nursery');
  if(destination.type==='patrol')openPanel('patrol');
  notify((leading?'正在带附近的羊去':'牧羊人正前往')+name+'。');
  save();
}
function updateGrazingWarning(){
  let pasture=null,amount=gameApi.lowGrassAmount+1;
  for(const sheep of game.sheep){
    if(sheep.home||sheep.missing||!gameApi.pastureOpen(game,sheep.pasturing))continue;
    const remaining=gameApi.grassAmount(game,sheep.pasturing);
    if(remaining<amount){pasture=sheep.pasturing;amount=remaining;}
  }
  if(pasture!==null){
    text('grazing-warning-text',gameApi.grazingPlots[pasture].name+(amount?'的草快吃光了':'的草吃光了'));
  }
  show('grazing-warning',pasture!==null&&panel!=='book'&&!!largeMap);
}
function updateThirstWarning(){
  const count=game.sheep.filter(s=>gameApi.needsWaterEscort(game,s)).length;
  if(count)text('thirst-warning-text',count+' 只羊很渴，附近没有水槽');
  show('thirst-warning',count>0&&panel!=='book');
}
function layoutDestinations(){
  if(!mapDialog.open||!largeMap)return;
  const building=mapDialog.dataset.mode==='build';
  const layer=building?'all':$('world-map-layer').value;
  mapLinks=[];
  largeMap.draw(game,selected,performance.now(),true,[],mapPlacement,layer);
  if(building)return;
  const occupied=[];
  const width=mapCanvas.clientWidth,height=mapCanvas.clientHeight;
  const offsets=[];
  for(let dy=-Math.ceil(height/18)*18;dy<=height+18;dy+=18){
    for(let dx=-Math.ceil(width/18)*18;dx<=width+18;dx+=18)offsets.push([dx,dy]);
  }
  offsets.sort(([x1,y1],[x2,y2])=>x1*x1+y1*y1-x2*x2-y2*y2);
  for(const pin of mapPins){
    const group=pin.type==='grass'||pin.type==='water'?'pasture':pin.type==='patrol'?'patrol':'business';
    pin.node.hidden=layer!=='all'&&layer!==group;
    if(pin.node.hidden)continue;
    const p=largeMap.project(pin.x,pin.z);
    if(!p)continue;
    const halfWidth=pin.node.offsetWidth/2,halfHeight=pin.node.offsetHeight/2;
    const anchorY=p.y-(pin.type==='grass'?27:0);
    const position=([dx,dy])=>({
      x:Math.round(gameApi.clamp(p.x+dx,halfWidth+3,width-halfWidth-3)),
      y:Math.round(gameApi.clamp(anchorY+dy,halfHeight+3,height-halfHeight-3)),halfWidth,halfHeight,
    });
    let chosen=null;
    for(const offset of offsets){
      const pos=position(offset);
      if(occupied.every(other=>Math.abs(other.x-pos.x)>=other.halfWidth+halfWidth+3||
        Math.abs(other.y-pos.y)>=other.halfHeight+halfHeight+3)){
        chosen=pos;
        break;
      }
    }
    // Keep crowded destinations selectable without covering a marker already placed.
    if(!chosen){pin.node.hidden=true;continue;}
    occupied.push(chosen);
    if(Math.abs(chosen.x-p.x)>halfWidth||Math.abs(chosen.y-p.y)>halfHeight)mapLinks.push({from:p,to:chosen});
    pin.node.style.left=chosen.x+'px';
    pin.node.style.top=chosen.y+'px';
  }
}
function openWorldMap(mode){
  if(!largeMap||mapDialog.open)return;
  const building=mode==='build';
  mapPlacement=null;
  mapDialog.dataset.mode=building?'build':'view';
  $('map-destinations').inert=building;
  mapCanvas.tabIndex=building?0:-1;
  text('world-map-title',building?'建饮水槽':'牧场大地图');
  show('world-map-navigation',!building);
  show('world-map-layer',!building&&game.rank>=6);
  show('map-layer-patrol',!building&&activePatrol(game)&&!game.event);
  show('water-placement',building);
  if(building)updateWaterPlacement();
  keys.clear();
  const select=$('world-map-select');
  select.replaceChildren(new Option('选择目的地','',true,true));
  const groups=Object.fromEntries([['grass','草场'],['water','水槽'],['patrol','巡护落枝'],['shop','商店'],['field','农田'],['coop','鸡舍'],['ducks','鸭栏'],['geese','鹅苑'],['nursery','孵化间']].map(([id,label])=>{
    const group=document.createElement('optgroup');group.label=label;return [id,group];
  }));
  mapPins=accessibleDestinations().map(place=>{
    const button=document.createElement('button');
    button.type='button';button.className='map-destination';button.dataset.kind=place.type;button.dataset.key=place.key;
    const grass=place.type==='grass';
    const amount=grass?gameApi.grassAmount(game,place.index):null;
    const reading=grass?'剩余草量 '+amount+'%':'';
    button.setAttribute('aria-label','前往'+place.point.name+(grass?'，'+reading:''));
    button.innerHTML=icon(mapTagIcons[place.type]??place.type);
    button.toggleAttribute('data-alert',place.type==='geese'&&Boolean(geese.gooseAlert(game)));
    if(grass){
      button.dataset.forage=amount===0?'empty':amount<=gameApi.lowGrassAmount?'low':'normal';
      const badge=document.createElement('span');
      badge.className='map-destination-amount';badge.textContent=amount+'%';
      button.append(badge);
    }
    const name=document.createElement('span');
    name.textContent=place.point.name;name.className='map-destination-name';
    button.append(name);button.onclick=()=>goToDestination(place.key);
    groups[place.type].append(new Option(place.point.name+(grass?' · '+amount+'%':''),place.key));
    return {...place,node:button};
  });
  select.append(...Object.values(groups).filter(group=>group.children.length));
  $('map-destinations').replaceChildren(...mapPins.map(pin=>pin.node));
  $('world-map-layer').value=mode==='patrol'?'patrol':'all';
  mapDialog.showModal();
  layoutDestinations();
  if(building)mapCanvas.focus({preventScroll:true});
}
function updateWaterPlacement(){
  const affordable=game.coins>=gameApi.waterBuildCost;
  text('water-placement-cost',gameApi.waterBuildCost+' 金币 / 座 · 持有 '+game.coins+' 金币');
  const status=mapPlacement?.error||(!affordable?'金币不足，可以先预览位置。':
    mapPlacement?gameApi.grazingPlots[mapPlacement.plot].name+'旁 · 蓝圈表示同岸羊只的饮水范围。':'在已解锁草场边上点一块空地，也可以用方向键选址。');
  text('water-placement-status',status);
  $('water-placement-status').dataset.valid=String(!!mapPlacement&&!mapPlacement.error);
  $('water-placement-confirm').disabled=!mapPlacement||!!mapPlacement.error||!affordable;
}
function selectWaterSite({x,z}){
  x=Math.round(x*10)/10;z=Math.round(z*10)/10;
  const site=gameApi.waterPlacement(game,x,z);
  const error=site.error||(world&&!world.troughSiteClear(x,z)?'这里有树或坡度太大，请换一块平坦空地。':'');
  mapPlacement={x,z,plot:site.plot,approachZ:site.z,error};
  updateWaterPlacement();
  largeMap.draw(game,selected,performance.now(),true,mapLinks,mapPlacement);
}
mapCanvas.addEventListener('click',e=>{
  if(mapDialog.dataset.mode!=='build')return;
  const box=mapCanvas.getBoundingClientRect();
  const location=largeMap.unproject(e.clientX-box.left,e.clientY-box.top);
  if(location)selectWaterSite(location);
});
mapCanvas.addEventListener('keydown',e=>{
  if(mapDialog.dataset.mode!=='build')return;
  const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const move=moves[e.key];
  if(!move)return;
  e.preventDefault();
  const start=mapPlacement||gameApi.grazingPlots.filter((_,i)=>gameApi.pastureOpen(game,i))
    .sort((a,b)=>gameApi.dist(a,game.player)-gameApi.dist(b,game.player))[0];
  if(start)selectWaterSite({x:start.x+move[0],z:start.z+move[1]});
});
$('water-placement-confirm').onclick=()=>{
  if(mapDialog.dataset.mode!=='build'||!mapPlacement||mapPlacement.error)return;
  const point=gameApi.buildWaterTrough(game,mapPlacement.x,mapPlacement.z);
  if(!point){updateWaterPlacement();return;}
  addMapTag(waterTag(point));
  mapDialog.close();save();updateUi();
  if(panel)renderPanel();
  if(panel==='build')$('panel-body').querySelector('[data-action="planWater"]')?.focus();
  audio.play('gate');notify(point.name+'已建好，附近的羊可以自行去喝水。');
};
$('open-world-map').onclick=openWorldMap;
$('map-shortcut').onclick=openWorldMap;
$('map-shortcut').hidden=!largeMap;
$('grazing-warning-map').onclick=openWorldMap;
$('thirst-warning-map').onclick=openWorldMap;
$('open-patrol').onclick=()=>runAction('openPatrol','');
$('open-goose-reminder').onclick=()=>goToDestination('geese');
$('open-night-watch').onclick=()=>openPanel(game.event?.type==='wolf'?'event':'night');
$('thirst-warning-map').hidden=!largeMap;
$('close-world-map').onclick=()=>mapDialog.close();
$('world-map-select').onchange=e=>goToDestination(e.target.value);
$('world-map-layer').onchange=layoutDestinations;
if('ResizeObserver' in window)new ResizeObserver(layoutDestinations).observe(mapCanvas);
$('close-diary').onclick=()=>setPanel('book');
$('diary').addEventListener('click',e=>{if(e.target===$('diary'))setPanel('book');});
$('diary-page').addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.target.closest('button,input,select,summary,label'))return;
  diarySwipe={id:e.pointerId,x:e.clientX,y:e.clientY};
});
$('diary-page').addEventListener('pointerup',e=>{
  if(e.pointerId!==diarySwipe?.id)return;
  const dx=e.clientX-diarySwipe.x,dy=e.clientY-diarySwipe.y;
  diarySwipe=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.45)turnDiary(dx<0?1:-1);
});
$('diary-page').addEventListener('pointercancel',()=>{diarySwipe=null;});
$('panel-body').addEventListener('input',event=>{
  const input=event.target,channel=input.dataset.volume;
  if(!channel||panel!=='settings'||saveStale)return;
  game.audioVolumes[channel]=input.valueAsNumber;
  const reading=input.value+'%';
  text(input.id+'-reading',reading);
  input.setAttribute('aria-valuetext',reading);
  syncAudio();
});
$('panel-body').addEventListener('change',event=>{
  if(event.target.dataset.volume)save();
});
$('panel-body').addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');
  if(b)runAction(b.dataset.action,b.dataset.value);
});
for(const surface of [$('panel-body'),$('diary-page'),$('shop-counter-body')]){
  surface.addEventListener('input',event=>{
    if(event.target.name!=='quantity')return;
    const form=event.target.form,output=form?.querySelector('output');
    if(output)output.textContent=(Math.max(0,Number(event.target.value)||0)*Number(form.dataset.unit))+' 金币';
  });
  surface.addEventListener('submit',event=>{
    const form=event.target;
    const type=form.dataset.ranchForm;
    if(!type)return;
    event.preventDefault();
    const data=new FormData(form),{crop,role}=form.dataset;
    let error='',feedback='';
    if(type!=='assign'&&panel!=='counter')error='请先进入溪谷商店。';
    else if(type==='buy'){
      const count=Number(data.get('quantity'));
      error=farm.buySeeds(game,crop,count);
      if(!error)feedback='买入 '+count+' 包'+farm.crops[crop].name+'种子。';
    }else if(type==='sell'){
      const count=Number(data.get('quantity')),earned=farm.sellCrops(game,crop,count);
      if(earned){feedback='出售 '+count+' 份'+farm.crops[crop].name+'，收入 '+earned+' 金币。';logNote(feedback);}
      else error='库存不足，请核对出售数量。';
    }else if(type==='hire'){
      error=staff.hireWorker(game,role,Number(data.get('start')),Number(data.get('days')));
      if(!error){logNote('与'+staff.jobs[role].name+'签订合同');openPanel('crew');feedback='合同已登记。安排任务后，工人报到时扣付工资。';}
    }else if(type==='assign'){
      const later=data.get('later')==='1';
      const plan=role==='pasture'?{ids:data.getAll('sheep').map(Number),plot:Number(data.get('pasture')),water:data.get('water'),later}:
        role==='poultry'?{yards:data.getAll('yard'),tasks:data.getAll('poultry-task'),reserve:Number(data.get('reserve')),later}:
        {fields:data.getAll('field').filter(Boolean),action:data.get('task'),crop:data.get('crop'),later};
      error=staff.assignWorker(game,role,plan);
      if(!error)feedback='任务已排入日程。';
    }
    if(error){notify(error);return;}
    if(feedback)notify(feedback);
    if(type==='buy'||type==='sell')audio.play('coins');
    save();updateUi();if(panel)renderPanel();
  });
}
for(const b of document.querySelectorAll('[data-panel]'))b.addEventListener('click',()=>{if(paused){paused=false;syncAudio();}if(b.dataset.panel==='care')selected=null;setPanel(b.dataset.panel);updateUi();});
$('close-panel').onclick=()=>{if(paused)pause(false);else if(panel)setPanel(panel);};
$('pause').onclick=()=>pause(!paused);
$('settings').onclick=()=>paused?openPanel('settings'):setPanel('settings');
$('date').onclick=()=>setPanel('weather');
$('whistle').onclick=whistle;
$('evening').onclick=()=>advance();
$('promote').onclick=()=>{
  const entry=$('promote').dataset.entry;
  if(entry==='progress'||entry==='order')openDiaryChapter(entry==='order'?1:0);
  else if(entry==='supply')openDiaryChapter(supplyPage);
  else runAction(entry,'');
};
function portraitSubjects(){
  return [...game.sheep.filter(s=>!s.missing).map(s=>({mode:'sheep',id:s.id,name:s.name})),
    ...(game.dogOwned?[{mode:'dog',name:'麦芽'}]:[]),{mode:'player',name:'牧羊人'},
    ...Object.entries({chicken:poultry.coopBuilt,duck:ducks.duckYardBuilt,goose:geese.gooseYardBuilt})
      .filter(([,built])=>built(game)).map(([mode])=>({mode,name:birdNames[mode]}))];
}
function inPortrait(){return !!birdNames[observing]||['sheep','dog','player'].includes(observing);}
function updatePortrait(){
  const active=inPortrait()&&!panel;
  $('portrait-bar').hidden=!active;
  if(!active)return;
  const sheep=game.sheep.find(s=>s.id===selected);
  text('portrait-name',birdNames[observing]??(observing==='player'?'牧羊人':observing==='dog'?'麦芽':sheep?.name??'小羊'));
  show('portrait-pet',observing==='sheep'||observing==='dog');
  const already=observing==='dog'?game.pup.pettedDay===game.day:sheep?.petted===game.day;
  $('portrait-pet').disabled=already;
  text('portrait-pet',already?'已摸摸':'摸摸');
}
function changePortrait(dir){
  const list=portraitSubjects();
  const index=list.findIndex(s=>s.mode===observing&&(s.mode!=='sheep'||s.id===selected));
  const to=list[(index+dir+list.length)%list.length];
  selected=to.id??null;
  observeCharacter(to.mode,'近看'+to.name);
}
$('portrait-back').onclick=()=>changePortrait(-1);
$('portrait-next').onclick=()=>changePortrait(1);
$('portrait-close').onclick=()=>setFollowView(true);
$('portrait-pet').onclick=()=>observing==='dog'?runAction('dogInteraction','pet'):runAction('pet',selected);
function observeCharacter(mode,label){
  if(grabbing)setGrab(false);
  atlas=false;near=true;observing=mode;
  world?.view(mode);
  $('atlas-view').setAttribute('aria-pressed','false');
  text('view-label',label);
  $('camera').setAttribute('aria-label','切换全景');
  if(panel)setPanel(panel);
  updatePortrait();
}
function toggleAtlas(on){
  atlas=on;near=false;observing='';
  world?.view(atlas?'atlas':'ranch');
  $('atlas-view').setAttribute('aria-pressed',String(atlas));
  text('view-label','牧场全景');
  $('camera').setAttribute('aria-label','切换近景');
}
$('atlas-view').onclick=()=>toggleAtlas(!atlas||world?.isPanned());
function setFollowView(on){
  atlas=false;near=on;observing='';
  world?.view(near?'follow':'ranch');
  updatePortrait();
  $('atlas-view').setAttribute('aria-pressed','false');
  text('view-label',near?'跟随视角':'牧场全景');
  $('camera').setAttribute('aria-label',near?'切换全景':'切换近景');
}
$('postcard').onclick=()=>{
  if(!world||scene||saveStale||photoDialog.open||panel==='book'||panel==='counter')return;
  keys.clear();
  try{
    const src=world.capture(()=>makePostcard(canvas,{
      season:gameApi.seasons[game.season].name,day:game.day,time:formatRanchTime(ranchMinute(game)),
      weather:gameApi.weather[currentWeather(game)].name
    }));
    $('postcard-preview').src=src;
    $('postcard-save').href=src;
    $('postcard-save').download='溪谷牧场-第'+game.day+'天.png';
    photoDialog.showModal();
    audio.play('shutter');
  }catch(error){
    console.error(error);
    notify('照片生成失败，请再试一次。');
  }
};
$('postcard-exit').onclick=()=>photoDialog.close();
photoDialog.onclose=()=>{
  $('postcard-preview').removeAttribute('src');
  $('postcard-save').removeAttribute('href');
};
$('camera').onclick=()=>setFollowView(!near||world?.isPanned());
function setGrab(on){
  grabbing=on;
  pointerDown=null;
  delete canvas.dataset.dragging;
  canvas.dataset.grab=String(on);
  $('grab-view').setAttribute('aria-pressed',String(on));
  $('pasture-labels').inert=on;
  updateUi();
}
function panView(dx,dy){
  if(!world?.pan(dx,dy))return;
  text('view-label','自由视角');
  $('camera').setAttribute('aria-label','回到跟随视角');
}
$('grab-view').disabled=!world;
$('grab-view').onclick=()=>setGrab(!grabbing);
$('plus').onclick=()=>world?.zoom(.19);
$('minus').onclick=()=>world?.zoom(-.19);
const moveKeys=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
const panKeys={arrowup:[0,36],arrowdown:[0,-36],arrowleft:[36,0],arrowright:[-36,0]};
window.addEventListener('keydown',e=>{
  if(saveStale||scene||e.metaKey||e.ctrlKey||e.altKey||mapDialog.open||photoDialog.open)return;
  const k=e.key.toLowerCase();
  if(k==='escape'){keys.clear();command=0;if(panel==='counter')runAction('exitShop','');else if(paused)pause(false);else if(panel)setPanel(panel);else if(grabbing)setGrab(false);else if(inPortrait())setFollowView(true);updateUi();return;}
  if(e.target instanceof Element&&e.target.closest('input,select,textarea')&&k!=='tab')return;
  if(panel==='book'||panel==='counter'){
    if(panel==='book'&&(k==='arrowleft'||k==='arrowright')&&!e.target.closest('summary')){e.preventDefault();turnDiary(k==='arrowleft'?-1:1);}
    if(k==='tab'){
      const modal=panel==='book'?$('diary'):$('shop-interior');
      const targets=[...modal.querySelectorAll('button:not(:disabled):not([tabindex="-1"]),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')];
      if(e.shiftKey&&document.activeElement===targets[0]){e.preventDefault();targets.at(-1)?.focus();}
      else if(!e.shiftKey&&document.activeElement===targets.at(-1)){e.preventDefault();targets[0]?.focus();}
    }
    return;
  }
  if(grabbing&&!paused&&panKeys[k]&&(e.target===canvas||e.target===$('grab-view'))){e.preventDefault();panView(...panKeys[k]);return;}
  if(moveKeys.has(k)){if(!paused){e.preventDefault();keys.add(k);}return;}
  if(e.code==='Space'&&!e.target.closest('button')&&!paused){e.preventDefault();if(!e.repeat&&game.rank>=2)whistle();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();save();});
window.addEventListener('pagehide',save);
canvas.addEventListener('wheel',e=>{e.preventDefault();world?.zoom(Math.sign(e.deltaY)*-.12);},{passive:false});
const worldSurface=$('playfield');
worldSurface.addEventListener('pointerdown',e=>{
  if(paused||e.button!==0)return;
  const tag=e.pointerType==='touch'?e.target.closest('.pasture-tag'):null;
  if(e.target!==canvas&&!tag)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  (tag||canvas).setPointerCapture(e.pointerId);
  if(pointers.size===2){
    delete canvas.dataset.dragging;
    const [a,b]=pointers.values();pinch=Math.hypot(a.x-b.x,a.y-b.y);pointerDown=null;return;
  }
  if(pointers.size===1)pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,tag};
});
worldSurface.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch!==null&&pointers.size===2){
    const [a,b]=pointers.values(),distance=Math.hypot(a.x-b.x,a.y-b.y);
    world?.zoom((distance-pinch)*.009);pinch=distance;return;
  }
  if(!pointerDown||e.pointerId!==pointerDown.id)return;
  const dx=e.clientX-pointerDown.x,dy=e.clientY-pointerDown.y;
  if(pointerDown.tag){
    if(Math.hypot(dx,dy)>=11)pointerDown.moved=true;
    return;
  }
  if(pointerDown.moved||Math.hypot(dx,dy)>7){
    if(grabbing){canvas.dataset.dragging='true';panView(dx,dy);}
    else world?.turn(-dx*.006);
    Object.assign(pointerDown,{x:e.clientX,y:e.clientY,moved:true});
  }
});
function cancelPointer(e){
  if(!pointers.delete(e.pointerId))return;
  if(pointerDown?.id===e.pointerId)pointerDown=null;
  if(pointers.size<2)pinch=null;
  delete canvas.dataset.dragging;
}
worldSurface.addEventListener('pointercancel',cancelPointer);
worldSurface.addEventListener('lostpointercapture',cancelPointer);
function isWorldTap(e,limit){
  return !paused&&!grabbing&&pointerDown?.id===e.pointerId&&!pointerDown.moved&&
    Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)<limit;
}
worldSurface.addEventListener('pointerup',e=>{
  pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
  if(!pointerDown||e.pointerId!==pointerDown.id)return;
  const tap=!pointerDown.tag&&isWorldTap(e,8);
  pointerDown=null;
  delete canvas.dataset.dragging;
  if(!tap)return;
  if(inPortrait())return;
  const groundOnly=e.pointerType==='touch'&&game.rank===1;
  const p=world?.pick(e,game,{groundOnly});if(!p)return;
  if(command){
    if(gameApi.sendDog(game,p.x,p.z,command)){notify('麦芽出发了。');audio.play('dog');}else notify('麦芽暂时无法执行。');
    command=0;updateUi();return;
  }
  const clue=game.event?.sites?.[game.event.clue];
  if(clue&&gameApi.dist(p,clue)<1.15 && gameApi.dist(game.player,clue)<2.55){runAction('clue','');return;}
  if(p.kennel){openPanel('dog');return;}
  if(p.shop){openPanel('shop');return;}
  if(p.coop){openPanel('coop');return;}
  if(p.ducks){openPanel('ducks');return;}
  if(p.geese){openPanel('geese');return;}
  if(p.nursery){openPanel('nursery');return;}
  if(p.field){runAction('openField',p.field);return;}
  if(p.dog){openDogMenu(e);return;}
  if(p.player){selected=null;observeCharacter('player','观察牧羊人');return;}
  if(p.facility){diaryPage=2;openPanel('book');return;}
  if(p.sheep){selected=p.sheep.id;openPanel('care');return;}
  if(p.water){runAction('water',p.water);return;}
  if(panel==='dogQuick')setPanel(panel);
  if(!gameApi.landOpen(game,gameApi.regionAt(p.x,p.z))){openPanel('lands');return;}
  if(!gameApi.inRiver(p.x,p.z,game.projects.bridge===2,gameApi.landOpen(game,'pines'))){
    game.player.target={x:p.x,z:p.z};game.herdPlot=null;game.waterStop=null;
  }
});
function updateMapTags(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const half=touchMapTags.matches?22:17;
  const candidates=[];
  const grazingTagCount={grass:0,water:0};
  for(const tag of mapTags){
    const {node,place}=tag;
    const pos=world?.toScreen(place.x,place.z,place.height??.24);
    node.hidden=panel==='book'||panel==='counter'||observing||!tag.visible()||!pos||pos.x<0||pos.x>width||pos.y<0||pos.y>height;
    if(node.hidden){tag.leader.setAttribute('visibility','hidden');continue;}
    const label=tag.label();
    if(label!==null&&node.title!==label){
      node.title=label;
      node.setAttribute('aria-label',tag.aria());
    }
    if(tag.forage){
      const forage=tag.forage();
      if(node.dataset.forage!==forage)node.dataset.forage=forage;
    }
    if(tag.alert)node.toggleAttribute('data-alert',Boolean(tag.alert()));
    const active=tag.active();
    if(node.getAttribute('aria-current')!==String(active))node.setAttribute('aria-current',String(active));
    const grazing=tag.kind==='grass'||tag.kind==='water';
    const priority=active?0:grazing?1:tag.kind==='patrol'?2:3;
    const order=grazing?grazingTagCount[tag.kind]++:0;
    candidates.push({tag,pos,priority,order,grazing});
  }
  const occupied=[];
  if(candidates.length){
    const surface=canvas.getBoundingClientRect();
    for(const element of mapTagHud){
      const rect=element.getBoundingClientRect();
      if(rect.width&&rect.height)occupied.push({x:rect.left-surface.left+rect.width/2,y:rect.top-surface.top+rect.height/2,hw:rect.width/2,hh:rect.height/2});
    }
    // Alternate grass and water, so neither type can fill all the available space first.
    candidates.sort((a,b)=>a.priority-b.priority||a.order-b.order);
  }
  for(const {tag,pos,grazing,priority} of candidates){
    const {node,leader}=tag;
    let placement=null;
    for(const [dx,dy] of grazing?grazingTagOffsets:mapTagOffsets){
      const x=Math.round(gameApi.clamp(pos.x+dx,half+6,width-half-6));
      const y=Math.round(gameApi.clamp(pos.y+dy,half+6,height-half-6));
      if(occupied.every(other=>Math.abs(x-other.x)>=half+other.hw+5||Math.abs(y-other.y)>=half+other.hh+5)){
        placement={x,y,hw:half,hh:half};
        occupied.push(placement);
        break;
      }
    }
    node.toggleAttribute('data-occluded',!placement);
    const displaced=priority===0&&placement&&Math.hypot(pos.x-placement.x,pos.y-placement.y)>half;
    leader.setAttribute('visibility',displaced?'visible':'hidden');
    if(!placement)continue;
    Object.assign(node.style,{left:placement.x+'px',top:placement.y+'px'});
    if(displaced){
      leader.setAttribute('x1',Math.round(pos.x));leader.setAttribute('y1',Math.round(pos.y));
      leader.setAttribute('x2',placement.x);leader.setAttribute('y2',placement.y);
    }
  }
}
const footsteps=$('herding-step');
let stepTarget=null;
function updateSteps(){
  const site=world&&near&&!panel&&!scene&&!paused&&!grabbing&&!observing&&!atlas&&!world.isPanned()&&
    !game.player.target&&gameApi.herdingStep(game);
  stepTarget=site||null;
  if(!site){footsteps.hidden=true;return;}
  const p=world.toScreen(site.x,site.z,.05);
  footsteps.hidden=p.x<22||p.x>canvas.clientWidth-22||p.y<26||p.y>canvas.clientHeight-72;
  // Keep the touch hint beside the shepherd when the first step is very close.
  const shepherd=world.toScreen(game.player.x,game.player.z,1);
  const offset=Math.hypot(p.x-shepherd.x,p.y-shepherd.y)<40?(p.x>canvas.clientWidth/2?-46:46):0;
  footsteps.style.left=Math.round(p.x+offset)+'px';
  footsteps.style.top=Math.round(p.y)+'px';
}
footsteps.onclick=()=>{
  if(!stepTarget||game.rank!==1||grabbing||!playing())return;
  game.player.target=stepTarget;
  game.herdPlot=game.waterStop=null;
  footsteps.hidden=true;
};
function updateMarker(){
  const s=game.sheep.find(a=>a.id===selected&&!a.missing);
  const point=game.event?.sites?.[game.event.clue];
  const target=panel==='book'||inPortrait()?null:point||s;
  if(!target||!world){show('marker',false);return;}
  const p=world.toScreen(target.x,target.z,point?1.3:s.age<3?1.13:s.age<7?1.61:2.05);
  Object.assign($('marker').style,{left:p.x+'px',top:p.y+'px'});
  text('marker',point?'线索 '+(game.event.clue+1):s.name);
  show('marker',true);
}
function frame(now){
  const dt=Math.max(0,Math.min(.035,(now-previous)/1000));
  previous=now;
  if(scene?.index===-1||photoDialog.open){
    requestAnimationFrame(frame);
    return;
  }
  if(playing()){
    const x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    const z=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    const n=Math.hypot(x,z)||1;
    const returning=game.runningIn;
    const before={x:game.player.x,z:game.player.z},eventBefore=game.event,gooseAlertBefore=geese.gooseAlert(game),fetchBefore=game.pup.fetch,mushroomsBefore=game.mushrooms;
    if(gameApi.step(game,dt,{x:x/n,z:z/n})){
      notify(returning&&!game.event?'羊群已归圈，可以结束今天。':'羊群已归圈。');audio.play('gate');save();
      if(panel)renderPanel();
    }
    game.player.motion=gameApi.dist(before,game.player)>.006;
    if(fetchBefore?.returning&&!game.pup.fetch&&game.seconds-fetchBefore.start<=24){notify('麦芽把球叼回来了。');save();}
    if(game.mushrooms>mushroomsBefore){
      notify('麦芽带回了 '+(game.mushrooms-mushroomsBefore)+' 朵蘑菇。');audio.play('dawn');save();
      if(panel==='dog')renderPanel();
    }
    if(!gooseAlertBefore&&geese.gooseAlert(game)){
      audio.play('goose');save();
      if(panel==='geese')renderPanel();
    }
    if(game.event!==eventBefore){
      const wolf=game.event?.type==='wolf';
      if(wolf||game.event?.afterWolf)audio.play('alert');
      notify(wolf?'林边有狼。点亮圈门灯，派麦芽巡逻，再把羊赶回圈。':
        game.event?.afterWolf?'受惊的羊躲进了草丛，循线索找它回来。':'走失的羊平安回到牧场。');
      save();
      if(wolf&&panel==='night')openPanel('event');
      else if(panel)renderPanel();
    }
    if(gameApi.automaticDayCloseStatus(game)==='')advance(false,true);
  }
  world?.draw(scene?.ranch??game,paused&&!scene?0:dt,scene?null:selected);updateShopHotspot();updateSteps();updateMapTags();updateMarker();
  if(mapDialog.open)largeMap?.draw(game,selected,now,false,mapLinks,mapPlacement,mapDialog.dataset.mode==='build'?'all':$('world-map-layer').value);
  else minimap?.draw(game,selected,now);
  if(now-lastUi>200){lastUi=now;updateUi();}
  if(!document.hidden&&now-lastWrite>3500){lastWrite=now;save();}
  requestAnimationFrame(frame);
}
$('minimap').hidden=!minimap;
$('minimap-view-key')?.toggleAttribute('hidden',!world?.viewFootprint);
const compactAssignment=matchMedia('(max-width:570px), (max-height:480px) and (orientation:landscape)');
const assignmentDefault=()=>!compactAssignment.matches||game.rank<=2&&matchMedia('(orientation:portrait)').matches;
function expandAssignment(expanded){
  $('assignment-toggle').setAttribute('aria-expanded',String(expanded));
  $('assignment-detail').hidden=!expanded;
}
expandAssignment(assignmentDefault());
compactAssignment.addEventListener('change',()=>expandAssignment(assignmentDefault()));
$('assignment-toggle').onclick=()=>expandAssignment($('assignment-detail').hidden);
syncMinimap();
syncAudio();
setFollowView(true);
updateUi();
if(firstOpening)startOpening();
$('loading-ranch').remove();
requestAnimationFrame(frame);
