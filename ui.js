'use strict';
const $=s=>document.querySelector(s);
const icon=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const n=x=>x.toLocaleString('en-US'), two=x=>String(x).padStart(2,0);
const chapters=[
 ['湾岸の招待状','海浜埠頭','00:32','失踪した兄から、深夜の招待状が届いた。','手がかりは、湾岸で開かれる違法なゼロヨン。','ユウ',2,16.45,8000,'「その封筒、兄貴から預かったんだ。勝ったら裏を見ろってさ」','封筒の裏に整備工場の住所と、兄の字で「左の棚、三段目」。'],
 ['消えた記録','東雲倉庫街','01:05','棚に残されたのは、破られた整備ノート。','最後のページを持つ整備士、ナツを追え。','ナツ',4,14.8,10000,'「あの人が何を調べてたか、本当に知りたいの？」','破れたページには同じ夜のタイムが二つ。公式の記録は、兄の実測より半秒遅い。'],
 ['半秒の嘘','第三防波堤','01:46','計測係のレンは、誰かの指示で記録を変えた。','本当のタイムを賭けて、勝負を挑む。','レン',9,13.95,13000,'「あの夜のことは忘れろ。お前まで狙われるぞ」','レンは震える手で音声を再生した。「白い車を負けさせろ」。主催者クロウの声だ。'],
 ['黒い取引','新港大橋','02:18','勝敗を売り買いするクロウの賭けレース。','兄を最後に見たという女が、橋で待つ。','レイ',1,13.27,16000,'「あなたのお兄さん、証拠を持って逃げたの。あの白い車でね」','レイが渡したのは無線機。雑音の向こうに、懐かしい声が聞こえた。「決勝で待つ」'],
 ['夜を裂く音','北埠頭','03:07','決勝へ続く最後の一戦。相手はクロウ本人。','今夜の計測データは、全員に生中継される。','クロウ',11,12.65,20000,'「兄弟そろって、ずいぶん面倒なことをしてくれるな」','ゴールと同時に、兄が過去の生データを公開した。ざわめきの中、白いテールランプが四つ灯る。'],
 ['夜明けの約束','湾岸南直線','04:12','すべてが明るみに出た。残ったのは兄と二人。','あの日、果たせなかった約束の400メートル。','兄・カイ',0,11.98,30000,'「心配かけたな。今度こそ、正々堂々とやろう」','朝焼けの中、兄が笑った。「次はサーキットで会おう」。二人は同じ工場へ帰る。シャッターに、新しい看板を掛けるために。']
];
let data={quality:0,id:0,cr:15000,stage:0,configs:fleet.map(c=>defaults(c.id)),results:[],wins:0,runs:0,best:[],sound:true,assist:false,guide:true};
try{Object.assign(data,JSON.parse(localStorage.getItem('midnight400.fleet.meshy.v2')??localStorage.getItem('midnight400.fleet.meshy.v1')))}catch{}
data.configs.forEach((v,i)=>{v.launch??=defaults(i).launch});
let page=0,chapter=Math.min(5,data.stage),draft,tab=0,toastTimeout;
const app=$('#app'), pop=$('#pop');
const config=()=>data.configs[data.id], car=()=>setup(data.id,config());
function save(){try{localStorage.setItem('midnight400.fleet.meshy.v2',JSON.stringify(data))}catch{toast('ブラウザの保存領域を確認してください')}}
function toast(msg){$('#toast').textContent=msg;$('#toast').className='show';clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').className='',2500)}
function link(action,content,cls='',attr=''){return `<button class="${cls}" data-do="${action}" ${attr}>${content}</button>`}
function tool(action,img,label){return link(action,icon(img),'tool',`title="${label}" aria-label="${label}"`)}
const stripes='<i class="stripes"></i>';
const navs=[['race','レース'],['car-front','ガレージ'],['sliders-horizontal','チューニング'],['trophy','戦績']];
function header(){
 return `<header>${link('page0',stripes+'MIDNIGHT<span>400</span><i>3D</i>','logo')}
 <nav>${navs.map(([i,t],j)=>link('page'+j,icon(i,20)+t,j===page?'active':'')).join('')}</nav>
 <div class="utils"><div class="cash"><i>CR</i>${n(data.cr)}</div>
 ${tool('sound',data.sound?'volume-2':'volume-x',data.sound?'消音':'サウンドをオン')}${tool('settings','settings','設定')}</div></header>`
}
function sprite(id){return `<div class="sprite" style="--sheet:url(assets/cars${Math.floor(id/6)}.png);--x:${id%2*100}%;--y:${[0,50,100,0,50,100][Math.floor(id/2)]}%"></div>`}
function chart(c,full=false){
 const w=350,h=full?120:62, end=Math.ceil(c.limit/1000)*1000;
 const pts=Array.from({length:91},(_,i)=>{let r=i*c.limit/90,t=torque(c,r);return [r/end*w,h-t/c.peak*h*.9,h-t*r/7023.5/c.ps*h*.93]});
 const curve=j=>'M'+pts.map(p=>p[0].toFixed(2)+','+p[j].toFixed(2)).join(' L');
 return `<div class="curve"><div class="curveTop">エンジン曲線 <small><b></b>出力${full?' (PS)':''} <b></b>トルク${full?' (Nm)':''}</small></div>
 <svg preserveAspectRatio="none" width="100%" viewBox="0 -2 ${w} ${h+4}"><defs><linearGradient id="grad" x2="0" y2="1"><stop stop-color="#ff1a64" stop-opacity=".36"/><stop offset="1" stop-color="#ff1a64" stop-opacity="0"/></linearGradient></defs>
 ${Array.from({length:end/1000+1},(_,i)=>`<path d="M${w*i*1000/end} 0v${h}" stroke="#ffffff22"/>`).join('')}
 ${[0,1,2,3].map(i=>`<path d="M0 ${i*h/3}h${w}" stroke="#ffffff22"/>`).join('')}
 <path d="${curve(2)} V${h}H0Z" fill="url(#grad)"/>
 <path d="${curve(1)}" fill="none" stroke="#41c9fd" stroke-width="1.9"/>
 <path d="${curve(2)}" fill="none" stroke="#ff206c" stroke-width="2.6"/></svg>
 <div class="axis">${Array.from({length:end/1000+1},(_,i)=>`<span>${i}</span>`).join('')}<em>×1000 RPM</em></div></div>`
}
function stats(c){
 return [['gauge','最高出力',c.ps,'PS'],['engine','最大トルク',c.peak,'Nm'],['weight','車両重量',n(c.kg),'kg'],['gear','駆動方式',c.drive,'']].map(([i,t,v,u])=>`<div class="metric"><div>${icon(i,18)}${t}</div><strong>${v}</strong> <small>${u}</small></div>`).join('')
}
function home(){
 const [title,loc,time,l1,l2]=chapters[chapter], c=car();
 return `<main class="home"><div class="hero"></div>
 <section class="story">
 <div class="kicker">${stripes} STORY MODE <hr> CHAPTER ${two(chapter+1)} <span>/ 06</span></div>
 <h1>${title}</h1>
 <div class="meta">${icon('map-pin',17)}東京湾岸・${loc}<i></i>${icon('moon',17)}${time}<i></i>${icon('race',18)}400m</div>
 <p>${l1}<br>${l2}</p>
 <div class="row ctas">${link('story',icon('race',25)+'レース開始'+icon('chevrons-right',25),'primary')}${link('free',icon('gauge',21)+'フリー走行','secondary')}</div>
 <div class="chapters">${chapters.map(([t],i)=>link('chap'+i,'',i===chapter?'current':i<data.stage?'done':'',`aria-label="第${i+1}章 ${t}" title="${i>data.stage?'未解放':t}"`)).join('')}</div>
 </section>
 <section class="pit">
 ${link('page1',sprite(c.id)+`<div class="carTitle"><label>MY CAR</label><h2>${c.name}</h2><small>${c.engine}</small></div>`+icon('chevron-right',19),'currentCar')}
 <div class="metrics">${stats(c)}</div>
 ${link('page2',chart(c),'chartBtn')}
 </section></main>`
}
function sub(title,en,content){return `<main class="sub"><div class="subTitle"><h1>${title}</h1><span>${stripes}${en}</span>${page===1?link('showroom',icon('car-front',20)+'3Dビュー','openDisplay'):''}</div>${content}</main>`}
function garage(){
 return sub('ガレージ','GARAGE / 12 CARS',`<div class="grid">${fleet.map(({id})=>{
 const c=setup(id,data.configs[id]);
 return link('choose'+id,`<div class="row"><h2>${c.name}</h2>${id===data.id?'<label>✓ 選択中</label>':'<em>'+two(id+1)+'</em>'}</div>${sprite(id)}<div class="row foot"><span>${c.drive} ・ ${c.gears.length}MT</span><b>${c.ps} PS</b></div>`,'tile '+(id===data.id?'on':''))}).join('')}</div>`)
}
function cost(){return draft.part.reduce((v,l,i)=>v+upgrades[i][5]*(l*(l+1)-config().part[i]*(config().part[i]+1))/2,0)}
function tuner(){
 const c=setup(data.id,draft),base=fleet[c.id];
 return sub('チューニング','TUNING',`<div class="tuner"><div class="panel preview"><h2>${c.name}</h2><small>${c.engine} ・ ${c.drive}</small>${sprite(data.id)}
 <div id="dyno">${dyno(c)}</div></div>
 <div class="panel options"><div class="tabs">${['パーツ交換','ギア比・ECU'].map((s,i)=>link('tab'+i,s,i===tab?'on':'')).join('')}</div>
 ${tab===0?upgrades.map(([ic,name,desc,t1,t2,price],i)=>{
 const l=draft.part[i];
 return `<div class="part"><div><b>${icon(ic,18)}${name}</b><small>${desc}</small></div><div class="partRight"><div class="row">${link('less'+i,icon('minus',16),'',l<=config().part[i]?'disabled':'')}<strong>${['純正',t1,t2][l]}</strong>${link('more'+i,icon('plus',16),'',l===2?'disabled':'')}</div><em>${l===2?'MAX':'次の強化　'+n(price*(l+1))+' CR'}</em></div></div>`}).join(''):`<div class="gearTune"><small>右端は各段の限界速度。発進回転数はカウント中の上限です。低すぎると加速が鈍り、高すぎるとタイヤが滑ります。</small>
 ${[['最終減速比','final',2.7,5.3,.005],...base.gears.map((g,i)=>[(i+1)+'速',i,+(g*.82).toFixed(3),+(g*1.18).toFixed(3),.005]),[base.turbo?'過給圧補正':'出力制限','map',75,base.turbo?110:100,1],['発進回転数','launch',2000,c.limit-300,100]].map(([t,k,min,max,step])=>`<div><b>${t}</b><input type="range" aria-label="${t}" data-key="${k}" min="${min}" max="${max}" step="${step}" value="${draft[k]??draft.gears[k]}"><output></output></div>`).join('')}
 ${link('stock','純正設定に戻す','simple')}</div>`}
 <div class="apply row"><div>合計費用 <b>${n(cost())} CR</b></div>${link('apply',icon('check')+'設定を適用','primary')}</div></div></div>`)
}
function dyno(c){return `<div class="metrics">${stats(c)}</div>${chart(c,true)}<small>レブリミット　${n(c.limit)} rpm　 /　${c.gears.length}速 MT</small>`}
function outputs(){
 const c=setup(data.id,draft);
 document.querySelectorAll('output').forEach((e,i)=>{
 e.textContent=i===0?draft.final.toFixed(3):i===c.gears.length+2?n(draft.launch)+' rpm':i>c.gears.length?draft.map+'%':draft.gears[i-1].toFixed(3)+'　'+Math.round(c.limit/rpmPerMS(c,i)*3.6)+' km/h'
 })
}
app.oninput=e=>{
 const k=e.target.dataset.key;if(k==null)return;
 if(k in draft)draft[k]=+e.target.value;
 else draft.gears[k]=+e.target.value;
 $('#dyno').innerHTML=dyno(setup(data.id,draft));outputs()
};
function records(){let pb=data.best.filter(Boolean);
 return sub('戦績','RECORDS',`<div class="panel records"><div class="totals">${[['通算走行',data.runs],['ストーリー勝利',data.wins],['ベストタイム',pb.length?Math.min(...pb).toFixed(3)+' s':'—'],['クリア章数',data.stage+' / 6']].map(([t,v])=>`<div>${t}<h2>${v}</h2></div>`).join('')}</div>
 <h3>直近の走行記録</h3>${data.results.length?data.results.map(r=>`<div class="log"><label>${r.status}</label><span>${r.mode}</span><b>${fleet[r.id].name}</b><span>${r.speed} km/h</span><strong>${r.time} s</strong></div>`).join(''):'<div class="empty">'+icon('trophy',45)+'<p>まだ走行記録がありません。</p>'+link('page0','レースに戻る','primary')+'</div>'}</div>`)
}
function render(){
 app.innerHTML=header()+[home,garage,tuner,records][page]();outputs()
}
function go(i){page=i;if(i===2){draft=structuredClone(config());tab=0}render();window.scrollTo(0,0)}
function modal(body,cls=''){pop.className=cls;pop.innerHTML=body;if(!pop.open)pop.showModal()}
function settings(){modal(`<div class="row"><h2>設定</h2>${tool('close','x','閉じる')}</div>
 ${[['sound','サウンド','エンジン・シフト音・スタート音'],['assist','クラッチアシスト','発進と変速時のクラッチを自動操作'],['guide','シフトガイド','最適な変速タイミングを表示']].map(([k,t,d])=>`<div class="part"><div><b>${t}</b><small>${d}</small></div>${link(k,data[k]?'ON':'OFF','switch '+(data[k]?'on':''))}</div>`).join('')}
 <div class="settingsGraphic"><b>3D描画品質</b><div class="quality">${['自動','軽量','高画質'].map((t,i)=>link('quality'+i,t,'switch '+(data.quality===i?'on':''))).join('')}</div><small>動きが重い場合は「軽量」で走行時の解像度と路面の反射を抑えられます。</small></div>
 <div class="settingsGraphic"><b>車両モデル</b>
 ${GTModels.embedded?'<small>最終調整版（単体HTML）</small>':location.protocol==='file:'?'<small>初期3D版です。ほかのモデルはローカルサーバーから起動すると選べます。</small>':
 `<div class="quality modelVersions">${Object.entries(GTModels.versions).map(([key,label])=>`<a href="?model=${key}" class="switch ${key===GTModels.version?'on':''}" ${key===GTModels.version?'aria-current="true"':''}>${label}</a>`).join('')}</div><small>切り替えるとタイトルに戻ります。保存済みのチューニングと戦績は共通です。</small>`}</div>
 <div class="manual"><h3>操作方法</h3>${instructions()}</div>`)}
function instructions(){
 return `<p>${data.assist?'カウント中にアクセルを踏み、緑の合図で自動発進。':'クラッチを押しながらアクセルで回転を上げ、緑の合図でクラッチを離して発進。'}</p><p>${data.assist?'回転が上がったらシフトアップ。':'変速はクラッチを押し、シフトアップしてからクラッチを離す。'}${data.guide?' 緑のゾーンが変速の目安。':''}</p>
 <div class="keys"><span><kbd>W / ↑</kbd>アクセル</span><span><kbd>Space</kbd>クラッチ</span><span><kbd>D / →</kbd>シフトUP</span><span><kbd>A / ←</kbd>シフトDOWN</span></div><small class="tips">アクセルは Shift ＋ W で半開。タッチ操作では押したまま上に滑らせると踏み込みを弱められます。<br>C キーまたはカメラボタンで後方視点を切り替えます。</small>`
}
function briefing(free){
 const [title,loc,time,,,rival,rid,target,prize,dialog]=chapters[chapter];
 modal(`<div class="row"><label>${free?'FREE RUN':'CHAPTER '+two(chapter+1)}</label>${tool('close','x','閉じる')}</div><h2>${free?'フリー走行':title}</h2>
 ${free?'<p>400mの単独タイムアタック。発進や変速を練習して自己ベストを更新しよう。</p>':`<div class="rival">${sprite(rid)}<div><b>VS　${rival}</b><small>${fleet[rid].name}　/　${target.toFixed(3)} s</small></div></div><p>${dialog}</p>`}
 <div class="manual"><div class="row"><h3>操作方法</h3>${link('briefAssist','クラッチアシスト　'+(data.assist?'ON':'OFF'),'simple')}</div>${instructions()}</div>
 ${link('start',icon('race')+'スタートラインへ'+icon('chevrons-right'),'primary wide')}`);pop.dataset.free=+free
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-do]');if(!btn)return;
 const a=btn.dataset.do,k=parseInt(a.match(/\d+$/)?.[0]);
 if(a==='sound'||a==='assist'||a==='guide'||a==='briefAssist'){
 const prop=a==='briefAssist'?'assist':a;
 data[prop]=!data[prop];save();
 if(a==='briefAssist'){briefing(!!+pop.dataset.free);return}
 if(!race)document.querySelector('header').outerHTML=header();
 if(pop.open)settings();return
 }
 if(a==='close'){pop.close();return}
 if(a==='showroom'){openShowroom(data.id);return}
 if(showroom){
  const id=showroom.s.c.id;
  if(a==='nextModel'||a==='prevModel'){openShowroom((id+(a==='nextModel'?1:11))%12);return}
  if(a.startsWith('angle')){showroom.angle=[-.495,0,.495,Math.PI][k];showroom.height=k===1?1.43:1.13;refreshDisplay();return}
  if(a==='selectModel'){data.id=id;save();pop.close();go(0);toast(car().name+' を選択しました');return}
 }
 if(a==='settings'){settings();return}
 if(a.startsWith('quality')){data.quality=k;save();settings();return}
 if(a==='start'){pop.close();start(!!+pop.dataset.free);return}
 if(race){raceAction(a);return}
 if(a.startsWith('page'))go(k)
 else if(a==='story'||a==='free')briefing(a==='free')
 else if(a.startsWith('chap')){if(k>data.stage)toast('前のチャプターに勝利すると解放されます');else{chapter=k;render()}}
 else if(a.startsWith('choose')){data.id=k;save();go(0);toast(car().name+' を選択しました')}
 else if(a==='apply'){
 if(cost()>data.cr)return toast('クレジットが足りません');
 if(draft.gears.some((g,i)=>i&&g>=draft.gears[i-1]))return toast('上の段ほどギア比を小さくしてください');
 data.cr-=cost(); data.configs[data.id]=structuredClone(draft);save();render();toast('チューニングを適用しました')
 }else if(page===2){
 if(a==='stock')draft={...defaults(data.id),part:draft.part};
 if(a.startsWith('tab'))tab=k;
 if(a.startsWith('more'))draft.part[k]++;
 if(a.startsWith('less'))draft.part[k]--;
 render()
 }
});

let showroom=null;
function openShowroom(id){
 const previous=showroom;
 const c=setup(id,data.configs[id]);
 showroom={s:carState(c),rt:0,clock:0,phase:'display',free:true,opp:()=>0,inspect:true,angle:previous?.angle??-.495,height:previous?.height??1.13};
 modal(`<div class="displayFrame">
 <div class="row displayHeading"><div><label>${GTModels.versions[GTModels.version]}　 /　 ${two(id+1)}　—　12</label><h2>${c.name}</h2></div>${tool('close','x','閉じる')}</div>
 <canvas id="world"></canvas>
 <div class="displayNav">${tool('prevModel','chevron-left','前の車種')}${tool('nextModel','chevron-right','次の車種')}</div>
 <small class="dragInfo">ドラッグで360°回転</small></div>
 <div class="displayBar"><div class="angles">${['左後方','真後ろ','右後方','正面'].map((t,i)=>link('angle'+i,t,'')).join('')}</div>
 ${link('selectModel',icon('check',18)+(id===data.id?'この車で戻る':'この車を選ぶ'),'primary')}</div>`,'showroom');
 const current=showroom;
 try{Night3D.mount(current)}
 catch(error){console.error(error);pop.close();toast('3D表示には WebGL が必要です');return}
 const canvas=$('#world');let ox,oy;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ox=e.clientX;oy=e.clientY};
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  current.angle=current.angle+(e.clientX-ox)*4.5/canvas.clientWidth;
  current.height=clamp(current.height+(e.clientY-oy)*3.2/canvas.clientHeight,.53,2.91);
  ox=e.clientX;oy=e.clientY;refreshDisplay()
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 refreshDisplay()
}
let displayFrame;
function refreshDisplay(){
 cancelAnimationFrame(displayFrame);
 displayFrame=requestAnimationFrame(()=>{
  if(showroom&&pop.open){
   Night3D.draw(showroom);
   pop.querySelectorAll('.angles button').forEach((b,i)=>b.classList.toggle('selected',Math.cos(showroom.angle-[-.495,0,.495,Math.PI][i])>.97))
  }
 })
}
window.addEventListener('resize',()=>{if(showroom)refreshDisplay()});
pop.addEventListener('close',()=>{showroom=null;cancelAnimationFrame(displayFrame)});
