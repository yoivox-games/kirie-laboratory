'use strict';
// 0–15 are approach and return drawings, 16–23 the original 1.1 accents,
// 24–39 the newer anticipation, overshoot, expression and settling drawings.
// A score consists of [cel, exposure in milliseconds] pairs. Never crossfade two
// drawings of a face. Each pose has a single sharp silhouette.
const scores={
 entrance:[[0,107],[38,87],[24,82],[1,109],[25,174],[16,236],[25,131],[1,97],[24,94],[0,92],[14,61],[15,89],[14,61],[0,121]],
 select:[[0,95],[14,69],[38,76],[2,87],[26,86],[3,113],[27,338],[3,104],[26,79],[2,87],[38,94],[39,81],[0,118]],
 long_idle:[[0,152],[14,69],[15,140],[39,84],[36,120],[12,141],[13,105],[37,165],[13,134],[37,215],[13,128],[12,126],[36,116],[39,88],[14,79],[0,136]],
 clear:[[0,124],[14,81],[32,112],[8,103],[9,98],[20,138],[33,273],[20,134],[9,96],[8,98],[32,113],[15,88],[14,70],[0,129]],
 game_over:[[0,80],[38,67],[34,190],[10,140],[11,117],[35,270],[21,200],[11,137],[10,106],[39,98],[14,85],[0,120]],
 success:[[0,91],[38,72],[30,81],[6,90],[7,100],[31,126],[19,248],[31,125],[7,101],[6,89],[30,91],[14,78],[0,123]],
 full_combo:[[0,86],[28,83],[4,85],[5,88],[29,143],[18,177],[29,109],[5,92],[6,88],[7,100],[31,131],[19,253],[31,142],[7,109],[6,104],[30,87],[0,126]],
 fever_pose:[[0,97],[30,86],[28,101],[4,104],[5,89],[29,144],[18,230],[29,124],[5,99],[28,98],[4,97],[5,90],[29,150],[18,241],[29,110],[5,94],[28,96],[38,93],[0,115]],
 standby:[[0,1230],[14,68],[15,94],[14,63],[0,1240],[24,214],[38,341],[30,184],[28,360],[30,209],[38,197],[0,639],[39,101],[15,84],[14,64],[0,580]]
};
function installMotion(data){
 for(const [id,artist] of Object.entries(data.artists)){
  if(id==='felix')continue;
  const cfg=artist.motion,tracks=cfg.animations;
  const dir='./assets/'+artist.rival+'/';
  const prefix='sprites/'+(id==='elio-private'?'alt-':'');
  const sheets=[prefix+'acting.webp',tracks.select.image,prefix+'accents.webp'];
  for(const file of sheets)artist.sheets[file]=dir+file;
  // Original story cutouts sample specific expressions. Their indices must not
  // change when the timing of a gallery action changes.
  cfg.storyFaces=[['idle',0],['success',3],['idle',1],['play',2],['miss',1],['miss',2]]
   .map(([key,i])=>({...tracks[key].frames[i],sheet:tracks[key].image}));
  cfg.instrumentSheet=tracks.idle.image;
  cfg.phraseSheet=prefix+'phrases.webp';
  artist.sheets[cfg.phraseSheet]=dir+cfg.phraseSheet;
  // Full cels are only downloaded by devices without a live instrument rig.
  // Each pair of rows in the sheet contains one eight-frame animation.
  for(const [row,key] of ['idle','play','fever','miss'].entries()){
   const a=tracks[key],durationMs=a.durationMs;
   const timing=key==='idle'?[.103,.117,.138,.144,.142,.052,.115,.189]:
    key==='miss'?[.06,.09,.10,.17,.18,.16,.14,.10]:Array(8).fill(.125);
   let fraction=0,at=0;
   const frames=timing.map((hold,n)=>{
    fraction+=hold;
    const next=Math.round(durationMs*fraction),time=next-at;at=next;
    return {x:(n%4)*320,y:(row*2+(n>>2))*320,w:320,h:320,
     ax:160,ay:308,unit:406/300,durationMs:time};
   });
   tracks[key]={...a,image:cfg.phraseSheet,frames,frameCount:frames.length,durationsMs:frames.map(f=>f.durationMs)};
  }
  // The contact sheet gives each drawing the same headroom. Lower the top
  // of the silhouette as the knees bend, keeping the heel on the same line.
  const height={4:.978,8:.99,9:.963,20:.948,33:.93,10:.992,11:.974,21:.968,35:.955,15:.993};
  const hold={jin:.91,ritsu:.99,noel:1.13,elio:1.05,'elio-private':1.01}[id];
  function make([cel,durationMs],key){
   // On the short asymmetric gestures use the matching outstretched hand
   // or planted foot. Do not cut to the opposite stance for just one frame.
   if(key==='select'&&(id==='ritsu'||id==='noel'))cel=cel===26?2:cel===2?26:cel;
   if(key!=='standby')durationMs=Math.round(durationMs*hold);
   const group=cel<16?0:cel<24?1:2;
   const index=cel-[0,16,24][group];
   const side=group===1?418:320;
   return {x:(index%4)*side,y:Math.floor(index/4)*side,w:side,h:side,
    ax:side/2,ay:group===1?406:308,unit:(group===1?1:1.33)*(height[cel]||1),
    sheet:sheets[group],durationMs};
  }
  for(const [key,score] of Object.entries(scores)){
   const frames=score.map(f=>make(f,key)),durationsMs=frames.map(f=>f.durationMs);
   const action={name:key,label:tracks[key]?.label||'待機',loop:key==='standby',next:'idle',
    dedicated:true,image:frames[0].sheet,frameCount:frames.length,frames,durationsMs,
    durationMs:durationsMs.reduce((a,b)=>a+b,0)};
   if(key==='standby')cfg.rest=action;
   else tracks[key]=action;
  }
 }
 // Invalidate cached portrait and menu icons without orphaning old bookmarks.
 data.artists['elio-private'].hero+='?v=piano12';
};
