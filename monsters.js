import {createGorilla} from './avatar.js';
import {pbr} from './materials.js';
import {createCrawler,createHollow,upgradeDesigns} from './horror.js';
import {grind} from './audio.js';
const V=BABYLON.Vector3;
export function createWatcher(scene,map){
  const g=createGorilla(scene,pbr(scene,'stone',[130,128,120],{noise:110,bump:8}),'','#ffffff');
  const home=new V(26,0,22);g.root.position.copyFrom(home);g.root.scaling.setAll(1.25);
  let stare=0,blink=0,snd=0;
  const solid=new Set(map.solids.map(s=>s.m));
  function seen(p){
    if(V.Distance(p.eye,g.root.position)>25)return false;
    const M=BABYLON.Matrix,[fov,aspect]=p.lens;
    const planes=BABYLON.Frustum.GetPlanes(M.LookAtLH(p.eye,p.eye.add(p.dir),V.Up()).multiply(M.PerspectiveFovLH(fov,aspect,.05,100)));
    return [.2,1.2,1.75].some(y=>{
      const at=g.root.position.add(new V(0,y,0));
      if(planes.some(q=>q.dotCoordinate(at)<0))return false;
      const d=at.subtract(p.eye),len=d.length();
      return !scene.pickWithRay(new BABYLON.Ray(p.eye,d.normalize(),len),m=>solid.has(m)&&m.isEnabled())?.hit;
    });
  }
  return {g,
    reset(){g.root.position.copyFrom(home);},
    think(dt,players){
      blink=Math.max(0,blink-dt);
      const watched=blink===0&&players.some(seen);
      stare=watched?stare+dt:0;if(stare>6){blink=.8;stare=0;}
      let t=null,bd=30;for(const p of players){const d=V.Distance(p.feet,g.root.position);if(!p.safe&&d<bd){bd=d;t=p;}}
      if(!watched&&t){
        const d=t.feet.subtract(g.root.position);d.y=0;d.normalize();
        const from=g.root.position.add(new V(0,1,0)),hit=scene.pickWithRay(new BABYLON.Ray(from,d,.8),m=>solid.has(m)&&m.isEnabled());
        const move=hit?.hit?new V(d.z,0,-d.x):d;
        g.root.position.addInPlace(move.scale(5*dt));g.root.rotation.y=Math.atan2(d.x,d.z);
        snd-=dt;if(snd<0){grind(g.root.position);snd=.3;}
      }
      return blink>0;
    }
  };
}

export function createStalkers(scene,map,watcher){
  const solid=new Set(map.solids.map(s=>s.m)),isSolid=m=>solid.has(m)&&m.isEnabled();
  const ray=(a,b)=>{const d=b.subtract(a),l=d.length();return scene.pickWithRay(new BABYLON.Ray(a,d.normalize(),l),isSolid)?.hit;};
  function walk(node,to,speed,dt){
    const d=to.subtract(node.position);d.y=0;if(d.length()<.4)return true;d.normalize();
    const from=node.position.add(new V(0,1,0));
    const free=[0,.8,-.8,1.6,-1.6].map(a=>new V(d.x*Math.cos(a)+d.z*Math.sin(a),0,d.z*Math.cos(a)-d.x*Math.sin(a))).find(v=>!ray(from,from.add(v.scale(.9))));
    if(free){node.position.addInPlace(free.scale(speed*dt));node.rotation.y=Math.atan2(free.x,free.z);}
    return false;
  }
  const skin=(name,rgb)=>pbr(scene,name,rgb,{noise:80,bump:7});
  const mimic=createGorilla(scene,skin('shadow',[24,20,28]),'','#771111');
  mimic.root.scaling.set(.85,1.45,.85);
  const pale=skin('pale',[170,165,150]),cave=createGorilla(scene,pale);
  cave.root.scaling.set(.78,1.05,.78);
  cave.head.getChildren(n=>n.name==='eye').forEach(e=>e.dispose());
  const part=(m,parent,x,y,z)=>{m.parent=parent;m.position.set(x,y,z);m.material=pale;return m;};
  for(const s of [-1,1])part(BABYLON.MeshBuilder.CreateSphere('ear',{diameter:.42},scene),cave.head,s*.28,.12,0).scaling.set(.35,1.2,.7);
  for(let i=0;i<4;i++)part(BABYLON.MeshBuilder.CreateTorus('rib',{diameter:.62-i*.05,thickness:.035,tessellation:24},scene),cave.root,0,1-i*.11,.03).scaling.z=.8;
  const walker=createPaleure(scene),pHome=new V(27,0,-24);let roamP=pHome;
  const crawler=createCrawler(scene),hollow=createHollow(scene),cHome=new V(-24,0,20),hHome=new V(20,0,28);let roamC=cHome;
  const mHome=new V(-26,0,30),lHome=new V(12,0,-24);
  let lure=3,target=null,roam=mHome,chasing=false;
  const reset=()=>{crawler.root.position.copyFrom(cHome);hollow.root.position.copyFrom(hHome);roamC=cHome;walker.root.position.copyFrom(pHome);roamP=pHome;mimic.root.position.copyFrom(mHome);cave.root.position.copyFrom(lHome);target=null;};
  reset();
  upgradeDesigns(scene,watcher,mimic,cave,walker);
  return {mimic,cave,pale:walker,crawler,hollow,reset,
    hear(p){if(V.Distance(p,cave.root.position)<18)target=new V(p.x,0,p.z);},
    think(dt,players,speak){
      const m=mimic.root,near=players.filter(p=>!p.safe).sort((a,b)=>V.Distance(a.feet,m.position)-V.Distance(b.feet,m.position))[0];
      const dist=near?V.Distance(near.feet,m.position):99,eyes=m.position.add(new V(0,1.8,0));
      if(dist<6&&!ray(eyes,near.eye)){if(!chasing)speak(null);chasing=true;walk(m,near.feet,4.5,dt);}
      else{
        chasing=false;lure-=dt;
        if(near&&dist<20&&ray(eyes,near.eye)){if(lure<0){speak(near.id);lure=9;}}
        else if(walk(m,roam,1.5,dt)||Math.random()<dt*.1)roam=near&&dist<25?near.feet.clone():new V(-30+Math.random()*22,0,19+Math.random()*14);
      }
      const p=walker.root,prey=players.filter(o=>!o.safe).sort((a,b)=>V.Distance(a.feet,p.position)-V.Distance(b.feet,p.position))[0];
      if(prey&&V.Distance(prey.feet,p.position)<14&&!ray(p.position.add(new V(0,2,0)),prey.eye))walk(p,prey.feet,4.2,dt);
      else if(walk(p,roamP,1.8,dt)||Math.random()<dt*.15)roamP=new V(8+Math.random()*22,0,-28+Math.random()*56);
      const closest=(node,list)=>list.sort((a,b)=>V.Distance(a.feet,node.position)-V.Distance(b.feet,node.position))[0];
      const c=crawler.root,snack=closest(c,players.filter(o=>!o.safe));
      if(snack&&V.Distance(snack.feet,c.position)<11&&!ray(c.position.add(new V(0,.6,0)),snack.eye))walk(c,snack.feet,5,dt);
      else if(walk(c,roamC,2.5,dt)||Math.random()<dt*.2)roamC=new V(-30+Math.random()*22,0,-12+Math.random()*34);
      const h=hollow.root,lit=closest(h,players.filter(o=>!o.safe&&o.lit)),goal=lit&&V.Distance(lit.feet,h.position)<30?lit.feet:hHome,d=goal.subtract(h.position);d.y=0;
      if(d.length()>.3){h.rotation.y=Math.atan2(d.x,d.z);h.position.addInPlace(d.normalize().scale((goal===hHome?1:2.4)*dt));}
      if(target){if(walk(cave.root,target,6,dt))target=null;}else walk(cave.root,lHome,1,dt);
    }
  };
}

export function createPaleure(scene){
  const root=new BABYLON.TransformNode('paleure',scene);
  const flat=(n,c,glow)=>{const m=new BABYLON.PBRMaterial(n,scene);m.albedoColor=BABYLON.Color3.FromHexString(c);m.metallic=0;m.roughness=.8;if(glow)m.emissiveColor=m.albedoColor.scale(glow);return m;};
  const skin=flat('paleSkin','#e6e0d2',.08),dark=flat('paleDark','#050505');
  const add=(m,parent,x,y,z,mat=skin)=>{m.parent=parent;m.position.set(x,y,z);m.material=mat;return m;};
  const ball=(d,parent,x,y,z,mat)=>add(BABYLON.MeshBuilder.CreateSphere('p',{diameter:d,segments:10},scene),parent,x,y,z,mat);
  const limb=(x,y,len,top,bottom)=>{
    const joint=new BABYLON.TransformNode('joint',scene);joint.parent=root;joint.position.set(x,y,0);
    add(BABYLON.MeshBuilder.CreateCylinder('p',{height:len,diameterTop:top,diameterBottom:bottom,tessellation:8},scene),joint,0,-len/2,0);
    ball(bottom*1.6,joint,0,-len,0);return joint;
  };
  const legs=[-1,1].map(s=>limb(s*.14,1.15,1.1,.13,.08)),arms=[-1,1].map(s=>limb(s*.27,1.75,1.15,.09,.05));
  ball(.3,root,0,1.18,0);
  add(BABYLON.MeshBuilder.CreateCylinder('p',{height:.66,diameterTop:.42,diameterBottom:.14,tessellation:10},scene),root,0,1.5,0);
  for(let i=0;i<4;i++)add(BABYLON.MeshBuilder.CreateTorus('p',{diameter:.4-i*.05,thickness:.025},scene),root,0,1.72-i*.11,0);
  add(BABYLON.MeshBuilder.CreateCylinder('p',{height:.2,diameter:.09},scene),root,0,1.9,0);
  const head=new BABYLON.TransformNode('h',scene);head.parent=root;head.position.y=2.12;
  ball(.34,head,0,0,0).scaling.set(.8,1.25,.85);
  for(const s of [-1,1])ball(.09,head,s*.065,.04,.125,dark);
  ball(.11,head,0,-.11,.11,dark).scaling.y=1.6;
  let last=new BABYLON.Vector3(),phase=0;
  return {root,head,headY:2.12,animate(dt){
    const moved=BABYLON.Vector3.Distance(root.position,last);last.copyFrom(root.position);
    const walking=moved>dt*.2&&moved<1;phase+=moved*3.5;
    legs.forEach((l,i)=>l.rotation.x=walking?Math.sin(phase+i*Math.PI)*.65:0);
    arms.forEach((a,i)=>a.rotation.x=walking?Math.sin(phase+(1-i)*Math.PI)*.4:0);
  }};
}
