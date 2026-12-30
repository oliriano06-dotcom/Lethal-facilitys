function canvas(scene,draw){const t=new BABYLON.DynamicTexture('t',256,scene,true);draw(t.getContext());t.update();return t;}
export function pbr(scene,name,rgb,{rough=.8,metal=0,noise=50,streak=false,bump=3,scale=2}={}){
  const h=new Float32Array(65536);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++)h[y*256+x]=streak?Math.sin(y*1.7)*.3+Math.random()*.4:Math.random()*.6+Math.sin(x/19)*Math.sin(y/23)*.4;
  const px=f=>canvas(scene,c=>{const d=c.createImageData(256,256);for(let i=0;i<65536;i++){d.data.set(f(i),i*4);d.data[i*4+3]=255;}c.putImageData(d,0,0);});
  const m=new BABYLON.PBRMaterial(name,scene);
  m.albedoTexture=px(i=>rgb.map(v=>v+(h[i]-.3)*noise));
  m.bumpTexture=px(i=>[128+(h[i]-h[(i+1)%65536])*bump*40,128+(h[i]-h[(i+256)%65536])*bump*40,255]);
  m.metallicTexture=px(i=>[0,255*Math.min(1,rough+(h[i]-.3)*.3),255*metal]);
  m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=true;
  m.metallic=1;m.roughness=1;m.maxSimultaneousLights=4;
  for(const t of [m.albedoTexture,m.bumpTexture,m.metallicTexture])t.uScale=t.vScale=scale;
  return m;
}
export const makeMaterials=s=>({
  concrete:pbr(s,'concrete',[105,108,104],{rough:.65,scale:4}),
  rust:pbr(s,'rust',[115,66,42],{rough:.6,metal:.6,noise:90}),
  rack:pbr(s,'rack',[80,90,96],{rough:.35,metal:.8,streak:true}),
  water:pbr(s,'water',[12,28,30],{rough:.05,metal:.4,noise:10,bump:1}),
  fur:pbr(s,'fur',[70,62,58],{rough:1,noise:110,bump:6})
});
