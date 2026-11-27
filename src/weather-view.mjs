import * as T from './vendor/three.module.js';

const looks={
  sun:{top:'#e9ece1',horizon:'#f7eed7',ambient:'#fff1d5',key:'#ffe5b3',cloud:'#fff6df',wind:.23,cover:4,near:39,far:135},
  cloud:{top:'#c5d4d9',horizon:'#e8e9dc',ambient:'#edf2f5',key:'#eff4ff',cloud:'#d7e1e7',wind:.52,cover:8,near:38,far:112},
  rain:{top:'#8faab1',horizon:'#c8d6ce',ambient:'#deedf6',key:'#baccda',cloud:'#a1aeb6',wind:1,cover:9,near:20,far:84},
  snow:{top:'#ccdbe5',horizon:'#eff0e8',ambient:'#e7f0fc',key:'#d9e7f5',cloud:'#e2e9f3',wind:.64,cover:7,near:22,far:95},
};
export const weatherLook=weather=>looks[weather]||looks.sun;
function seeded(seed){
  let value=seed;
  return ()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296);
}
const bindPositions=(data,geo=new T.BufferGeometry())=>{
  const pos=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  return {geo,pos};
};
const cloudLayout=[
  [-.77,-.65,19.5,1.08],[-.26,-.81,23,1.14],[.44,-.63,20,.98],[.86,-.54,17.5,.68],
  [-.56,-.30,17.5,.92],[.06,-.37,21,1.34],[.63,-.23,17,.95],[-.89,-.07,16.8,1.02],[.39,-.99,21,1.28],
];
const cloudPuffs=[
  [-3.78,.13,.2,2.9,1.25,1.78],[-1.90,.66,-.23,2.8,1.96,2.17],[.14,1.0,-.32,3.12,2.37,2.42],
  [2.59,.38,.10,2.86,1.69,2.13],[4.29,-.19,.22,1.92,1.03,1.41],[0,-.22,.41,4.17,1.13,1.75],
];
function flakeTexture(){
  const surface=document.createElement('canvas');surface.width=32;surface.height=32;
  const ctx=surface.getContext('2d'),gradient=ctx.createRadialGradient(16,16,2,16,16,14);
  gradient.addColorStop(0,'rgba(255,255,255,1)');
  gradient.addColorStop(.52,'rgba(255,255,255,.95)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  return new T.CanvasTexture(surface);
}
function sunTexture(){
  const surface=document.createElement('canvas');surface.width=surface.height=128;
  const ctx=surface.getContext('2d'),light=ctx.createRadialGradient(64,64,0,64,64,63);
  light.addColorStop(0,'rgba(255,247,174,.92)');
  light.addColorStop(.33,'rgba(255,223,132,.55)');
  light.addColorStop(.63,'rgba(255,226,150,.19)');
  light.addColorStop(1,'rgba(255,232,167,0)');
  ctx.fillStyle=light;ctx.fillRect(0,0,128,128);
  ctx.fillStyle='#fff1ad';ctx.beginPath();ctx.arc(64,64,20,0,Math.PI*2);ctx.fill();
  const texture=new T.CanvasTexture(surface);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function moonTexture(){
  const surface=document.createElement('canvas');surface.width=surface.height=128;
  const ctx=surface.getContext('2d'),glow=ctx.createRadialGradient(64,64,18,64,64,62);
  glow.addColorStop(0,'rgba(230,237,255,.72)');
  glow.addColorStop(.58,'rgba(187,214,255,.18)');
  glow.addColorStop(1,'rgba(187,214,255,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
  ctx.fillStyle='#e8eeff';ctx.beginPath();ctx.arc(64,64,23,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#bfccea';
  for(const [x,y,r] of [[58,57,5],[70,69,4],[55,72,3],[74,55,2]]){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  const texture=new T.CanvasTexture(surface);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
export function createWeatherView(scene,height,river){
  const random=seeded(6761);
  const cloudTone=new T.MeshStandardMaterial({color:'#fff6df',roughness:1,fog:false});
  const clouds=new T.InstancedMesh(new T.SphereGeometry(1,15,9),cloudTone,cloudLayout.length*cloudPuffs.length);
  clouds.frustumCulled=false;scene.add(clouds);
  const sun=new T.Sprite(new T.SpriteMaterial({map:sunTexture(),transparent:true,depthWrite:false,fog:false,toneMapped:false}));
  sun.frustumCulled=false;scene.add(sun);
  const moon=new T.Sprite(new T.SpriteMaterial({map:moonTexture(),transparent:true,depthWrite:false,fog:false,toneMapped:false}));
  moon.frustumCulled=false;scene.add(moon);
  const starRandom=seeded(8417);
  const starLayout=Array.from({length:34},()=>[starRandom()*.94-.47,.18+starRandom()*.30]);
  const starData=new Float32Array(starLayout.length*3);
  const {geo:starGeometry,pos:starPositions}=bindPositions(starData);
  const stars=new T.Points(starGeometry,new T.PointsMaterial({color:'#e5edff',size:2, sizeAttenuation:false,
    transparent:true,depthWrite:false,fog:false,toneMapped:false}));
  stars.frustumCulled=false;scene.add(stars);
  const drops=Array.from({length:1190},()=>[random()-.5,random()-.5,random(),random()]);
  const rainData=new Float32Array(drops.length*6);
  const {geo:rainGeometry,pos:rainPositions}=bindPositions(rainData);
  const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:'#d7eef8',transparent:true,opacity:.81,depthWrite:false}));
  rain.frustumCulled=false;rain.renderOrder=3;scene.add(rain);
  const snowData=new Float32Array(690*3);
  const {geo:snowGeometry,pos:snowPositions}=bindPositions(snowData);
  const snow=new T.Points(snowGeometry,new T.PointsMaterial({size:.31,color:'#fffef6',map:flakeTexture(),transparent:true,opacity:.92,depthWrite:false}));
  snow.frustumCulled=false;snow.renderOrder=3;scene.add(snow);
  const splashTone=new T.MeshBasicMaterial({color:'#c1e4e3',transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide});
  const splashes=new T.InstancedMesh(new T.RingGeometry(.76,1,15).rotateX(-Math.PI/2),splashTone,90);
  splashes.frustumCulled=false;scene.add(splashes);
  const temp=new T.Object3D();
  const cloudCenter=new T.Vector3();
  const starCenter=new T.Vector3(),nightCloud=new T.Color('#707faa');
  const snowCap=new T.Color('#f0f5f4');
  let mode='';
  function activate(weather){
    mode=weather;
    const look=weatherLook(weather);
    cloudTone.color.set(look.cloud);
    rain.visible=mode==='rain';
    snow.visible=mode==='snow';
    splashes.visible=rain.visible;
    clouds.count=look.cover*cloudPuffs.length;
  }
  function draw(weather,t,{x,z,near,firstPerson,camera,darkness=0}){
    if(mode!==weather)activate(weather);
    const look=weatherLook(weather);
    const isClose=near||firstPerson;
    const screenWidth=camera.right-camera.left,screenHeight=camera.top-camera.bottom;
    if(!firstPerson)camera.updateMatrixWorld();
    cloudTone.color.set(look.cloud).lerp(nightCloud,darkness*.74);
    sun.visible=mode==='sun'&&!firstPerson&&darkness<.62;
    if(sun.visible){
      sun.material.opacity=1-darkness/.62;
      sun.position.set(screenWidth*.165,screenHeight*.446,-230).applyMatrix4(camera.matrixWorld);
      sun.scale.setScalar(screenHeight*.16);
    }
    moon.visible=mode==='sun'&&!firstPerson&&darkness>.14;
    stars.visible=mode==='sun'&&!firstPerson&&darkness>.28;
    if(moon.visible){
      moon.material.opacity=darkness;
      moon.position.set(screenWidth*.08,screenHeight*.35,-229).applyMatrix4(camera.matrixWorld);
      moon.scale.setScalar(screenHeight*.16);
    }
    if(stars.visible){
      stars.material.opacity=darkness-.28;
      for(const [i,[a,b]] of starLayout.entries()){
        starCenter.set(a*screenWidth,b*screenHeight,-236).applyMatrix4(camera.matrixWorld);
        starCenter.toArray(starData,i*3);
      }
      starPositions.needsUpdate=true;
    }
    const range=firstPerson?49:near?55:134;
    const spread=isClose?33:65;
    for(let i=0;i<look.cover;i++){
      const [dx,dz,alt,baseSize]=cloudLayout[i];
      const drift=(dx+1.32+t*(.93+look.wind*1.65)*(1+i*.032)/spread)%2.64-1.32;
      const size=baseSize*(firstPerson?.79:screenHeight/89)*(mode==='sun'?.82:mode==='rain'?1.19:1);
      if(firstPerson){
        cloudCenter.set(x+drift*spread,alt-2.5,z+dz*spread+Math.sin(t*.072+i)*1.3);
      }else{
        const skyBand=.62-dz*.32+Math.sin(t*.072+i)*.019;
        cloudCenter.set(drift*screenWidth*.5,skyBand*screenHeight*.5,-168-i*1.25).applyMatrix4(camera.matrixWorld);
      }
      for(let j=0;j<cloudPuffs.length;j++){
        const [px,py,pz,sx,sy,sz]=cloudPuffs[j];
        temp.position.set(cloudCenter.x+px*size,cloudCenter.y+py*size,cloudCenter.z+pz*size);
        temp.scale.set(sx*size,sy*size,sz*size);temp.updateMatrix();
        clouds.setMatrixAt(i*cloudPuffs.length+j,temp.matrix);
      }
    }
    clouds.instanceMatrix.needsUpdate=true;
    if(mode==='rain'){
      rain.material.opacity=.81+darkness*.13;
      for(let i=0;i<drops.length;i++){
        const [dx,dz,seed,variation]=drops[i],phase=(t*(.72+variation*.61)+seed)%1;
        const cx=x+dx*range+phase*3.8,cz=z+dz*range+phase*1.76;
        const floor=height(cx,cz);
        const y=floor+(1-phase)*19,fall=1.24+variation*1.78,index=i*6;
        rainData[index]=cx;rainData[index+1]=y;rainData[index+2]=cz;
        rainData[index+3]=cx-.34-variation*.27;rainData[index+4]=y+fall;rainData[index+5]=cz-.29;
      }
      rainPositions.needsUpdate=true;
      for(let i=0;i<splashes.count;i++){
        const [dx,dz,seed]=drops[i];
        const phase=(t*1.52+seed)%1,dist=phase*(.68+seed*.24);
        const cz=z+dz*(isClose?31:76);
        const onWater=i%2===0;
        const cx=onWater?river(cz)+dx*2.84:x+dx*(isClose?34:87);
        temp.position.set(cx,onWater?-.052:height(cx,cz)+.052,cz);
        temp.scale.set(dist,1,dist*.83);temp.updateMatrix();splashes.setMatrixAt(i,temp.matrix);
      }
      splashes.instanceMatrix.needsUpdate=true;
    }
    if(mode==='snow'){
      for(let j=0;j<snowData.length;j+=3){
        const [dx,dz,seed,variation]=drops[j/3],phase=(t*(.125+variation*.06)+seed)%1;
        const cx=x+dx*range+Math.sin(t*(.78+variation)+seed*17)*1.45+phase*3;
        const cz=z+dz*range+Math.cos(t*.91+seed*11.2)*1.11;
        snowData[j]=cx;snowData[j+1]=height(cx,cz)+(1-phase)*17;snowData[j+2]=cz;
      }
      snow.material.size=firstPerson?.26:near?5.25:4.4;
      snow.material.color.copy(snowCap);
      snowPositions.needsUpdate=true;
    }
  }
  return {draw};
}
