import * as T from './vendor/three.module.js';
import {matte,organic} from './clay-parts.mjs';
import {sheepScale} from './sheep-body.mjs';

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const tuft=new T.SphereGeometry(1,20,14);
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

const woolColors=['#eee1c5','#cba08a','#8d9291','#d7be91'];
const faceColors=['#54483f','#70534d','#494842','#75634f'];
const hoof=matte('#332e2a');
const nostril=matte('#302420');
const mouth=matte('#45302a');
const innerEar=matte('#b17f73');
const eyeRim=matte('#3c3029');
const iris=matte('#59413a',{roughness:.47});
const pupil=matte('#201c1c',{roughness:.3});
const reflection=matte('#fff8ea',{emissive:'#f8e6c8',emissiveIntensity:.32});
const outline=matte('#a07867');
const cloudMat=matte('#ffffff');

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
function makeFace(neck,face,soft,wool,curlMat){
  const head=new T.Group();
  head.position.set(0,.13,.14);neck.add(head);
  organic(head,face,0,-.018,.135,.365,.365,.455);
  organic(head,soft,0,-.13,.414,.265,.179,.235);
  organic(head,face,0,-.047,.532,.203,.092,.130);
  const lower=new T.Group();
  lower.position.set(0,-.161,.265);head.add(lower);
  organic(lower,soft,0,-.028,.167,.191,.083,.163);
  organic(lower,mouth,0,-.011,.315,.124,.022,.035,{shadow:false});
  const ears=[],eyes=[];
  for(const side of [-1,1]){
    const ear=new T.Group();ear.position.set(side*.322,.118,.105);head.add(ear);
    const leathery=organic(ear,face,side*.166,.007,-.017,.245,.114,.104);
    leathery.rotation.z=side*.15;
    const inside=organic(ear,innerEar,side*.169,.023,.055,.171,.056,.026,{shadow:false});
    inside.rotation.z=side*.14;
    ears.push({side,ear});
    organic(head,nostril,side*.088,-.044,.638,.034,.018,.015,{shadow:false}).rotation.z=side*-.25;
    const eye=new T.Group();eye.position.set(side*.24,.075,.438);eye.rotation.y=side*.48;
    head.add(eye);
    organic(eye,eyeRim,0,0,0,.092,.11,.055,{shadow:false});
    organic(eye,iris,0,.003,.037,.066,.076,.032,{shadow:false});
    organic(eye,pupil,0,-.006,.063,.053,.061,.014,{shadow:false});
    organic(eye,reflection,-side*.018,.025,.077,.022,.023,.009,{shadow:false});
    organic(eye,reflection,side*.023,-.019,.075,.01,.01,.006,{shadow:false});
    eyes.push(eye);
    const brow=organic(head,soft,side*.217,.208,.414,.082,.028,.043,{shadow:false});
    brow.rotation.z=side*-.19;
  }
  for(const [x,y,z,s] of [[0,.31,.14,.245],[-.21,.22,.24,.165],[.21,.24,.24,.174],[-.095,.33,.32,.162],[.112,.29,.352,.169],[-.27,.14,.17,.125],[.27,.15,.16,.126]]){
    organic(head,wool,x,y,z,s,s*.91,s,{geometry:tuft});
  }
  attachCurl(head,curlMat,[.083,.31,.509],.073,-.88);
  attachCurl(head,curlMat,[-.118,.347,.461],.063,1.71);
  return {head,lower,ears,eyes};
}
export function createSheep(sheep){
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
  const faceParts=makeFace(neck,face,soft,wool,relief);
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
    legs.push({hip,knee,phase:(front===(side<0))?0:Math.PI,front,side});
  }
  if(coat!==2){
    for(const side of [-1,1])organic(faceParts.head,outline,side*.258,-.084,.422,.055,.038,.027,{shadow:false});
  }
  return {g,body,fleece,neck,legs,tail,...faceParts,phase:sheep.id*.63,speed:0,alert:0,previousSignal:false};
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
  const bob=move*(.034+running*.062)*(1-Math.cos(phase*2));
  model.g.scale.setScalar(size);
  model.g.position.set(sheep.x,baseY+bob*size,sheep.z);
  const turn=Math.atan2(Math.sin(sheep.heading-model.g.rotation.y),Math.cos(sheep.heading-model.g.rotation.y));
  model.g.rotation.y+=turn*ease;
  model.body.rotation.z=Math.sin(phase)*move*.085;
  model.body.rotation.x=(nibble+sip)*.075+Math.sin(phase*2)*move*.035;
  model.body.position.y=Math.sin(t*2.7+sheep.id*1.28)*.021*(1-move)+bob*.22;
  const fullness=.77+(sheep.wool||0)*.00285;
  model.fleece.scale.set(fullness,fullness*(1+Math.sin(t*2.6+sheep.id)*.017),fullness);
  const heart=sheep.id*.91;
  const look=Math.sin(t*.85+heart)*.15*(1-move)*(1-nibble-sip);
  const lowered=nibble*(.91+Math.sin(t*3.6+heart)*.092)+sip*(.73+Math.sin(t*6.8+heart)*.039);
  model.neck.rotation.x=mix(model.neck.rotation.x,lowered-(model.alert*.179)+move*Math.sin(phase)*.092,ease);
  model.neck.rotation.y=mix(model.neck.rotation.y,look,ease*.75);
  model.head.rotation.z=look*.56+Math.sin(phase)*move*.038;
  model.head.scale.setScalar(sheep.age<3?1.15:sheep.age<7?1.07:1);
  model.lower.rotation.x=(nibble*.21+sip*.155)*(.49+.49*Math.sin(t*(sip?12.2:10.4)+heart));
  const blink=t+sheep.id*.91;
  const fold=Math.abs((blink%(4.85+(sheep.id%4)*.1))-.14);
  for(const eye of model.eyes)eye.scale.y=Math.min(1,.055+fold*8.7);
  for(const {side,ear} of model.ears){
    const flick=Math.max(0,Math.sin(t*2.04+heart+side*.8))**16;
    ear.rotation.z=side*(.17+model.alert*.46+flick*.34-Math.sin(phase)*move*.13-(nibble+sip)*.19);
    ear.rotation.y=side*(Math.sin(t*1.67+heart)*.07+wind*.12);
    ear.rotation.x=Math.sin(phase+.4)*move*.16+flick*.3;
  }
  model.tail.rotation.y=Math.sin(t*3.2+heart)*(.10+nibble*.49+move*.22);
  model.tail.rotation.x=.16+running*.57+Math.cos(phase)*move*.18;
  for(const leg of model.legs){
    const stride=Math.sin(phase+leg.phase);
    const amplitude=(.19+running*.40)*move;
    leg.hip.rotation.x=stride*amplitude+(nibble+sip)*(leg.front?.10:-.045);
    leg.knee.rotation.x=-Math.max(0,stride)*move*(.38+running*.61);
    leg.hip.rotation.z=leg.side*(.047+move*.04);
  }
}
