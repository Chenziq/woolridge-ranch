import assert from 'node:assert/strict';
import test from 'node:test';
import {claimFlockWish,ensureFlockWish,flockWishPanel,recordFlockCare} from '../src/flock-wishes.mjs';
import {newGame,upgradeSave} from '../src/game.mjs';

function start(day){
  const game=newGame();
  delete game.flockWish;
  Object.assign(game,{day,rank:day===1?1:5});
  ensureFlockWish(game);
  return game;
}
const reload=game=>upgradeSave(JSON.parse(JSON.stringify(game)));
const who=game=>game.sheep.find(s=>s.id===game.flockWish.sheepId);

test('首日心愿只认当天这只羊，刷新后保留达成状态，金币和亲密度只发一次',()=>{
  let game=start(1);
  const target=who(game);
  const before=game.coins;
  assert.equal(game.flockWish.kind,'pet');
  assert.equal(recordFlockCare(game,game.sheep[1],'pet'),false);
  assert.equal(recordFlockCare(game,target,'home'),false);
  assert.equal(claimFlockWish(game),0);
  assert(recordFlockCare(game,target,'pet'));
  game=reload(game);
  assert(ensureFlockWish(game).done);
  assert.equal(claimFlockWish(game),8);
  assert.equal(claimFlockWish(game),0);
  game=reload(game);
  assert(ensureFlockWish(game).claimed);
  assert.equal(claimFlockWish(game),0);
  assert.equal(game.coins,before+8);
  assert.equal(who(game).bond,target.bond+3);
});

test('食水按实际改善量累计，未完成或逾期没有惩罚，饮水量达标后可以领奖',()=>{
  let game=start(2);
  const before=game.coins;
  assert.equal(game.flockWish.kind,'eat');
  assert.equal(recordFlockCare(game,who(game),'eat',0),false);
  assert.equal(recordFlockCare(game,who(game),'eat',1.25),false);
  game=reload(game);
  assert.equal(ensureFlockWish(game).progress,1.25);
  assert(recordFlockCare(game,who(game),'eat',2.75));
  game.day++;
  assert.equal(claimFlockWish(game),0);
  assert.equal(ensureFlockWish(game).kind,'drink');
  assert.equal(game.coins,before);
  assert.equal(recordFlockCare(game,who(game),'drink',2),false);
  assert(recordFlockCare(game,who(game),'drink',2));
  assert.equal(claimFlockWish(game),8);
  game.day++;
  assert.equal(ensureFlockWish(game).kind,'home');
  game.day++;
  assert.equal(ensureFlockWish(game).kind,'pet');
  assert.equal(game.coins,before+8);
});

test('缺席羊不接新心愿，寄养后仍能兑现已经达成的心愿',()=>{
  const game=start(4);
  const first=who(game);
  game.sheep.splice(game.sheep.indexOf(first),1);
  game.boarded.push(first);
  game.sheep[0].missing=true;
  ensureFlockWish(game);
  const replacement=who(game);
  assert(!replacement.missing);
  assert.notEqual(replacement.id,first.id);
  replacement.bond=99;
  assert(recordFlockCare(game,replacement,'home'));
  game.sheep.splice(game.sheep.indexOf(replacement),1);
  game.boarded.push(replacement);
  assert.equal(ensureFlockWish(game).sheepId,replacement.id);
  assert.equal(claimFlockWish(game),8);
  assert.equal(replacement.bond,100);
});

test('补饲提前用完也能照料归圈的羊，面板按钮随状态切换',()=>{
  const game=start(2),target=who(game);
  const ui={action:(label,name)=>'<button data-action="'+name+'">'+label+'</button>'};
  assert.match(flockWishPanel(game,ui),/chapterMap/);
  assert.equal(flockWishPanel(game,ui,999),'');
  game.fed=true;
  target.home=true;
  recordFlockCare(game,target,'home');
  assert.match(flockWishPanel(game,ui,target.id),/data-action="pet"/);
  assert(recordFlockCare(game,target,'pet'));
  assert.match(flockWishPanel(game,ui),/claimFlockWish/);
  assert.equal(claimFlockWish(game),8);
  assert.doesNotMatch(flockWishPanel(game,ui),/claimFlockWish/);
});

import {pet,step,herdingStep,homeCount,feed,waterPen,evening,recall,promote,plot} from '../src/game.mjs';
test('新手按脚印赶羊，喂草升级。照料心愿会跨日更新，不会重复结算',()=>{
  for(const pause of [0,4,30,95]){
    const g=newGame();
    const run=n=>{for(let i=0;i<n*30;i++)step(g,1/30);};
    run(pause);
    assert(pet(g,0));assert(!pet(g,0));
    assert.equal(claimFlockWish(g),8);
    for(let i=0;i<9&&!g.reward;i++){
      g.player.target=herdingStep(g);
      run(1.4);
    }
    assert.equal(homeCount(g),4);
    assert.equal(herdingStep(g),null);
    assert.equal(g.coins,53);
    assert(feed(g));assert(promote(g));assert.equal(g.rank,2);
    assert(!evening(g));assert(plot(g,0));assert(evening(g));
    assert.equal(g.flockWish.day,2);
    assert.equal(claimFlockWish(g),0);
    assert.equal(herdingStep(g),null);
  }
});
test('归圈、喂草和给水真实改变状态后分别达成心愿',()=>{
  for(const [day,action] of [[2,feed],[3,waterPen],[4,null]]){
    const g=start(day);
    g.sheep.forEach(s=>{s.hunger=70;s.thirst=64;});
    assert(recall(g));
    for(let i=0;i<1800&&!g.reward;i++)step(g,1/30);
    assert.equal(homeCount(g),4);
    if(action){assert(!g.flockWish.done);assert(action(g));}
    const restored=reload(g);
    assert(restored.flockWish.done);
    assert.equal(claimFlockWish(restored),8);
    assert.equal(claimFlockWish(reload(restored)),0);
  }
});
