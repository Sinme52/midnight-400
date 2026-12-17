// Local axes in metres: the road runs along -Z. All dimensions are for fictional cars.
const OriginalWorkshop=(()=>{
const T=THREE,pi=Math.PI;
const designs=[
 // colour / width / length / height / cabin rear / roof end / wing / light style / exhaust
 ['#dce5ff',1.88,4.60,1.36,1.57,.65,1,'rings',1],
 ['#e81e36',1.84,4.27,1.25,1.83,.35,2,'oval',2],
 ['#ffbe10',1.72,4.04,1.45,1.98,1.44,3,'tall',1],
 ['#184ef5',1.85,4.52,1.46,1.62,.79,4,'split',2],
 ['#7030a9',1.79,4.46,1.29,1.66,.47,0,'blade',1],
 ['#ff6911',1.87,4.30,1.32,1.86,.36,0,'sweep',2],
 ['#747986',1.98,4.71,1.37,1.83,.51,2,'rings',4],
 ['#2c2837',2.00,5.03,1.36,1.35,.64,0,'bars',2],
 ['#00afae',1.76,3.94,1.24,1.25,.65,0,'oval',1],
 ['#901137',1.82,4.75,1.42,1.57,.88,0,'split',2],
 ['#bbb9ca',1.9,4.51,1.29,1.62,.38,5,'quad',1],
 ['#b3ec11',2.05,4.55,1.16,1.82,.22,1,'arrow',4]
];
function tex(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=1;return t
}
const basic=(color,opt={})=>new T.MeshBasicMaterial({color,...opt});
const face=(map,params={})=>basic(0xffffff,{map,...params});
function mesh(g,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m
}
const cube=new T.BoxGeometry(),square=new T.PlaneGeometry();
function box(g,mat,x,y,z,a,b,c){const m=mesh(g,cube,mat,x,y,z);m.scale.set(a,b,c);return m}
function plane(g,mat,x,y,z,w,h){const m=mesh(g,square,mat,x,y,z);m.scale.set(w,h,1);return m}
function rod(g,mat,start,end,r,s=r){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),c=a.clone().lerp(b,.5);
 const m=box(g,mat,c.x,c.y,c.z,r,s,a.distanceTo(b));m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),b.sub(a).normalize());return m
}
function tube(g,mat,p,q,r,segments=24){
 const a=new T.Vector3(...p),b=new T.Vector3(...q),c=a.clone().lerp(b,.5);
 const m=mesh(g,new T.CylinderGeometry(r,r,a.distanceTo(b),segments),mat,c.x,c.y,c.z);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return m
}
// Collapse static objects of the same material into a single indexed draw call.
function batch(g){
 const groups=new Map();
 for(const o of g.children){
  if(!o.isMesh)continue;
  if(!groups.has(o.material))groups.set(o.material,[]);
  groups.get(o.material).push(o)
 }
 for(const [mat,items] of groups){
  if(items.length===1)continue;
  const p=[],n=[],uv=[],idx=[],v=new T.Vector3(),normalMatrix=new T.Matrix3();
  for(const m of items){
   m.updateMatrix();normalMatrix.getNormalMatrix(m.matrix);
   let a=m.geometry.attributes,k=p.length/3;
   for(let j=0;j<a.position.count;j++){
    v.fromBufferAttribute(a.position,j).applyMatrix4(m.matrix);p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(a.normal,j).applyNormalMatrix(normalMatrix);n.push(v.x,v.y,v.z);
    uv.push(a.uv?a.uv.getX(j):0,a.uv?a.uv.getY(j):0)
   }
   if(m.geometry.index)for(const i of m.geometry.index.array)idx.push(i+k);
   else for(let i=0;i<a.position.count;i++)idx.push(k+i);
   g.remove(m)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);mesh(g,geo,mat)
 }
 return g
}
function fadeTexture(hardness=1){
 return tex(128,128,g=>{
 const a=g.createRadialGradient(64,64,0,64,64,64);
 for(let i=0;i<=10;i++)a.addColorStop(i/10,'rgba(255,255,255,'+Math.pow(1-i/10,hardness)+')');
 g.fillStyle=a;g.fillRect(0,0,128,128)
 })
}
const haze=fadeTexture(2.8);
function light(color,opacity=1){
 return basic(color,{map:haze,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity})
}
function glossy(color,glass=0,arches=null){
 const rgb=new T.Color(color).convertLinearToSRGB();
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{arch:{value:arches||new T.Vector4()},pigment:{value:rgb},glass:{value:glass}},
 vertexShader:`varying vec3 N; varying vec3 P; varying vec3 local;
 void main(){local=position;N=normalize(mat3(modelMatrix)*normal);P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`uniform vec3 pigment; uniform float glass; uniform vec4 arch;
 varying vec3 N; varying vec3 P; varying vec3 local;
 float stripe(float v,float location,float width){return exp(-abs(v-location)/width);}
 void main(){
  if(arch.z>0. && abs(local.x)>arch.w){
   float offset=min(abs(local.z-arch.x),abs(local.z-arch.y));
   float opening=length(vec2(offset,max(0.,local.y-arch.z)));
   if(opening<arch.z+.026)discard;
  }
  vec3 V=normalize(cameraPosition-P), n=normalize(N);
  if(dot(n,V)<0.)n=-n;
  vec3 R=reflect(-V,n);
  float f=pow(1.-max(0.,dot(n,V)),3.);
  float phase=P.z*.31;
  float left=clamp(.49-R.x*.79,0.,1.);
  vec3 edge=mix(vec3(1.,.12,.41),vec3(.08,.54,1.),left);
  float lamp=.5+.5*cos(phase+R.z*5.4+P.x*.9);
  float facing=max(0.,dot(n,normalize(vec3(-.42,1.,-.5))));
  vec3 diffuse=pigment*(vec3(.28,.32,.43)+vec3(.57,.58,.67)*facing+vec3(.13,.10,.16)*lamp);
  vec3 sky=vec3(.035,.09,.24)*smoothstep(.05,.88,R.y);
  float band=R.y-.26+.13*sin(R.x*5.+phase*.34);
  vec3 neon=edge*(.52*stripe(band,0.,.087)+.76*stripe(band,.03,.009)+.35*stripe(band,.12,.016));
  neon+=edge*(.84*pow(abs(R.x),4.)+.38*stripe(R.y,-.16,.052));
  neon+=vec3(.46,.61,1.)*stripe(R.y,.78,.071)*(.45+.55*lamp);
  neon+=vec3(.7,.72,.95)*stripe(band,.48,.016)*lamp;
  vec3 col=diffuse+neon*(.69+f*.4)+sky+vec3(.2,.4,.66)*f;
  col*=.69+.31*smoothstep(.2,.9,local.y);
  col+=vec3(.29,.38,.56)*stripe(local.y,.61+.052*local.x*local.x,.012);
  col+=edge*.32*pow(abs(local.x),5.);
  col+=vec3(.17,.19,.2)*stripe(local.y,.35-.02*local.x*local.x,.016);
  col*=1.-.28*stripe(local.y,.319,.022);
  col=col/(1.+.2*col);
  
  col=mix(col,vec3(.022,.034,.084)+neon*.46+sky*.46+f*.18,glass);
  gl_FragColor=vec4(col,1.);
 }`})
}
// Smooth longitudinal loft with a separate contour at every fender, pillar and bumper.
function loft(group,mat,stations,exponent){
 const slices=48,pos=[],ind=[];
 function edge(t){return Math.sign(t)*Math.pow(Math.abs(t),exponent)}
 for(let i=0;i<stations.length;i++){
  let [z,w,low,high,taper=0]=stations[i];
  for(let j=0;j<slices;j++){
   const a=j*2*pi/slices,u=(1+edge(Math.cos(a)))*.5;
   pos.push(w*edge(Math.sin(a))*(1-taper*u),low+(high-low)*u,z);
   if(i){const l=(i-1)*slices+j,r=(i-1)*slices+(j+1)%slices;
   ind.push(l,l+slices,r,r,l+slices,r+slices)}
  }
 }
 for(let j=1,k=(stations.length-1)*slices;j<slices-1;j++)ind.push(0,j,j+1,k,k+j+1,k+j);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ind);geo.computeVertexNormals();
 mesh(group,geo,mat);
}
function vehicle(id){
 const [color,width,length,height,back,end,wing,style,exhaust]=designs[id];
 const shell=new T.Group(),body=new T.Group(),wheels=[];
 shell.add(body);
 const w=width/2,L=length/2,H=height,B=id===11?.83:id===7?.94:id===2?1.02:.98;
 const frontAxle=-L+.88,rearAxle=L-(id===2?.69:id===7?1.21:.963),radius=fleet[id].radius;
 const paint=glossy(color,0,new T.Vector4(frontAxle,rearAxle,radius,w-.32)),glass=glossy('#080d1d',1),dark=glossy('#222435'),black=basic(0x070913),rubber=basic(0x0e1018);
 const metal=glossy('#c5cbd9'),red=basic(0xff0031),lens=basic(0x350014),core=basic(0xffede7),white=basic(0xcde9ff),halo=light(0xff0024,.68);
 
 const rearZ=L-.01,low=.16;
 const hatch=id===2, sedan=id===3||id===9,rounded=[1,5,8,10].includes(id);
 loft(body,paint,[
  [-L,w*.78,.21,.61],[-L+.07,w*.91,.18,.71],[-L+.32,w*.975,.15,.78],[-L+.76,w,.145,.855],
  [-1.08,w*.992,.15,B*.91],[-.6,w*.953,.14,B*.95],[.32,w*.946,.14,B*.97],[.87,w*.995,.14,B],
  [L-.88,w*1.015,.14,B+.026],[L-.46,w,.15,B+.022],[L-.16,w*.974,.15,B+.02],[L-.048,w*.938,.187,B],[L,w*.846,.23,B-.06]
 ],rounded?.435:.295);
 loft(body,paint,[[-L-.01,w*.82,.102,.218],[-L+.2,w*.96,.105,.24],[L-.24,w*.979,.129,.272],[L+.007,w*.91,.155,.285]],.25);
 loft(body,paint,[[L-.16,w*.979,.291,.643],[L-.015,w*.932,.275,.637],[L+.003,w*.856,.308,.625]],.5);
 const front=-1.24,roof=sedan?-.48:id===11?-.55:-.38;
 const points=[[front,.84,.845,.87],[-1.03,.89,.85,.959],[roof-.17,.864,.863,H-.081],[roof,.857,.864,H-.019],[roof+.19,.852,.866,H],[end-.14,.865,.869,H],[end,.875,.87,H-.039],[(end+back)/2,.897,.87,(H+B)*.5],[back,.88,.88,B+.014]];
 loft(body,glass,points.map(([z,v,lo,hi])=>[z,v*w,lo,hi,.173]),.32);
 loft(body,id===8?black:paint,[[roof-.09,w*.609,H-.056,H-.036],[roof+.04,w*.656,H-.033,H+.001],[end-.075,w*.674,H-.039,H+.008],[end+.08,w*.604,H-.093,H-.067]],.4);
 
 for(const d of [-1,1]){
  const wx=d*w;
  rod(body,paint,[wx*.864,.907,front+.08],[wx*.654,H-.019,roof+.05],.068,.044);
  rod(body,id===8?black:paint,[wx*.686,H-.03,end-.025],[wx*.851,B-.003,back+.01],.122,.061);
  rod(body,black,[wx*.859,.924,sedan?.1:.45],[wx*.72,H-.023,sedan?.12:.32],.035,.048);
  rod(body,metal,[wx*.929,.924,-.99],[wx*.93,.963,1.28],.014,.012);
  box(body,black,wx*.982,.14,(frontAxle+rearAxle)*.5,.071,.072,rearAxle-frontAxle-2*radius);
  box(body,paint,wx*.983,.195,(frontAxle+rearAxle)*.5,.06,.096,rearAxle-frontAxle-2*radius);
  box(body,dark,wx*.978,.819,.416,.032,.04,.185);
  rod(body,black,[wx*.88,.968,-.84],[wx*1.11,1,-.8],.05,.065);
  loft(body,paint,[[-.899,.075,.958,1.015],[-.842,.122,.947,1.055],[-.76,.115,.954,1.044]],.56);
  const mirror=body.children[body.children.length-1];mirror.position.x=wx*1.062;
  box(body,glass,wx*1.062,.995,-.755,.191,.07,.014);
  for(const z of [frontAxle,rearAxle]){
   const arch=mesh(body,new T.TorusGeometry(radius+.029,.014,5,24,Math.PI+.94),dark,wx*.993,radius,z);
   arch.rotation.set(-.47,Math.PI/2,0);
   const tire=new T.Group();tire.position.set(d*(w-.119),radius,z);shell.add(tire);wheels.push(tire);
   const r=radius;const steel=id===3?glossy('#f6b54e'):metal;
   const disc=(m,x,rad,len)=>tube(tire,m,[d*(x-len),0,0],[d*x,0,0],rad,36);
   disc(rubber,.142,r,.287);disc(black,.146,r*.84,.02);disc(steel,.149,r*.787,.012);disc(black,.151,r*.725,.012);
   disc(dark,.154,r*.567,.012);disc(steel,.179,r*.177,.027);
   let count=[6,5,8,7,6,5,9,5,8,6,5,5][id];
   for(let j=0;j<count;j++){
    const a=j*pi*2/count;
    rod(tire,steel,[d*.17,0,0],[d*.155,Math.cos(a)*r*.734,Math.sin(a)*r*.734],.023,.042)
   }
   batch(tire)
  }
  // Headlamp optics, grille and skirt.
  box(body,white,wx*.605,.597,-L-.014,w*.48,.089,.038);
  box(body,black,wx*.618,.315,-L-.009,.37,.142,.035)
 }
 box(body,black,0,.425,-L-.01,w*.695,.25,.035);
 box(body,black,0,.159,L-.046,w*1.512,.057,.194);
 box(body,dark,0,.217,L-.028,w*1.453,.135,.151);
 box(body,black,0,.134,L+.049,w*1.43,.05,.06);
 for(let j=-3;j<=3;j++)box(body,black,j*.121,.197,L+.09,.019,.126,.14);
 const Z=rearZ+.028,Y=B-.205;
 box(body,dark,0,B-.357,Z,w*1.767,.012,.012);
 box(body,paint,0,B-.033,Z-.014,w*1.625,.047,.047);
 box(body,black,0,.475,Z-.005,.5,.236,.026);
 for(const d of [-1,1]){
  rod(body,dark,[d*.408,B-.01,Z+.004],[d*.393,B-.358,Z+.004],.007,.006);
  // Recessed bumper slots and vertical brake ducts.
  box(body,black,d*w*.846,.407,Z-.014,.055,.135,.017);
  box(body,dark,d*w*.837,.403,Z-.002,.014,.114,.012);
  for(let n=0;n<4;n++)box(body,dark,d*w*.836,.37+.022*n,Z+.005,.052,.008,.007);
  rod(body,dark,[d*w*.352,.575,Z+.002],[d*w*.352,.323,Z+.002],.009);
 }
 box(body,white,0,.59,Z+.016,.225,.008,.003);
 box(body,lens,0,B-.037,Z+.03,.388,.033,.017);
 box(body,red,0,B-.037,Z+.04,.345,.012,.003);
 const plate=face(tex(512,240,(g,u,v)=>{
  g.fillStyle='#dce4f1';g.fillRect(0,0,u,v);g.fillStyle='#102630';g.textAlign='center';g.font='bold 53px sans-serif';
  g.fillText('横浜  3'+String(id+30),256,67);g.font='bold 61px sans-serif';g.fillText('ら',47,177);
  g.font='bold 128px monospace';g.fillText('40-'+String(id).padStart(2,'0'),298,202);
  g.fillStyle='#464e56';for(const x of [40,470]){g.beginPath();g.arc(x,39,9,0,pi*2);g.fill()}
 }));
 plane(body,plate,0,.474,Z+.018,.414,.193);
 const badge=face(tex(512,96,(g,u,v)=>{
  g.fillStyle='#0e1423';g.fillRect(0,0,u,v);g.fillStyle='white';g.textAlign='center';g.font='italic 900 64px Arial';g.fillText(fleet[id].name,u/2,72,470)
 }));
 plane(body,badge,0,Y-.018,Z+.018,.35,.065);
 function round(x,y,r){
  tube(body,black,[x,y,Z-.047],[x,y,Z+.02],r+.013,40);
  tube(body,lens,[x,y,Z+.02],[x,y,Z+.024],r,40);
  for(const [size,t,mat] of [[.735,.129,red],[.737,.055,core],[.92,.033,red],[.47,.039,red]]){
   mesh(body,new T.TorusGeometry(r*size,t*r,8,40),mat,x,y,Z+(mat===core?.062:.038))
  }
  plane(body,halo,x,y,Z+.076,r*6.9,r*6.9)
 }
 function strip(x,y,a,b,ang=0){
  for(const [mat,z,len,h] of [[black,0,a+.043,b+.043],[lens,.01,a+.025,b+.02],[red,.017,a,b],[core,.023,a*.966,b*.374],[halo,.057,a*1.98,b+.416]]){
   plane(body,mat,x,y,Z+z,len,h).rotation.z=ang
  }
 }
 for(let d of [-1,1]){
  const x=w*d;
  if(style==='rings'){round(x*.749,Y,.121);round(x*.471,Y,id===6?.091:.108)}
  if(style==='oval'){round(x*.764,Y,.089);strip(x*.496,Y,.265,.037)}
  if(style==='quad')for(let i=0;i<4;i++)round(x*(.8-i*.151),Y,.052);
  if(style==='bars')for(let i=0;i<3;i++)strip(x*(.79-i*.13),Y,.069,.166,d*.12);
  if(style==='blade'||style==='split'){strip(x*.585,Y+.031,w*.563,.043);strip(x*.646,Y-.042,w*.444,.032)}
  if(style==='tall'){strip(x*.807,Y,.085,.241);strip(x*.643,Y-.081,.183,.047)}
  if(style==='arrow'){for(let j=0;j<3;j++)for(const k of [-1,1])strip(x*(.789-.194*j),Y+.038*k,.16,.028,k*d*.46)}
  if(style==='sweep'){strip(x*.655,Y,.365,.058,d*.353)}
  strip(x*.736,.341,.175,.016);
  if(exhaust===1&&d===1)continue;
  for(let j=0;j<(exhaust===4?2:1);j++){
   const q=x*(.704-j*.177),r=exhaust===1?.093:.069;
   tube(body,metal,[q,.209,L-.142],[q,.209,L+.139],r);
   tube(body,black,[q,.209,L+.139],[q,.209,L+.142],r*.83);
  }
 }
 if(wing){
  const roofWing=wing===3,top=roofWing?H+.04:wing===4?H-.058:B+(wing===2?.144:.252);
  const z=roofWing?1.635:L-.195;
  for(const d of [-1,1]){
   const foot=d*w*(wing===5?.817:.63);
   rod(body,wing===1?dark:paint,[foot,roofWing?H-.14:B-.02,z-.13],[foot,top,z+.018],wing===5?.115:.058,.09);
   box(body,wing===1?dark:paint,d*w*.928,top,z,.032,.115,.292).rotation.x=-.09
  }
  box(body,wing===1?dark:paint,0,top,z,w*1.85,.051,.241).rotation.x=-.093;
  box(body,dark,0,top-.021,z+.115,w*1.81,.014,.021)
 }
 const shadow=face(fadeTexture(.42),{transparent:true,color:0x000000,opacity:.98,depthWrite:false});
 plane(shell,shadow,0,.014,0,width*1.78,length*1.51).rotation.x=-pi/2;
 const flame=plane(shell,light(0xff6724,2.6),-w*.704,.21,L+.23,.51,.51);flame.visible=false;
 batch(body);
 return {root:shell,update(dist,a,fire,rpm){
  shell.position.z=-dist+L-2.35;body.rotation.x=Math.min(.022,Math.max(-.011,a*.002));
  body.position.y=.0008*Math.sin(rpm*.031+dist*6);
  for(const tire of wheels)tire.rotation.x=-dist/radius;
  flame.visible=fire
 }}
}
return {length:id=>designs[id][2],vehicle,tex,basic,face,mesh,box,plane,rod,light,batch,cube,square}
})();
