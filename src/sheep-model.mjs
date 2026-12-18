import {hasModel,rig} from './model-library.mjs?v=0.7.1';
import * as T from './vendor/three.module.js';
import {matte,organic} from './clay-parts.mjs';
import {bakeClay,seam} from './clay-trim.mjs';
import {sheepScale} from './sheep-body.mjs';

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const tuft=new T.SphereGeometry(1,15,11);
const points=tuft.attributes.position;
for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
  const noise=1+.041*Math.sin(x*8.2+y*5.7+z*6.3)+.025*Math.cos(z*10.5-y*7.3)+.018*Math.sin(x*13-z*11);
  points.setXYZ(i,x*noise,y*noise,z*noise);
}
tuft.computeVertexNormals();
const hornCurl=new T.CatmullRomCurve3(Array.from({length:23},(_,i)=>{
  const t=i/22,angle=t*tau*1.14,rad=.91*(1-t)+.08;
  return new T.Vector3(Math.cos(angle)*rad,Math.sin(angle)*rad,.07+Math.sin(t*Math.PI)*.14);
}));
const curlGeometry=new T.TubeGeometry(hornCurl,22,.101,6,false);
const hoofShape=new T.SphereGeometry(1,15,11);

const woolColors=['#fff1cf','#f1b797','#a49e98','#f7d38e'];
const faceColors=['#8c6250','#965949','#544443','#976548'];
const hoof=matte('#332e2a');
const nostril=matte('#302420');
const mouth=matte('#45302a');
const innerEar=matte('#f9a383');
const eyeRim=matte('#3c3029');
const iris=matte('#59413a',{roughness:.47});
const pupil=matte('#201c1c',{roughness:.3});
const reflection=matte('#fff8ea',{emissive:'#f8e6c8',emissiveIntensity:.32});
const outline=matte('#f78880');
const cloudMat=matte('#ffffff');

const vermilion=matte('#dc4031'),trim=matte('#ff6d4c'),shadowRed=matte('#a72924');
const gold=matte('#ffba38',{metalness:.26,roughness:.38});
const bellMetal=new T.LatheGeometry([
  [.008,.082],[.047,.072],[.066,.048],[.096,-.046],[.112,-.059],[.112,-.075],
  [.094,-.081],[.089,-.059],[.043,.036],[.008,.042],
].map(([x,y])=>new T.Vector2(x,y)),20);
const heartShape=new T.Shape();
heartShape.moveTo(0,-.16);
heartShape.bezierCurveTo(-.23,.01,-.20,.16,-.095,.16);
heartShape.bezierCurveTo(-.03,.16,0,.1,0,.09);
heartShape.bezierCurveTo(0,.1,.03,.16,.095,.16);
heartShape.bezierCurveTo(.20,.16,.23,.01,0,-.16);
const heartGeo=new T.ExtrudeGeometry(heartShape,{depth:.045,bevelSize:.024,bevelThickness:.024,bevelSegments:3,curveSegments:6}).center();
const heartMat=matte('#f54958',{emissive:'#ff2439',emissiveIntensity:.5});

function makeScarf(body){
  const scarf=new T.Group();body.add(scarf);
  scarf.position.set(0,1.12,.76);
  const band=new T.TorusGeometry(.39,.082,9,36);
  for(const i of [0,1]){
    const loop=organic(scarf,i?vermilion:shadowRed,0,i*.068-.05,0,1.17,.91,.94,{geometry:band});
    loop.rotation.x=1.90;loop.rotation.z=i*.16;
  }
  organic(scarf,vermilion,-.47,.06,-.03,.146,.138,.122);
  const tie=new T.Group();tie.position.set(-.49,.07,-.03);scarf.add(tie);
  for(const i of [0,1]){
    const path=[[0,0,0],[-.17,.03+i*.07,-.09],[-.39,-.05+i*.2,-.24],[-.56-i*.06,-.04+i*.31,-.40]];
    const strand=seam(tie,vermilion,path,.086);
    strand.scale.y=1.24;
    seam(tie,trim,path.map(([x,y,z])=>[x,y*1.24+.05,z+.06]),.012);
    const [x,y,z]=path.at(-1);
    for(let j=-1;j<2;j++)organic(tie,vermilion,x-.056,y*1.24+j*.046,z-.045,.095,.022,.024).rotation.y=-.59;
  }
  bakeClay(scarf,'scarf');
  bakeClay(tie,'tie');
  const bell=new T.Group();scarf.add(bell);bell.position.set(0,-.18,.427);
  organic(bell,gold,0,.005,0,.038,.061,.037);
  organic(bell,gold,0,-.10,.022,1,1,1,{geometry:bellMetal});
  organic(bell,gold,0,-.187,.025,.037,.037,.037);
  return {tie,bell};
}

function attachCurl(group,material,point,size,angle=0){
  const mesh=organic(group,material,...point,size,size,size,{geometry:curlGeometry,shadow:false});
  mesh.rotation.z=angle;
  return mesh;
}
function variations(id){
  let n=id*93+718;
  return ()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296;
}
function makeFleece(fleece,base,id){
  const random=variations(id);
  const lumps=new T.InstancedMesh(tuft,cloudMat,28);
  lumps.castShadow=true;lumps.receiveShadow=true;fleece.add(lumps);
  const guide=new T.Object3D(),tone=new T.Color();
  for(let i=0;i<28;i++){
    const y=1-2*(i+.4)/28,angle=i*2.399963+id*.77,horizon=Math.sqrt(1-y*y);
    const size=.245+random()*.085+Math.max(0,y)*.059;
    const x=Math.cos(angle)*horizon*.57,z=Math.sin(angle)*horizon*.80;
    guide.position.set(x,y*.405,z);
    guide.rotation.set(random()*1.5,angle,random()-.5);
    guide.scale.set(size*(1.01+random()*.19),size*(1.02+random()*.14),size*(1.08+random()*.16));
    guide.updateMatrix();
    lumps.setMatrixAt(i,guide.matrix);
    tone.copy(base).multiplyScalar(.86+random()*.21+y*.039);
    lumps.setColorAt(i,tone);
  }
  lumps.computeBoundingSphere();
}
function makeFace(neck,face,soft,wool,curlMat,coat){
  const head=new T.Group();
  head.position.set(0,.15,.14);neck.add(head);
  organic(head,wool,0,.05,.068,.452,.427,.342,{geometry:tuft});
  organic(head,face,0,-.012,.195,.409,.382,.367);
  organic(head,soft,0,-.106,.411,.244,.191,.162);
  const lower=new T.Group();
  lower.position.set(0,-.15,.31);head.add(lower);
  organic(lower,soft,0,-.04,.123,.168,.110,.102);
  organic(lower,mouth,0,-.011,.222,.092,.022,.025,{shadow:false});
  bakeClay(lower,'chin'+coat);
  const ears=[],eyes=[];
  for(const side of [-1,1]){
    const ear=new T.Group();ear.position.set(side*.364,.092,.112);head.add(ear);
    organic(ear,face,side*.18,0,.012,.25,.132,.111);
    organic(ear,innerEar,side*.215,-.009,.09,.18,.086,.04,{shadow:false});
    bakeClay(ear,'ear'+coat+':'+side);
    ears.push({side,ear});
    organic(head,nostril,side*.032,-.024,.569,.046,.019,.025,{shadow:false}).rotation.z=side*.44;
    seam(head,mouth,[[0,-.104,.576],[side*.032,-.129,.575],[side*.081,-.12,.566],[side*.105,-.091,.558]],.012);
    const eye=new T.Group();eye.position.set(side*.23,.05,.479);eye.rotation.y=side*.48;
    head.add(eye);
    organic(eye,eyeRim,0,0,0,.081,.088,.052,{shadow:false});
    organic(eye,iris,0,.003,.037,.071,.076,.038,{shadow:false});
    organic(eye,pupil,0,-.002,.06,.061,.065,.024,{shadow:false});
    organic(eye,reflection,-.022,.026,.082,.021,.023,.010,{shadow:false});
    organic(eye,reflection,.026,-.022,.081,.009,.010,.007,{shadow:false});
    bakeClay(eye,'sheep-eye');
    eyes.push(eye);
    const blush=organic(head,outline,side*.297,-.077,.429,.08,.063,.026,{shadow:false});
    blush.rotation.y=side*.76;
  }
  seam(head,mouth,[[0,-.019,.574],[.003,-.061,.577],[0,-.106,.578]],.012);
  for(const [x,y,z,r] of [[0,.35,.14,.237],[-.226,.246,.245,.177],[.229,.242,.24,.168],[-.113,.319,.35,.162],[.11,.291,.38,.168],[-.341,.159,.18,.116],[.334,.164,.17,.119],[-.328,-.138,.176,.122],[.33,-.142,.17,.126]]){
    organic(head,wool,x,y,z,r,r*.89,r,{geometry:tuft});
  }
  attachCurl(head,curlMat,[.11,.294,.537],.087,-.88);
  attachCurl(head,curlMat,[-.118,.33,.505],.071,1.71);
  bakeClay(head,'head'+coat);
  return {head,lower,ears,eyes};
}
function snowball(sheep){
  const part=rig('sheep',sheep.coat%4);
  const g=new T.Group(),body=new T.Group();g.add(body);
  const fleece=part('fleece',body),neck=part('neck',body),head=part('head',neck);
  const lower=part('chin',head),tail=part('tail',body);
  const ears=[],eyes=[],legs=[];
  for(const side of [-1,1]){
    const label=side<0?'l':'r';
    ears.push({side,ear:part('ear_'+label,head)});
    eyes.push(part('eye_'+label,head));
    for(const front of [true,false]){
      const suffix=(front?'f':'b')+label;
      const hip=part('hip_'+suffix,g),knee=part('hoof_'+suffix,hip);
      legs.push({hip,knee,phase:front===(side<0)?0:Math.PI,front,side});
    }
  }
  const band=sheep.id===0?part('scarf',body):null;
  const scarf=band?{tie:part('tie',band),bell:part('bell',band)}:null;
  const affection=organic(g,heartMat,0,0,0,1,1,1,{geometry:heartGeo,shadow:false});
  affection.visible=false;
  return {g,body,fleece,neck,head,lower,tail,ears,eyes,legs,scarf,affection,lastPetted:sheep.petted,joy:0,phase:sheep.id*.63,speed:0,alert:0,previousSignal:false};
}
export function createSheep(sheep){
  if(hasModel('sheep_head'))return snowball(sheep);
  const coat=sheep.coat%4,base=new T.Color(woolColors[coat]);
  const face=matte(faceColors[coat]),soft=matte(new T.Color(faceColors[coat]).lerp(new T.Color('#c39883'),.23));
  const wool=matte(base),relief=matte(base.clone().multiplyScalar(.80));
  const g=new T.Group(),body=new T.Group();g.add(body);
  const fleece=new T.Group();fleece.position.set(0,1.14,-.174);body.add(fleece);
  organic(fleece,wool,0,0,0,.642,.489,.932,{geometry:tuft});
  makeFleece(fleece,base,sheep.id);
  const neck=new T.Group();
  neck.position.set(0,1.246,.62);body.add(neck);
  organic(neck,wool,0,-.10,.048,.33,.395,.33,{geometry:tuft});
  const faceParts=makeFace(neck,face,soft,wool,relief,coat);
  const scarf=sheep.id===0?makeScarf(body):null;
  const affection=organic(g,heartMat,0,0,0,1,1,1,{geometry:heartGeo,shadow:false});
  affection.visible=false;
  const tail=new T.Group();
  tail.position.set(0,1.14,-1.095);body.add(tail);
  organic(tail,wool,0,-.057,-.139,.168,.184,.318,{geometry:tuft});
  const legs=[];
  for(const front of [true,false])for(const side of [-1,1]){
    const hip=new T.Group();
    hip.position.set(side*(front?.36:.404),.673,front?.51:-.56);g.add(hip);
    organic(hip,face,0,-.111,0,.104,.214,.113);
    const knee=new T.Group();knee.position.set(0,-.234,0);hip.add(knee);
    organic(knee,face,0,-.111,.005,.083,.167,.080);
    for(const toe of [-1,1]){
      organic(knee,hoof,toe*.045,-.331,.032,.055,.097,.107,{geometry:hoofShape});
    }
    bakeClay(knee,'hoof'+coat);
    legs.push({hip,knee,phase:(front===(side<0))?0:Math.PI,front,side});
  }
  return {g,body,fleece,neck,legs,tail,...faceParts,scarf,affection,lastPetted:sheep.petted,joy:0,phase:sheep.id*.63,speed:0,alert:0,previousSignal:false};
}
export function poseSheep(model,sheep,t,dt,baseY,wind=0){
  const ease=1-Math.exp(-dt*10);
  const gait=sheep.strideSpeed??Math.hypot(sheep.vx||0,sheep.vz||0);
  model.speed=mix(model.speed,clamp(gait,0,5.6),ease);
  const speed=model.speed,move=clamp((speed-.16)/1.55,0,1),running=clamp((speed-2.15)/2.2,0,1);
  const size=sheepScale(sheep);
  const signal=Boolean(sheep.mood||sheep.guided);
  if(signal&&!model.previousSignal)model.alert=1;
  model.previousSignal=signal;model.alert=Math.max(0,model.alert-dt*1.33);
  model.phase+=dt*mix(2.2,12.5,clamp(speed/4.1,0,1));
  const phase=model.phase;
  const nibble=sheep.grazing?1:0,sip=sheep.drinking?1:0;
  // Trigger only on a new pet, never when restoring today's save.
  if(sheep.petted!==model.lastPetted){
    model.lastPetted=sheep.petted;
    model.joy=sheep.petted?1.45:0;
  }
  model.joy=Math.max(0,model.joy-dt);
  const elapsed=1.45-model.joy,flight=clamp((elapsed-.12)/.53,0,1);
  const hop=4*flight*(1-flight),delight=Math.sin(elapsed*Math.PI/1.45);
  const squash=.096*Math.exp(-((elapsed-.084)**2)/.0033)+.104*Math.exp(-((elapsed-.69)**2)/.005);
  const bob=.39*hop+move*(.034+running*.062)*(1-Math.cos(phase*2));
  model.g.scale.set(size*(1+squash*.48),size*(1-squash),size*(1+squash*.48));
  model.g.position.set(sheep.x,baseY+bob*size,sheep.z);
  const turn=Math.atan2(Math.sin(sheep.heading-model.g.rotation.y),Math.cos(sheep.heading-model.g.rotation.y));
  model.g.rotation.y+=turn*ease;
  model.affection.visible=model.joy>0;
  if(model.affection.visible){
    model.affection.scale.setScalar(1.75*Math.min(1,elapsed*6,model.joy*3));
    model.affection.position.set(.12*Math.sin(elapsed*5),2.45+elapsed*.63,0);
    model.affection.rotation.set(-.57,-model.g.rotation.y,.14*Math.sin(elapsed*6),'YXZ');
  }
  if(model.scarf){
    const {tie,bell}=model.scarf;
    tie.rotation.x=.16*move+Math.sin(t*4+wind)*(.14+wind*.27+move*.22)+hop*.43;
    tie.rotation.z=-.09+Math.cos(t*3.8)*.16;
    bell.rotation.z=.12*Math.sin(t*2)+move*.58*Math.sin(phase)+hop*.29;
    bell.rotation.x=-.18+.24*Math.cos(phase)*move-hop*.38;
  }
  model.body.rotation.z=Math.sin(phase)*move*.085+hop*.085;
  model.body.rotation.x=(nibble+sip)*.075+Math.sin(phase*2)*move*.035;
  model.body.position.y=Math.sin(t*2.7+sheep.id*1.28)*.021*(1-move)+bob*.22;
  const fullness=.77+(sheep.wool||0)*.00285;
  model.fleece.scale.set(fullness,fullness*(1+Math.sin(t*2.6+sheep.id)*.017),fullness);
  const heart=sheep.id*.91;
  const look=Math.sin(t*.85+heart)*.15*(1-move)*(1-nibble-sip);
  const lowered=nibble*(.91+Math.sin(t*3.6+heart)*.092)+sip*(.73+Math.sin(t*6.8+heart)*.039);
  model.neck.rotation.x=mix(model.neck.rotation.x,lowered*(1-delight)-model.alert*.179-delight*.44+move*Math.sin(phase)*.092,ease);
  model.neck.rotation.y=mix(model.neck.rotation.y,look,ease*.75);
  model.head.rotation.z=look*.56+delight*.2+Math.sin(phase)*move*.038;
  model.head.scale.setScalar(sheep.age<3?1.21:sheep.age<7?1.14:1.065);
  model.lower.rotation.x=(nibble*.21+sip*.155)*(.49+.49*Math.sin(t*(sip?12.2:10.4)+heart));
  const blink=t+sheep.id*.91;
  const fold=Math.abs((blink%(4.85+(sheep.id%4)*.1))-.14);
  for(const eye of model.eyes)eye.scale.y=Math.min(1,.055+fold*8.7,1.07-hop*.99);
  for(const {side,ear} of model.ears){
    const flick=Math.max(0,Math.sin(t*2.04+heart+side*.8))**16;
    ear.rotation.z=side*(-.30+model.alert*.46+delight*.45+flick*.34-Math.sin(phase)*move*.13-(nibble+sip)*.19);
    ear.rotation.y=side*(Math.sin(t*1.67+heart)*.07+wind*.12);
    ear.rotation.x=Math.sin(phase+.4)*move*.16+flick*.3;
  }
  model.tail.rotation.y=Math.sin(t*3.2+heart)*(.10+nibble*.49+move*.22+delight*.75);
  model.tail.rotation.x=.16+running*.57+Math.cos(phase)*move*.18;
  for(const leg of model.legs){
    const stride=Math.sin(phase+leg.phase);
    const amplitude=(.19+running*.40)*move;
    leg.hip.rotation.x=stride*amplitude-hop*(leg.front?.54:-.49)+(nibble+sip)*(leg.front?.10:-.045);
    leg.knee.rotation.x=-Math.max(0,stride)*move*(.38+running*.61);
    leg.hip.rotation.z=leg.side*(.047+move*.04);
  }
}
