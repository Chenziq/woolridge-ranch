const dayStart=8*60;
const dayEnd=23*60+50;
const minutesPerSecond=1.7;
const phaseLabels={dawn:'清晨',day:'白天',dusk:'黄昏',night:'夜晚'};

function fade(minute,from,to){
  const fraction=Math.max(0,Math.min(1,(minute-from)/(to-from)));
  return fraction*fraction*(3-2*fraction);
}

export const ranchMinute=game=>Math.floor(Math.min(dayEnd,dayStart+Math.max(0,game.seconds)*minutesPerSecond));
export const nightStart=19*60+10;
export const isNight=game=>ranchMinute(game)>=nightStart;

export function ranchLight(game){
  const minute=ranchMinute(game);
  const phase=minute<9*60?'dawn':minute<17*60+20?'day':minute<nightStart?'dusk':'night';
  const morning=.38*(1-fade(minute,dayStart,9*60));
  const evening=fade(minute,17*60,18*60+35)*(1-fade(minute,18*60+35,20*60));
  return {minute,phase,label:phaseLabels[phase],warmth:Math.max(morning,evening),darkness:fade(minute,18*60,20*60+15)};
}

export function formatRanchTime(minute){
  return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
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
