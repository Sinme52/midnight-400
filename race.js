'use strict';
let race=null,audio,frameId=0,stamp=0;
const STEP=1/180;
function engineAudio(){
 if(!window.AudioContext||!data.sound)return;
 try{
 const ctx=new AudioContext(),master=ctx.createGain(),low=ctx.createBiquadFilter();
 master.gain.value=0;low.connect(master);master.connect(ctx.destination);
 const wave=ctx.createPeriodicWave(new Float32Array(10),new Float32Array([0,.8,.54,.43,.36,.21,.27,.16,.19,.1]));
 const osc=[1,2,3].map((_,i)=>{let o=ctx.createOscillator(),g=ctx.createGain();o.setPeriodicWave(wave);o.connect(g);g.gain.value=[.18,.27,.07][i];g.connect(low);o.start();return o});
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate), samples=noise.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 const loop=ctx.createBufferSource(),wind=ctx.createGain();loop.buffer=noise;loop.loop=true;loop.connect(wind);wind.connect(low);loop.start();
 return {ctx,update(s,mute){
  const t=ctx.currentTime, gas=s.gas, hz=s.rpm/60;
  osc.forEach((o,i)=>o.frequency.setTargetAtTime(hz*[1,s.c.cyl/2,s.c.cyl/2+.04][i],t,.022));
  low.frequency.setTargetAtTime(290+s.rpm*.14+gas*650,t,.03);
  wind.gain.setTargetAtTime(.02+s.v*.002+s.spin*.32,t,.05);
  master.gain.setTargetAtTime(mute||!data.sound?0:s.cut?.07:.19+.19*gas,t,.017)
 },blip(freq,d=.13,kind='sine'){
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
 o.type=kind;o.frequency.value=freq;o.connect(g);g.gain.value=.13;g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(ctx.destination);o.start();o.stop(t+d)
 }};
 }catch{return null}
}
// Sample the opponent's acceleration and shifts once, then synchronize the run to its chapter time.
function opponent(id,seconds){
 let s=carState(setup(id)),points=[0],dt=1/120;
 s.gas=1;s.rpm=4900;s.boost=.72;
 while(s.x<400&&points.length<5000){
  if(s.lock===0&&s.engage===1&&s.rpm>=s.c.shift[s.gear-1]-180&&s.gear<s.c.gears.length){s.gear++;s.lock=.23}
  drive(s,s.lock?0:1,false,dt);points.push(s.x)
 }
 const len=points.length-1;
 return t=>{if(t<=.18)return 0;if(t>=seconds)return 400+s.v*(t-seconds);
 const f=(t-.18)/(seconds-.18)*len,i=Math.floor(f);return points[i]+(points[i+1]-points[i])*(f-i)}
}
function start(free){
 cancelAnimationFrame(frameId);audio?.ctx.close();audio=engineAudio();
 const c=car(),[title,loc,time,,,rival,rid,target]=chapters[chapter];
 race={s:carState(c),free,rid,opp:opponent(rid,target),target,phase:'ready',paused:false,gas:false,throttle:1,clutch:false,clock:-3,lag:0,tip:'',until:0,good:0,shifts:0,reaction:null,first100:null,half:null,pullRPM:0,held:0,rt:0};
 const pedal=(key,txt,name)=>`<button class="pedal ${key}" data-input="${key}"><kbd>${name}</kbd>${txt}</button>`;
 app.innerHTML=`<main class="track"><canvas id="world"></canvas>
 <div class="raceTop"><div class="timer"><label>${free?'FREE RUN':'CHAPTER '+two(chapter+1)}</label><strong id="time">0.000 <small>s</small></strong></div>
 <div class="progress"><div class="row"><b id="dist">0 M</b><span>${free?'TIME ATTACK':'VS　'+rival}</span><b>400 M ${icon('race',16)}</b></div><div><i id="other"></i><i id="me"></i></div></div>
 <div class="raceTools">${link('camera','<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="20" height="15" rx="3"/><path d="M7 6l2-3h6l2 3"/><circle cx="12" cy="13" r="4"/></svg><span></span>','camera')}${tool('pause','pause','ポーズ')}</div></div>
 <div class="lights" id="lights"></div>
 <div class="hud"><div class="call" id="call"></div>
 <div class="dials">
 <div class="gearBox"><strong id="gear">1</strong>GEAR</div>
 <div class="tach"><div class="row"><div><strong id="rpm">950</strong> RPM</div><span id="power"></span></div><div class="bar"><div id="rev"></div><i id="zone"></i><u id="needle"></u></div>
 <div class="axis">${Array.from({length:Math.ceil(c.limit/1000)+1},(_,i)=>'<b>'+i+'</b>').join('')}</div></div>
 <div class="speed"><strong id="speed">0</strong>km/h</div></div>
 <div class="controls">${pedal('clutch',data.assist?'自動':'クラッチ','SPACE')}${pedal('down','− DOWN','A / ←')}${pedal('up','＋ UP','D / →')}${pedal('gas','アクセル','W / ↑')}</div></div></main>`;
 if(data.assist)$('.clutch').disabled=true;
 document.querySelectorAll('.pedal').forEach(b=>{
 let y0;
 b.onpointerdown=e=>{e.preventDefault();y0=e.clientY;b.setPointerCapture(e.pointerId);control(b.dataset.input,true)};
 b.onpointermove=e=>{if(b.dataset.input==='gas'&&b.hasPointerCapture(e.pointerId))ramp(clamp(1+(e.clientY-y0)/130,.1,1))};
 b.onlostpointercapture=()=>control(b.dataset.input,false);
 b.oncontextmenu=e=>e.preventDefault()
 });
 if(!prepareScene())return;stamp=performance.now();frameId=requestAnimationFrame(tick)
}
function ramp(value){
 if(!race)return;
 race.throttle=value;
 const b=$('.gas');if(b)b.style.setProperty('--gas',(value*100)+'%')
}
function hint(t,d=1){race.tip=t;race.until=race.rt+d}
function control(key,down){
 let r=race;
 if(!r||r.paused||r.phase==='end'||(data.assist&&key==='clutch'))return;
 const {s}=r;
 $('.'+key).classList.toggle('held',down);
 if(key==='clutch'||key==='gas')r[key]=down;
 if(key==='gas')ramp(1);
 if(r.phase==='ready'&&down&&key===(data.assist?'gas':'clutch')){
  audio?.ctx.resume();r.phase='count';audio?.blip(530,.28);
 }else if(r.phase==='count'&&!down&&key==='clutch'){
  r.phase='ready';r.clock=-3;hint('緑の合図までクラッチをキープ',1.5)
 }else if(r.phase==='run'&&down&&(key==='up'||key==='down')){
  const up=key==='up', gear=s.gear+(up?1:-1);
  if(gear<1||gear>s.c.gears.length||s.lock>0)return;
  if(!data.assist&&!r.clutch){hint('クラッチを押しながら変速',1.25);audio?.blip(53,.21,'sawtooth');return}
  if(s.v*rpmPerMS(s.c,gear)>s.c.limit){hint('回転数が高すぎます');return}
  const diff=s.c.shift[s.gear-1]-(r.pullRPM||s.rpm);
  if(up){r.shifts++;if(diff<=660&&diff>=-210&&r.held<.3){r.good++;hint('PERFECT SHIFT',.74)}
   else hint(diff>660?'EARLY  /  少し早い':'LATE  /  少し遅い',.78)}
  else hint('DOWN SHIFT',.55);
  s.gear=gear;s.lock=data.assist?.22:.105;s.engage=0;r.pullRPM=0;r.held=0;audio?.blip(98,.13,'triangle');
 }
 if(key==='clutch'&&down)r.pullRPM=s.rpm;
 if(key==='clutch'&&!down)r.pullRPM=0
}
const bind={KeyW:'gas',ArrowUp:'gas',Space:'clutch',KeyD:'up',ArrowRight:'up',KeyA:'down',ArrowLeft:'down'};
function press(e){
 if(!race||race.phase==='end'||e.repeat)return;
 if(e.type==='keydown'&&e.code==='KeyC'&&!race.paused){Night3D.change(race);return}
 if(e.type==='keydown'&&(e.code==='Escape'||e.code==='KeyP')){e.preventDefault();if(!race.paused)pause();else resume();return}
 if(e.key==='Shift'&&race.gas)ramp(e.type==='keydown'?.5:1);
 if(bind[e.code]&&!race.paused){
  e.preventDefault();control(bind[e.code],e.type==='keydown');
  if(e.shiftKey&&bind[e.code]==='gas')ramp(.5)
 }
}
window.addEventListener('keydown',press);window.addEventListener('keyup',press);
window.addEventListener('blur',()=>{if(race&&!race.paused&&race.phase!=='end')pause()});
pop.oncancel=e=>{if(race){e.preventDefault();race.paused?resume():leave()}};
function pause(){
 race.paused=true;audio?.update(race.s,true);cancelAnimationFrame(frameId);
 modal(`<h2>PAUSE</h2>${instructions()}${link('resume',icon('play')+'再開','primary wide')}${link('retry','リトライ','secondary wide')}${link('home','レースを終了','secondary wide')}`)
}
function resume(){
 if(!race?.paused)return;
 pop.close();race.paused=false;
 race.gas=false;race.clutch=false;
 document.querySelectorAll('.pedal').forEach(b=>b.classList.remove('held'));
 if(race.phase==='count'){race.phase='ready';race.clock=-3}
 stamp=performance.now();frameId=requestAnimationFrame(tick)
}
function leave(i=0){
 pop.close();cancelAnimationFrame(frameId);race=null;audio?.ctx.close();audio=null;go(i)
}
function raceAction(a){
 if(a==='camera')Night3D.change(race);
 if(a==='pause')pause();
 if(a==='resume')resume();
 if(a==='home'){if(race.won)chapter=Math.min(chapter+1,5);leave()}
 if(a==='tune'){if(race.won)chapter=Math.min(chapter+1,5);leave(2)}
 if(a==='next'){chapter=chapter===5?0:chapter+1;leave()}
 if(a==='retry'){pop.close();start(race.free)}
}
function step(r,dt){
 const s=r.s;
 r.rt+=dt;
 if(r.phase==='count'){
 const prev=Math.ceil(-r.clock);r.clock+=dt;
 if(r.clock>=-1e-6){r.phase='run';r.clock=0;r.until=0;audio?.blip(1040,.55)}
 else if(Math.ceil(-r.clock)<prev)audio?.blip(530,.28)
 }
 const running=r.phase==='run',clutch=!running||r.clutch;
 if(running){
 r.clock+=dt;
 if(!clutch&&r.reaction===null){
 r.reaction=r.clock;
 hint(s.rpm<s.c.limit*.36?'回転不足':s.rpm>s.c.limit*.86?'高回転スタート':'GOOD START',.75)
 }
 if(s.rpm>=s.c.limit-450)r.held+=dt;else if(s.rpm<s.c.limit*.8&&!clutch)r.held=0;
 }
 let gas=r.gas?r.throttle:0;
 // A two-step launch limiter holds boost during staging. Lift to choose a lower launch speed.
 if(!running&&s.rpm>=s.c.launch)gas=0;
 drive(s,s.lock&&data.assist?0:gas,clutch,dt);
 if(!running)return;
 if(!r.first100&&s.v>=100/3.6)r.first100=r.clock;
 if(!r.half&&s.x>=200)r.half=r.clock;
 if(s.x>=400||r.clock>=45){r.clock-=(s.x>=400?(s.x-400)/s.v:0);r.phase='end'}
}
function tick(now){
 const r=race;if(!r||r.paused||r.phase==='end')return;
 r.lag+=Math.min(.25,(now-stamp)/1000);stamp=now;
 while(r.lag>=STEP&&r.phase!=='end'){step(r,STEP);r.lag-=STEP}
 audio?.update(r.s,r.phase==='end');paint(r);instruments(r);
 if(r.phase==='end')finish(r);else frameId=requestAnimationFrame(tick)
}
function instruments(r){
 const {s,clock,phase}=r,c=s.c,goal=c.shift[s.gear-1],scale=Math.ceil(c.limit/1000)*1000;
 const rev=s.rpm/scale*100, near=s.rpm>=goal-660&&s.rpm<=goal+210&&s.gear<c.gears.length;
 $('#gear').textContent=s.gear;$('#speed').textContent=Math.round(s.v*3.6);
 $('#time').textContent=Math.max(0,clock).toFixed(3)+' s';
 $('#dist').textContent=Math.min(400,Math.floor(s.x))+' M';
 $('#me').style.width=Math.min(100,s.x/4)+'%';
 $('#other').style.width=(r.free?0:Math.min(100,r.opp(clock)/4))+'%';
 $('#rpm').textContent=n(Math.round(s.rpm/10)*10);
 $('#power').textContent=Math.round(s.output||0)+' PS　/　'+(s.spin>.22?'SLIP':s.lock||r.clutch?'CLUTCH':r.gas&&r.throttle<.99?Math.round(r.throttle*100)+'%':c.name);
 $('#rev').style.width=rev+'%';$('#needle').style.left=rev+'%';
 $('#zone').style.cssText=data.guide&&s.gear<c.gears.length?'left:'+(goal-660)/scale*100+'%;width:'+Math.min(870,scale-goal+660)/scale*100+'%':'display:none';
 $('#rev').style.background=near&&data.guide?'#47ffc4':s.rpm>c.limit-280?'#ff254e':'linear-gradient(90deg,#197efd,#73c7ff)';
 let tip='',headline='',active=false;
 if(phase==='ready'){tip=data.assist?'アクセル長押しでカウント開始':'クラッチ長押しでカウント開始';headline='READY'}
 else if(phase==='count'){headline=Math.ceil(-clock);tip=data.assist?'アクセルをキープ':'アクセルを踏み、緑でクラッチを離す'}
 else{
 if(clock<.72){headline='GO!';active=true}
 if(r.clutch&&r.reaction===null)tip='クラッチを離して発進';
 else if(r.clutch&&s.lock===0)tip=r.pullRPM&&s.gear<c.gears.length?'シフトを選んでクラッチを離す':'クラッチを離す';
 else if(!r.gas&&!r.clutch)tip='アクセルを踏む';
 else if(s.gear<c.gears.length&&data.guide&&(near||s.rpm>=goal)){tip=data.assist?'SHIFT UP':'クラッチ ＋ SHIFT UP';active=near}
 }
 if(r.rt<r.until){tip=r.tip;active=/PERFECT|GOOD/.test(tip)}
 $('#lights').textContent=headline;$('#lights').classList.toggle('green',clock>=0);
 $('#call').textContent=tip;$('#call').classList.toggle('green',active)
}
function finish(r){
 const {s,free,clock,target}=r, dnf=s.x<400, won=!free&&!dnf&&clock<target, time=clock.toFixed(3),speed=Math.round(s.v*3.6);
 const status=dnf?'DNF':free?'FREE':won?'WIN':'LOSE',pb=!dnf&&(!data.best[data.id]||data.best[data.id]>clock);
 r.won=won;
 if(pb)data.best[data.id]=clock;
 const reward=dnf||free?0:won?chapters[chapter][8]:2000;
 data.runs++;data.cr+=reward;
 if(won){data.wins++;data.stage=Math.max(chapter+1,data.stage)}
 data.results.unshift({status,mode:free?'フリー':'第'+(chapter+1)+'章',id:data.id,speed,time:dnf?'—':time});
 data.results=data.results.slice(0,20);save();
 audio?.blip(won?880:240,.6);
 const text=dnf?'制限時間は45秒。クラッチを離して加速し、回転計を見て次の段へ。':won?chapters[chapter][10]:free?'タイムは車種ごとに保存されます。':r.reaction>.45?'スタートの反応で差がついた。緑の合図に合わせて発進しよう。':r.good!==r.shifts?'緑のゾーンでクラッチを切り、すばやく次のギアへ。':'ガレージで車を選び直すか、タイヤと出力を強化して挑もう。';
 modal(`<div class="row"><label>${won&&chapter===5?'STORY COMPLETE':free?'FREE RUN':'CHAPTER '+two(chapter+1)}</label>${tool('home','x','レースに戻る')}</div>
 <div class="row res"><h2>${dnf?'TIME UP':won?'VICTORY':free?'FINISH':'DEFEAT'}</h2><b>${dnf?'DNF':time+' s'}</b></div>
 <small>${pb?'★ 自己ベスト　':''}${free?'400 m':('相手 '+target.toFixed(3)+' s　/　獲得 '+n(reward)+' CR')}</small>
 <div class="splits">${[['反応時間',r.reaction],['0–100 km/h',r.first100],['200 m',r.half]].map(([t,v])=>`<div>${t}<b>${v?v.toFixed(3)+' s':'—'}</b></div>`).join('')}<div>終速<b>${speed} km/h</b></div></div>
 <label>PERFECT SHIFT　${r.good} / ${r.shifts}</label><p>${text}</p>
 ${link(won?'next':'retry',won?chapter===5?'エンディングを閉じる':'次のチャプターへ':'リトライ','primary wide')}
 <div class="row resultBtns">${link('home','レースに戻る','simple')}${link('tune','チューニング','simple')}${won?link('retry','リトライ','simple'):''}</div>`)
}

GTModels.ready.then(failed=>{render();if(failed.length)toast(failed.join('、')+' は標準モデルを表示します')});
