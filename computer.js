const V=BABYLON.Vector3;
export function createComputer(scene,entries,status){
  const paint=(c,glow=0)=>{const m=new BABYLON.StandardMaterial('pc',scene);m.diffuseColor=BABYLON.Color3.FromHexString(c);m.emissiveColor=m.diffuseColor.scale(glow);return m;};
  const box=(w,h,d,x,y,z,mat,name='pcPart')=>{const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=mat;return m;};
  box(.8,.1,1.6,5.3,.8,-3.8,paint('#555a5e',.15));
  for(const z of [-4.5,-3.1])box(.7,.75,.1,5.3,.38,z,paint('#33383b',.1));
  box(.1,.95,1.45,5.66,1.55,-3.8,paint('#15181a'));
  const screen=BABYLON.MeshBuilder.CreatePlane('screen',{width:1.35,height:.85},scene);screen.position.set(5.6,1.55,-3.8);screen.rotation.y=Math.PI/2;
  const tex=new BABYLON.DynamicTexture('screenTex',{width:640,height:400},scene),sm=paint('#000000');sm.emissiveTexture=tex;sm.disableLighting=true;screen.material=sm;
  box(.6,.04,.6,4.6,.3,-2,paint('#2a6b45',.5));
  let index=0,page='viewer',model=null;
  function draw(){
    const c=tex.getContext();c.fillStyle='#04140a';c.fillRect(0,0,640,400);c.fillStyle='#55ff88';c.font='bold 40px monospace';
    const lines=page==='viewer'?['MONSTER VIEWER '+(index+1)+'/'+entries.length,'',entries[index].name,...entries[index].info]:['FACILITY STATUS','',...status()];
    lines.forEach((t,i)=>c.fillText(t,28,55+i*46));tex.update();
  }
  function show(){
    model?.dispose();const e=entries[index];
    model=e.node.instantiateHierarchy(null,{doNotInstantiate:true});model.rotationQuaternion=null;model.position.set(4.6,.33,-2);model.scaling.scaleInPlace(.55);
    model.getChildMeshes().forEach(m=>m.isVisible=true);page='viewer';draw();
  }
  const buttons=[['PREV',-4.3,()=>{index=(index+entries.length-1)%entries.length;show();}],['STATUS',-3.8,()=>{page='status';draw();}],['NEXT',-3.3,()=>{index=(index+1)%entries.length;show();}]].map(([label,z,press])=>{
    const b=box(.18,.07,.34,5.02,.89,z,paint('#e0a81e',.6),'btn');b.metadata=press;
    const t=new BABYLON.DynamicTexture('bt',{width:256,height:80},scene);t.drawText(label,null,56,'bold 46px monospace','#fff','#111',true);
    const q=BABYLON.MeshBuilder.CreatePlane('btnLabel',{width:.34,height:.11},scene);q.position.set(4.9,.78,z);q.rotation.y=Math.PI/2;const qm=paint('#000000');qm.emissiveTexture=t;qm.disableLighting=true;q.material=qm;
    return b;
  });
  show();let wait=0;
  return {buttons,update(dt){model.rotation.y+=dt*.8;wait-=dt;if(page==='status'&&wait<0){wait=.5;draw();}}};
}
