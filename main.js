import {makeMaterials} from './materials.js';
import {buildMap,inSafeZone,keepOut,markSafeZone} from './map.js';
import {createPlayer} from './physics.js';
import {createGorilla,dress,createWardrobe,addArms} from './avatar.js';
import {createWatcher,createStalkers} from './monsters.js';
import {createComputer} from './computer.js';
import {createMannequin,createCredits} from './extras.js';
import {poseDeath,DEATH_TIME,NAMES} from './horror.js';
import {createCodePad,createVRHud} from './codepad.js';
import {createNetwork} from './network.js';
import {initAudio,listen,alarm,screech,sound,addVoice,removeVoice,level,placeVoice,recordClips,playMimic} from './audio.js';
const V=BABYLON.Vector3,$=id=>document.getElementById(id),canvas=$('c');
const engine=new BABYLON.Engine(canvas,true),scene=new BABYLON.Scene(engine);
scene.clearColor=new BABYLON.Color4(.01,.015,.02,1);scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogDensity=.035;scene.fogColor=new BABYLON.Color3(.02,.03,.035);
new BABYLON.HemisphericLight('h',V.Up(),scene).intensity=.25;
const mats=makeMaterials(scene),map=buildMap(scene,mats);
let lightOn=true,battery=100;
const player=await createPlayer(scene,canvas,map,()=>lightOn=!lightOn&&battery>5,p=>noise(p),()=>{if(!playing)join('lethal-facilities-pub');});
const torch=new BABYLON.SpotLight('t',V.Zero(),V.Forward(),.9,8,scene);torch.range=22;
const cone=BABYLON.MeshBuilder.CreateCylinder('cone',{height:6,diameterTop:0,diameterBottom:3,cap:BABYLON.Mesh.NO_CAP},scene);
cone.bakeTransformIntoVertices(BABYLON.Matrix.Translation(0,-3,0).multiply(BABYLON.Matrix.RotationX(-Math.PI/2)));
const cm=new BABYLON.StandardMaterial('cm',scene);cm.emissiveColor=new BABYLON.Color3(.8,.8,.6);cm.alpha=.035;cm.disableLighting=true;cm.backFaceCulling=false;cone.material=cm;
const cam0=player.camera();
const pipe=new BABYLON.DefaultRenderingPipeline('p',true,scene,[cam0]);pipe.grainEnabled=true;pipe.grain.intensity=12;pipe.imageProcessing.vignetteEnabled=true;pipe.imageProcessing.vignetteWeight=3;
new BABYLON.GlowLayer('g',scene,{mainTextureFixedSize:256}).intensity=.6;
const watcher=createWatcher(scene,map),stalk=createStalkers(scene,map,watcher.g),others=new Map();
function noise(p){if(caged||inSafeZone(p))return;if(net.isMaster())stalk.hear(p);else net.send(5,p.asArray());}
function speak(id,pos){if(id===null)screech();else playMimic(id===net.me()?'me':id,pos);}
const toggleMic=()=>$('mic').textContent=net.mute()?'Mic off':'Mic on';
const fresh=()=>({seed:1+Math.floor(Math.random()*1e5),got:0,open:0});
let state=fresh(),playing=false,caged=0,sendT=0,monT=0,alarmT=0,blinking=false,note='Offline';
function apply(s){state=s;map.placeCards(s.seed);map.cards.forEach((c,i)=>c.setEnabled(!(s.got&1<<i)));map.door.m.setEnabled(!s.open);}
function commit(s){apply(s);net.setState(s);}
function remote(n){if(!others.has(n)){const a=createGorilla(scene,mats.fur,'Gorilla '+n);addArms(scene,a,mats.fur);others.set(n,{a,eye:new V(0,-50,0),dir:V.Forward(),feet:new V(0,-50,0),safe:false,lens:[.8,1.6]});}return others.get(n);}
const net=createNetwork({
  status:t=>note=t,state:apply,first:()=>{if(net.isMaster())net.setState(state);},voice:addVoice,
  leave:n=>{removeVoice(n);others.get(n)?.a.root.dispose();others.delete(n);},
  event(code,d,actor){
    if(code===1){const o=remote(actor);o.feet.fromArray(d.f);o.eye.fromArray(d.e);o.dir.fromArray(d.d);o.safe=d.c;o.lens=d.l;o.lit=d.o;o.hands=d.h.map(a=>V.FromArray(a));o.pose=d.p?.map(([q,c])=>({q:BABYLON.Quaternion.FromArray(q),c}));if(o.k+''!==d.k+''){o.k=d.k;dress(scene,o.a,{f:d.k[0],h:d.k[1]},mats.fur);}}
    if(code===2){watcher.g.root.position.fromArray(d.p);watcher.g.root.rotation.y=d.r;blinking=d.b;if(d.w.f!==mimicLook.f||d.w.h!==mimicLook.h)wear(d.w);d.s.forEach(([x,z,r],i)=>{const g=monsters[i+1];g.root.position.set(x,0,z);g.root.rotation.y=r;});}
    if(code===4)speak(d.id,V.FromArray(d.p));
    if(code===5&&net.isMaster())stalk.hear(V.FromArray(d));
    if(code===6&&net.isMaster())sendHome(d);
  }
});
apply(state);
function join(room){initAudio();$('title').hidden=true;playing=true;player.teleport(new V(Math.random()*5-2.5,0,-1-Math.random()*2.5));if(!player.inVR())canvas.requestPointerLock?.()?.catch?.(()=>{});net.join(room);}
function switchRoom(room){
  net.leave();for(const [n,o] of others){removeVoice(n);o.a.root.dispose();}others.clear();
  state=fresh();apply(state);
  if(room)net.join(room);else note='Solo';
}
$('pub').onclick=()=>{player.enterVR();join('lethal-facilities-pub');};
$('priv').onclick=()=>{const c=$('code').value.toUpperCase();if(/^[A-Z]{4}$/.test(c))player.enterVR(),join('lethal-facilities-'+c);else $('code').focus();};
$('mic').onclick=toggleMic;addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)toggleMic();});
const self=createGorilla(scene,mats.fur),look={f:0,h:0};
let mimicLook={f:0,h:1};
const hideHead=()=>self.head.getChildMeshes().forEach(m=>m.isVisible=false);
const wear=k=>{mimicLook=k;dress(scene,stalk.mimic,k,mats.fur,.18);};
addArms(scene,self,mats.fur);dress(scene,self,look,mats.fur);hideHead();wear(mimicLook);
const mannequin=createMannequin(scene,mats.fur);dress(scene,mannequin,look,mats.fur);
const buttons=createWardrobe(scene,(k,v)=>{if(look[k]===v)return;look[k]=v;dress(scene,self,look,mats.fur);dress(scene,mannequin,look,mats.fur);hideHead();sound(500,.1,'square');});
canvas.addEventListener('mousedown',()=>{if(playing&&document.pointerLockElement){const hit=scene.pickWithRay(player.camera().getForwardRay(4),m=>m.name==='btn'&&m.isEnabled());hit?.pickedMesh?.metadata();}});
markSafeZone(scene);
let t=0,noiseT=0,ghost=null,scareT=0,headY=1.55;
const monsters=[watcher.g,stalk.mimic,stalk.cave,stalk.pale,stalk.crawler,stalk.hollow];
let deaths=0,escapes=0,killer=0,beat=0;
const sendHome=i=>i===0?watcher.reset():stalk.reset();
const credits=createCredits(scene,map,mats.fur);
const pad=createCodePad(scene,switchRoom,()=>note),vrHud=createVRHud(scene);
const points=scene.lights.filter(l=>l.getClassName()==='PointLight');
scene.skipPointerMovePicking=true;engine.setHardwareScalingLevel(1.25);
map.solids.forEach(s=>s.m.freezeWorldMatrix());
const computer=createComputer(scene,[
  {name:'THE WATCHER',node:watcher.g.root,info:['Stone. Freezes when seen.','Blink and it moves.']},
  {name:'THE MIMIC',node:stalk.mimic.root,info:['Copies voices.','Do not trust them.']},
  {name:'THE LISTENER',node:stalk.cave.root,info:['Blind. Hears you.','Whisper.']},
  {name:'PALEURE',node:stalk.pale.root,info:['Pale, thin, walks upright.','Break its line of sight.']},
  {name:'THE CRAWLER',node:stalk.crawler.root,info:['Fast. Lives in the racks.','Climb or hide.']},
  {name:'THE HOLLOW',node:stalk.hollow.root,info:['Passes through walls.','Turn your light OFF.']}
],()=>['Keycards: '+[0,1,2,3].filter(i=>state.got&1<<i).length+'/4','Players: '+(others.size+1),'Blast door: '+(state.open?'OPEN':'LOCKED'),'Deaths: '+deaths+'  Escapes: '+escapes]);
buttons.push(...pad.buttons,...computer.buttons);
scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(engine.getDeltaTime()/1000,.05);t+=dt;
  if(playing&&!ghost)player.update(dt);
  const c=player.camera(),eye=c.globalPosition.clone(),dir=c.getForwardRay().direction,feet=new V(eye.x,player.rig.position.y,eye.z);
  const pm=(c.rigCameras?.[0]||c).getProjectionMatrix().m,lens=[2*Math.atan(1/Math.abs(pm[5])),Math.abs(pm[5]/pm[0])];
  if(!playing&&!player.inVR()){c.position.set(Math.sin(t*.2)*4,2.2,-3);c.setTarget(new V(0,2,6));}
  listen(eye,dir);
  battery=Math.max(0,Math.min(100,battery+dt*(lightOn?-2:5)));if(!battery)lightOn=false;
  torch.position.copyFrom(eye);torch.direction.copyFrom(dir);torch.intensity=lightOn?35:0;
  cone.position.copyFrom(eye);cone.lookAt(eye.add(dir));cone.setEnabled(lightOn&&playing);
  const near=[...points].sort((a,b)=>V.DistanceSquared(a.position,eye)-V.DistanceSquared(b.position,eye));
  points.forEach(l=>l.setEnabled(near.indexOf(l)<2));
  map.lamp.intensity=Math.random()<.02?5:25;
  const heads=[...others.values()].map(o=>o.eye);
  for(const o of others.values()){V.LerpToRef(o.a.root.position,new V(o.eye.x,o.eye.y-1.55,o.eye.z),.5,o.a.root.position);o.a.root.rotation.y=Math.atan2(o.dir.x,o.dir.z);o.a.head.rotation.x=-Math.asin(o.dir.y);o.a.look([eye,...heads.filter(h=>h!==o.eye)]);}
  watcher.g.look(heads.concat(eye));monsters.forEach(g=>g.animate?.(dt));
  if(playing&&!ghost){
    const nearest=inSafeZone(feet)?99:Math.min(...monsters.map(g=>V.Distance(feet,g.root.position)));
    $('vig').style.opacity=Math.max(0,1-nearest/12)*.6;beat-=dt;
    if(nearest<12&&beat<0){sound(60,.14,'sine',null,.6,40);beat=.3+nearest/15;}
  }computer.update(dt);pad.refresh();credits.foxy.look([eye]);
  self.root.setEnabled(playing);
  const flat=Math.hypot(dir.x,dir.z)||1;
  self.root.position.set(eye.x-dir.x/flat*.15,eye.y-1.55,eye.z-dir.z/flat*.15);self.root.rotation.y=Math.atan2(dir.x,dir.z);
  self.head.rotation.x=-Math.asin(dir.y);self.look(heads);
  if(!playing)return;
  const vrHands=player.hands(),yaw=BABYLON.Matrix.RotationY(self.root.rotation.y);
  const pose=player.poses(),myHands=pose?pose.map(h=>h.pos):[-1,1].map(s=>V.TransformNormal(new V(s*.28,-.27,.6),yaw).add(eye));
  self.reach(myHands,pose);for(const o of others.values())if(o.hands)o.a.reach(o.hands,o.pose);
  for(const b of buttons){if(!b.isEnabled()){b.held=false;continue;}const on=player.hands().some(h=>V.Distance(h,b.getAbsolutePosition())<(b.reach||.18));if(on&&!b.held)b.metadata();b.held=on;}
  const reach=(p,r=1)=>[eye,feet.add(new V(0,.8,0)),...player.hands()].some(q=>V.Distance(q,p)<r);
  map.cards.forEach((m,i)=>{m.rotation.y+=dt;if(m.isEnabled()&&reach(m.position)){sound(660,.3,'triangle',null,.3,1320);commit({...state,got:state.got|1<<i});}});
  if(!state.open&&state.got===15&&reach(map.keypad.position,1.2))commit({...state,open:Date.now()});
  let msg=note;
  if(state.open){
    const left=30-(Date.now()-state.open)/1000;msg='Run north to the helicopter: '+Math.max(0,Math.ceil(left));
    alarmT-=dt;if(alarmT<0){alarm();alarmT=1;}
    const out=Math.abs(feet.x)<2.5&&feet.z>30;
    if(out||left<=0){note=out?'You escaped.':'Extraction failed.';if(out)escapes++;caged=0;player.teleport(map.spawn);watcher.reset();stalk.reset();commit(fresh());}
  }
  if(ghost){
    scareT-=dt;poseDeath(killer,ghost,Math.min(1,1-scareT/DEATH_TIME),eye,dir,headY);
    if(scareT<=0){ghost.dispose();ghost=null;$('vig').style.opacity=0;$('death').textContent='';player.teleport(map.spawn);caged=3;}
  }else if(inSafeZone(feet))caged=Math.max(0,caged-dt);
  else if(caged>0)caged=Math.max(0,caged-dt);
  else{
    const hit=monsters.findIndex(g=>V.Distance(feet,g.root.position)<1.3);
    if(hit>=0){
      headY=monsters[hit].headY;ghost=monsters[hit].root.instantiateHierarchy(null,{doNotInstantiate:true});ghost.rotationQuaternion=null;
      ghost.getChildMeshes().forEach(m=>{m.renderingGroupId=1;m.isVisible=true;});
      scareT=DEATH_TIME;caged=1;killer=hit;deaths++;ghost.base=ghost.scaling.clone();$('death').textContent=NAMES[hit]+' GOT YOU';screech();sound([60,900,200,1600,2400,120][hit],DEATH_TIME,['square','triangle','sawtooth','sawtooth','square','sine'][hit],null,.35,[30,100,1800,200,300,1200][hit]);$('vig').style.opacity=1;
      if(net.isMaster())sendHome(hit);else net.send(6,hit);
    }
  }
  for(const [n,o] of others)placeVoice(n,o.eye);
  stalk.mimic.look([eye,...heads]);recordClips();
  noiseT-=dt;if(noiseT<0&&level('me')>.05){noise(eye);noiseT=.5;}
  if(net.isMaster()){
    stalk.think(dt,[{id:net.me(),eye,feet,lit:lightOn,safe:!!caged||inSafeZone(feet)},...[...others].map(([id,o])=>({...o,id,safe:o.safe||inSafeZone(o.feet)}))],id=>{
      const p=stalk.mimic.root.position.add(new V(0,1.8,0));const k=others.get(id)?.k;wear(k?{f:k[0],h:k[1]}:{...look});speak(id,p);net.send(4,{id,p:p.asArray()});});
    blinking=watcher.think(dt,[{eye,dir,feet,lens,lit:lightOn,safe:!!caged||inSafeZone(feet)},...[...others.values()].map(o=>({...o,safe:o.safe||inSafeZone(o.feet)}))]);
    for(const g of monsters)keepOut(g.root.position);
    monT+=dt;if(monT>.05){monT=0;const p=watcher.g.root;net.send(2,{p:p.position.asArray(),r:p.rotation.y,b:blinking,w:mimicLook,s:monsters.slice(1).map(g=>[g.root.position.x,g.root.position.z,g.root.rotation.y])});}
  }
  $('blink').style.opacity=blinking?1:0;
  sendT+=dt;if(sendT>.04){sendT=0;net.send(1,{f:feet.asArray(),e:eye.asArray(),d:dir.asArray(),c:!!caged,l:lens,o:lightOn,p:pose?.map(h=>[h.q.asArray(),h.c]),h:(pose?myHands:[-1,1].map(s=>V.TransformNormal(new V(s*.55,-.85,.1),yaw).add(eye))).map(v=>v.asArray()),k:[look.f,look.h]});}
  $('bat').textContent='Battery '+Math.round(battery)+'%';$('keys').textContent='Keycards '+[0,1,2,3].filter(i=>state.got&1<<i).length+'/4';$('stat').textContent=msg;
  vrHud.update(player.inVR(),c,player.leftHand(),['Battery '+Math.round(battery)+'%',$('keys').textContent,msg.slice(0,19),msg.slice(19,38)],ghost?NAMES[killer]+' GOT YOU':state.open?msg:'');
});
engine.runRenderLoop(()=>scene.render());
player.enterVR();navigator.xr?.addEventListener('sessiongranted',()=>player.enterVR());
addEventListener('resize',()=>engine.resize());
