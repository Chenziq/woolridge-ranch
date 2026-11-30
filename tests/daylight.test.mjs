import assert from 'node:assert/strict';
import {test} from 'node:test';
import {clockTime,evening,midnightStatus,newGame,step,upgradeSave} from '../src/game.mjs';
import {advanceRanchClock,dayEnd,dayStart,duskStart,nightStart,ranchLight,wolfCheckTime} from '../src/daylight.mjs';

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

test('旧档的 23:50 继续走到午夜，羊群安全归圈后才能日结',()=>{
  const game=newGame();
  Object.assign(game,{rank:6,day:14,clockMinutes:timeAt(23,50)});
  const restored=upgradeSave(JSON.parse(JSON.stringify(game)));
  assert.equal(clockTime(restored),'23:50');
  step(restored,3.8);
  assert.equal(clockTime(restored),'23:59');
  assert.equal(midnightStatus(restored),null);
  step(restored,.3);
  assert.equal(clockTime(restored),'00:00');
  assert.equal(ranchLight(restored).phase,'night');
  assert.equal(midnightStatus(restored),'等待羊群归圈');
  assert.equal(evening(restored),false);
  for(const sheep of restored.sheep)sheep.home=true;
  assert.equal(midnightStatus(restored),'');
  const coins=restored.coins;
  assert.ok(evening(restored));
  assert.equal(restored.day,15);
  assert.equal(clockTime(restored),'08:00');
  assert.equal(ranchLight(restored).phase,'dawn');
  assert.equal(midnightStatus(restored),null);
  assert.equal(restored.coins,coins+20);
});

test('午夜等教学、未解决的事件和当日工人完成，不跳过任何事项',()=>{
  const game=newGame();
  game.clockMinutes=dayEnd;
  assert.equal(midnightStatus(game),'先完成新手引导');
  game.rank=2;
  assert.equal(midnightStatus(game),'先在日记本安排放牧地');
  game.rank=6;
  game.event={type:'missing'};
  for(const sheep of game.sheep)sheep.home=true;
  assert.equal(midnightStatus(game),'先处理牧场事件');
  game.event=null;
  game.farm.workers.farm={start:game.day,end:game.day,plan:{},phase:'scheduled'};
  assert.equal(midnightStatus(game),'等待工人收工');
  game.farm.workers.farm.phase='done';
  assert.equal(midnightStatus(game),'');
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
