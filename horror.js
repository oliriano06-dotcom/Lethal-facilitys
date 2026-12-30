const V=BABYLON.Vector3;
const flat=(scene,hex,glow=0)=>{const m=new BABYLON.PBRMaterial('h'+hex,scene);m.albedoColor=BABYLON.Color3.FromHexString(hex);m.metallic=0;m.roughness=.6;if(glow)m.emissiveColor=m.albedoColor.scale(glow);return m;};
function cone(scene,parent,mat,x,y,z,h,d,rx=0,rz=0){
  const m=BABYLON.MeshBuilder.CreateCylinder('spike',{height:h,diameterTop:0,diameterBottom:d,tessellation:6},scene);
  m.parent=parent;m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.material=mat;return m;
}
const ball=(scene,parent,mat,d,x,y,z)=>{const m=BABYLON.MeshBuilder.CreateSphere('part',{diameter:d,segments:8},scene);m.parent=parent;m.position.set(x,y,z);m.material=mat;return m;};
function teeth(scene,head,z,y,w){
  const mouth=flat(scene,'#1a0000'),tooth=flat(scene,'#d8d0b0',.15);
  ball(scene,head,mouth,w,0,y,z-.03).scaling.set(1,.55,.5);
  for(let i=0;i<5;i++){const x=(i-2)*w*.17;cone(scene,head,tooth,x,y+w*.17,z+.03,.07,.028,Math.PI);cone(scene,head,tooth,x,y-w*.17,z+.03,.06,.028);}
}
const spine=(scene,root,mat,len)=>{for(let i=0;i<6;i++)cone(scene,root,mat,0,1.25-i*.14,-.3+i*.01,len,.09,-Math.PI/2);};
const claws=(scene,root,mat,x,y,z,len)=>{for(const s of [-1,1])for(let i=-1;i<2;i++)cone(scene,root,mat,s*x+i*.06,y,z,len,.04,2.4);};
export function upgradeDesigns(scene,watcher,mimic,cave,pale){
  const stone=flat(scene,'#77746a'),crack=flat(scene,'#ff5522',.8),black=flat(scene,'#0b090d'),bone=flat(scene,'#cfc6ac',.1);
  for(const s of [-1,1]){cone(scene,watcher.head,stone,s*.17,.25,0,.3,.13,0,-s*.5);for(let i=0;i<3;i++)cone(scene,watcher.root,stone,s*(.4+i*.08),1.3-i*.06,-.05,.25,.14,0,-s*.7);}
  [[.08,.98,.5],[-.14,.8,-.7],[.02,.64,.9]].forEach(([x,y,r])=>{const c=BABYLON.MeshBuilder.CreateBox('crack',{width:.025,height:.22,depth:.02},scene);c.parent=watcher.root;c.position.set(x,y,.285);c.rotation.z=r;c.material=crack;});
  teeth(scene,mimic.head,.24,-.11,.24);spine(scene,mimic.root,black,.35);claws(scene,mimic.root,bone,.62,.02,.28,.28);
  teeth(scene,cave.head,.24,-.1,.27);spine(scene,cave.root,bone,.18);claws(scene,cave.root,bone,.62,.03,.28,.18);
  teeth(scene,pale.head,.17,-.13,.17);claws(scene,pale.root,black,.27,.5,.04,.3);
}
export function createCrawler(scene){
  const root=new BABYLON.TransformNode('crawler',scene),skin=flat(scene,'#4a1f22'),dark=flat(scene,'#140808'),eye=flat(scene,'#ffdd22',1);
  ball(scene,root,skin,.7,0,.5,-.25).scaling.set(1,.7,1.3);
  const head=new BABYLON.TransformNode('h',scene);head.parent=root;head.position.set(0,.55,.3);
  ball(scene,head,skin,.4,0,0,0);
  for(const [x,y] of [[-.1,.07],[.1,.07],[-.05,.13],[.05,.13]])ball(scene,head,eye,.055,x,y,.17);
  teeth(scene,head,.19,-.08,.2);
  const legs=[];
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const j=new BABYLON.TransformNode('joint',scene);j.parent=root;j.position.set(s*.22,.5,.2-i*.22);
    const path=[new V(0,0,0),new V(s*.42,.28,0),new V(s*.72,-.5,0)];
    const t=BABYLON.MeshBuilder.CreateTube('leg',{path,radius:.035,tessellation:6},scene);t.parent=j;t.material=dark;legs.push(j);
  }
  const last=new V();let phase=0;
  return {root,head,headY:.55,animate(){const d=V.Distance(root.position,last);last.copyFrom(root.position);phase+=Math.min(d,.3)*9;legs.forEach((l,i)=>l.rotation.y=d>.001?Math.sin(phase+i*1.7)*.4:0);}};
}
export function createHollow(scene){
  const root=new BABYLON.TransformNode('hollow',scene),body=new BABYLON.TransformNode('float',scene);body.parent=root;
  const cloth=flat(scene,'#1d2630'),dark=flat(scene,'#000000'),fire=flat(scene,'#66ffdd',1),bone=flat(scene,'#cfc6ac',.15);
  const robe=BABYLON.MeshBuilder.CreateCylinder('robe',{height:1.3,diameterTop:.3,diameterBottom:.8,tessellation:12},scene);robe.parent=body;robe.position.y=.9;robe.material=cloth;
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;cone(scene,body,cloth,Math.cos(a)*.3,.12,Math.sin(a)*.3,.45,.18,Math.PI);}
  const head=new BABYLON.TransformNode('h',scene);head.parent=body;head.position.y=1.7;
  ball(scene,head,cloth,.48,0,.03,-.05);ball(scene,head,dark,.34,0,0,.07);
  for(const s of [-1,1])ball(scene,head,fire,.06,s*.07,.03,.23);
  for(const s of [-1,1])for(let i=0;i<3;i++)cone(scene,body,bone,s*(.34+i*.05),.95,.3,.34,.045,2.1);
  ball(scene,body,fire,.2,.45,1,.35);
  let t=0;
  return {root,head,headY:1.7,animate(dt){t+=dt;body.position.y=.15+Math.sin(t*2)*.12;body.rotation.z=Math.sin(t*1.3)*.08;}};
}
export const NAMES=['THE WATCHER','THE MIMIC','THE LISTENER','PALEURE','THE CRAWLER','THE HOLLOW'];
export const DEATH_TIME=2.2;
// Poses the killer for its own death scene. p runs from 0 to 1.
export function poseDeath(kind,g,p,eye,dir,headY){
  const yaw=Math.atan2(dir.x,dir.z),b=g.base,ease=Math.min(1,p*2.2),jit=()=>(Math.random()-.5)*.09;
  let dist=.75,side=0,up=0,tall=1,turn=0,roll=0;
  if(kind===0){up=(1-ease*ease)*3;if(ease===1){up=jit();side=jit();}}
  if(kind===1){dist=p<.7?2.6-p:.6;tall=1+Math.min(p,.7);side=p<.7?0:jit();}
  if(kind===2){const a=(1-ease)*2.4;side=Math.sin(a)*1.2;dist=.6+(1-Math.cos(a))*.6;roll=Math.sin(p*45)*.4;}
  if(kind===3){tall=1+p*.8;dist=p<.65?1.7:.55;up=p<.65?(tall-1)*.6:0;roll=p<.65?0:jit()*5;}
  if(kind===4){dist=p<.5?3-p*4.6:.6;up=p<.5?-1.3:-1.3+Math.min(1,(p-.5)*5)*1.3;side=p>.7?jit():0;}
  if(kind===5){turn=p*p*25;dist=1.8-p*1.25;up=Math.sin(p*9)*.15;}
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  g.scaling.set(b.x,b.y*tall,b.z);
  g.position.set(eye.x+fx*dist+fz*side,eye.y+up-headY*b.y*tall,eye.z+fz*dist-fx*side);
  g.rotation.set(0,yaw+Math.PI+turn,roll);
}
