const V=BABYLON.Vector3;
function panel(scene,w,h,tw,th,x,y,z,draw){
  const t=new BABYLON.DynamicTexture('padTex',{width:tw,height:th},scene),m=new BABYLON.StandardMaterial('padMat',scene);
  const q=BABYLON.MeshBuilder.CreatePlane('padPanel',{width:w,height:h},scene);q.position.set(x,y,z);m.emissiveTexture=t;m.disableLighting=true;q.material=m;
  const paint=(...a)=>{draw(t.getContext(),...a);t.update();};paint();return {mesh:q,paint};
}
export function createCodePad(scene,joinRoom,getStatus){
  const X=-3.6;let code='',note='TYPE 4 LETTERS',shown='';
  const screen=panel(scene,1.3,.65,640,320,X,2.1,5.6,c=>{
    c.fillStyle='#04140a';c.fillRect(0,0,640,320);c.fillStyle='#55ff88';c.font='bold 36px monospace';
    ['ROOM COMPUTER','','CODE: '+(code+'____').slice(0,4),note,getStatus().slice(0,28)].forEach((s,i)=>c.fillText(s,24,48+i*56));
  });
  const keys=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ','DEL','JOIN','PUBLIC','LEAVE'];
  const press=k=>{
    note='TYPE 4 LETTERS';
    if(k==='DEL')code=code.slice(0,-1);
    else if(k==='JOIN'){if(code.length===4){joinRoom('lethal-facilities-'+code);note='JOINING '+code;}else note='NEED 4 LETTERS';}
    else if(k==='PUBLIC'){joinRoom('lethal-facilities-pub');note='JOINING PUBLIC';}
    else if(k==='LEAVE'){joinRoom(null);code='';note='PLAYING SOLO';}
    else if(code.length<4)code+=k;
    screen.paint();
  };
  const buttons=keys.map((k,i)=>{
    const x=X+(i%6-2.5)*.19,y=1.6-Math.floor(i/6)*.17;
    const b=BABYLON.MeshBuilder.CreateBox('btn',{width:.15,height:.13,depth:.08},scene);b.position.set(x,y,5.6);
    panel(scene,.14,.12,128,110,x,y,5.555,c=>{c.fillStyle=k.length>1?'#7a5200':'#222a2c';c.fillRect(0,0,128,110);c.fillStyle='#fff';c.textAlign='center';c.font='bold '+(k.length>1?30:66)+'px monospace';c.fillText(k,64,k.length>1?66:78);});
    b.metadata=()=>press(k);b.reach=.085;return b;
  });
  return {buttons,refresh(){const s=getStatus();if(s!==shown){shown=s;screen.paint();}}};
}
// Text that can be seen inside a headset: a wrist display and a warning in front of the face.
export function createVRHud(scene){
  const make=(name,w,h,tw,th,color,size)=>{
    const t=new BABYLON.DynamicTexture(name,{width:tw,height:th},scene),m=new BABYLON.StandardMaterial(name,scene);t.hasAlpha=true;
    const q=BABYLON.MeshBuilder.CreatePlane(name,{width:w,height:h},scene);m.emissiveTexture=m.opacityTexture=t;m.disableLighting=true;m.backFaceCulling=false;q.material=m;q.renderingGroupId=2;q.setEnabled(false);
    let old='';
    return {mesh:q,set(lines){const s=lines.join('|');if(s===old)return;old=s;const c=t.getContext();c.clearRect(0,0,tw,th);c.font='bold '+size+'px monospace';c.fillStyle=color;c.textAlign='center';lines.forEach((l,i)=>c.fillText(l,tw/2,size*1.2*(i+1),tw-10));t.update();}};
  };
  const wrist=make('wrist',.2,.1,512,256,'#55ff88',44),alert=make('alert',1,.25,1024,256,'#ff3322',80);
  return {update(on,camera,hand,info,message){
    wrist.mesh.setEnabled(on&&!!hand);alert.mesh.setEnabled(on&&!!message);if(!on)return;
    if(hand){wrist.mesh.position.copyFrom(hand).addInPlaceFromFloats(0,.13,0);wrist.mesh.billboardMode=7;wrist.set(info);}
    if(message){alert.mesh.position.copyFrom(camera.globalPosition).addInPlace(camera.getForwardRay().direction.scale(1.2)).addInPlaceFromFloats(0,.3,0);alert.mesh.billboardMode=7;alert.set([message]);}
  }};
}
