const V=BABYLON.Vector3;
export function buildMap(scene,mats){
  const solids=[];
  const box=(x,y,z,w,h,d,mat,surface='concrete')=>{const m=BABYLON.MeshBuilder.CreateBox('s',{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=mat;const s={m,surface,min:new V(x-w/2,y-h/2,z-d/2),max:new V(x+w/2,y+h/2,z+d/2)};solids.push(s);return s;};
  for(const [x0,x1,z0,z1] of [[-33,33,-33,1.4],[-33,33,5.6,37],[-33,3.6,1.4,5.6],[5.6,33,1.4,5.6]])box((x0+x1)/2,-.25,(z0+z1)/2,x1-x0,.5,z1-z0,mats.concrete).floor=true;
  const wall=(x,z,w,d,mat=mats.concrete,sf='concrete')=>box(x,2,z,w,4,d,mat,sf);
  wall(0,-32,66,1);wall(0,36,66,1);wall(-33,2,1,68);wall(33,2,1,68);
  for(const s of [-1,1]){
    wall(s*6,s*0+3.6,.5,4.8);wall(s*6,-3.6,.5,4.8);
    wall(s*3.6,-6,4.8,.5);wall(s*3.6,6,4.8,.5);
    wall(s*3,20,.5,28,mats.rust,'metal');
  }
  for(let i=0;i<14;i++)box(4.6,-3.5*(i+.5)/14-.2,1.4+(i+.5)*.3,2,.4,.3,mats.rust,'metal').floor=true;
  for(const x of [3.45,5.7])box(x,-1.3,3.65,.2,4.4,4.3,mats.concrete);
  const ground=(p,feet)=>p.x>3.4&&p.x<5.8&&p.z>1.4&&p.z<=5.6?-3.5*(p.z-1.4)/4.2:feet<-1.5?-3.5:0;
  const door=box(0,2,6,2.4,4,.5,mats.rust,'metal');
  for(const [x,z,w,d] of [[12,6,8,.5],[18,-2,.5,10],[24,8,.5,12],[14,-12,12,.5],[27,-6,8,.5],[11,16,10,.5],[-22,24,14,.5],[-12,29,.5,9]])wall(x,z,w,d,mats.rust,'metal');
  for(let x=-28;x<=-10;x+=4.5)for(const z of [-8,4,16])box(x,1.5,z,1,3,7,mats.rack,'metal');
  for(const z of [-2,10])box(-19,3.4,z,24,.3,.3,mats.rust,'metal');
  const water=BABYLON.MeshBuilder.CreateGround('w',{width:40,height:22},scene);water.position.set(0,.08,-20);water.material=mats.water;water.material.alpha=.8;
  for(const x of [-12,0,12])box(x,1,-18,1.5,2,1.5,mats.concrete);
  const glow=(name,x,y,z,w,h,d,c)=>{const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);const k=new BABYLON.StandardMaterial(name,scene);k.emissiveColor=BABYLON.Color3.FromHexString(c);m.material=k;return m;};
  const keypad=glow('keypad',2,1.2,5.65,.5,.6,.15,'#e0a81e');
  glow('heli',0,.12,32,4,.05,4,'#22aa55');
  const spots=[[28,1,28],[27,1,-10],[15,1,11],[-30,1,26],[-25,1,-2],[-12,1,10],[-28,1,-27],[14,1,-25],[8,1,-14],[30,1,3]].map(a=>new V(...a));
  const cards=[0,1,2,3].map(i=>glow('card'+i,0,1,0,.3,.2,.05,'#22ddff'));
  const light=(x,z,c,i)=>{const l=new BABYLON.PointLight('l',new V(x,3.5,z),scene);l.diffuse=BABYLON.Color3.FromHexString(c);l.intensity=i;l.range=24;return l;};
  const lamp=light(0,0,'#cfe0d0',25);light(18,4,'#ff2a1a',30);light(-19,6,'#4a7cff',30);light(0,-20,'#2a9a8a',25);light(0,22,'#ffb040',20);
  const sign=BABYLON.MeshBuilder.CreatePlane('sign',{width:5,height:.6},scene);sign.position.set(0,3.6,5.7);
  const t=new BABYLON.DynamicTexture('st',{width:1000,height:120},scene);t.drawText('LETHAL FACILITIES — SECTOR 04',null,80,'bold 58px Impact','#ffcc33','#111',true);
  const sm=new BABYLON.StandardMaterial('sm',scene);sm.emissiveTexture=t;sm.disableLighting=true;sign.material=sm;
  function placeCards(seed){const a=[...spots];cards.forEach(c=>{seed=(seed*9301+49297)%233280;c.position.copyFrom(a.splice(seed%a.length,1)[0]);});}
  return {solids,ground,door,keypad,cards,lamp,placeCards,spawn:new V(0,0,-2)};
}

export const inSafeZone=p=>(Math.abs(p.x)<6&&Math.abs(p.z)<6)||p.y<-1;
export function keepOut(p){
  if(Math.abs(p.x)>=6.6||Math.abs(p.z)>=6.6)return;
  if(Math.abs(p.x)>Math.abs(p.z))p.x=p.x<0?-6.6:6.6;else p.z=p.z<0?-6.6:6.6;
}
export function markSafeZone(scene){
  const m=new BABYLON.StandardMaterial('safeMat',scene);m.emissiveColor=new BABYLON.Color3(.05,.5,.2);m.alpha=.18;m.disableLighting=true;
  for(const [x,z,width,height] of [[0,-2.2,11.5,7.2],[-1.15,3.6,9.2,4.4]]){const g=BABYLON.MeshBuilder.CreateGround('safe',{width,height},scene);g.position.set(x,.02,z);g.material=m;}
  const t=new BABYLON.DynamicTexture('safeText',{width:512,height:96},scene);t.drawText('SAFE ZONE',null,70,'bold 60px Impact','#55ff88','#111',true);
  const q=BABYLON.MeshBuilder.CreatePlane('safeSign',{width:2.4,height:.45},scene);q.position.set(0,3.1,-5.7);q.rotation.y=Math.PI;
  const qm=new BABYLON.StandardMaterial('safeSignMat',scene);qm.emissiveTexture=t;qm.disableLighting=true;qm.backFaceCulling=false;q.material=qm;
}
