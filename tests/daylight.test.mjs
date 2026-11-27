import assert from 'node:assert/strict';
import {test} from 'node:test';
import {clockTime,evening,newGame,step,upgradeSave} from '../src/game.mjs';
import {ranchLight} from '../src/daylight.mjs';

const secondsAt=(hours,minutes=0)=>(hours*60+minutes-8*60+.001)/1.7;

test('同一天按游戏时间从清晨切到夜晚，并保持昼夜过渡连续',()=>{
  const game=newGame();
  const times=[[8,0,'dawn'],[11,0,'day'],[17,30,'dusk'],[19,10,'night'],[23,30,'night']];
  for(const [h,m,phase] of times){
    game.seconds=secondsAt(h,m);
    assert.equal(ranchLight(game).phase,phase);
    assert.equal(clockTime(game),String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));
  }
  const at=h=>ranchLight({seconds:secondsAt(h)}).darkness;
  assert(at(18)<at(19)&&at(19)<at(21));
  assert.equal(at(21),1);
});

test('夜深继续经营，保存时间可读档，日结才切到次日清晨',()=>{
  const game=newGame();
  Object.assign(game,{rank:6,day:14,seconds:900});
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
