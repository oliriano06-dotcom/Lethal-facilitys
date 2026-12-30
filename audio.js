let ctx,out;
export function initAudio(){if(!ctx){ctx=new AudioContext();out=ctx.createGain();out.connect(ctx.destination);}ctx.resume();}
export function sound(freq,dur=.15,type='sine',pos=null,vol=.3,end=freq/2){
  if(!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);
  if(pos){const p=new PannerNode(ctx,{panningModel:'HRTF',maxDistance:25,distanceModel:'linear',positionX:pos.x,positionY:pos.y,positionZ:-pos.z});g.connect(p).connect(out);}else g.connect(out);
  o.start();o.stop(t+dur);
}
export function listen(p,f){const l=ctx?.listener;if(!l?.positionX)return;l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=-p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=-f.z;}
export const thump=(surface,p)=>sound({metal:320,water:180,concrete:110}[surface]||110,.12,surface==='metal'?'square':'sine',p,.25);
export const alarm=()=>sound(880,.6,'sawtooth',null,.15,440);
export const grind=p=>sound(70,.3,'sawtooth',p,.5,45);
export const screech=()=>sound(1400,.8,'sawtooth',null,.4,200);
const voices=new Map();
export function addVoice(id,stream,local=false){
  initAudio();const src=ctx.createMediaStreamSource(stream),an=ctx.createAnalyser(),v={stream,an,buf:new Float32Array(512),clip:null,next:0,panner:null};
  an.fftSize=512;src.connect(an);
  if(!local){const a=new Audio();a.srcObject=stream;a.muted=true;a.play().catch(()=>{});
    v.panner=new PannerNode(ctx,{panningModel:'HRTF',distanceModel:'linear',maxDistance:25});src.connect(v.panner).connect(out);}
  voices.set(id,v);
}
export const removeVoice=id=>{voices.get(id)?.panner?.disconnect();voices.delete(id);};
export function level(id){const v=voices.get(id);if(!v)return 0;v.an.getFloatTimeDomainData(v.buf);return Math.sqrt(v.buf.reduce((s,x)=>s+x*x,0)/512);}
export function placeVoice(id,p){const n=voices.get(id)?.panner;if(n){n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=-p.z;}}
export function recordClips(){
  for(const [id,v] of voices){
    if(performance.now()<v.next||level(id)<.04||!window.MediaRecorder)continue;
    v.next=performance.now()+12000;const r=new MediaRecorder(v.stream),parts=[];
    r.ondataavailable=e=>parts.push(e.data);
    r.onstop=async()=>{try{v.clip=await ctx.decodeAudioData(await new Blob(parts).arrayBuffer());}catch(e){console.warn(e);}};
    r.start();setTimeout(()=>r.stop(),3000);
  }
}
export function playMimic(id,p){
  const clip=voices.get(id)?.clip;if(!clip){sound(300,1.2,'triangle',p,.3,220);return;}
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),d=ctx.createWaveShaper();
  s.buffer=clip;s.playbackRate.value=.92;f.type='bandpass';f.frequency.value=1300;f.Q.value=2;
  d.curve=Float32Array.from({length:256},(_,i)=>Math.tanh((i/128-1)*6));
  const n=new PannerNode(ctx,{panningModel:'HRTF',distanceModel:'linear',maxDistance:28,positionX:p.x,positionY:p.y,positionZ:-p.z});
  s.connect(f).connect(d).connect(n).connect(out);s.start();
}
