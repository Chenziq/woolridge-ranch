import assert from 'node:assert/strict';
import {test} from 'node:test';
import {automaticDayCloseStatus,clockTime,evening,newGame,upgradeSave} from '../src/game.mjs';
import {advanceRanchClock,dayEnd,dayStart,duskStart,nightStart,ranchLight,rainedToday,wolfCheckTime} from '../src/daylight.mjs';

const timeAt=(hours,minutes=0)=>hours*60+minutes;

test('同一天按游戏时间从清晨切到夜晚，并保持昼夜过渡连续',()=>{
  const game=newGame();
  const times=[[8,0,'dawn'],[11,0,'day'],[17,30,'dusk'],[19,10,'night'],[23,30,'night']];
  for(const [h,m,phase] of times){
    game.clockMinutes=timeAt(h,m);
    assert.equal(ranchLight(game).phase,phase);
    assert.equal(clockTime(game),String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));
  }
  const at=h=>ranchLight({clockMinutes:timeAt(h)}).darkness;
  assert(at(18)<at(19)&&at(19)<at(21));
  assert.equal(at(21),1);
});

test('旧档过午夜后继续走时，凌晨由暗到明，羊在圈外也能跨过 08:00',()=>{
  const game=newGame();
  Object.assign(game,{rank:6,day:14,weather:'cloud',season:1,clockMinutes:timeAt(23,50)});
  const restored=upgradeSave(JSON.parse(JSON.stringify(game)));
  assert.equal(clockTime(restored),'23:50');
  advanceRanchClock(restored,4);
  assert.equal(clockTime(restored),'00:00');
  assert.equal(ranchLight(restored).phase,'night');
  assert.equal(automaticDayCloseStatus(restored),null);
  assert.equal(evening(restored,{automatic:true}),false);
  advanceRanchClock(restored,60/4);
  assert.equal(clockTime(restored),'01:00');
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(restored))).clockMinutes,restored.clockMinutes);
  advanceRanchClock(restored,4*60/4);
  const firstLight=ranchLight(restored);
  assert.equal(clockTime(restored),'05:00');
  assert.equal(firstLight.phase,'dawn');
  advanceRanchClock(restored,90/4);
  assert.equal(clockTime(restored),'06:30');
  assert(ranchLight(restored).darkness<firstLight.darkness);
  advanceRanchClock(restored,90/4);
  assert.equal(clockTime(restored),'08:00');
  assert.equal(ranchLight(restored).darkness,0);
  assert.equal(automaticDayCloseStatus(restored),'等待羊群归圈');
  assert.equal(evening(restored,{automatic:true}),false);
  advanceRanchClock(restored,60/1.35+.01);
  assert.equal(clockTime(restored),'09:00');
  assert.equal(restored.day,14);
  assert.equal(rainedToday(restored),false);
  restored.weather='cloud';
  restored.day=15;
  assert.equal(rainedToday(restored),true,'凌晨的雨仍计入日结');
  for(const sheep of restored.sheep)sheep.home=true;
  assert.equal(automaticDayCloseStatus(restored),'');
  const coins=restored.coins,position={...restored.player};
  assert.ok(evening(restored,{automatic:true}));
  assert.equal(restored.day,16);
  assert.equal(clockTime(restored),'09:00');
  assert.deepEqual(restored.player,position);
  assert.equal(automaticDayCloseStatus(restored),null);
  assert.equal(restored.coins,coins+20);
  assert.equal(evening(restored,{automatic:true}),false);
});

test('早上日结等教学、未解决的事件和当日工人，时钟照常前进',()=>{
  const game=newGame();
  game.clockMinutes=dayEnd;
  assert.equal(automaticDayCloseStatus(game),'先完成新手引导');
  game.rank=2;
  assert.equal(automaticDayCloseStatus(game),'先在日记本安排放牧地');
  game.rank=6;
  game.event={type:'missing'};
  for(const sheep of game.sheep)sheep.home=true;
  assert.equal(automaticDayCloseStatus(game),'先处理牧场事件');
  game.event=null;
  game.farm.workers.farm={start:game.day,end:game.day,plan:{},phase:'scheduled'};
  assert.equal(automaticDayCloseStatus(game),'等待工人收工');
  game.farm.workers.farm.phase='done';
  assert.equal(automaticDayCloseStatus(game),'');
  advanceRanchClock(game,(duskStart-dayStart)/1.35+.01);
  assert.equal(automaticDayCloseStatus(game),'等待下一次天亮');
});

test('旧档延续原有时刻，新节奏保留黄昏和夜间准备时间',()=>{
  const old=newGame();
  delete old.clockMinutes;
  old.seconds=(18*60-dayStart)/1.7;
  upgradeSave(old);
  assert.equal(clockTime(old),'18:00');
  assert.equal(old.seconds,(18*60-dayStart)/1.7);
  const game=newGame();
  advanceRanchClock(game,(duskStart-dayStart)/1.35+(nightStart-duskStart)/1.15);
  assert.equal(clockTime(game),'19:10');
  advanceRanchClock(game,(wolfCheckTime-nightStart)/1.25);
  assert.equal(clockTime(game),'20:00');
  advanceRanchClock(game,1);
  assert.equal(clockTime(game),'20:02');
});
