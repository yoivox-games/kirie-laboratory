'use strict';
readPublicScore.then(ready=>{
 if(!ready)return;
'use strict';
(()=>{
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const app=$('#app'),stage=$('#stage'),panel=$('#body'),shade=$('#shade');
const storage='crowned.felix.1';
const stored=()=>{try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}};
const settings={name:'PLAYER',level:'easy',speed:1,offset:0,volume:75,
  lite:matchMedia('(prefers-reduced-motion: reduce)').matches};
let statusTimer;
function notice(msg){const el=$('#alert');el.textContent=msg;el.style.display='block';clearTimeout(statusTimer);statusTimer=setTimeout(()=>el.style.display='none',3400)}

const scoreFmt=v=>v.toLocaleString('en-US');
const images={},render=painter(stage,images);
const held=new Map(), lanes=$$('#keys button');
let screen='home',modal='',previousFocus,forceTurn=false;
let playing=false,run=null,freeze=0,since=0,countUntil=0,loading=false;
let ctx,decoded,mainSource,master,musicLevel,visual,spectrum,previewSource,previewToken=0,listening=false;
function wakeAudio(){
 if(!ctx){
  const AC=window.AudioContext||window.webkitAudioContext;
  ctx=new AC({latencyHint:'interactive'});
  master=ctx.createGain();master.gain.value=settings.volume/100;master.connect(ctx.destination);
  visual=ctx.createAnalyser();visual.fftSize=512;visual.smoothingTimeConstant=.72;
  musicLevel=ctx.createGain();musicLevel.connect(master);
  visual.connect(musicLevel);spectrum=new Uint8Array(visual.frequencyBinCount);
  ctx.onstatechange=()=>{if(playing&&ctx.state!=='running')pause()};
 }
 return ctx.resume();
}
function ensureAudio(){
 const resumed=wakeAudio();
 if(!decoded){
  const url=track().audio;
  const audio=async()=>{
   if(!url.startsWith('data:')){
    const response=await fetch(url);if(!response.ok)throw Error('Music unavailable');
    return response.arrayBuffer();
   }
   const b=atob(url.slice(url.indexOf(',')+1)),v=new Uint8Array(b.length);
   for(let j=0;j<b.length;j++)v[j]=b.charCodeAt(j);
   return v.buffer;
  };
  const promise=audio().then(raw=>ctx.decodeAudioData(raw)).catch(e=>{if(decoded===promise)decoded=null;throw e});
  decoded=promise;
 }
 return Promise.all([resumed,decoded]).then(a=>a[1]);
}
function newSource(buf){
 // Track trim is independent of the volume slider and calibration clicks.
 musicLevel.gain.value=10**((track().gainDb||0)/20);
 const s=ctx.createBufferSource();s.buffer=buf;s.connect(visual);return s;
}
function silence(s){if(s){s.onended=null;try{s.stop()}catch{}s.disconnect()}}
function stopListen(){
 clearTimeout(previewTimer);app.dataset.preview='off';
 ++previewToken;silence(previewSource);previewSource=null;listening=false;
 $('#listen').classList.remove('on');$('#listen use').setAttribute('href','#triangle');$('#listen').setAttribute('aria-label','曲を試聴');
}
async function listen(auto=false){
 if(listening&&!auto){stopListen();syncBed();return}
 stopListen();stopBed();
 const token=++previewToken;listening=true;
 $('#listen').classList.add('on');$('#listen use').setAttribute('href','#pause');$('#listen').setAttribute('aria-label','試聴を停止');
 try{
 const buf=await ensureAudio();
 if(token!==previewToken)return;
 const clip=DATA.song.preview;
 const from=clip?clip[0]/1000:Math.max(0,Math.min(buf.duration-13,(DATA.song.cues?.solo||37750)/1000-2.5));
 const until=Math.min(buf.duration,clip?clip[1]/1000:from+12.8);
 previewSource=newSource(buf);app.dataset.preview=activeTrack;
 if(auto){previewSource.loop=true;previewSource.loopStart=from;previewSource.loopEnd=until;previewSource.start(0,from)}
 else{previewSource.onended=()=>{stopListen();syncBed()};previewSource.start(0,from,until-from)}
 }catch{if(token!==previewToken)return;stopListen();notice('音源を開けません。ブラウザで開いてください')}
}
function now(){
 if(!playing||!ctx)return freeze;
 return ctx.currentTime<countUntil?freeze:(ctx.currentTime-since)*1000;
}
function begin(buf,pos,wait){
 silence(mainSource);mainSource=newSource(buf);
 freeze=pos;
 const at=ctx.currentTime+wait;
 countUntil=wait?at:0;since=at-pos/1000;
 mainSource.start(Math.max(since,at),Math.max(0,pos/1000));
 playing=true;
}
async function start(demo=false,resume=false){
 if(loading)return;
 if(!resume&&phase==='free'&&!songOpen(activeTrack)){notice('この曲はまだ解放されていません');return}
 loading=true;stopListen();stopBed();$('#wait').hidden=false;
 try{
  const buf=await ensureAudio();
  if(!(await artReady))throw Error('graphics');
  if(document.hidden){notice('画面を表示してから始めてください');return}
  if(!resume){
   const solo=DATA.song.cues?.solo||37750;
   performId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   if(phase==='finale'&&progress.pendingFinale!==who().id){progress=story.beginFinale(progress,who().id);save()}
   run=new PerformanceRun(DATA.song.charts[settings.level],settings.level,demo,render.flash,[solo,solo+7250]);
   render.clear();
  }
  hideModal();view('game');held.clear();
  begin(buf,resume?freeze:-1800,resume?1.5:0);
  if(!$('#portrait').hidden)pause();
 }catch(err){console.error(err);notice('読み込めませんでした。ファイルをブラウザで開き直してください')}
 finally{$('#wait').hidden=true;loading=false}
}
function pause(){
 if(!playing)return;
 freeze=now();playing=false;run.interrupt();held.clear();
 silence(mainSource);mainSource=null;open('pause');
}
function leave(){
 if(screen==='tower'&&readingTower)return library();
 playing=false;held.clear();silence(mainSource);mainSource=null;
 stopListen();hideModal();run=null;
 if(phase==='finale'&&progress.pendingFinale){progress=story.cancelFinale(progress);save()}
 if(returnTo==='festival'&&screen!=='festival')festival();else goHome();
}
function view(id){
 if(screen==='tower'&&id!=='tower'&&$('#readingConductor')){
  $('#readingConductor').remove();$('#heroImg').hidden=false;
 }
 document.activeElement?.blur();screen=id;app.dataset.screen=id;
 for(const e of $$('.screen'))e.hidden=e.id!==id;
 if(id!=='home')clearTimeout(previewTimer);
 syncBed();
}
// Campaign state and stage selection. The original trial save is read once, never overwritten.
const {catalog,artists,tracks,scenes:knownScenes,banter}=DATA;
// Reading history may contain drafts which are no longer offered in any menu.
const story=createCampaign(catalog,knownScenes);
const scenes=knownScenes.filter(s=>s.kind!=='retired');
const legacy=stored(), keyName=catalog.storageKey, prefKey='crowned.options.v2';
let unreadable='',progress=story.initial(),freeBest={};
function restore(){
 try{
  const raw=localStorage.getItem(keyName);
  if(raw){
   const test=story.decodeSave(raw);
   if(test.ok)progress=test.state;
   else{unreadable=raw;notice('記録を読み込めませんでした。設定から元の記録を書き出せます')}
  }else progress=story.importLegacy(progress,legacy);
  const opts=JSON.parse(localStorage.getItem(prefKey)||'{}');
  Object.assign(settings,validatedSettings({...legacy,...opts}));
  freeBest=freeScores(opts.freeBest);
 }catch{notice('このブラウザでは記録を保存できません')}
 settings.name=progress.name;
}
function freeScores(v){
 return Object.fromEntries(Object.entries(v||{}).filter(([k,val])=>Number.isInteger(val)&&val>=0&&val<=1000000&&/^[a-z_]+$/.test(k)));
}
function validatedSettings(v){
 const between=(k,l,h,d)=>Number.isFinite(v[k])?Math.min(h,Math.max(l,v[k])):d;
 return {level:v.level==='normal'?'normal':'easy',volume:between('volume',0,100,75),offset:between('offset',-250,250,0),
 speed:between('speed',.7,1.8,1),lite:typeof v.lite==='boolean'?v.lite:settings.lite};
}
function save(){
 try{
  if(!unreadable)localStorage.setItem(keyName,story.encodeSave(progress));
  localStorage.setItem(prefKey,JSON.stringify({...validatedSettings(settings),freeBest}));
 }catch{notice('記録を保存できませんでした')}
}
function saveFile(){
 const raw=unreadable||JSON.stringify({game:'CROWNED',version:1,progress,options:validatedSettings(settings),freeBest,reading:[...reading]});
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 link.download=unreadable?'CROWNED-original.json':'CROWNED-save.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
}
let pendingImport=null;
$('#loadFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>4000000)throw Error();
  const v=JSON.parse(await f.text());
  if(v.game!=='CROWNED'||v.version!==1||!story.validate(v.progress))throw Error();
  const scores=freeScores(v.freeBest);
  pendingImport={reading:validPages(v.reading),progress:v.progress,settings:validatedSettings(v.options||{}),scores};
  open('import');
 }catch{notice('有効な CROWNED の記録を選んでください')}
};
const route=id=>catalog.routes.find(r=>r.id===id);
const sceneBy=id=>knownScenes.find(s=>s.id===id);
// Reading progress is separate from campaign scores, gates and choices.
const libraryKey=keyName+'.reading.v1';
const validPages=ids=>(Array.isArray(ids)?ids:[]).filter(id=>sceneBy(id));
let reading=new Set(),shelf='',readingTower=false;
try{reading=new Set(validPages(JSON.parse(localStorage.getItem(libraryKey))))}catch{}
function saveReading(){
 try{localStorage.setItem(libraryKey,JSON.stringify([...reading]))}
 catch{notice('物語モードの既読を保存できませんでした')}
}
const readEither=id=>seen(id)||reading.has(id);
const novelPath=r=>[r.introduction,...r.dailyScenes,r.invitation];
function canReadPage(id){
 const item=sceneBy(id);
 if(!item||item.kind==='retired')return false;
 if(id==='prologue'||readEither(id))return true;
 if(!readEither('prologue'))return false;
 if(item.kind==='trio')return item.gate.read.every(readEither);
 if(item.kind==='pair')return Object.keys(item.gate.cleared).every(key=>route(key).dailyScenes.slice(0,2).every(readEither));
 const r=route(item.rival);
 if(!r)return false;
 const path=novelPath(r);
 if(r.endings.includes(id))return readEither(r.invitation);
 const n=path.indexOf(id);
 return n===0||n>0&&readEither(path[n-1]);
}
function library(id=''){
 shelf=id;storyRun=null;readingTower=false;
 titleScreen();open('library');
}
function drawInterludes(list,novel){
 const hasRead=novel?readEither:seen,available=novel?canReadPage:unlocked;
 for(const kind of ['pair','trio']){
  const group=scenes.filter(s=>s.kind===kind),pair=kind==='pair';
  const heading=document.createElement('h3');heading.className='memoryHeading';
  heading.textContent=(pair?'ふたりの会話':'三人の会話')+'　'+group.filter(a=>hasRead(a.id)).length+' / '+group.length;
  list.appendChild(heading);
  const hint=document.createElement('div');hint.className='hint';
  hint.textContent=pair?(novel?'双方の第2話まで読むと解放':'双方の曲を音楽祭で各2回クリアすると解放'):'3人それぞれの第3話を読むと解放';
  list.appendChild(hint);
  for(const a of group){
   const ready=available(a.id),done=hasRead(a.id);
   const label=pair?pairName(a):a.members.map(displayName).join('・');
   const b=button((done?'再読':ready?'読む':'未解放')+'　'+label,novel?'novelPage':'read','secondary',a.id);
   b.disabled=!ready;b.style.cssText='height:auto;min-height:84rem;white-space:normal;display:flex;flex-direction:column;justify-content:center;align-items:center;line-height:1.35';
   if(ready){
    const title=document.createElement('small');title.textContent=a.title;b.appendChild(title);
    if(!done)b.style.color='#85fff0';
   }
   list.appendChild(b);
  }
 }
}
function drawLibrary(){
 const r=route(shelf),list=scrollList();
 $('#panelTitle').textContent='物語モード　／　'+(r?displayName(shelf):shelf==='interludes'?'幕間':'演奏なし');
 const add=(label,cmd,value,active=true)=>{
  const b=button(label,cmd,'secondary',value);b.disabled=!active;b.style.height='76rem';list.appendChild(b);return b;
 };
 const pageRow=(id,prefix)=>{
  const ready=canReadPage(id);
  const b=add((readEither(id)?'再読　':ready?'読む　':'未解放　')+prefix+(ready?'　'+sceneBy(id).title:''),'novelPage',id,ready);
  if(ready&&!readEither(id))b.style.color='#85fff0';
 };
 if(!shelf){
  pageRow('prologue','共通序章');
  if(!readEither('prologue')){
   const hint=document.createElement('div');hint.className='hint';hint.textContent='序章を読むと5人の物語が開きます。演奏は不要です。戦績と衣装は変わりません。';list.appendChild(hint);return;
  }
  for(const a of catalog.routes)add(displayName(a.id)+'　'+episodesFor(a).filter(readEither).length+' / 7　›','library',a.id);
  add('幕間　›','library','interludes');
  const ready=catalog.routes.every(a=>a.endings.some(readEither));
  add(ready?'時計塔の公演　›':'時計塔　5人の結末を各1つ読むと解放','novelTower','intro',ready);
  add('CG鑑賞　›','novelAlbum');
 }else{
  add('‹　物語の一覧へ','library');
  if(r){
   const path=novelPath(r),next=path.find(id=>!readEither(id)&&canReadPage(id));
   path.forEach((id,i)=>{
    if(id===next)add('続きから　'+sceneBy(id).title+'　›','novelPage',id).style.color='#85fff0';
    else pageRow(id,i===0?'出会い':i===path.length-1?'招待状':'第'+i+'話');
   });
   if(readEither(r.invitation))for(const end of r.endings)pageRow(end,end.endsWith('_victory')?'あなたが優勝':displayName(r.id)+'が優勝');
  }else if(shelf==='interludes')drawInterludes(list,true);
 }
}
function novelPage(id){
 if(!canReadPage(id))return;
 read(id,true,true);
}
function novelTower(part){
 if(!catalog.routes.every(a=>a.endings.some(readEither))||!['intro','win','loss'].includes(part))return;
 hideModal();readingTower=true;towerScript=part;towerIndex=0;scenery('finale');view('tower');towerPage();
}
const seen=id=>progress.readScenes.includes(id);
// Derive this from the loaded save. A finale result alone is not a read ending.
const privateElioOpen=()=>route('elio').endings.some(readEither);
const canChooseLook=id=>id!=='elio-private'||privateElioOpen();
const playableLooks=()=>Object.keys(artists).filter(canChooseLook);
const unlocked=id=>sceneBy(id)?.kind!=='retired'&&story.sceneAvailable(progress,id);
const placeNames={belford:'星時計音楽堂',warehouse:'赤煉瓦倉庫',station:'旧駅舎ホール',glasshouse:'月光温室',velvet:'翠の歌劇場'};
const english={felix:'FELIX',jin:'Jin Fuwa',ritsu:'Ritsu Sakaki',noel:'Noel Weiss',elio:'Elio Bernardi'};
const bios={
 felix:['エレキヴァイオリン','英国の伯爵家に生まれた天才。家名だけで贈られる拍手には、とうに飽きている。','気になる一小節があれば、夜が明けるまで弾き込む。寮での練習に付き合うのは、黒猫のマエストロ。'],
 jin:['ドラム','後輩を煽るのが得意なドラマー。鋭い一打の裏では、誰よりも細かく相手の呼吸を聴く。','がらんとした倉庫に響く、派手なフィルと止めの一拍。屋上でこっそり練習する音はずっと小さい。'],
 ritsu:['エレキギター','音楽学校に通う留学生。お世辞は苦手だけれど、相手が弾いたフレーズをよく覚えている。','実家は楽器修理店。趣味の建物模型を前にすると、小さな窓枠の作り方まで楽しそうに教えてくれる。'],
 noel:['チェロ','低い音に耳を澄ませる、口数の少ないチェリスト。人と距離をとり、沈黙も音楽の一部として扱う。','街を離れる前に、古いカメラで景色を撮る。革のスクラップ帳には、旅先の白黒写真が一枚ずつ増えていく。'],
 elio:['ピアノ','イタリア出身の奨学生。穏やかで几帳面な世話役。助言をしながら手帳には相手の癖を書き留めている。','全てを見通しているようで、実は自分の予想が外れる瞬間をずっと待っている。']
};
const appearanceId=(id,look)=>id==='elio'&&look==='private'?'elio-private':id;
let current='felix',activeTrack='felix_challenge',phase='free',returnTo='home',storyRun=null,nextResult=null,performId='';
let selectedMotion='play',motionStart=0,artReady,artSerial=0;
const who=()=>atTower()?guest:route(artists[current].rival);
const track=()=>isGuestTrack()?special.medley:tracks[activeTrack];
const talk=()=>atTower()?guestTalk:current==='elio-private'?banter.elio.variants.private:banter[who().id];
const titleOf=id=>id==='august'?'AUGUST':id==='elio-private'?'ELIO 裏':artists[id].motion.artist;
const formatLine=text=>text.replaceAll('{player}',()=>progress.name==='PLAYER'?'君':progress.name);
const marker=()=>isGuestTrack()?'SECRET':track().kind==='extra'?'BONUS':track().kind==='encore'?'ENCORE':'STAGE 0'+(1+catalog.rivalOrder.indexOf(track().rival));
const knownName=r=>r.id==='felix'&&!seen('felix_invitation')?'フェリックス':r.name;
const actorTitle=()=>knownName(who())+(current==='elio-private'?'　／　裏':'');
const stageName=()=>atTower()?'星時計塔':current==='elio-private'?'閉館後の練習室':placeNames[who().stage];
function button(text,cmd,cls='secondary',val){
 const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.dataset.do=cmd;
 if(val!==undefined)b.dataset.value=val;
 return b;
}
function addChips(node,ids,cmd){
 node.replaceChildren();
 for(const id of ids){
  const b=button('',cmd,'chip',id),p=document.createElement('img'),title=document.createElement('span');
  p.src=artists[id].hero;p.alt='';title.textContent=id==='elio'&&cmd==='look'?'ELIO 通常':titleOf(id);
  b.dataset.look=id;b.append(p,title);b.setAttribute('aria-label',knownName(route(artists[id].rival))+(id==='elio-private'?' 裏':''));
  node.appendChild(b);
 }
}
function scenery(place){
 $('#scenery').style.backgroundImage='url("'+DATA.art[place]+'")';
}
function select(look,trackId,{keepPreview=false,scripted=false}={}){
 // Story cues may show his private face before it becomes a playable look.
 if(!scripted&&!canChooseLook(look))look='elio';
 const a=artistFor(look),r=look==='august'?guest:route(a.rival),id=trackId||r.challengeTrack;
 const chosen=trackBy(id);
 if(!chosen||(look==='august'&&(!towerReady()||id!=='clocktower'))||(phase!=='free'&&look!=='august'&&chosen.rival!==r.id))throw Error('Unknown track');
 if(!keepPreview||activeTrack!==id)stopListen();
 if(activeTrack!==id)decoded=null;
 current=look;activeTrack=id;DATA.song=track().song;
 const stamp=++artSerial;
 const hero=$('#heroImg'),sheets={};
 const gala=phase==='free'&&returnTo==='home'&&equipped(look);
 images.gala=gala;app.dataset.gala=gala?'yes':'no';
 hero.src=gala?special.cards[look].src:a.hero;
 const toLoad=[hero];
 for(const [file,url] of Object.entries(a.sheets)){
  if(file===a.motion.phraseSheet&&typeof Path2D==='function')continue;
  const image=new Image();
  image.src=look==='jin'&&file===a.motion.phraseSheet?url+'?v=1100':url;
  sheets[file]=image;toLoad.push(image)
 }
 Object.assign(images,{id:look,motion:a.motion,sheets,hero,label:titleOf(look).replace(' 裏',' / ALT'),color:r.id==='felix'?'#37efff':look==='elio-private'?'#2decc4':r.id==='elio'?'#5fffc2':r.accent,
  faceOffset:gala?0:({ritsu:.2,'elio-private':.12})[look]||0});
 images.cutins={};
 // Start decoding only the current player's artwork. The game can still
 // start and show the live musician if an optional portrait is unavailable.
 for(const [key,url] of Object.entries(DATA.cutins?.[look]||{})){
  const image=new Image();image.decoding='async';image.src=url;images.cutins[key]=image;
  image.decode().catch(()=>{});
 }
 app.dataset.look=look;
 app.style.setProperty('--accent',images.color);
 document.documentElement.style.setProperty('--cover','url("'+a.hero+'")');
 const place=look==='elio-private'?'practice':r.stage;
 images.finale=phase==='finale';images.encore=track().kind==='encore'&&returnTo==='festival';images.calmEncore=!!track().storyDuet;
 scenery(place);
 const hall=new Image();hall.src=DATA.art[place];toLoad.push(hall);
 artReady=Promise.all(toLoad.map(p=>p.decode().catch(()=>{if(!p.naturalWidth)throw Error('Image not ready')}))).then(()=>stamp===artSerial,()=>false);
 stage.setAttribute('aria-label',actorTitle()+'と演奏する4レーン');
 const swap=$('#swap');
 swap.hidden=r.id!=='elio';
 swap.disabled=!privateElioOpen();
 swap.textContent=swap.disabled?'裏エリオ　未解放':look==='elio'?'裏のエリオへ':'通常のエリオへ';
 swap.setAttribute('aria-label',swap.disabled?'エリオの結末を1つ読むと裏エリオを解放':swap.textContent);
 $('.rival').setAttribute('aria-label',actorTitle()+'のライバル手帳を開く');
 $('.mini').innerHTML=(phase==='free'&&returnTo==='home'?'PLAYER':'RIVAL')+' <i></i> '+r.instrument.toUpperCase();
 $('.signature').textContent=atTower()?'August Bell':english[r.id];$('.jname').firstChild.textContent=actorTitle()+' ';
 $('#trackLabel').textContent=marker()+'　◆　'+timeText(DATA.song.duration/1000);
 $('#songName').textContent=track().title;
 $('#galleryName').textContent=actorTitle();
 for(const b of $$('.chip'))b.setAttribute('aria-pressed',b.dataset.look===(b.dataset.do==='pick'?r.id:current));
 refresh();
}
function scoreKey(){return activeTrack+'_'+settings.level+(track().rival!==who().id?'__'+current.replaceAll('-','_'):'')}
function bestScore(){
 const t=track(),keys=[activeTrack,t.previousId].filter(Boolean).map(id=>id+'_'+settings.level);
 const scores=Object.entries(freeBest).filter(([key])=>keys.includes(key.split('__')[0])).map(([,value])=>value);
 return Math.max(t.kind==='challenge'?(progress.routes[t.rival]?.best[settings.level]||0):0,...scores,0);
}
function refresh(){
 $('#playerName').textContent=progress.name;
 for(const b of $$('[data-level]'))b.setAttribute('aria-pressed',String(b.dataset.level===settings.level));
 $('#homeBest').textContent=bestScore()?scoreFmt(bestScore()):'—';
 $('#noteCount').textContent=DATA.song.charts[settings.level].length+' NOTES';
 $('#heroImg').style.animationPlayState=settings.lite?'paused':'running';app.dataset.lite=settings.lite?'yes':'no';
 refreshFreeArt();
}
const galleryActions={
 jin:{select:'スティックで挑発',entrance:'二度のカウント',long_idle:'ブーツで裏拍',game_over:'笑い飛ばして再戦',full_combo:'最後の一打',fever_pose:'両手でフィル',play:'裏拍と連打',miss:'驚いて、笑う'},
 ritsu:{select:'紫のピック',entrance:'耳で合わせる',long_idle:'もう一度、調弦',game_over:'弦を確かめる',full_combo:'隠しきれない笑み',fever_pose:'高音で顔を上げる',play:'刻みとスライド',clear:'目をそらす'},
 noel:{select:'静かに、聴いて',entrance:'客席に耳を澄ます',long_idle:'チェロに頬を寄せる',clear:'余韻のあと',full_combo:'小さく笑う',fever_pose:'弦を指ではじく',play:'弓を長く引く',miss:'目を閉じて聴く'},
 elio:{select:'ペン先が止まる',entrance:'眼鏡を直す',long_idle:'手帳に書き込む',game_over:'予想を読み直す',full_combo:'手帳を閉じて',fever_pose:'予想外の一手',play:'両手で問い、答える',clear:'劇場の一礼'},
 'elio-private':{select:'指先で呼ぶ',entrance:'袖をまくる',long_idle:'前髪をかき上げる',game_over:'もう一度、来いよ',full_combo:'こらえきれない笑い',fever_pose:'髪をかき上げて笑う',play:'左手を遅らせる',clear:'笑いをかみ殺す'}
};
function gallery(){
 stopListen();hideModal();phase='free';returnTo='gallery';
 addChips($('#looks'),playableLooks(),'look');
 select(current,activeTrack);view('gallery');move(galleryActions[current]?'select':'play');
}
function move(key){
 selectedMotion=key;motionStart=performance.now();
 const title=galleryActions[current]?.[key]||images.motion.animations[key].label;
 $('#galleryName').dataset.action=title;
 $('#galleryViewer canvas').setAttribute('aria-label',actorTitle()+'、'+title);
 // Keep the first cel visible until the new performer's sheets are ready.
 if(images.motion.rest){
  const serial=artSerial;
  motionStart=Infinity;
  artReady.then(()=>{
   if(artSerial===serial&&selectedMotion===key)motionStart=performance.now();
  });
 }
 for(const b of $$('#moves button'))b.setAttribute('aria-pressed',String(b.dataset.value===key));
}
function drawMini(cell,key,ms){
 if(!cell)return;
 const c=cell.getContext('2d');c.clearRect(0,0,cell.width,cell.height);
 pose(c,images,key,ms,cell.width/2,cell.height*.94,cell.height*.86,cell.width*.98);
}
function boot(){
 restore();
 addChips($('#roster'),catalog.rivalOrder,'pick');addChips($('#looks'),playableLooks(),'look');
 for(const k of ['idle','play','miss','success','fever','full_combo','entrance','clear','game_over','select','long_idle','fever_pose'])
  $('#moves').appendChild(button(artists.jin.motion.animations[k].label,'move','secondary',k));
 const choose=button('選曲  ›','songs','chooseSong');$('.track').appendChild(choose);
 select('felix');titleScreen();layout();requestAnimationFrame(loop);
}
function battle(){
 stopListen();hideModal();
 const k=settings.level,r=who(),place=atTower()?'CLOCK TOWER':phase==='finale'?'FINAL NIGHT':phase==='free'?'FREE PLAY':'FESTIVAL';
 $('.introCopy .eyebrow').textContent=place+'　◆　'+marker();
 $('.introCopy h2').textContent=r.display;
 $('.jpHead').textContent=actorTitle();
 $('#scene').textContent=stageName()+'　／　'+(atTower()?'指揮':bios[r.id][0])+'\n'+track().title;
 $('#line').textContent=formatLine(entranceLine());
 const goal=phase==='challenge'?story.nextChapter(progress,r.id):null;
 const opens=goal?.action==='duel'?'で'+chapterLabel(goal.scene)+'を開放':'';
 $('#preHelp').textContent=k.toUpperCase()+(images.encore?'　／　アンコール共演':'　／　目標 '+scoreFmt(rules[k].target)+' 点'+opens);
 view('intro');
}
function finish(){
 resultMotionAt=performance.now();
 playing=false;held.clear();silence(mainSource);mainSource=null;
 if(run.demo&&images.encore)return curtain();
 const s=run,k=s.level,demo=s.demo,win=s.won,r=who(),high=s.score>bestScore();
 const rank=s.counts[0]===s.notes.length?'perfect':s.full?'fullCombo':win?'win':s.score>=s.rule.target-85000?'close':'loss';
 nextResult=null;
 const wasOpen=fcOpen(current),previousBest=bestScore();
 if(!demo){
  if(phase==='free'||phase==='tower'){
   freeBest[scoreKey()]=Math.max(s.score,freeBest[scoreKey()]||0);
  }else{
   progress=story.recordResult(progress,{id:performId,rival:r.id,level:k,score:s.score,phase,completed:true,autoplay:false,fullCombo:s.full});
   const step=story.nextChapter(progress,r.id);
   nextResult=phase==='finale'?r.id+(win?'_victory':'_defeat'):win&&step.action==='read'?step.scene:null;
  }
  if(s.full||atTower())recordBonus(s.full,win);
  save();
 }
 $('#rewardBtn').hidden=demo||!s.full||atTower()||track().rival!==r.id;
 $('#rewardBtn').textContent=wasOpen?'◆　特別衣装':'新衣装を獲得　›';
 $('#stageNo').textContent=phase==='finale'?'FINAL NIGHT':marker();
 $('#resultLv').textContent=k.toUpperCase()+(demo?'   /   AUTO':'');
 $('#verdict').textContent=images.encore?'ENCORE':demo?'DEMO END':phase==='free'?(win?'STAGE CLEAR':'TRY AGAIN'):win?'YOU WIN':r.display+' WINS';
 $('#finScore strong').textContent=scoreFmt(s.score);
 $('#finScore span').textContent=(demo?'AUTO PLAY':high?'NEW BEST':'BEST  '+scoreFmt(bestScore()))+(images.encore?'\nDUET':'\nTARGET  '+scoreFmt(s.rule.target));
 $('#totals').innerHTML=names.map((name,i)=>'<div style="color:'+awards[i]+'">'+name+'<strong>'+s.counts[i]+'</strong></div>').join('');
 $('#badge').innerHTML='<span>MAX COMBO　'+s.maxCombo+'</span><span>◆</span><span>'+(demo?'記録対象外':rank==='perfect'?'ALL PERFECT':s.full?'FULL COMBO':'FEVER × '+s.fevers)+'</span>';
 $('.afterLine b').textContent=titleOf(current);
 $('.afterLine p').textContent=images.encore?formatLine(talk().before[5]):demo?formatLine(entranceLine()):high&&previousBest>0&&win&&!s.full&&!atTower()?special.cards[current].improve:formatLine(talk().after[rank]);
 $('[data-do="again"]').firstChild.nodeValue=demo?'自分で演奏':nextResult?'もう一度演奏':'再挑戦';
 if(!demo&&phase==='challenge'&&!win){
  const goal=story.nextChapter(progress,r.id);
  if(goal.action==='duel')$('#finScore span').textContent=chapterLabel(goal.scene)+'まで\nあと '+scoreFmt(s.rule.target-s.score)+' 点';
 }
 $('#result [data-do="home"]').textContent=returnTo==='festival'?'音楽祭へ':'選曲へ';
 $('#postAction').hidden=!(nextResult||returnTo==='gallery'||atTower()||(images.encore&&returnTo==='festival'));
 $('#postAction').textContent=atTower()?'終章を読む　›':images.encore&&returnTo==='festival'?'終演の挨拶　›':nextResult?displayName(r.id)+'の'+(phase==='finale'?'結末':chapterLabel(nextResult))+'を読む　›':'モーションへ　›';
 $('#postAction').dataset.chapter=nextResult||'';
 view('result');
}
function goHome(){
 stopListen();hideModal();storyRun=null;phase='free';returnTo='home';
 if(atTower())select('felix');else select(current,songOpen(activeTrack)?activeTrack:who().challengeTrack);view('home');renderSongBrowser();queuePreview();
}
function pick(id){
 phase='free';returnTo='home';select(id);
}
// The festival, journal and result screens all use the same next chapter.
const displayName=id=>({felix:'フェリックス',jin:'迅',ritsu:'律',noel:'ノエル',elio:'エリオ'})[id];
const episodesFor=r=>[r.introduction,...r.dailyScenes,r.invitation,...r.endings];
const pairsFor=id=>scenes.filter(s=>s.kind==='pair'&&Object.hasOwn(s.gate.cleared,id));
const pairName=s=>Object.keys(s.gate.cleared).map(displayName).join(' と ');
function chapterLabel(id){
 const s=sceneBy(id);
 if(id==='prologue')return '共通序章';
 if(s.kind==='trio')return '三人の会話';
 if(s.kind==='pair')return 'ふたりの会話';
 const r=route(s.rival);
 if(id===r.introduction)return '序章';
 if(id===r.invitation)return '招待状';
 if(s.kind==='ending')return id.endsWith('_victory')?'結末・勝利':'結末・敗北';
 return '第'+(r.dailyScenes.indexOf(id)+1)+'話';
}
function direction(id){
 const {action,scene}=story.nextChapter(progress,id);
 const label=action==='duel'?'演奏で'+chapterLabel(scene)+'へ':
  action==='finale'?'最終夜に挑む':action==='encore'?'アンコール':chapterLabel(scene)+'を読む';
 const detail=action==='duel'||action==='finale'?settings.level.toUpperCase()+'　目標 '+scoreFmt(rules[settings.level].target)+' 点':
  action==='encore'?'共演をもう一度':scene==='prologue'?'ここから物語が始まります':'続きが読めます';
 return {action,scene,label,detail,value:action==='read'?scene:id};
}
function suggestedRoute(){
 const waiting=catalog.routes.find(r=>r.endings.some(key=>unlocked(key)&&!seen(key)));
 if(waiting)return waiting;
 const active=route(progress.activeRoute)||route(sceneBy(progress.readScenes.at(-1))?.rival);
 if(active&&!active.endings.some(seen))return active;
 return catalog.routes.find(r=>seen(r.introduction)&&!r.endings.some(seen))||
  catalog.routes.find(r=>!r.endings.some(seen))||active||catalog.routes[0];
}
function nextGoal(){
 if(!seen('prologue'))return button('共通序章　雨夜の即興　›','read','gold','prologue');
 const r=suggestedRoute(),step=direction(r.id);
 if(towerReady()&&step.action==='encore')return button('時計塔の公演　›','towerStart','gold');
 return button(displayName(r.id)+'　'+step.label+'　›',step.action,'gold',step.value);
}
function festival(){
 stopListen();hideModal();storyRun=null;phase='free';returnTo='festival';
 scenery('city');view('festival');
 const list=$('#festivalList'),nav=$('#nextShow');list.replaceChildren();nav.replaceChildren();
 for(const r of catalog.routes){
  const step=direction(r.id),b=button('','visit','routeCard',r.id),pic=document.createElement('img');
  pic.src=artists[r.id].hero;pic.alt='';
  const badge=step.action==='encore'?'結末を読了':step.label;
  b.innerHTML='<b>'+r.display+'</b><span>'+badge+'</span>';b.prepend(pic);
  b.style.setProperty('--edge',r.accent);
  b.disabled=!unlocked(r.introduction);
  b.setAttribute('aria-label',displayName(r.id)+'　'+(seen(r.introduction)?'ライバル手帳を開く　':'')+badge);
  list.appendChild(b);
 }
 const pairs=scenes.filter(s=>(s.kind==='pair'||s.kind==='trio')&&unlocked(s.id)&&!seen(s.id)).length;
 $('#festival [data-do="memory"]').textContent=pairs?'思い出 ◆'+pairs:'思い出';
 nav.appendChild(button('ライバル手帳　›','journal','secondary',suggestedRoute().id));
 nav.appendChild(nextGoal());
 nav.appendChild(button('難易度　'+settings.level.toUpperCase(),'toggleLevel','secondary'));
}
function encoreLook(id,ending){
 if(id!=='elio')return id;
 // On stage Elio keeps his glasses if he wins. A replay from the results
 // follows that performance, even after both endings have been collected.
 const chapter=ending||progress.readScenes.findLast(key=>route(id).endings.includes(key));
 return chapter==='elio_victory'?'elio-private':'elio';
}
function duel(id,finale=false){
 hideModal();const r=route(id);
 if(!seen(r.introduction)||finale&&!story.canEnterFinale(progress,id))return;
 if(finale){progress=story.beginFinale(progress,id);save()}
 phase=finale?'finale':'challenge';returnTo='festival';
 select(id);battle();
}
let bookId='felix',bookTab='chapters';
function visit(id){
 if(!seen('prologue'))return read('prologue');
 if(!seen(route(id).introduction))return read(route(id).introduction);
 journal(id);
}
function journal(id,tab='chapters'){
 if(!route(id))return;
 bookId=id;bookTab=tab;
 open('route');
}
function switchBook(delta){
 const ids=catalog.rivalOrder;
 journal(ids[(ids.indexOf(bookId)+Number(delta)+ids.length)%ids.length],bookTab);
}
function journalRow(list,id,label,condition){
 const available=unlocked(id),done=seen(id);
 const row=button('', 'read','chapterRow',id);
 const title=available?sceneBy(id).title:condition;
 row.dataset.status=done?'done':available?'new':'locked';
 row.innerHTML='<b>'+label+'</b><span>'+title+'</span><em>'+(done?'再読　›':available?'読む　›':'未開放')+'</em>';
 row.disabled=!available;list.appendChild(row);
}
function drawJournal(){
 const id=bookId,r=route(id),stats=progress.routes[id],step=direction(id),pairs=pairsFor(id);
 const trios=scenes.filter(s=>s.kind==='trio'&&s.members.includes(id));
 const unreadTrios=trios.filter(s=>unlocked(s.id)&&!seen(s.id)).length;
 const unlockedPairs=pairs.filter(s=>unlocked(s.id)&&!seen(s.id)).length;
 const title=$('#panelTitle');title.replaceChildren();
 const name=document.createElement('span');name.textContent='ライバル手帳　／　'+displayName(id);
 const prev=button('‹','switchBook','journalArrow','-1'),next=button('›','switchBook','journalArrow','1');
 prev.setAttribute('aria-label','前のライバル');next.setAttribute('aria-label','次のライバル');
 title.append(prev,name,next);
 shade.dataset.journal=bookTab;
 const tabs=document.createElement('nav');tabs.className='journalTabs';tabs.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
 for(const [key,label] of [['chapters','物語　'+episodesFor(r).filter(seen).length+' / 7'],['interludes','幕間'+(unlockedPairs+unreadTrios?'　◆'+(unlockedPairs+unreadTrios):'')],['profile','プロフィール']]){
  const tab=button(label,'bookTab','bookTab',key);tab.setAttribute('aria-pressed',String(bookTab===key));tabs.appendChild(tab);
 }
 panel.appendChild(tabs);
 const lead=document.createElement('div');lead.className='journalNext';
 const info=document.createElement('div');
 const titleText=step.scene?sceneBy(step.scene).title:step.action==='finale'?'勝敗で結末が変わります':tracks[r.encoreTrack].title;
 info.innerHTML='<small>'+step.detail+'</small><strong>'+titleText+'</strong>';
 lead.append(info,button(step.label+'　›',step.action,'gold',step.value));
 panel.appendChild(lead);
 if(bookTab==='profile'){
  const alt=id==='elio'&&current==='elio-private'&&privateElioOpen();
  const bio=id==='felix'&&!seen('felix_invitation')?[bios.felix[0],'気品と自信にあふれる、若き天才ヴァイオリニスト。舞台ではFELIXと名乗る。','自由な即興と勝負が好き。寮では黒猫マエストロの世話をしている。']:bios[id];
  const profile=document.createElement('div');profile.className='journalProfile';
  // The profile belongs to this page, independent of the loaded stage sprites.
  const look=alt?'elio-private':id;
  const art='<img data-look="'+look+'" alt="'+displayName(id)+(alt?'（裏）':'')+'" src="'+artists[look].hero+'">';
  const best=Math.max(...Object.values(stats.best)),bond=catalog.relationshipLabels[story.relationship(progress,id)];
  const titles=story.titles(progress,id).map(t=>t.text);
  profile.innerHTML=art+'<section><h3>'+knownName(r)+(alt?'　素顔':'')+'</h3><small>'+r.age+'歳　／　'+bio[0]+'　／　'+placeNames[r.stage]+'</small>'+
   '<p>'+(alt?'閉館後、眼鏡を外して前髪を下ろす。丁寧な「僕」は、低い声の「俺」に変わる。':bio[1])+' '+bio[2]+'</p>'+
   '<div>関係　'+bond+'　／　音楽祭 '+stats.performances+'戦 '+stats.wins+'勝　／　最高点 '+(best?scoreFmt(best):'―')+'</div>'+
   '<div>称号 '+titles.length+' / 4　'+(titles.join('・')||'初演で獲得')+'</div></section>';
  panel.appendChild(profile);
  if(screen==='home'&&who().id===id)panel.appendChild(button('選曲中の曲を自由演奏　›','battle','journalFree'));
  return;
 }
 const list=scrollList();list.className='scroll journalRows';
 if(bookTab==='interludes'){
  const hint=document.createElement('p');hint.className='journalTip';
  hint.textContent='ふたりの会話　／　音楽祭で各2回クリア';
  list.appendChild(hint);
  for(const s of pairs){
   const goals=Object.keys(s.gate.cleared).map(k=>displayName(k)+' '+Math.min(2,story.marks(progress,k))+'/2');
   journalRow(list,s.id,pairName(s),goals.join('　'));
  }

  const trioHint=document.createElement('p');trioHint.className='journalTip';
  trioHint.textContent='三人の会話　／　全員の第3話を読了';
  list.appendChild(trioHint);
  for(const s of trios){
   const others=s.members.filter(k=>k!==id).map(displayName).join('・');
   journalRow(list,s.id,others,'第3話読了　'+s.gate.read.filter(seen).length+' / 3');
   list.lastElementChild.querySelector('b').style.fontSize='20rem';
  }
  return;
 }

 for(const key of episodesFor(r)){
  const n=r.dailyScenes.indexOf(key);
  const condition=key===r.introduction?'共通序章を読む':
   n!==-1?(story.marks(progress,id)>n?'前の話を読む':'音楽祭で'+(n+1)+'回クリア'):
   key===r.invitation?'第3話を読む':'最終夜で'+(key.endsWith('_victory')?'勝利':'敗北');
  journalRow(list,key,chapterLabel(key),condition);
 }
 if(r.endings.some(seen)){
  list.appendChild(button('最終夜にもう一度挑む　›','finale','secondary',id));
  list.appendChild(button('アンコール　›','encore','secondary',id));
 }
 if(seen(r.introduction))list.appendChild(button('通常演奏に再挑戦　›','duel','secondary',id));
}
function scrollList(){
 const list=document.createElement('div');list.className='scroll';panel.appendChild(list);return list;
}
function read(id,replay=false,novel=false){
 if(novel?!canReadPage(id):!unlocked(id))return;
 const scene=sceneBy(id),origin=modal||screen;
 const fromBook=modal==='route'||modal==='profile'?{id:bookId,tab:bookTab}:null;
 hideModal();
 storyRun={novel,scene,origin,fromBook,pages:scene.pages.slice(),index:0,selections:{},look:scene.appearances?.elio||'public',replay:seen(id),last:null};
 // In shared scenes use a fixed mark for each speaker, including narrator turns.
 storyRun.pair=scene.kind==='trio'?scene.members:scene.kind==='pair'?[...new Set(scene.pages.map(p=>p.speaker).filter(id=>artists[id]))]:null;
 storyRun.pose=scene.portrait||'dialogue';
 storyRun.place=scene.location;
 // Load the one large cutout this chapter needs, without fetching all five at launch.
 const stage=DATA.portraits['stage-'+scene.rival];
 if(stage&&scene.pages.some(p=>p.portrait==='stage')){
  const preload=storyRun.stagePreload=new Image();
  preload.fetchPriority='low';preload.src=stage;preload.decode().catch(()=>{});
 }
 $('#storyCast').replaceChildren();
 $('#story').dataset.edition=scene.storyEdition===19?'felix19':['jin','ritsu','noel','elio'].includes(scene.rival)?scene.rival:'';
 $('#episode').textContent=scene.title;
 view('story');page();
}
function expression(p){
 const cell=$('#portraitCue');
 cell.hidden=!p.expression||!artists[p.speaker];
 if(cell.hidden)return;
 const ctx=cell.getContext('2d');
 ctx.clearRect(0,0,cell.width,cell.height);
 // An unrelated performance cut-in must never block a dialogue expression.
 const actor=images.id,source=storyIconFrame(images,p.expression)?.source;
 if(!source){cell.hidden=true;return}
 const currentLine=()=>storyRun?.pages[storyRun.index]===p&&images.id===actor&&!cell.hidden;
 const paint=()=>{if(currentLine())drawStoryIcon(ctx,images,p.expression,cell.width)};
 if(source.complete&&source.naturalWidth)paint();
 else source.decode().then(paint,()=>{if(currentLine())cell.hidden=true});
}
// The six square PNG masters share a 3 by 2 layout. Only the current cast's
// WebP sheets are loaded. Keep the eye line near 33% in both group sizes.
const interludeFrames=['neutral','smile','frown','focus','surprise','soft'];
const interludeLayout={felix:[126,15.4],jin:[138,15.6],ritsu:[128,15.1],noel:[128,16],elio:[121,14.7]};
// Extra silent reactions keyed by the page number shown in the reader.
// Always let the author's dialogue expression take precedence.
const interludeReactions={
 pair_felix_jin:{6:{felix:'smile',jin:'smile'},10:{felix:'focus',jin:'focus'},13:{jin:'smile',felix:'smile'}},
 pair_felix_noel:{2:{noel:'soft'},3:{noel:'soft'},4:{noel:'neutral'},6:{felix:'surprise'},10:{felix:'frown',noel:'soft'},13:{felix:'surprise',noel:'smile'}},
 pair_jin_ritsu:{6:{ritsu:'frown',jin:'focus'},7:{jin:'focus',ritsu:'focus'},8:{jin:'focus',ritsu:'focus'},11:{jin:'smile',ritsu:'smile'}},
 pair_ritsu_elio:{4:{ritsu:'focus'},9:{elio:'smile'},11:{ritsu:'focus'}},
 pair_noel_elio:{5:{noel:'focus'},7:{elio:'surprise'},13:{elio:'soft',noel:'smile'}},
 pair_felix_ritsu:{7:{felix:'smile'},10:{felix:'frown'},13:{felix:'smile'}},
 pair_felix_elio:{5:{felix:'frown'},9:{felix:'neutral'},12:{felix:'frown',elio:'smile'}},
 pair_jin_noel:{1:{noel:'soft'},6:{noel:'soft'},10:{jin:'soft',noel:'smile'}},
 pair_jin_elio:{5:{jin:'smile'},8:{elio:'surprise'},13:{jin:'smile',elio:'focus'}},
 pair_ritsu_noel:{7:{ritsu:'soft'},9:{ritsu:'soft',noel:'smile'},10:{ritsu:'smile',noel:'smile'}},
 trio_felix_jin_ritsu:{9:{jin:'surprise',felix:'surprise'},13:{felix:'smile',jin:'smile'}},
 trio_felix_jin_noel:{5:{felix:'frown',jin:'surprise'},12:{jin:'smile',noel:'smile',felix:'neutral'}},
 trio_felix_jin_elio:{1:{felix:'frown'},10:{felix:'surprise',elio:'smile'}},
 trio_jin_ritsu_elio:{8:{jin:'surprise',ritsu:'surprise',elio:'smile'}},
 trio_jin_noel_elio:{4:{jin:'focus',elio:'focus'},6:{jin:'surprise',elio:'surprise',noel:'smile'}},
 trio_jin_ritsu_elio_afternoon:{6:{elio:'neutral',ritsu:'focus'},10:{elio:'smile',jin:'smile',ritsu:'soft'}},
 trio_felix_ritsu_noel_morning:{7:{noel:'smile'},9:{felix:'soft',ritsu:'smile',noel:'smile'}}
};
function interludeFace(state,id){
 const {pages,index,scene}=state;
 // Hold the previous beat while another character starts to answer. Looking
 // back just one page also makes a replay independent of previous renders.
 for(let i=index;i>=0&&i>=index-1;i--){
  const p=pages[i];
  if(p.speaker===id)return p.expression||'neutral';
  const reaction=interludeReactions[scene.id]?.[i+1]?.[id];
  if(reaction)return reaction;
 }
 return 'neutral';
}
function showInterludeFrame(img,state){
 const expression=interludeFace(state,img.dataset.actor);
 const frame=Math.max(0,interludeFrames.indexOf(expression));
 if(img.dataset.expression!==interludeFrames[frame]){
  const x=frame%3,y=frame<3?0:1;
  // Percentages are relative to the square sheet, independent of screen ratio.
  img.style.clipPath='inset('+y*50+'% '+(2-x)*100/3+'% '+(1-y)*50+'% '+x*100/3+'%)';
  img.style.transform='translate('+(-(x+.5)*100/3)+'%, '+(-y*50)+'%)';
  img.dataset.expression=interludeFrames[frame];
 }
 // Keep listener reactions readable and light the whole cast during narration.
 const speaking=state.pages[state.index].speaker;
 img.style.filter=speaking==='narrator'||speaking===img.dataset.actor?'none':'brightness(.84) saturate(.94)';
}
// Keep the music screen's hero and the actor sprites independent. Page cues
// persist across a choice and its inserted reply, but never across chapters.
function castPage(state,focus){
 const cast=$('#storyCast'),{pose,pair,look,last}=state;
 const ids=pose==='scenery'?[]:pair||(focus?[focus]:[]);
 // A solo speaker can change outfit without changing who owns the dialogue.
 const spriteFor=id=>{
  const base=appearanceId(id,look);
  // In interludes Felix wears his concert outfit backstage and on stage.
  if(pair&&id==='felix'&&state.place!=='backstage'&&pose!=='stage')return 'felix-blazer';
  if(pair)return base;
  if(pose==='stage'&&DATA.portraits['stage-'+base])return 'stage-'+base;
  if(pose==='arcade')return 'felix-arcade';
  return DATA.portraits[pose]?pose:base;
 };
 const key=ids.map(spriteFor).join(' ');
 if(state.castKey!==key){
  state.castKey=key;
  cast.replaceChildren();
  for(const id of ids){
   const sprite=spriteFor(id);
   const img=document.createElement('img');
   const front=pair&&(sprite===id||sprite==='felix-blazer');
   if(pair&&ids.length===3)img.style.left=['18%','50%','82%'][ids.indexOf(id)];
   img.dataset.look=sprite;img.dataset.actor=id;img.alt='';
   const original=()=>{
    img.onerror=()=>{
     img.onerror=null;
     const fallback=appearanceId(id,look);
     if(front){img.style.height='';img.style.top='';img.style.width=''}
     if(front||sprite!==fallback){img.dataset.look=fallback;img.src=DATA.portraits[fallback]}
    };
    if(front){
     img.style.height=({noel:96,jin:106,felix:97,ritsu:100,elio:100})[id]+'%';
     img.style.top=({noel:16,jin:16,felix:14,ritsu:15,elio:16})[id]+'%';
     img.style.width='auto';
    }
    const version=sprite==='felix'?'1122-stage':'1122';
    img.src=front?'./game/art/interlude/'+sprite+'.webp?v='+version:DATA.portraits[sprite];
   };
   if(front&&interludeLayout[id]&&'clipPath' in img.style){
    const [height,top]=interludeLayout[id];
    img.style.height=height+'%';img.style.top=top+'%';img.style.width='auto';
    // The outer sleeves can extend past the dialogue box on narrow displays.
    img.style.webkitMaskImage=img.style.maskImage='repeating-linear-gradient(#000 0% 40%,transparent 48% 50%)';
    img.dataset.expression='';
    img.onerror=()=>{
     delete img.dataset.expression;
     img.style.clipPath='';img.style.transform='';img.style.filter='';
     img.style.webkitMaskImage=img.style.maskImage='';
     original();
    };
    img.src='./game/art/interlude/expressions/'+sprite+'.webp';
   }else original();
   cast.appendChild(img);
  }
 }
 for(const img of cast.children){
  img.dataset.active=last&&img.dataset.actor!==last?'no':'yes';
  if(img.dataset.expression!==undefined)showInterludeFrame(img,state);
 }
 // Suppress the menu painting behind transparent actors, including stage cues.
 app.dataset.narrator='only';
}
function page(){
 const state=storyRun,{scene,pages,index}=state,p=pages[index];
 if(p.appearances?.elio)state.look=p.appearances.elio;
 if(p.portrait)state.pose=p.portrait;
 if(p.location)state.place=p.location;
 if(artists[p.speaker])state.last=p.speaker;
 const focus=state.last||scene.rival;
 const show=focus&&artists[focus];
 if(show){
  const look=appearanceId(focus,state.look);
  if(current!==look||images.gala)select(look,undefined,{scripted:true});
 }
 scenery(state.place);
 castPage(state,focus);
 $('#pageNo').textContent=(index+1)+' / '+pages.length;
 $('#speaker').textContent=p.choices?'CHOICE':artists[p.speaker]?(p.speakerLabel||scene.speakerLabel||knownName(route(p.speaker))):'CROWNED';
 $('#narrative').textContent=formatLine(p.prompt||p.text);
 $('#narrative').dataset.long=String($('#narrative').textContent.length>54);
 updateStoryArt(state,p);
 if(state.art&&!$('#story').dataset.edition)$('#portraitCue').hidden=true;
 else expression(p);
 $('.bookLine').disabled=!!p.choices;
 const menu=$('#storyChoices');menu.replaceChildren();
 for(const c of p.choices||[]){
  const b=button(formatLine(c.text),'choose','secondary',c.id);
  if(c.scriptText){b.title=formatLine(c.scriptText);b.setAttribute('aria-label',formatLine(c.scriptText))}
  menu.appendChild(b);
 }
 syncBed();playStoryCue(p);
}
function advance(value){
 const state=storyRun,{scene,pages,index}=state,p=pages[index];
 if(p.choices){
  const c=p.choices.find(x=>x.id===value);
  if(!c)return;
  state.selections[p.id]=c.id;pages.splice(index+1,0,...c.reply);
 }
 if(++state.index<pages.length)return page();
 storyRun=null;
 if(state.novel){
  const unlockAlt=!privateElioOpen();
  reading.add(scene.id);saveReading();
  if(unlockAlt&&privateElioOpen())notice('裏エリオを解放しました。自由演奏で選べます');
  if(state.albumId)renderAlbum(state.albumId);
  else library(shelf);
  return;
 }
 if(state.replay){
  if(state.albumId)renderAlbum(state.albumId);
  else if(state.origin==='result'&&scene.kind==='ending')encore(scene.rival,scene.id);
  else if(state.fromBook){festival();journal(state.fromBook.id,state.fromBook.tab)}
  else{festival();open(state.origin==='interludes'?'interludes':'memory')}
  return;
 }
 const opening=prints.filter(pic=>pic.at[scene.id]&&!owned(pic));
 const unlocking=scene.rival==='elio'&&scene.kind==='ending'&&!privateElioOpen();
 progress=story.readScene(progress,scene.id,state.selections);save();
 if(unlocking&&privateElioOpen())notice('裏エリオを解放しました。自由演奏で選べます');
 if(state.albumId&&scene.kind!=='ending'){renderAlbum(state.albumId);return}
 if(opening.length&&scene.kind!=='ending')notice('イベントCGを開放　'+(opening.length===1?'「'+opening[0].title+'」':opening.length+'枚'));
 if(scene.kind==='introduction')return duel(scene.rival);
 festival();
 if(scene.kind==='ending')return encore(scene.rival,scene.id);
 if(scene.kind==='pair'||scene.kind==='trio'){
  if(state.fromBook)journal(state.fromBook.id,state.fromBook.tab);else open('interludes');
 }else if(scene.kind==='invitation'||scene.kind==='daily')journal(scene.rival);
}
function encore(id,ending){
 hideModal();phase='free';returnTo='festival';
 select(encoreLook(id,ending),route(id).encoreTrack);
 open('encoreMode');
}
function chooseEncore(mode){
 if(modal!=='encoreMode'||!images.encore)return;
 hideModal();
 if(mode==='skip')return curtain();
 return start(mode==='listen');
}
function customModal(id){
 const r=who();
 if(id==='library')drawLibrary();
 else if(id==='novelFinal'){
  $('#panelTitle').textContent='時計塔　／　結末を選ぶ';
  panel.append(button('あなたが勝つ','novelTower','secondary','win'),button('オーガストが勝つ','novelTower','secondary','loss'));
 }else if(id==='encoreMode'){
  $('#panelTitle').textContent='アンコール　／　'+track().title;
  const box=document.createElement('div');box.className='stack';
  box.append(button('自分で演奏','playEncore'),button('聴くだけ（自動演奏・記録なし）','listenEncore'),button('スキップして終演へ','skipEncore'));
  panel.appendChild(box);
 }else if(id==='profile'||id==='route'){
  if(id==='profile'){bookId=r.id;bookTab='profile'}
  drawJournal();
 }else if(id==='songs'){
  const list=scrollList();
  for(const t of Object.values(tracks).filter(t=>t.rival===r.id)){
   const locked=!songOpen(t.id);
   const b=button('','track','secondary trackRow',t.id);
   b.innerHTML='<span>'+(t.kind==='encore'?'ENCORE':t.kind==='extra'?'BONUS':'MAIN')+'</span><strong></strong><small></small>';
   b.querySelector('strong').textContent=t.title;
   b.querySelector('small').textContent=locked?unlockHint(t):timeText(t.song.duration/1000);
   b.setAttribute('aria-pressed',String(activeTrack===t.id));b.disabled=locked;list.appendChild(b);
  }
 }else if(id==='interludes'){
  $('#panelTitle').textContent='思い出　／　幕間';
  const list=scrollList();list.appendChild(button('‹　思い出へ','memory','secondary'));
  drawInterludes(list,false);
 }else if(id==='memory'){
  const list=scrollList();
  const heading=text=>{const el=document.createElement('h3');el.className='memoryHeading';el.textContent=text;list.appendChild(el)};
  list.appendChild(button('イベントCG　'+collected().length+' / '+prints.length+'　›','album','gold'));
  heading('物語　'+scenes.filter(s=>seen(s.id)).length+' / '+scenes.length+'　　結末　'+progress.unlockedEndings.filter(seen).length+' / 10');
  list.appendChild(button('共通序章　雨夜の即興','read','secondary','prologue'));
  for(const r of catalog.routes){
   const b=button(displayName(r.id)+'　序章「'+sceneBy(r.introduction).title+'」','read','secondary',r.introduction);
   b.disabled=!unlocked(r.introduction);list.appendChild(b);
  }
  heading('キャラクター別の物語');
  for(const r of catalog.routes)list.appendChild(button(displayName(r.id)+'　'+episodesFor(r).filter(seen).length+' / 7　　話を選ぶ　›','journal','secondary',r.id));
  list.appendChild(button('幕間　›','interludes','secondary'));
  heading('特別公演と衣装');
  if(towerReady()){
   list.appendChild(button('星時計塔　最後の招待状　›','towerStart','gold'));
   for(const key of bonuses().tower)list.appendChild(button('終章　'+(key==='win'?'指揮棒の行方':'もう一度、夜明けを'),'towerRead','secondary',key));
  }else{
   const hint=button('星時計塔　結末を読んだ相手　'+finishedRoutes().length+' / 5','towerStart','secondary');
   hint.disabled=true;list.appendChild(hint);
  }
  list.appendChild(button('特別衣装　'+Object.keys(special.cards).filter(fcOpen).length+' / 6　›','salon','secondary'));
  for(const r of catalog.routes)if(r.endings.some(seen))list.appendChild(button(r.display+'　アンコール','encore','gold',r.id));
 }else if(id==='import'){
  panel.innerHTML='<div class="hint"></div><div class="options"><button class="secondary" data-do="back">やめる</button><button class="gold" data-do="confirmLoad">読み込む</button></div>';
  $('.hint').textContent=pendingImport.progress.name+' の記録で現在の記録を置き換えます。';
 }else if(id!=='route')return false;
 return true;
}
function confirmLoad(){
 if(!pendingImport)return;
 reading=new Set(pendingImport.reading);saveReading();progress=pendingImport.progress;freeBest=pendingImport.scores;unreadable='';
 Object.assign(settings,pendingImport.settings,{name:progress.name});pendingImport=null;
 if(master)master.gain.value=settings.volume/100;
 save();hideModal();phase='free';returnTo='home';select('felix');if(screen==='overture')titleScreen();notice('記録を読み込みました');
}
const navigation={
 library,novelPage,novelTower,novelAlbum(){hideModal();openAlbum();albumOrigin='library'},
 playEncore:()=>chooseEncore('play'),listenEncore:()=>chooseEncore('listen'),skipEncore:()=>chooseEncore('skip'),
 pick,swap(){
  if(!privateElioOpen()||(current!=='elio'&&current!=='elio-private'))return;
  select(current==='elio'?'elio-private':'elio',activeTrack,{keepPreview:true});
 },
 track(id){hideModal();select(current,id)},
 gallery,move,look(id){if(!canChooseLook(id))return;select(id);move(selectedMotion)},
 festival,visit,journal,switchBook,bookTab:key=>journal(bookId,key),duel,finale:id=>duel(id,true),encore,exitScene,
 album:openAlbum,turnAlbum,leaveAlbum,inspect:inspectPrint,peek,cleanView,cycle:cyclePrint,closePrint,revisit,
 read,recall:id=>read(id,true),advance:()=>advance(),choose:advance,

 toggleLevel(){settings.level=settings.level==='easy'?'normal':'easy';save();refresh();festival()},
 saveFile,loadFile:()=>$('#loadFile').click(),confirmLoad
};

// Album ownership is derived from completed chapters, including pre-album saves.
// Some encore illustrations are shared. Elio has a different one for each ending.
const prints=DATA.illustrations;
const owned=pic=>Object.keys(pic.at).some(readEither);
const collected=()=>prints.filter(owned);
const printBy=id=>prints.find(p=>p.id===id);
const scenePrint=id=>prints.find(p=>p.at[id]);
const tagOf=p=>route(p.rival).display+'　'+p.group;
const frameNoText=i=>String(i).padStart(2,'0');
// Eight illustrations make a dedicated two-row sheet. Keep the remaining
// works in collection order, up to three rows of four per sheet.
const albumSheets=[];
for(let i=0;i<prints.length;){
 const rival=prints[i].rival;
 let end=i+1;
 while(end<prints.length&&prints[end].rival===rival)end++;
 const group=prints.slice(i,end);
 const previous=albumSheets[albumSheets.length-1];
 if(previous&&previous.length!==8&&group.length!==8&&previous.length+group.length<=12)previous.push(...group);
 else for(let j=0;j<group.length;j+=12)albumSheets.push(group.slice(j,j+12));
 i=end;
}
const sheetCount=albumSheets.length;
let albumOrigin='festival',viewer=null,albumPage=0;
function updateStoryArt(state,page){
 // A choice inserts replies into the running list, never into the original.
 // Keep the choice's illustration through that reply, then resume by source page.
 const source=state.scene.pages.indexOf(page);
 if(source!==-1)state.sourcePage=source;
 const active=prints.find(pic=>{const r=pic.at[state.scene.id];return r&&state.sourcePage>=r[0]&&state.sourcePage<=r[1]})||null;
 if(state.art===active)return;
 state.art=active;
 app.dataset.storyArt=active?.rival||'';
 $('#story').dataset.art=active?.id||'';
 const board=$('#eventArt');
 board.replaceChildren();board.hidden=$('#peek').hidden=!active;
 $('#story').classList.toggle('illustrated',!!active);
 if(!active)return;
 const image=document.createElement('img');
 image.alt=active.alt;
 image.onerror=()=>{
  if(storyRun!==state||state.art!==active)return;
  state.art=null;app.dataset.storyArt=$('#story').dataset.art='';board.hidden=$('#peek').hidden=true;
  $('#story').classList.remove('illustrated');
  notice('絵を読み込めませんでした。物語はそのまま進められます。');
 };
 image.src=active.src;board.appendChild(image);
}
function openAlbum(){
 albumOrigin=modal==='memory'?'memory':'festival';
 albumPage=0;
 hideModal();stopListen();renderAlbum();
}
function turnAlbum(step){
 const next=albumPage+Number(step);
 if(screen!=='album'||next<0||next>=sheetCount)return;
 renderAlbum(albumSheets[next][0].id);
}
function renderAlbum(focus){
 view('album');viewer=null;
 // Restore the right sheet even after cycling through unlocked pictures.
 const selected=albumSheets.findIndex(sheet=>sheet.some(p=>p.id===focus));
 if(selected>=0)albumPage=selected;
 const heading=$('#album .bookTop h2');
 if(sheetCount>1){
  const prev=button('‹','turnAlbum','back','-1'),next=button('›','turnAlbum','back','1');
  prev.disabled=albumPage===0;next.disabled=albumPage===sheetCount-1;
  prev.setAttribute('aria-label','前のページ');next.setAttribute('aria-label','次のページ');
  const page=document.createElement('span');page.className='sheetNumber';
  page.setAttribute('aria-live','polite');page.textContent=(albumPage+1)+' / '+sheetCount;
  heading.replaceChildren();heading.append(prev,'イベントCG',page,next);
 }
 const grid=$('#prints'),count=collected().length;grid.replaceChildren();
 grid.dataset.rows=String(Math.ceil(albumSheets[albumPage].length/4));
 $('#collectionCount').textContent=frameNoText(count)+' / '+prints.length;
 $('#collectionTip').textContent=count===prints.length?'全ての絵がそろいました。絵を選ぶと、その場面を読み返せます。':'各話を最後まで読むと開放。鍵の付いた絵を選ぶと、開放条件が分かります。';
 let target;
 for(const [i,pic] of prints.entries()){
  const ready=owned(pic),available=!ready&&Object.keys(pic.at).some(albumOrigin==='library'?canReadPage:unlocked);
  const tile=button('','inspect','printTile',pic.id);
  const slot=albumSheets[albumPage].indexOf(pic);
  tile.hidden=slot<0;
  if(albumSheets[albumPage].length%4===2&&slot===albumSheets[albumPage].length-2)tile.style.gridColumnStart='2';
  tile.dataset.state=ready?'open':available?'read':'locked';
  tile.style.setProperty('--edge',route(pic.rival).accent);
  const number=document.createElement('span');number.className='printNo';number.textContent=frameNoText(i+1);
  const caption=document.createElement('span');caption.className='printCaption';
  if(ready){
   const img=document.createElement('img');img.src=pic.thumb;img.alt='';
   tile.appendChild(img);caption.textContent=pic.title;
  }else{
   const emblem=document.createElement('span');emblem.className='seal';
   emblem.innerHTML='<svg aria-hidden="true"><use href="#'+(available?'picture':'locked')+'"/></svg>';
   tile.appendChild(emblem);caption.textContent=tagOf(pic)+(available?'　読む ›':'');
  }
  tile.setAttribute('aria-label',tagOf(pic)+'　'+(ready?pic.title:available?'物語を読む':'開放条件'));
  tile.append(number,caption);grid.appendChild(tile);
  if(pic.id===focus)target=tile;
 }
 target?.focus({preventScroll:true});
}
function leaveAlbum(){
 if(albumOrigin==='library')return library();
 festival();if(albumOrigin==='memory')open('memory');
}
function inspectPrint(id){
 const pic=printBy(id);if(!pic||screen!=='album')return;
 if(owned(pic))return showPrint(pic);
 const available=Object.keys(pic.at).find(albumOrigin==='library'?canReadPage:unlocked);
 if(available){
  read(available,false,albumOrigin==='library');storyRun.albumId=pic.id;return;
 }
 const r=route(pic.rival),chapters=Object.keys(pic.at),first=sceneBy(chapters[0]);
 const tip=$('#collectionTip');
 if(first.kind==='ending'){
  const which=chapters.length>1?'どちらかの結末':first.id.endsWith('_victory')?'勝利の結末':'敗北の結末';
  tip.textContent=r.display+' を最終夜の相手に選び、'+which+'を読み終えると開放。';
 }else if(first.kind==='invitation'){
  tip.textContent=displayName(r.id)+'の第3話を読み、続いて招待状を読むと開放。';
 }else if(first.kind==='introduction'){
  tip.textContent='共通序章のあと、'+displayName(r.id)+'の序章「'+first.title+'」を読むと開放。';
 }else{
  tip.textContent=r.display+' と音楽祭で'+(r.dailyScenes.indexOf(first.id)+1)+'回クリアし、前の話から順に「'+first.title+'」まで読むと開放。';
 }
}
function showPrint(pic,fromStory=false,clean=fromStory){
 if(!pic||(fromStory?storyRun?.art!==pic:!owned(pic)))return;
 const available=collected();
 viewer={pic,fromStory,clean};
 app.dataset.printArt=pic.rival;
 $('#still').dataset.art=pic.id;
 const art=$('#printArt');art.alt=pic.alt;art.src=pic.src;
 $('#printTitle').textContent=pic.title;
 $('#printIndex').textContent=frameNoText(available.indexOf(pic)+1)+' / '+frameNoText(available.length);
 for(const side of $$('#printTools .turn'))side.hidden=available.length<2;
 const links=$('#reread');links.replaceChildren();
 if(!fromStory){
  const rows=Object.keys(pic.at).filter(readEither);
  for(const id of rows){
   let caption='物語を読む';
   if(rows.length>1){
    const day=route(pic.rival).dailyScenes.indexOf(id);
    caption=day>=0?'日常 '+(day+1):id.endsWith('_victory')?'勝利の結末':'敗北の結末';
   }
   links.appendChild(button(caption+'　›','revisit','back',id));
  }
 }
 $('#printTools').hidden=clean;
 $('#paper').setAttribute('aria-label',fromStory?'物語に戻る':clean?'操作を表示':'絵だけ見る');
 view('still');$('#paper').focus({preventScroll:true});
}
function peek(){
 if(screen==='story')showPrint(storyRun?.art,true);
}
function cleanView(){
 if(!viewer)return;
 if(viewer.fromStory)return closePrint();
 viewer.clean=!viewer.clean;$('#printTools').hidden=viewer.clean;
 $('#paper').setAttribute('aria-label',viewer.clean?'操作を表示':'絵だけ見る');
 $('#paper').focus({preventScroll:true});
}
function cyclePrint(step){
 if(!viewer||viewer.fromStory)return;
 const pool=collected(),i=pool.indexOf(viewer.pic);
 if(i<0||pool.length<2)return;
 showPrint(pool[(i+Number(step)+pool.length)%pool.length],false,viewer.clean);
}
function closePrint(){
 if(!viewer)return;
 const {pic,fromStory}=viewer;viewer=null;
 if(fromStory){view('story');$('#peek').focus({preventScroll:true})}
 else renderAlbum(pic.id);
}
function revisit(id){
 if(!viewer||viewer.fromStory||!viewer.pic.at[id]||!readEither(id))return;
 const pic=viewer.pic;
 viewer=null;read(id,true,albumOrigin==='library'||!seen(id));storyRun.albumId=pic.id;
}
function exitScene(){
 if(storyRun?.novel&&!storyRun.albumId)return library(shelf);
 const id=storyRun?.albumId,book=storyRun?.fromBook,origin=storyRun?.origin;
 storyRun=null;
 if(id)renderAlbum(id);
 else{festival();if(book)journal(book.id,book.tab);else if(origin==='interludes')open('interludes')}
}
function albumKeys(e){
 if(screen==='still'){
  if(e.code==='Escape')closePrint();
  else if(e.code==='KeyH')cleanView();
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight')cyclePrint(e.code==='ArrowLeft'?-1:1);
  else if((e.code==='Space'||e.code==='Enter')&&document.activeElement?.tagName!=='BUTTON')cleanView();
  else return false;
 }else if(screen==='album'&&e.code==='Escape')leaveAlbum();
 else if(screen==='album'&&['ArrowLeft','ArrowRight'].includes(e.code))turnAlbum(e.code==='ArrowLeft'?-1:1);
 else if(screen==='story'&&e.code==='Escape')exitScene();
 else if(screen==='story'&&e.code==='KeyH'&&storyRun?.art)peek();
 else return false;
 e.preventDefault();return true;
}

// Tour rewards and the clock tower live outside the five ordinary story routes.
const {special}=DATA;
const guest={id:'august',name:'オーガスト・ベル',display:'AUGUST',instrument:'Conductor',stage:'finale',accent:'#ffd07c',challengeTrack:'clocktower'};
const guestTalk={before:['拍子を奪ってみせたまえ。五人分、まとめてね。'],after:{
 perfect:'一度も私の合図を待たなかったね。次は、私が君に従おう。',
 fullCombo:'つなぎ目が消えた。五人の音を、君の音にしたんだ。',
 win:'私の指揮棒より、君の一音のほうが早かった。',
 close:'最後の鐘まで、私も息をするのを忘れていたよ。',loss:'君自身の拍を聴かせてくれ。朝はまだ来ない。'}};
const conductor=(()=>{
 const acts={idle:[0,2,0],entrance:[2,0],play:[1,2,3,0],fever:[1,3,2,0],success:[3,0],miss:[1,1],full_combo:[0,3],clear:[2,3],game_over:[0,1]};
 const animations={};
 for(const [id,steps] of Object.entries(acts)){
  const d=id==='play'||id==='fever'?390:455;
  const frames=steps.map(index=>({x:index%2*627,y:index>1?627:0,w:627,h:625,ax:[299,298,329,298][index],ay:614,durationMs:d}));
  animations[id]={image:'clock',durationMs:d*steps.length,frames};
 }
 return {hero:special.hero,rival:'august',sheets:{clock:special.sprite},motion:{artist:'AUGUST',footAnchorPx:[305,614],animations}};
})();
const atTower=()=>current==='august';
const artistFor=id=>id==='august'?conductor:artists[id];
const finishedRoutes=()=>catalog.routes.filter(r=>r.endings.some(seen));
const towerReady=()=>finishedRoutes().length===catalog.routes.length;
const isGuestTrack=()=>activeTrack==='clocktower';
let salonBack='home',cardId='',towerScript='',towerIndex=0,actReturn=null;
let dialoguePreload;
function bonuses(){
 // Only award on actual manual play. Pre-release records with a full chain are honoured.
 return progress.concert||{costumes:[],tower:[]};
}
function fcOpen(look){
 const rival=artists[look]?.rival;
 if(!rival||!canChooseLook(look))return false;
 return progress.routes[rival].fullCombos>0||bonuses().costumes.includes(rival)
  ||Object.entries(freeBest).some(([key,s])=>key.startsWith(rival+'_')&&!key.includes('__')&&s===1000000);
}
const equipped=id=>fcOpen(id)&&!!(bonuses().wear||[]).includes(id);
function recordBonus(full,win){
 const b=bonuses(),r=who().id;
 if(atTower()){
  const key=win?'win':'loss';
  if(!b.tower.includes(key))b.tower.push(key);
 }else if(full&&track().rival===r&&!b.costumes.includes(r))b.costumes.push(r);
 progress.concert=b;
}
function maxLevel(){
 const r=who().id;
 return Math.max(bestScore(),...Object.entries(freeBest).filter(([k])=>k.startsWith(r+'_')).map(([,v])=>v));
}
function entranceLine(){
 if(atTower())return bonuses().tower.includes('win')?'今日も君の合図を楽しみにしているよ。':guestTalk.before[0];
 const id=who().id,level=story.relationship(progress,id);
 if(phase!=='finale'&&!images.encore){
  if(fcOpen(current))return special.cards[current].rematch;
  if(maxLevel()>=rules[settings.level].target)return special.cards[current].challenge;
 }
 return talk().before[level];
}
// Keep the player's festival position while offering the revised opening to older saves.
const replayOpening=button('序章「雨夜の即興」','recall','secondary','prologue');
const titleButtons=$('#titleChoices .startOptions');
titleButtons.append(button('物語モード','library'),replayOpening);
titleButtons.style.marginTop='24rem';titleButtons.style.gap='10rem';
for(const b of titleButtons.children){b.style.minHeight='72rem';b.style.height='72rem'}
$('.programNo').textContent='BELFORD　✦　MUSIC FESTIVAL　 /　 v'+DATA.version;
function titleScreen(){
 readingTower=false;
 stopListen();hideModal();phase='free';returnTo='home';storyRun=null;
 if(atTower())select('felix');
 view('overture');scenery('city');
 const root=$('#castArt');
 root.replaceChildren();
 const p=document.createElement('img');p.alt='';p.src=special.titleArt;
 p.decoding='async';p.fetchPriority='high';root.appendChild(p);
 // Warm the small dialogue set while the player reads the title menu.
 dialoguePreload||=Object.entries(DATA.portraits).filter(([key])=>!key.startsWith('stage-')).map(([,src])=>{
  const image=new Image();image.fetchPriority='low';image.src=src;
  image.decode().catch(()=>{});return image;
 });
 $('#continueFestival').textContent=seen('prologue')?'音楽祭のつづき':'音楽祭をはじめる';
 replayOpening.hidden=!seen('prologue');
 $('#soundGate').hidden=soundEnabled;$('#titleChoices').hidden=!soundEnabled;syncBed();
}
function beginStory(){festival();if(!seen('prologue')){read('prologue');if(progress.name==='PLAYER')open('name')}}
function salon(from){
 if(screen==='salon')return;
 salonBack=from||screen;
 hideModal();stopListen();view('salon');scenery('velvet');
 const grid=$('#rewardGrid');grid.replaceChildren();
 let count=0;
 for(const [id,card] of Object.entries(special.cards)){
  const available=fcOpen(id);
  const tile=button('','seeCard','rewardTile',id);
  const img=document.createElement('img'),label=document.createElement('span'),name=document.createElement('b');
  img.alt='';img.src=available?card.src:artists[canChooseLook(id)?id:'elio'].hero;
  tile.dataset.lock=available?'no':'yes';
  name.textContent=id==='elio-private'?'ELIO II':route(artists[id].rival).display;
  label.textContent=available?(equipped(id)?'◆　':'')+card.name:'未開放';
  tile.append(img,name,label);grid.appendChild(tile);
  if(available)count++;
 }
 $('#rewardCount').textContent=frameNoText(count)+' / 06';
 $('#rewardTip').textContent=count===6?'衣装を選ぶと、自由演奏の立ち絵を切り替えられます。':'本人の曲でフルコンボすると開放。裏エリオはエリオの結末も1つ読もう。';
}
function showCard(id){
 if(!canChooseLook(id)){
  $('#rewardTip').textContent='エリオの結末を1つ読むと裏エリオを解放。衣装にはエリオの曲のフルコンボも必要です。';
  return;
 }
 if(!special.cards[id]||!fcOpen(id)){
  $('#rewardTip').textContent=knownName(route(artists[id].rival))+' の曲で、MISSなしで最後まで演奏しよう。お手本は対象外です。';
  return;
 }
 cardId=id;view('card');const p=special.cards[id];
 $('#cardArt').src=p.src;$('#cardArt').alt=p.name;
 $('#cardTools').hidden=false;
 $('#cardOwner').textContent=knownName(route(artists[id].rival))+(id==='elio-private'?'　裏':'');
 $('#cardTitle').textContent=p.name;$('#cardQuote').textContent='「'+p.quote+'」';
 $('#putOn').textContent=equipped(id)?'通常衣装に戻す':'この衣装を使う';
}
function equip(){
 if(!fcOpen(cardId))return;
 const b=bonuses(),wear=new Set(b.wear||[]);
 if(wear.has(cardId))wear.delete(cardId);else wear.add(cardId);
 b.wear=[...wear];progress.concert=b;save();
 if(salonBack==='result'){
  // Do not forfeit pending story, daily or encore result actions.
  notice(wear.has(cardId)?'自由演奏の衣装を変更しました':'通常衣装に戻しました');leaveSalon();return;
 }
 const keepTrack=salonBack==='home'&&artists[cardId].rival===who().id;
 phase='free';returnTo='home';select(cardId,keepTrack?activeTrack:undefined);view('home');
}
function leaveSalon(){
 if(salonBack==='result'){scenery(current==='elio-private'?'practice':who().stage);view('result')}
 else if(salonBack==='festival')festival();
 else if(salonBack==='overture')titleScreen();
 else goHome();
}
function startTower(part='intro'){
 if(!towerReady()||!special.tower[part]||(part!=='intro'&&!bonuses().tower.includes(part)))return;
 stopListen();hideModal();phase='tower';returnTo='festival';select('august');
 towerScript=part;towerIndex=0;view('tower');towerPage();
}
function towerPage(){
 const row=special.tower[towerScript][towerIndex];
 if(!row)return towerSkip();
 $('#towerHead').textContent=towerScript==='intro'?'最後の招待状':towerScript==='win'?'指揮棒の行方':'もう一度、夜明けを';
 $('#tower [data-do="home"]').textContent=readingTower?'‹　物語一覧':'‹　音楽祭';
 // The reader may unlock the concert without unlocking its playable track.
 if(!$('#readingConductor')){
  const portrait=document.createElement('img');
  portrait.id='readingConductor';portrait.alt=guest.name;portrait.src='./game/art/special/august-dialogue.webp';
  portrait.style.cssText='width:82%;height:auto;top:6%;right:6%;animation:none';
  portrait.onerror=()=>{if(portrait.isConnected){portrait.remove();$('#heroImg').hidden=false}};
  $('#heroImg').hidden=true;$('#hero').appendChild(portrait);
 }
 const speaker=(row[0]||'').trim();
 $('#towerSpeaker').textContent=!speaker||/^(?:belford|ベルフォード)$/i.test(speaker)?'BELFORD':speaker;$('#towerWords').textContent=row[1];
}
function towerSkip(){
 if(readingTower){
  if(towerScript==='intro')open('novelFinal');
  else{readingTower=false;curtain(true)}
  return;
 }
 if(towerScript==='intro')battle();
 else curtain(true);
}
function curtain(final=false){
 hideModal();stopListen();view('curtain');scenery('city');
 actReturn=final?'tower':who().id;
 $('#curtainLabel').textContent=final?'BELFORD　／　FINALE':'BELFORD　／　'+who().display;
 $('#curtainTitle').textContent=final?(towerScript==='win'?'夜明けの指揮者':'次は君の合図で'):progress.name+'　×　'+who().display;
 $('#curtainLine').textContent=final?(towerScript==='win'?'あの日、雨の回廊で聴いた旋律に、五人がそれぞれの音を重ねていく。':'譜面をめくる音がやんだ。今度は全員が、あなたの合図を待っている。') :special.cards[current].curtain;
 $('#signatures').textContent='FELIX　✦　JIN　✦　RITSU　✦　NOEL　✦　ELIO'+(final?'　✦　AUGUST':'');
 $('#curtainNext').textContent=final?'タイトルへ':towerReady()?'時計塔へ':'思い出へ';
}
function post(){
 if(atTower())return startTower(run.won?'win':'loss');
 if(images.encore&&returnTo==='festival')return curtain();
 if(nextResult)read(nextResult);else gallery();
}
function specialKeys(e){
 if(screen==='overture'&&!soundEnabled&&e.code==='Enter'){unlockSound();return true}
 if(screen==='overture'&&!modal&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){beginStory();return true}
 if(screen==='tower'&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){towerIndex++;towerPage();return true}
 if(screen==='card'&&(e.code==='Escape'||e.code==='KeyH')){
  if(e.code==='Escape')salon(salonBack);else $('#cardTools').hidden=!$('#cardTools').hidden;
  return true;
 }
 if(screen==='salon'&&e.code==='Escape'){leaveSalon();return true}
 if(screen==='home'&&e.code==='Escape'){titleScreen();return true}
 if(screen==='story'&&e.code==='Space'&&storyRun.replay&&!storyRun.pages[storyRun.index].choices){advance();return true}
 return false;
}
// A tap is measured against the scheduled click, on the same audio clock as the notes.
let tune=null;
function stopTune(){
 if(!tune)return;
 const old=tune;tune=null;
 clearTimeout(old.expiry);
 for(const node of old.sources){try{node.stop();node.disconnect()}catch{}}
}
async function showTune(){
 stopListen();stopTune();
 const session=tune={sources:[],hits:[],beat:-1,start:null,result:null};
 panel.innerHTML='<p class="tuneHelp">イヤホンやスピーカーから聞こえる拍に合わせて、下を6回タップ。PCはスペースキーでも入力できます。</p>'+
  '<button class="secondary" id="tapBeat">音を準備中</button><div class="hint" id="tapValue">初めの数拍を聴いて、リズムに乗ってからどうぞ。</div>'+
  '<div class="options"><button class="secondary" data-do="tune">やり直す</button><button class="gold" id="useTune" data-do="useTune" disabled>設定に反映</button></div>';
 const pad=$('#tapBeat');pad.onpointerdown=e=>{e.preventDefault();tapTune()};
 pad.onclick=e=>{if(e.detail===0)tapTune()};
 try{
  await wakeAudio();
  if(tune!==session)return;
  session.start=ctx.currentTime+.45;
  for(let i=0;i<24;i++){
   const at=session.start+i*.6;
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.frequency.value=i%4?820:1110;
   osc.connect(gain);gain.connect(master);gain.gain.setValueAtTime(.001,at);
   gain.gain.linearRampToValueAtTime(.27,at+.002);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.075);
   osc.start(at);osc.stop(at+.08);session.sources.push(osc);
  }
  pad.textContent='TAP　0 / 6';
  session.expiry=setTimeout(()=>{if(tune===session&&session.result===null){stopTune();pad.textContent='やり直すを押してください'}},14900);
 }catch{stopTune();pad.textContent='音が出ません。手動で補正してください。'}
}
function tapTune(){
 const q=tune;if(!q||q.start===null||q.result!==null)return;
 const ms=(ctx.currentTime-q.start)*1000,beat=Math.round(ms/600);
 if(beat<0||beat>=24||beat<=q.beat||Math.abs(ms-beat*600)>260)return;
 q.beat=beat;q.hits.push(ms-beat*600);
 $('#tapBeat').textContent='TAP　'+q.hits.length+' / 6';
 if(q.hits.length<6)return;
 const values=q.hits.slice().sort((a,b)=>a-b);
 if(values[4]-values[1]>144){$('#tapValue').textContent='ばらつきが大きいようです。もう一度試してください。';stopTune();return}
 q.result=Math.max(-250,Math.min(250,10*Math.round((values[2]+values[3])/20)));
 $('#tapValue').textContent='おすすめの補正値　'+(q.result>0?'+':'')+q.result+' ms';
 $('#useTune').disabled=false;
 for(const sound of q.sources){try{sound.stop()}catch{}}
}
function useTune(){
 if(tune?.result==null)return;
 settings.offset=tune.result;stopTune();open('settings');
}
const specialActions={
 tune:()=>open('tune'),useTune,
 title:titleScreen,beginStory,free:goHome,openMemories(){festival();open('memory')},
 salon:()=>salon(),leaveSalon,seeCard:showCard,cardBack:()=>salon(salonBack),
 cleanCard(){ $('#cardTools').hidden=!$('#cardTools').hidden },equip,
 reward(){salonBack='result';showCard(current)},
 towerStart:()=>startTower(),towerNext(){towerIndex++;towerPage()},towerSkip,towerRead:startTower,
 curtainNext(){if(actReturn==='tower')titleScreen();else if(towerReady())startTower();else{festival();open('memory')}},
 post
};

// Short scene cues follow the page. No player voice is synthesized.
let storyFx=null;
function stopStoryFx(){if(storyFx){storyFx.pause();storyFx=null}}
function playStoryCue(p){
 const s=storyRun;
 if(screen!=='story'||s?.place!=='colonnade'){stopStoryFx();return}
 if(!p.effect||!soundEnabled||typeof Audio==='undefined')return;
 const key=s.index+':'+p.effect;
 if(s.fxKey===key)return;s.fxKey=key;stopStoryFx();
 const cue=DATA.felixStory19,src=p.effect==='clock'?cue.clockAudio:p.effect==='answer'?cue.answerAudio:cue.violinAudio;
 if(!src)return;
 const a=storyFx=new Audio(src);a.volume=settings.volume/100*(p.effect==='clock'?.4:.48);
 a.play().catch(()=>{});
}
// Screen music is streamed; performance audio retains the precise Web Audio clock.
let soundEnabled=false,bed=null,bedKey='',bedSerial=0;
const bedVolume=()=>settings.volume/100*(bedKey==='duet19'?.25:bedKey==='rain19'?.68:.48);
function stopBed(){
 if(screen!=='story')stopStoryFx();
 ++bedSerial;if(bed){bed.pause();bed=null}bedKey='';app.dataset.bgm='off';
}
function screenBed(){
 if(!soundEnabled||document.hidden||playing||loading||listening||modal==='tune'||screen==='game')return '';
 if(screen==='overture')return 'title';
 if(['home','character','gallery','intro'].includes(screen))return 'select';
 if(screen==='story'){
  if(storyRun?.scene.id==='prologue'&&storyRun.place==='colonnade')return 'rain19';
  if(storyRun?.scene.kind==='ending'&&storyRun.scene.rival==='felix')return 'duet19';
  return ['cafe','vienna','garden','glasshouse','rainGarden','dorm_lounge','rooftop'].includes(storyRun?.place)?'warm':'daily';
 }
 if(screen==='result'||screen==='curtain'||screen==='card'||screen==='salon'||screen==='still')return 'warm';
 return 'daily';
}
function syncBed(){
 const key=screenBed();
 if(!key){stopBed();return}
 if(bedKey===key&&bed){bed.volume=bedVolume();return}
 stopBed();
 if(typeof Audio==='undefined'||!DATA.ambience?.[key])return;
 const token=bedSerial,a=bed=new Audio(DATA.ambience[key].audio);bedKey=key;
 a.loop=true;a.preload='auto';a.volume=0;
 a.play().then(()=>{
  if(token!==bedSerial){a.pause();return}
  app.dataset.bgm=key;
  let step=0;
  const fade=()=>{if(token!==bedSerial)return;a.volume=bedVolume()*Math.min(1,++step/10);if(step<10)setTimeout(fade,30)};
  fade();
 }).catch(()=>{if(token===bedSerial){bed=null;bedKey='';app.dataset.bgm='off'}});
}
function unlockSound(){
 soundEnabled=true;
 wakeAudio().catch(()=>{});
 $('#soundGate').hidden=true;$('#titleChoices').hidden=false;
 // This call occurs directly in a tap/Enter handler, satisfying mobile autoplay rules.
 syncBed();
}
function syncSoundVolume(){if(bed)bed.volume=bedVolume()}

// A character performs any unlocked chart; campaign encounters retain their own cast.
let previewTimer=0;
let selectionMotionAt=0,resultMotionAt=0;
const allSongs=()=>[...Object.values(tracks),special.medley];
const trackBy=id=>id==='clocktower'?special.medley:tracks[id];
function bestForTrack(id){
 const t=trackBy(id),r=progress.routes[t?.rival];
 return Math.max(0,...Object.entries(freeBest).filter(([k])=>k.startsWith(id+'_')).map(([,v])=>v),...(t?.kind==='challenge'&&r?Object.values(r.best):[]));
}
function songOpen(id){
 const t=trackBy(id);if(!t)return false;
 if(id==='clocktower')return towerReady();
 if(t.kind==='challenge')return true;
 const r=route(t.rival);
 if(t.kind==='encore'||t.endingUnlock)return r.endings.some(seen);
 return progress.routes[r.id].performances>=2||bestForTrack(r.challengeTrack)>=catalog.targets.easy;
}
function unlockHint(t){
 if(t.id==='clocktower')return '5人それぞれの結末を読む';
 if(t.kind==='encore'||t.endingUnlock)return route(t.rival).display+' の結末を読む';
 return route(t.rival).display+' のMAINをクリア、または音楽祭で2戦';
}
function enterCharacters(){
 stopListen();hideModal();storyRun=null;phase='free';returnTo='home';
 if(atTower())select('felix');
 if(!canChooseLook(current))select('elio');
 view('character');scenery('city');
 addChips($('#characterRoster'),playableLooks(),'characterPick');
 showCharacter();
}
function showCharacter(){
 selectionMotionAt=performance.now();
 // When a look is first downloaded, start with the first exposure once decoded.
 if(images.motion.rest){
  const serial=artSerial;
  selectionMotionAt=Infinity;
  artReady.then(()=>{
   if(serial===artSerial&&screen==='character'&&selectionMotionAt===Infinity)
    selectionMotionAt=performance.now();
  });
 }
 $('#characterArt').src=images.hero.src;
 $('#characterName').textContent=english[who().id]+(current==='elio-private'?' / ALT':'');
 $('#characterJapanese').textContent=actorTitle();
 $('#characterInstrument').textContent=who().instrument;
 $('#characterBio').textContent=current==='elio-private'?'眼鏡を外した、気だるく挑発的な素顔。予想の外の一音を待っている。':bios[who().id][1];
 for(const b of $$('#characterRoster button'))b.setAttribute('aria-pressed',String(b.dataset.value===current));
}
function characterPick(id){
 if(!artists[id]||!canChooseLook(id))return;
 select(id);showCharacter();scenery('city');
}
function confirmCharacter(){
 phase='free';returnTo='home';
 select(current,who().challengeTrack);view('home');renderSongBrowser();queuePreview();
}
function sortedSongs(){
 const order={challenge:0,extra:1,encore:2,tower:3};
 const lead=who().id;
 return allSongs().sort((a,b)=>Number(b.rival===lead)-Number(a.rival===lead)||
  order[a.kind]-order[b.kind]||catalog.rivalOrder.indexOf(a.rival)-catalog.rivalOrder.indexOf(b.rival));
}
function renderSongBrowser(){
 const wheel=$('#musicWheel');wheel.replaceChildren();
 for(const t of sortedSongs()){
  const available=songOpen(t.id),b=button('','browseTrack','musicRow',t.id),img=document.createElement('img'),text=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('small');
  const owner=t.id==='clocktower'?guest:route(t.rival);
  b.style.setProperty('--sleeve-accent',owner.accent);
  img.src=t.jacket;img.alt='';title.textContent=t.title;
  meta.textContent=available?(t.id==='clocktower'?'AUGUST':route(t.rival).display)+'  /  '+(t.kind==='challenge'?'MAIN':t.kind.toUpperCase())+'  /  '+t.song.tempo+' BPM':unlockHint(t);
  text.append(title,meta);b.append(img,text);b.disabled=!available;
  b.dataset.locked=available?'no':'yes';b.setAttribute('aria-pressed',String(activeTrack===t.id));
  b.setAttribute('aria-label',knownName(owner)+'、'+t.title+(available?'':'、未解放。'+unlockHint(t)));wheel.appendChild(b);
 }
 $('#unlockCount').textContent=allSongs().filter(t=>songOpen(t.id)).length+' / '+allSongs().length;
 refreshFreeArt();
 $$('#musicWheel button').find(b=>b.dataset.value===activeTrack)?.scrollIntoView?.({block:'nearest'});
}
function refreshFreeArt(){
 const t=track();if(!t)return;
 const owner=t.id==='clocktower'?guest:route(t.rival);
 $('#jacketArt').src=t.jacket;$('#jacketArt').alt=knownName(owner)+'「'+t.title+'」のジャケット';
 $('#jacketOwner').style.setProperty('--sleeve-accent',owner.accent);
 $('#jacketOwner').textContent=owner.display+' / '+owner.instrument.toUpperCase();
 $('#tempo').textContent=t.song.tempo+' BPM';
 for(const b of $$('#musicWheel button'))b.setAttribute('aria-pressed',String(b.dataset.value===activeTrack));
}
function browseTrack(id){
 if(!songOpen(id))return;
 select(current,id);refreshFreeArt();queuePreview();
}
function queuePreview(){
 clearTimeout(previewTimer);stopListen();syncBed();
 if(!soundEnabled||screen!=='home')return;
 previewTimer=setTimeout(()=>{if(screen==='home'&&!modal&&!loading)listen(true)},220);
}
function freeKeys(e){
 if(screen==='character'){
  if(['ArrowLeft','ArrowRight'].includes(e.code)){
   const ids=playableLooks(),n=ids.indexOf(current),d=e.code==='ArrowLeft'?-1:1;
   characterPick(ids[(n+d+ids.length)%ids.length]);return true;
  }
  if(e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){confirmCharacter();return true}
  if(e.code==='Escape'){titleScreen();return true}
 }
 if(screen==='home'){
  if(['ArrowUp','ArrowDown'].includes(e.code)){
   const songs=sortedSongs().filter(t=>songOpen(t.id)),n=songs.findIndex(t=>t.id===activeTrack),d=e.code==='ArrowUp'?-1:1;
   browseTrack(songs[(n+d+songs.length)%songs.length].id);
   $$('#musicWheel button').find(b=>b.dataset.value===activeTrack)?.scrollIntoView?.({block:'nearest'});return true;
  }
  if(e.code==='Escape'){enterCharacters();return true}
  if(e.code==='Enter'&&document.activeElement?.dataset?.do==='browseTrack'){battle();return true}
 }
 return false;
}
const freeActions={free:enterCharacters,characters:enterCharacters,characterPick,confirmCharacter,browseTrack,unlockSound,
 songs(){if(screen!=='home')goHome();$('#musicWheel').focus?.()},
 track(id){hideModal();browseTrack(id)}};

const modalTitle={tune:'タイミング調整',songs:'選曲',memory:'思い出',import:'記録の読み込み',settings:'演奏設定',pause:'一時停止',name:'プレイヤー名',profile:'ライバル手帳',how:'遊び方'};
function hideModal(){
 if(!modal)return;
 if(modal==='tune')stopTune();
 modal='';shade.hidden=true;panel.replaceChildren();$('.screen:not([hidden])')?.removeAttribute('inert');
 if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
}
function back(){if(modal==='novelFinal')return library();if(modal==='encoreMode')return chooseEncore('skip');if(modal==='tune'){stopTune();open('settings');return}if(modal==='pause')start(run.demo,true);else if(modal==='paused-settings')open('pause');else hideModal()}
function open(id){
 shade.dataset.journal='';
 if(!modal)previousFocus=document.activeElement;panel.replaceChildren();panel.parentElement?.scrollTo?.(0,0);
 if(id==='settings'&&modal==='pause')id='paused-settings';
 modal=id;shade.hidden=false;$('.screen:not([hidden])').setAttribute('inert','');
 $('#panelTitle').textContent=modalTitle[id]||modalTitle.settings;
 if(id==='pause'){
  panel.innerHTML='<div class="stack"><button class="gold" data-do="resume">再開する</button><button class="secondary" data-do="retry">最初から</button><button class="secondary" data-do="settings">演奏設定</button><button class="secondary" data-do="home">演奏をやめる</button></div>';
 }else if(id==='how'){
  panel.innerHTML=`<div class="how">
  <p><b>１</b>　宝石が下の光る線に重なったら、同じレーンをタップ。<br>　　 PC は左から <strong>D　F　J　K</strong>。スマホは左右の親指で。</p>
  <p><b>２</b>　尾の長い宝石は、尾が消えるまで押し続けよう。<br>　　 金の印は左右同時押し。EASY では同時押しは出ないよ。</p>
  <p><b>３</b>　判定は PERFECT、GREAT、GOOD、MISS の4段階。<br>　　 成功を重ねて FEVER！　得点が目標に届けば勝利。</p>
  <p><b>目標</b>　EASY　620,000 点　／　NORMAL　800,000 点</p>
  <div class="hint">物語は「音楽祭」から。達成ごとにその相手の次の話が開きます。最終夜は勝敗で結末が変わります。自由演奏・お手本では物語は進みません。</div></div><button class="gold" data-do="back">閉じる</button>`;
 }else if(id==='name'){
  panel.innerHTML='<input id="nameEdit" maxlength="10" type="text" autocomplete="off" aria-label="名前" placeholder="PLAYER"><div class="hint">10文字まで。名前と記録はこのブラウザ内に保存します。</div><button class="gold" data-do="saveName">決定</button>';
  const e=$('#nameEdit');e.value=settings.name==='PLAYER'?'':settings.name;e.focus();e.select();return;
 }else if(id==='tune'){
  stopListen();stopBed();
  showTune();return;
 }else if(customModal(id)){
 }else{
  const row=(label,name)=>`<div class="row"><span>${label}</span><button data-opt="${name}" data-step="-1" aria-label="${label}を下げる">−</button><b class="value" id="${name}"></b><button data-opt="${name}" data-step="1" aria-label="${label}を上げる">＋</button></div>`;
  panel.innerHTML=`<div class="row"><span>音量</span><input type="range" min="0" max="100" step="1" aria-label="音量" value="${settings.volume}"><b class="value" id="volume"></b></div>
  ${row('ノーツの速さ','speed')}${row('判定位置の補正','offset')}
  <div class="hint">音より早く押すときは −、遅く押すときは ＋ へ。数値の分だけノーツと判定時刻が動きます。</div>
  <button class="secondary" data-do="lite" id="lite"></button><div class="options"><button class="secondary" data-do="reset">標準に戻す</button><button class="gold" data-do="back">完了</button></div>`;
  $('#body input').oninput=e=>{settings.volume=+e.target.value;showOptions()};
  if(id==='settings'){
   const tune=button('音に合わせて補正する','tune');tune.className='secondary tuneBtn';panel.appendChild(tune);
   const files=document.createElement('div');files.className='options transfer';
   files.append(button('記録を書き出す','saveFile'),button('記録を読み込む','loadFile'));panel.appendChild(files);
  }
  showOptions();
 }
 $('.dismiss').focus({preventScroll:true});
}
function showOptions(){
 $('#offset').textContent=(settings.offset>0?'+':'')+settings.offset+' ms';
 $('#speed').textContent=settings.speed.toFixed(1)+' ×';$('#volume').textContent=settings.volume+' %';
 $('#body input').value=settings.volume;
 $('#lite').textContent='軽量演出　'+(settings.lite?'ON':'OFF');
 if(master)master.gain.setTargetAtTime(settings.volume/100,ctx.currentTime,.018);
 syncSoundVolume();
 save();refresh();
}
function layout(){
 const w=window.innerWidth,h=window.innerHeight,vertical=h>w,turn=vertical&&forceTurn;
 if(!vertical)forceTurn=false;
 const x=turn?h:w,y=turn?w:h;
 // The drawing can extend beneath a notch. Keep the controls and game
 // board inside the same safe area they used before viewport-fit=cover.
 const style=window.getComputedStyle?.(document.documentElement);
 const inset=edge=>parseFloat(style?.getPropertyValue('--safe-'+edge))||0;
 const l=inset('left'),r=inset('right'),t=inset('top'),b=inset('bottom');
 const safeW=w-l-r,safeH=h-t-b;
 const boardW=turn?safeH:safeW,boardH=turn?safeW:safeH;
 const height=Math.min(boardH,boardW/1.54),width=Math.min(boardW,height*2.32);
 app.style.left=(w+l-r)/2+'px';app.style.top=(h+t-b)/2+'px';
 app.classList.toggle('turned',turn);
 // Let event art reach the window edges, including after manual rotation.
 app.style.setProperty('--window-w',x+'px');
 app.style.setProperty('--window-h',y+'px');
 app.style.width=width+'px';app.style.height=height+'px';
 document.documentElement.style.fontSize=height/900+'px';
 render.fit(900*width/height,Math.min(1.4,devicePixelRatio*height/900));
 const blocked=vertical&&!turn;
 $('#portrait').hidden=!blocked;app.inert=blocked;
 if(playing&&blocked)pause();
}
$('#rotateBtn').onclick=async()=>{
 forceTurn=true;layout();
 try{if(document.fullscreenEnabled&&!document.fullscreenElement)await document.documentElement.requestFullscreen();await window.screen.orientation?.lock('landscape')}catch{}
 layout();
};
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('このブラウザは全画面に対応していません')}
}
if(!document.fullscreenEnabled)$('.full').hidden=true;
const commands={...navigation,...specialActions,...freeActions,
 battle:()=>{hideModal();battle()},demo:()=>start(true),start:()=>start(),stop:pause,
 retry:()=>start(run.demo),again:()=>start(),resume:()=>start(run.demo,true),home:leave,back,preview:listen,full,
 saveName(){progress.name=settings.name=$('#nameEdit').value.trim()||'PLAYER';save();refresh();hideModal()},
 lite(){settings.lite=!settings.lite;showOptions()},
 reset(){Object.assign(settings,{volume:75,speed:1,offset:0,lite:false});showOptions()}
};
app.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||loading)return;
 if(el.dataset.level){settings.level=el.dataset.level;save();refresh();return}
 if(el.dataset.opt){
   const key=el.dataset.opt,step=+el.dataset.step;
   settings[key]=key==='speed'?Math.min(1.8,Math.max(.7,Math.round((settings.speed+step*.1)*10)/10)):Math.min(250,Math.max(-250,settings.offset+10*step));
   showOptions();return;
 }
 const id=el.dataset.do;if(!id)return;
 if(commands[id])commands[id](el.dataset.value);else open(id);
});
function press(key,k){
 if(!playing||!run||run.demo||ctx.currentTime<countUntil||held.has(key))return;
 if(!Array.from(held.values()).includes(k))run.press(k,now()-settings.offset);
 held.set(key,k);
}
function release(key){
 const k=held.get(key);if(k===undefined)return;
 held.delete(key);
 if(playing&&!Array.from(held.values()).includes(k))run.release(k,now()-settings.offset);
}
lanes.forEach((el,k)=>{
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);press(e.pointerId,k);
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>release(e.pointerId));
});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||loading||!$('#portrait').hidden)return;
 if(!modal&&!e.repeat&&freeKeys(e)){e.preventDefault();return}
 if(!modal&&!e.repeat&&specialKeys(e)){e.preventDefault();return}
 if(!modal&&!e.repeat&&albumKeys(e))return;
 if(modal==='tune'&&['Space','KeyD','KeyF','KeyJ','KeyK'].includes(e.code)){e.preventDefault();if(!e.repeat)tapTune();return}
 if(modal==='name'&&e.key==='Enter'){e.preventDefault();commands.saveName();return}
 if(e.code==='Escape'){e.preventDefault();if(e.repeat)return;if(modal)back();else if(playing)pause();else if(screen!=='home')leave();return}
 if(modal)return;
 const k=['KeyD','KeyF','KeyJ','KeyK'].indexOf(e.code);
 if(playing){
  if(k>=0||e.code==='Space'){e.preventDefault();if(!e.repeat)k>=0?press(e.code,k):pause()}
  return;
 }
 if(e.repeat)return;
 if(screen==='story'&&storyRun.pages[storyRun.index].choices){
  const opts=$$('#storyChoices button'),n=opts.indexOf(document.activeElement);
  if(['ArrowDown','ArrowRight','ArrowLeft','ArrowUp'].includes(e.code)){
   e.preventDefault();const dir=['ArrowLeft','ArrowUp'].includes(e.code)?-1:1;
   opts[(n<0?(dir<0?opts.length-1:0):(n+dir+opts.length)%opts.length)].focus();return;
  }
  if(/^Digit[123]$/.test(e.code)){e.preventDefault();opts[Number(e.code.slice(-1))-1]?.click();return}
  if(e.code==='Enter'&&n<0&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();opts[0]?.focus();return}
 }
 if(screen==='home'&&['ArrowLeft','ArrowRight'].includes(e.code)){
  e.preventDefault();settings.level=e.code==='ArrowLeft'?'easy':'normal';refresh();save();
 }
 if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){
  e.preventDefault();if(screen==='home')battle();else if(screen==='result'&&!$('#postAction').hidden)post();else if(screen==='intro'||screen==='result')start();else if(screen==='story')advance();
 }
});
document.addEventListener('keyup',e=>release(e.code));
window.addEventListener('resize',layout);
window.addEventListener('orientationchange',()=>{if(playing)pause();layout()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopListen();stopBed();if(modal==='tune')back();pause()}else if(screen==='home')queuePreview();else syncBed()});
window.addEventListener('blur',()=>{if(playing)pause()});
$('#game').addEventListener('contextmenu',e=>e.preventDefault());
function greeting(cell,elapsed){
 const cfg=images.motion,clips=cfg.animations;
 if(!cfg.rest){
  const waiting=cell.id==='mini'?elapsed%12000>9200:elapsed>10000;
  drawMini(cell,elapsed<clips.select.durationMs?'select':waiting?'long_idle':'idle',elapsed);
  return;
 }
 // One standing pose between gestures: a piano or kit cannot pop in for one frame.
 if(elapsed<clips.select.durationMs){drawMini(cell,'select',Math.max(0,elapsed));return}
 const since=elapsed-clips.select.durationMs;
 const wait=cfg.rest.durationMs*2;
 const phase=since%(wait+clips.long_idle.durationMs);
 if(phase<wait)drawMini(cell,'standby',phase);
 else drawMini(cell,'long_idle',phase-wait);
}
let lastDraw=0,lastMini=0;
function loop(clock){
 requestAnimationFrame(loop);
 if(document.hidden||!$('#portrait').hidden)return;
 if((screen==='character'||screen==='result')&&modal!=='profile'&&clock-lastMini>=32){
  lastMini=clock;
  if(screen==='character'){
   greeting($('#characterMotion'),clock-selectionMotionAt);
  }else if(run){
   const key=run.full?'full_combo':run.won||run.demo||images.encore?'clear':'game_over';
   const elapsed=clock-resultMotionAt,d=images.motion.animations[key].durationMs;
   drawMini($('#resultMotion'),key,Math.min(elapsed%(d+1100),d-1));
  }
 }
 if(screen==='gallery'&&(clock-lastMini>=32||(!settings.lite&&instruments.has(images.id)))){
  lastMini=clock;
  drawMini($('#galleryViewer canvas'),selectedMotion,Math.max(0,clock-motionStart));
 }
 if(screen==='game'){
  if(!run)return;
  const position=now(),ms=position-settings.offset;
  if(playing){
    if(settings.lite&&clock-lastDraw<31)return;
    if(position>=DATA.song.duration){run.update(DATA.song.duration);finish();render.menu(clock/1000,settings.lite);return}
    if(ctx.currentTime>=countUntil)run.update(ms);
    visual.getByteFrequencyData(spectrum);
  }
  if(!playing&&clock-lastDraw<120)return;
  render.play(ms,run,settings,spectrum,playing?1000*(countUntil-ctx.currentTime):0);
 }else{
   if(['album','still','salon','card','curtain'].includes(screen)||(screen==='story'&&storyRun?.art))return;
   if(clock-lastDraw<33)return;
   render.menu(clock/1000,settings.lite);
 }
 lastDraw=clock;
}
boot();
})();

 document.getElementById('gameLoader').hidden=true;
}).catch(readyError);
