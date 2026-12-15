import * as T from './vendor/three.module.js';
import {grazingPlots,landOpen,pastureDrought,pastureOpen,underBuiltTrough,wildGrassPatches} from './game.mjs?v=0.7.0';
import {pastureCoverage,pastureDistance,pastureGridSize} from './pasture-growth.mjs';
import {wildGrassCover} from './wild-grass.mjs';

const tau=Math.PI*2;
const saturate=v=>Math.min(1,Math.max(0,v));
const smooth=(a,b,x)=>{const t=saturate((x-a)/(b-a));return t*t*(3-2*t);};
function randomSequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function grassClump(){
  const coords=[];
  for(let i=0;i<5;i++){
    const a=i*2.39996;
    const x=Math.cos(a),z=Math.sin(a),h=[1,.76,.84,.62,.9][i],curve=.34+.07*i,root=.055*i;
    const points=[
      [x*root-z*.079,0,z*root+x*.079],[x*root+z*.079,0,z*root-x*.079],
      [x*(root+curve*.48)-z*.054,h*.62,z*(root+curve*.48)+x*.054],
      [x*(root+curve*.48)+z*.054,h*.62,z*(root+curve*.48)-x*.054],
      [x*(root+curve),h,z*(root+curve)],
    ];
    for(const k of [0,1,2,1,3,2,2,3,4])coords.push(...points[k]);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));mesh.computeVertexNormals();
  return mesh;
}
export function createWildGrassVisuals(root,height,material){
  const grass=new T.InstancedMesh(grassClump(),material,wildGrassPatches.length);
  grass.instanceMatrix.setUsage(T.DynamicDrawUsage);
  grass.receiveShadow=true;
  root.add(grass);
  const patches=wildGrassPatches.map(patch=>({patch,y:height(patch.x,patch.z)+.012,cover:-1}));
  const transform=new T.Object3D();
  const deep=new T.Color('#758f44'),fresh=new T.Color('#a3b95f'),dry=new T.Color('#c3a35f'),tint=new T.Color();
  let previousTime=-Infinity,previousDrought=-1;
  function draw(game,t){
    if(t-previousTime<.18)return;
    previousTime=t;
    const drought=pastureDrought(game),recolor=drought!==previousDrought;
    previousDrought=drought;
    let changed=false;
    for(const [i,entry] of patches.entries()){
      const {patch,y}=entry;
      const cover=landOpen(game,patch.region)&&!underBuiltTrough(game,patch.x,patch.z)?Math.round(wildGrassCover(game,patch)*24)/24:0;
      if(cover!==entry.cover){
        entry.cover=cover;
        const spread=cover?(.56+patch.shade*.19)*(.44+cover*.56):0;
        const bladeHeight=cover?(.33+patch.shade*.19)*(.15+cover*.85):0;
        transform.position.set(patch.x,y,patch.z);transform.rotation.set(0,patch.turn,0);
        transform.scale.set(spread,bladeHeight,spread);transform.updateMatrix();
        grass.setMatrixAt(i,transform.matrix);
        changed=true;
      }
      if(recolor)grass.setColorAt(i,tint.copy(deep).lerp(fresh,patch.shade).lerp(dry,drought*.8));
    }
    if(changed)grass.instanceMatrix.needsUpdate=true;
    if(recolor)grass.instanceColor.needsUpdate=true;
  }
  return {draw};
}
function soilPatch(field,height,plantable,soilMaterial){
  const g=new T.PlaneGeometry(field.rx*2.1,field.rz*2.1,34,30).rotateX(-Math.PI/2);
  const pos=g.attributes.position;
  const rgba=new T.Float32BufferAttribute(new Float32Array(pos.count*4),4).setUsage(T.DynamicDrawUsage);
  const edgeWeights=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=field.x+pos.getX(i),z=field.z+pos.getZ(i);
    pos.setXYZ(i,x,height(x,z)+.021,z);
    const edge=pastureDistance(field,x,z)+.045*Math.sin(x*2.61+z*1.43)*Math.cos(z*2.64);
    edgeWeights[i]=plantable(x,z)?1-smooth(.77,1.02,edge):0;
  }
  g.setAttribute('color',rgba);g.computeVertexNormals();
  const mesh=new T.Mesh(g,soilMaterial);
  mesh.receiveShadow=true;mesh.renderOrder=1;
  return {mesh,rgba,edgeWeights};
}
function seedPlants(field,index,height,plantable){
  const random=randomSequence(531+index*811);
  const count=Math.min(900,Math.round(Math.PI*field.rx*field.rz*7.7));
  const plants=[];
  for(let i=0;i<count;i++){
    const a=random()*tau,r=Math.sqrt(random())*.987;
    const x=field.x+Math.cos(a)*r*field.rx,z=field.z+Math.sin(a)*r*field.rz;
    if(!plantable(x,z))continue;
    const shade=random(),heightFactor=.77+random()*.65;
    plants.push({x,z,y:height(x,z)+.014,turn:random()*tau,limit:random(),heightFactor,shade});
  }
  return plants;
}
export function createPastureVisuals(root,height,plantable,grassMaterial){
  const bladeGeometry=grassClump();
  const soilMaterial=new T.MeshStandardMaterial({
    color:'#fff',vertexColors:true,transparent:true,depthWrite:false,roughness:1,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  });
  const patches=grazingPlots.map((field,index)=>{
    const soil=soilPatch(field,height,plantable,soilMaterial);
    const plants=seedPlants(field,index,height,plantable);
    const grass=new T.InstancedMesh(bladeGeometry,grassMaterial,plants.length);
    grass.instanceMatrix.setUsage(T.DynamicDrawUsage);
    grass.receiveShadow=true;grass.count=0;
    grass.boundingSphere=new T.Sphere(
      new T.Vector3(field.x,height(field.x,field.z),field.z),Math.hypot(field.rx,field.rz,5),
    );
    root.add(soil.mesh,grass);
    return {field,index,soil,plants,grass,amount:null,cells:new Float32Array(pastureGridSize**2),settled:false};
  });
  const transform=new T.Object3D();
  const low=new T.Color('#6e893f'),high=new T.Color('#a4bd62');
  const earth=new T.Color(),accent=new T.Color(),tint=new T.Color();
  const dryTips=new T.Color('#c4a353'),drySoil=new T.Color('#b69a52');
  let last=-Infinity,previousSeason=-1,previousWeather='',previousDrought=-1;
  function draw(game,t){
    if(t-last<.09)return;
    const dt=Math.min(.25,t-last);
    last=t;
    const drought=pastureDrought(game);
    const recolor=game.season!==previousSeason||game.weather!==previousWeather||drought!==previousDrought;
    if(recolor){
      const rich=game.weather==='rain'?'#806543':game.season===3?'#a5937e':'#ac8b58';
      earth.set(rich);accent.set(game.weather==='rain'?'#9a7f53':'#c5a46d');
      previousSeason=game.season;previousWeather=game.weather;previousDrought=drought;
    }
    for(const patch of patches){
      const {field,index,soil,plants,grass,cells}=patch;
      const usable=pastureOpen(game,index);
      grass.visible=usable;
      if(!usable){soil.mesh.visible=false;patch.usable=false;continue;}
      const amount=game.forage[index];
      const bites=game.pastureWear?.[index];
      const initial=patch.amount===null;
      const targetChanged=patch.goal!==amount||patch.usable!==usable||patch.bites!==bites;
      if(!initial&&!recolor&&!targetChanged&&patch.settled)continue;
      patch.usable=usable;patch.goal=amount;patch.bites=bites;
      const rate=amount>(patch.amount??amount)?3.7:9;
      const ease=initial?1:1-Math.exp(-dt*rate);
      patch.amount=initial?amount:patch.amount+(amount-patch.amount)*ease;
      if(Math.abs(patch.amount-amount)<.12)patch.amount=amount;
      patch.settled=patch.amount===amount;
      for(let i=0;i<cells.length;i++){
        const to=bites?.[i]??0;
        const next=cells[i]+(to-cells[i])*ease;
        cells[i]=Math.abs(to-next)<.006?to:next;
        if(Math.abs(cells[i]-to)>.006)patch.settled=false;
      }
      soil.mesh.visible=drought>.02||!patch.settled||amount<78||cells.some(wear=>wear>.006);
      if(soil.mesh.visible){
        const pos=soil.mesh.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),z=pos.getZ(i);
          const coverage=pastureCoverage(field,x,z,patch.amount,cells);
          const variation=.52+.23*Math.sin(x*1.2+z*.71)+.18*Math.cos(x*3.4-z*2.6);
          tint.copy(earth).lerp(accent,variation).lerp(drySoil,drought*.48);
          const worn=1-smooth(.07,.87,coverage);
          const soilVisible=Math.max(worn,drought*(.31+variation*.31))*soil.edgeWeights[i];
          soil.rgba.setXYZW(i,tint.r,tint.g,tint.b,soilVisible*.92);
        }
        soil.rgba.needsUpdate=true;
      }
      let visible=0;
      for(const plant of plants){
        const {x,y,z,turn,limit,heightFactor,shade}=plant;
        const coverage=pastureCoverage(field,x,z,patch.amount,cells);
        const density=smooth(.035,.9,coverage)**.63;
        const sprout=smooth(limit-.07,limit+.06,density);
        if(coverage<.044||sprout<.045)continue;
        const h=(.102+.49*coverage**.74)*heightFactor*sprout;
        const width=(.16+.23*coverage)*heightFactor*(.65+.35*sprout);
        transform.position.set(x,y,z);transform.rotation.set(0,turn,0);
        transform.scale.set(width,h,width);transform.updateMatrix();
        grass.setMatrixAt(visible,transform.matrix);
        tint.copy(low).lerp(high,shade*.65+coverage*.23).lerp(dryTips,drought*(.68+shade*.30));
        grass.setColorAt(visible,tint);visible++;
      }
      grass.count=visible;
      grass.instanceMatrix.needsUpdate=true;
      if(grass.instanceColor)grass.instanceColor.needsUpdate=true;
    }
  }
  return {draw};
}
