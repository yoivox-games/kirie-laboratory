'use strict';
// Times are chart milliseconds. One note produces one verdict, including a sustained note.
const rules = {
  easy:   {windows:[84,134,187], target:620000, charge:13},
  normal: {windows:[63,108,158], target:800000, charge:23}
};
const names = ['PERFECT','GREAT','GOOD','MISS'];
class PerformanceRun {
  constructor(chart,level,demo,notify=()=>{},cue=[37750,45000]) {
    this.notes=chart.map(n=>({...n,state:0})); // 0 upcoming, 1 held, 2 finished
    this.level=level;
    this.rule=rules[level];
    this.demo=demo;
    this.notify=notify;this.cue=cue;
    this.holds=Array(4).fill(null);
    this.down=new Set();
    this.counts=[0,0,0,0];
    this.combo=this.maxCombo=this.total=this.points=this.energy=this.fevers=0;
    this.feverEnd=this.feverStart=-20000;
    this.cutInAt=null;
    this.cursor=0;
    this.now=-9999;
    this.last=null;
  }
  get score(){return Math.round(this.points*1000/this.notes.length)}
  get full(){return this.total===this.notes.length && this.counts[3]===0}
  get won(){return this.score>=this.rule.target}
  get fever(){return this.now<this.feverEnd}
  get gauge(){return this.fever?(this.feverEnd-this.now)/(this.feverEnd-this.feverStart):this.energy/this.rule.charge}
  hit(n,grade,at) {
    if(n.state===2)return;
    n.state=2;
    if(this.holds[n.lane]===n)this.holds[n.lane]=null;
    this.total++;
    this.counts[grade]++;
    this.combo=grade===3?0:this.combo+1;
    this.maxCombo=Math.max(this.maxCombo,this.combo);
    this.points+= [1000,800,500,0][grade];
    if(at>=this.feverEnd) {
      this.energy=Math.max(0,this.energy+[1,.9,.55,-1.1][grade]);
      if(this.energy>=this.rule.charge-1e-6) {
        this.fevers++; this.energy=0;
        this.feverStart=at;this.feverEnd=at+6400;
        // Once unlocked, play the entire portrait cue even if FEVER ends mid-phrase.
        if(this.cutInAt===null && this.feverEnd>=this.cue[0] && at<=this.cue[1]){
          this.cutInAt=Math.max(at,this.cue[0]);
        }
      }
    }
    this.last={grade,combo:this.combo,lane:n.lane,at,delta:n.delta||0};
    this.notify(this.last);
  }
  startNote(n,delta,at) {
    const grade=this.rule.windows.findIndex(ms=>Math.abs(delta)<=ms);
    if(grade===-1)return;
    n.delta=delta;
    if(n.endMs){
      n.state=1;n.grade=grade;this.holds[n.lane]=n;
      this.notify({grade,lane:n.lane,at,held:true});
    }else this.hit(n,grade,at);
  }
  update(t) {
    this.now=t;
    const miss=this.rule.windows[2];
    for(let i=this.cursor;i<this.notes.length;i++){
      const n=this.notes[i];
      if(n.ms>t&&n.state===0)break;
      if(n.state===0){
        if(this.demo)this.startNote(n,0,n.ms);
        else if(t>n.ms+miss)this.hit(n,3,n.ms+miss);
      }
      if(n.state===1&&t>=n.endMs)this.hit(n,n.grade,n.endMs);
    }
    while(this.notes[this.cursor]?.state===2)this.cursor++;
  }
  press(lane,t){
    if(this.demo||this.down.has(lane))return;
    this.update(t);this.down.add(lane);
    if(this.holds[lane])return;
    let best=null,distance=this.rule.windows[2];
    for(let i=this.cursor;i<this.notes.length;i++){
      const n=this.notes[i]; if(n.ms>t+distance)break;
      if(n.state===0&&n.lane===lane&&Math.abs(n.ms-t)<=distance){
        best=n;distance=Math.abs(n.ms-t);
      }
    }
    if(best)this.startNote(best,t-best.ms,t);
  }
  release(lane,t){
    if(this.demo)return;
    this.down.delete(lane);
    this.update(t);
    const n=this.holds[lane];
    if(n&&!n.interrupted)this.hit(n,t<n.endMs-100?3:n.grade,t);
  }
  interrupt(){
    // Browsers cancel pointers on orientation changes. Honor holds that were down at pause.
    for(const n of this.holds)if(n)n.interrupted=true;
    this.down.clear();
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports={PerformanceRun,rules,names};

'use strict';

// Pure campaign rules. This module does not read files, play audio or access storage.
function createCampaign(catalog, scenes) {
  const routes=new Map(catalog.routes.map(r=>[r.id,r]));
  const sceneMap=new Map(scenes.map(s=>[s.id,s]));
  const levels=Object.keys(catalog.targets);
  const copy=s=>JSON.parse(JSON.stringify(s));
  const validInt=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const needRoute=id=>{if(!routes.has(id))throw Error('Unknown rival');return routes.get(id)};
  const needScene=id=>{if(!sceneMap.has(id))throw Error('Unknown scene');return sceneMap.get(id)};
  const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
  const shortString=s=>typeof s==='string'&&s.length>0&&s.length<=160;
  const defaultRoute=()=>({performances:0,episodeMarks:0,wins:0,fullCombos:0,best:{easy:0,normal:0}});

  function initial(name='PLAYER') {
    return {version:1,name:typeof name==='string'?name.trim().slice(0,10)||'PLAYER':'PLAYER',
      routes:Object.fromEntries([...routes.keys()].map(id=>[id,defaultRoute()])),
      readScenes:[],choices:{},processedResults:[],unlockedEndings:[],pendingFinale:null,legacyImported:false};
  }
  function allIntroductions(s) {
    return catalog.routes.every(r=>s.readScenes.includes(r.introduction)&&s.routes[r.id].performances>=1);
  }
  // Through 1.9.8 completed performances already granted chapter access.
  // Respect that credit once. A new failure never increments it or counts as a win.
  function marks(s,id){
    const r=s.routes[id];
    return r.episodeMarks??Math.min(needRoute(id).dailyScenes.length,r.performances);
  }
  function gate(s,g={}) {
    if(g.read&&!g.read.every(id=>s.readScenes.includes(id)))return false;
    if(g.performed&&!Object.entries(g.performed).every(([id,n])=>s.routes[id]?.performances>=n))return false;
    if(g.cleared&&!Object.entries(g.cleared).every(([id,n])=>marks(s,id)>=n))return false;
    if(g.allIntroductions&&!allIntroductions(s))return false;
    if(g.ending&&!s.unlockedEndings.includes(g.ending))return false;
    return true;
  }
  function sceneAvailable(s,id) {return gate(s,needScene(id).gate)}
  function nextChapter(s,id){
    const r=needRoute(id),read=key=>s.readScenes.includes(key);
    if(!read('prologue'))return {action:'read',scene:'prologue'};
    if(!read(r.introduction))return {action:'read',scene:r.introduction};
    const ending=r.endings.find(key=>!read(key)&&sceneAvailable(s,key));
    if(ending)return {action:'read',scene:ending};
    const episode=r.dailyScenes.find(key=>!read(key));
    if(episode)return {action:sceneAvailable(s,episode)?'read':'duel',scene:episode};
    if(!read(r.invitation))return {action:'read',scene:r.invitation};
    return {action:r.endings.some(read)?'encore':'finale'};
  }
  function relationship(s,id) {
    const r=needRoute(id),n=s.routes[id].performances;
    if(r.endings.some(e=>s.readScenes.includes(e)))return 5;
    if(n>=4||s.readScenes.includes(r.invitation))return 4;
    return Math.min(3,n);
  }
  function availableTracks(s) {
    return catalog.tracks.filter(t=>{
      if(t.status!=='ready')return false;
      const r=needRoute(t.rival);
      return t.kind==='encore'||t.endingUnlock?r.endings.some(id=>s.readScenes.includes(id)):s.readScenes.includes(r.introduction);
    });
  }
  function titles(s,id) {
    const cfg=needRoute(id),r=s.routes[id],found=[];
    if(r.performances)found.push({id:id+'_debut',text:cfg.titles.debut});
    if(r.wins)found.push({id:id+'_victory',text:cfg.titles.victory});
    if(r.fullCombos)found.push({id:id+'_fullCombo',text:cfg.titles.fullCombo});
    if(cfg.endings.some(e=>s.readScenes.includes(e)))found.push({id:id+'_encore',text:cfg.titles.encore});
    return found;
  }
  function readScene(s,id,selections={}) {
    const scene=needScene(id);
    if(!sceneAvailable(s,id))throw Error('Scene is locked');
    const chosen={};
    for(const page of scene.pages)if(page.choices){
      const value=selections[page.id];
      if(!page.choices.some(c=>c.id===value))throw Error('A valid choice is required');
      chosen[id+'.'+page.id]=value;
    }
    const next=copy(s);
    if(!next.readScenes.includes(id)){
      next.readScenes.push(id);
      if(scene.rival)next.activeRoute=scene.rival;
    }
    Object.assign(next.choices,chosen);
    return next;
  }
  function canEnterFinale(s,id) {
    const r=needRoute(id);
    return r.dailyScenes.every(e=>s.readScenes.includes(e))&&s.readScenes.includes(r.invitation);
  }
  function beginFinale(s,id) {
    if(!canEnterFinale(s,id))throw Error('Finale is locked');
    const next=copy(s);next.pendingFinale=id;return next;
  }
  function cancelFinale(s) {const next=copy(s);next.pendingFinale=null;return next}
  function recordResult(s,result) {
    if(result.autoplay===true||result.completed!==true)return s;
    const {id,rival,level,score,phase='challenge',fullCombo=false}=result;
    needRoute(rival);
    if(!shortString(id)||!levels.includes(level)||!validInt(score)||
      !['challenge','finale'].includes(phase)||typeof fullCombo!=='boolean')throw Error('Invalid result');
    if(s.processedResults.includes(id))return s;
    if(!s.readScenes.includes(needRoute(rival).introduction))throw Error('Introduction has not been read');
    if(phase==='finale'&&s.pendingFinale!==rival)throw Error('Finale rival does not match');
    const next=copy(s),r=next.routes[rival],win=score>=catalog.targets[level];
    next.activeRoute=rival;
    r.episodeMarks=Math.min(needRoute(rival).dailyScenes.length,marks(s,rival)+Number(win&&phase==='challenge'));
    r.performances++;if(win)r.wins++;if(fullCombo)r.fullCombos++;
    r.best[level]=Math.max(r.best[level],score);
    next.processedResults.push(id);
    if(phase==='finale'){
      const end=rival+(win?'_victory':'_defeat');
      if(!next.unlockedEndings.includes(end))next.unlockedEndings.push(end);
      next.pendingFinale=null;
    }
    return next;
  }
  function validate(s) {
    if(!s||s.version!==1||typeof s.name!=='string'||s.name.length>10||!s.name.trim())throw Error('Unsupported or invalid save');
    if(s.activeRoute!==undefined&&!routes.has(s.activeRoute))throw Error('Unknown active route');
    if(!s.routes||Object.keys(s.routes).length!==routes.size)throw Error('Invalid rival records');
    for(const id of routes.keys()){
      const r=s.routes[id];
      if(r&&r.episodeMarks!==undefined&&!validInt(r.episodeMarks,Math.min(r.performances,needRoute(id).dailyScenes.length)))throw Error('Invalid episode count');
      if(!r||!validInt(r.performances)||!validInt(r.wins)||!validInt(r.fullCombos)||
        r.wins>r.performances||r.fullCombos>r.performances||!r.best||
        !levels.every(k=>validInt(r.best[k])))throw Error('Invalid performance records');
    }
    if(!unique(s.readScenes)||!s.readScenes.every(id=>sceneMap.has(id))||!unique(s.processedResults)||
      !s.processedResults.every(shortString)||!unique(s.unlockedEndings)||
      !s.unlockedEndings.every(id=>[...routes.values()].some(r=>r.endings.includes(id))))throw Error('Invalid history');
    if((s.pendingFinale!==null&&!routes.has(s.pendingFinale))||typeof s.legacyImported!=='boolean')throw Error('Invalid finale');
    if(!s.choices||typeof s.choices!=='object'||Array.isArray(s.choices))throw Error('Invalid choices');
    const allowed=new Map();
    for(const scene of scenes)for(const page of scene.pages)if(page.choices)
      allowed.set(scene.id+'.'+page.id,page.choices.map(c=>c.id));
    for(const [key,value] of Object.entries(s.choices))if(!allowed.get(key)?.includes(value))throw Error('Unknown choice');
    for(const id of s.readScenes){
      const scene=needScene(id);
      if(!sceneAvailable(s,id))throw Error('History does not meet scene conditions');
      for(const page of scene.pages)if(page.choices&&!s.choices[id+'.'+page.id])throw Error('Choice is missing');
    }
    if(s.pendingFinale!==null&&!canEnterFinale(s,s.pendingFinale))throw Error('Invalid pending finale');
    if(s.concert!==undefined){
      const b=s.concert;
      if(!b||!unique(b.costumes)||!b.costumes.every(id=>routes.has(id))||
        !unique(b.tower)||!b.tower.every(x=>['win','loss'].includes(x))||
        !unique(b.wear||[])||!(b.wear||[]).every(id=>routes.has(id)||id==='elio-private')||
        (b.tower.length&&![...routes.values()].every(r=>r.endings.some(id=>s.readScenes.includes(id)))))
        throw Error('Invalid concert records');
    }
    return true;
  }
  function encodeSave(s) {validate(s);return JSON.stringify(s)}
  function decodeSave(raw) {
    try{const s=JSON.parse(raw);validate(s);return {ok:true,state:s}}
    catch(e){return {ok:false,error:e.message,original:raw}}
  }
  function importLegacy(s,legacy) {
    if(s.legacyImported||!legacy||typeof legacy!=='object')return s;
    const next=copy(s),r=next.routes.felix;
    const n=validInt(legacy.plays)?legacy.plays:0;
    r.performances=Math.max(r.performances,n);
    r.wins=Math.max(r.wins,Math.min(n,validInt(legacy.wins)?legacy.wins:0));
    r.fullCombos=Math.max(r.fullCombos,Math.min(n,validInt(legacy.fc)?legacy.fc:0));
    for(const key of levels)if(validInt(legacy[key]))r.best[key]=Math.max(r.best[key],legacy[key]);
    if(next.name==='PLAYER'&&typeof legacy.name==='string'&&legacy.name.trim())next.name=legacy.name.trim().slice(0,10);
    next.legacyImported=true;return next;
  }
  return {initial,allIntroductions,marks,nextChapter,sceneAvailable,relationship,availableTracks,titles,readScene,
    canEnterFinale,beginFinale,cancelFinale,recordResult,validate,encodeSave,decodeSave,importLegacy};
}
if(typeof module!=='undefined'&&module.exports)module.exports={createCampaign};
