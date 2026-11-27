import * as T from './vendor/three.module.js';
import {matte,organic as part} from './clay-parts.mjs';

const blend=(a,b,t)=>a+(b-a)*t;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hideShadow={shadow:false};

const flax=matte('#d3ae79');
const straw=matte('#bc8c56');
const stitched=matte('#e4c999');
const jacket=matte('#739072');
const seams=matte('#526c53');
const cuff=matte('#91a17d');
const pants=matte('#62594c');
const patch=matte('#897463');
const leather=matte('#694830');
const boot=matte('#4b3731');
const suede=matte('#997158');
const scarf=matte('#b6634d');
const workerJackets={pasture:matte('#627c87'),farm:matte('#b98454'),merchant:matte('#99664e')};
const workerScarves={pasture:matte('#cd9a5c'),farm:matte('#72866b'),merchant:matte('#648777')};
const apron=matte('#e2c494');
const spectacles=matte('#916341',{roughness:.53,metalness:.16});
const skin=matte('#d3a083');
const cheek=matte('#c28678');
const shade=matte('#6c4640');
const hair=matte('#513a2c');
const brass=matte('#c9a05f',{roughness:.54,metalness:.1});
const eye=matte('#332b27',{roughness:.47});
const spark=matte('#fff6dc',{emissive:'#eadfc4',emissiveIntensity:.28});

function joint(parent,x,y,z){
  const group=new T.Group();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}
function thread(parent,material,points,radius){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const shape=new T.TubeGeometry(path,Math.max(8,points.length*4),radius,6,false);
  return part(parent,material,0,0,0,1,1,1,{geometry:shape,shadow:false});
}
function ring(parent,material,x,y,z,r,tube,scale){
  const mesh=part(parent,material,x,y,z,...scale,{geometry:new T.TorusGeometry(r,tube,7,40),shadow:false});
  mesh.rotation.x=Math.PI/2;
  return mesh;
}
function markEyes(head,{x,y,z,sideColor=eye,size=1,turn=.18,dots=true}){
  return [-1,1].map(side=>{
    const socket=joint(head,side*x,y,z);
    socket.rotation.y=side*turn;
    part(socket,sideColor,0,0,0,.034*size,.044*size,.022*size,hideShadow);
    if(dots)part(socket,spark,-side*.009*size,.013*size,.019*size,.010*size,.012*size,.006*size,hideShadow);
    return socket;
  });
}
function eyesBlink(eyes,t,offset=0){
  const blink=Math.abs(((t+offset)%4.9)-.16);
  for(const eye of eyes)eye.scale.y=Math.min(1,.052+blink*11.4);
}
function updateRoot(model,actor,dt,baseY){
  const ease=1-Math.exp(-dt*11);
  const movement=model.last&&dt>0?Math.hypot(actor.x-model.last.x,actor.z-model.last.z)/dt:model.speed;
  const actual=movement>11.8?0:movement;
  if(!model.last)model.g.rotation.y=actor.heading;
  model.speed=blend(model.speed,actual,ease);
  model.last={x:actor.x,z:actor.z};
  const turn=Math.atan2(Math.sin(actor.heading-model.g.rotation.y),Math.cos(actor.heading-model.g.rotation.y));
  model.g.rotation.y+=turn*ease;
  model.g.position.set(actor.x,baseY,actor.z);
  return {ease,turn};
}
export function createShepherd(role){
  const coat=workerJackets[role]??jacket,neckcloth=workerScarves[role]??scarf;
  const g=new T.Group(),body=joint(g,0,1.21,0);
  part(body,pants,0,-.342,-.016,.30,.226,.213);
  part(body,coat,0,.036,0,.372,.445,.242);
  part(body,cuff,0,.200,.054,.273,.210,.210);
  part(body,coat,0,-.204,.15,.265,.211,.126);
  part(body,seams,0,-.28,.042,.329,.05,.216);
  thread(body,seams,[[0,.28,.241],[.009,.06,.247],[0,-.17,.258],[0,-.28,.247]],.010);
  for(const y of [.11,-.025,-.155])part(body,brass,.029,y,.256,.016,.017,.012,hideShadow);
  for(const side of [-1,1]){
    part(body,seams,side*.213,-.126,.195,.091,.101,.041).rotation.z=side*.13;
    part(body,coat,side*.213,-.114,.226,.076,.079,.018,hideShadow).rotation.z=side*.13;
    thread(body,cuff,[[side*.149,-.085,.235],[side*.204,-.068,.251],[side*.267,-.087,.223]],.009);
  }
  part(body,leather,0,.017,-.271,.255,.300,.131);
  part(body,suede,0,-.03,-.366,.213,.214,.057);
  part(body,straw,0,-.17,-.402,.162,.025,.032);
  thread(body,leather,[[.247,.312,.145],[.196,.216,.239],[.039,.055,.265],[-.131,-.115,.254],[-.267,-.22,.179]],.031);
  part(body,brass,.086,.101,.280,.037,.041,.025,hideShadow).rotation.z=.61;
  if(role==='farm'||role==='merchant')part(body,apron,0,-.16,.215,.257,.28,.056);
  part(body,neckcloth,0,.355,.015,.238,.096,.222);
  part(body,neckcloth,.154,.342,.187,.105,.090,.076);
  const scarfEnd=joint(body,.167,.325,.145);
  part(scarfEnd,neckcloth,.075,-.113,.007,.065,.164,.026).rotation.z=.27;
  part(scarfEnd,neckcloth,.131,-.073,-.03,.050,.131,.022).rotation.z=.49;
  const head=joint(body,0,.493,.012);
  part(head,hair,0,.132,-.111,.296,.286,.224);
  part(head,skin,0,.088,.046,.270,.296,.230);
  part(head,skin,0,-.046,.113,.214,.142,.176);
  part(head,skin,0,.040,.273,.088,.067,.063);
  part(head,cheek,0,.009,.296,.050,.025,.027,hideShadow);
  part(head,shade,.011,-.051,.259,.061,.012,.018,hideShadow).rotation.z=.055;
  for(const side of [-1,1]){
    part(head,skin,side*.246,.040,.002,.066,.094,.060);
    part(head,cheek,side*.274,.048,.041,.023,.052,.028,hideShadow);
    part(head,cheek,side*.160,-.014,.237,.040,.028,.011,hideShadow);
    part(head,hair,side*.119,.171,.247,.050,.012,.012,hideShadow).rotation.z=side*.15;
    part(head,hair,side*.211,.253,.136,.064,.087,.048).rotation.z=side*.50;
  }
  const eyes=markEyes(head,{x:.112,y:.098,z:.251,size:.9});
  if(role==='merchant'){
    for(const [x,y,z,s] of [[-.16,.31,.10,.13],[-.02,.36,.07,.16],[.13,.32,.09,.14]]){
      part(head,hair,x,y,z,s,s*.7,s*.95);
    }
    for(const side of [-1,1]){
      const rim=ring(head,spectacles,side*.112,.094,.298,.10,.011,[1,.86,1]);
      rim.rotation.x=0;
    }
    thread(head,spectacles,[[-.025,.094,.302],[0,.12,.308],[.025,.094,.302]],.009);
  }else{
    const brim=part(head,straw,0,.298,-.028,.489,.063,.403);
    brim.rotation.z=-.072;
    part(head,flax,-.016,.406,-.064,.294,.159,.266).rotation.z=.09;
    ring(head,leather,-.015,.359,-.059,.266,.024,[1.08,.96,.95]);
    ring(head,stitched,0,.310,-.028,.404,.014,[1.135,.94,1]);
    part(head,brass,-.275,.356,.030,.036,.030,.041,hideShadow);
  }
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=joint(body,side*.295,.253,.010);
    part(arm,coat,side*.035,-.101,0,.098,.197,.107);
    const elbow=joint(arm,side*.044,-.204,.009);
    part(elbow,coat,0,-.098,.010,.088,.147,.086);
    part(elbow,cuff,0,-.208,.014,.092,.048,.087);
    part(elbow,skin,-side*.006,-.261,.025,.070,.088,.061);
    part(elbow,skin,-side*.049,-.237,.054,.035,.047,.033);
    if(side<0&&role==='farm'){
      const can=joint(elbow,-.04,-.39,.075);
      part(can,workerScarves.farm,0,0,0,.16,.145,.12);
      thread(can,workerScarves.farm,[[.04,-.045,.075],[.115,0,.155],[.16,.075,.235]],.03);
      thread(can,leather,[[-.10,.04,-.01],[-.075,.19,-.025],[.055,.21,-.02],[.107,.078,-.01]],.017);
    }else if(side<0&&role!=='merchant'){
      const stick=joint(elbow,-.030,-.264,.080);
      thread(stick,leather,[[0,-.70,0],[0,-.32,0],[0,.14,.006],[-.012,.44,-.01],
        [.011,.55,-.008],[.118,.592,-.008],[.211,.550,-.008],[.222,.475,-.008]],.024);
      part(stick,suede,0,-.021,.004,.028,.102,.029,hideShadow);
    }
    arms.push({arm,elbow,side});
    const thigh=joint(g,side*.155,.860,-.027);
    part(thigh,pants,0,-.142,0,.135,.206,.134);
    const knee=joint(thigh,0,-.303,0);
    part(knee,pants,0,-.13,0,.106,.183,.102);
    if(side===1)part(knee,patch,-.019,-.053,.095,.074,.087,.020,hideShadow).rotation.z=.08;
    part(knee,boot,0,-.315,.033,.111,.135,.121);
    part(knee,boot,0,-.421,.099,.125,.083,.175);
    part(knee,leather,0,-.465,.099,.129,.043,.179);
    thread(knee,suede,[[-.064,-.340,.149],[0,-.328,.161],[.063,-.345,.150]],.013);
    legs.push({thigh,knee,side});
  }
  return {g,body,head,eyes,arms,legs,scarfEnd,phase:0,speed:0,last:null,whistlePose:0};
}
export function poseShepherd(model,actor,t,dt,baseY,{whistleAge,wind,working=false,greetingAge=Infinity}){
  const {ease,turn}=updateRoot(model,actor,dt,baseY);
  const move=clamp((model.speed-.10)/3.7,0,1);
  model.phase+=dt*blend(2.3,11,clamp(model.speed/5.6,0,1));
  const step=Math.sin(model.phase),breath=Math.sin(t*2.6);
  const bob=(1-Math.cos(model.phase*2))*.043*move;
  const cue=whistleAge>=0&&whistleAge<1.12?Math.sin(Math.PI*clamp(whistleAge/.96,0,1))**.33:0;
  model.whistlePose=blend(model.whistlePose,cue,ease);
  const hand=model.whistlePose;
  const wave=greetingAge>=0&&greetingAge<1.45?Math.sin(Math.PI*greetingAge/1.45)**.6:0;
  const waveSwing=wave?.42+.23*Math.sin(greetingAge*15):0;
  model.g.position.y+=bob;
  model.body.rotation.x=move*.15-hand*.11+(working?.31+.10*Math.sin(t*6):0);
  model.body.rotation.z=-step*move*.068+clamp(turn*.068,-.14,.14);
  model.body.rotation.y=Math.cos(model.phase)*move*.096;
  model.body.position.y=1.21+bob*.12+breath*.016*(1-move);
  model.head.rotation.x=hand*-.099+Math.sin(model.phase*2)*move*.049+breath*.026;
  model.head.rotation.y=Math.sin(t*.62)*.19*(1-move)-model.body.rotation.y*.56;
  model.head.rotation.z=-model.body.rotation.z*.59+Math.cos(t*.85)*.022;
  eyesBlink(model.eyes,t,.71);
  model.scarfEnd.rotation.x=.20+(Math.sin(t*3.9)+.91)*(.15+wind*.32+move*.37);
  model.scarfEnd.rotation.y=Math.sin(t*3.61)*(.09+wind*.19);
  for(const {thigh,knee,side} of model.legs){
    const stride=step*side;
    thigh.rotation.x=stride*move*.54;
    thigh.rotation.z=side*-.022;
    knee.rotation.x=-Math.max(0,-stride)*move*.57;
  }
  for(const {arm,elbow,side} of model.arms){
    const gesture=side>0?hand:0;
    const greeting=side>0?wave:0;
    arm.rotation.x=-side*step*move*.42*(1-gesture)-1.21*gesture-(working?.45+.25*Math.sin(t*6+side):0)-greeting*.6;
    arm.rotation.z=side*(.146-gesture*.26)+greeting*1.02;
    arm.rotation.y=side*.076+gesture*-.24;
    elbow.rotation.x=-.13-Math.max(0,-side*step)*move*.19-1.40*gesture-greeting*1.17;
    elbow.rotation.z=-side*.047+.21*gesture+greeting*waveSwing;
  }
}
const charcoal=matte('#4b4841');
const darkFur=matte('#3e3934');
const whiteFur=matte('#eee3c7');
const woolShade=matte('#cfc5ad');
const collar=matte('#b86b46');
const nose=matte('#2b2626',{roughness:.49});
const earFur=matte('#795d54');
const tongue=matte('#c18a80');

export function createSheepdog(){
  const g=new T.Group(),body=joint(g,0,.799,0);
  part(body,charcoal,0,.016,-.227,.342,.293,.710);
  part(body,darkFur,0,-.059,-.620,.306,.234,.374);
  part(body,charcoal,0,.083,.241,.318,.315,.410);
  part(body,woolShade,0,-.212,.038,.229,.143,.455);
  part(body,whiteFur,0,.057,.507,.279,.311,.305);
  for(const side of [-1,1]){
    part(body,whiteFur,side*.17,.083,.469,.149,.235,.214).rotation.z=side*.41;
    part(body,whiteFur,side*.12,-.042,.625,.091,.148,.141).rotation.z=side*.31;
  }
  const neck=joint(body,0,.147,.50);
  part(neck,whiteFur,0,.078,.070,.235,.279,.252);
  part(neck,collar,0,-.020,.086,.242,.068,.249).rotation.x=.17;
  part(neck,brass,0,-.096,.315,.054,.062,.027,hideShadow);
  part(neck,leather,0,-.070,.340,.017,.015,.010,hideShadow);
  const head=joint(neck,0,.222,.160);
  part(head,charcoal,0,.021,.022,.291,.247,.283);
  part(head,whiteFur,0,-.096,.233,.222,.149,.237);
  part(head,whiteFur,0,.026,.238,.106,.140,.114).rotation.x=-.15;
  part(head,whiteFur,-.015,.146,.245,.082,.107,.077);
  part(head,nose,0,-.048,.437,.094,.066,.064);
  part(head,spark,-.022,-.026,.482,.027,.011,.009,hideShadow);
  for(const side of [-1,1]){
    part(head,charcoal,side*.205,-.032,.137,.111,.104,.130);
    part(head,woolShade,side*.139,-.101,.345,.064,.043,.079);
    part(head,darkFur,side*.166,.132,.243,.070,.025,.039).rotation.z=side*-.18;
    part(head,earFur,side*.129,.127,.270,.043,.020,.023,hideShadow).rotation.z=side*-.2;
  }
  const eyes=markEyes(head,{x:.162,y:.056,z:.257,sideColor:eye,size:1.38,turn:.43});
  const jaw=joint(head,0,-.132,.218);
  part(jaw,darkFur,0,-.007,.057,.146,.036,.159);
  part(jaw,whiteFur,0,-.049,.04,.145,.048,.149);
  const pant=part(jaw,tongue,0,-.015,.190,.057,.022,.112,hideShadow);
  pant.visible=false;
  const ears=[];
  for(const side of [-1,1]){
    const ear=joint(head,side*.190,.144,-.028);
    part(ear,charcoal,side*.031,.111,-.016,.114,.187,.086).rotation.z=side*-.19;
    part(ear,earFur,side*.027,.126,.048,.070,.117,.027);
    const tip=joint(ear,side*.047,.202,-.013);
    part(tip,darkFur,side*.026,.044,.023,.087,.106,.070).rotation.x=.32;
    ears.push({ear,tip,side});
  }
  const tail=joint(body,0,.063,-.771);
  part(tail,charcoal,0,-.022,-.206,.128,.125,.335).rotation.x=-.20;
  const tailTip=joint(tail,0,-.057,-.399);
  part(tailTip,whiteFur,0,-.031,-.121,.103,.104,.245).rotation.x=-.24;
  const legs=[];
  for(const front of [true,false])for(const side of [-1,1]){
    const hip=joint(g,side*(front?.222:.247),.612,front?.384:-.573);
    part(hip,front?charcoal:darkFur,0,-.107,0,front?.083:.118,front?.175:.201,.103);
    const hock=joint(hip,0,-.209,front?-.014:.035);
    part(hock,front?whiteFur:charcoal,0,-.125,.003,.065,.156,.066);
    part(hock,whiteFur,0,-.275,.066,.08,.082,.121);
    part(hock,woolShade,0,-.324,.073,.075,.036,.102,hideShadow);
    legs.push({hip,hock,side,front,phase:front===(side<0)?0:Math.PI});
  }
  return {g,body,neck,head,jaw,pant,eyes,ears,tail,tailTip,legs,last:null,speed:0,phase:0,still:0,trained:0,scent:0,watch:0,sit:0};
}
export function poseSheepdog(model,actor,t,dt,baseY,{guard,wind,affection}){
  const {ease,turn}=updateRoot(model,actor,dt,baseY);
  const move=clamp((model.speed-.19)/2.4,0,1);
  const run=clamp((model.speed-2.95)/2.85,0,1);
  model.still=model.speed<.35?model.still+dt:0;
  model.trained=blend(model.trained,actor.command?1:0,ease*.7);
  model.scent=blend(model.scent,actor.trail||actor.foraging?.pickAt&&!actor.foraging.returning?1:0,ease*.75);
  model.watch=blend(model.watch,guard?1:0,ease*.6);
  model.sit=blend(model.sit,(actor.waiting||model.still>2.2)&&!guard&&!actor.command&&!actor.trail&&!actor.fetch&&!actor.foraging?1:0,ease*.43);
  model.phase+=dt*blend(3.5,14.75,clamp(model.speed/6.3,0,1));
  const phase=model.phase;
  const bob=(1-Math.cos(phase*2))*(.021+run*.036)*move;
  const stance=model.trained*.094+model.scent*.126;
  model.g.position.y+=bob;
  model.body.position.y=.799+Math.sin(t*3.6)*.016*(1-move)-stance-model.sit*.117;
  model.body.rotation.x=.083*model.trained+.13*model.scent-model.watch*.088-model.sit*.195+Math.sin(phase*2)*.065*move;
  model.body.rotation.z=Math.sin(phase)*move*.10+clamp(turn*.084,-.19,.19);
  model.neck.rotation.x=.69*model.scent+.17*model.trained-.19*model.watch-.12*model.sit+Math.sin(phase)*.105*move;
  model.neck.rotation.y=Math.sin(t*1.29)*.186*(1-move)*(1-model.scent);
  model.head.rotation.z=Math.sin(t*.83)*.133*(1-move)-model.body.rotation.z*.44;
  model.head.rotation.x=Math.sin(t*7.0)*.068*model.scent+(affection==='treat'?.17+.09*Math.sin(t*13):0);
  eyesBlink(model.eyes,t,2.27);
  const breathe=run*.81*(1-model.scent);
  model.jaw.rotation.x=-breathe*(.36+.14*Math.sin(t*11))-(affection==='treat'?.22+.13*Math.sin(t*15):0);
  model.pant.visible=breathe>.30&&!actor.fetch?.returning&&!actor.foraging?.returning;
  for(const {ear,tip,side} of model.ears){
    const twitch=Math.max(0,Math.sin(t*2.73+side*.6))**12;
    ear.rotation.z=side*(-.31+model.scent*-.10+model.watch*.21-.19*twitch);
    ear.rotation.x=.18+move*.28+Math.sin(phase)*move*.11;
    tip.rotation.x=.60-Math.sin(phase+.18)*move*.36-model.watch*.32+twitch*.41;
    tip.rotation.z=side*(.14+.13*wind);
  }
  model.tail.rotation.x=.46-model.watch*.29+model.sit*.35+Math.cos(phase)*move*.18;
  model.tail.rotation.y=Math.sin(t*(affection?12.3:model.trained>.5?7:4.9))*(.46-move*.21-model.watch*.14+(affection?.31:0));
  model.tailTip.rotation.y=Math.sin(t*6.8-.45)*(.34-move*.18);
  for(const {hip,hock,side,front,phase:offset} of model.legs){
    const stride=Math.sin(phase+offset);
    hip.position.y=.612-stance*(front?.74:.53)-model.sit*(front?.01:.23);
    hip.rotation.x=stride*(.27+run*.48)*move+(front?-.08:.51)*model.sit+.09*model.scent;
    hip.rotation.z=side*(.029+(front?.03:.34)*model.sit);
    hock.rotation.x=-Math.max(0,stride)*(.41+run*.47)*move-model.sit*(front?0:1.12);
  }
}
