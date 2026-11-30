import assert from 'node:assert/strict';
import {test} from 'node:test';
import {clockTime,evening,newGame,step,upgradeSave} from '../src/game.mjs';
import {advanceRanchClock,dayStart,duskStart,nightStart,ranchLight,wolfCheckTime} from '../src/daylight.mjs';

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

test('夜深继续经营，保存时间可读档，日结才切到次日清晨',()=>{
  const game=newGame();
  Object.assign(game,{rank:6,day:14,seconds:900});
  delete game.clockMinutes;
  const restored=upgradeSave(JSON.parse(JSON.stringify(game)));
  step(restored,.03);
  assert.equal(restored.day,14);
  assert.equal(clockTime(restored),'23:50');
  for(const sheep of restored.sheep)sheep.home=true;
  assert.ok(evening(restored));
  assert.equal(restored.day,15);
  assert.equal(clockTime(restored),'08:00');
  assert.equal(ranchLight(restored).phase,'dawn');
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
