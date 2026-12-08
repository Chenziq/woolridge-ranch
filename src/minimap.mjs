import {gooseAlert,gooseYard} from './geese.mjs?v=0.6.6';
import {grazingPlots,hasGrass,landLimits,landOpen,lands,mapBounds,pastureOpen,projectDone,river,terrainPoint,waterOpen,ranchWaterPoints,waterSearchDistance,dogWatching,nightPatrolPoint} from './game.mjs?v=0.6.7';
import {farmPlots,shop} from './farming.mjs?v=0.6.6';
import {penBounds} from './enclosure.mjs';
import {workersPresent} from './workers.mjs?v=0.6.6';

const minX=mapBounds.center-mapBounds.halfWidth-1;
const maxX=mapBounds.center+mapBounds.halfWidth+1;
const minZ=mapBounds.centerZ-mapBounds.halfDepth-1;
const maxZ=mapBounds.centerZ+mapBounds.halfDepth+1;
const floorColors=['#aad098','#a5c182','#c6ba83','#d0dac8'];
const groundColors={flower:'#b3c58f',ridge:'#bec99b',pines:'#90b194'};
const parcels=[
  {id:'flower',left:minX,right:landLimits.west,top:minZ,bottom:landLimits.south},
  {id:'ridge',left:landLimits.east,right:maxX,top:minZ,bottom:landLimits.south},
  {id:'pines',left:minX,right:maxX,top:landLimits.south,bottom:maxZ},
];
const outline=[];
for(let i=0;i<40;i++)outline.push(terrainPoint(-1+i*.05,-1));
for(let i=0;i<40;i++)outline.push(terrainPoint(1,-1+i*.05));
for(let i=0;i<40;i++)outline.push(terrainPoint(1-i*.05,1));
for(let i=0;i<40;i++)outline.push(terrainPoint(-1,1-i*.05));
function lockMark(ctx,x,y,size){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#f4ead1';
  ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#5c5138';ctx.lineWidth=1.05;
  ctx.beginPath();ctx.arc(0,-.7,size*.27,Math.PI,0);ctx.stroke();
  ctx.beginPath();ctx.roundRect(-size*.41,-.75,size*.82,size*.60,1);ctx.stroke();
  ctx.restore();
}
function waterMark(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(0,-5.2);ctx.bezierCurveTo(1.2,-3.1,4.5,-.2,4.1,2.3);
  ctx.bezierCurveTo(3.3,6,-3.3,6,-4.1,2.3);ctx.bezierCurveTo(-4.5,-.2,-1.2,-3.1,0,-5.2);
  ctx.closePath();ctx.fillStyle='#237678';ctx.fill();ctx.strokeStyle='#ecfbf4';ctx.lineWidth=1;ctx.stroke();
  ctx.restore();
}
function shopMark(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#825640';ctx.strokeStyle='#fff3d9';ctx.lineWidth=.9;
  ctx.beginPath();ctx.moveTo(-5.4,-1.1);ctx.lineTo(0,-5.3);ctx.lineTo(5.4,-1.1);
  ctx.lineTo(4.3,-1.1);ctx.lineTo(4.3,4.3);ctx.lineTo(-4.3,4.3);ctx.lineTo(-4.3,-1.1);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function patrolLine(ctx,from,to){
  ctx.save();
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
  ctx.lineCap='round';ctx.strokeStyle='#f1faff';ctx.lineWidth=3.4;ctx.stroke();
  ctx.lineCap='butt';ctx.setLineDash([2.3,1.55]);ctx.strokeStyle='#22588a';ctx.lineWidth=2.3;ctx.stroke();
  ctx.restore();
}
function watchDogMark(ctx,{x,y}){
  ctx.save();
  ctx.beginPath();ctx.arc(x,y,3.45,0,Math.PI*2);
  ctx.fillStyle='#22588a';ctx.fill();
  ctx.strokeStyle='#f1faff';ctx.lineWidth=1.25;ctx.stroke();
  ctx.restore();
}
function wolfMark(ctx,{x,y}){
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();ctx.moveTo(0,-6.7);ctx.lineTo(6.7,0);ctx.lineTo(0,6.7);ctx.lineTo(-6.7,0);ctx.closePath();
  ctx.fillStyle='#a02836';ctx.fill();
  ctx.strokeStyle='#fff7e7';ctx.lineWidth=1.25;ctx.lineJoin='round';ctx.stroke();
  ctx.fillStyle='#fff7e7';ctx.fillRect(-.7,-3.2,1.4,3.5);ctx.fillRect(-.7,1.2,1.4,1.4);
  ctx.restore();
}
function sheepMarks(ctx,sheep,selected,px,pz){
  const groups=[];
  for(const animal of sheep){
    if(animal.missing)continue;
    const x=px(animal.x),y=pz(animal.z);
    const group=groups.find(dot=>Math.hypot(dot.x-x,dot.y-y)<5);
    if(group){
      group.count++;
      group.x+=(x-group.x)/group.count;
      group.y+=(y-group.y)/group.count;
      group.selected ||= animal.id===selected;
    }else groups.push({x,y,count:1,selected:animal.id===selected});
  }
  for(const dot of groups){
    const r=dot.count>1?5.5:3.15;
    ctx.fillStyle=dot.selected?'#ffe7a3':'#fffdf2';ctx.strokeStyle='#4a463d';ctx.lineWidth=.95;
    ctx.beginPath();ctx.arc(dot.x,dot.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(dot.count>1){
      ctx.fillStyle='#3b4534';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(String(dot.count),dot.x,dot.y+.35);
    }
  }
}
function drawViewport(ctx,corners,project){
  // Keep the visible portion outlined even when the camera includes the entire ranch.
  let polygon=corners;
  for(const [axis,edge,sign] of [['x',minX,1],['x',maxX,-1],['z',minZ,1],['z',maxZ,-1]]){
    if(!polygon.length)return;
    const clipped=[];
    let previous=polygon.at(-1);
    for(const point of polygon){
      const inside=(point[axis]-edge)*sign>=0;
      if(inside!==((previous[axis]-edge)*sign>=0)){
        const ratio=(edge-previous[axis])/(point[axis]-previous[axis]);
        clipped.push({x:previous.x+(point.x-previous.x)*ratio,z:previous.z+(point.z-previous.z)*ratio});
      }
      if(inside)clipped.push(point);
      previous=point;
    }
    polygon=clipped;
  }
  if(polygon.length<3)return;
  ctx.save();
  ctx.beginPath();
  for(const [i,point] of polygon.entries()){
    const {x,y}=project(point.x,point.z);
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fillStyle='#fffcdf35';ctx.fill();
  ctx.lineJoin='round';
  ctx.strokeStyle='#fffbed';ctx.lineWidth=3.4;ctx.stroke();
  ctx.strokeStyle='#294a3f';ctx.lineWidth=1.35;ctx.stroke();
  ctx.restore();
}
export function createMinimap(canvas,{large=false,viewport}={}){
  const ctx=canvas.getContext('2d');
  const background=document.createElement('canvas');
  const base=background.getContext('2d');
  if(!ctx||!base)return null;
  let key='',lastDraw=-Infinity,accessible='',project=null,unproject=null;
  function draw(game,selected,now,force=false,links=[],placement=null,layer='all'){
    if(canvas.closest('[hidden]')||(!force&&now-lastDraw<75))return;
    lastDraw=now;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const scale=Math.min((width-9)/(maxX-minX),(height-8)/(maxZ-minZ));
    const px=x=>(width-(maxX-minX)*scale)/2+(x-minX)*scale;
    const pz=z=>(height-(maxZ-minZ)*scale)/2+(z-minZ)*scale;
    project=(x,z)=>({x:px(x),y:pz(z)});
    unproject=(x,y)=>({x:minX+(x-px(minX))/scale,z:minZ+(y-pz(minZ))/scale});
    const dpr=Math.min(2,devicePixelRatio||1);
    const nextKey=[width,height,dpr,layer,game.season,game.pasture,game.projects.bridge,game.projects.trough,game.builtTroughs?.length||0,game.rank>=6,game.enclosure.stage,Boolean(game.largeFarm?.built),
      ...farmPlots.map(p=>Boolean(game.farm.fields[p.id])),
      ...lands.map(land=>Number(landOpen(game,land.id))),
      ...grazingPlots.map((_,i)=>pastureOpen(game,i)?1+Number(hasGrass(game,i)):0)].join(':');
    if(nextKey!==key){
      key=nextKey;
      background.width=canvas.width=Math.round(width*dpr);
      background.height=canvas.height=Math.round(height*dpr);
      base.setTransform(dpr,0,0,dpr,0,0);
      base.fillStyle='#ede7cf';base.fillRect(0,0,width,height);
      base.save();
      base.beginPath();
      outline.forEach(([x,z],i)=>i===0?base.moveTo(px(x),pz(z)):base.lineTo(px(x),pz(z)));
      base.closePath();
      base.strokeStyle='#817d5d';base.lineWidth=1.15;base.stroke();
      base.clip();
      base.fillStyle=floorColors[game.season];base.fillRect(0,0,width,height);
      for(const parcel of parcels){
        const x=px(parcel.left),y=pz(parcel.top),w=px(parcel.right)-x,h=pz(parcel.bottom)-y;
        const open=landOpen(game,parcel.id);
        base.globalAlpha=open?.56:1;
        base.fillStyle=open?groundColors[parcel.id]:'#d8d3b6';
        base.fillRect(x,y,w,h);base.globalAlpha=1;
        if(open)continue;
        base.save();
        base.beginPath();base.rect(x,y,w,h);base.clip();
        base.strokeStyle='#aaa48b';base.lineWidth=.7;
        base.beginPath();
        for(let d=-h;d<w;d+=6){base.moveTo(x+d,y+h);base.lineTo(x+d+h,y);}
        base.stroke();base.restore();
        base.strokeStyle='#8f8b6e';base.lineWidth=.7;base.setLineDash([2,2]);base.strokeRect(x,y,w,h);base.setLineDash([]);
      }
      base.beginPath();
      for(let i=0;i<=80;i++){
        const z=minZ+(maxZ-minZ)*i/80;
        if(i===0)base.moveTo(px(river(z)),pz(z));else base.lineTo(px(river(z)),pz(z));
      }
      base.strokeStyle='#6fabad';base.lineWidth=Math.max(2.2,3.95*scale);base.stroke();
      base.fillStyle='#9b7453';
      const bridges=[4.4];
      if(projectDone(game,'bridge'))bridges.push(-8.5);
      if(landOpen(game,'pines'))bridges.push(32.4);
      for(const z of bridges)base.fillRect(px(river(z))-3.6,pz(z)-1.25,7.2,2.5);
      base.strokeStyle='#877550';base.lineWidth=1;
      const pen=penBounds(game);
      base.strokeRect(px(pen.left),pz(pen.back),(pen.right-pen.left)*scale,(pen.front-pen.back)*scale);
      if(layer!=='pasture')shopMark(base,px(shop.x),pz(shop.z));
      if(layer!=='pasture'&&game.rank>=6)for(const plot of farmPlots){
        if(!landOpen(game,plot.land)||plot.largeFarm&&!game.largeFarm?.built)continue;
        const x=px(plot.x),y=pz(plot.z),w=Math.max(5,plot.halfX*scale*2);
        base.fillStyle=game.farm.fields[plot.id]?'#a36d47':'#baaa71';
        base.fillRect(x-w/2,y-2.1,w,4.2);
        base.strokeStyle='#f5e7b9';base.lineWidth=.8;base.strokeRect(x-w/2,y-2.1,w,4.2);
      }
      grazingPlots.forEach((field,i)=>{
        if(layer==='business'||!pastureOpen(game,i))return;
        base.beginPath();
        base.ellipse(px(field.x),pz(field.z),Math.max(3.5,field.rx*scale),Math.max(3.2,field.rz*scale),0,0,Math.PI*2);
        base.fillStyle=hasGrass(game,i)?'#668d55':'#b39a66';base.fill();base.strokeStyle='#eff1c4';base.lineWidth=.8;base.stroke();
      });
      if(layer!=='business')for(const point of ranchWaterPoints(game))if(waterOpen(game,point))waterMark(base,px(point.tankX),pz(point.tankZ));
      for(const parcel of parcels)if(!landOpen(game,parcel.id)){
        lockMark(base,px((parcel.left+parcel.right)/2),pz((parcel.top+parcel.bottom)/2),large?8.8:5.8);
      }
      base.restore();
      base.fillStyle='#625b46';base.font=large?'bold 11px sans-serif':'bold 8px sans-serif';base.textAlign='left';base.textBaseline='top';
      base.fillText('北',5,4);
    }
    const wolf=!large&&game.event?.type==='wolf'?game.event:null;
    const watching=!large&&game.dogOwned&&dogWatching(game);
    const patrol=watching&&game.nightWatch?.patrol;
    const gooseWarning=gooseAlert(game);
    const corners=viewport?.();
    const description=(large?'北向牧场大地图':'北向牧场小地图')+'，标出牧羊人、羊群、草场、水槽、商店、农田、工人和未解锁区域'+
      (gooseWarning?'，黄色圆环是林缘鹅苑的鹅鸣提醒':'')+
      (corners?'，深绿描边表示当前镜头视野':'')+
      (game.sheep.some(animal=>animal.missing)?'，有羊待寻找':'')+(wolf?'，红色菱形标出狼的位置':'')+
      (patrol?'，蓝色虚线标出麦芽沿圈门的巡逻路线':watching?'，蓝色圆点标出警戒中的麦芽':'');
    if(description!==accessible){accessible=description;canvas.setAttribute('aria-label',description);}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.drawImage(background,0,0,width,height);
    if(corners)drawViewport(ctx,corners,project);
    if(placement){
      const x=px(placement.x),y=pz(placement.z);
      ctx.strokeStyle=placement.error?'#a14e36':'#226c70';ctx.lineWidth=1.75;
      ctx.beginPath();
      if(placement.error){ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6);ctx.moveTo(x+6,y-6);ctx.lineTo(x-6,y+6);}
      else{
        ctx.arc(x,pz(placement.approachZ),waterSearchDistance*scale,0,Math.PI*2);
        ctx.fillStyle='#5da9b04a';ctx.fill();ctx.setLineDash([5,3]);
      }
      ctx.stroke();ctx.setLineDash([]);
      if(!placement.error)waterMark(ctx,x,y);
    }
    if(links.length){
      ctx.beginPath();
      for(const {from,to} of links){ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);}
      ctx.strokeStyle='#f9f5e4';ctx.lineWidth=2;ctx.stroke();
      ctx.strokeStyle='#566750';ctx.lineWidth=.8;ctx.stroke();
    }
    sheepMarks(ctx,game.sheep,selected,px,pz);
    for(const worker of layer==='pasture'?[]:workersPresent(game)){
      const x=px(worker.x),y=pz(worker.z);
      ctx.beginPath();ctx.moveTo(x,y-3.9);ctx.lineTo(x+3.5,y);ctx.lineTo(x,y+3.9);ctx.lineTo(x-3.5,y);ctx.closePath();
      ctx.fillStyle=worker.role==='pasture'?'#526f91':'#a26348';ctx.fill();
      ctx.strokeStyle='#fff9e2';ctx.lineWidth=.85;ctx.stroke();
    }
    ctx.save();ctx.translate(px(game.player.x),pz(game.player.z));ctx.rotate(Math.PI-game.player.heading);
    ctx.beginPath();
    ctx.moveTo(0,-5.8);ctx.lineTo(4.1,4.3);ctx.lineTo(0,2.9);ctx.lineTo(-4.1,4.3);ctx.closePath();
    ctx.fillStyle='#b34e32';ctx.fill();ctx.strokeStyle='#fff8e5';ctx.lineWidth=1;ctx.stroke();
    ctx.restore();
    if(patrol){
      const from=nightPatrolPoint(game,0),to=nightPatrolPoint(game,1);
      patrolLine(ctx,project(from.x,from.z),project(to.x,to.z));
    }
    if(watching)watchDogMark(ctx,project(game.pup.x,game.pup.z));
    if(wolf)wolfMark(ctx,project(wolf.x,wolf.z));
    if(gooseWarning){
      ctx.save();
      ctx.beginPath();ctx.arc(px(gooseYard.door.x),pz(gooseYard.door.z),large?8:5.6,0,Math.PI*2);
      ctx.fillStyle='#efc56b85';ctx.strokeStyle='#885727';ctx.lineWidth=1.2;ctx.fill();ctx.stroke();
      ctx.restore();
    }
  }
  return {draw,project:(x,z)=>project?.(x,z),unproject:(x,y)=>unproject?.(x,y)};
}
