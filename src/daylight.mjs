export const dayStart=8*60;
export const duskStart=17*60+20;
export const nightStart=19*60+10;
export const wolfCheckTime=20*60;
export const dayEnd=24*60;
const stages=[
  [duskStart,1.35],
  [nightStart,1.15],
  [wolfCheckTime,1.25],
  [dayEnd,2.5],
];
const phaseLabels={dawn:'清晨',day:'白天',dusk:'黄昏',night:'夜晚'};

function fade(minute,from,to){
  const fraction=Math.max(0,Math.min(1,(minute-from)/(to-from)));
  return fraction*fraction*(3-2*fraction);
}

export function migrateRanchClock(game){
  const oldMinutes=dayStart+Math.max(0,Number.isFinite(game.seconds)?game.seconds:0)*1.7;
  game.clockMinutes=Math.max(dayStart,Math.min(dayEnd,Number.isFinite(game.clockMinutes)?game.clockMinutes:oldMinutes));
}

export function advanceRanchClock(game,elapsed){
  let minutes=game.clockMinutes;
  for(const [end,rate] of stages){
    if(minutes>=end)continue;
    const toBoundary=(end-minutes)/rate;
    if(elapsed<toBoundary){
      minutes+=elapsed*rate;
      break;
    }
    minutes=end;
    elapsed-=toBoundary;
  }
  game.clockMinutes=minutes;
}

export const ranchMinute=game=>Math.floor(game.clockMinutes);
export const clockProgress=minute=>(minute-dayStart)/(dayEnd-dayStart);
export const isNight=game=>ranchMinute(game)>=nightStart;

export function ranchLight(game){
  const minute=ranchMinute(game);
  const phase=minute<9*60?'dawn':minute<duskStart?'day':minute<nightStart?'dusk':'night';
  const morning=.38*(1-fade(minute,dayStart,9*60));
  const evening=fade(minute,17*60,18*60+35)*(1-fade(minute,18*60+35,20*60));
  return {minute,phase,label:phaseLabels[phase],warmth:Math.max(morning,evening),darkness:fade(minute,18*60,20*60+15)};
}

export function formatRanchTime(minute){
  return String(Math.floor(minute/60)%24).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
}

const nightPatterns={
  sun:['sun','sun','cloud','sun'],
  cloud:['cloud','rain','sun','cloud'],
  rain:['rain','cloud','rain','sun'],
};
export function nightForecast(game){
  const pattern=game.season===3?['snow','cloud','sun','snow']:nightPatterns[game.weather]??nightPatterns.sun;
  return pattern[(game.day+game.season*2)%pattern.length];
}
export const currentWeather=game=>isNight(game)?nightForecast(game):game.weather;
export const rainedToday=game=>game.weather==='rain'||currentWeather(game)==='rain';
