'use strict';
const GTModels=(()=>{
 const T=THREE,templates=[],loader=new KaguraLoader.GLTFLoader();
 const versions={'01-original':'初期3D','02-blender':'Blender','03-meshy':'Meshy AI','04-final':'最終調整'};
 const requested=new URLSearchParams(location.search).get('model');
 const embedded=!!window.GTAssets;
 const version=embedded?'04-final':location.protocol==='file:'?'01-original':
   Object.hasOwn(versions,requested)?requested:'04-final';
 const base='models/'+version+'/';
 let assets=window.GTAssets;
 delete window.GTAssets;

 async function read(file){
  const response=await fetch(base+file);
  if(!response.ok)throw Error(response.status+' '+base+file);
  return response;
 }
 function buffer(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s).buffer;
  const decoded=atob(s),bytes=new Uint8Array(decoded.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=decoded.charCodeAt(i);
  return bytes.buffer
 }
 async function load(){
  if(version==='01-original')return [];
  if(!embedded){
   try{
    assets=await (await read('cars.json')).json();
    if(!Array.isArray(assets)||assets.length!==fleet.length)throw Error('Invalid fleet');
   }catch(e){console.error(e);return fleet.map(c=>c.name)}
  }
  const failed=[];
  for(let id=0;id<assets.length;id++){
   const spec=assets[id];
   try{
    if(spec.name!==fleet[id].name||spec.radius!==fleet[id].radius)throw Error('Mismatched car data');
    const bytes=embedded?buffer(spec.bytes):await (await read(spec.file+'.glb')).arrayBuffer();
    const gltf=await loader.parseAsync(bytes,'');
    const car=gltf.scene.getObjectByName(id===0?'KaguraGT':'RaceCar');
    for(const name of ['Chassis','BrakeLights','Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR','RunningLights','BrakeCalipers','Shell']){
     if(!car?.getObjectByName(name))throw Error(spec.name+' missing '+name)
    }
    car.traverse(o=>{
     if(o.material?.name==='Moonstone')o.material.normalScale.multiplyScalar(.55);
     if(o.material?.name==='SmokedGlass')o.material.opacity=.73
    });
    templates[id]=car;
   }catch(e){console.error(e);failed.push(fleet[id].name)}
   if(embedded)delete spec.bytes;
   const msg=document.getElementById('loaded');
   if(msg)msg.textContent='車両を読み込み中　'+(id+1)+' / '+assets.length;
  }
  return failed;
 }
  function installLighting(scene){

  const env=Workshop.tex(512,256,(ctx,w,h)=>ctx.drawImage(Workshop.skyline.image,0,0,w,h));
  env.mapping=T.EquirectangularReflectionMapping;
  env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true;
  scene.environment=env;
  scene.add(new T.HemisphereLight(0xc6daff,0x525a8c,1.14));
  for(const [color,power,x,y,z] of [
   [0x82cbff,2.05,-1,.72,-.64],[0xff6299,1.85,1,.4,.35],[0xc5d9ff,1.25,-.15,.85,.85]
  ]){
   const lamp=new T.DirectionalLight(color,power);
   lamp.position.set(x,y,z);scene.add(lamp)
  }
 }

 function vehicle(id){
  if(version==='01-original')return OriginalWorkshop.vehicle(id);
  if(!templates[id])return Workshop.vehicle(id);
  const spec=assets[id],root=templates[id].clone(true),get=name=>root.getObjectByName(name);
  const wheels=['FL','FR','RL','RR'].map(s=>get('Wheel_'+s));
  const body=get('Chassis'),brake=get('BrakeLights');
  const shadow=Workshop.face(Workshop.fadeTexture(.42),{transparent:true,color:0,opacity:.98,depthWrite:false});
  Workshop.plane(root,shadow,0,.014,0,spec.width*1.78,spec.length*1.51).rotation.x=-Math.PI/2;
  const firelight=Workshop.light(0xff6724,2.6);
  const flames=spec.pipes.map(p=>Workshop.plane(body,firelight,...p,.51,.51));
  const glow=Workshop.light(0xff0024,.46);
  for(const [x,y,z,s] of spec.dots)Workshop.plane(body,glow,x,y,z,s,s);
  return {root,update(dist,a,fire,rpm,stop){
   root.position.z=-dist+spec.length/2-2.35;
   body.rotation.x=Math.min(.012,Math.max(-.008,a*.00125));
   body.position.y=.0008*Math.sin(rpm*.031+dist*6);
   for(const wheel of wheels)wheel.rotation.x=-dist/spec.radius;
   brake.visible=!!stop;glow.opacity=stop?.75:.37;
   for(const flame of flames)flame.visible=!!fire
  },release(){
   // Only per-instance materials are disposable. The imported mesh data is shared with the rival.
   shadow.map.dispose();shadow.dispose();firelight.dispose();glow.dispose()
  }}
 }
 return {ready:load(),vehicle,installLighting,version,versions,embedded}
})();
