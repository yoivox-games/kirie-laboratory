'use strict';
const TAU=Math.PI*2, {sin,cos,PI,floor,abs,min,max,round}=Math;
const gold='#ffd88b',ivory='#fff2c5',teal='#37efff',pink='#ff72bf',ink='#040824',white='#ffffff';
const colors=[teal,pink,pink,teal], awards=['#ffe194','#60fff7','#f6afff','#ff7395'];
const bound=x=>min(1,max(0,x)),frac=x=>x-floor(x),random=n=>frac(sin(n*134.819+58.41)*17932.55);
const tint=(s,k)=>s.slice(0,7)+round(bound(k)*255).toString(16).padStart(2,'0');
const timeText=t=>String(floor(t/60)).padStart(2,'0')+':'+String(floor(t%60)).padStart(2,'0');
// Each expression has its own head position inside the original cel.
// Measure the face itself rather than using the musician's foot anchor.
// Order: neutral, smile, soft, focus, surprise, frown. Values: cx, cy, span.
const expressions=['neutral','smile','soft','focus','surprise','frown'];
const storyHeads={
 felix:[[181,199,283],[184,188,276],[184,184,282],[194,215,282],[171,195,282],[159,201,280]],
 jin:[[224,127,224],[216,136,210],[214,126,224],[215,125,224],[231,124,224],[212,130,224]],
 ritsu:[[218,107,205],[199,115,179],[201,106,205],[210,127,215],[216,115,210],[185,116,210]],
 noel:[[220,118,203],[176,123,190],[216,120,203],[215,118,203],[216,120,207],[215,118,203]],
 elio:[[162,132,222],[220,124,190],[154,133,222],[146,139,224],[145,134,226],[137,132,223]],
 'elio-private':[[172,119,218],[210,117,192],[152,117,213],[148,128,219],[151,115,209],[146,117,212]]
};
function storyIconFrame(images,key){
 const n=expressions.indexOf(key);
 if(n<0||!storyHeads[images.id])return;
 const seq=['idle','success','idle','play','miss','miss'][n];
 const move=images.motion.animations[seq];
 const f=images.motion.storyFaces?.[n]||move.frames[[0,4,3,2,2,3][n]];
 const source=images.sheets[f.sheet||move.image];
 return {source,f,head:storyHeads[images.id][n]};
}
function drawStoryIcon(c,images,key,size=260){
 const frame=storyIconFrame(images,key);
 if(!frame)return;
 const {source,f,head:[cx,cy,span]}=frame,scale=size/span;
 const left=cx-span/2,top=cy-span/2;
 // Preserve the centre if a crop needs transparent space above the hair.
 // A negative source coordinate would sample the preceding atlas row.
 const x=max(0,left),y=max(0,top),w=min(f.w,left+span)-x,h=min(f.h,top+span)-y;
 c.drawImage(source,f.x+x,f.y+y,w,h,(x-left)*scale,(y-top)*scale,w*scale,h*scale);
}
function frameNo(anim,t){
 let ms=Math.max(0,t)%anim.durationMs;
 for(const [k,f] of anim.frames.entries()){ms-=f.durationMs;if(ms<0)return k}
 return anim.frames.length-1;
}
function actor(c,images,action,no,x,y,scale){
 const cfg=images.motion,a=action.frames[no];
 const source=images.sheets[a.sheet||action.image];
 if(!source?.naturalWidth)return;
 const ax=a.ax??cfg.footAnchorPx[0],ay=a.ay??cfg.footAnchorPx[1];
 scale*=a.unit||1;
 c.drawImage(source,a.x,a.y,a.w,a.h,x-ax*scale,y-ay*scale,a.w*scale,a.h*scale);
}
function pose(c,imgs,id,t,x,y,h,w=Infinity,clock=null) {
 const cfg=imgs.motion;
 // The compact atlas follows the beat when no native drawing paths are
 // available. Keep the instrument on screen over combo celebrations.
 if(clock&&cfg.phraseSheet&&typeof Path2D!=='function'&&['success','play','fever'].includes(id)){
  const hot=clock.ms>=clock.feverStart&&clock.ms<clock.feverEnd;
  id=hot?'fever':'play';
  t=frac(clock.beat/4)*cfg.animations[id].durationMs;
 }
 const anim=id==='standby'?cfg.rest:cfg.animations[id];
 const scale=Math.min(h/(cfg.footAnchorPx[1]-(cfg.artist==='FELIX'?52:5)),w/(cfg.artist==='FELIX'?348:416));
 if(id==='standby'||!instruments.draw(c,imgs,id,t,x,y,scale,clock))actor(c,imgs,anim,frameNo(anim,t),x,y,scale);
}
function beatPosition(song,time){
 if(!song.beats?.length)return (time-song.firstBeat)*song.tempo/60000;
 const b=song.beats;
 let a=0,z=b.length-1;
 while(a<z-1){const mid=(a+z)>>1;if(time<b[mid])z=mid;else a=mid}
 return a+(time-b[a])/(b[a+1]-b[a]);
}
// FEVER portraits occupy only the middle of the stage. Fit the whole source
// between the score and the judgement, independently of the screen aspect.
// Solo cues may overlap a regular FEVER or finish just after its gauge ends.
function feverPortrait(images,run,ms,finish){
 if(images.calmEncore||ms>=finish)return null;
 const ready=p=>p?.naturalWidth>0&&p.naturalHeight>0;
 const {fever,solo}=images.cutins||{};
 const regular=ready(fever)?fever:null,feature=ready(solo)?solo:regular;
 const envelope=(age,span)=>min(bound(age/190),bound((span-age)/290));
 const a=regular&&run.fever?envelope(ms-run.feverStart,3100):0;
 const b=feature&&run.cutInAt!=null?envelope(ms-run.cutInAt,2700):0;
 const alpha=min(max(a,b),bound((finish-ms)/240));
 if(!alpha)return null;
 // If both start on the same beat, hold the solo to the end. Otherwise
 // dissolve between the two Felix paintings without flashing back.
 const together=run.cutInAt!=null&&abs(run.feverStart-run.cutInAt)<700;
 const useSolo=!!feature&&(together||b>0);
 const blend=useSolo&&!together&&a>0&&feature!==regular?bound((ms-run.cutInAt)/200):1;
 return {image:useSolo?feature:regular,alpha,solo:useSolo,blend};
}
function portraitBox(img,width){
 const scale=min((width*.37-42)/img.naturalWidth,470/img.naturalHeight);
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 return {x:(width-w)/2,y:361-h/2,w,h};
}
function painter(canvas,images){
 const c=canvas.getContext('2d',{alpha:true});
 let W=1600,X=800,d=1,pulses=[],reaction=-9999,accent=-9999;
 const beat=time=>beatPosition(DATA.song,time);
 const state=()=>DATA.song.cues||{soft:[19650,30250],finish:56062,solo:37750,flourish:9600};
 function flash(e){
   pulses.unshift(e);
   if(e.held)return;
   if(e.grade===3&&e.at-reaction>2700)reaction=e.at;
   else if(e.grade===0&&e.combo>0&&e.combo%32===0)accent=e.at;
 }
 const H=900,judgement=751;
 const sans='"Arial",sans-serif',number='Tally,sans-serif',book='Royal,Georgia,serif';
 const put=(x,y,angle=0,sx=1,sy=sx)=>{c.save();c.translate(x,y);if(angle)c.rotate(angle);if(sx!==1||sy!==1)c.scale(sx,sy)};
 const end=()=>c.restore(),opacity=v=>c.globalAlpha*=bound(v);
 const ramp=(x,y,a,b,cs)=>{let g=c.createLinearGradient(x,y,a,b);cs.forEach((col,i)=>g.addColorStop(i/(cs.length-1),col));return g};
 const vg=(y,b,...cs)=>ramp(0,y,0,b,cs),hg=(x,a,...cs)=>ramp(x,0,a,0,cs);
 const metal=(y,b)=>vg(y,b,'#fffbe1','#ffe098','#cf873c','#ffdf97');
 const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 function fill(f,l,w=1){if(f){c.fillStyle=f;c.fill()}if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke()}}
 function poly(pts,f,l,w=1,closed=true){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  if(closed)c.closePath();fill(f,l,w);
 }
 const line=(x,y,a,b,l,w=1)=>poly([x,y,a,b],null,l,w,false);
 function oval(x,y,rx,ry,f,l,w){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);fill(f,l,w)}
 const arc=(x,y,r,a,b,col,w)=>{c.beginPath();c.arc(x,y,r,a,b);fill(null,col,w)};
 const diamond=(x,y,a,b,f,l,w)=>poly([x-a,y,x,y-b,x+a,y,x,y+b],f,l,w);
 function gem(x,y,r,color){
   diamond(x,y,r,r*1.2,metal(y-r,y+r),ink,2);diamond(x,y,r*.77,r*.92,color,ink,1.5);
   poly([x-r*.72,y,x,y-r*.86,x,y+r*.1],tint(white,.73));
   poly([x,y+r*.85,x+r*.71,y,x,y+r*.1],'#05063977');
 }
 const star=(x,y,r,f)=>poly([x,y-r,x+r*.14,y-r*.16,x+r*.8,y,x+r*.14,y+r*.16,x,y+r,x-r*.14,y+r*.16,x-r*.8,y,x-r*.14,y-r*.16],f);
 const lights=new Map();
 function glow(x,y,w,h,col,a){
  if(a<=.004||w<1||h<1)return;
  if(!lights.has(col)){
   const p=document.createElement('canvas');p.width=p.height=128;
   const v=p.getContext('2d'),r=v.createRadialGradient(64,64,1,64,64,64);
   for(const [k,b] of [[0,1],[.2,.59],[.5,.18],[.8,.035],[1,0]])r.addColorStop(k,tint(col,b));
   v.fillStyle=r;v.fillRect(0,0,128,128);lights.set(col,p);
  }
  const before=c.globalAlpha;opacity(a);c.drawImage(lights.get(col),x-w,y-h,w*2,h*2);c.globalAlpha=before;
 }
 function text(str,x,y,size,font,color,sp=0,edge=0,align='center',italic=false){
   c.save();c.font=(italic?'italic ':'')+'700 '+size+'px '+font;
   c.textAlign=align;c.textBaseline='middle';if('letterSpacing'in c)c.letterSpacing=sp+'px';
   if(edge){c.strokeStyle='#04051b';c.lineWidth=edge;c.strokeText(str,x,y)}
   c.fillStyle=color;c.fillText(str,x,y);c.restore();
 }
 function crown(x,y,s){
   put(x,y,0,s);const m=metal(-27,23);
   poly([-36,-11,-21,0,-14,-15,-6,0,0,-25,6,0,14,-15,21,0,36,-11,25,15,-25,15],m,ivory,1.1);
   for(const [a,b] of [[-37,-11],[-14,-15],[0,-26],[14,-15],[37,-11]])oval(a,b,2.3,2.3,m);
   poly([-26,18,26,18,27,23,-27,23],m);diamond(0,5,5,8,teal,ink,1);end();
 }
 function fit(px,ratio) {
  W=px;X=W/2;d=ratio;
  canvas.width=round(W*d);canvas.height=round(H*d);
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  c.imageSmoothingQuality='high';c.lineJoin='round';c.lineCap='round';
 }
 function dust(time,num,hot,menu){
   for(let j=0;j<num;j++){
    const q=frac(random(j*17)+time*(.025+random(j*31)*.07)*(hot?1.48:1));
    const x=W*random(j*29)+32*sin(time+j),y=960-1070*q;
    if(menu&&((y<367&&x>W*.56&&x<W*.85)||(x<W*.51&&y>380)))continue;
    const col=j%4===0?teal:j%2?gold:ivory,r=(j%6?3:10)*(random(j+5)+.47);
    const a=sin(q*PI)*(.6+.33*sin(time*2+j));
    if(j%6===0){glow(x,y,4*r,4*r,col,.57*a);star(x,y,r,tint(col,a))}
    else oval(x,y,r*.57,r*.57,tint(col,a));
   }
 }
 function menu(t,light){
   c.clearRect(0,0,W,H);if(light)return;
   for(let j=0;j<5;j++){
    c.beginPath();c.moveTo(.3*W,960+10*j);
    c.bezierCurveTo(.59*W,700+14*j,.44*W,272+40*sin(t*.5)+j*21,1.08*W,483+j*13);
    fill(null,hg(.38*W,.94*W,'#fed78700','#ffc86c55','#ffc86c06','#fed78700'),j===0?2.3:1.05);
   }
   dust(t,121,false,true);
 }
 const positions=(lane,y)=>{
   const side=lane<2?-1:1;
   const wide=lane===0||lane===3;
   const p=bound((y-90)/(judgement-90));
   return X+side*W*((wide?.377:.257)+p*(wide?.035:.018));
 };
 const span=y=>W*(.12+.017*bound((y-90)/(judgement-90)));
 function lanePlane(time,hot){
  for(let k=0;k<4;k++){
    const color=colors[k],x=positions(k,judgement),a=positions(k,90);
    const up=span(90)/2-1,down=span(judgement)/2-1;
    poly([a-up,90,a+up,90,x+down,judgement,x-down,judgement],vg(90,judgement,'#020621fa','#030722ed','#060d2ad9','#030623f7'),tint(color,.5),2.2);
    poly([a-up+6,94,a+up-6,94,x+down-7,judgement,x-down+7,judgement],vg(95,judgement,tint(color,0),tint(color,.035),tint(color,hot?.175:.095)));
    for(const dir of [-1,1])line(a+dir*(up-5),97,x+dir*(down-6),judgement,tint(gold,.29),1.35);
    line(a,92,x,judgement,tint(color,.115),1.6);
    for(let i=0;i<4;i++){
      const z=frac(beat(time)/4+i/4);
      const y=90+660*z,xx=positions(k,y);
      line(xx-span(y)*.46,y,xx+span(y)*.46,y,tint(color,.079*sin(z*PI)),2);
    }
    const flash=pulses.find(p=>p.lane===k&&p.grade<3);
    if(flash&&time-flash.at<220){
      const energy=bound(1-(time-flash.at)/220);
      poly([x-down,judgement,x+down,judgement,a+up,90,a-up,90],vg(380,judgement,tint(color,0),tint(color,energy*.04),tint(color,.5*energy)));
    }
  }
 }
 function pad(k,run){
  const x=positions(k,judgement),s=span(judgement)/2-5,col=colors[k];
  const pulse=pulses.find(p=>p.lane===k&&p.grade!==3);
  const power=run.down.has(k)||run.holds[k]?1:pulse?bound(1-(run.now-pulse.at)/180):0;
  const y=judgement;
  put(x,y);
  poly([-s,-7,s,-7,s,63,s-23,88,-s+23,88,-s,63],vg(0,88,'#17233d','#07122d','#081024'),tint(col,.93),2.1);
  poly([-s+6,3,s-6,3,s-6,61,s-25,82,-s+25,82,-s+6,61],vg(0,82,tint(col,.30+power*.6),tint(col,.06+power*.31),tint(col,.22)),tint(col,.4),1.5);
  glow(0,0,s*1.5,47,col,.52+power*.37);
  line(-s,0,s,0,col,9);line(-s,-2,s,-2,white,3);
  for(const direction of [-1,1]){
   diamond(direction*(s-24),41,4,6,col);
   line(direction*36,41,direction*(s-35),41,tint(col,.5),1.4)
  }
  diamond(0,0,13,10,ink,white,2);diamond(0,0,7,5,col);
  text('DFJK'[k],0,45,50,number,white,0,3);
  end();
 }
 function note(k,y,hold,simul){
  const col=colors[k],x=positions(k,y),w=span(y)*.425,h=14+5*bound(y/750);
  put(x,y);
  glow(0,0,w*1.44,h*2.1,col,.55);
  const border=simul?gold:ivory;
  poly([-w,0,-w+15,-h+4,w-15,-h+4,w,0,w-15,h-4,-w+15,h-4],vg(-h,h,white,col,col,k===1||k===2?'#a11166':'#0b609b'),border,2.2);
  poly([-w+10,0,-w+19,-h+7,w-19,-h+7,w-10,0],tint(white,.61));
  poly([-w+10,2,-w+25,h-7,w-25,h-7,w-10,2],tint(ink,.19));
  if(hold){
    diamond(0,0,h+6,h+6,ink,white,2);poly([-10,3,0,-7,10,3],null,col,5,false)
  }else if(simul){gem(0,0,h+3,gold);for(const s of [-1,1])diamond(s*(w-30),0,6,6,ivory)}
  else {diamond(0,0,h+.5,h+.5,col,white,2.4);diamond(0,0,h*.5,h*.5,white)}
  end();
 }
 function notes(run,ms,speed){
  const yFor=t=>judgement+(ms-t)*speed*655/1360;
  put(0,0);c.beginPath();c.rect(0,95,W,754);c.clip();
  for(let i=run.cursor;i<run.notes.length;i++){
    const n=run.notes[i];if(n.state===2)continue;
    const y=n.state===1?judgement:yFor(n.ms);if(y<49)break;
    if(y>judgement+54)continue;
    const before=c.globalAlpha;opacity((judgement+54-y)/54);
    const k=n.lane,x=positions(k,y),col=colors[k];
    if(n.endMs){
      const b=yFor(n.endMs),u=positions(k,b),sw=span(y)*.22,ew=span(b)*.22;
      poly([x-sw,y,u-ew,b,u+ew,b,x+sw,y],tint(col,n.state===1?.82:.46),col,2);
      line(u,b,x,y,tint(white,.86),4);
      diamond(u,b,ew,10,col,white,2);
      if(n.state===1){glow(x,judgement,90,80,white,.88);star(x,judgement,28,ivory)}
    }
    note(k,y,n.endMs,n.ms===run.notes[i+1]?.ms||n.ms===run.notes[i-1]?.ms);
    c.globalAlpha=before;
  }
  end();
 }
 function hits(run,low){
   for(const e of pulses){
    const u=bound((run.now-e.at)/390),k=e.lane,col=colors[k],x=positions(k,judgement);
    if(e.grade===3||u>=1)continue;
    put(x,judgement);opacity(1-u);
    glow(0,0,145,74,col,.92);oval(0,0,24+u*107,16+u*35,null,ivory,3.3);
    if(!low)for(let j=0;j<12;j++){
     const p=PI*(.04+random(j+24)*.92),r=(29+Math.sqrt(u)*143)*(.55+random(j)*.59);
     star(r*cos(p),-r*sin(p)+u*u*52,(j%3?6:13)*(1-u*.5),j%2?ivory:col);
    }
    end();
   }
 }
 // Keep each instrument's cue between the lane pairs, behind the chibi actor.
 function concertLights(beatNow,hot,hue,run){
   const half=min(301,W*.169),phase=frac(beatNow),pulse=(1-phase)**3;
   const tone=hot?ivory:hue;
   if(images.id==='august'){
    const radius=half*.94;
    put(X,351,beatNow*PI/32);
    arc(0,0,radius,0,TAU,tint(tone,.57),2.5);
    arc(0,0,radius-26,0,TAU,tint(tone,.3),1.5);
    for(let j=0;j<60;j++){
     put(0,0,j*TAU/60);
     line(0,-radius,0,-radius+(j%5===0?23:9),tint(ivory,.63),j%5===0?4:1.6);end()
    }
    end();
    for(const p of [beatNow/32,beatNow/8]){
     put(X,351,p*TAU);line(0,0,0,-radius*.88,tint(gold,.6),5);diamond(0,-radius*.78,9,16,ivory);end();
    }
   }else if(images.id==='jin'){
    for(const s of [-1,1])for(let i=0;i<7;i++){
     const x=X+s*(half-3-i*11),y=479-48*i;
     const amp=(i+floor(beatNow*2))%3===0?.95:.22;
     glow(x,y,42,35,tone,amp*(.45+.55*pulse));
     line(x-8,y,x+8,y,tint(tone,amp),4);
    }
   }else if(images.id==='ritsu'){
    for(const s of [-1,1])for(let j=0;j<4;j++){
     const x=X+s*half,y=540-94*j-55*phase;
     line(x,y,x-s*127,y-98,tint(tone,.16+pulse*.52),2.5);
     line(x,y+7,x-s*121,y-87,tint(tone,.11+pulse*.18),1);
    }
   }else if(images.id==='noel'){
    for(let j=0;j<4;j++){
     const u=frac((beatNow+j)/4);
     oval(X,612,half*u,45*u,null,tint(tone,.8*(1-u)),2);
    }
    if(run.holds.some(Boolean))for(let i of [-1,1])line(X+i*half*.82,582,X+i*half*.82,173,tint(tone,.5),2);
   }else if(images.id.startsWith('elio')){
    for(const s of [-1,1])for(let j=0;j<11;j++){
     const x=X+s*(half-13*j),height=39+56*(.5+.5*cos(beatNow*PI-s*j*.64));
     const active=(j+floor(beatNow*2))%5===0;
     const col=images.id==='elio-private'?images.color:tone;
     rect(x-5,567-height,10,height,vg(567-height,567,tint(col,active?.79:.33),tint(col,0)));
     if(active)glow(x,567-height,15,36,col,.54);
    }
   }
 }
 // Frame and name sit outside the painted area, even on very wide phones.
 function portrait(cue,low,beatNow){
   const {image,alpha,solo,blend}=cue;
   const {x,y,w,h}=portraitBox(image,W),half=w/2;
   const color=images.color,edge=half+6;
   put(X,0);opacity(alpha);
   if(!low)glow(0,356,w*.98,345,color,.46);
   rect(-edge-3,y-9,w+18,h+18,ink);
   rect(-edge,y-6,w+12,h+12,metal(y-6,y+h+6));
   rect(-half-3,y-3,w+6,h+6,ink);
   if(blend<1)c.drawImage(images.cutins.fever,x-X,y,w,h);
   c.save();opacity(blend);c.drawImage(image,x-X,y,w,h);c.restore();
   for(const sign of [-1,1]){
    put(0,0,0,sign,1);
    const side=edge+9;
    line(side,y+36,side,y+h-36,vg(y,y+h,tint(gold,0),gold,tint(gold,0)),1.8);
    diamond(side,361,7,26,ink,gold,1.8);
    diamond(side,361,4,15,color);
    for(const corner of [y-4,y+h+4]){
     diamond(edge,corner,7,7,ivory,ink,1.2);
     if(!low){
      const phase=sin(beatNow*PI*.5+corner*.03+sign);
      star(edge,corner,10+5*phase,white);
     }
    }
    end();
   }
   // Keep the label clear of both the hands and PERFECT/COMBO.
   const label=images.label,reach=min(W*.17,max(134,label.length*13+34));
   poly([-reach,625,-reach+30,605,reach-30,605,reach,625,reach-30,645,-reach+30,645],ink,gold,1.8);
   for(const s of [-1,1])diamond((reach-21)*s,625,5,8,solo?gold:color);
   text(label,0,625,31,number,ivory,4);
   end();
 }
 function spectrum(time,run,audio,low){
   const cues=state(),beatNow=beat(time),hot=run.fever&&!images.calmEncore,pulse=1-frac(beatNow),soft=time>=cues.soft[0]&&time<cues.soft[1];
   const part=DATA.song.sections?.reduce((last,step)=>step.at<=time?step:last,DATA.song.sections[0]);
   const hue=hot||images.finale?gold:part?({jin:'#ff644c',ritsu:'#c590ff',felix:teal,noel:'#ccf1ff',elio:'#46fdb2'})[part.source]:images.color;
   const power=soft?.3:hot?1:.66;
   const y=338,r=min(275,W*.177);
   if(soft)rect(0,90,W,760,vg(90,850,'#04072ea1','#06103475','#07163b77'));
   if(hot)glow(X,y,550,485,'#ffd457',.23+.10*pulse);
   if(!low){
    for(let side of [-1,1]){
     put(X+side*W*.22,-92,side*(.50+.13*sin(time*.0018)));
     poly([-45,0,38,0,195,920,-135,920],vg(0,920,tint(hue,power*.26),tint(hue,power*.09),tint(hue,0)));end()
    }
    for(let k=0;k<2;k++){
     put(X,y,(time>cues.soft[1]?time*.00049:.000045*time)*(k?1:-1));
     for(let j=0;j<6;j++){
      const th=j*TAU/6,rr=r+16*k,xx=cos(th)*rr,yy=sin(th)*rr;
      arc(0,0,rr,th,th+.79,tint(k?hue:gold,.7),k?1.3:2.3);
      glow(xx,yy,31,31,hue,.49);star(xx,yy,k?8:12,ivory)
     }end()
    }
    for(let side of [1,-1])for(let i=0;i<42;i++){
      let a=-1.11+2.2*i/41;
      const value=audio?audio[Math.floor(1+Math.pow((i+2)/44,2)*93)]/255:0;
      const a1=r+21,b=a1+4+value*value*power*42;
      line(X+side*cos(a)*a1,y+sin(a)*a1,X+side*cos(a)*b,y+sin(a)*b,tint(hue,.48+value*.5),3.5);
    }
    if((time>cues.flourish&&time<cues.flourish+7900)||hot){
      for(let j=0;j<5;j++){
       c.beginPath();c.moveTo(X-410,500+j*9);
       c.bezierCurveTo(X-145,720+30*sin(time*.003)+j*10,X+225,139+47*sin(time*.003)+j*12,X+420,278+j*10);
       fill(null,hg(X-400,X+400,'#ffc46000','#ffecacdb','#f4bf58a1','#ffde7f00'),j===0?2:1);
      }
    }
    dust(time*.001,hot||images.finale?140:65,hot||images.finale,false);
    concertLights(beatNow,hot,hue,run);
   }
   const ry=628;
   glow(X,ry,310,81,hue,.56+pulse*.24);
   oval(X,ry,231,25,'#04091fd9',gold,2.3);oval(X,ry,217,21,null,tint(ivory,.8),1.4);oval(X,ry,197,18,null,hue,2.6);
   oval(X,ry,144,14,'#010317ce');
   const cue=feverPortrait(images,run,time,cues.finish);
   const clip=cue?.alpha||0;
   if(clip<1){
    const m=images.motion.animations;
    let id=hot?'fever':'play',t;
    if(time<0){id=time<-300?'entrance':'idle';t=time+1800}
    else if(time>=cues.finish){
     id=run.full?'full_combo':run.won||run.demo||images.encore?'clear':'game_over';
     t=min(time-cues.finish,m[id].durationMs-1);
    }else if(time-reaction<min(820,m.miss.durationMs)){
     id='miss';t=time-reaction;
    }else if(time-accent<900){
     id='success';t=time-accent;
    }else if(time>=cues.flourish&&time<cues.flourish+m.success.durationMs&&!hot){
     id='success';t=time-cues.flourish;
    }else{
     const meter=soft&&!hot?4:2;
     t=frac(beatNow/(images.id==='august'?4:meter))*m[id].durationMs;
    }
    canvas.dataset.motion=id;
    put(0,0);opacity(1-clip);
    pose(c,images,id,t,X,ry-3,496,W*.379,{
     ms:time,beat:beatNow,cues,accent,reaction,feverStart:run.feverStart,feverEnd:run.feverEnd
    });end();
   }
   if(cue){
    portrait(cue,low,beatNow);
    canvas.dataset.motion='fever';
   }
   if(part){
    const stage=part.source.toUpperCase()+'    /    '+part.tempo+' BPM';
    text(stage,X,108,22,number,ivory,2.1,3);
   }
 }
 function hud(ms,run){
   const hot=run.fever&&!images.calmEncore;
   rect(0,0,W,129,vg(0,129,'#030619','#050921fc','#050921f9','#05092100'));
   line(0,101,W,101,hg(0,W,'#c19558b0','#ffde8af0','#c19558b0'),1.6);
   const art=images.hero;
   if(art.naturalWidth){
    const w=art.naturalWidth;
    c.drawImage(art,0,w*images.faceOffset,w,w,41,16,70,70);
    c.strokeStyle=gold;c.lineWidth=1.8;c.strokeRect(41,16,70,70)
   }
   const title=DATA.song.name;
   text(title,136,36,min(34,(X-W*.152-155)/max(1,title.length*.57)),book,ivory,.2,0,'left');
   const prefix=images.finale?'FINAL / ':images.encore?(run.demo?'AUTO DUET / ':'DUET / '):run.demo?'AUTO / ':'';
   text(prefix+run.level.toUpperCase()+'  ·  '+images.label,136,76,25,number,run.level==='easy'?teal:'#ffaad2',2,0,'left');
   const xe=W-W*.024-105;
   text('SCORE',xe-220,51,26,number,gold,2,0,'right');
   text(String(run.score).padStart(7,'0'),xe,54,57,number,white,2,0,'right');
   const len=min(W*.147,282),color=hot?gold:teal;
   for(const f of [-1,1]){
     put(X,73,0,f,1);
     poly([0,-7,len,-7,len+10,0,len,7,0,7],'#03041a',tint(gold,.94),1.7);
     rect(0,-4,run.gauge*len,8,hg(0,len,ivory,color,color));gem(len+11,0,10,color);
     if(hot)glow(len*.56,0,170,30,gold,.55);
     end();
   }
   if(hot)glow(X,38,147,60,gold,.64);
   text(hot?'FEVER !':'FEVER',X,34,hot?42:34,book,hot?white:ivory,4,3,'center',true);
   gem(X,73,12,hot?gold:teal);
   const remain=bound(ms/DATA.song.duration);
   const a=117,b=W-117,t=a+(b-a)*remain;
   rect(0,842,W,58,vg(842,896,'#03062133','#070c24f0'));
   for(let j=0;j<4;j++){
     const y=866+j*4;
     line(a,y,b,y,'#d4b47066',1.6);line(a,y,t,y,j%2?teal:ivory,1.9);
   }
   gem(t,872,12,teal);glow(t,872,33,18,teal,.41);
   text(timeText(floor(remain*DATA.song.duration/1000)),62,873,25,number,ivory,1);
   text(timeText(floor(DATA.song.duration/1000)),W-62,873,25,number,ivory,1);
 }
 function judge(ms,r,low){
   const last=r.last,age=last?ms-last.at:1e5;
   const space=min(1,W/1530);
   glow(X,721,387,118,'#070b24',.94);
   if(ms<1460&&!last){
     text(ms<0?String(min(3,Math.ceil(-ms/600))):'READY',X,723,ms<0?112:83,book,metal(663,767),6,6);
   }else if(ms>state().finish&&r.total===r.notes.length){
     text(r.demo?'FINALE':r.full?'FULL COMBO':r.won?'YOU WIN':'FINISH',X,700,64*space,book,metal(665,736),1,5,'center',true);
     text(r.maxCombo+'   MAX COMBO',X,781,38,number,ivory,3,4);
   }else{
    if(age<705){
     const color=awards[last.grade];put(X,696,0,space*(1+(low?0:.085*Math.exp(-max(0,age)/67))));opacity((705-age)/170);
     glow(0,0,238,64,color,.34);
     text(names[last.grade],0,0,last.grade===0?67:64,book,vg(-40,34,white,color,color),2,6,'center',true);end()
    }
    if(r.combo>0){
      const w=String(r.combo).length*36;
      text(String(r.combo),X-64,776,78,number,white,1,5);
      text('COMBO',X+w/2+14,781,32,number,gold,3,3);
    }
   }
 }
 function play(ms,run,options,audio,countdown){
   c.clearRect(0,0,W,H);pulses=pulses.filter(p=>ms-p.at<460);
   const calm=!!images.calmEncore,low=options.lite||calm;
   spectrum(ms,run,audio,low);
   lanePlane(ms,run.fever&&!calm);
   for(let k=0;k<4;k++)pad(k,run);
   notes(run,ms,options.speed);hits(run,low);judge(ms,run,low);hud(ms,run);
   if(countdown>0){
     rect(0,0,W,H,'#01051973');glow(X,423,150,156,'#081435',1);
     text(String(Math.ceil(countdown/500)),X,432,155,book,ivory,2,8);
   }
 }
 return {fit,menu,play,flash,clear:()=>{pulses=[];reaction=accent=-9999}};
}
