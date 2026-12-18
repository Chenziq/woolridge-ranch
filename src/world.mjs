import {meadowLife} from './meadow-life.mjs';
import {prop,landmark,poultryRig,hasModel} from './model-library.mjs?v=0.7.1';
import {largeFarmBuilt} from './large-farm.mjs?v=0.6.6';
import {birdsIn,nurseryBuilt,nurserySite,nurseryUnlocked,settledBirds} from './nursery.mjs?v=0.6.6';
import {gooseYard,gooseYardBuilt,gooseYardUnlocked,geeseOutside,gooseAlert,gooseCount} from './geese.mjs?v=0.6.6';
import {duckYard,duckYardBuilt,duckYardUnlocked,ducksOutside,duckCount,pondMinWater,pondMaxDirt} from './ducks.mjs?v=0.6.6';
import {coop,coopBuilt,coopUnlocked,chickensOutside,henCount} from './chickens.mjs?v=0.6.6';
import * as T from './vendor/three.module.js';
import {createSheep,poseSheep} from './sheep-model.mjs?v=0.7.1';
import {createSheepdog,createShepherd,poseSheepdog,poseShepherd} from './ranch-characters.mjs?v=0.7.1';
import {createWeatherView,weatherLook} from './weather-view.mjs?v=0.7.0';
import {createPastureVisuals,createWildGrassVisuals} from './pasture-visuals.mjs?v=0.7.0';
import {pastureDistance} from './pasture-growth.mjs';
import {river,seasons,weather,mapBounds,facilities,kennel,grazingPlots,waterPoints,ranchWaterPoints,findWaterPoint,waterOpen,lands,landOpen,regionAt,landLimits,track,meadowGround,terrainPoint as chart,mushroomPlots,mushroomsRipe,watchLampOn,dogWatching} from './game.mjs?v=0.7.0';
import {crops,farmPlots,shop,isRipe,fieldMoisture} from './farming.mjs?v=0.6.6';
import {enclosureLayouts,mainGate,sideGate} from './enclosure.mjs';
import {workersPresent} from './workers.mjs?v=0.6.6';
import {patrolSitePending,patrolSites} from './patrol.mjs';
import {currentWeather,ranchLight} from './daylight.mjs';

const color = x => new T.Color(x);
const TAU = Math.PI * 2;
function random(seed) {
  let n=seed;
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
const rng=random(73845);
const mat=(c,options={})=>new T.MeshStandardMaterial({color:c,roughness:.93,...options});
const wood=mat('#945d3b'), rail=mat('#ba8751'), darkWood=mat('#69472f'), stone=mat('#a8a18a'), roof=mat('#b35e43'), trim=mat('#ede0b4');
const nose=mat('#241f1d');
const sphere=new T.SphereGeometry(1,15,11);
// Smooth, slightly uneven clay crowns. Keep the indexed sphere shared across the valley.
const treeGeom=new T.SphereGeometry(1,12,9);
const crown=treeGeom.attributes.position;
for(let i=0;i<crown.count;i++){
  const x=crown.getX(i),y=crown.getY(i),z=crown.getZ(i);
  const n=1+.044*Math.sin(4*x+z)*Math.cos(4*y-2*z)+.022*Math.cos(6*z+3*y);
  crown.setXYZ(i,x*n,y*n,z*n);
}
const cube=new T.BoxGeometry(1,1,1);
const cyl=new T.CylinderGeometry(1,1,1,10);
const snowCoat=mat('#e6ebdf');
const terrainColor=new T.Color();
const sunPos=new T.Vector3(-16,32,13);
function shape(group,g,m,pos,scale,shadow=true){
  const mesh=new T.Mesh(g,m);
  mesh.position.set(...pos);mesh.scale.set(...scale);
  mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh;
}
const puff=(g,m,x,y,z,a,b,c)=>shape(g,sphere,m,[x,y,z],[a,b,c]);
const box=(g,m,x,y,z,a,b,c)=>shape(g,cube,m,[x,y,z],[a,b,c]);
function beam(g,m,p1,p2,width){
  const from=new T.Vector3(...p1), to=new T.Vector3(...p2);
  const d=to.clone().sub(from);
  const log=shape(g,cube,m,from.clone().addScaledVector(d,.5).toArray(),[width,d.length(),width]);
  log.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return log;
}
const hill=(x,z,cx,cz,amp,s)=>amp*Math.exp(-((x-cx)**2+(z-cz)**2)/s);
export function height(x,z){
  const base=.11+Math.sin(x*.19+z*.1)*.19+Math.sin(z*.33)*.13+hill(x,z,5,-10,.94,140)+hill(x,z,-21,-7,.88,70)+hill(x,z,21,10,.44,55)+hill(x,z,27,17,1.55,97)+hill(x,z,-33,-13,1.05,107)+hill(x,z,-55,1,2.2,140)+hill(x,z,52,4,5.2,158)+hill(x,z,31,39,2.9,130)+hill(x,z,-43,35,2.9,160)+hill(x,z,17,-31,3.05,178)+hill(x,z,-25,-30,2.45,200)+hill(x,z,40,59,5.2,240)+hill(x,z,-41,62,3.9,225);
  const r=Math.abs(x-river(z));
  if(r>=2.28)return base;
  const slope=Math.min(1,Math.max(0,(r-1.6)/.68));
  const bank=slope*slope*(3-2*slope);
  return -.62+(base+.62)*bank;
}
function meadowTexture(){
  // Tiny painted strokes are flat ground texture. Only grazable plants grow above it.
  const seed=random(5813),cv=document.createElement('canvas');
  cv.width=cv.height=512;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,512,512);
  ctx.lineCap='round';
  for(let i=0;i<560;i++){
    const x=seed()*512,y=seed()*512;
    ctx.strokeStyle=i%4?'#acc3994a':'#82967655';
    ctx.lineWidth=1.3+seed()*1.8;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+seed()*5,y-seed()*3);ctx.stroke();
  }
  const map=new T.CanvasTexture(cv);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
function geometry(nx,nz){
  const p=[],c=[],uv=[],idx=[],edges=[];
  const channelColumn=Math.round(nx*(.5+(river(0)-mapBounds.center)/(mapBounds.halfWidth*2)));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const [baseX,z]=chart(i/nx*2-1,j/nz*2-1);
    // Densify the same mesh at the waterline instead of adding a second pick surface.
    const offset=i-channelColumn,blend=Math.min(1,Math.max(0,(Math.abs(offset)-8)/20));
    const x=blend*baseX+(1-blend)*(river(z)+offset*.296);
    p.push(x,height(x,z),z);c.push(1,1,1);uv.push(x/14,z/14);
    if(i<nx&&j<nz){
      const k=j*(nx+1)+i;
      idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);
    }
  }
  for(let i=0;i<=nx;i++)edges.push(i);
  for(let j=1;j<=nz;j++)edges.push(j*(nx+1)+nx);
  for(let i=nx-1;i>=0;i--)edges.push(nz*(nx+1)+i);
  for(let j=nz-1;j>=1;j--)edges.push(j*(nx+1));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
  const side=[],sideColor=[];
  const layers=[[-.2,'#8c8350'],[-.65,'#af8e59'],[-1.18,'#957555'],[-1.65,'#735c48']];
  for(let j=0;j<edges.length;j++){
    const a=edges[j]*3,b=edges[(j+1)%edges.length]*3;
    for(let k=0;k<layers.length;k++){
      const top=i=>[p[i]*(1-k*.002),k===0?p[i+1]-.006:layers[k-1][0],p[i+2]*(1-k*.003)];
      const bottom=i=>[p[i]*(1-(k+1)*.002),layers[k][0]+Math.sin(j*1.6)*.045,p[i+2]*(1-(k+1)*.003)];
      const tone=color(layers[k][1]).multiplyScalar(.94+Math.sin(j*2.91+k)*.045);
      for(const v of [top(a),top(b),bottom(a),top(b),bottom(b),bottom(a)]){
        side.push(...v);sideColor.push(tone.r,tone.g,tone.b);
      }
    }
  }
  const walls=new T.BufferGeometry();
  walls.setAttribute('position',new T.Float32BufferAttribute(side,3));walls.setAttribute('color',new T.Float32BufferAttribute(sideColor,3));walls.computeVertexNormals();
  return {geo,walls};
}
function waterGeometry(){
  const p=[],index=[],c=[];
  const channel=['#30998a','#5bd5c7','#3388cf','#307dc2','#3388cf','#5bd5c7','#30998a'].map(color);
  for(let i=0;i<=224;i++){
    const z=mapBounds.centerZ-mapBounds.halfDepth+.55+i*(mapBounds.halfDepth*2-.02)/224;
    const x=river(z);
    // Extend the edges under the banks so a bend never leaves a dry seam.
    const section=[-2.36,-1.86,-1.02,0,1.02,1.86,2.36];
    for(const [j,dx] of section.entries()){
      const k=i*section.length+j;
      const drift=Math.sin(.69*z+j)*.15;
      const shade=channel[j].clone().multiplyScalar(.97+.10*Math.sin(.85*z+j*.62)+.04*Math.cos(.53*z-j));
      p.push(x+dx+drift,-.08,z);c.push(shade.r,shade.g,shade.b);
      if(i<224&&j<6)index.push(k,k+7,k+1,k+1,k+7,k+8);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();return g;
}
function brookPlants(root,start,length){
  const bank=new T.Group(),plants=new T.Group(),rand=random(87913);
  const pad=new T.CircleGeometry(1,14,.18,TAU-.34).rotateX(-Math.PI/2);
  const lilyGreen=mat('#67ae48',{side:T.DoubleSide}),petal=mat('#ffaec0'),heart=mat('#ffbc50');
  const rush=mat('#5e953f'),tip=mat('#b76b37'),bud=new T.SphereGeometry(1,6,4);
  for(let i=0;i<40;i++){
    const z=start+1+(i+rand()*.5)*(length-2)/40,side=i%2?1:-1;
    if([4.4,-8.5,32.4].some(b=>Math.abs(z-b)<2.6))continue;
    const x=river(z)+side*1.18;
    if(i%3){
      for(const [dx,dz,size] of [[0,0,.23],[-.26,.36,.16],[.13,.58,.11]]){
        const disk=shape(plants,pad,lilyGreen,[x+dx*side,-.061,z+dz],[size,1,size],false);
        disk.rotation.y=rand()*TAU;
      }
      if(i%4){
        for(let j=0;j<5;j++){
          const a=TAU*j/5;
          const leaf=shape(plants,bud,petal,[x+Math.sin(a)*.079,.005,z+Math.cos(a)*.079],[.052,.054,.087],false);
          leaf.rotation.set(0,a,-.18);
        }
        shape(plants,bud,heart,[x,.052,z],[.065,.051,.065],false);
      }
    }
    for(let j=0;j<4;j++){
      const a=z+.19*j,b=river(a)+side*(1.82+rand()*.24),h=.32+rand()*.45;
      const y=Math.max(-.13,height(b,a))-.08;
      shape(plants,cyl,rush,[b,y+h*.5,a],[.019,h,.019],false);
      if(j%2)shape(plants,bud,tip,[b,y+h,a],[.049,.13,.049],false);
      shape(plants,bud,rush,[b+.07,y+.21,a],[.048,.26,.037],false).rotation.z=-.39;
    }
  }
  batchScenery(bank,plants);
  root.add(bank);
  return bank;
}
function fence(parent,a,b){
  const g=new T.Group();
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.35);
  const points=Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
  points.forEach(([x,z],i)=>{
    const h=height(x,z);
    if(!landmark(g,'post',x,h,z)){
      box(g,wood,x,h+.76,z,.21,1.53,.22);
      box(g,rail,x,h+1.5,z,.26,.12,.27);
    }
    if(i===0)return;
    const [oldX,oldZ]=points[i-1], oldY=height(oldX,oldZ);
    for(const y of [.55,1.04])beam(g,rail,[oldX,oldY+y,oldZ],[x,h+y,z],.13);
  });
  batchScenery(parent,g);
}
function bridge(g,z,broken=false){
  const x=river(z);
  for(const s of [-1,1]){
    const bank=x+2.32*s;
    box(g,stone,bank,height(bank,z)+.07,z,.76,.43,2.88);
  }
  if(broken)return;
  for(let i=0;i<14;i++){
    const dx=-2.82+i*.433;
    box(g,i%3?rail:wood,x+dx,.43+Math.sin(i/13*Math.PI)*.12,z,.405,.145,2.75);
  }
  for(const a of [-1.35,1.35]){
    for(const b of [-2.65,0,2.65])box(g,darkWood,x+b,.83,z+a,.15,.89,.16);
    for(const b of [-1,1])beam(g,rail,[x,.99,z+a],[x+b*2.64,.95,z+a],.13);
  }
}
function enclosureFence(g,layout,stage){
  const {left,right,front,back}=layout,gates=stage>=2?[sideGate,mainGate]:[mainGate];
  let start=left;
  for(const gate of gates){
    fence(g,[start,front],[gate.x-gate.opening,front]);
    start=gate.x+gate.opening;
    for(const side of [-1,1]){
      const x=gate.x+side*(gate.opening+.13);
      box(g,darkWood,x,height(x,front)+.95,front,.23,1.9,.23);
      puff(g,trim,x,height(x,front)+1.94,front,.15,.12,.15);
    }
  }
  fence(g,[start,front],[right,front]);
  fence(g,[left,back],[right,back]);fence(g,[left,back],[left,front]);fence(g,[right,back],[right,front]);
  if(stage>=1){
    const straw=mat('#ceb577');
    for(let i=0;i<3;i++){
      const x=layout.right-2.2-i*1.55,z=layout.back+1.55;
      shape(g,cyl,straw,[x,height(x,z)+.37,z],[.42,.67,.42]).rotation.z=Math.PI/2;
    }
  }
  if(stage===3){
    for(const x of [layout.left+1.15,layout.right-1.15]){
      const z=layout.back+3.8,y=height(x,z);
      box(g,darkWood,x,y+.74,z,.15,1.49,.15);
      box(g,trim,x,y+1.54,z,.32,.34,.29);
      puff(g,mat('#eeb360',{emissive:'#ca8d3b',emissiveIntensity:.47}),x,y+1.53,z,.16,.17,.16);
    }
  }
}
function ranch(g){
  const hay=mat('#d6b768');
  for(let i=0;i<4;i++){
    const x=9.7+i*.74,z=-9.8-(i%2)*.75;
    shape(g,cyl,hay,[x,height(x,z)+.35,z],[.38,.64,.38]).rotation.z=Math.PI/2;
  }
  const signY=height(18,-2);
  box(g,wood,18,signY+.64,-2,.17,1.28,.17);
  const cv=document.createElement('canvas');cv.width=256;cv.height=80;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#cdad74';ctx.fillRect(0,0,256,80);ctx.strokeStyle='#9e794c';ctx.strokeRect(7,7,242,66);
  ctx.fillStyle='#403728';ctx.font='bold 37px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('羊  圈',128,43);
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  box(g,mat('#ffffff',{map}),18,signY+1.27,-2,1.6,.5,.13);
}
function enclosurePreview(layout){
  const points=[];
  const {left,right,back,front}=layout;
  const corners=[[left,front],[left,back],[right,back],[right,front],[left,front]];
  for(let edge=0;edge<4;edge++){
    const [x,z]=corners[edge],[nextX,nextZ]=corners[edge+1];
    for(let i=0;i<=24;i++){
      const a=x+(nextX-x)*i/24,b=z+(nextZ-z)*i/24;
      points.push(new T.Vector3(a,height(a,b)+.38,b));
    }
  }
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineDashedMaterial({color:'#f8c36a',dashSize:.67,gapSize:.35,depthTest:false}));
  line.computeLineDistances();
  return line;
}
function tiledSnow(parent,x,y,z,width,depth,rise){
  for(const side of [-1,1]){
    const cap=box(parent,snowCoat,x+side*width*.54,y+rise*.46+.263,z,
      Math.hypot(width,rise)*1.076,.105,depth);
    cap.rotation.z=-side*Math.atan2(rise,width);
    cap.castShadow=false;cap.userData.snowCap=true;
  }
}
function house(g,upgraded=false){
  const x=18,z=-9,y=height(x,z);
  if(landmark(g,'shed',x,y,z)){
    if(upgraded)landmark(g,'warm',x,y,z);
    tiledSnow(g,x,y+2.54,z,3,4.64,1.36);
    return;
  }
  box(g,darkWood,x,y+.04,z,6.4,.25,4.1);
  if(upgraded){
    box(g,trim,x,y+1.36,z,5.8,2.65,3.8);
    box(g,darkWood,x,y+.84,z+1.93,1.34,1.63,.08);
    for(const s of [-1,1]){
      box(g,wood,x+s*1.7,y+1.41,z+1.943,1.12,.92,.12);
      box(g,mat('#e9aa58',{emissive:'#955829',emissiveIntensity:.25}),x+s*1.7,y+1.41,z+2.016,.85,.65,.04);
    }
  }else{
    for(const dx of [-2.8,2.8])for(const dz of [-1.65,1.65])box(g,wood,x+dx,y+1.2,z+dz,.25,2.35,.27);
    box(g,rail,x,y+.97,z-1.72,5.8,1.88,.15);
  }
  for(const s of [-1,1]){
    const a=box(g,roof,x,y+2.71,z+s*1.05,6.65,.25,2.59);
    a.rotation.x=s*.39;
    const snow=box(g,snowCoat,x,y+2.875,z+s*.995,6.62,.15,2.43);snow.rotation.x=s*.39;
    snow.castShadow=false;snow.userData.snowCap=true;
    for(let i=0;i<16;i++){
      const r=box(g,i%3?roof:wood,x-3.05+i*.405,y+2.84,z+s*1.055,.056,.045,2.54);
      r.rotation.x=s*.39;
    }
  }
  box(g,trim,x,y+3.24,z,6.76,.14,.17);
}
const canopy=Array.from({length:8},()=>mat('#79a254'));
const treePalettes=[
  ['#408c4b','#5eae41','#77be4b','#95c944','#f09191','#ffa5ae','#ffb6b3','#ffd1be'],
  ['#217250','#459344','#529d37','#79b044','#318d60','#47a453','#6db044','#83c448'],
  ['#b1532c','#ce6a29','#e88732','#f49c37','#bb6c24','#e49f2f','#eab441','#f4c95b'],
  ['#426765','#517972','#598478','#7c9d88','#675753','#847169','#a5867c','#ba9e90'],
];
const bark=new T.CylinderGeometry(.7,1.14,1,10);
// Hundreds of fixed crowns, stones and branches share a few draw calls.
// Keep caps separate so a weather change never rebuilds the forest.
function batchScenery(scene,source){
  const buckets=new Map();
  source.updateMatrixWorld();
  source.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const pos=mesh.matrixWorld.elements;
    const key=[Math.floor((pos[12]+23)/48),Math.floor((pos[14]+18)/40),
      mesh.geometry.id,mesh.material.id,mesh.castShadow,mesh.userData.snowCap].join('/');
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(mesh);
  });
  for(const meshes of buckets.values()){
    const first=meshes[0],batch=new T.InstancedMesh(first.geometry,first.material,meshes.length);
    batch.userData.snowCap=first.userData.snowCap;
    batch.castShadow=first.castShadow;
    batch.receiveShadow=true;
    meshes.forEach((mesh,i)=>batch.setMatrixAt(i,mesh.matrixWorld));
    scene.add(batch);
  }
}
const treePositions=[[-24,-10,1.3],[-22,-13,1],[-16,-11,1],[-24,0,.94],[-23,10,1.19],[-18,12,.88],[-2,-12,1.18],[2,-14,1.02],[4,-9,.89],[23.4,-12,1.08],[24,-6,.8],[25,2,.94],[24,10,1.19],[4,13,.76],[-2,12,.8],[-17,-1,.7]];
function tree(g,x,z,s,fruit=false){
  if([shop,...farmPlots].some(site=>Math.abs(x-site.x)<site.halfX+.7&&Math.abs(z-site.z)<site.halfZ+.7))return;
  (g.userData.trunks??=[]).push({x,z,r:.48*s});
  const y=height(x,z),tg=new T.Group();
  tg.position.set(x,y,z);tg.scale.setScalar(s);g.add(tg);
  tg.rotation.y=x*1.39+z;
  shape(tg,bark,wood,[.02,1.31,0],[.24,2.94,.24]).rotation.z=-.055;
  shape(tg,bark,wood,[-.36,2,.03],[.109,1.46,.11]).rotation.z=.67;
  const blossom=!fruit&&Math.cos(1.7*x+z)>.72;
  if(!fruit&&!grazingPlots.some(field=>pastureDistance(field,x,z)<1)){
    for(const [a,b,k] of [[-.43,-.1,.42],[-.14,-.49,.34],[.32,-.35,.27]]){
      shape(tg,treeGeom,canopy[0],[a,.11,b],[k*1.14,k*.85,k]);
    }
  }
  const parts=[[0,3.18,0,1.11],[-.87,2.91,.16,.98],[.86,3.05,.18,.97],[-.22,3.8,-.12,1.04],[.12,3.21,.84,.9],[.5,3.37,-.74,.85]];
  for(const [i,[a,b,c,k]] of parts.entries()){
    const tint=(blossom?4:0)+[0,1,2,3,1,2][i];
    const lump=shape(tg,treeGeom,canopy[tint],[a,b,c],[k*1.12,k,k]);lump.rotation.set(i*.6,i*.7,0);
    if(i===2||i===3){
      const drift=shape(tg,treeGeom,snowCoat,[a,b+k*.76,c],[k*.85,k*.39,k*.8],false);
      drift.userData.snowCap=true;
    }
    if(fruit)puff(tg,roof,a,b-.38,c+.61,.17,.18,.16);
  }
}
function millModel(g){
  const {x,z}=facilities.mill,y=height(x,z);
  prop(g,'dairy',x+1.67,height(x+1.67,z+1.68),z+1.68,.93,-.3);
  prop(g,'planter',x-1.33,height(x-1.33,z+1.46),z+1.46,.85,.19);
  if(hasModel('valley_sails')&&landmark(g,'mill',x,y,z)){
    const rotor=landmark(g,'sails',x,y+4.779,z+2.333);
    rotor.rotation.z=.48;
    return rotor;
  }
  const plaster=mat('#e0c99e');
  const tower=new T.CylinderGeometry(1.44,1.89,5.2,12);
  shape(g,tower,plaster,[x,y+2.55,z],[1,1,1]);
  shape(g,new T.CylinderGeometry(1.9,2.01,.65,12),stone,[x,y+.24,z],[1,1,1]);
  shape(g,new T.ConeGeometry(1.82,1.78,12),roof,[x,y+5.95,z],[1,1,1]);
  puff(g,trim,x,y+6.84,z,.16,.19,.16);
  box(g,darkWood,x,y+1.02,z+1.68,.87,1.84,.16);
  box(g,wood,x,y+1.05,z+1.79,.65,1.52,.08);
  for(const [dx,dy] of [[.73,2.9],[-.73,2.9]]){
    box(g,darkWood,x+dx,y+dy,z+1.31,.43,.66,.12);
    box(g,trim,x+dx,y+dy-.31,z+1.4,.55,.10,.13);
  }
  const sails=new T.Group();sails.position.set(x+.05,y+4.47,z+1.9);g.add(sails);
  const linen=mat('#fbebbf');
  for(let i=0;i<4;i++){
    const arm=new T.Group();arm.rotation.z=i*Math.PI/2;sails.add(arm);
    box(arm,darkWood,0,1.78,0,.14,3.8,.21);
    box(arm,linen,.34,2.42,.05,.65,2.27,.09);
    for(let j=0;j<5;j++)box(arm,rail,.32,1.39+j*.52,.115,.69,.05,.045);
  }
  puff(sails,wood,0,0,.13,.34,.35,.24);
  sails.rotation.z=.48;
  return sails;
}
function expandablePoultryFence(house,x,z,halfX,halfZ){
  const narrow=new T.Group(),wide=new T.Group();
  house.add(narrow,wide);
  const edge=x-halfX,extension=edge-2.6;
  fence(narrow,[edge,z-halfZ],[edge,z+halfZ]);
  fence(wide,[extension,z-halfZ],[extension,z+halfZ]);
  for(const side of [-1,1])fence(wide,[extension,z+side*halfZ],[edge,z+side*halfZ]);
  return game=>{wide.visible=largeFarmBuilt(game);narrow.visible=!wide.visible;};
}

function flutter(pose,t,effort){
  if(!pose.wings)return;
  const lift=.048+.028*Math.sin(t*3)+effort*.39;
  pose.wings[0].rotation.z=-lift;
  pose.wings[1].rotation.z=lift;
}
function buildChickenCoop(parent,subjects){
  const site=new T.Group(),house=new T.Group(),sign=new T.Group();
  parent.add(site);site.add(house,sign);
  const {x,z,halfX,halfZ,door}=coop;
  const ground=height(x,z);
  const ochre=mat('#ccaa66'),paint=mat('#e0bb77'),planks=mat('#b0824c');
  const feather=mat('#fff0d4'),russet=mat('#cb8551'),comb=mat('#b9513c'),beak=mat('#e6ac52');
  const signY=height(door.x,door.z);
  box(sign,darkWood,door.x,signY+.48,door.z,.12,.96,.14);
  box(sign,ochre,door.x,signY+.88,door.z,.83,.48,.10);
  puff(sign,feather,door.x,signY+.88,door.z+.065,.13,.16,.04);
  box(house,planks,x,ground+.12,z+1.28,3.15,.28,2.32);
  box(house,paint,x,ground+.87,z+1.28,2.95,1.54,2.04);
  box(house,darkWood,x,ground+.67,z+.22,.80,1.09,.08);
  box(house,trim,x,ground+.19,z-.11,1.05,.14,.76);
  for(const side of [-1,1]){
    const tile=box(house,roof,x+side*.80,ground+1.78,z+1.28,1.81,.17,2.46);
    tile.rotation.z=-side*.30;
    const end=box(house,trim,x+side*.80,ground+1.78,z+.055,1.82,.12,.10);
    end.rotation.z=-side*.30;
  }
  box(house,trim,x,ground+2.10,z+1.28,.15,.13,2.55);
  const drawFence=expandablePoultryFence(house,x,z,halfX,halfZ);
  fence(house,[x+halfX,z-halfZ],[x+halfX,z+halfZ]);
  for(const side of [-1,1]){
    fence(house,[x+side*halfX,z-halfZ],[x+side*.93,z-halfZ]);
  }
  fence(house,[x-halfX,z+halfZ],[x+halfX,z+halfZ]);
  for(const [dx,tint] of [[1.75,ochre],[-1.75,mat('#70a3a1')]]){
    box(house,wood,x+dx,ground+.13,z-.72,.70,.27,.44);
    box(house,tint,x+dx,ground+.28,z-.72,.55,.05,.31);
  }
  box(house,ochre,x-1.10,ground+.20,z+.03,.69,.15,.53);
  const eggs=Array.from({length:4},(_,i)=>puff(house,feather,x-1.3+i*.13,ground+.30,z+.02,.065,.086,.064));

  const hens=Array.from({length:henCount},(_,i)=>{
    const model=poultryRig(house,'chicken',i%2);
    if(model)return model;
    const bird=new T.Group(),head=new T.Group();
    house.add(bird);bird.add(head);
    const coat=i?russet:feather;
    puff(bird,coat,0,.37,0,.24,.26,.33);
    puff(bird,coat,0,.49,-.25,.13,.19,.16);
    for(const side of [-1,1])puff(bird,coat,side*.18,.39,-.035,.086,.13,.24);
    head.position.set(0,.50,.20);
    puff(head,coat,0,.055,.015,.13,.16,.13);
    puff(head,comb,0,.205,.004,.045,.073,.095);
    puff(head,beak,0,.026,.153,.057,.042,.088);
    for(const side of [-1,1])puff(head,nose,side*.114,.095,.068,.026,.028,.022);
    const feet=[-.08,.08].map(side=>box(bird,beak,side,.11,.033,.037,.21,.048));
    return {bird,head,feet};
  });
  subjects.chicken={g:hens[0].bird,fixtures:house.children.filter(m=>m.isMesh&&!m.isInstancedMesh)};
  return (game,time)=>{
    drawFence(game);
    site.visible=coopUnlocked(game);
    const built=coopBuilt(game);
    house.visible=built;
    if(!built)return;
    eggs.forEach((egg,i)=>egg.visible=i<game.chickens.nest);
    const outside=chickensOutside(game);
    hens.forEach(({bird,head,feet},i)=>{
      flutter(hens[i],time+i,0);
      const angle=time*.77+i*Math.PI;
      const step=outside?Math.sin(time*9+i):0;
      const px=x+(i-.5)*1.42+(outside?Math.cos(angle)*.39:0);
      const pz=z-1.22+(outside?Math.sin(angle)*.59:0);
      bird.position.set(px,height(px,pz)+Math.abs(step)*.044,pz);
      bird.rotation.y=outside?Math.atan2(-Math.sin(angle)*.39,Math.cos(angle)*.59):Math.PI+i*.55;
      head.rotation.x=(outside?1:.55)*Math.pow(Math.max(0,Math.sin(time*2.6+i*1.7)),6)*.84;
      feet.forEach((foot,n)=>foot.rotation.x=step*(n?1:-1)*.42);
    });
  };
}

function buildDuckYardView(parent,subjects){
  const yard=new T.Group(),house=new T.Group(),sign=new T.Group();
  parent.add(yard);yard.add(house,sign);
  const {x,z,halfX,halfZ,door}=duckYard;
  const turquoise=mat('#578987'),pondBlue=mat('#77b8b1',{roughness:.29}),pondMuddy=mat('#8b8a60');
  const duckWhite=mat('#fff0d8'),duckTan=mat('#dfba81'),bill=mat('#e6a654');
  const signY=height(door.x,door.z),pondX=x+.95,pondZ=z+.62,pondY=height(pondX,pondZ);
  box(sign,darkWood,door.x,signY+.46,door.z,.14,.92,.14);
  box(sign,turquoise,door.x,signY+.88,door.z,.88,.49,.12);
  puff(sign,duckWhite,door.x,signY+.88,door.z+.075,.19,.11,.034);

  const shelterX=x-1.55,shelterZ=z-1.18,shelterY=height(shelterX,shelterZ);
  box(house,wood,shelterX,shelterY+.52,shelterZ,1.94,1.04,1.56);
  box(house,darkWood,shelterX+.12,shelterY+.37,shelterZ+.81,.83,.74,.09);
  box(house,trim,shelterX+.12,shelterY+.11,shelterZ+1.03,.92,.13,.44);
  box(house,turquoise,shelterX,shelterY+1.14,shelterZ,2.15,.16,1.84).rotation.x=.14;
  const drawFence=expandablePoultryFence(house,x,z,halfX,halfZ);
  fence(house,[x+halfX,z-halfZ],[x+halfX,z+halfZ]);
  for(const side of [-1,1]){
    fence(house,[x+side*halfX,z+halfZ],[x+side*1.05,z+halfZ]);
  }
  fence(house,[x-halfX,z-halfZ],[x+halfX,z-halfZ]);
  shape(house,cyl,stone,[pondX,pondY+.10,pondZ],[1.83,.33,1.32]);
  const water=shape(house,cyl,pondBlue,[pondX,pondY+.29,pondZ],[1.63,.055,1.13]);
  water.castShadow=false;
  for(let i=0;i<9;i++){
    const angle=i/9*TAU,px=pondX+Math.cos(angle)*1.73,pz=pondZ+Math.sin(angle)*1.22;
    puff(house,stone,px,pondY+.27,pz,.27,.15,.22);
  }
  box(house,rail,x-1.45,shelterY+.15,z+.36,.64,.17,.55);
  const eggs=Array.from({length:4},(_,i)=>puff(house,duckWhite,x-1.66+i*.14,shelterY+.29,z+.36,.068,.082,.061));
  const birds=Array.from({length:duckCount},(_,i)=>{
    const model=poultryRig(house,'duck',i%2);
    if(model)return model;
    const bird=new T.Group(),head=new T.Group();
    house.add(bird);bird.add(head);
    const coat=i?duckTan:duckWhite;
    puff(bird,coat,0,.25,0,.28,.24,.39);
    puff(bird,coat,0,.39,-.29,.14,.13,.21);
    for(const side of [-1,1])puff(bird,coat,side*.21,.32,-.065,.091,.14,.27);
    head.position.set(0,.38,.21);
    puff(head,coat,0,.10,.015,.15,.20,.15);
    puff(head,bill,0,.038,.207,.105,.042,.141);
    for(const side of [-1,1])puff(head,nose,side*.137,.15,.059,.024,.027,.026);
    const feet=[-.1,.1].map(side=>puff(bird,bill,side,.055,.087,.076,.035,.12));
    return {bird,head,feet};
  });
  subjects.duck={g:birds[0].bird,fixtures:house.children.filter(m=>m.isMesh&&!m.isInstancedMesh)};
  return (game,time)=>{
    drawFence(game);
    yard.visible=duckYardUnlocked(game);
    house.visible=duckYardBuilt(game);
    if(!house.visible)return;
    const flock=game.ducks;
    eggs.forEach((egg,i)=>egg.visible=i<flock.nest);
    water.visible=flock.water>0;
    water.material=flock.dirt>pondMaxDirt?pondMuddy:pondBlue;
    water.scale.set(1.04+flock.water*.0059,.055,.72+flock.water*.0041);
    water.position.y=pondY+.20+flock.water*.0009;
    const outside=ducksOutside(game),swimming=outside&&flock.water>=pondMinWater;
    birds.forEach(({bird,head,feet},i)=>{
      flutter(birds[i],time+i,swimming?.12:0);
      const angle=time*.72-i*Math.PI;
      const step=Math.sin(time*9-i*1.7);
      const px=swimming?pondX+Math.cos(angle)*.87:x-.58+i*1.12+(outside?Math.cos(angle)*.34:0);
      const pz=swimming?pondZ+Math.sin(angle)*.59:z-1.49+(outside?Math.sin(angle)*.33:0);
      const y=swimming?water.position.y+.025:height(px,pz)+(outside?Math.abs(step)*.025:0);
      bird.position.set(px,y,pz);
      bird.rotation.y=outside?Math.atan2(-Math.sin(angle)*.87,Math.cos(angle)*.59):i*.44;
      bird.rotation.z=outside?step*(swimming?.025:.09):0;
      head.rotation.x=Math.pow(Math.max(0,Math.sin(time*2.6+i*1.4)),6)*(swimming?.75:.33);
      feet.forEach((foot,n)=>{foot.visible=!swimming;foot.rotation.x=outside?step*(n?1:-1)*.47:0;});
    });
  };
}

function buildGooseYardView(parent,subjects){
  const yard=new T.Group(),house=new T.Group(),gate=new T.Group(),sign=new T.Group();
  parent.add(yard);yard.add(house,sign);house.add(gate);
  const {x,z,halfX,halfZ,door}=gooseYard;
  const pineGreen=mat('#647857'), pale=mat('#fff3da'), grey=mat('#d6cbb9'), bill=mat('#df9749');
  const ground=height(x,z),signY=height(door.x,door.z);
  box(sign,darkWood,door.x,signY+.43,door.z,.15,.86,.15);
  box(sign,pineGreen,door.x,signY+.86,door.z,.9,.52,.12);
  puff(sign,pale,door.x,signY+.87,door.z+.07,.19,.11,.024);
  puff(sign,pale,door.x+.085,signY+.96,door.z+.07,.066,.122,.023);
  const drawFence=expandablePoultryFence(house,x,z,halfX,halfZ);
  fence(house,[x+halfX,z-halfZ],[x+halfX,z+halfZ]);
  for(const side of [-1,1]){
    fence(house,[x+side*halfX,z-halfZ],[x+side*1.13,z-halfZ]);
  }
  fence(house,[x-halfX,z+halfZ],[x+halfX,z+halfZ]);
  gate.position.set(x-1.13,height(x,z-halfZ),z-halfZ);
  for(const y of [.45,.89])box(gate,rail,1.13,y,0,2.26,.12,.1);
  for(const dx of [.05,2.2])box(gate,wood,dx,.73,0,.12,1.2,.13);
  const shelterX=x-.38,shelterZ=z+1.44,shelterY=height(shelterX,shelterZ);
  for(const dx of [-1.5,1.5])box(house,darkWood,shelterX+dx,shelterY+.7,shelterZ-.69,.15,1.4,.15);
  box(house,wood,shelterX,shelterY+.66,shelterZ+.67,3.1,1.32,.13);
  box(house,pineGreen,shelterX,shelterY+1.42,shelterZ,3.36,.18,1.76).rotation.x=.16;
  box(house,rail,shelterX,shelterY+.13,shelterZ,3.05,.19,1.53);
  box(house,wood,x+1.93,ground+.17,z-.46,.83,.26,.52);
  box(house,mat('#72a5a3'),x+1.93,ground+.30,z-.46,.69,.053,.37);
  const lens=mat('#ecb865',{emissive:'#e59b41',emissiveIntensity:0});
  box(house,darkWood,x+1.43,ground+.78,z-halfZ,.13,1.56,.15);
  puff(house,lens,x+1.43,ground+1.64,z-halfZ,.11,.19,.11);
  const lamp=new T.PointLight('#ffc87b',0,9,1.65);
  lamp.position.set(x+1.43,ground+1.64,z-halfZ);house.add(lamp);
  const eggs=Array.from({length:4},(_,i)=>puff(house,pale,shelterX-.57+i*.16,shelterY+.28,shelterZ-.24,.085,.11,.08));
  const birds=Array.from({length:gooseCount},(_,i)=>{
    const model=poultryRig(house,'goose',i%2);
    if(model)return model;
    const bird=new T.Group(),head=new T.Group(),jaw=new T.Group();
    house.add(bird);bird.add(head);head.add(jaw);
    const coat=i?grey:pale;
    puff(bird,coat,0,.39,0,.34,.31,.48);
    puff(bird,coat,0,.54,-.34,.16,.19,.25);
    for(const side of [-1,1])puff(bird,coat,side*.26,.47,-.09,.114,.18,.31);
    head.position.set(0,.48,.28);
    puff(head,coat,0,.24,.03,.114,.32,.128).rotation.x=-.18;
    puff(head,coat,0,.55,.10,.151,.16,.177);
    puff(head,bill,0,.507,.25,.084,.037,.101);
    jaw.position.set(0,.482,.18);
    puff(jaw,bill,0,0,.073,.077,.024,.09);
    for(const side of [-1,1])puff(head,nose,side*.138,.597,.16,.025,.029,.025);
    const feet=[-.14,.14].map(side=>puff(bird,bill,side,.071,.10,.094,.044,.14));
    return {bird,head,jaw,feet,positioned:false};
  });
  subjects.goose={g:birds[0].bird,fixtures:house.children.filter(m=>m.isMesh&&!m.isInstancedMesh)};
  return (game,time,dt)=>{
    drawFence(game);
    yard.visible=gooseYardUnlocked(game);
    house.visible=gooseYardBuilt(game);
    if(!house.visible)return;
    const flock=game.geese,alert=gooseAlert(game);
    const outside=geeseOutside(game);
    gate.rotation.y=outside?-1.52:0;
    lamp.intensity=alert?.lit?7:0;lens.emissiveIntensity=alert?.lit?2:0;
    eggs.forEach((egg,i)=>egg.visible=i<flock.nest);
    birds.forEach((pose,i)=>{
      const {bird,head,jaw,feet}=pose;
      const angle=time*.53+i*Math.PI;
      const targetX=outside?x-.17+Math.cos(angle)*1.19:shelterX-.59+i*1.26;
      const targetZ=outside?z-.93+Math.sin(angle)*.82:shelterZ-.26;
      const dx=targetX-bird.position.x,dz=targetZ-bird.position.z;
      const length=Math.hypot(dx,dz);
      const walking=pose.positioned&&length>.08;
      if(!pose.positioned){bird.position.set(targetX,0,targetZ);pose.positioned=true;}
      else if(walking){const fraction=Math.min(1,dt*1.65/length);bird.position.x+=dx*fraction;bird.position.z+=dz*fraction;}
      if(walking)bird.rotation.y=Math.atan2(dx,dz);
      else if(!outside)bird.rotation.y=Math.PI;
      const stride=walking?Math.sin(time*10+i*1.8):0;
      bird.position.y=(bird.position.z>shelterZ-.73?shelterY+.225:height(bird.position.x,bird.position.z))+Math.abs(stride)*.035;
      bird.rotation.z=stride*.07;
      feet.forEach((foot,n)=>foot.rotation.x=stride*(n?1:-1)*.46);
      const honk=alert&&!alert.lit?Math.pow(Math.max(0,Math.sin(time*2.1-i)),12):0;
      flutter(pose,time+i,honk);
      jaw.rotation.x=honk*.46;
      head.rotation.x=honk*-.18+Math.pow(Math.max(0,Math.sin(time*1.6+i)),9)*.34;
    });
  };
}

function buildNurseryView(parent){
  const site=new T.Group(),house=new T.Group(),sign=new T.Group();
  parent.add(site);site.add(house,sign);
  const {x,z,door}=nurserySite,y=height(x,z);
  const sage=mat('#749991'),cream=mat('#e6ca94'),fluff=mat('#f5d48f'),pale=mat('#fff1d8'),bill=mat('#dda255');
  const sy=height(door.x,door.z);
  box(sign,darkWood,door.x,sy+.45,door.z,.14,.9,.15);
  box(sign,sage,door.x,sy+.86,door.z,.82,.5,.12);
  puff(sign,pale,door.x,sy+.86,door.z+.075,.114,.16,.038);
  box(house,stone,x,y+.12,z,4.2,.3,3.45);
  box(house,cream,x,y+1,z+.28,3.95,1.72,2.78);
  box(house,darkWood,x-.96,y+.81,z-1.13,1.02,1.40,.11);
  box(house,sage,x+.8,y+1.17,z-1.15,1.13,.65,.11);
  box(house,trim,x+.8,y+1.17,z-1.24,.087,.7,.08);
  for(const side of [-1,1]){
    box(house,sage,x+side*1.08,y+2.05,z,2.4,.17,3.4).rotation.z=-side*.28;
  }
  box(house,trim,x,y+2.41,z,.15,.12,3.54);
  const bins=[-.63,.68].map(offset=>{
    box(house,rail,x+offset,y+.30,z-1.65,1.05,.27,.81);
    return puff(house,pale,x+offset,y+.49,z-1.63,.13,.19,.13);
  });
  function smallBird(){
    const bird=new T.Group();
    house.add(bird);
    if(hasModel('valley_chicken_body'))return {bird};
    const body=puff(bird,fluff,0,.21,0,.19,.18,.25);
    const face=puff(bird,fluff,0,.38,.16,.11,.12,.108);
    const beak=puff(bird,bill,0,.35,.276,.05,.035,.057);
    for(const side of [-1,1])puff(bird,nose,side*.096,.41,.187,.015,.017,.015);
    for(const side of [-1,1])puff(bird,bill,side*.073,.05,.075,.05,.031,.078);
    return {bird,body,face,beak};
  }
  const chicks=[smallBird(),smallBird()];
  const families=[['chicken',coop],['duck',duckYard],['goose',gooseYard]].map(([kind,place])=>{
    const birds=[];
    return {kind,place,birds};
  });
  function poseBird(pose,data,px,pz,scale,time){
    const {bird,body,face,beak}=pose;
    bird.visible=Boolean(data);
    if(!data)return;

    bird.position.set(px,height(px,pz)+Math.abs(Math.sin(time*3+data.id))*.025,pz);
    bird.rotation.y=time*.34+data.id;
    bird.scale.setScalar(scale);
    if(body){
      body.material=face.material=data.shade?fluff:pale;
      beak.scale.z=data.kind==='chicken'?.048:.085;
      return;
    }
    const key=data.kind+':'+data.shade;
    if(pose.key!==key){
      bird.clear();
      pose.model=poultryRig(bird,data.kind,data.shade);
      pose.key=key;
    }
    const model=pose.model;
    model.bird.scale.setScalar(data.kind==='goose'?.53:.68);
    model.head.scale.setScalar(data.stage==='chick'?1.18:1);
    model.head.rotation.x=.15+.17*Math.sin(time*2.2+data.id);
    flutter(model,time+data.id,0);
  }
  return (game,time)=>{
    site.visible=nurseryUnlocked(game);
    house.visible=nurseryBuilt(game);
    if(!house.visible){for(const {birds} of families)for(const {bird} of birds)bird.visible=false;return;}
    const eggs=birdsIn(game,'egg'),young=birdsIn(game,'chick');
    bins.forEach((egg,i)=>egg.visible=i<eggs.length);
    chicks.forEach((pose,i)=>poseBird(pose,young[i],x-.64+i*1.19,z-1.9,.82,time));
    for(const {kind,place,birds} of families){
      const flock=settledBirds(game,kind);
      while(birds.length<flock.length){
        const pose=smallBird();
        parent.add(pose.bird);birds.push(pose);
      }
      birds.forEach((pose,i)=>poseBird(pose,flock[i],place.x-(largeFarmBuilt(game)?3.04+(i%3)*.92:2.52),
        place.z-.99+Math.floor(i/(largeFarmBuilt(game)?3:1))*1.39,
        flock[i]?.stage==='adult'?1.3:1.04,time));
    }
  };
}

function barnModel(g){
  const {x,z}=facilities.barn,y=height(x,z);
  if(landmark(g,'barn',x,y,z)){
    tiledSnow(g,x,y+4.13,z,3.62,5.97,2.058);
    return;
  }
  const paint=mat('#a96348');
  box(g,stone,x,y+.18,z,7.8,.50,5.7);
  box(g,paint,x,y+2.12,z,7.2,4.12,5.2);
  for(let i=0;i<18;i++)box(g,i%5===0?rail:wood,x-3.48+i*.41,y+2.12,z+2.61,.033,4.1,.028);
  const triangle = new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-3.6,0,0,3.6,0,0,0,1.98,0],3));triangle.computeVertexNormals();
  const gable=new T.Mesh(triangle,paint);gable.position.set(x,y+4.16,z+2.61);gable.castShadow=true;g.add(gable);
  const backGable=gable.clone();backGable.rotation.y=Math.PI;backGable.position.z=z-2.61;g.add(backGable);
  for(const sign of [-1,1]){
    const slope=box(g,roof,x+sign*1.91,y+5.11,z,4.38,.26,5.93);slope.rotation.z=-sign*.49;
    const snow=box(g,snowCoat,x+sign*1.83,y+5.25,z,4.16,.13,5.92);snow.rotation.z=-sign*.49;
    snow.castShadow=false;snow.userData.snowCap=true;
    const edge=box(g,trim,x+sign*1.93,y+5.14,z+2.97,4.42,.16,.17);edge.rotation.z=-sign*.49;
  }
  box(g,trim,x,y+6.19,z,.17,.16,6.08);
  box(g,darkWood,x,y+1.53,z+2.67,2.85,3.0,.16);
  for(const dx of [-.66,.66]){
    box(g,wood,x+dx,y+1.48,z+2.79,1.26,2.69,.12);
    beam(g,trim,[x+dx-.55,y+.33,z+2.88],[x+dx+.55,y+2.63,z+2.88],.10);
  }
  box(g,trim,x,y+3.11,z+2.8,3.08,.15,.15);
  box(g,darkWood,x,y+4.61,z+2.66,.92,.87,.11);
  box(g,trim,x,y+4.15,z+2.75,1.09,.15,.2);
  for(const dx of [-2.53,2.53]){
    box(g,trim,x+dx,y+2.49,z+2.67,.81,.85,.09);
    box(g,darkWood,x+dx,y+2.49,z+2.74,.63,.64,.09);
  }
}
function grainBeds(g){
  const fields=new T.Group();g.add(fields);
  const earth=mat('#a89160');
  const grain=new T.InstancedMesh(new T.SphereGeometry(1,5,4),mat('#d8aa55'),416);
  const stems=new T.InstancedMesh(cyl,mat('#9b8440'),416);
  const model=new T.Object3D();
  let index=0;
  const rnd=random(153);
  for(let row=0;row<8;row++){
    const x=-37.3+(row%4)*.92,z=3.1+Math.floor(row/4)*5.27;
    box(fields,earth,x,height(x,z+1.92)-.035,z+1.92,.77,.065,4.55);
    for(let i=0;i<52;i++){
      const px=x+(rnd()-.5)*.67,pz=z+i*.076+rnd()*.08;
      const py=height(px,pz),h=.27+rnd()*.25;
      model.position.set(px,py+h*.5,pz);model.scale.set(.018,h,.018);model.rotation.set(.15,0,.13);model.updateMatrix();
      stems.setMatrixAt(index,model.matrix);
      model.position.set(px-h*.065,py+h,pz+h*.075);model.scale.set(.065,h*.32,.05);model.updateMatrix();
      grain.setMatrixAt(index++,model.matrix);
    }
  }
  fields.add(grain,stems);
  return fields;
}
function buildShop(g){
  const group=new T.Group();
  group.position.set(shop.x,height(shop.x,shop.z),shop.z);
  prop(g,'market',shop.x-1.61,height(shop.x-1.61,shop.z+2.95),shop.z+2.95,.78,.14);
  prop(g,'dairy',shop.x+1.43,height(shop.x+1.43,shop.z+2.86),shop.z+2.86,.75,-.26);
  g.add(group);
  const cottage=landmark(group,'shop',0,0,0);
  if(cottage)tiledSnow(group,0,3.472,0,3.145,4.76,1.765);
  else{
    group.scale.set(1.43,1.14,1.28);
    const plaster=mat('#e0c492'),verdigris=mat('#5c806b'),linen=mat('#e8d6a5'),fabric=mat('#bc7653');
    const glass=mat('#f0ad59',{emissive:'#a16943',emissiveIntensity:.42});
    box(group,stone,0,.15,0,4.65,.38,3.67);
    box(group,plaster,0,1.32,-.12,4.14,2.4,3.12);
    for(const x of [-2.02,2.02])box(group,wood,x,1.37,1.44,.16,2.46,.14);
    for(const side of [-1,1]){
      box(group,verdigris,side*1.12,3.05,-.13,2.55,.18,3.66).rotation.z=-side*.37;
      box(group,darkWood,side*1.08,3.05,1.69,2.45,.17,.15).rotation.z=-side*.37;
    }
    box(group,wood,0,3.48,-.13,.17,.17,3.62);
    box(group,darkWood,0,1.0,1.465,.95,1.8,.12);
    box(group,wood,0,1.01,1.565,.75,1.56,.10);
    puff(group,trim,.27,1.01,1.64,.07,.07,.055);
    for(const x of [-1.31,1.31]){
      box(group,wood,x,1.33,1.48,.94,.85,.12);
      box(group,glass,x,1.33,1.548,.73,.64,.08);
      box(group,trim,x,1.33,1.60,.055,.67,.04);
    }
    for(let i=0;i<10;i++)box(group,i%2?fabric:linen,-1.87+i*.416,2.39,1.955,.416,.075,1.11).rotation.x=.18;
    for(const x of [-1.93,1.93]){
      box(group,wood,x,1.18,2.41,.13,2.36,.13);
      box(group,rail,x,.25,1.95,.65,.38,.55);
      for(let i=0;i<4;i++)puff(group,i%2?trim:verdigris,x-.22+i*.15,.47,1.96,.13,.11,.16);
    }
  }
  const sign=document.createElement('canvas');sign.width=256;sign.height=84;
  const ctx=sign.getContext('2d');
  ctx.fillStyle='#e0bf87';ctx.fillRect(0,0,256,84);
  ctx.strokeStyle='#a28254';ctx.lineWidth=3;ctx.strokeRect(8,8,240,68);
  ctx.font='bold 39px serif';ctx.fillStyle='#493626';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('溪谷商店',128,44);
  const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace;
  const label=mat('#ffffff',{map:texture});
  if(cottage)box(group,label,0,3.474,2.422,2.77,.828,.073);
  else box(group,label,0,2.87,1.72,1.82,.59,.13);
}

function buildShopCounter(){
  const room=new T.Scene();
  room.background=color('#d8c7a9');
  const camera=new T.OrthographicCamera(-4,4,3,-3,.05,40);
  room.add(new T.HemisphereLight('#fff3d6','#9d745b',2.3));
  const sunshine=new T.DirectionalLight('#fff0cd',2.75);
  sunshine.position.set(-4.8,7,4.2);
  sunshine.castShadow=true;
  sunshine.shadow.mapSize.set(1024,1024);
  Object.assign(sunshine.shadow.camera,{left:-8,right:8,top:6,bottom:-6,far:20});
  sunshine.shadow.normalBias=.035;
  room.add(sunshine);
  const plaster=mat('#eee0bc'),shelf=mat('#986347'),oiled=mat('#bf8255'),green=mat('#5a7762');
  const boards=[mat('#b38056'),mat('#a16e4e'),mat('#c4895e')];
  const sacks=[mat('#c9a16d'),mat('#d8bc87'),mat('#9ca47b'),mat('#c68f62')];
  box(room,shelf,0,-.19,.65,13,.34,9);
  for(let i=0;i<17;i++)box(room,boards[i%3],(i-8)*.76,-.035,.65,.75,.13,9);
  box(room,plaster,0,2.3,-3.2,13,4.6,.21);
  box(room,plaster,-6.2,2.3,.55,.23,4.6,7.4);
  box(room,shelf,0,.27,-3.04,13,.55,.12);
  box(room,shelf,0,3.94,-3.03,13,.2,.16);
  for(const x of [-4.9,-.9,3.1])box(room,shelf,x,2.25,-3.01,.18,3.93,.18);
  const glass=mat('#a5baa0',{emissive:'#90a983',emissiveIntensity:.65});
  box(room,shelf,-3.3,2.68,-3.02,2.38,1.92,.2);
  box(room,glass,-3.3,2.68,-2.88,2.04,1.58,.09);
  for(const y of [2.23,3.02])box(room,shelf,-3.3,y,-2.8,2.11,.09,.09);
  box(room,shelf,-3.3,2.68,-2.79,.095,1.61,.10);
  box(room,oiled,-3.3,1.76,-2.75,2.40,.16,.41);
  for(const x of [1.65,4.28]){
    for(const side of [-1,1])box(room,shelf,x+side*1.12,1.73,-2.69,.135,2.72,.55);
    for(let level=0;level<4;level++){
      const y=.55+level*.68;
      box(room,oiled,x,y,-2.69,2.27,.14,.64);
      for(let slot=0;slot<4;slot++){
        const px=x-.81+slot*.54,cloth=sacks[(level+slot)%sacks.length];
        puff(room,cloth,px,y+.26,-2.56,.181,.23,.164);
        puff(room,cloth,px,y+.46,-2.56,.104,.065,.086);
        box(room,plaster,px,y+.29,-2.39,.15,.11,.026);
      }
    }
  }
  box(room,shelf,.1,.61,1.02,4.7,1.22,1.37);
  for(let i=0;i<9;i++)box(room,boards[i%3],-1.83+i*.484,.62,1.73,.454,1.11,.07);
  box(room,oiled,.1,1.26,1.02,4.94,.21,1.65);
  box(room,green,.1,.75,1.79,1.34,.36,.085);
  box(room,plaster,.1,.75,1.842,1.08,.08,.02);
  for(const x of [-1.65,1.65]){
    box(room,shelf,x,1.43,1.02,.65,.14,.58);
    for(let i=0;i<4;i++)puff(room,sacks[i],x-.22+(i%2)*.32,1.56,1+(i>1?.2:0),.12,.13,.12);
  }
  const book=box(room,green,.70,1.405,.94,.52,.085,.38);book.rotation.y=-.19;
  box(room,plaster,.7,1.455,.94,.46,.027,.34).rotation.y=-.19;
  const plantGreen=mat('#688757');
  shape(room,cyl,mat('#b26449'),[-2.77,.28,.48],[.34,.49,.34]);
  for(const [x,z,turn] of [[-.14,0,.45],[.04,.1,-.25],[.17,-.08,-.52]])puff(room,plantGreen,-2.77+x,.68,.48+z,.13,.32,.16).rotation.z=turn;
  const merchant=createShepherd('merchant');
  merchant.g.scale.setScalar(1.2);
  room.add(merchant.g);
  const actor={x:.12,z:-.28,heading:.13};
  let width=0,height=0,clock=0,hotspot=null;
  function draw(renderer,w,h,dt,greetingAge){
    clock+=dt;
    if(width!==w||height!==h){
      width=w;height=h;
      const aspect=w/Math.max(1,h),portrait=w<=570&&h>w;
      const span=portrait?3.02:2.58,focusX=portrait?.12:1.72,y=portrait?.42:1.25;
      Object.assign(camera,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});
      camera.position.set(focusX+2.15,y+2.25,9.2);
      camera.lookAt(focusX,y,.15);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const pixels=(x,y)=>{
        const p=new T.Vector3(x,y,-.06).project(camera);
        return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};
      };
      const topLeft=pixels(actor.x-.63,2.68),bottomRight=pixels(actor.x+.63,1.22);
      hotspot={left:topLeft.x,top:topLeft.y,width:bottomRight.x-topLeft.x,height:bottomRight.y-topLeft.y};
    }
    poseShepherd(merchant,actor,clock,dt,.02,{whistleAge:-1,wind:0,greetingAge});
    renderer.render(room,camera);
  }
  return {draw,hotspot:()=>hotspot};
}

function fieldModels(g){
  const signs=mat('#d5ba87'),clear=mat('#aa9b65'),object=new T.Object3D();
  return farmPlots.map((plot,i)=>{
    const {x,z,halfX,halfZ}=plot,group=new T.Group(),beds=new T.Group();
    g.add(group);group.add(beds);
    const earth=mat('#8d654a');
    for(const edge of [-1,1]){
      for(const side of [-1,1]){
        const a=x+side*(halfX-.1),b=z+edge*(halfZ-.1);
        box(group,wood,a,height(a,b)+.28,b,.12,.56,.12);
        puff(group,signs,a,height(a,b)+.57,b,.12,.08,.12);
      }
    }
    for(let row=0;row<5;row++)for(let column=0;column<5;column++){
      const a=x+(row-2)*.93,b=z+(column-2)*.78;
      box(beds,earth,a,height(a,b)+.043,b,.79,.18,.83);
    }
    for(let row=0;row<3;row++){
      const a=x+(row-1)*1.2;
      box(group,clear,a,height(a,z)-.015,z,.72,.052,1.2);
    }
    const material=mat('#739044'),headsMaterial=mat('#d6a652');
    const foliage=new T.InstancedMesh(sphere,material,100),heads=new T.InstancedMesh(sphere,headsMaterial,50);
    foliage.frustumCulled=heads.frustumCulled=false;
    foliage.castShadow=heads.castShadow=true;
    foliage.receiveShadow=heads.receiveShadow=true;
    group.add(foliage,heads);
    let previous='';
    return game=>{
      group.visible=game.rank>=6&&landOpen(game,plot.land)&&(!plot.largeFarm||largeFarmBuilt(game));
      if(!group.visible)return;
      const field=game.farm.fields[plot.id],crop=field?.crop,ripe=isRipe(field);
      const moisture=field?fieldMoisture(game,field):0;
      const stamp=[Boolean(field),crop,field?.growth,moisture,field?.loss,game.season].join(':');
      if(stamp===previous)return;
      previous=stamp;
      beds.visible=Boolean(field);
      earth.color.set(moisture?'#765741':field?.loss?'#aa825c':'#9b7253');
      foliage.visible=heads.visible=!!crop;
      if(!crop)return;
      const maturity=field.growth/crops[crop].days;
      const heightScale=crop==='corn'?.20+1.1*maturity:crop==='wheat'?.14+.75*maturity:.17+.36*maturity;
      material.color.set(ripe&&crop==='wheat'?'#ad994e':field.loss?'#8c964c':crop==='potato'?'#628049':'#809d4b');
      headsMaterial.color.set(crop==='wheat'?'#ebbc61':crop==='corn'?'#e4ad53':'#b48050');
      const rnd=random(2365+i);
      let leaves=0,fruit=0;
      const instance=(mesh,index,px,py,pz,sx,sy,sz,turn,lean)=>{
        object.position.set(px,py,pz);object.scale.set(sx,sy,sz);object.rotation.set(0,turn,lean);
        object.updateMatrix();mesh.setMatrixAt(index,object.matrix);
      };
      for(let row=0;row<5;row++)for(let column=0;column<5;column++){
        const a=x+(row-2)*.93+(rnd()-.5)*.26,b=z+(column-2)*.77+(rnd()-.5)*.23;
        const y=height(a,b)+.11,h=heightScale*(.78+rnd()*.34);
        for(let k=0;k<(crop==='potato'?4:3);k++){
          const angle=k*1.97+rnd()*.5;
          instance(foliage,leaves++,a+Math.cos(angle)*.094,y+h*.5,b+Math.sin(angle)*.095,crop==='potato'?.13:.064,h*.59,crop==='potato'?.17:.102,angle,crop==='potato'?.88:.28+k*.13);
        }
        if(ripe||maturity>=.66&&crop!=='potato')instance(heads,fruit++,a+.07,y+(crop==='potato'?.08:h*.96),b+.08,crop==='potato'?.15:.082,h*(crop==='wheat'?.22:.145),.09,0,.18);
      }
      foliage.count=leaves;heads.count=fruit;
      foliage.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true;
    };
  });
}
function dogHouse(scene){
  const group=new T.Group();
  group.position.set(kennel.x,height(kennel.x,kennel.z),kennel.z);
  scene.add(group);
  const boarding=mat('#c28e62'),green=mat('#617d53'),lip=mat('#e4c69a'),entry=mat('#453529');
  box(group,stone,0,.10,0,2.72,.19,2.13);
  box(group,boarding,0,.82,-.15,2.14,1.45,1.75);
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([-1.06,0,0,1.06,0,0,0,.55,0],3));
  gable.computeVertexNormals();
  shape(group,gable,boarding,[0,1.54,.735],[1,1,1]);
  box(group,entry,0,.50,.742,.88,.86,.055);
  puff(group,entry,0,.91,.772,.44,.36,.038);
  box(group,lip,0,.123,.88,.94,.12,.54);
  for(const side of [-1,1]){
    box(group,wood,side*1.03,.85,.746,.14,1.45,.11);
    box(group,green,side*.59,1.78,-.14,1.42,.16,2.02).rotation.z=-side*.42;
    box(group,lip,side*.59,1.77,.87,1.39,.105,.10).rotation.z=-side*.42;
  }
  box(group,trim,0,2.078,-.14,.12,.078,2.05);
  const bowl=mat('#bc7956'),water=mat('#70adac',{roughness:.25});
  shape(group,cyl,bowl,[.84,.19,1.14],[.245,.16,.245]);
  shape(group,cyl,water,[.84,.274,1.14],[.194,.016,.194]);
  return group;
}
function makeWolf(){
  const g=new T.Group(),body=mat('#696f70'),pale=mat('#a4a5a1');
  puff(g,body,0,.59,-.08,.32,.26,.59);
  puff(g,pale,0,.63,.29,.27,.27,.28);
  puff(g,body,0,.83,.51,.265,.27,.225);
  puff(g,pale,0,.74,.68,.157,.13,.229);puff(g,nose,0,.778,.86,.08,.077,.08);
  for(const x of [-.153,.153]){
    const ear=puff(g,body,x,1.028,.47,.101,.22,.093);ear.rotation.z=x*2;
    puff(g,nose,x*.84,.88,.705,.035,.043,.026);
  }
  const tail=puff(g,body,0,.77,-.62,.123,.13,.42);tail.rotation.x=.5;
  for(const x of [-.21,.21])for(const z of [-.37,.28]){
    const leg=new T.Group();leg.position.set(x,.53,z);g.add(leg);
    puff(leg,body,0,-.19,0,.079,.23,.082);puff(leg,pale,0,-.4,.034,.085,.082,.108);
  }
  return {g,tail};
}
function makeWaterTrough(group,point,carved=false){
  const {tankX:x,tankZ:z}=point,y=height(x,z);
  if(prop(group,'trough',x,y,z))return;
  const frame=carved?stone:wood;
  box(group,frame,x,y+.34,z,3.18,.30,1.15);
  for(const sign of [-1,1]){
    box(group,frame,x,y+.57,z+sign*.55,3.19,.37,.14);
    box(group,frame,x+sign*1.54,y+.57,z,.13,.36,1.15);
    box(group,darkWood,x+sign*1.14,y+.15,z,.34,.32,.92);
  }
  box(group,mat('#61b0b6',{roughness:.22,metalness:.05}),x,y+.554,z,2.92,.02,.9);
  box(group,mat('#c4e6d8'),x-.53,y+.571,z+.08,.74,.01,.027);
}
const pineMats=['#246453','#32825b','#55a061'].map(c=>mat(c));
const pineTier=new T.LatheGeometry([[0,-.5],[.74,-.5],[.94,-.46],[1,-.39],[.95,-.31],[.14,.44],[.065,.49],[0,.51]].map(([x,y])=>new T.Vector2(x,y)),12);
function pine(group,x,z,size){
  (group.userData.trunks??=[]).push({x,z,r:.48*size});
  const y=height(x,z);
  box(group,darkWood,x,y+size*.85,z,size*.22,size*1.7,size*.24);
  for(let i=0;i<3;i++){
    const radius=size*(.96-i*.22);
    shape(group,pineTier,pineMats[i],[x,y+size*(1.54+i*.57),z],[radius,size*1.57,radius*.95]);
    if(i>0){
      const snow=shape(group,pineTier,snowCoat,[x,y+size*(1.92+i*.57),z],[radius*.66,size*.83,radius*.65],false);
      snow.userData.snowCap=true;
    }
  }
}
function boundary(points){
  const shape=new T.BufferGeometry().setFromPoints(points.map(([x,z])=>new T.Vector3(x,height(x,z)+.13,z)));
  const mark=new T.Line(shape,new T.LineDashedMaterial({color:'#ece0b3',dashSize:.76,gapSize:.43,transparent:true,opacity:.87}));
  mark.computeLineDistances();return mark;
}
function scatter(g){
  const wind={time:{value:0},force:{value:.23}};
  const grassMat=mat('#fff',{side:T.DoubleSide});
  grassMat.onBeforeCompile=shader=>{
    shader.uniforms.meadowTime=wind.time;shader.uniforms.meadowWind=wind.force;
    shader.vertexShader='uniform float meadowTime;uniform float meadowWind;'+String.fromCharCode(10)+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 bladeRoot=instanceMatrix[3].xyz;
        float gust=sin(meadowTime*2.33+bladeRoot.x*.22+bladeRoot.z*.36);
        float reach=position.y*position.y*meadowWind;
        transformed.x+=(gust+.30)*reach*.47;
        transformed.z+=cos(meadowTime*1.43+bladeRoot.z*.53)*reach*.36;
      #endif
    `);
  };
  // One five-lobed head per flower. Split into cells so a close-up doesn't
  // pay for every blossom on the opposite side of the map.
  const heads=[],faces=[];
  for(let k=0;k<5;k++){
    const a=k*TAU/5,dx=Math.sin(a),dz=Math.cos(a);
    const offset=heads.length/3;
    heads.push(dx*.58,1.06,dz*.58);
    for(let i=0;i<7;i++){
      const angle=i*TAU/7,r=.57+Math.cos(angle)*.49,w=Math.sin(angle)*.36;
      heads.push(dx*r+dz*w,.95+r*.085,dz*r-dx*w);
      faces.push(offset,offset+i+1,offset+(i+1)%7+1);
    }
  }
  const flowerHead=new T.BufferGeometry();
  flowerHead.setAttribute('position',new T.Float32BufferAttribute(heads,3));
  flowerHead.setIndex(faces);flowerHead.computeVertexNormals();
  const petalMat=mat('#fff',{side:T.DoubleSide});
  const centerGeo=new T.SphereGeometry(1,6,4),centerMat=mat('#ffae22');
  const stalkGeo=new T.CylinderGeometry(1,1,1,4,1,true),stalkMat=mat('#408240');
  const d=new T.Object3D(),flowerRng=random(1928),blossoms=new T.Group();
  const colors=['#fffdf5','#ff7063','#ffbd37','#b390ed','#fff5ea','#ff8f98'].map(color);
  const cells=new Map();
  for(let i=0;i<1050;i++){
    let [a,b]=chart(flowerRng()*1.98-.99,flowerRng()*1.98-.99);
    // The home meadow, riverside walk and western flower slopes are especially lush.
    if(i<150){a=flowerRng()*30-2;b=flowerRng()*21-3;}
    else if(i<220){b=flowerRng()*35-15;a=river(b)+(i%2?1:-1)*(3+flowerRng()*4);}
    else if(i<290){a=-69+flowerRng()*26;b=-16+flowerRng()*34;}
    const count=2+Math.floor(flowerRng()*6),tone=Math.floor(flowerRng()*colors.length);
    for(let j=0;j<count;j++){
      const x=a+(flowerRng()-.5)*3,z=b+(flowerRng()-.5)*3;
      if(!meadowGround(x,z)||Math.abs(x-river(z))<2.45||grazingPlots.some(field=>pastureDistance(field,x,z)<1.01))continue;
      const key=Math.floor((x+74)/24)+Math.floor((z+38)/22)*7;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push({x,z,h:.16+flowerRng()*.21,r:.115+flowerRng()*.117,shade:colors[(tone+(j%3===2?2:0))%colors.length]});
    }
  }
  for(const group of cells.values()){
    const petals=new T.InstancedMesh(flowerHead,petalMat,group.length);
    const centers=new T.InstancedMesh(centerGeo,centerMat,group.length);
    const stems=new T.InstancedMesh(stalkGeo,stalkMat,group.length);
    group.forEach(({x,z,h,r,shade},id)=>{
      const y=height(x,z);
      d.position.set(x,y+h*.5,z);d.rotation.set(0,x,0);d.scale.set(.014,h,.014);
      d.updateMatrix();stems.setMatrixAt(id,d.matrix);
      d.position.set(x,y,z);d.scale.set(r,h,r);d.updateMatrix();petals.setMatrixAt(id,d.matrix);
      petals.setColorAt(id,shade);
      d.position.set(x,y+h*1.06,z);d.scale.set(r*.35,r*.21,r*.35);
      d.updateMatrix();centers.setMatrixAt(id,d.matrix);
    });
    for(const batch of [petals,centers,stems]){batch.receiveShadow=true;blossoms.add(batch);}
  }
  g.add(blossoms);
  return {grassMat,blossoms,petalMat,wind};
}
export function createWorld(canvas){
  const scene=new T.Scene();
  scene.fog=new T.Fog('#f7eed7',135,335);
  const camera=new T.OrthographicCamera();
  const firstPerson=new T.PerspectiveCamera(62,1,.08,155);
  const portraitLens=new T.PerspectiveCamera(34,1,.08,155);
  let portraitMode=false;
  const portraitDirection=new T.Vector3();
  const obscuring=[];
  function restoreFixtures(){
    for(const m of obscuring)m.visible=true;
    obscuring.length=0;
  }
  // Remove near-plane slices of the hut and feeders only during the close-up.
  function clearPoultryView(subject,azimuth){
    const side=Math.sin(azimuth),front=Math.cos(azimuth);
    for(const mesh of subject.fixtures){
      if(!mesh.visible)continue;
      const dx=mesh.position.x-subject.g.position.x,dz=mesh.position.z-subject.g.position.z;
      const {x,z}=mesh.scale;
      if(dx*side+dz*front>.42&&Math.abs(dx*front-dz*side)<.67+.5*(Math.abs(front*x)+Math.abs(side*z))){
        obscuring.push(mesh);
        mesh.visible=false;
      }
    }
  }
  // Clip only temporary sightline obstructions, never change simulation positions.
  function clearPortraitView(subject,azimuth,reach){
    const front=Math.cos(azimuth),side=Math.sin(azimuth);
    for(const {g} of [...figures.values(),player,pup,wolf,...staffModels.values()]){
      if(g===subject.g||!g.visible)continue;
      portraitDirection.subVectors(g.position,subject.g.position);
      const depth=portraitDirection.x*side+portraitDirection.z*front;
      const lateral=Math.abs(portraitDirection.x*front-portraitDirection.z*side);
      if(depth>.27&&depth<reach+1.6&&lateral<2.35)g.visible=false;
    }
  }
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const sun=new T.DirectionalLight('#fff0d0',2.35);
  sun.position.copy(sunPos);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-77,right:72,top:81,bottom:-72,near:1,far:142});
  sun.shadow.normalBias=.085;sun.shadow.bias=-.00026;sun.shadow.radius=3;
  const hemi=new T.HemisphereLight('#fff6dd','#797d51',2.22);scene.add(sun,hemi);
  const base=new T.Group();scene.add(base);
  const nightLamps=[
    {x:17.16,z:-2.5,available:()=>true},
    {x:24.4,z:-11.1,available:game=>game.built.barn},
    {x:shop.door.x+2.6,z:shop.door.z-.78,available:game=>game.rank>=6},
  ].map(({x,z,available})=>{
    const group=new T.Group(),y=height(x,z);
    shape(group,cyl,darkWood,[x,y+.72,z],[.075,.72,.075]);
    const lantern=new T.MeshStandardMaterial({color:'#e9ad60',emissive:'#ffae45'});
    box(group,lantern,x,y+1.49,z,.23,.30,.23);
    box(group,darkWood,x,y+1.66,z,.32,.09,.32);
    box(group,darkWood,x,y+1.32,z,.28,.065,.28);
    const lamp=new T.PointLight('#ffc06b',0,8,2);
    lamp.position.set(x,y+1.49,z);
    group.add(lamp);base.add(group);
    return {group,lantern,lamp,available};
  });
  const branchPiles=patrolSites.map(site=>{
    const group=new T.Group();
    const {x,z}=site,y=height(x,z);
    beam(group,darkWood,[x-.9,y+.13,z-.38],[x+.77,y+.26,z+.42],.20);
    beam(group,wood,[x-.50,y+.23,z+.59],[x+.52,y+.20,z-.53],.17);
    beam(group,rail,[x+.18,y+.18,z+.12],[x+.88,y+.16,z-.23],.12);
    group.visible=false;
    base.add(group);
    return {site,group};
  });
  const {geo,walls}=geometry(222,182);
  const top=shape(base,geo,mat('#fff',{vertexColors:true,map:meadowTexture()}),[0,0,0],[1,1,1],false);
  shape(base,walls,mat('#fff',{vertexColors:true,side:T.DoubleSide}),[0,0,0],[1,1,1],false);
  const water=shape(base,waterGeometry(),mat('#fff',{vertexColors:true,metalness:.04,roughness:.27,side:T.DoubleSide}),[0,0,0],[1,1,1],false);
  water.receiveShadow=true;
  const streamStart=mapBounds.centerZ-mapBounds.halfDepth+.55,streamLength=mapBounds.halfDepth*2-1.1;
  const streamPlants=brookPlants(base,streamStart,streamLength);
  const flow=random(4821),wave=new T.Object3D();
  const ripples=Array.from({length:112},()=>({z:flow()*streamLength,x:(flow()-.5)*2.9,seed:flow()*8}));
  const rippleMat=mat('#defcff',{transparent:true,opacity:.45,depthWrite:false});
  const glints=new T.InstancedMesh(new T.CircleGeometry(1,9).rotateX(-Math.PI/2),rippleMat,ripples.length);
  glints.frustumCulled=false;glints.instanceMatrix.setUsage(T.DynamicDrawUsage);base.add(glints);
  const woodland=new T.Group();
  const pebble=new T.SphereGeometry(1,7,5);
  for(let i=0;i<280;i++){
    const z=streamStart+rng()*streamLength,x=river(z)+(i%2?1:-1)*(1.92+rng()*.53);
    const a=.07+rng()*.23;
    shape(woodland,pebble,stone,[x,height(x,z)+.01,z],[a,.08+a*.38,a*1.3],a>.23);
  }
  for(const [x,z,s] of [...treePositions,[-38,-13,1.18],[-35,-16,1.05],[-29,-18,1.44],[-23,-19,1.0],[-41.2,-3.2,.85],[-38,13,1.06],[-31,18,1.25],[-20,17,.9],[5,19,1.01],[11,19,.82],[31,16,1.02],[32,9,.84],[32,-3,.95],[26,-19,.95],[15,-20,1.24],[-4,-19,.78]])tree(woodland,x,z,s);
  fence(base,[-37,15],[-30,15]);fence(base,[30,4],[32,10]);
  for(const [x,z,s] of [[-59,-9,1.52],[-62,9,1.2],[-66,4,1.33],[-49,-14,1.12],[-56,-16,1.0],[-47,14,.96],[-62,17,1.1],[44,-9,1.28],[50,-15,1.32],[61,-4,1.4],[62,11,1.24],[46,15,.84],[57,15,1.12],[-57,27,1.2],[-63,38,1.21]])tree(woodland,x,z,s);
  for(const [x,z,s] of [[-41,27,1.7],[-43,30,2.07],[-49,35,1.83],[-37,40,1.47],[-29,40,1.7],[-26,43,1.56],[-17,38,1.6],[-3,39,1.76],[4,43,1.8],[9,43,1.53],[18,43,1.92],[35,33,1.99],[39,33,1.69],[43,40,1.82],[51,31,1.47],[53,42,1.76],[61,31,1.36]])pine(woodland,x,z,s);
  for(const [x,z,s] of [[48,-4,1.15],[54,-7,1.59],[57,-5,.87],[59,12,.76],[-44,-10,.64],[-51,16,.51],[34,39,.79],[-33,34,1.10]]){
    const rock=shape(base,treeGeom,stone,[x,height(x,z)+s*.1,z],[s*.9,s*.53,s]);
    rock.rotation.y=x;
  }
  for(const [x,z,s] of [[-57,-29,1.25],[-48,-33,1.33],[-39,-28,1.07],[-32,-33,1.49],[-18,-31,1.21],[-1,-33,1.41],[6,-25,1.23],[18,-30,1.35],[27,-29,1.53],[45,-28,1.3],[56,-25,1.23],[-46,56,1.23],[35,59,1.2]])tree(woodland,x,z,s);
  for(const [x,z,s] of [[-58,53,1.9],[-56,64,1.79],[-45,65,1.8],[-26,60,1.94],[-17,58,1.56],[-6,66,1.67],[3,55,1.78],[10,65,1.63],[31,66,1.95],[39,56,1.89],[46,60,1.75],[52,65,1.73],[59,54,1.85]])pine(woodland,x,z,s);
  const sails=millModel(base);barnModel(base);
  buildShop(base);
  const subjects={};
  const drawChickenCoop=buildChickenCoop(base,subjects);
  const drawDuckYard=buildDuckYardView(base,subjects);
  const drawGooseYard=buildGooseYardView(base,subjects);
  const drawNursery=buildNurseryView(base);
  const drawFields=fieldModels(base);
  const fields=grainBeds(base);
  for(let i=0;i<34;i++){
    const [x,z]=chart(rng()*2-1,rng()*2-1);
    if(Math.abs(x-river(z))<2.9||track(x,z)<2||(x>6&&x<23&&z>-23&&z<-1)||
      farmPlots.some(plot=>Math.abs(x-plot.x)<plot.halfX&&Math.abs(z-plot.z)<plot.halfZ))continue;
    const a=.22+rng()*.5;
    for(let j=0;j<3;j++)shape(woodland,treeGeom,canopy[(i+j)%4],[x+(j-1)*a*.45,height(x,z)+a*.23,z+Math.sin(j)*a*.41],[a*.65,a*.62,a*.58]);
  }
  base.userData.trunks=woodland.userData.trunks;
  batchScenery(base,woodland);
  const rootShade=new Float32Array(geo.attributes.position.count).fill(1);
  for(let i=0;i<rootShade.length;i++){
    const x=geo.attributes.position.getX(i),z=geo.attributes.position.getZ(i);
    for(const tree of base.userData.trunks){
      if(Math.abs(x-tree.x)>3||Math.abs(z-tree.z)>3)continue;
      const d2=(x-tree.x)**2+(z-tree.z)**2;
      rootShade[i]*=1-.35*Math.exp(-d2/(tree.r*tree.r*3));
    }
  }
  fence(base,[-7,-12],[-1,-14]);fence(base,[-24,6],[-25,11]);
  ranch(base);bridge(base,4.4);
  prop(base,'haycart',6.28,height(6.28,-4.85),-4.85,.92,1.33);
  prop(base,'planter',8.35,height(8.35,-2.44),-2.44,.9,.23);
  prop(base,'planter',21.8,height(21.8,-2.47),-2.47,.92,-.26);
  const pens=enclosureLayouts.map((layout,stage)=>{
    const group=new T.Group();enclosureFence(group,layout,stage);scene.add(group);return group;
  });
  const previews=enclosureLayouts.map(layout=>{const line=enclosurePreview(layout);scene.add(line);return line;});
  const closedSide=new T.Group(),annex=new T.Group();
  fence(closedSide,[sideGate.x-sideGate.opening,sideGate.z],[sideGate.x+sideGate.opening,sideGate.z]);
  makeWaterTrough(annex,waterPoints[3],true);
  scene.add(closedSide,annex);
  const bareBridge=new T.Group(),fullBridge=new T.Group(),shed=new T.Group(),warm=new T.Group(),orchard=new T.Group(),orchardBase=new T.Group(),trough=new T.Group(),ditch=new T.Group(),southern=new T.Group();
  scene.add(bareBridge,fullBridge,shed,warm,orchard,orchardBase,trough,ditch,southern);
  bridge(bareBridge,-8.5,true);bridge(fullBridge,-8.5);house(shed);house(warm,true);
  for(const [x,z] of [[-22,7],[-19,7.8],[-17.3,9.1],[-20.8,11.1]])tree(orchard,x,z,.68,true);
  const tilled=mat('#a08156');box(orchardBase,tilled,-20,height(-20,8)+.025,8,5,.15,3.1);
  box(ditch,tilled,21,height(21,-4)+.06,-4,1,.08,3.6);
  makeWaterTrough(base,waterPoints[0]);
  makeWaterTrough(trough,waterPoints[1],true);
  makeWaterTrough(southern,waterPoints[2],true);bridge(southern,32.4);
  const builtWater=new T.Group();
  scene.add(builtWater);
  const troughModels=new Map();
  const borders=[
    boundary(Array.from({length:78},(_,i)=>[landLimits.west,-37+i*.755])),
    boundary(Array.from({length:78},(_,i)=>[landLimits.east,-37+i*.755])),
    boundary(Array.from({length:156},(_,i)=>[-71+i*.85,landLimits.south])),
  ];
  scene.add(...borders);
  const foliage=scatter(base);
  const meadows=createPastureVisuals(base,height,meadowGround,foliage.grassMat);
  const wildGrass=createWildGrassVisuals(base,height,foliage.grassMat);
  const figures=new Map();
  const kennelModel=dogHouse(scene);
  const player=createShepherd(), pup=createSheepdog(), wolf=makeWolf();
  scene.add(player.g,pup.g,wolf.g);
  const staffModels=new Map();
  const capGeometry=new T.SphereGeometry(1,14,8,0,TAU,0,Math.PI/2);
  const capColors=[mat('#b96441'),mat('#d69351'),mat('#a45745')], stem=mat('#eedeb5'), gills=mat('#c7a77b');
  function addMushroom(group,x,y,z,size,tint){
    shape(group,cyl,stem,[x,y+size*.38,z],[size*.22,size*.76,size*.21]);
    shape(group,cyl,gills,[x,y+size*.69,z],[size*.64,size*.11,size*.62]);
    shape(group,capGeometry,capColors[tint],[x,y+size*.74,z],[size*.67,size*.45,size*.65]);
  }
  const mushroomBeds=mushroomPlots.map(plot=>{
    const group=new T.Group();
    for(const [i,[ox,oz,size]] of [[-.57,.04,.45],[.02,-.43,.62],[.61,.24,.39],[.77,-.47,.43],[-.13,.52,.3]].slice(0,plot.yield).entries()){
      const x=plot.x+ox,z=plot.z+oz;
      addMushroom(group,x,height(x,z)+.025,z,size,i%capColors.length);
    }
    scene.add(group);
    return {plot,group};
  });
  const carriedMushroom=new T.Group();scene.add(carriedMushroom);
  addMushroom(carriedMushroom,0,-.14,0,.32,1);
  carriedMushroom.rotation.z=Math.PI/2.5;
  const fetchBall=shape(scene,sphere,mat('#e28546'),[0,0,0],[.19,.19,.19]);
  fetchBall.visible=false;
  wolf.g.scale.setScalar(1.45);
  const ring=new T.Mesh(new T.RingGeometry(.56,.62,36),new T.MeshBasicMaterial({color:'#fff4cf',transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;scene.add(ring);
  const zoneRing=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:100},()=>new T.Vector3())),new T.LineDashedMaterial({color:'#eee6a0',dashSize:.52,gapSize:.31,transparent:true,opacity:.68}));
  zoneRing.frustumCulled=false;scene.add(zoneRing);
  let lastPlot;
  const targetRing=new T.Mesh(new T.RingGeometry(.38,.49,32),new T.MeshBasicMaterial({color:'#fff1c5',transparent:true,opacity:.94,side:T.DoubleSide,depthWrite:false}));
  targetRing.rotation.x=-Math.PI/2;scene.add(targetRing);
  const clue=puff(scene,mat('#f3cc65',{emissive:'#89754a',emissiveIntensity:.55}),0,0,0,.24,.42,.24);
  const weatherView=createWeatherView(scene,height,river);
  const wildlife=meadowLife(scene,height,meadowGround);
  const snowCaps=[];
  scene.traverse(mesh=>{if(mesh.userData.snowCap)snowCaps.push(mesh);});
  let zoom=1, angle=.34, width=0,heightPx=0,t=0,lastSeason=-1,lastWeather='',lastLand='',near=false,atlas=false,observe='',snapFocus=true,book=false,bookImage='';
  let inspection=null,previewStage=0;
  let cameraShot=null,shotTime=0;
  let atCounter=false,shopGreetsAt=Infinity,counterView;
  const focus=new T.Vector3(.5,0,0);
  let pannedFocus=null;
  const projected=new T.Vector3();
  const desiredFocus=new T.Vector3();
  const ray=new T.Raycaster(), pointer=new T.Vector2();
  const mapCorners=[[-1,1],[1,1],[1,-1],[-1,-1]];
  function resize(){
    const rect=canvas.getBoundingClientRect();
    if(rect.width!==width||rect.height!==heightPx){
      width=rect.width;heightPx=rect.height;renderer.setSize(width,heightPx,false);
    }
    const aspect=width/Math.max(1,heightPx);
    const followFov=observe?24:Math.max(16.5,13.4/aspect);
    const fov=cameraShot?Math.max(cameraShot.size,cameraShot.width/aspect):
      (near?followFov:atlas?Math.max(62,83/aspect):Math.max(30,42/aspect))/zoom;
    firstPerson.aspect=aspect;firstPerson.updateProjectionMatrix();
    Object.assign(camera,{left:-fov*aspect,right:fov*aspect,top:fov,bottom:-fov,near:.1,far:320});camera.updateProjectionMatrix();
  }
  function palette(game,sky){
    const season=seasons[game.season],look=weatherLook(sky);
    const snowy=game.season===3||sky==='snow';
    const owned=lands.map(land=>Number(landOpen(game,land.id))).join('');
    if(lastSeason!==game.season||lastLand!==owned||lastWeather!==sky){
      const p=top.geometry.attributes.position,c=top.geometry.attributes.color;
      const a=color(['#5ca953','#3f994a',season.grass,season.grass][game.season]);
      const b=color(['#a8ce5f','#a7c84d',season.meadow,season.meadow][game.season]);
      const path=color(game.season===3?'#b5a68b':'#e4bb79'),bank=color('#69954f'),locked=color('#b9b79b'),powder=color('#e5eadb'),damp=color('#3d775d');
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        const shade=.4+.24*Math.sin(x*.12+z*.115)+.15*Math.sin(x*.26-z*.25)+.13*Math.cos(.66*z+.29*x);
        terrainColor.copy(a).lerp(b,Math.min(1,Math.max(0,shade)));
        if(snowy)terrainColor.lerp(powder,.54+.22*Math.sin(x*.17+z*.18)+.10*Math.cos(z*.58));
        if(sky==='rain')terrainColor.lerp(damp,.21+.078*Math.sin(z*.63+x*.15));
        const trail=track(x,z)+.065*Math.sin(x*1.63+z*1.88);
        terrainColor.lerp(path,Math.max(0,1-Math.max(0,trail-.88)*1.8)*.92);
        terrainColor.multiplyScalar(1-Math.max(0,1-Math.abs(trail-.58)*2.7)*.14);
        if(!snowy)terrainColor.lerp(bank,Math.max(0,1-Math.max(0,Math.abs(x-river(z))-1.7)*.62)*.68);
        const region=regionAt(x,z);
        if(region&&!landOpen(game,region))terrainColor.lerp(locked,.53);
        terrainColor.multiplyScalar(rootShade[i]*(.98+.036*Math.sin(x*.84+z*1.08)*Math.sin(z*1.09-x*.43)));
        c.setXYZ(i,terrainColor.r,terrainColor.g,terrainColor.b);
      }
      c.needsUpdate=true;
      canopy.forEach((m,i)=>m.color.set(treePalettes[game.season][i]).lerp(powder,snowy?.21:0));
      for(const cap of snowCaps)cap.visible=snowy;
      foliage.grassMat.color.set(game.season===3?'#c1c9bd':game.season===2?'#c8aa72':'#fff');
      foliage.blossoms.visible=!snowy;
      streamPlants.visible=!snowy;
      foliage.petalMat.color.set(game.season===2?'#ffba6a':'#fff');
      lastSeason=game.season;lastLand=owned;
    }
    if(lastWeather!==sky){
      canvas.parentElement.dataset.weather=sky;
      top.material.roughness=sky==='rain'?.76:.93;
      water.material.color.set(sky==='rain'?'#b5c9d5':sky==='snow'?'#d8efff':'#ffffff');
      water.material.roughness=sky==='rain'?.36:.22;
      rippleMat.opacity=sky==='rain'?.57:.45;
      foliage.wind.force.value=look.wind;
      lastWeather=sky;
    }
  }
  const sunsetKey=color('#ffb26e'),moonKey=color('#a7c8ff'),nightAmbient=color('#8eaad9');
  const duskSky=color('#db9a79'),duskHorizon=color('#f0be99'),nightSky=color('#142139'),nightHorizon=color('#435776');
  const overcastTop=color('#222e42'),overcastHorizon=color('#536477');
  const skyTop=new T.Color(),skyHorizon=new T.Color();
  let lastLighting='';
  function applyRanchLight(game,light,sky){
    const {minute,warmth,darkness,phase}=light;
    const stamp=sky+':'+minute;
    if(stamp!==lastLighting){
      const look=weatherLook(sky);
      lastLighting=stamp;
      sun.color.set(look.key).lerp(sunsetKey,warmth*.83).lerp(moonKey,darkness);
      sun.intensity=weather[sky].light*(1-darkness)+.38*darkness;
      const ambient=sky==='sun'?1.83:sky==='rain'?1.47:1.74;
      hemi.color.set(look.ambient).lerp(nightAmbient,darkness);
      hemi.intensity=ambient*(1-darkness)+.95*darkness;
      skyTop.set(look.top).lerp(duskSky,warmth*.62).lerp(sky==='sun'?nightSky:overcastTop,darkness);
      skyHorizon.set(look.horizon).lerp(duskHorizon,warmth*.64).lerp(sky==='sun'?nightHorizon:overcastHorizon,darkness);
      scene.fog.color.copy(skyHorizon);
      const frame=canvas.parentElement;
      frame.dataset.period=phase;
      frame.style.setProperty('--sky',skyHorizon.getStyle());
      frame.style.setProperty('--sky-top',skyTop.getStyle());
    }
    for(const [i,{group,lantern,lamp,available}] of nightLamps.entries()){
      group.visible=!!available(game);
      const level=i===0&&game.built.warm?(watchLampOn(game)?1.12:0):darkness;
      lantern.emissiveIntensity=level*2;
      lamp.intensity=level*9;
    }
  }
  // One soft contact layer for all actors, aligned to the local terrain slope.
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=64;
  const shadowCtx=shadowCanvas.getContext('2d');
  const fade=shadowCtx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'rgba(255,255,255,.57)');
  fade.addColorStop(.48,'rgba(255,255,255,.32)');
  fade.addColorStop(1,'rgba(255,255,255,0)');
  shadowCtx.fillStyle=fade;shadowCtx.fillRect(0,0,64,64);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),color:0x332419,transparent:true,depthWrite:false}),40);
  shade.frustumCulled=false;
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(shade);
  const shadowAnchor=new T.Object3D();
  function contact({g},width,length){
    if(!g.visible||shade.count>=40)return;
    const {x,z}=g.position,y=actorBase(g.position);
    const dx=height(x+.4,z)-height(x-.4,z),dz=height(x,z+.4)-height(x,z-.4);
    const bridge=Math.abs(x-river(z))<2.5;
    shadowAnchor.position.set(x,y+.026,z);
    shadowAnchor.rotation.set(bridge?0:-dz/.8,g.rotation.y,bridge?0:dx/.8,'XZY');
    const scale=g.scale.y;
    shadowAnchor.scale.set(width*scale,1,length*scale);
    shadowAnchor.updateMatrix();
    shade.setMatrixAt(shade.count++,shadowAnchor.matrix);
  }
  function actorBase(actor){
    const y=height(actor.x,actor.z);
    const overBridge=Math.abs(actor.x-river(actor.z))<2.5&&(Math.abs(actor.z-4.4)<1.38||Math.abs(actor.z+8.5)<1.38||Math.abs(actor.z-32.4)<1.38);
    return overBridge?Math.max(y,.51):y;
  }
  function draw(game,dt,selected){
    if(atCounter){
      resize();
      counterView??=buildShopCounter();
      shopGreetsAt+=dt;
      counterView.draw(renderer,width,heightPx,dt,shopGreetsAt);
      return;
    }
    const sky=currentWeather(game);
    if(book){
      const stamp=[canvas.clientWidth,canvas.clientHeight,sky,game.season,game.pen].join(':');
      if(stamp===bookImage)return;
      bookImage=stamp;
    }
    const light=ranchLight(game);
    t+=dt;palette(game,sky);applyRanchLight(game,light,sky);resize();
    for(const {site,group} of branchPiles)group.visible=patrolSitePending(game,site);
    for(const point of game.builtTroughs??[]){
      if(troughModels.has(point.id))continue;
      const model=new T.Group();
      makeWaterTrough(model,point);
      troughModels.set(point.id,model);builtWater.add(model);
    }
    meadows.draw(game,t);
    wildGrass.draw(game,t);
    const look=weatherLook(sky);
    foliage.wind.time.value=t;
    if(game.built.mill)sails.rotation.z-=dt*(.28+look.wind*.57);
    fields.visible=!!game.built.barn&&!game.farm.firstHarvest&&game.season!==3;
    drawFields.forEach(drawField=>drawField(game));
    restoreFixtures();
    drawChickenCoop(game,t);
    drawDuckYard(game,t);
    drawGooseYard(game,t,dt);
    drawNursery(game,t);
    pens.forEach((group,stage)=>{group.visible=game.enclosure.stage===stage;});
    previews.forEach((line,stage)=>{line.visible=stage>game.enclosure.stage&&stage===(previewStage||game.enclosure.pending);});
    closedSide.visible=game.enclosure.stage>=2&&!game.enclosure.secondOpen;
    annex.visible=waterOpen(game,waterPoints[3]);
    bareBridge.visible=game.projects.bridge===1;fullBridge.visible=game.projects.bridge===2;shed.visible=game.pen===1;warm.visible=game.pen===2;
    orchard.visible=game.projects.orchard===2;orchardBase.visible=game.projects.orchard===1;trough.visible=game.projects.trough===2;southern.visible=landOpen(game,'pines');
    borders.forEach((border,i)=>{border.visible=!landOpen(game,lands[i].id);});
    ditch.visible=game.projects.trough===1;
    for(const [id,m] of figures)if(!game.sheep.some(s=>s.id===id)){scene.remove(m.g);figures.delete(id);}
    for(const s of game.sheep){
      if(!figures.has(s.id)){const model=createSheep(s);scene.add(model.g);figures.set(s.id,model);}
      const model=figures.get(s.id);
      model.g.visible=!s.missing;
      if(!s.missing)poseSheep(model,s,t,dt,actorBase(s),look.wind);
    }
    poseShepherd(player,game.player,t,dt,actorBase(game.player),{whistleAge:game.seconds-game.whistleAt,wind:look.wind});
    for(const model of staffModels.values())model.g.visible=false;
    for(const worker of workersPresent(game)){
      if(!staffModels.has(worker.role)){
        const model=createShepherd(worker.role);
        model.g.scale.setScalar(.95);scene.add(model.g);staffModels.set(worker.role,model);
      }
      const model=staffModels.get(worker.role);
      model.g.visible=true;
      poseShepherd(model,worker,t,dt,actorBase(worker),{whistleAge:-1,wind:look.wind,working:worker.phase==='working'});
    }
    kennelModel.visible=!!game.dogOwned;
    pup.g.visible=!!game.dogOwned;
    if(pup.g.visible)poseSheepdog(pup,game.pup,t,dt,actorBase(game.pup),{
      guard:dogWatching(game),wind:look.wind,
      affection:game.seconds<(game.pup.affectionUntil||0)?game.pup.affection:null,
    });
    const fetch=game.pup.fetch;
    const foraging=game.pup.foraging;
    for(const {plot,group} of mushroomBeds)group.visible=mushroomsRipe(game,plot)&&!(foraging?.id===plot.id&&foraging.returning);
    carriedMushroom.visible=pup.g.visible&&!!foraging?.returning;
    if(carriedMushroom.visible)pup.head.localToWorld(carriedMushroom.position.set(0,-.15,.48));
    fetchBall.visible=pup.g.visible&&!!fetch;
    if(fetchBall.visible){
      if(fetch.returning)pup.head.localToWorld(fetchBall.position.set(0,-.15,.48));
      else{
        const arc=Math.min(1,Math.max(0,(game.seconds-fetch.start)/.45));
        const x=fetch.fromX+(fetch.x-fetch.fromX)*arc,z=fetch.fromZ+(fetch.z-fetch.fromZ)*arc;
        fetchBall.position.set(x,height(x,z)+.22+(1-arc)*.92+Math.sin(arc*Math.PI)*1.53,z);
      }
    }
    wolf.g.visible=game.event?.type==='wolf';
    if(wolf.g.visible){
      const {x,z}=game.event;
      wolf.g.position.set(x,height(x,z),z);
      wolf.g.rotation.y=-1.4;
      wolf.g.scale.setScalar(1.06);
      wolf.tail.rotation.y=Math.sin(t*3.3)*.21;
    }
    const s=game.sheep.find(a=>a.id===selected&&!a.missing);
    ring.visible=!!s;
    if(s)ring.position.set(s.x,height(s.x,s.z)+.055,s.z);
    targetRing.visible=!!game.player.target;
    if(targetRing.visible){const p=game.player.target;targetRing.position.set(p.x,height(p.x,p.z)+.05,p.z);targetRing.scale.setScalar(1+.13*Math.sin(t*6));}
    const well=findWaterPoint(game,game.waterStop);
    const grass=grazingPlots[game.herdPlot]||(well&&{x:well.x,z:well.z,rx:well.radius,rz:well.radius});
    const destination=well?.id??game.herdPlot;
    zoneRing.material.color.set(well?'#c8f1f1':'#eee6a0');
    zoneRing.visible=!!grass&&!book;
    if(grass&&lastPlot!==destination){
      const pos=zoneRing.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const a=i/pos.count*TAU,x=grass.x+Math.cos(a)*grass.rx,z=grass.z+Math.sin(a)*grass.rz;
        pos.setXYZ(i,x,height(x,z)+.047,z);
      }
      pos.needsUpdate=true;zoneRing.computeLineDistances();lastPlot=destination;
    }
    const loc=game.event?.sites?.[game.event.clue];
    clue.visible=!!loc;
    if(loc)clue.position.set(loc.x,height(loc.x,loc.z)+.64+Math.sin(t*4)*.11,loc.z);
    for(let i=0;i<ripples.length;i++){
      const r=ripples[i];
      const z=streamStart+(r.z+t*.53)%streamLength;
      const pulse=.58+Math.sin(t*1.51+r.seed)*.42;
      wave.position.set(river(z)+r.x+Math.sin(t*.8+r.seed)*.1,-.068,z);
      wave.scale.set((.1+r.seed*.027)*pulse,1,.045*pulse);
      wave.rotation.y=.15+Math.sin(t+r.seed)*.21;
      wave.updateMatrix();glints.setMatrixAt(i,wave.matrix);
    }
    glints.instanceMatrix.needsUpdate=true;
    const x=game.player.x,z=game.player.z;
    const anchor=observe==='dog'?game.pup:observe==='sheep'&&s?s:inspection||game.player;
    desiredFocus.set(near?anchor.x:atlas?mapBounds.center:Math.max(0,x-31)*.85+Math.min(0,x+37)*.85-3,
      observe==='dog'?.71:observe==='player'?1.0:observe==='sheep'&&s?1.0:0,
      near?anchor.z:atlas?mapBounds.centerZ:Math.max(0,z-15)*.9+Math.min(0,z+19)*.88);
    // Look a little ahead so the shepherd, sheep and gate share the frame.
    if(near&&!observe&&!inspection){
      desiredFocus.z-=Math.min(5.8,8/zoom);
      if(width<570&&heightPx<610)desiredFocus.z-=1.4;
      desiredFocus.x-=.6;
    }
    if(pannedFocus)focus.copy(pannedFocus);
    else if(snapFocus||focus.distanceToSquared(desiredFocus)<.00025)focus.copy(desiredFocus);
    else focus.lerp(desiredFocus,Math.min(1,dt*5));
    snapFocus=false;
    portraitMode=!book&&(cameraShot?.portrait||(!cameraShot&&(subjects[observe]||['sheep','dog','player'].includes(observe))));
    scene.fog.color.copy(skyHorizon);
    scene.fog.near=look.near+(book?0:103);
    scene.fog.far=look.far+(book?0:119);
    let cameraAngle=angle;
    if(cameraShot){
      shotTime+=dt;
      const travel=Math.min(1,shotTime/5);
      focus.set(cameraShot.x+travel*(cameraShot.panX??0),0,cameraShot.z+travel*(cameraShot.panZ??0));
      cameraAngle=cameraShot.angle+travel*(cameraShot.turn??0);
    }
    camera.position.set(focus.x+Math.sin(cameraAngle)*114.4,88,focus.z+Math.cos(cameraAngle)*114.4);
    camera.lookAt(focus);
    player.g.visible=!book;
    if(book){
      const a=game.player,y=height(a.x,a.z)+1.66;
      firstPerson.position.set(a.x,y,a.z);
      firstPerson.lookAt(a.x+Math.sin(a.heading)*8,y-.76,a.z+Math.cos(a.heading)*8);
    }
    if(portraitMode){
      const intro=!!cameraShot;
      const poultry=!intro&&subjects[observe];
      const model=intro?figures.get(0):poultry?poultry:observe==='dog'?pup:observe==='sheep'?figures.get(selected):player;
      const subject=model??player;
      const ratio=width/Math.max(heightPx,1);
      const h=poultry?(observe==='goose'?.59:.39):subject===pup?.91:subject===player?1.23:1.06;
      const size=subject.g.scale.y;
      const reach=poultry?Math.max(2.8,1.95/ratio)*3.65/zoom:(intro?Math.max(7.8,4.9/ratio):Math.max(6.1,4.5/ratio)*3.65/zoom)*Math.max(.76,size);
      const azimuth=subject.g.rotation.y+cameraAngle+(poultry?.50:0);
      clearPortraitView(subject,azimuth,reach);
      if(poultry)clearPoultryView(poultry,azimuth);
      const elevation=intro?.22:.26;
      focus.copy(subject.g.position);
      if(poultry){
        focus.x+=.14*Math.sin(subject.g.rotation.y);
        focus.z+=.14*Math.cos(subject.g.rotation.y);
      }
      focus.y+=h*size-(intro?.39:0);
      portraitLens.aspect=ratio;
      portraitLens.near=Math.max(.08,reach-(poultry?.86:3.3));
      portraitLens.position.set(focus.x+Math.sin(azimuth)*reach,focus.y+reach*elevation,focus.z+Math.cos(azimuth)*reach);
      portraitLens.lookAt(focus);
      portraitLens.updateProjectionMatrix();
      scene.fog.near=reach+2;
      scene.fog.far=reach+look.far*.42;
      scene.fog.color.copy(skyHorizon).lerp(skyTop,.48);
      ring.visible=clue.visible=zoneRing.visible=targetRing.visible=false;
      for(const border of borders)border.visible=false;
    }
    shade.count=0;
    contact(player,.62,.54);contact(pup,.61,1.1);contact(wolf,.73,1.26);
    for(const model of figures.values())contact(model,1.03,1.24);
    for(const model of staffModels.values())contact(model,.62,.54);
    shade.instanceMatrix.needsUpdate=true;
    wildlife(game,t,sky,light.darkness,focus,portraitMode||book);
    weatherView.draw(sky,t,{x:book?x:focus.x,z:book?z:focus.z,near,firstPerson:book||portraitMode,camera,darkness:light.darkness});
    renderer.render(scene,book?firstPerson:portraitMode?portraitLens:camera);
  }
  function toScreen(x,z,y=1){
    projected.set(x,height(x,z)+y,z).project(camera);
    return {x:(projected.x+1)*width/2,y:(1-projected.y)*heightPx/2};
  }
  function viewFootprint(){
    if(!width||!heightPx||book||atCounter||cameraShot)return null;
    return mapCorners.map(([x,y])=>{
      ray.setFromCamera(pointer.set(x,y),camera);
      // Atlas corners can extend past the terrain and below the ground plane.
      const {origin,direction}=ray.ray;
      ray.ray.at(-origin.y/direction.y,projected);
      return {x:projected.x,z:projected.z};
    });
  }
  function pick(event,game,{groundOnly=false}={}){
    const rect=canvas.getBoundingClientRect();
    const px=event.clientX-rect.left,py=event.clientY-rect.top;
    if(!groundOnly){
      const characters=game.sheep.filter(s=>!s.missing)
        .map(s=>({hit:{sheep:s,x:s.x,z:s.z},height:.93,radius:Math.max(15,zoom*12)}));
      characters.push({hit:{player:true,x:game.player.x,z:game.player.z},height:1.2,radius:Math.max(11,zoom*9)});
      if(game.dogOwned)characters.push({hit:{dog:true,x:game.pup.x,z:game.pup.z},height:.74,radius:Math.max(16,zoom*11)});
      let closest=null,best=Infinity;
      for(const {hit,height,radius} of characters){
        const p=toScreen(hit.x,hit.z,height),distance=Math.hypot(px-p.x,py-p.y);
        if(distance<radius&&distance<best){closest=hit;best=distance;}
      }
      if(closest)return closest;
      const dogSign=toScreen(kennel.x,kennel.z,1.08);
      if(game.dogOwned&&Math.hypot(px-dogSign.x,py-dogSign.y)<Math.max(16,zoom*12))return {kennel:true,x:kennel.x,z:kennel.z};
      const store=toScreen(shop.x,shop.z,2.1);
      if(Math.hypot(px-store.x,py-store.y)<Math.max(17,zoom*13))return {shop:true,x:shop.door.x,z:shop.door.z};
      if(coopUnlocked(game)){
        const hatch=toScreen(coop.door.x,coop.door.z,.95);
        if(Math.hypot(px-hatch.x,py-hatch.y)<Math.max(16,zoom*11))return {coop:true,...coop.door};
      }
      if(duckYardUnlocked(game)){
        const hatch=toScreen(duckYard.door.x,duckYard.door.z,.95);
        if(Math.hypot(px-hatch.x,py-hatch.y)<Math.max(16,zoom*11))return {ducks:true,...duckYard.door};
      }
      if(gooseYardUnlocked(game)){
        const hatch=toScreen(gooseYard.door.x,gooseYard.door.z,.95);
        if(Math.hypot(px-hatch.x,py-hatch.y)<Math.max(16,zoom*11))return {geese:true,...gooseYard.door};
      }
      if(nurseryUnlocked(game)){
        const hatch=toScreen(nurserySite.door.x,nurserySite.door.z,.95);
        if(Math.hypot(px-hatch.x,py-hatch.y)<Math.max(16,zoom*11))return {nursery:true,...nurserySite.door};
      }
      const feature=Object.entries(facilities).find(([,f])=>{
        const p=toScreen(f.x,f.z,2.9);
        return Math.hypot(px-p.x,py-p.y)<Math.max(20,zoom*15);
      });
      if(feature)return {facility:feature[0],x:feature[1].x,z:feature[1].z};
    }
    pointer.set(px/width*2-1,1-py/heightPx*2);ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObject(top)[0];
    if(hit){
      const x=hit.point.x,z=hit.point.z;
      if(groundOnly)return {x,z};
      const well=ranchWaterPoints(game).find(point=>waterOpen(game,point)&&Math.abs(x-point.tankX)<1.65&&Math.abs(z-point.tankZ)<.85);
      const field=game.rank>=6&&farmPlots.find(plot=>landOpen(game,plot.land)&&(!plot.largeFarm||largeFarmBuilt(game))&&Math.abs(x-plot.x)<plot.halfX&&Math.abs(z-plot.z)<plot.halfZ);
      return {x,z,water:well?.id,field:field?.id};
    }
    return null;
  }
  function troughSiteClear(x,z){
    if(base.userData.trunks.some(tree=>Math.abs(x-tree.x)<1.72+tree.r&&Math.abs(z-tree.z)<1.28+tree.r))return false;
    const heights=[[-1.56,-.65],[1.56,-.65],[-1.56,.65],[1.56,.65]].map(([a,b])=>height(x+a,z+b));
    return Math.max(...heights)-Math.min(...heights)<.62;
  }
  function pan(dx,dy){
    if(!width||!heightPx||book||atCounter||cameraShot)return false;
    const anchor=pannedFocus??=focus.clone();
    const scale=(camera.right-camera.left)/width;
    // Project the screen drag onto the ground at the current camera tilt.
    const elevation=(camera.position.y-focus.y)/camera.position.distanceTo(focus);
    const across=dx*scale,forward=dy*scale/elevation;
    anchor.x=T.MathUtils.clamp(anchor.x-Math.cos(angle)*across-Math.sin(angle)*forward,
      mapBounds.center-mapBounds.halfWidth,mapBounds.center+mapBounds.halfWidth);
    anchor.z=T.MathUtils.clamp(anchor.z+Math.sin(angle)*across-Math.cos(angle)*forward,
      mapBounds.centerZ-mapBounds.halfDepth,mapBounds.centerZ+mapBounds.halfDepth);
    return true;
  }
  function capture(copy){
    const guides=[ring,targetRing,zoneRing,clue,...borders];
    const saved=guides.map(item=>item.visible);
    try{
      for(const item of guides)item.visible=false;
      // Copy synchronously before WebGL releases the drawing buffer.
      renderer.render(scene,portraitMode?portraitLens:camera);
      return copy();
    }finally{
      guides.forEach((item,i)=>item.visible=saved[i]);
    }
  }
  return {draw,pick,toScreen,viewFootprint,troughSiteClear,capture,
    book:on=>{if(book!==on)bookImage='';book=on;},
    shopCounter:on=>{
      if(on&&!atCounter)shopGreetsAt=matchMedia('(prefers-reduced-motion: reduce)').matches?Infinity:0;
      atCounter=on;
    },
    counterHotspot:()=>counterView?.hotspot(),
    turn:a=>angle+=a,
    pan,isPanned:()=>pannedFocus!==null,
    cinematic:shot=>{cameraShot=shot;shotTime=0;snapFocus=true;},
    zoom:d=>zoom=Math.min(observe?4.35:2.35,Math.max(.72,zoom+d)),
    previewEnclosure:stage=>{previewStage=stage;},
    inspectPlace:place=>{pannedFocus=null;inspection=place;observe='place';near=true;atlas=false;snapFocus=true;zoom=2.25;angle=.34;},
    view:mode=>{snapFocus=!!pannedFocus||mode!=='ranch';pannedFocus=null;inspection=null;observe=subjects[mode]||['sheep','dog','player'].includes(mode)?mode:'';near=mode==='follow'||!!observe;atlas=mode==='atlas';zoom=observe?3.65:near?1.65:1;angle=observe?.18:.34;}};
}
