'use strict';
// Reuse only the JSON already shipped in the public 1.1 release.
// Never run any scripts or insert markup from the data file.
let DATA;
function readyError(){
 const note=document.getElementById('gameLoader');
 note.hidden=false;note.textContent='読み込みに失敗しました。タップして再試行';
 note.onclick=()=>location.reload();
}
const readPublicScore=fetch('./game/data-1.1.txt').then(async reply=>{
 if(!reply.ok)throw Error('Score unavailable');
 const source=await reply.text();
 const block=source.match(/<script>const DATA=([\s\S]*?);<\/script>/);
 if(!block)throw Error('Score missing');
 const score=JSON.parse(block[1]);
 installMotion(score);
 installMusic(score,program14);
 installFelixStory(score,felixStory19);
 installJinStory(score,jinStory);
 installRitsuStory(score,ritsuStory);
 installNoelStory(score,noelStory);
 installElioStory(score,elioStory);
 installStoryArt(score,storyArt);
 installChapters(score);
 score.version=gameVersion;
 DATA=score;
 return true;
}).catch(()=>{readyError();return false});
