const quiet=.0001;
const pitch=midi=>440*2**((midi-69)/12);

function note(context,out,time,{from,to=from,duration=.25,level=.1,type='sine',attack=.012,release=duration*.6}){
  const osc=context.createOscillator(),gain=context.createGain();
  const end=time+duration;
  osc.type=type;
  osc.frequency.setValueAtTime(from,time);
  if(to!==from)osc.frequency.exponentialRampToValueAtTime(to,end);
  gain.gain.setValueAtTime(quiet,time);
  gain.gain.exponentialRampToValueAtTime(level,time+attack);
  if(release<duration-attack)gain.gain.exponentialRampToValueAtTime(level*.55,end-release);
  gain.gain.exponentialRampToValueAtTime(quiet,end);
  osc.connect(gain).connect(out);
  osc.start(time);osc.stop(end+.006);
}

function makeNoise(context,duration=.55){
  const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
  const data=buffer.getChannelData(0);
  let seed=139047;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed/2147483648-1;
  }
  return buffer;
}
function rustle(context,out,noise,time,frequency,duration,volume,kind='bandpass'){
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
  source.buffer=noise;
  filter.type=kind;filter.frequency.value=frequency;filter.Q.value=.88;
  gain.gain.setValueAtTime(quiet,time);
  gain.gain.exponentialRampToValueAtTime(volume,time+.009);
  gain.gain.exponentialRampToValueAtTime(quiet,time+duration);
  source.connect(filter).connect(gain).connect(out);
  source.start(time);source.stop(time+duration+.003);
}

const score=[
  {chord:[50,57,62,66],line:[[.5,74],[1.5,78],[2.5,81],[3.25,78]]},
  {chord:[45,57,61,64],line:[[.5,76],[2,73],[3,76]]},
  {chord:[47,54,59,62],line:[[.5,74],[1.5,78],[2.5,83],[3.25,81]]},
  {chord:[43,55,59,62],line:[[.5,79],[1.5,78],[2.75,74]]},
  {chord:[50,57,62,66],line:[[.5,74],[1.5,78],[2.5,81],[3.25,86]]},
  {chord:[45,57,61,64],line:[[.5,85],[1.5,81],[2.5,76]]},
  {chord:[43,55,59,62],line:[[.5,79],[1.5,78],[2.5,74]]},
  {chord:[50,57,62,66],line:[[.5,69],[1.5,74]]},
  {chord:[47,54,59,62],line:[[.5,78],[1.5,74],[2.5,71],[3.25,74]]},
  {chord:[43,55,59,62],line:[[.5,79],[1.5,83],[2.75,81]]},
  {chord:[50,57,62,66],line:[[.5,78],[1.5,74],[2.5,69],[3.25,74]]},
  {chord:[45,57,61,64],line:[[.5,76],[1.5,81],[2.75,73]]},
  {chord:[43,55,59,62],line:[[.5,74],[1.5,79],[2.5,83]]},
  {chord:[52,55,59,64],line:[[.5,83],[1.5,81],[2.5,79]]},
  {chord:[45,57,61,64],line:[[.5,76],[1.5,73],[2.75,69]]},
  {chord:[50,57,62,66],line:[[.5,78],[1.5,74]]},
];
export function renderPastureMusic(OfflineContext){
  const beat=60/90,sampleRate=22050,duration=score.length*4*beat;
  const context=new OfflineContext(2,Math.ceil(duration*sampleRate),sampleRate);
  const mix=context.createGain(),delay=context.createDelay(),echo=context.createGain();
  mix.connect(context.destination);
  delay.delayTime.value=.17;echo.gain.value=.15;
  mix.connect(delay).connect(echo).connect(context.destination);
  const melody=context.createStereoPanner?.(),strings=context.createStereoPanner?.();
  if(melody&&strings){melody.pan.value=.22;strings.pan.value=-.26;melody.connect(mix);strings.connect(mix);}
  score.forEach(({chord,line},i)=>{
    const start=i*4*beat;
    const accompaniment=i===score.length-1?[[0,0],[.75,2],[1.5,1],[2,3]]:[[0,0],[.75,2],[1.5,1],[2,3],[2.75,2],[3.4,1]];
    for(const [at,degree] of accompaniment){
      const time=start+at*beat,from=pitch(chord[degree]);
      note(context,strings??mix,time,{from,duration:degree===0?1.18:.63,level:degree===0?.17:.106,attack:.009,type:'triangle'});
      note(context,strings??mix,time,{from:from*2.003,duration:.32,level:.045,attack:.005});
    }
    for(const [at,key] of line){
      const time=start+at*beat,from=pitch(key-12);
      note(context,melody??mix,time,{from,duration:.74,level:.135,attack:.037,release:.28});
      note(context,melody??mix,time,{from:from*2,duration:.43,level:.041,attack:.012});
    }
  });
  mix.gain.setValueAtTime(quiet,0);
  mix.gain.linearRampToValueAtTime(.88,.045);
  mix.gain.setValueAtTime(.88,duration-.16);
  mix.gain.linearRampToValueAtTime(quiet,duration-.02);
  return context.startRendering();
}

const effects={
  shutter(context,out,noise,t){
    for(const delay of [0,.072]){
      rustle(context,out,noise,t+delay,2600,.04,.13);
      note(context,out,t+delay,{from:420,to:115,duration:.05,level:.11,type:'triangle'});
    }
  },
  goose(context,out,noise,t){
    for(const [delay,pitch] of [[0,420],[.29,350]]){
      note(context,out,t+delay,{from:pitch*.83,to:pitch,duration:.17,level:.19,type:'sawtooth',attack:.026,release:.08});
      note(context,out,t+delay+.04,{from:pitch*1.4,to:pitch*.91,duration:.17,level:.085,type:'triangle'});
      rustle(context,out,noise,t+delay,980,.18,.042);
    }
  },
  whistle(context,out,noise,t){
    rustle(context,out,noise,t,2450,.31,.033);
    note(context,out,t,{from:940,to:1470,duration:.23,level:.24,attack:.04,release:.1});
    note(context,out,t+.115,{from:1460,to:1210,duration:.3,level:.125,attack:.04});
    note(context,out,t+.034,{from:1840,to:2530,duration:.21,level:.036,attack:.03});
  },
  gate(context,out,noise,t){
    rustle(context,out,noise,t,420,.17,.32,'lowpass');
    note(context,out,t,{from:150,to:68,duration:.2,level:.23,type:'triangle'});
    note(context,out,t+.12,{from:720,to:411,duration:.18,level:.105,type:'triangle'});
  },
  shear(context,out,noise,t){
    for(const at of [0,.135]){
      rustle(context,out,noise,t+at,3200,.115,.30,'highpass');
      note(context,out,t+at,{from:1510,to:715,duration:.10,level:.073,type:'triangle'});
    }
  },
  coins(context,out,noise,t){
    for(const [at,from] of [[0,1160],[.082,1570],[.17,2090]]){
      note(context,out,t+at,{from,duration:.23,level:.12,attack:.006});
      note(context,out,t+at,{from:from*1.49,duration:.13,level:.051,attack:.005});
    }
  },
  feed(context,out,noise,t){
    rustle(context,out,noise,t,920,.27,.3);
    rustle(context,out,noise,t+.11,510,.21,.17);
  },
  water(context,out,noise,t){
    for(const [at,from] of [[0,820],[.092,1270],[.16,650]]){
      note(context,out,t+at,{from,to:from*.61,duration:.14,level:.115});
    }
    rustle(context,out,noise,t,1250,.25,.078);
  },
  dog(context,out,noise,t){
    for(const [at,from] of [[0,305],[.16,385]]){
      note(context,out,t+at,{from,to:from*.58,duration:.16,level:.17,type:'triangle',attack:.016});
      rustle(context,out,noise,t+at,790,.124,.15);
    }
  },
  sheep(context,out,noise,t){
    note(context,out,t,{from:274,to:336,duration:.22,level:.14,type:'triangle',attack:.047});
    note(context,out,t+.11,{from:318,to:208,duration:.30,level:.128,type:'triangle',attack:.052});
  },
  dawn(context,out,noise,t){
    for(const [at,key] of [[0,62],[.13,66],[.26,69],[.43,74]]){
      note(context,out,t+at,{from:pitch(key),duration:.62,level:.16,type:'triangle'});
    }
  },
  alert(context,out,noise,t){
    note(context,out,t,{from:180,to:241,duration:.46,level:.19,type:'triangle',attack:.085});
    note(context,out,t+.32,{from:241,to:171,duration:.54,level:.13,attack:.10});
  },
};

const ambienceDurations={field:22,rain:15,night:18};
const ambienceLevel=.29;

function renderAmbience(OfflineContext,profile){
  const sampleRate=22050,length=ambienceDurations[profile];
  const context=new OfflineContext(1,length*sampleRate,sampleRate);
  const output=context.createGain(),source=context.createBufferSource();
  const filter=context.createBiquadFilter(),bed=context.createGain();
  const noise=makeNoise(context,length);
  const beds={
    field:{frequency:740,levels:[.18,.31,.19,.36,.21,.16]},
    rain:{frequency:1640,levels:[.22,.25,.23,.24,.21,.22]},
    night:{frequency:520,levels:[.095,.12,.09,.13,.105,.095]},
  };
  output.connect(context.destination);
  source.buffer=noise;
  filter.type='bandpass';filter.frequency.value=beds[profile].frequency;filter.Q.value=.62;
  source.connect(filter).connect(bed).connect(output);
  const levels=beds[profile].levels;
  bed.gain.setValueAtTime(levels[0],0);
  for(const [i,value] of levels.entries()){
    if(i)bed.gain.linearRampToValueAtTime(value,length*i/(levels.length-1));
  }
  output.gain.setValueAtTime(quiet,0);
  output.gain.linearRampToValueAtTime(1,.12);
  output.gain.setValueAtTime(1,length-.13);
  output.gain.linearRampToValueAtTime(quiet,length);
  source.start();

  if(profile==='field'){
    for(const [at,hz] of [[1.15,2120],[6.4,1840],[12.9,2440],[18.1,1980]]){
      note(context,output,at,{from:hz*.88,to:hz*1.13,duration:.19,level:.155,attack:.023});
      note(context,output,at+.22,{from:hz*1.27,to:hz,duration:.16,level:.141,attack:.019});
      note(context,output,at+.42,{from:hz,to:hz*1.35,duration:.125,level:.084,attack:.013});
    }
    for(const [at,hz] of [[3.5,1050],[10.2,1330],[15,810],[19.25,1180]]){
      rustle(context,output,noise,at,hz,.39,.12);
    }
  }
  if(profile==='rain'){
    for(const [i,at] of [.52,1.74,2.21,3.82,5.15,6.04,7.84,8.32,9.49,11.2,12.64,13.18,14.17].entries()){
      rustle(context,output,noise,at,1790+(i*657)%1830,.057+i%3*.02,.12+i%3*.026);
    }
  }
  if(profile==='night'){
    for(const [i,at] of [.85,2.4,4.3,6.65,8.05,10.2,12.1,14.3,15.85,17.1].entries()){
      const hz=i%2?3120:3670;
      for(let pulse=0;pulse<4+i%2;pulse++){
        const time=at+pulse*.047;
        note(context,output,time,{from:hz,to:hz*.986,duration:.037,level:.098,attack:.006});
      }
    }
  }
  return context.startRendering();
}

export function createRanchAudio(){
  let context,bus,musicBus,ambienceBus,ambienceVolume,noise,track,rendering,resuming,playback,offset=0;
  let environment=null,ambienceVoice=null;
  const ambienceTracks=new Map(),ambienceJobs=new Set();
  let state={muted:true,music:true,effects:true,ambience:true,active:true,volumes:{music:100,ambience:100,effects:100}};
  const wantsMusic=()=>!state.muted&&state.music&&state.active;
  const wantsEffects=()=>!state.muted&&state.effects&&state.active&&state.volumes.effects>0;
  const wantsAmbience=()=>!state.muted&&state.ambience&&state.active&&environment!==null;
  function updateMusic(){
    if(!context)return;
    const now=context.currentTime;
    if(!wantsMusic()){
      if(playback){
        const {source,gain,start}=playback;
        offset=(offset+Math.max(0,now-start))%track.duration;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(quiet,now,.025);
        source.stop(now+.12);
        playback=null;
      }
      return;
    }
    if(context.state!=='running'||playback)return;
    const OfflineContext=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!track){
      if(!rendering&&OfflineContext)rendering=Promise.resolve().then(()=>renderPastureMusic(OfflineContext)).then(buffer=>{
        track=buffer;updateMusic();
      }).catch(()=>{});
      return;
    }
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=track;source.loop=true;
    gain.gain.setValueAtTime(quiet,now);
    gain.gain.setTargetAtTime(.52,now,.07);
    source.connect(gain).connect(musicBus);
    source.start(now,offset);
    playback={source,gain,start:now};
  }
  function fadeAmbience(now,fade){
    if(!ambienceVoice)return;
    ambienceVoice.gain.gain.cancelScheduledValues(now);
    ambienceVoice.gain.gain.setTargetAtTime(quiet,now,fade);
    ambienceVoice.source.stop(now+fade*5);
    ambienceVoice=null;
  }
  function updateAmbience(){
    if(!ambienceBus)return;
    const now=context.currentTime;
    if(!wantsAmbience()){fadeAmbience(now,.06);return;}
    if(context.state!=='running'||ambienceVoice?.profile===environment)return;
    const profile=environment,buffer=ambienceTracks.get(profile);
    const OfflineContext=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!buffer){
      if(!ambienceJobs.has(profile)&&OfflineContext){
        ambienceJobs.add(profile);
        Promise.resolve().then(()=>renderAmbience(OfflineContext,profile)).then(rendered=>{
          ambienceTracks.set(profile,rendered);updateAmbience();
        }).catch(()=>{});
      }
      return;
    }
    fadeAmbience(now,.20);
    const source=context.createBufferSource(),gain=context.createGain();
    source.loop=true;source.buffer=buffer;
    gain.gain.setValueAtTime(quiet,now);
    gain.gain.setTargetAtTime(ambienceLevel,now,.24);
    source.connect(gain).connect(ambienceBus);
    source.start(now);
    ambienceVoice={source,gain,profile};
  }
  function updateSound(){
    updateMusic();
    updateAmbience();
  }
  function setEnvironment(sky,night){
    const profile=sky==='rain'?'rain':night?(sky==='sun'?'night':null):'field';
    if(profile===environment)return;
    environment=profile;
    updateAmbience();
  }
  function configure(next){
    state=next;
    if(context){
      const now=context.currentTime;
      musicBus.gain.setTargetAtTime(state.volumes.music/100,now,.025);
      ambienceVolume.gain.setTargetAtTime(state.volumes.ambience/100,now,.025);
      bus.gain.setTargetAtTime(wantsEffects()?.74*state.volumes.effects/100:0,now,.016);
    }
    updateSound();
  }
  function unlock(){
    if(!wantsMusic()&&!wantsEffects()&&!wantsAmbience())return;
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(!AudioContext)return;
    try{
      if(!context){
        context=new AudioContext();
        context.addEventListener('statechange',updateSound);
        bus=context.createGain();
        bus.connect(context.destination);
        musicBus=context.createGain();
        musicBus.connect(context.destination);
        // Keep the whistle envelope independent of the player's ambience level.
        ambienceBus=context.createGain();
        ambienceVolume=context.createGain();
        ambienceBus.connect(ambienceVolume).connect(context.destination);
        noise=makeNoise(context);
        configure(state);
      }
      if(context.state==='running'){updateSound();return;}
      if(!resuming)resuming=context.resume().then(updateSound,()=>{}).finally(()=>{resuming=null;});
    }catch{}
  }
  function play(name){
    const sound=effects[name];
    if(!sound||!wantsEffects()||!context)return;
    const schedule=()=>{
      if(!wantsEffects()||context.state!=='running')return;
      const now=context.currentTime;
      if(name==='whistle'){
        const volume=ambienceBus.gain;
        volume.cancelScheduledValues(now);
        volume.setTargetAtTime(.17,now,.018);
        volume.setTargetAtTime(1,now+.43,.13);
      }
      sound(context,bus,noise,now+.008);
    };
    if(context.state==='running')schedule();
    else if(resuming)resuming.then(schedule);
  }
  return {configure,unlock,play,setEnvironment};
}
