import {thump,initAudio} from './audio.js';
const V=BABYLON.Vector3;
export async function createPlayer(scene,canvas,map,onLight,onSlap,onEnterVR){
  const rig=new BABYLON.TransformNode('rig',scene);rig.position.copyFrom(map.spawn);
  const cam=new BABYLON.UniversalCamera('cam',new V(0,1.6,-2),scene);cam.minZ=.05;cam.fov=1.2;cam.inertia=0;cam.angularSensibility=455;cam.inputs.removeByType('FreeCameraKeyboardMoveInput');cam.attachControl(canvas,true);
  const vel=new V(),keys={},H={};let canVR=false;navigator.xr?.isSessionSupported('immersive-vr').then(ok=>canVR=ok).catch(()=>{});let hist=[],wasTouch=false,grounded=false,wall=false,surface='concrete',xr=null;
  addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault();if(e.code==='KeyF'&&!e.repeat)onLight();});
  addEventListener('keyup',e=>keys[e.code]=false);
  canvas.addEventListener('click',()=>{initAudio();canvas.requestPointerLock();});
  try{
    xr=await scene.createDefaultXRExperienceAsync({disableTeleportation:true,disableNearInteraction:true,disablePointerSelection:true});
    xr.baseExperience?.onStateChangedObservable.add(s=>{if(s===BABYLON.WebXRState.IN_XR){initAudio();vel.setAll(0);xr.baseExperience.sessionManager.session.addEventListener('selectstart',initAudio);const c=xr.baseExperience.camera;c.parent=rig;c.position.x=0;c.position.z=0;onEnterVR();}});
    xr.input?.onControllerAddedObservable.add(c=>c.onMotionControllerInitObservable.add(mc=>{
      const mesh=BABYLON.MeshBuilder.CreateSphere('hand',{diameter:.14},scene);mesh.isVisible=false;
      for(const id of ['x-button','a-button'])mc.getComponent(id)?.onButtonStateChangedObservable.add(b=>{if(b.changes.pressed&&b.pressed){onLight();mc.pulse?.(.4,30)?.catch?.(()=>{});}});
      H[c.inputSource.handedness]={c,mc,mesh,on:false,pin:new V(),off:null};
    }));
  }catch(e){console.warn('WebXR unavailable',e);}
  const inVR=()=>xr?.baseExperience?.state===BABYLON.WebXRState.IN_XR;
  const camera=()=>inVR()?xr.baseExperience.camera:cam;
  // Collision and movement follow gorilla-locomotion.html
  function push(p,r){
    let o=null;const add=(x,y,z)=>{o??=new V();o.x+=x;o.y+=y;o.z+=z;};
    const g=map.ground(p,rig.position.y);if(p.y<g+r){add(0,g+r-p.y,0);surface='concrete';}
    for(const c of map.solids){
      if(c.floor||!c.m.isEnabled())continue;
      const q=V.Maximize(c.min,V.Minimize(p,c.max)),d=p.subtract(q),l=d.length();
      if(l<r){surface=c.surface;if(l>1e-5){const k=(r-l)/l;add(d.x*k,d.y*k,d.z*k);}else add(0,r,0);}
    }
    return o;
  }
  function update(dt){
    dt=Math.min(.033,dt||.016);
    const vr=inVR(),before=rig.position.clone(),list=vr?Object.values(H):[];let touch=false;
    const camOff=vr?camera().globalPosition.subtract(rig.position):new V(0,1.6,0);
    for(const h of list){const n=h.c.grip||h.c.pointer;n.computeWorldMatrix(true);const off=n.getAbsolutePosition().subtract(rig.position);h.speed=h.off?V.Distance(off,h.off)/dt:0;h.off=off;}
    if(vr){
      for(const h of list){
        const p=rig.position.add(h.off),pu=push(p,.11);
        if(pu){
          if(!h.on){h.pin.copyFrom(p.add(pu));thump(surface,h.pin);h.mc.pulse?.(.5,40)?.catch?.(()=>{});if(h.speed>2.5)onSlap(h.pin);}
          rig.position.copyFrom(h.pin.subtract(h.off));h.on=true;touch=true;
        }else h.on=false;
      }
      if(touch){
        if(!wasTouch)hist.length=0;
        hist.push(rig.position.subtract(before).scale(1/dt));if(hist.length>6)hist.shift();
        vel.setAll(0);hist.forEach(v=>vel.addInPlace(v));vel.scaleInPlace(1.1/hist.length);
        if(vel.length()>7.5)vel.normalize().scaleInPlace(7.5);
      }else{vel.y-=9.8*dt;vel.scaleInPlace(1-.08*dt);rig.position.addInPlace(vel.scale(dt));}
    }else{
      const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),sd=(keys.KeyD?1:0)-(keys.KeyA?1:0),f=cam.getDirection(V.Forward());f.y=0;f.normalize();
      const r=V.Cross(V.Up(),f),want=f.scale(fw).add(r.scale(sd)).scale(6.5),k=Math.min(1,(grounded?12:2)*dt);
      vel.x+=(want.x-vel.x)*k;vel.z+=(want.z-vel.z)*k;
      if(keys.ShiftLeft&&wall)vel.set(0,fw*3.2,0);else vel.y-=9.8*dt;
      if(keys.Space&&grounded)vel.y=6.5;
      rig.position.addInPlace(vel.scale(dt));
    }
    wasTouch=touch;grounded=wall=false;
    const hr=vr?.2:.3,offs=vr?[0,-.35]:[0,-.6,-1.25];
    for(let it=0;it<3;it++){
      const head=rig.position.add(camOff);
      for(const o of offs){
        const p=head.clone();p.y+=o;const pu=push(p,hr);if(!pu)continue;
        rig.position.addInPlace(pu);const n=pu.normalizeToNew(),vn=V.Dot(vel,n);
        if(vn<0){vel.subtractInPlace(n.scale(vn));if(vn<-4)onSlap(rig.position);}
        if(n.y>.6)grounded=true;else if(Math.abs(n.y)<.5)wall=true;
      }
    }
    if(vr&&grounded&&!touch){vel.x*=.85;vel.z*=.85;}
    if(rig.position.y<-30){rig.position.copyFrom(map.spawn);vel.setAll(0);}
    for(const h of list)h.mesh.position.copyFrom(rig.position.add(h.off));
    if(!vr)cam.position.set(rig.position.x,rig.position.y+1.6,rig.position.z);
  }
  return {rig,camera,update,inVR,leftHand:()=>inVR()?H.left?.mesh.position:null,
    // Left then right: position, rotation and curl (thumb, pointer, middle) from each controller.
    poses(){
      if(!inVR()||!H.left||!H.right)return null;
      return [H.left,H.right].map((h,i)=>{
        const m=h.c.pointer.computeWorldMatrix(true),s=i?1:-1;
        const y=V.TransformNormal(V.Forward(),m).normalize(),x=V.TransformNormal(V.Up(),m).normalize().scale(-s);
        const q=BABYLON.Quaternion.RotationQuaternionFromAxis(x,y,V.Cross(x,y));
        const get=id=>h.mc.getComponent(id);
        const want=[get(i?'a-button':'x-button')?.pressed?1:0,get('xr-standard-trigger')?.value||0,get('xr-standard-squeeze')?.value||0];
        h.curl??=[0,0,0];want.forEach((w,n)=>h.curl[n]+=(w-h.curl[n])*.35);
        return {pos:h.mesh.position.clone(),q,c:[...h.curl]};
      });
    },
    enterVR(){if(canVR&&!inVR())xr.baseExperience.enterXRAsync('immersive-vr','local-floor',xr.renderTarget).catch(e=>console.warn('Could not enter VR',e));},
    teleport(p){rig.position.copyFrom(p);if(inVR()){const o=camera().globalPosition.subtract(rig.position);o.y=0;rig.position.subtractInPlace(o);}vel.setAll(0);hist=[];for(const h of Object.values(H))h.on=false;},hands:()=>Object.values(H).map(h=>h.mesh.position)};
}
