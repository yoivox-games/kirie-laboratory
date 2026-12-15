'use strict';
// 0–15 are approach and return drawings, 16–23 the original 1.1 accents,
// 24–39 the newer anticipation, overshoot, expression and settling drawings.
// A score consists of [cel, exposure in milliseconds] pairs. Never crossfade two
// drawings of a face. Each pose has a single sharp silhouette.
const scores={
 entrance:[[0,100],[14,67],[24,82],[1,110],[25,165],[16,236],[25,132],[1,90],[24,84],[0,90],[14,60],[15,89],[14,55],[0,130]],
 select:[[0,110],[38,78],[2,90],[26,81],[3,97],[27,380],[3,101],[26,79],[2,90],[38,83],[0,115]],
 long_idle:[[0,152],[14,69],[15,140],[39,84],[36,120],[12,141],[13,105],[37,165],[13,134],[37,215],[13,128],[12,126],[36,116],[39,88],[14,79],[0,136]],
 clear:[[0,127],[32,121],[8,103],[9,101],[20,138],[33,260],[20,134],[9,104],[8,103],[32,122],[0,126]],
 game_over:[[0,80],[38,67],[34,190],[10,140],[11,117],[35,270],[21,200],[11,137],[10,106],[39,98],[14,85],[0,120]],
 success:[[0,88],[30,74],[6,78],[7,91],[31,310],[7,95],[6,98],[30,85],[14,72],[0,123]],
 full_combo:[[0,86],[28,83],[4,85],[5,88],[29,143],[18,177],[29,109],[5,92],[6,88],[7,100],[31,131],[19,253],[31,142],[7,109],[6,104],[30,87],[0,126]],
 fever_pose:[[0,124],[28,101],[4,104],[5,89],[29,144],[18,230],[29,124],[5,99],[28,98],[4,97],[5,90],[29,150],[18,241],[29,110],[5,94],[28,96],[38,93],[0,115]],
 standby:[[0,1230],[14,68],[15,94],[14,63],[0,1640],[38,392],[0,760],[39,118],[15,84],[14,64],[0,680]]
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
  cfg.storySmile={...tracks.success.frames[3],sheet:tracks.success.image};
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
