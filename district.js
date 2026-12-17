const district=(()=>{
 const T=THREE,{mesh,box,plane,rod,basic,face,light,tex,batch}=Workshop;
 const pi=Math.PI;
 function build(index){
 const root=new T.Group(),chunks=[];
 let seed=2853+index*73;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rng()*a.length)];
 const steel=basic(0x273049),dark=basic(0x0b1125),wall=basic(0x343d5c),edge=basic(0x8b98bb);
 const blue=basic(0x56ceff),red=basic(0xff174f),white=basic(0xf5f4ff);
 const blueGlow=light(0x489fff,1.32),redGlow=light(0xff1a64,1.2);
 const shopNames=['東雲モータース','湾岸自動車','東京電装','港湾運輸','中央倉庫','海岸通り','南埠頭物流','北港商事','深夜営業','首都高速','東都ホテル','湾岸通運'];
 const shopLatin=['MIDNIGHT','GARAGE 06','24H PARKING','NIGHTSHIFT','T O K Y O','TURBO +','AEON 24','MOTOR LAB'];
 const cityColors=[['#64ccff','#fc2369'],['#ffb852','#f94a2f'],['#35ffff','#685aff'],['#d6afff','#fd1c94'],['#51a3ff','#fc4250'],['#ffb17c','#7bd2ff']][index];
 function windowGrid(k){
  return tex(512,1024,(g,w,h)=>{
   g.fillStyle=['#0c162d','#14192d','#171c32','#151d37','#111730','#191b29'][k];g.fillRect(0,0,w,h);
   const cols=[10,8,6,12,11,7][k],rows=[15,18,12,14,20,12][k],a=w/cols,b=h/rows;
   for(let j=0;j<rows;j++){
    const lit=rng()>.64,sill=k%2?6:15;
    for(let i=0;i<cols;i++){
     const x=i*a,y=j*b,on=rng()<(lit?.7:.17);
     const tint=pick(['#6c88c9','#718ccd','#455ba1','#29438a','#efcba1','#94deff','#ebefff']);
     let fill=g.createLinearGradient(0,y,0,y+b-sill);
     fill.addColorStop(0,on?tint:'#131f3b');fill.addColorStop(1,on?'#213976':'#070e23');
     g.fillStyle=fill;g.fillRect(x+2,y+2,a-4,b-sill);
     g.fillStyle=on?'#d5edff':'#253753';g.fillRect(x+2,y+3,a-4,on?3:1);
     g.fillStyle='#060c1a8a';g.fillRect(x+2,y+b*.35,a-4,2);g.fillRect(x+2,y+5,3,b-sill);
     for(let q=0;q<4;q++)g.fillRect(x+2+rng()*(a-10),y+b-sill-rng()*11,4+rng()*7,12);
     if(rng()>.63){g.fillStyle='#070c21a8';g.fillRect(x+1,y+2,a-2,b*rng()*.8)}
     if(k===1||k===4){g.fillStyle='#040616';g.fillRect(x,y+b-5,a,6)}
    }
    g.fillStyle='#050a19';g.fillRect(0,(j+1)*b-2,w,2);
    if(j%4===0){g.fillStyle='#344057';g.fillRect(0,j*b,w,2)}
   }
   for(let i=0;i<cols;i+=k===0?2:3){g.fillStyle='#0e162b';g.fillRect(i*a-2,0,6,h);g.fillStyle='#364868';g.fillRect(i*a-2,0,1,h)}
  })
 }
 const walls=Array.from({length:6},(_,i)=>face(windowGrid(i)));
 function sign(text,color,vertical){
  return face(tex(vertical?128:768,vertical?768:128,(g,w,h)=>{
   g.fillStyle='#080e20';g.fillRect(0,0,w,h);
   g.shadowColor=color;g.shadowBlur=14;g.strokeStyle=color;g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
   g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
   g.font='900 81px "Noto Sans CJK JP",sans-serif';
   if(vertical)Array.from(text).forEach((c,i)=>{for(let j=0;j<2;j++)g.fillText(c,w/2,(i+.52)*h/text.length)});
   else{g.fillText(text,w/2,h*.51,w-50);g.fillText(text,w/2,h*.51,w-50)}
  }))
 }
 const signs=shopNames.map((t,i)=>sign(t,cityColors[i%2],true));
 const shops=shopLatin.map((t,i)=>sign(t,i%3?'#e6eeff':cityColors[1],false));
 const showrooms=Array.from({length:4},(_,k)=>face(tex(1024,256,(g,w,h)=>{
  const bands=['#416199','#644566','#284485','#6f5a4c'],accent=['#75bcff','#fc3b87','#435de8','#ed9963'];
  const shade=g.createLinearGradient(0,0,0,256);
  shade.addColorStop(0,bands[k]);shade.addColorStop(1,'#10142a');
  g.fillStyle=shade;g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   const x=i*64,u=x+5;
   g.fillStyle=rng()>.59?'#050e23a3':'#14223485';g.fillRect(x,0,65,256);
   g.fillStyle='#687da3';g.fillRect(u,20,54,2);
   g.fillStyle=accent[k];g.fillRect(u,12,59,7);
   g.fillStyle='#e6f5ff';g.fillRect(u,13,60,3);
   if(k===3){
    for(let j=0;j<42;j++){g.fillStyle='#0e0c1899';g.fillRect(x,47+j*5,64,3)}
   }else{
    if(i%3!==0){
     for(let q=0;q<5;q++){
      const y=100+q*25;
      for(let j=0;j<8;j++){
       g.fillStyle=pick(['#9c7e67','#141835','#999099','#354776','#e87a7a','#424771']);
       g.fillRect(u+j*7,y+rng()*5,6,19)
      }
      g.fillStyle='#050c22';g.fillRect(x,y+17,64,6);
      g.fillStyle='#8095b9';g.fillRect(x,y+17,64,1)
     }
    }else{
     g.fillStyle='#0a101f';g.fillRect(u,62,56,150);
     g.fillStyle=accent[k];g.fillRect(u+5,68,46,39);
     g.font='bold 18px Arial';g.fillStyle='white';g.fillText(pick(['24H','BAY','P5','08']),u+11,94)
    }
   }
   for(let j=0;j<6;j++){g.fillStyle='#212b4c66';g.fillRect(u+rng()*54,55+rng()*124,rng()*8,90)}
   let refl=g.createLinearGradient(0,0,164,163);
   refl.addColorStop(0,'#609de866');refl.addColorStop(.58,'#07081069');refl.addColorStop(1,'#0d132be3');
   g.fillStyle=refl;g.fillRect(x,0,64,256);
   g.fillStyle='#070e1d';g.fillRect(x,0,6,256);
   g.fillStyle='#4a6788';g.fillRect(x,0,1,256);
  }
  g.fillStyle='#06091a';for(const y of [34,212,228])g.fillRect(0,y,w,7);
  g.fillStyle='#121a2b';g.fillRect(0,230,w,26)
 })));
 const shutter=face(tex(384,240,(g,w,h)=>{
  g.fillStyle='#141831';g.fillRect(0,0,w,h);
  g.fillStyle='#2f3a56';for(let j=0;j<24;j++)g.fillRect(0,j*10,w,6);
  g.font='bold 74px Arial';g.fillStyle='#8a98bd';g.textAlign='center';g.fillText('P  24H',192,146)
 }));
 const machine=face(tex(160,285,(g,w,h)=>{
  g.fillStyle='#972047';g.fillRect(0,0,w,h);
  g.fillStyle='#6e8ddd';g.fillRect(9,10,142,131);
  for(let j=0;j<3;j++){
   for(let v=0;v<9;v++){g.fillStyle=pick(['#bbe2fb','#ff5159','#e9dbbf','#345799']);g.fillRect(15+v*15,19+42*j,10,26)}
   g.fillStyle='#ecf5ff';g.fillRect(13,44+42*j,135,4)
  }
  g.fillStyle='#050919';g.fillRect(23,221,111,36);g.fillRect(93,157,58,40);
  g.fillStyle='#ffe9fa';g.font='italic bold 25px Arial';g.fillText('湾岸',12,186)
 }));
 const numbers=[50,100,150,200,250,300,350].map(i=>sign(i+'  M','#f7faff',false));
 const board=face(tex(1536,174,(g,w,h)=>{
  g.fillStyle='#070819';g.fillRect(0,0,w,h);g.fillStyle='#ff1763';
  g.fillRect(0,0,w,7);g.fillRect(0,h-7,w,7);
  g.save();g.transform(1,0,-.2,1,0,0);
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
   g.fillStyle=(i+j)%2?'#fff':'#181b32';g.fillRect(j*38+34,i*38+11,38,38);g.fillRect(j*38+1234,i*38+11,38,38)
  }
  g.fillStyle='white';g.textAlign='center';g.font='900 126px sans-serif';g.fillText('FINISH   /   400 M',793,133,788);g.restore()
 }));
 function building(g,d,z,depth,h,w,offset,back){
  const x=d*(offset+w*.5);
  box(g,dark,x,h*.5,z,w-.09,h,depth-.08);
  const mat=pick(walls);
  const levels=Math.ceil(h/50);
  for(let i=0;i<levels;i++){
   const y=(i+.5)*h/levels;
   plane(g,mat,x,y,z+depth*.5,w,h/levels);
   plane(g,mat,d*offset,y,z,depth,h/levels).rotation.y=-d*pi/2
  }
  box(g,steel,x,h,z,w+.4,.47,depth+.4);
  box(g,wall,x,h+1.28,z,w*.4,2.8,depth*.4);
  box(g,red,x,h+2.84,z,.31,.32,.31);
  if(back)return;
  for(const v of [-1,1])box(g,steel,d*(offset-.06),h*.5,z+v*depth*.48,.33,h,.51);
  for(let j=0;j<3;j++)box(g,steel,x+w*(j-1)*.31,h/2,z+depth*.5,.14,h,.21);
  if(rng()>.3){
    const col=rng()>.36?blue:red;
    box(g,col,d*offset,h*.5,z+depth*.47,.14,h,.14);
    box(g,col,x,h*.95,z+depth*.51,w,.12,.12)
  }
  box(g,dark,d*(offset-.81),3.1,z,1.7,6.2,depth-.1);
  plane(g,showrooms[(Math.floor(Math.abs(z)/21)+(d===1?2:0)+index)%4],d*(offset-1.69),2,z,depth-.3,3.8).rotation.y=-d*pi/2;
  // Recessed shopfronts, loading shutters, service ducts and machines along both sidewalks.
  const fx=d*(offset-1.84);
  if((z< -3&&rng()>.43)||index===1){
   box(g,dark,fx,2,z-3.3,.26,4,5.57);
   plane(g,shutter,fx-.14*d,1.91,z-3.3,5.11,3.69).rotation.y=-d*pi/2
  }
  for(const j of [-1,1]){
   const f=z+j*(depth*.5-.4);
   box(g,dark,fx,3,f,.34,6,.85);
   box(g,wall,fx-.17*d,2.81,f,.19,5.6,.18);
   box(g,steel,fx-.21*d,.45,f,.25,.89,.54);
   if(j===1||rng()>.38){
    box(g,dark,fx-.47*d,1.16,f-.99,1.12,2.34,.83);
    plane(g,machine,fx-.47*d,1.16,f-.559,1.08,2.34);
    plane(g,redGlow,fx-.47*d,1.7,f-.52,2.5,2.44)
   }
  }
  for(let j=0;j<4;j++)box(g,dark,fx-.04*d,2.1,z+(j-1.5)*depth/4,.11,4.15,.095);
  box(g,dark,d*(offset-1.82),4.27,z,.51,.43,depth);
  box(g,rng()>.5?blue:red,d*(offset-2.13),4.11,z,.07,.116,depth-.48);
  plane(g,pick(shops),d*(offset-1.74),5.29,z,Math.min(12,depth*.93),1.55).rotation.y=-d*pi/2;
  if(rng()<.84){
   const size=1.45+rng()*.96,signZ=z+.38*depth,pos=d*(offset-1.43),signY=7.95+size*2.48;
   box(g,steel,pos,signY,signZ,size+.14,5.44*size,.41);
   plane(g,pick(signs),pos,signY,signZ+.22,size,size*5.4);
   plane(g,rng()>.5?blueGlow:redGlow,pos,signY,signZ+.28,5.38,18)
  }
 }
 // Every section has its own facade geometry so blocks behind the camera can be culled.
 for(let n=0;n<12;n++){
  const g=new T.Group(),z=-n*50+8;
  for(const d of [-1,1]){
   for(let i=0;i<2;i++){
    const depth=19+4.8*rng(),off=10.4+rng()*2.6,z0=z-12.5-i*25;
    const h= index===1?13+rng()*14:index===2||index===5?14+rng()*36:25+rng()*55;
    building(g,d,z0,depth,h,15+rng()*9,off,false);
    building(g,d,z0-14,24,66+rng()*81,25,34,true);
    if(i===0){
     box(g,dark,6.8*d,3.51,z0,.17,7.05,.17);
     box(g,wall,6.75*d,3.51,z0+.09,.094,7.05,.05);
     rod(g,wall,[d*6.8,6.9,z0],[d*5.84,7.69,z0],.139);
     box(g,wall,d*4.95,7.69,z0,1.92,.12,.16);
     box(g,white,4.3*d,7.61,z0,1,.16,.44);
     plane(g,blueGlow,4.3*d,7.48,z0+.34,6.2,3.6);
     plane(g,blueGlow,4.3*d,7.51,z0+.36,6.6,.74)
    }
   }
   box(g,steel,d*7.7,.08,z-25,4.6,.15,50);
   box(g,dark,5.56*d,.51,z-25,.34,.88,50);
   box(g,edge,5.56*d,.88,z-25,.39,.096,50);
   box(g,steel,5.56*d,.63,z-25,.4,.36,50);
   box(g,wall,5.56*d,.39,z-25,.43,.061,50);
   box(g,wall,5.56*d,.67,z-25,.43,.046,50);
   box(g,dark,5.56*d,.59,z-25,.449,.046,50);
   box(g,blue,5.56*d,.776,z-25,.418,.034,50);
   for(let j=0;j<10;j++){
    const a=z-5*j-2;
    box(g,steel,d*5.61,.667,a,.47,1.03,.204);
    box(g,j%2?red:white,d*5.6,1.104,a,.432,.115,.224);
    if(j%2===0)plane(g,redGlow,d*5.57,1.11,a+.16,1.96,.89)
   }
   if(n>0&&n<8){
    box(g,dark,5.42*d,1.74,z-8,.085,1.94,.09);
    plane(g,numbers[n-1],5.42*d,2.33,z-7.88,2.8,.78)
   }
  }
  if(n===8){
   for(let d of [-1,1])box(g,steel,5.24*d,3.95,-402.25,.39,7.9,.65);
   box(g,dark,0,6.88,-402.25,12,1.6,.72);
   plane(g,board,0,6.88,-401.87,12,1.49)
  }else if(n===2||n===5||n===7){
   const a=z-23;
   box(g,steel,0,8.51,a,23,1.51,4);
   box(g,edge,0,9.88,a+1.9,23,.12,.1);
   for(let j=-10;j<=10;j++)box(g,wall,j,9.39,a+1.87,.089,.95,.1);
   box(g,n===5?red:blue,0,7.83,a+2.04,23,.09,.18);
   plane(g,shops[n%8],0,8.56,a+2.026,8,1.2)
  }
  batch(g);root.add(g);chunks.push(g)
 }
 return {root,cull(distance,fast){chunks.forEach((c,i)=>c.visible=i*50>distance-67&&i*50<distance+(fast?108:204))}}
}
return build
})();
