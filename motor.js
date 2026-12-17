'use strict';
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const profiles={
  turbo:[.32,.4,.49,.64,.88,.98,1,.98,.949,.864,.66],
  rotary:[.32,.42,.53,.67,.79,.91,.98,1,.984,.945,.8],
  na:[.36,.51,.66,.77,.836,.89,.94,.99,1,.956,.83],
  v8:[.54,.68,.8,.87,.94,.99,1,.968,.9,.795,.64],
  twin:[.33,.49,.65,.84,.975,1,.998,.989,.955,.89,.705]
};
const fleet=[
 // name, engine, layout, Nm, limiter, mass, aero CdA, radius, final, profile, ratios, cylinders
 ['KAGURA GT-R','2.6L 直列6気筒 ツインターボ','AWD',398,8000,1540,.71,.327,3.545,'turbo',[3.827,2.36,1.685,1.312,1,.793],6],
 ['AKANE R7','1.3L 2ローター ターボ','FR',320,8500,1260,.61,.319,4.1,'rotary',[3.483,2.015,1.391,1,.762],4],
 ['HAYATE Si','1.6L 直列4気筒 NA','FF',181,9000,1010,.65,.296,4.785,'na',[3.23,2.105,1.458,1.107,.848],4],
 ['RAIDEN STI','2.0L 水平対向4気筒 ターボ','AWD',411,7700,1430,.74,.322,3.9,'turbo',[3.636,2.375,1.761,1.346,1.062,.842],4],
 ['SHION S15','2.0L 直列4気筒 ターボ','FR',300,7600,1240,.65,.317,3.692,'turbo',[3.626,2.2,1.541,1.213,1,.767],4],
 ['IBUKI Z','3.5L V型6気筒 NA','FR',373,7500,1500,.61,.334,3.538,'na',[3.794,2.324,1.624,1.271,1,.794],6],
 ['KAGURA R-X','3.8L V型6気筒 ツインターボ','AWD',640,7200,1740,.64,.352,3.7,'twin',[3.31,2.19,1.54,1.21,.97,.79],6],
 ['VANDAL 440','7.2L V型8気筒 OHV','FR',705,5900,1700,.92,.355,3.54,'v8',[2.65,1.93,1.39,1],8],
 ['NAGI RS','2.0L 直列4気筒 NA','FR',212,7800,1030,.69,.298,4.3,'na',[3.76,2.269,1.645,1.257,1,.843],4],
 ['KURENAI V','2.5L 直列6気筒 ターボ','FR',380,7200,1480,.69,.322,4.1,'turbo',[3.251,1.955,1.31,1,.753],6],
 ['OROCHI RZ','3.0L 直列6気筒 ツインターボ','FR',470,7600,1510,.68,.327,3.266,'twin',[3.827,2.36,1.685,1.312,1,.793],6],
 ['VIPERA V10','5.2L V型10気筒 NA','MR',575,8700,1475,.69,.342,3.73,'na',[3.31,2.05,1.56,1.25,1.03,.86,.72],10]
].map(([name,engine,drive,nm,limit,kg,drag,radius,final,profile,gears,cyl],id)=>({name,engine,drive,nm,limit,kg,drag,radius,final,profile,gears,cyl,id,turbo:['turbo','rotary','twin'].includes(profile)}));
const upgrades=[
 ['engine','吸排気・ECU','スポーツ触媒と燃調補正で全域のトルクを改善。','+6%','+12%',4500],
 ['wind','過給機 / カム','大径タービン、NA車はハイカム。高回転で伸びるが低回転が弱くなる。','STAGE 1','STAGE 2',8000],
 ['disc-3','タイヤ','高グリップなコンパウンドで発進時のスリップを軽減。','SPORT','SEMI SLICK',3500],
 ['weight','軽量化','内装撤去と外板の軽量化で慣性を低減。','−4%','−9%',5500],
 ['cog','クラッチ・フライホイール','回転の応答が鋭くなり、クラッチの接続が速くなる。','強化','ツイン',3000]
];
function defaults(i){return {launch:Math.round(fleet[i].limit*(fleet[i].drive==='AWD'?.64:.50)/100)*100,part:[0,0,0,0,0],final:fleet[i].final, gears:[...fleet[i].gears],map:100}}
function torque(c,rpm){
 const t=clamp(rpm/c.limit*10,0,10), i=Math.min(9,Math.floor(t)),u=t-i,a=profiles[c.profile];
 const blend=(a[i+1]-a[i])*u + u*(1-u)*((1-u)*((a[i+1]-a[Math.max(0,i-1)])/2-(a[i+1]-a[i]))+u*((a[i+1]-a[i])-(a[Math.min(i+2,10)]-a[i])/2));
 const pull=clamp((t-3.7)/3.4,0,1);
 return c.nm*(a[i]+blend)*(1+.06*c.part[0])*(1+c.part[1]*(pull*(c.turbo?.165:.111)-.031))*(1+(c.map-100)/100*(c.turbo?pull*.85:.9));
}
function setup(id,config=defaults(id)){
 let c={...fleet[id],...config};
 c.kg=Math.round(c.kg*[1,.96,.91][c.part[3]]);
 c.grip=[1,1.14,1.28][c.part[2]];
 c.eff=c.drive==='AWD'?.818:.876;
 c.ps=c.peak=0;
 for(let r=900;r<=c.limit;r+=10){
  const tq=torque(c,r);c.peak=Math.max(c.peak,Math.round(tq));c.ps=Math.max(c.ps,Math.round(tq*r/7023.5))
 }
 c.shift=c.gears.map((g,i)=>{
  const k=c.gears[i+1]/g;
  if(!k)return c.limit;
  for(let r=c.limit*.68;r<c.limit;r+=10)if(torque(c,r)<=k*torque(c,r*k))return Math.round(r);
  return c.limit
 });
 return c
}
const rpmPerMS=(c,g)=>c.gears[g-1]*c.final*60/(2*Math.PI*c.radius);
function carState(c){return {c,x:0,v:0,rpm:950,gear:1,engage:0,gas:0,spin:0,boost:0,cut:0,lock:0,acc:0}}
function drive(s,gas,clutch,dt){
 const {c,gear}=s, ratio=c.gears[gear-1]*c.final, k=rpmPerMS(c,gear), match=s.v*k;
 s.lock=Math.max(0,s.lock-dt);
 s.gas+=clamp(gas-s.gas,-dt*13,dt*8);
 const load=clamp((s.rpm/c.limit-.23)*3,0,1)*s.gas;
 s.boost+=(load-s.boost)*dt*(load>s.boost?5-c.part[1]*.68:8);
 s.engage=clutch||s.lock>0?0:Math.min(1,s.engage+dt*(4.1+c.part[4]*1.45));
 if(s.rpm>=c.limit)s.cut=.086;
 s.cut=Math.max(0,s.cut-dt);
 const throttle=s.cut?0:s.gas;
 const tq=torque(c,s.rpm)*throttle*(c.turbo?1-.32*load+.32*s.boost:1);
 s.output=tq*s.rpm/7023.5;
 const drag=.605*c.drag*s.v*s.v+c.kg*.014*9.81;
 const traction=c.grip*9.81*c.kg*({FF:.516,FR:.65,MR:.755,AWD:1.015})[c.drive];
 const sync=clamp((s.rpm-match)/1800,0,1);
 const friction=(1-throttle)*(18+s.rpm*.006);
 const transfer=(tq-friction+sync*c.nm*.42)*s.engage;
 let wheel=transfer*ratio*c.eff/c.radius;
 if(match>c.limit)wheel=-c.kg*2.1*s.engage;
 const slip=clamp((wheel/traction-1)*.7,0,1);
 s.spin+=(slip-s.spin)*dt*10;
 const force=Math.min(wheel,traction*(1-s.spin*.24));
 s.acc=(force-drag)/(c.kg*1.04);
 s.v=Math.max(0,s.v+dt*s.acc);
 s.x+=s.v*dt;
 const idle=950;
 const inertia=(1+c.part[4]*.16)*32*(370/c.nm);
 const free=s.rpm+dt*(tq-friction*2.8)*inertia*(1-s.engage);
 const coupled=Math.max(idle,s.v*k*(1+s.spin*.24));
 s.rpm=clamp(free+(coupled-free)*Math.min(1,dt*(match<2800?5:38)*s.engage),idle,c.limit+50);
}
