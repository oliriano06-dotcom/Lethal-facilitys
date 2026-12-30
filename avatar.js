const V=BABYLON.Vector3,clamp=BABYLON.Scalar.Clamp;
export function createGorilla(scene,fur,name='',eye='#553311'){
  const root=new BABYLON.TransformNode('g',scene);
  const blob=(x,y,z,sx,sy,sz,parent=root,mat=fur)=>{
    const m=BABYLON.MeshBuilder.CreateSphere('b',{diameter:1,segments:10,updatable:true},scene);
    const p=m.getVerticesData('position'),n=[];
    for(let i=0;i<p.length;i+=3){const k=1+.07*Math.sin(p[i]*23)*Math.sin(p[i+1]*19)*Math.sin(p[i+2]*17);p[i]*=k;p[i+1]*=k;p[i+2]*=k;}
    BABYLON.VertexData.ComputeNormals(p,m.getIndices(),n);m.updateVerticesData('position',p);m.updateVerticesData('normal',n);
    m.parent=parent;m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.material=mat;if(mat===fur)m.metadata='fur';return m;
  };
  blob(0,.85,0,.8,.75,.55);blob(0,.45,0,.5,.45,.4);
  for(const s of [-1,1]){blob(s*.42,1.05,0,.38,.34,.34);blob(s*.55,.75,.03,.22,.55,.22);blob(s*.6,.38,.12,.2,.48,.2);blob(s*.62,.13,.18,.25,.2,.27);blob(s*.22,.18,0,.26,.38,.3);}
  const head=new BABYLON.TransformNode('h',scene);head.parent=root;head.position.y=1.55;
  blob(0,0,0,.44,.44,.4,head);blob(0,.09,.15,.4,.11,.18,head);blob(0,-.1,.17,.27,.2,.2,head);
  const flat=(c,glow)=>{const m=new BABYLON.PBRMaterial('e',scene);m.albedoColor=BABYLON.Color3.FromHexString(c);m.roughness=.05;m.metallic=0;if(glow)m.emissiveColor=m.albedoColor;return m;};
  const white=flat('#ddd8cc'),iris=flat(eye,eye==='#ffffff'),black=flat('#050505');
  const eyes=[-1,1].map(s=>{const e=new BABYLON.TransformNode('eye',scene);e.parent=head;e.position.set(s*.085,.015,.185);
    const ball=(d,z,m)=>{const b=BABYLON.MeshBuilder.CreateSphere('b',{diameter:d},scene);b.parent=e;b.position.z=z;b.material=m;};
    ball(.085,0,white);ball(.045,.028,iris);ball(.022,.047,black);return e;});
  if(name){const t=new BABYLON.DynamicTexture('n',{width:256,height:64},scene);t.hasAlpha=true;t.drawText(name,null,46,'36px Impact','#fff','transparent');
    const q=BABYLON.MeshBuilder.CreatePlane('tag',{width:.8,height:.2},scene);q.parent=root;q.position.y=2.0;q.billboardMode=7;const m=new BABYLON.StandardMaterial('n',scene);m.diffuseTexture=m.emissiveTexture=t;m.useAlphaFromDiffuseTexture=true;q.material=m;}
  function look(targets){
    head.computeWorldMatrix(true);const at=head.getAbsolutePosition();let best=null,bd=15;
    for(const t of targets){const d=V.Distance(at,t);if(d<bd&&d>.1){bd=d;best=t;}}
    for(const e of eyes){
      let yaw=0,pitch=0;
      if(best){e.computeWorldMatrix(true);const l=V.TransformNormal(best.subtract(e.getAbsolutePosition()),BABYLON.Matrix.Invert(head.getWorldMatrix()));
        yaw=clamp(Math.atan2(l.x,l.z),-.61,.61);pitch=clamp(-Math.atan2(l.y,Math.hypot(l.x,l.z)),-.436,.436);}
      e.rotationQuaternion??=BABYLON.Quaternion.Identity();
      BABYLON.Quaternion.SlerpToRef(e.rotationQuaternion,BABYLON.Quaternion.FromEulerAngles(pitch,yaw,0),.2,e.rotationQuaternion);
    }
  }
  return {root,head,look,headY:1.55};
}

const FURS=['#a06a50','#ff7755','#6699ff','#77dd66'],HATS=['None','Hard hat','Night vision','Gas mask','Bucket'];
const cache={};
const mat=(scene,key,make)=>cache[key]??=make();
export function dress(scene,g,{f,h},fur,dark=1){
  const skin=mat(scene,'f'+f+dark,()=>{const m=fur.clone('fur'+f+dark);for(const k of ['albedoTexture','bumpTexture','metallicTexture'])m[k]=fur[k];m.albedoColor=BABYLON.Color3.FromHexString(FURS[f]).scale(dark);m.emissiveColor=m.albedoColor.scale(.07);return m;});
  g.root.getChildMeshes().filter(m=>m.metadata==='fur').forEach(m=>m.material=skin);
  g.hat?.dispose();g.hat=new BABYLON.TransformNode('hat',scene);g.hat.parent=g.head;
  const paint=c=>mat(scene,c,()=>{const m=new BABYLON.PBRMaterial(c,scene);m.albedoColor=BABYLON.Color3.FromHexString(c);m.metallic=.4;m.roughness=.6;return m;});
  const tube=(height,top,bottom,x,y,z,c,tilt=0)=>{const m=BABYLON.MeshBuilder.CreateCylinder('hatPart',{height,diameterTop:top,diameterBottom:bottom},scene);m.parent=g.hat;m.position.set(x,y,z);m.rotation.x=tilt;m.material=paint(c);};
  if(h===1){tube(.14,.26,.36,0,.25,0,'#e0a81e');tube(.02,.48,.48,0,.19,0,'#e0a81e');}
  if(h===2){tube(.05,.46,.46,0,.14,0,'#222222');for(const s of [-1,1])tube(.14,.08,.09,s*.08,.08,.24,'#1f6b32',Math.PI/2);}
  if(h===3){tube(.12,.22,.26,0,-.08,.24,'#333b33',Math.PI/2);tube(.08,.13,.13,0,-.12,.33,'#777777',Math.PI/2);}
  if(h===4){tube(.3,.34,.46,0,.3,0,'#7a4326');}
}
export function createWardrobe(scene,press){
  const buttons=[];
  const button=(z,key,value,color,label)=>{
    const b=BABYLON.MeshBuilder.CreateBox('btn',{size:.2},scene);b.position.set(-4.4,.9,z);
    const bm=new BABYLON.StandardMaterial('bm',scene);bm.emissiveColor=BABYLON.Color3.FromHexString(color).scale(.6);b.material=bm;
    if(label){const t=new BABYLON.DynamicTexture('lt',{width:256,height:64},scene);t.drawText(label,null,44,'30px Impact','#fff','#111',true);
      const q=BABYLON.MeshBuilder.CreatePlane('label',{width:.4,height:.1},scene);q.position.set(-4.4,1.1,z);q.rotation.y=-Math.PI/2;const qm=new BABYLON.StandardMaterial('qm',scene);qm.emissiveTexture=t;qm.disableLighting=true;q.material=qm;}
    b.metadata=()=>press(key,value);buttons.push(b);
  };
  FURS.forEach((c,i)=>button(1.5+i*.35,'f',i,i?c:'#8a7a70'));
  HATS.forEach((n,i)=>button(3.2+i*.55,'h',i,'#e0a81e',n));
  return buttons;
}

export function addArms(scene,g,fur){
  g.root.getChildMeshes().filter(m=>m.parent===g.root&&(Math.abs(m.position.x)>.5||(Math.abs(m.position.x)>.2&&m.position.y<.25))).forEach(m=>m.dispose());
  const V=BABYLON.Vector3;
  const arms=[-1,1].map(s=>{
    const a=BABYLON.MeshBuilder.CreateCylinder('arm',{height:1,diameterTop:.14,diameterBottom:.2},scene);
    const h=BABYLON.MeshBuilder.CreateSphere('fist',{diameter:.17},scene);
    // two-joint fingers: thumb, pointer, middle. The palm faces the hand's +Z.
    const fingers=[[-s*.07,0,.06,s*.8],[-s*.035,.065,.072,s*.06],[s*.035,.065,.078,-s*.06]].map(([x,y,len,tilt])=>{
      const joint=(parent,px,py)=>{
        const j=new BABYLON.TransformNode('knuckle',scene);j.parent=parent;j.position.set(px,py,0);
        const c=BABYLON.MeshBuilder.CreateCapsule('finger',{height:len+.03,radius:.027,tessellation:8},scene);
        c.parent=j;c.position.y=len/2;c.material=fur;c.metadata='fur';return j;
      };
      const base=joint(h,x,y),tip=joint(base,0,len);base.rotation.z=tilt;return {base,tip,tilt};
    });
    for(const m of [a,h]){m.parent=g.root;m.material=fur;m.metadata='fur';}
    a.rotationQuaternion=BABYLON.Quaternion.Identity();h.rotationQuaternion=BABYLON.Quaternion.Identity();return {s,a,h,fingers};
  });
  g.reach=(hands,pose)=>{
    const inv=BABYLON.Matrix.Invert(g.root.computeWorldMatrix(true)),rootInv=BABYLON.Quaternion.Inverse(BABYLON.Quaternion.RotationYawPitchRoll(g.root.rotation.y,0,0));
    arms.forEach(({s,a,h,fingers},i)=>{
      const to=V.TransformCoordinates(hands[i],inv),from=new V(s*.42,1.05,0),d=to.subtract(from),len=d.length()||.01;
      h.position.copyFrom(to);a.position.copyFrom(from.add(d.scale(.5)));a.scaling.y=len;
      const y=d.scale(1/len);
      let x=V.Right().subtract(y.scale(y.x));if(x.length()<.2)x=V.Forward().subtract(y.scale(y.z));x.normalize();
      BABYLON.Quaternion.RotationQuaternionFromAxisToRef(x,y,V.Cross(x,y),a.rotationQuaternion);
      // with a controller the hand copies its rotation, otherwise it lines up with the arm
      const p=pose?.[i];
      h.rotationQuaternion.copyFrom(p?rootInv.multiply(p.q):a.rotationQuaternion);
      fingers.forEach(({base,tip,tilt},n)=>{
        const c=p?.c[n]||0;
        base.rotation.x=c*(n?1.35:1);tip.rotation.x=c*(n?1.6:1.2);
        if(!n)base.rotation.z=tilt*(1-c*.65);
      });
    });
  };
}
