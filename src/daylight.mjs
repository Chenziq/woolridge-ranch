export const dayStart=8*60;
const dawnStart=5*60;
export const duskStart=17*60+20;
export const nightStart=19*60+10;
export const wolfCheckTime=20*60;
const minutesPerDay=24*60;
export const dayEnd=dayStart+minutesPerDay;
const stages=[
  [duskStart,1.35],
  [nightStart,1.15],
  [wolfCheckTime,1.25],
  [minutesPerDay,2.5],
  [dayEnd,4],
];
const phaseLabels={dawn:'清晨',day:'白天',dusk:'黄昏',night:'夜晚'};

function fade(minute,from,to){
  const fraction=Math.max(0,Math.min(1,(minute-from)/(to-from)));
  return fraction*fraction*(3-2*fraction);
}

export function migrateRanchClock(game){
  const oldMinutes=dayStart+Math.max(0,Number.isFinite(game.seconds)?game.seconds:0)*1.7;
  game.clockMinutes=Number.isFinite(game.clockMinutes)?Math.max(dayStart,game.clockMinutes):Math.min(minutesPerDay,oldMinutes);
}

export function advanceRanchClock(game,elapsed){
  let minutes=game.clockMinutes;
  while(elapsed>0){
    const cycle=Math.floor((minutes-dayStart)/minutesPerDay)*minutesPerDay;
    const [boundary,rate]=stages.find(([end])=>minutes<end+cycle);
    const end=boundary+cycle;
    const toBoundary=(end-minutes)/rate;
    if(elapsed<toBoundary){minutes+=elapsed*rate;break;}
    minutes=end;
    elapsed-=toBoundary;
  }
  game.clockMinutes=minutes;
}

export const ranchMinute=game=>Math.floor(game.clockMinutes)%minutesPerDay;
export const clockProgress=minute=>(minute-dayStart+minutesPerDay)%minutesPerDay/minutesPerDay;
export const isNight=game=>ranchMinute(game)>=nightStart||ranchMinute(game)<dayStart;

export function ranchLight(game){
  const minute=ranchMinute(game);
  const phase=minute<dawnStart?'night':minute<9*60?'dawn':minute<duskStart?'day':minute<nightStart?'dusk':'night';
  const morning=.72*fade(minute,dawnStart,6*60+30)*(1-fade(minute,6*60+30,9*60));
  const evening=fade(minute,17*60,18*60+35)*(1-fade(minute,18*60+35,20*60));
  const darkness=minute<dayStart?1-fade(minute,4*60+45,7*60+30):fade(minute,18*60,20*60+15);
  return {minute,phase,label:phaseLabels[phase],warmth:Math.max(morning,evening),darkness};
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
export const overnightWeather=game=>game.clockMinutes>=nightStart?nightForecast(game):null;
export const rainedToday=game=>game.weather==='rain'||overnightWeather(game)==='rain';
