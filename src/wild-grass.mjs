const bucketSize=4,searchRadius=2.65;
const key=(x,z)=>Math.floor(x/bucketSize)+':'+Math.floor(z/bucketSize);
const sproutCover=.12;
const seasonRegrowthSeconds=[145,180,220,320];

export function createWildGrassLayout(terrainPoint,plantable,regionAt){
  const patches=[],buckets=new Map();
  let seed=72641;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const cols=42,rows=34;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const [x,z]=terrainPoint(-1+2*(col+.16+random()*.68)/cols,-1+2*(row+.16+random()*.68)/rows);
    const capacity=1.7+random()*1.35,turn=random()*Math.PI*2,shade=random();
    if(!plantable(x,z))continue;
    const patch={id:row*cols+col,x,z,region:regionAt(x,z),capacity,turn,shade};
    patches.push(patch);
    const cell=key(x,z);
    if(!buckets.has(cell))buckets.set(cell,[]);
    buckets.get(cell).push(patch);
  }
  function nearest(game,actor,region,available){
    let best=null,limit=searchRadius**2;
    for(let bz=Math.floor((actor.z-searchRadius)/bucketSize);bz<=Math.floor((actor.z+searchRadius)/bucketSize);bz++){
      for(let bx=Math.floor((actor.x-searchRadius)/bucketSize);bx<=Math.floor((actor.x+searchRadius)/bucketSize);bx++){
        for(const patch of buckets.get(bx+':'+bz)??[]){
          const distance=(patch.x-actor.x)**2+(patch.z-actor.z)**2;
          if(distance>=limit||patch.region!==region||!available(patch)||!wildGrassCover(game,patch))continue;
          best=patch;limit=distance;
        }
      }
    }
    return best;
  }
  return {patches,nearest};
}

export function wildGrassCover(game,patch){
  const fullAt=game.wildGrassWear?.[patch.id];
  if(fullAt===undefined)return 1;
  const cover=Math.min(1,1+game.wildGrowth-fullAt);
  return cover>=sproutCover?cover:0;
}

export function biteWildGrass(game,patch,appetite){
  const available=wildGrassCover(game,patch)*patch.capacity;
  const eaten=Math.min(available,appetite);
  if(eaten<=0)return 0;
  const cover=(available-eaten)/patch.capacity;
  game.wildGrassWear[patch.id]=game.wildGrowth+1-(cover>=sproutCover?cover:-.07);
  return eaten;
}

export function advanceWildGrowth(game,seconds,drought){
  const pace=seasonRegrowthSeconds[game.season];
  const weather=game.weather==='rain'?1.65:game.weather==='snow'?.7:1;
  game.wildGrowth+=seconds/pace*weather*(1-drought*.62);
}

export function finishWildGrassDay(game,drought){
  advanceWildGrowth(game,44,drought);
  for(const id in game.wildGrassWear)if(game.wildGrassWear[id]<=game.wildGrowth)delete game.wildGrassWear[id];
}
