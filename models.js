// Local axes in metres: the road runs along -Z. All dimensions are for fictional cars.
const Workshop=(()=>{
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
// A reflected, repeating city light field gives the clear coat a sharp specular layer.
// UVs are derived from the reflected ray, so the skyline moves across the sheet metal.
const skyline=tex(2048,512,(g,w,h)=>{
 let seed=885;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const fill=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
 const sky=g.createLinearGradient(0,0,0,h);
 for(let [p,c] of [[0,'#21345e'],[.28,'#708bac'],[.47,'#384a78'],[.55,'#101129'],[.75,'#0b0b14'],[1,'#141321']])sky.addColorStop(p,c);
 fill(0,0,w,h,sky);
 for(let x=0;x<w;){
  let dx=29+rand()*73,dy=42+160*rand(),v=272-dy;
  fill(x,v,dx,dy,rand()<.55?'#0a1024':'#1a1d35');
  const tint=rand()>.6?'#5699ea':'#96a6d9';
  for(let j=v+7;j<260;j+=8)for(let i=x+5;i<x+dx-8;i+=6)if(rand()<.37){
   fill(i,j,rand()*4+1,rand()*5+1,rand()>.91?'#faffff':tint)
  }
  fill(x,v,dx,1,tint);fill(x+1,v,2,dy,'#3d5683');
  if(rand()>.63){
   const c=rand()>.56?'#ff1560':'#39abff';
   g.shadowColor=c;g.shadowBlur=14;
   fill(x+dx*.75,v+26,6,dy-32,c);fill(x+dx*.75,v+26,1.5,dy-32,'#ffe4ed');
   g.shadowBlur=0
  }
  x+=dx
 }
 for(let i=0;i<95;i++){
  const x=rand()*w,y=241+rand()*59,c=rand()>.52?'#ff335b':'#4d90ff';
  g.shadowColor=c;g.shadowBlur=9;
  fill(x,y,rand()*58,1+rand()*2,rand()>.42?c:'#d2edff');
  fill(x,y+4,rand()*15,rand()*2,'#cae9ff')
 }
 g.shadowBlur=0;
 for(let i=0;i<20;i++){
  const x=rand()*w,y=40+rand()*190;
  fill(x,y,40+rand()*70,rand()*2.4+1,'#d4f4ff')
 }
});
skyline.colorSpace=T.NoColorSpace;skyline.wrapS=T.RepeatWrapping;
function glossy(color,glass=0,arches=null){
 const rgb=new T.Color(color).convertLinearToSRGB();
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{env:{value:skyline},arch:{value:arches||new T.Vector4()},pigment:{value:rgb},glass:{value:glass}},
 vertexShader:`varying vec3 N; varying vec3 P; varying vec3 local;
 void main(){local=position;N=normalize(mat3(modelMatrix)*normal);P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`uniform vec3 pigment;uniform sampler2D env;uniform float glass;uniform vec4 arch;
 varying vec3 N;varying vec3 P;varying vec3 local;
 float stripe(float v,float location,float width){return exp(-abs(v-location)/width);}
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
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
  float phase=P.z*.315;
  float lamp=.5+.5*cos(phase+R.z*3.5+P.x*.79);
  float lx=R.x*.5+.5;
  vec3 cool=vec3(.27,.56,1.),warm=vec3(1.,.11,.38),edge=mix(cool,warm,lx);
  float y=R.y-.07*sin(R.x*5.+phase*.18);
  vec2 uv=vec2(.5+atan(R.x,R.z)*.159155+sin(phase*.31)*.03+P.z*.008,.51+y*.62);
  vec3 field=texture2D(env,uv).rgb;
  vec3 highlights=pow(field,vec3(3.1));
  vec3 topLight=vec3(.4,.52,.84);
  float metal=step(1.5,glass),window=step(.5,glass)-metal;
  float intensity=.34+.4*max(0.,n.y)+.15*lamp+.062*n.x;
  vec3 diffuse=pigment*(vec3(.74,.777,.9)*intensity+max(0.,n.y)*vec3(.05,.07,.125));
  diffuse+=pigment*vec3(.12,.1,.14)*max(0.,dot(n,normalize(vec3(.45,.37,1.))));
  float belt=y-.11*sin(R.x*3.2+phase*.3);
  vec3 glow=edge*(stripe(belt,.016,.079)*.35+stripe(belt,.0,.009)*.53);
  glow+=topLight*(stripe(y,.68,.089)*.57+stripe(y,.645,.012)*.84)*(.37+.63*lamp);
  glow+=mix(cool,warm,.33)*(stripe(y,.92,.019)*.29+stripe(y,-.45,.019)*.18);
  glow+=edge*stripe(abs(R.x),.88,.094)*(.24+f*.95);
  glow+=edge*stripe(belt,-.17,.013)*.19;
  vec3 col=diffuse*(1.-.54*f)+field*.126+highlights*(.55+f*.81)+glow*(.55+.57*f)+topLight*f*.32;
  col*=.65+.35*smoothstep(.1,.9,local.y);
  col+=vec3(.18,.23,.4)*stripe(local.y,.584+.034*local.x*local.x,.017);
  col+=edge*.25*pow(abs(local.x),6.);
  col*=1.-.22*stripe(local.y,.29,.04);
  col=mix(col,vec3(.009,.018,.047)+field*.081+highlights*.45+glow*.32+f*vec3(.17,.26,.37),window);
  col=mix(col,pigment*(.11+.14*n.y)+field*.37+highlights+glow*.78,metal);
  vec2 grain=vec2(local.x+.65*local.z,local.y+.15*local.z)*169.;
  float droplets=hash(floor(grain));
  float speck=step(.98,droplets)*(1.-smoothstep(.015,.34,length(fract(grain)-.5)));
  col+=speck*(.29+.22*lamp)*smoothstep(.09,.72,local.y);
  col+=(hash(floor(grain*4.))-.5)*.026;
  gl_FragColor=vec4(col,1.);
 }`})
}
// Parameterized surface patches. Neighbouring panels share the same edge functions.
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const step=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const gauss=(a,b,x)=>Math.exp(-(((x-a)/b)**2));
function patch(parent,mat,n,m,point){
 const v=[],indices=[],uv=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  v.push(...point(i/n,j/m));uv.push(i/n,j/m);
  if(i&&j){let k=j*(n+1)+i;indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 return mesh(parent,g,mat)
}
function line(parent,mat,fn,thick=.003,n=28){
 const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>new T.Vector3(...fn(i/n))));
 mesh(parent,new T.TubeGeometry(path,n,thick,4,false),mat)
}
function profile(points,t){
 t=sat(t)*(points.length-1);let i=Math.min(Math.floor(t),points.length-2),v=t-i;
 return points[i].map((x,j)=>mix(x,points[i+1][j],v))
}
function rounded(g,m,x,y,z,a,b,c,r,bevel=.002){
 const w=a/2,h=b/2,s=new T.Shape();r=Math.min(r,h,w);
 s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);
 s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);
 s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);
 s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 return mesh(g,new T.ExtrudeGeometry(s,{depth:c,bevelEnabled:!!bevel,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel,curveSegments:4}),m,x,y,z-c)
}
// Individual wheelbases, shoulder line, windscreen rake, roof and nose heights.
//                        axles      cowl  header   tail  nose   waist
const shape=[
 [.86,1.05,-1.26,-.44,1.004,.692,.864],
 [.91,.96,-1.3,-.45,.948,.572,.802],
 [.83,.65,-1.21,-.45,1.022,.669,.853],
 [.92,.91,-1.33,-.55,1.056,.718,.894],
 [.89,1.06,-1.23,-.41,.965,.626,.827],
 [.89,.86,-1.20,-.29,1.018,.596,.877],
 [.98,.99,-1.34,-.48,1.063,.719,.902],
 [1.02,1.31,-1.26,-.55,.955,.69,.865],
 [.79,.74,-1.03,-.28,.913,.566,.81],
 [.93,1.10,-1.37,-.52,1.021,.699,.87],
 [.97,.98,-1.24,-.35,1.00,.595,.837],
 [1.03,.84,-1.59,-.43,.905,.44,.84]
];
const optics=tex(256,256,g=>{
 const shade=g.createRadialGradient(126,137,1,128,128,128);
 for(const [r,c] of [[0,'#40000a'],[.35,'#580108'],[.42,'#170103'],[.46,'#f1242f'],[.49,'#bc0000'],[.55,'#6e0007'],[.59,'#fd0014'],[.7,'#ff381c'],[.8,'#ff1d13'],[.84,'#f3000b'],[.87,'#ff7373'],[.9,'#66000a'],[.97,'#3c0612'],[1,'#190312']])shade.addColorStop(r,c);
 g.fillStyle=shade;g.fillRect(0,0,256,256);
 for(let i=0;i<56;i++){
  const a=i*2*pi/56;
  for(let r of [84,98]){
   g.fillStyle='#fff0ca';g.beginPath();g.arc(128+Math.sin(a)*r,128+Math.cos(a)*r,3.6,0,2*pi);g.fill()
  }
 }
 g.strokeStyle='#ffad9f';g.lineWidth=2.3;g.beginPath();g.arc(128,128,105,0,2*pi);g.stroke();
 g.fillStyle='#ffe3bd88';g.fillRect(31,149,33,3);g.fillRect(112,175,21,2);
 g.fillStyle='#ab0d12';for(let j=-2;j<=2;j++)g.fillRect(95,134+j*5,66,1)
});
optics.userData.shared=true;
// Blend normals along panel joins while retaining the hard creases in the bumper.
function softenEdges(group){
 const same=new Map();
 for(const obj of group.children){
  const {position:p,normal:n}=obj.geometry.attributes;
  for(let i=0;i<p.count;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join(',');
   if(!same.has(k)){same.set(k,[n,i]);continue}
   const [normal,j]=same.get(k);
   const v=new T.Vector3().fromBufferAttribute(n,i),w=new T.Vector3().fromBufferAttribute(normal,j);
   const scalar=v.dot(w);
   if(Math.abs(scalar)<.62)continue;
   v.addScaledVector(w,Math.sign(scalar)).normalize();n.setXYZ(i,v.x,v.y,v.z);
   v.multiplyScalar(Math.sign(scalar));normal.setXYZ(j,v.x,v.y,v.z)
  }
 }
}

function vehicle(id){
 const [color,width,length,H,back0,end,wing,style,exhaust]=designs[id];
 const [noseAx,tailAx,front,roof,B,F,waist]=shape[id];
 const shell=new T.Group(),body=new T.Group(),wheels=[];
 shell.add(body);
 const w=width/2,L=length/2,radius=fleet[id].radius;
 const frontAxle=-L+noseAx,rearAxle=L-tailAx,back=Math.min(back0,L-.17);
 const paint=glossy(color,0,new T.Vector4(frontAxle,rearAxle,radius,w-.32)),glass=glossy('#080d1d',1),dark=glossy('#222435'),black=basic(0x070913,{side:T.DoubleSide}),rubber=basic(0x0e1018,{side:T.DoubleSide});
 const metal=glossy('#c5cbd9',2),red=basic(0xff0031),lens=basic(0x350014),core=basic(0xffede7),white=basic(0xcde9ff,{side:T.DoubleSide}),halo=light(0xff0024,.59);
 const gunmetal=glossy('#151523',2),gold=glossy('#e4ae37'),alloy=glossy('#adaeba',2),rotor=basic(0x323744),brake=basic(0xa30d1f);
 const tread=glossy('#080811',1);
 const seam=basic(0x101324,{side:T.DoubleSide}),trim=glossy('#45475a'),sedan=id===3||id===9,hatch=id===2,exotic=id===11;
 const rearBase=L-.212,noseBase=-L+.206;
 // Height, side section, rear overhang and lower valance, all continuous around the corners.
 const contours=[
 [.108,.989,.010],[.114,1,.014],[.138,.998,.014],[.148,.979,.004],
 [.174,.974,-.013],[.207,.96,-.034],[.239,.958,-.046],[.254,.959,-.046],
 [.273,.96,-.038],[.322,.965,-.018],[.406,.98,.006],[.51,.995,.022],
 [.538,1,.022],[.548,.999,.021],[.556,.998,.014],[.567,.998,-.002],
 [.573,.996,-.018],[.588,.997,-.028],[.668,1,-.038],[.735,.998,-.045],
 [.75,.998,-.046],[.763,.998,-.046],[.789,.993,-.048],[.834,.986,-.052],
 [.872,.976,-.059],[.89,.97,-.065],[.905,.957,-.072],[.914,.94,-.077],
 [.918,.917,-.084],[.92,.89,-.093]
 ];
 const last=contours.length-1;
 function section(z,u){
  const [v,widthFactor,dz]=profile(contours,u);
  const tail=step(.369,rearBase,z),nose=step(-.65,noseBase,z);
  const fender=Math.max(gauss(frontAxle,.53,z),gauss(rearAxle,.61,z));
  const belt=waist+(B-.031-waist)*tail+(F-waist)*nose+(exotic?.097:.047)*fender;
  const y=.108+(v-.108)*(belt-.108)/.812;
  const door=(1-tail)*(1-nose)*(1-fender);
  const sill=step(.29,.13,v);
  const flare=(.031+.03*fender)*gauss(.656,.199,v)*fender;
  const lip=gauss(radius+.057,.04,Math.hypot(Math.min(Math.abs(z-frontAxle),Math.abs(z-rearAxle)),Math.max(0,y-radius)))*.015;
  const half=w*widthFactor-(exotic?.073:.044)*door*(1-sill*.83)-.029*nose+.012*tail+
    flare+lip-.027*gauss(.33,.087,v)*door-.009*gauss(.73,.029,v);
  return [half,y,dz]
 }
 function side(d,z,u,off=0){const [a,b]=section(z,u);return [d*(a+off),b,z]}
 const rear=(x,u,off=0)=>{
  const [a,b,dz]=section(rearBase,u),q=Math.abs(x);
  const curve=.212+dz;
  const inset=step(exotic?.865:.47,exotic?.754:.384,q)*(1-step(.285,.347,u));
  const corner=1-Math.sqrt(Math.max(0,1-stepLinear(.82,1,q)**2));
  const deck=.018*(1-x*x)*step(.84,1,u);
  return [x*a,b+deck+((exotic?.217:id===5?.17:id===7?.092:.159)*inset),rearBase+curve*(1-corner)-.02*q*q*(1-q**6)-.066*inset+off]
 };
 function stepLinear(a,b,value){return sat((value-a)/(b-a))}
 function frontFace(x,u){
  const [a,b]=section(noseBase,u);
  return [x*a,b,noseBase-(.206-.06*step(.74,1,u))*(1-Math.abs(x)**5)]
 }
 function top(x,z){
  const [a,b]=section(z,1),q=1-x*x;
  const crown=.021+.021*step(front,-L,z);
  return [x*a,b+q*crown,z]
 }
 for(const d of [-1,1])patch(body,paint,72,last,(t,u)=>side(d,mix(noseBase,rearBase,t),u));
 patch(body,paint,64,last,(t,u)=>rear(Math.sin((t-.5)*pi),u));
 patch(body,paint,32,last,(t,u)=>frontFace(2*t-1,u));
 patch(body,paint,26,50,(t,u)=>top(2*t-1,mix(noseBase,rearBase,u)));
 for(const d of [-1,1])patch(body,paint,64,3,(t,u)=>{
  const x=t*2-1,z=d===1?rearBase:noseBase;
  const p=top(x,z),q=d===1?rear(x,1):frontFace(x,1);
  return p.map((v,i)=>mix(v,q[i],u))
 });
 softenEdges(body);
 // Continuous canopy edged by the body-colour pillars, glass and rubber seals.
 const baseH=z=>top(.78,z)[1]-.015;
 function cabin(t,u,d=1){
  const x=mix(front,back,t),arch=step(front,roof+.16,x)*step(back,end-.125,x);
  const cap=H-.031*((x-(end+roof)/2)**2);
  let slope=1;
  if(x<roof){let p=(x-front)/(roof-front);slope=p*(1.38-.38*p)}
  if(x>end){let p=(back-x)/(back-end);slope=p*(1.26-.26*p)}
  let z=x-.062*(1-u)*step(roof,front,x)+.048*(1-u)*step(end,back,x);
  let y0=baseH(z);
  const apex=mix(y0+.018,cap-.033+.033*arch,slope);
  const belt=section(z,1)[0];
  const foot=section(z,.963)[0]*.953;
  const width=mix(belt*.971,w*(exotic?.652:.745),slope);
  // u spans from roof centre to the lower edge of the side glass.
  const bow=Math.min(u/.72,1),flank=stepLinear(.716,1,u);
  const theta=Math.min(1,flank*3.8)*pi*.5;
  const b=bow*(1-.036*bow*bow);
  const cx=width*(b+.065*Math.sin(theta))+(foot-width*1.024)*flank;
  const cy=apex-slope*(.026*bow*bow+.034*(1-Math.cos(theta)));
  return [d*cx,mix(cy,y0-.028,flank),z]
 }

 const tu=z=>(z-front)/(back-front),wind=tu(roof+.025),aft=tu(end-.018);
 for(const d of [-1,1]){
  patch(body,paint,44,22,(t,u)=>cabin(t,u,d));
  function overlay(t,u){const p=cabin(t,u,d);p[0]+=d*.009*step(.6,.85,u);p[1]+=.008*step(.97,.72,u);p[2]+=.006*step(aft,1,t)-.007*step(wind,0,t);return p}
  for(let rearWindow of [0,1]){
   const glassPoint=(v,a)=>{
    const u=v*(.685-.018*(1-a)),bevel=Math.pow(v,8)*.032;
    const t=rearWindow?mix(aft+.009+bevel,.963-bevel,a):mix(.034+bevel,wind-.004-bevel,a);
    return overlay(t,u)
   };
   patch(body,glass,15,14,glassPoint);
   for(const end of [0,1])line(body,seam,t=>glassPoint(t,end),.005,15);
   line(body,seam,t=>glassPoint(1,t),.006,12)
  }
  const edge=(t,u)=>{
   let from=mix(wind-.006,.055,u)+.01*Math.pow(1-u,6);
   let to=mix(aft+.012,hatch?.938:sedan?.908:exotic?.73:.848,u)-.036*(Math.pow(1-u,7)+Math.pow(u,7));
   return overlay(mix(from,to,t),mix(.768,.962,u))
  };
  patch(body,glass,24,10,edge);
  for(let q of [0,1]){
   line(body,seam,t=>edge(q,t),.009,15);
   line(body,seam,t=>edge(t,q),.009,22);
  }
  const xB=sedan?.498:.685;
  line(body,black,u=>edge(xB+.048*(u*u-u),u),.018,12);
  line(body,metal,u=>edge(u,.987),.0037,19);
  if(sedan)line(body,seam,u=>edge(.885,u),.012,7);
 }
 // The arch lip follows the actual cut in the body instead of a ring floating outside it.
 function flank(d,y,z,extra=.003){
  let left=0,right=1;
  for(let i=0;i<11;i++){let mid=(left+right)/2;if(section(z,mid)[1]<y)left=mid;else right=mid}
  return side(d,z,(left+right)/2,extra)
 }
 for(const d of [-1,1]){
  const wx=w*d;
  const z0=frontAxle+radius+.046,z1=rearAxle-radius-.046;
  const split=sedan?.055:.537;
  function door(z,delta){
   return t=>{
    const y0=baseH(z),y=mix(y0,.218,t);
    return flank(d,y,z+delta*.136*step(.65,1,t))
   }
  }
  line(body,seam,door(z0+.035,1),.0034,22);
  line(body,seam,door(split,-1),.0035,24);
  if(sedan)line(body,seam,door(z1+.02,-1),.0035,20);
  line(body,seam,t=>flank(d,.218,mix(z0+.171,sedan?z1-.116:split-.136,t)),.0038,20);
  line(body,dark,t=>flank(d,.148,mix(z0,z1,t)),.006,20);
  for(const z of (sedan?[split-.145,z1-.111]:[split-.133])){
   const p=flank(d,waist-.094,z);
   rounded(body,trim,...p,.157,.047,.009,.018).rotation.y=d*pi/2;
   rounded(body,metal,p[0]+d*.008,p[1]+.009,p[2],.139,.018,.012,.008).rotation.y=d*pi/2
  }
  if(!hatch&&!sedan&&id!==7){
   const depth=exotic?.267:.096,zc=exotic?z1-.36:z0+.004;
   const vent=(t,u)=>flank(d,mix(.258,.258+(exotic?.33:.158),u),
      zc+t*depth*(.82+.18*u)+u*(exotic?.09:-.034),.005);
   patch(body,seam,4,7,vent);
   for(let j=0;j<3;j++)line(body,trim,t=>vent(t,.21+j*.25),.003,5)
  }
  const mx=w*1.047,my=waist+.092,mz=front+(exotic?.58:.374);
  rod(body,dark,[wx*.748,waist-.021,mz-.045],[d*mx,my-.036,mz],.069,.042);
  const mirror=mesh(body,new T.SphereGeometry(1,18,10),paint,d*mx,my,mz);
  mirror.scale.set(.128,.068,.085);
  rounded(body,black,d*mx,my,mz+.08,.194,.086,.032,.035).rotation.y=-d*.14;
  rounded(body,glass,d*mx,my,mz+.088,.18,.075,.016,.033).rotation.y=-d*.14;
  for(const z of [frontAxle,rearAxle]){
   const arch=(t,v)=>{
    const theta=mix(-.43,pi+.43,t),r=radius+.025+v*.031;
    return flank(d,radius+r*Math.sin(theta),z+r*Math.cos(theta),.004+.006*(1-v))
   };
   line(body,dark,t=>arch(t,.08),.005,32);
   patch(body,paint,42,2,arch);
   patch(body,rubber,32,1,(t,v)=>{const p=arch(t,.075);p[0]-=d*.088*v;return p});
   const tire=new T.Group();tire.position.set(d*(w-.108),radius,z);shell.add(tire);wheels.push(tire);
   const r=radius,rr=r*(id===7?.72:exotic?.863:.813),px=d*.134;
   const disc=(m,x,rad,len)=>tube(tire,m,[d*(x-len),0,0],[d*x,0,0],rad,32);
   function turned(mat,outline,n=44){
    return patch(tire,mat,n,outline.length-1,(u,v)=>{
     const [x,a]=profile(outline,v);
     return [x*d,Math.cos(u*2*pi)*a,Math.sin(u*2*pi)*a]
    })
   }
   const steel=id===3?gold:id===7||id===9||id===10?alloy:gunmetal;
   turned(tread,[[-.135,rr],[-.135,r-.023],[-.12,r-.006],[-.102,r],[-.02,r],[.054,r],[.093,r],[.109,r-.006],[.12,r-.022],[.122,rr+.01],[.115,rr]]);
   turned(rubber,[[.12,r*.93],[.124,r*.905],[.123,rr+.016],[.113,rr]]);
   turned(steel,[[.087,rr],[.12,rr+.003],[.126,rr],[.127,rr-.009],[.12,rr-.016],[.091,rr-.018],[.056,rr-.03]]);
   turned(alloy,[[.121,rr],[.127,rr-.004],[.127,rr-.006]]);
   disc(black,.032,rr-.024,.071);
   disc(rotor,.046,rr*.731,.021);disc(black,.05,rr*.34,.008);
   rounded(body,brake,d*(w-.055),r+.01,z+rr*.57,.053,r*.43,.069,.017);
   const count=[6,5,8,8,6,5,9,5,8,6,5,5][id];
   for(let j=0;j<count;j++){
    const a=j*pi*2/count;
    const paths=[[.033,.083,.021],[.085,.093,.023],[rr*.53,.109,.027],[rr*.847,.113,.024],[rr*.941,.102,.028]];
    // Dish and bevels are integral to the spoke, so the highlights rotate with the wheel.
    patch(tire,steel,6,4,(u,v)=>{
     const [len,x,span]=profile(paths,v),[sx,sy]=profile([[-.038,-.85],[-.01,-1],[0,-.79],[.003,0],[0,.79],[-.01,1],[-.038,.85]],u);
     return [d*(sx+x),len*Math.cos(a)-sy*span*Math.sin(a),len*Math.sin(a)+sy*span*Math.cos(a)]
    })
   }
   disc(steel,.099,.066,.038);disc(black,.107,.029,.02);
   for(let j=0;j<5;j++){
    const y=Math.sin(j*2*pi/5)*.045,z0=Math.cos(j*2*pi/5)*.045;
    tube(tire,alloy,[d*.099,y,z0],[d*.108,y,z0],.008,6)
   }
   batch(tire)

  }
  const hoodX=d*w*.571;
  patch(body,white,14,3,(u,v)=>{
   const q=d*(.385+.46*u),p=frontFace(q,.61+.1*v);
   return [p[0],p[1],p[2]-.009]
  });
  box(body,black,hoodX,.273,-L+.014,.326,.105,.035).rotation.y=-d*.15
 }
 box(body,black,0,.315,-L,.64,.23,.035);
 // Rear optics and inserts follow the deck curvature rather than sitting on flat cards.
 const Y=section(rearBase,21/last)[1],Z=L-.06;
 function atRear(x,y,extra=0){
  let lo=15/last,hi=1;
  for(let i=0;i<11;i++){
   const u=(lo+hi)/2;
   if(section(rearBase,u)[1]<y)lo=u;else hi=u
  }
  const u=(lo+hi)*.5,half=section(rearBase,u)[0];
  const z=rear(Math.max(-.986,Math.min(.986,x/half)),u)[2];
  return [x,y,z+extra]
 }
 const fd=id===1,classic=id===7,vip=id===9,track=id===6;
 const faceWidth=exotic?.967:fd?.948:classic?.958:vip?.9:.88;
 function garnish(mat,wide,high,y,offset,curve=0){
  patch(body,mat,48,8,(u,v)=>{
   const x=(u*2-1)*w*(wide-.024*(2*v-1)**6);
   return atRear(x,y+high*(v-.5)+curve*(x/w)**2,offset)
  })
 }
 if(classic||fd||exotic||track||id===4||vip){
  const h=classic?.265:track?.245:exotic?.199:vip?.144:fd?.219:.118;
  const curve=vip?.043:fd?-.021:exotic?.031:0;
  garnish(black,faceWidth,h+.022,Y,.005,curve);
  garnish(classic||track||exotic?dark:lens,faceWidth-.009,h,Y,.008,curve);
  if(classic||vip)garnish(metal,faceWidth-.01,.008,Y-h/2,.013,curve);
  if(exotic){
   garnish(seam,.903,.12,Y,.012,.032);
   for(let i=0;i<5;i++)garnish(trim,.427,.006,Y-.04+i*.02,.015,.025)
  }
 }
 const splitX=hatch?.616:sedan?.33:id===10?.259:exotic?.51:.362;
 line(body,seam,t=>rear(mix(-.971,.971,t),16/last,.003),.0033,42);
 line(body,seam,t=>rear(mix(-splitX,splitX,t),17/last,.003),.0037,21);
 for(let d of [-1,1]){
  line(body,seam,t=>rear(d*mix(splitX,splitX+.117,step(.52,1,t)),mix(17/last,1,t),.003),.003,20);
  line(body,seam,t=>top(d*mix(splitX+.117,.791,t),mix(rearBase,back,t)),.003,16);
  line(body,seam,t=>{
   const start=rear(d*(splitX+.117),1,.003),finish=top(d*(splitX+.117),rearBase);
   return start.map((v,i)=>mix(v,finish[i],t))
  },.003,4);
  line(body,seam,t=>rear(d*mix(splitX,.919,t),16.91/last,.003),.003,15);
  if(!fd&&!classic&&!exotic)line(body,seam,t=>rear(d*(.921-.035*t*t),mix(17/last,.935,t),.003),.0035,18);
 }
 // Dark lower tray, vented diffuser and a shaped recess around each exhaust.
 const multi=exhaust===4;
 const pipeX=w*(multi?.708:id===0?.55:classic?.72:.636),pipeR=exhaust===1?.08:multi?.057:.063;
 const lipY=id===0?.194:classic?.191:exotic?.241:.209;
 const pipeY=lipY+.026;

 const tray=exotic||track||id===5||sedan||classic;
 const lowerWidth=tray?w*.847:w*.415;
 const lowerMat=classic?trim:rubber;
 patch(body,lowerMat,40,7,(u,v)=>{
  const x=(u*2-1)*(lowerWidth-.054*v);
  return [x,.118+(tray?.177:.159)*v+.043*(1-(x/w)**4),L-.014+.025*v-.067*(x/w)**6]
 });
 box(body,black,0,.163,L-.225,lowerWidth*1.93,.088,.282);
 for(let j=-2;j<=2;j++){
  const x=j*(exotic?.18:.122);
  const fin=box(body,dark,x,.181,L-.038,.019,tray?.121:.074,.118);
  fin.rotation.x=.218
 }
 for(const d of [-1,1]){
  if(exhaust===1&&d===1)continue;
  const mid=d*(pipeX-(multi?.067:0));
  rounded(body,black,mid,pipeY,L+.007,multi?.319:pipeR*2+.074,pipeR*2+.046,.044,.058);
  for(let j=0;j<(multi?2:1);j++){
   const x=d*(pipeX-j*.139);
   const r=pipeR;
   const nozzle=(profile,mat)=>patch(body,mat,32,profile.length-1,(u,v)=>{
    const [dia,dz]=profile[Math.round(v*(profile.length-1))];
    return [x+r*dia*Math.cos(u*2*pi),pipeY+r*dia*Math.sin(u*2*pi),L+dz]
   });
   nozzle([[1,-.038],[1,.068],[.984,.088],[.943,.092],[.886,.091],[.859,.089],[.864,.04]],metal);
   nozzle([[.876,.088],[.858,.063],[.858,.035]],gunmetal);
   tube(body,black,[x,pipeY,L+.011],[x,pipeY,L+.044],r*.88,32);
   mesh(body,new T.TorusGeometry(r*.965,.0022,4,32),alloy,x,pipeY,L+.092);
  }
 }
 const plateY=section(rearBase,10.06/last)[1]+.005;
 const plateW=classic?.436:.369;
 rounded(body,trim,0,plateY,L+.026,plateW+.072,.21,.024,.016);
 rounded(body,black,0,plateY,L+.032,plateW+.045,.195,.009,.014);
 for(const d of [-1,1]){
  const px=(plateW/2+.079)*d,py=plateY+.043;
  if(id===0||id===4||id===8){
   rounded(body,black,px,py,L+.029,.117,.077,.032,.009);
   rounded(body,d===1?lens:trim,px,py,L+.032,.109,.067,.015,.007);
   for(let i=-4;i<=4;i++)box(body,gunmetal,px+i*.011,py,L+.035,.003,.062,.003)
  }else{
   const sx=d*w*.735;
   rounded(body,black,sx,.414,L+.021,exotic?.253:.213,.052,.04,.021);
   rounded(body,lens,sx,.414,L+.025,exotic?.234:.195,.034,.01,.015);
   rounded(body,red,sx,.422,L+.028,.161,.006,.004,.003)
  }
 }
 rounded(body,dark,0,B-.067,L-.064,.281,.025,.029,.011);
 rounded(body,red,0,B-.067,L-.06,.252,.01,.006,.005);
 const plate=face(tex(512,252,(g,u,v)=>{
  const bg=g.createLinearGradient(0,0,0,252);
  bg.addColorStop(0,'#555264');bg.addColorStop(.24,'#f8ebde');bg.addColorStop(.65,'#ccc4cb');bg.addColorStop(1,'#9c97b5');
  g.fillStyle=bg;g.fillRect(0,0,u,v);
  g.fillStyle='#112626';g.textAlign='center';g.font='bold 56px sans-serif';
  g.fillText('横浜  3'+String(id+30),256,75);g.font='bold 62px sans-serif';g.fillText('ら',50,177);
  g.font='bold 136px monospace';g.fillText('40-'+String(id).padStart(2,'0'),296,209);
  g.fillStyle='#535161';for(const x of [47,465]){g.beginPath();g.arc(x,44,10,0,pi*2);g.fill()}
 }));
 plane(body,plate,0,plateY,L+.039,plateW,.182);
 rounded(body,white,0,plateY+.099,L+.043,.124,.005,.006,.002);
 const logoX=id===0?.237:0;
 // Tapered corner reflectors and the illuminated rear registration surround.
 const highLight=light(0xffdec1,.46);
 plane(body,highLight,0,plateY+.086,L+.052,.315,.102);
 if(id===0||id===4||id===10){
  for(const d of [-1,1]){
   line(body,gunmetal,t=>rear(d*(.39+.56*t),.125,.003),.006,17)
  }
 }

 tube(body,metal,[logoX,Y-.023,Z-.027],[logoX,Y-.023,Z+.032],.022);
 tube(body,black,[logoX,Y-.023,Z+.032],[logoX,Y-.023,Z+.034],.017);
 box(body,alloy,logoX,Y-.023,Z+.037,.023,.005,.005);
 const lensMat=face(optics,{side:T.DoubleSide});
 function round(x,y,r){
  // Bull's-eye lens: concave reflector, light guide and narrow rubber gasket.
  const housing=(mat,a,b,depth)=>patch(body,mat,36,1,(u,v)=>{
    const dx=r*mix(a,b,v)*Math.cos(u*2*pi),dy=r*mix(a,b,v)*Math.sin(u*2*pi);
    return atRear(x+dx,y+dy,depth)
  });
  housing(black,0,1.054,.014);
  housing(gunmetal,.967,1.022,.017);
  const lensMesh=patch(body,lensMat,36,5,(u,v)=>{
   const dx=r*v*Math.cos(u*2*pi),dy=r*v*Math.sin(u*2*pi);
   return atRear(x+dx,y+dy,.018+.009*(1-v*v))
  });
  const uv=lensMesh.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++){
   let angle=uv.getX(i)*2*pi,rad=uv.getY(i)*.5;
   uv.setXY(i,.5+rad*Math.cos(angle),.5+rad*Math.sin(angle))
  }
  plane(body,halo,x,y,L+.021,r*7.8,r*7.8)
 }
 function strip(x,y,a,b,angle=0,level=1){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const [mat,z,len,h] of [[black,.013,a+.028,b+.025],[lens,.016,a+.021,b+.016],[red,.02,a,b],[level?core:red,.022,a*.972,b*.235]]){
   patch(body,mat,12,2,(u,v)=>{
    const dx=(u-.5)*len,dy=(v-.5)*h;
    return atRear(x+dx*c-dy*s,y+dy*c+dx*s,z)
   })
  }
  plane(body,halo,x,y,L+.029,a*1.93,b+.36).rotation.z=angle
 }
 for(let d of [-1,1]){
  const x=w*d;
  if(style==='rings'){round(x*.755,Y,.113);round(x*.494,Y-.014,track?.076:.094)}
  if(fd){round(x*.768,Y-.017,.084);round(x*.539,Y-.012,.074);strip(x*.322,Y+.004,.143,.017,0,0)}
  if(id===8){round(x*.708,Y,.089);strip(x*.489,Y,.131,.025)}
  if(style==='quad')for(let i=0;i<4;i++)round(x*(.805-i*.153),Y+.014*Math.sin(i*pi/3),.061-i*.002);
  if(style==='bars')for(let i=0;i<3;i++)strip(x*(.788-i*.136),Y,.076,.168,d*.11);
  if(style==='blade')strip(x*.588,Y,.511,.042,d*.065);
  if(style==='split'){
   strip(x*.579,Y+.047,w*.583,.037,d*.035);
   strip(x*.626,Y-.012,w*.489,.022,d*.047);
   if(!vip)strip(x*.816,Y-.065,.101,.023,0,0)
  }
  if(style==='tall'){
   strip(x*.801,Y,.105,.196);strip(x*.645,Y-.062,.121,.061);strip(x*.645,Y+.007,.121,.032,0,0)
  }
  if(style==='arrow')for(let j=0;j<3;j++)for(const k of [-1,1])strip(x*(.805-.182*j),Y+.022+.031*k,.139,.023,k*d*.424);
  if(style==='sweep'){
   strip(x*.676,Y,.302,.052,d*.422);strip(x*.793,Y+.069,.109,.038,d*.7)
  }
 }
 if(wing){
  const high=wing===4||wing===5,roofWing=wing===3;
  const topY=roofWing?H+.019:high?H-.024:B+(wing===2?.152:.257);
  const z=roofWing?1.467:L-.228;
  const m=wing===1?dark:paint,span=w*(roofWing?.821:wing===5?.86:.901);
  for(const d of [-1,1]){
   const x=d*w*(high?.768:roofWing?.524:.584),lo=roofWing?H-.076:B-.022;
   const support=high?paint:dark;
   patch(body,support,12,9,(u,v)=>{
    const foot=Math.pow(1-v,4),tip=Math.pow(v,4),curve=wing===5?Math.sin(pi*v):0;
    return [x+d*(v*.039+curve*.085)+(.014+foot*.025+tip*.008+curve*.017)*Math.cos(u*2*pi),mix(lo-.025,topY,v),z+mix(-.066,.039,v)+(.043+foot*.046+tip*.023)*Math.sin(u*2*pi)]
   });
   rounded(body,support,x,lo+.025,z+.014,high?.155:.109,.026,.202,.011,.004);
   if(!high&&!roofWing){
    const endPlate=new T.Shape();
    endPlate.moveTo(-.113,-.038);endPlate.lineTo(.119,-.037);
    endPlate.quadraticCurveTo(.153,-.036,.159,-.016);endPlate.lineTo(.18,.067);
    endPlate.quadraticCurveTo(.182,.091,.146,.078);endPlate.lineTo(-.111,.011);
    endPlate.quadraticCurveTo(-.174,-.028,-.113,-.038);
    mesh(body,new T.ExtrudeGeometry(endPlate,{depth:.013,bevelThickness:.004,bevelSize:.003,bevelSegments:2}),m,span*d,topY,z).rotation.y=-pi*.5;
    for(const q of [-.066,.091])tube(body,metal,[d*span-.017,topY,z+q],[d*span+.017,topY,z+q],.005,8)
   }
  }
  patch(body,m,26,12,(t,v)=>{
   const a=v*2*pi,s=2*t-1;
   return [s*span,topY+.014*s*s+.022*Math.sin(a)+.013*Math.cos(a),z+.129*Math.cos(a)-.022*s*s]
  });
  line(body,dark,t=>[span*(2*t-1),topY+.011+.014*(2*t-1)**2,z+.127-.022*(2*t-1)**2],.006,16)
 }else if(id!==8&&id!==7){
  patch(body,exotic?dark:paint,20,8,(u,v)=>{
   const a=v*2*pi,s=2*u-1;return [s*w*.826,B+.014-.031*s*s+.018*Math.sin(a),L-.151+.077*Math.cos(a)-.033*s*s]
  })
 }
 const shadow=face(fadeTexture(.42),{transparent:true,color:0x000000,opacity:.98,depthWrite:false});
 plane(shell,shadow,0,.014,0,width*1.78,length*1.51).rotation.x=-pi/2;
 const flame=plane(shell,light(0xff6724,2.6),-pipeX,pipeY,L+.21,.51,.51);flame.visible=false;
 batch(body);
 return {root:shell,update(dist,a,fire,rpm){
  shell.position.z=-dist+L-2.35;body.rotation.x=Math.min(.022,Math.max(-.011,a*.002));
  body.position.y=.0008*Math.sin(rpm*.031+dist*6);
  for(const tire of wheels)tire.rotation.x=-dist/radius;
  flame.visible=fire
 }}
}
return {length:id=>designs[id][2],vehicle,skyline,fadeTexture,tex,basic,face,mesh,box,plane,rod,light,batch,cube,square}
})();
