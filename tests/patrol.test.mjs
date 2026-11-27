import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evening,newGame,upgradeSave} from '../src/game.mjs';
import {activePatrol,clearPatrolSite,patrolReward,patrolSitePending,patrolSites} from '../src/patrol.mjs';

function rainBeforeDawn(free=true){
  const game=newGame();
  Object.assign(game,{rank:12,free,day:23,season:1,seasonDay:1,weather:'rain'});
  for(const sheep of game.sheep)sheep.home=true;
  return game;
}

test('自由经营雨停后才生成巡护，尚未清完也可日结并续玩',()=>{
  const training=rainBeforeDawn(false);
  assert.ok(evening(training));
  assert.equal(activePatrol(training),false);
  const game=rainBeforeDawn();
  assert.ok(evening(game));
  assert.equal(game.day,24);
  assert.equal(activePatrol(game),true);
  assert.ok(patrolSites.every(site=>patrolSitePending(game,site)));
  assert.ok(game.diary.some(entry=>entry.note.includes('三处落枝')));
  const first=patrolSites[0];
  assert.equal(clearPatrolSite(game,first.id),null);
  Object.assign(game.player,first);
  assert.equal(clearPatrolSite(game,first.id).reward,0);
  assert.equal(clearPatrolSite(game,first.id),null);
  const saved=upgradeSave(JSON.parse(JSON.stringify(game)));
  for(const sheep of saved.sheep)sheep.home=true;
  assert.ok(evening(saved));
  assert.equal(activePatrol(saved),true);
  assert.equal(patrolSitePending(saved,first),false);
});

test('清完三处只发一次报酬，紧急事件优先，下一季可刷新',()=>{
  const game=rainBeforeDawn();
  assert.ok(evening(game));
  const balance=game.coins;
  const [first,...others]=patrolSites;
  Object.assign(game.player,first);
  game.event={type:'wolf'};
  assert.equal(clearPatrolSite(game,first.id),null);
  game.event=null;
  assert.equal(clearPatrolSite(game,first.id).reward,0);
  for(const site of others){
    Object.assign(game.player,site);
    clearPatrolSite(game,site.id);
  }
  assert.equal(game.coins,balance+patrolReward);
  assert.equal(activePatrol(game),false);
  assert.equal(clearPatrolSite(game,others.at(-1).id),null);

  Object.assign(game,{day:28,seasonDay:6,weather:'cloud',rainForMushrooms:true});
  for(const sheep of game.sheep)sheep.home=true;
  assert.ok(evening(game));
  assert.equal(activePatrol(game),false);
  Object.assign(game,{day:29,seasonDay:7,weather:'rain',lastEvent:29});
  for(const sheep of game.sheep)sheep.home=true;
  assert.ok(evening(game));
  assert.equal(game.day,30);
  assert.equal(activePatrol(game),false);
  for(const sheep of game.sheep)sheep.home=true;
  assert.ok(evening(game));
  assert.equal(game.day,31);
  assert.equal(activePatrol(game),true);
});
