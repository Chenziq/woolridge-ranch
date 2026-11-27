import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dogWatching,evening,handleWolf,newGame,setNightDefense,step,upgradeSave,watchLampOn} from '../src/game.mjs';
import {currentWeather,nightForecast,rainedToday} from '../src/daylight.mjs';

const secondsAt=(hour,minute=0)=>(hour*60+minute-480+.001)/1.7;
const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));

function nightRanch(){
  const game=newGame();
  Object.assign(game,{rank:12,free:true,day:25,season:1,weather:'cloud',seconds:secondsAt(19,30),dogOwned:true});
  game.built.warm=true;
  return game;
}

test('每晚只判定一次狼来访，提前点灯并巡逻会拦下狼',()=>{
  const unprotected=nightRanch();
  const protectedRanch=nightRanch();
  assert(setNightDefense(protectedRanch,'light'));
  assert(setNightDefense(protectedRanch,'patrol'));
  for(const game of [unprotected,protectedRanch]){
    step(game,.03);
    assert.equal(game.event,null);
    game.seconds=secondsAt(20);
    step(game,.03);
    assert.equal(game.nightWatch.checked,true);
  }
  assert.equal(unprotected.event.night,true);
  assert.equal(protectedRanch.event,null);
  const resumed=reload(protectedRanch);
  assert(watchLampOn(resumed));
  assert(dogWatching(resumed));
  assert(setNightDefense(resumed,'light'));
  assert(setNightDefense(resumed,'patrol'));
  step(resumed,.03);
  assert.equal(resumed.event,null);
});

test('狼来访的灯光和巡逻可读档，日结才结束当晚值守',()=>{
  const game=nightRanch();
  game.seconds=secondsAt(20);
  step(game,.03);
  assert(handleWolf(game,'light'));
  assert(handleWolf(game,'guard'));
  const resumed=reload(game);
  assert.equal(handleWolf(resumed,'close'),false);
  for(const s of resumed.sheep)s.home=true;
  assert(handleWolf(resumed,'close'));
  assert(watchLampOn(resumed));
  assert(dogWatching(resumed));
  assert(evening(resumed));
  assert.equal(resumed.day,26);
  assert.equal(resumed.nightWatch,null);
  assert.equal(resumed.event,null);
});

test('未布防的夜狼只会惊走圈外成年羊',()=>{
  const game=nightRanch();
  game.sheep[0].home=true;
  game.seconds=secondsAt(20);
  step(game,.03);
  game.seconds+=66;
  step(game,.03);
  assert.equal(game.event?.type,'missing');
  assert.equal(game.event.afterWolf,true);
  assert.notEqual(game.event.sheep,game.sheep[0].id);
  assert(game.sheep[0].home);
});

test('预报与入夜天气一致，夜雨计入当天雨量',()=>{
  const game=nightRanch();
  Object.assign(game,{day:23,season:1,weather:'cloud',seconds:secondsAt(19,9)});
  assert.equal(nightForecast(game),'rain');
  assert.equal(currentWeather(game),'cloud');
  assert.equal(rainedToday(game),false);
  game.seconds=secondsAt(19,10);
  assert.equal(currentWeather(game),'rain');
  assert.equal(rainedToday(game),true);
  const saved=reload(game);
  assert.equal(currentWeather(saved),'rain');
  Object.assign(saved,{day:26,weather:'sun'});
  assert.equal(currentWeather(saved),'sun');
  Object.assign(saved,{day:26,season:3,weather:'sun'});
  assert.equal(currentWeather(saved),'snow');
});
