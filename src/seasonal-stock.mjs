export const freeSeasonDays=7;
export const eggFlocks={chicken:'chickens',duck:'ducks',goose:'geese'};

export function heldForOrders(game,key){
  return Object.values(game.largeFarm?.seasonal?.reservations??{}).reduce((total,entry)=>
    total+((entry.through===null||entry.through>=game.day)?(entry.items[key]??0):0),0);
}
export const freeEggStock=(game,kind)=>Math.max(0,game[eggFlocks[kind]].eggs-heldForOrders(game,kind));
