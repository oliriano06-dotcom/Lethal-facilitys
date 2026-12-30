import {createGorilla,addArms} from './avatar.js';
const V=BABYLON.Vector3;
const flat=(scene,hex)=>{const m=new BABYLON.StandardMaterial('x',scene);m.emissiveColor=BABYLON.Color3.FromHexString(hex);m.disableLighting=true;return m;};
export function sign(scene,text,x,y,z,w,ry=0,color='#ffcc33'){
  const t=new BABYLON.DynamicTexture('signTex',{width:512,height:96},scene);t.drawText(text,null,68,'bold 52px Impact',color,'#111',true);
  const q=BABYLON.MeshBuilder.CreatePlane('sign',{width:w,height:w*96/512},scene);q.position.set(x,y,z);q.rotation.y=ry;
  const m=new BABYLON.StandardMaterial('signMat',scene);m.emissiveTexture=t;m.disableLighting=true;m.backFaceCulling=false;q.material=m;return q;
}
export function createMannequin(scene,fur){
  const g=createGorilla(scene,fur);addArms(scene,g,fur);
  g.root.position.set(-5.1,.3,3.6);g.root.rotation.y=Math.PI/2;
  g.reach([new V(-4.95,.95,4.15),new V(-4.95,.95,3.05)]);
  const base=BABYLON.MeshBuilder.CreateCylinder('base',{height:.3,diameter:1},scene);base.position.set(-5.1,.15,3.6);base.material=flat(scene,'#3a3f42');
  sign(scene,'YOUR LOOK',-5.7,2.5,3.6,1.6,-Math.PI/2);
  return g;
}
export function createCredits(scene,map,fur){
  const Y=-3.5;
  for(const [x0,x1,z0,z1] of [[-4.4,-4,5.6,13],[5.6,6,5.6,13],[-4,5.6,13,13.4],[-4,3.4,5.4,5.6]]){
    const x=(x0+x1)/2,z=(z0+z1)/2,m=BABYLON.MeshBuilder.CreateBox('creditsWall',{width:x1-x0,height:3,depth:z1-z0},scene);m.position.set(x,Y+1.5,z);m.material=flat(scene,'#1b1d22');
    map.solids.push({m,surface:'concrete',min:new V(x0,Y,z0),max:new V(x1,-.5,z1)});
  }
  const floor=BABYLON.MeshBuilder.CreateGround('creditsFloor',{width:9.6,height:7.4},scene);floor.position.set(.8,Y+.02,9.3);floor.material=flat(scene,'#26151a');
  const light=new BABYLON.PointLight('creditsLight',new V(.8,-1,9),scene);light.intensity=20;light.range=14;
  const red=fur.clone('foxyFur');for(const k of ['albedoTexture','bumpTexture','metallicTexture'])red[k]=fur[k];
  red.albedoColor=new BABYLON.Color3(1,.12,.08);red.emissiveColor=new BABYLON.Color3(.22,.01,0);
  const foxy=createGorilla(scene,red,'Foxy');foxy.root.position.set(.8,Y,11);foxy.root.rotation.y=Math.PI;foxy.root.scaling.setAll(.85);
  const part=(m,parent,x,y,z)=>{m.parent=parent;m.position.set(x,y,z);m.material=red;return m;};
  for(const s of [-1,1])part(BABYLON.MeshBuilder.CreateSphere('ear',{diameter:.2},scene),foxy.head,s*.26,.04,0).scaling.z=.4;
  const tail=[0,1,2,3,4,5,6].map(i=>new V(.04*i*i*.4,.5+Math.max(0,i-3)*.22,-.2-Math.sin(i/6*Math.PI)*.7));
  part(BABYLON.MeshBuilder.CreateTube('tail',{path:tail,radius:.06},scene),foxy.root,0,0,0);
  sign(scene,'OWNER',.8,Y+2.05,11,1.9,0,'#ffd700').billboardMode=7;
  sign(scene,'CREDITS',-2,-.85,12.9,2.6);sign(scene,'Foxy  -  Owner',-2,-1.35,12.9,2.2,0,'#ff5544');
  sign(scene,'CREDITS  (stairs)',4.6,2.3,5.7,2);
  return {foxy};
}
