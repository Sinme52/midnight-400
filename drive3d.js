'use strict';
const Night3D=(()=>{
 const T=THREE;
 let renderer,scene,camera,mirror,target,road,street,player,rival,sky,area=-1,width,height,ratio,lowSpec=false,softGPU=false,last;
 const models=new Map();
 const views=['追走','ローアングル','ワイド'];
 function init(){
  const test=document.createElement('canvas').getContext('webgl2');
  if(test){
   const info=test.getExtension('WEBGL_debug_renderer_info');
   lowSpec=!!(info&&/SwiftShader|llvmpipe|software/i.test(test.getParameter(info.UNMASKED_RENDERER_WEBGL)));
   test.getExtension('WEBGL_lose_context')?.loseContext();
  }
  renderer=new T.WebGLRenderer({antialias:!lowSpec,alpha:false,powerPreference:'high-performance'});
  renderer.domElement.id='world';
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  softGPU=!!(debug&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)));
  scene=new T.Scene();GTModels.installLighting(scene);camera=new T.PerspectiveCamera(53,1,.095,480);mirror=camera.clone();
  scene.background=new T.Color(0x141d49);scene.fog=new T.FogExp2(0x222858,.0095);
  const city=new T.TextureLoader().load('assets/city.png');
  city.colorSpace=T.SRGBColorSpace;
  city.onUpdate=()=>{city.onUpdate=null;if(showroom)refreshDisplay()};
  sky=Workshop.plane(scene,Workshop.face(city,{fog:false}),0,0,-238,950,408);
  target=new T.WebGLRenderTarget(640,290,{depthBuffer:true});
  const noise=Workshop.tex(512,512,(g,w,h)=>{
    const pix=g.getImageData(0,0,w,h);
    for(let i=0;i<pix.data.length;i+=4){
     pix.data[i]=Math.random()*255;pix.data[i+1]=Math.random()*255;pix.data[i+2]=Math.random()*255;pix.data[i+3]=255
    }
    g.putImageData(pix,0,0)
  });noise.colorSpace=T.NoColorSpace;noise.wrapS=noise.wrapT=T.RepeatWrapping;
  road=Workshop.mesh(scene,new T.PlaneGeometry(25,635),new T.ShaderMaterial({
   uniforms:{reflected:{value:target.texture},grain:{value:noise},carZ:{value:0},otherZ:{value:0}},
   vertexShader:`varying vec3 P;varying vec4 clip;
   void main(){P=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(P,1.);gl_Position=clip;}`,
   fragmentShader:`uniform sampler2D reflected,grain;uniform float carZ,otherZ;
    varying vec3 P; varying vec4 clip;
    float paintLine(float value,float radius){return 1.-smoothstep(radius,radius+clamp(fwidth(value),.002,.17),abs(value));}
    vec3 tail(vec2 offset){
     float z=offset.y-2.1;
     float lamp=abs(abs(offset.x)-.59);
     float beam=exp(-lamp*3.7)*exp(-abs(z)*.38)*smoothstep(-.6,.5,z);
     return vec3(.98,.013,.069)*beam;
    }
    void main(){
     vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
     vec2 p=P.xz;
     float d=distance(P,cameraPosition),x=abs(p.x);
     vec3 n=texture2D(grain,p*vec2(.14,.32)).rgb-.5;
     vec3 a=texture2D(grain,p*vec2(.029,.081)).rgb-.5;
     vec3 b=texture2D(grain,p*vec2(.008,.011)).rgb-.5;
     float pool=clamp(.6+b.r*.4+a.b*.26,.1,1.);
     float grit=n.r+a.r*.38;
     vec2 offset=(n.xy+a.yz*.7+b.xy*.24)*vec2(.012,.097)*(.6+pool*.54);
     vec3 image=texture2D(reflected,uv+offset).rgb*.55+
      texture2D(reflected,uv+offset*.56).rgb*.27+texture2D(reflected,uv+offset*.3).rgb*.18;
     float ax=abs(x-1.78);
     float streak=1.-.23*exp(-abs(ax-.72)*5.);
     vec3 col=vec3(.006,.009,.024)*(1.+grit*.72)*streak;
     float mark=paintLine(x-4.51,.073)+paintLine(x-4.8,.033);
     mark+=paintLine(x,.065)*(1.-smoothstep(2.4,2.55,mod(p.y,6.)));
     mark+=paintLine(p.y+2.35,.1);
     if(abs(p.y+402.35)<1.)mark+=mod(floor(p.x*2.)+floor((p.y+402.35)*2.),2.);
     col+=vec3(.245,.31,.47)*mark*(.8+.55*grit);
     col+=image*pool*(.5+.65*grit);
     col+=vec3(.02,.1,.38)*exp(-abs(x-5.22)*2.4)*(.68+grit);
     col+=(tail(p-vec2(-1.78,carZ))+tail(p-vec2(1.78,otherZ)))*(.46+.45*grit);
     float lamps=exp(-abs(mod(p.y+8.,25.)-12.5)*.37);
     col+=vec3(.026,.044,.091)*lamps*(1.+grit)*x*.21;
     col=mix(col,vec3(.014,.022,.08),smoothstep(46.,205.,d));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
  }),0,0,-290);
  road.rotation.x=-Math.PI/2
 }
 function discard(obj){
  const mats=new Set();
  obj.traverse(o=>{
   if(!o.isMesh)return;
   if(o.geometry!==Workshop.cube&&o.geometry!==Workshop.square)o.geometry.dispose();
   mats.add(o.material)
  });
  for(const m of mats){if(m.map&&!m.transparent&&!m.map.userData.shared)m.map.dispose();m.dispose()}
 }
 function obtain(slot,id){
  const key=slot+id;
  if(!models.has(key)){
   if(models.size>=6){
    const oldest=[...models.keys()].find(k=>!models.get(k).root.parent);
    if(oldest){const old=models.get(oldest);if(old.release)old.release();else discard(old.root);models.delete(oldest)}
   }
   models.set(key,GTModels.vehicle(id))
  }
  return models.get(key)
 }
 function mount(r){
  if(!renderer)init();
  lowSpec=data.quality===1||(data.quality===0&&softGPU);
  document.getElementById('world').replaceWith(renderer.domElement);
  if(area!==chapter){
    if(street){scene.remove(street.root);discard(street.root)}
    area=chapter;street=district(area);scene.add(street.root)
  }
  if(player)scene.remove(player.root);
  if(rival)scene.remove(rival.root);
  player=obtain('p',r.s.c.id);
  player.root.position.x=-1.78;scene.add(player.root);
  rival=r.free?null:obtain('o',r.rid);
  if(rival){rival.root.position.x=1.78;scene.add(rival.root)}
  width=0;last=-1;
  r.view=data.view||0;
  if(!r.inspect)updateLabel(r);draw(r)
 }
 function updateLabel(r){
  const btn=document.querySelector('[data-do="camera"]');
  btn.title=views[r.view]+'　/　視点切替 C';btn.setAttribute('aria-label',btn.title);
  btn.querySelector('span').textContent=views[r.view]
 }
 function change(r){
  r.view=(r.view+1)%views.length;data.view=r.view;save();updateLabel(r);last=-1
 }
 function resize(w,h,moving,inspect){
  width=w;height=h;
  const detail=inspect&&data.quality!==1;
  const limit=detail?2600000:lowSpec?(moving?(softGPU?160000:560000):1000000):2100000;
  ratio=Math.min(detail?2:1.75,detail?2:(window.devicePixelRatio||1),Math.sqrt(limit/(w*h)));
  renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
  const factor=moving?.36:.56;
  target.setSize(Math.round(w*ratio*factor),Math.round(h*ratio*factor));
  camera.aspect=w/h
 }
 function draw(r){
  const el=renderer.domElement,w=el.clientWidth,h=el.clientHeight;
  if(!w||!h)return;
  const moving=lowSpec&&r.phase==='run';
  if(w!==width||h!==height||moving!==r.motion){resize(w,h,moving,r.inspect);last=-1;r.motion=moving}
  const s=r.s,d=s.x,op=r.opp(r.clock),refresh=last<0||d-(r.reflectionAt??-99)>12;
  if(r.phase==='ready'&&last===0&&sky.material.map.image)return;
  if(r.phase==='count'&&last===0&&lowSpec)return;
  last=sky.material.map.image?d:-1;
  const stop=r.phase!=="run"&&!r.inspect;
  player.update(d,s.acc,s.lock>.063&&s.v>9,s.rpm,stop);
  if(rival)rival.update(op,0,false,0,stop||op>=400);
  road.material.uniforms.carZ.value=-d+Workshop.length(s.c.id)-4.45;
  road.material.uniforms.otherZ.value=rival?-op+Workshop.length(r.rid)-4.45:900;
  // Give the orbit camera room on both sides, with buildings in both directions.
  const orbit=r.inspect;
  street.root.position.set(orbit?-1.78:0,0,orbit?100:0);
  street.cull(orbit?100:d,moving);
  const reverse=orbit&&Math.cos(r.angle)<0;
  sky.position.set(0,79,-d+(reverse?252:-252));sky.rotation.y=reverse?Math.PI:0;
  const aspect=w/h,portrait=aspect<1.24,fast=Math.min(s.v/59,1),wide=r.view===2,low=r.view===1;
  const offset=r.free?0:Math.max(0,1-Math.max(0,d-op)/14);
  const spread=wide?1.22:low?.88:1;
  const halfWidth=((portrait?3.58:3.79)+(portrait?0:.39)*offset)*spread;
  const dist=3.34+Math.max(0,1.57-aspect)*1.72;
  const angle=2*Math.atan(halfWidth/dist/aspect);
  camera.fov=angle*180/Math.PI+fast*3;
  const lift=low?.96:wide?2.56:1.69;
  const y=lift+(portrait?1.22:0)+Math.max(0,2.04-aspect)*.52+.13*fast;
  const center=-1.78+offset*(portrait?1.68:1.05);
  const shake=Math.sin(r.rt*45.7)*.0028*fast+Math.sin(r.rt*29)*.0016*Math.min(1,s.rpm/5000);
  camera.position.set(center,y+shake,-d+Workshop.length(s.c.id)-2.35+dist+.27*fast);
  const halfFov=camera.fov*Math.PI/360;
  camera.rotation.set(-Math.atan(y/(dist+.18)) + Math.atan(Math.tan(halfFov)*(portrait?.48:.79)),0,0);
  camera.rotation.order='YXZ';
  if(r.inspect){
   const side=orbit?Math.abs(Math.sin(r.angle)):Math.abs(r.angle);
   const radius=orbit?Math.min(6.62,5.05/Math.max(.01,side)):6.62,zCar=Workshop.length(s.c.id)/2-2.35;
   const targetZ=zCar+(.58+side*.35)*(orbit?Math.cos(r.angle):1);
   camera.position.set(-1.78+radius*Math.sin(r.angle),r.height,targetZ+radius*Math.cos(r.angle));
   camera.lookAt(-1.78,.788,targetZ);
   const vertical=2.82+.4*(r.height-1)+.49*side;
   const horizontal=(3.82+side*2.55)*Math.max(1,Workshop.length(s.c.id)/4.55);
   camera.fov=2*Math.atan(Math.max(vertical,horizontal/aspect)/(2*radius))*180/Math.PI;
  }
  camera.updateProjectionMatrix();
  // Reflect the entire street and both automobiles across the road plane.
  mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.x*=-1;
  if(!moving||refresh){
   r.reflectionAt=d;road.visible=false;
   if(moving){player.root.visible=false;if(rival)rival.root.visible=false}
   renderer.setRenderTarget(target);renderer.render(scene,mirror);
   player.root.visible=true;if(rival)rival.root.visible=true
  }
  road.visible=true;renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 return {mount,draw,change}
})();
function prepareScene(){
 try{Night3D.mount(race);return true}
 catch(error){
  console.error(error);audio?.ctx.close();audio=null;race=null;go(0);
  modal('<h2>3D表示を開始できません</h2><p>WebGL を利用できるブラウザで開いてください。ブラウザのハードウェアアクセラレーションもご確認ください。</p>'+link('close','閉じる','secondary wide'));return false
 }
}
const paint=r=>Night3D.draw(r);
