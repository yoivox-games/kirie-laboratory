'use strict';
// Each score is a sequence of cel:milliseconds, grouped here by character.
// 0–15 and 24–39 are transition drawings. 16–23 are the original poses.
// The four new phrases (40–55) carry each musician's specific physical acting.
// All standing actions start and end on the same drawing for that musician.
// Changing a look while the gallery is open preserves the action being watched.
const characterScores={
 jin:{
  // Count in with the sticks, crouch and point, drum fill, laugh it off.
  entrance:'40:120 41:90 42:78 41:102 42:72 43:184 41:88 48:82 49:75 50:88 51:238 43:117 41:88 40:118',
  select:'40:129 41:70 42:88 41:70 44:117 45:91 46:221 47:298 46:96 45:80 44:75 40:87 55:290 40:131',
  long_idle:'40:206 41:126 43:219 55:317 36:129 12:165 13:104 37:161 13:97 37:164 13:119 12:148 36:103 55:264 40:152',
  clear:'40:92 41:88 52:184 53:90 54:253 53:88 43:166 41:77 42:119 41:111 55:230 40:121',
  game_over:'40:88 41:89 52:326 34:127 10:112 11:165 35:177 11:89 10:75 52:93 53:110 54:336 55:242 40:124',
  success:'40:88 41:87 42:89 41:83 43:209 52:88 53:81 54:226 43:89 55:230 40:93',
  full_combo:'40:100 41:80 42:80 41:80 42:80 41:80 48:114 49:77 50:83 51:286 53:92 54:222 43:89 55:311 40:91',
  fever_pose:'40:122 41:95 48:102 49:76 50:93 49:78 48:90 50:103 51:356 18:212 51:125 43:191 41:93 42:121 41:79 40:105',
  standby:'40:897 41:140 42:108 41:141 40:892 55:715 36:178 12:302 36:122 55:365 40:526 14:78 15:94 14:63 40:448'
 },
 ritsu:{
  // Check tuning, show a pick then look away, high fret, hide a blush.
  entrance:'40:111 48:133 41:107 42:157 43:242 42:131 41:105 48:96 49:102 50:107 51:228 48:89 40:96',
  select:'40:115 44:116 45:107 46:279 47:188 46:106 45:87 53:117 54:123 55:245 54:88 53:92 44:95 40:98',
  long_idle:'40:242 48:153 41:147 42:140 43:281 42:149 43:180 42:100 41:132 48:141 49:142 48:112 52:194 53:156 44:151 40:179',
  clear:'40:105 48:105 49:195 50:121 49:92 48:111 52:188 53:99 54:104 55:302 54:114 53:117 44:91 40:125',
  game_over:'40:101 52:254 48:102 49:108 11:136 35:240 11:112 48:121 41:95 42:167 43:245 42:149 41:118 48:137 40:145',
  success:'40:93 48:98 49:84 50:113 51:226 52:141 44:91 45:97 46:202 47:243 45:102 44:99 40:113',
  full_combo:'40:86 48:121 49:88 50:97 49:102 50:105 51:326 52:234 53:92 54:92 55:434 54:95 53:111 44:93 40:107',
  fever_pose:'40:95 44:103 48:92 49:148 50:121 49:88 50:167 51:237 17:129 4:110 5:110 29:122 18:242 5:126 17:110 48:111 40:107',
  standby:'40:1504 48:310 49:151 48:180 40:1047 44:240 45:181 46:492 45:213 44:180 40:508 14:70 15:82 14:64 40:305'
 },
 noel:{
  // Listen to the room, ask for silence, keep the echo against his cheek, pluck.
  entrance:'40:163 44:225 45:155 46:172 47:461 46:164 45:143 44:168 40:144 41:144 42:159 43:358 42:112 41:104 40:154',
  select:'40:178 41:140 42:149 43:468 42:137 41:143 48:164 44:165 45:151 46:224 47:326 46:115 45:135 44:113 40:142',
  long_idle:'40:261 44:270 45:175 46:172 47:513 46:198 45:180 44:156 48:204 49:171 50:249 51:547 50:180 49:128 48:185 40:196',
  clear:'40:133 48:160 49:141 50:164 51:470 50:150 49:172 52:137 54:212 55:349 54:143 41:123 40:184',
  game_over:'40:164 44:211 45:126 46:151 47:394 46:162 45:117 44:146 48:141 49:175 50:302 49:173 48:114 41:269 40:176',
  success:'40:173 41:140 49:130 52:150 53:85 54:220 55:316 54:110 41:142 44:121 40:132',
  full_combo:'40:155 48:133 49:142 52:140 53:91 54:211 55:316 54:134 49:149 50:172 51:586 50:210 49:121 48:181 40:134',
  fever_pose:'40:115 41:114 49:101 52:148 53:93 54:176 52:126 53:98 54:151 55:334 54:146 41:117 42:137 43:367 42:149 41:106 40:159',
  standby:'40:1410 44:574 45:164 46:265 47:350 46:172 45:190 44:234 40:1710 48:172 49:175 50:220 49:206 48:191 40:568'
 },
 elio:{
  // His notebook physically opens, the pen stops, then the cover closes.
  entrance:'40:123 41:147 42:228 43:182 41:106 40:84 44:107 45:115 46:181 47:168 46:95 53:138 54:229 55:127 40:129',
  select:'40:122 44:107 45:121 46:143 47:112 48:154 49:157 50:263 51:330 52:108 53:109 54:202 55:141 40:111',
  long_idle:'40:152 44:135 45:110 46:151 47:147 46:182 48:149 49:157 48:136 49:157 48:178 50:184 51:461 52:183 53:140 54:133 55:140 40:144',
  clear:'40:116 44:143 45:106 46:151 52:145 53:164 54:328 55:152 4:99 8:129 9:129 20:244 9:109 8:111 55:162 40:107',
  game_over:'40:122 44:94 45:148 46:109 48:118 49:109 50:407 52:243 47:111 46:171 50:173 51:316 52:141 53:107 55:145 40:132',
  success:'40:123 44:118 45:114 46:103 48:111 49:112 48:94 51:342 52:122 53:121 54:174 55:128 40:111',
  full_combo:'40:100 44:120 45:104 46:129 48:146 49:130 50:260 51:225 52:126 53:170 54:394 55:135 40:88 41:101 42:165 43:316 41:90 40:95',
  fever_pose:'40:123 41:101 42:179 43:239 41:112 40:80 44:103 45:99 46:117 47:107 50:173 52:112 53:108 54:285 55:138 40:108',
  standby:'40:1495 41:244 42:202 43:323 41:194 40:1355 44:218 45:159 46:410 52:162 53:142 55:202 40:871'
 },
 'elio-private':{
  // Relax his cuffs, curl a finger towards himself, tousle hair, hide a laugh.
  entrance:'52:126 40:188 41:178 42:246 43:233 44:136 45:120 46:138 47:269 46:129 43:151 52:136',
  select:'52:192 53:150 55:248 53:103 52:99 43:161 44:135 45:109 46:135 47:304 45:98 46:99 47:243 43:140 52:143',
  long_idle:'52:252 53:197 54:246 55:281 53:119 52:195 40:129 41:146 42:217 43:135 48:144 49:180 50:199 51:462 50:138 49:141 48:115 52:205',
  clear:'52:136 53:133 54:197 55:284 53:139 52:115 48:156 49:129 50:182 51:311 50:107 49:114 48:97 52:139',
  game_over:'52:165 53:149 54:357 55:294 53:107 52:129 43:159 44:168 45:132 46:143 47:380 43:131 52:163',
  success:'52:119 43:109 48:110 49:113 50:123 51:285 50:141 49:118 48:127 44:151 45:114 46:137 47:185 43:105 52:110',
  full_combo:'52:120 53:159 54:207 55:188 53:99 52:125 48:137 49:133 50:162 51:374 50:110 49:107 48:102 44:127 45:124 46:154 47:330 43:138 52:151',
  fever_pose:'52:127 40:144 41:108 42:157 43:189 48:112 49:122 50:174 51:448 50:150 49:138 48:115 43:214 52:143',
  standby:'52:1220 53:392 54:228 55:372 53:160 52:1128 40:320 41:269 42:276 43:468 52:843'
 }
};
function installMotion(data){
 for(const [id,artist] of Object.entries(data.artists)){
  if(id==='felix')continue;
  const cfg=artist.motion,tracks=cfg.animations;
  const dir='./assets/'+artist.rival+'/';
  const prefix='sprites/'+(id==='elio-private'?'alt-':'');
  const sheets=[prefix+'acting.webp',tracks.select.image,prefix+'accents.webp',prefix+'signature-18.webp'];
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
  // Keep the feet still. In the drummer's challenge he drops to one knee.
  const height={4:.978,8:.99,9:.963,20:.948,33:.93,11:.974,35:.955,15:.993};
  function make(spec){
   const [cel,durationMs]=spec.split(':').map(Number);
   const group=cel<16?0:cel<24?1:cel<40?2:3;
   const index=cel-[0,16,24,40][group];
   const settle=id==='jin'&&cel>=44&&cel<=47?.83:
    id==='jin'&&cel>=48&&cel<=50?.92:
    id==='noel'&&cel===51?.988:height[cel]||1;
   const side=group===1?418:320;
   return {x:(index%4)*side,y:Math.floor(index/4)*side,w:side,h:side,
    ax:side/2,ay:group===1?406:308,unit:(group===1?1:1.33)*settle,
    sheet:sheets[group],durationMs};
  }
  for(const [key,score] of Object.entries(characterScores[id])){
   const frames=score.split(' ').map(make),durationsMs=frames.map(f=>f.durationMs);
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
