'use strict';
// Continuous poses for performers whose instruments must stay registered.
// Coordinates are in the first 418px cel of the approved transparent stage atlas.
const instruments=(()=>{
 const {sin,cos,PI,min,max}=Math, tau=2*PI, cache=new WeakMap();
 const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
 const band=(t,start,end,rise,fall=rise)=>smooth((t-start)/rise)*smooth((end-t)/fall);
 const wrap=x=>x-Math.floor(x);
 const config={
  jin:{
   anchor:[218,405],neck:[225,185],tempo:164,
   head:'M98 0H341V179L268 181L264 180L257 176L247 182Q225 192 195 177L177 182H98Z',
   collar:'M209 183L208 173H240L237 188L224 193Z',skin:'#db9775',
   // Follow the lower edges of the brows, enclosing both outer lash tips.
   // The closed-eye cel is 12 pixels further left within its own square.
   blink:[406,0,'M177 130Q184 132 195 132Q210 132 218 139L222 146L217 155L193 155L187 150ZM235 144Q244 133 259 131L280 128L267 150L260 155L239 155Z'],
   variants:[
    [6,231,182,.095,.99,'M91 0H350V165H290L269 169L248 178L231 184L211 179L190 173L180 178L152 170H91Z'],
    [7,205,187,-.1,1,'M80 0H336V179L256 183L243 181L226 183L206 189L178 181L166 177L143 171H80Z'],
    [8,217,180,-.09,.985,'M137 0H342V164L297 174L278 184L253 174L229 182L207 183L176 174L163 166L149 155L126 117L138 71L138 60Z']
   ]
  },
  noel:{
   anchor:[219,406],neck:[221,176],tempo:112,
   head:'M91 0H322V129L287 131L268 155L252 169L232 177L214 180L186 172L155 166H91Z',
   collar:'M207 180L209 164H235V180Z',skin:'#c19583',
   blink:[418,0,'M178 131L214 131V153H181ZM229 129L260 122L258 146L228 148Z'],
   variants:[
    [6,227,176,.04,.98,'M90 0H321V121L286 126L270 153L253 167L228 179L207 174L168 165H90Z'],
    [7,227,178,.16,.99,'M86 0H320V120L284 124L269 155L250 172L226 179L212 178L166 165H86Z'],
    [8,221,174,0,1,'M110 0H319V130L284 135L269 157L247 172L220 176L198 173L168 165H118Z']
   ]
  },
  ritsu:{
   anchor:[215,404],neck:[216,163],tempo:152,
   head:'M90 0H313V154L258 160L249 163L237 161L221 166L202 164L196 162L180 169H90Z',
   collar:'M199 164L204 150H230L233 164L221 165Z',skin:'#47252b',
   blink:[400,0,'M169 115L185 114L207 120L204 137L174 139ZM227 119L257 113L257 137L228 137Z'],
   // Expression cels are registered at the chin; remove their original head tilt.
   variants:[
    [6,222,174,0,.958,'M80 0H313V137L277 154L249 172L233 170L223 176L199 172L177 176H80Z'],
    [7,181,175,-.11,.958,'M60 0H304V137L272 153L232 177L208 172L188 177L154 172L141 168H60Z'],
    [8,194,164,.21,.99,'M38 0H265V125L245 147L219 160L209 159L193 166L168 163L159 162L139 177H38Z']
   ]
  },
  elio:{
   anchor:[226,405],neck:[166,193],tempo:150,
   head:'M31 0H272V188L200 202L186 197L179 193L169 195L146 192L128 198H31Z',
   collar:'M145 193L146 180H179L175 198Z',skin:'#e0aa88',
   blink:[406,3,'M112 141L120 136L143 137L155 147L153 161L125 160ZM178 143L194 137L213 137L207 159L181 159Z'],
   variants:[
    [6,172,192,.16,.991,'M14 0H253V179L190 192L173 194L145 191L120 199H14Z'],
    [7,163,195,.12,.992,'M5 0H252V187L183 195L165 197L137 194L105 200H5Z'],
    [8,159,187,.24,.982,'M0 0H221V130L193 171L165 189L136 189L105 200H0Z']
   ]
  },
  'elio-private':{
   anchor:[219,401],neck:[178,180],tempo:150,
   head:'M46 0H277V158L205 177L196 178L181 183L149 178L123 180H46Z',
   collar:'M148 176L159 166H194L189 185L174 188Z',skin:'#da8d74',
   blink:[398,1,'M123 143L151 134L166 136L161 151L135 158ZM184 132L221 117L211 141L193 144Z'],
   variants:[
    [6,175,177,-.04,.994,'M20 0H270V159L187 179L145 178L133 177L113 187H20Z'],
    [7,155,183,-.01,.998,'M10 0H248V163L181 177L156 185L123 180L104 188H10Z'],
    [8,155,169,.14,.99,'M0 0H220V136L187 165L156 172L130 171L102 186H0Z']
   ]
  }
 };
 function surface(w=418,h=418){
  const a=document.createElement('canvas');a.width=w;a.height=h;return a;
 }
 function path(c,d,fill,outline,width=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p)}
 }
 function within(c,d,paint){
  c.save();c.clip(new Path2D(d));paint();c.restore();
 }
 // Layers are cut once at source resolution and kept only while the atlas is in use.
 function build(id,src){
  const q=config[id], base=surface(),b=base.getContext('2d');
  const cel=(c,n)=>c.drawImage(src,n%3*418,Math.floor(n/3)*418,418,418,0,0,418,418);
  cel(b,0);
  function remove(d,width=2){
   b.save();b.globalCompositeOperation='destination-out';
   path(b,d,'#000','#000',width);b.restore();
  }
  function layer(d,box,paint=c=>cel(c,0)){
   const [x,y,w,h]=box,img=surface(w,h),c=img.getContext('2d');
   c.translate(-x,-y);within(c,d,()=>paint(c));return {img,x,y};
  }
  const heads=[],[nx,ny]=q.neck,[bx,by,eyes]=q.blink;
  const face=[nx-155,ny-215,302,242];
  heads.push(layer(q.head,face),layer(q.head,face,c=>{
   cel(c,0);within(c,eyes,()=>c.drawImage(src,-bx,-by));
  }));
  for(const [n,x,y,a,s,d] of q.variants){
   heads.push(layer('M0 -30H418V234H0Z',face,c=>{
    c.translate(nx,ny);c.rotate(a);c.scale(s,s);c.translate(-x,-y);
    within(c,d,()=>cel(c,n));
   }));
  }
  // In-between for the drummer. Start from the clean closed eyes and
  // reveal the original irises only below the moving lash. Cache once.
  if(id==='jin')heads.push(layer(q.head,face,c=>{
   c.drawImage(heads[1].img,face[0],face[1]);
   within(c,'M183 139Q198 143 218 145L215 154H192ZM242 145Q259 143 273 138L262 154H242Z',()=>cel(c,0));
   path(c,'M180 135Q191 140 210 142Q215 143 219 146Q204 143 194 144Q184 144 180 135ZM238 146Q241 143 247 142Q263 139 275 134Q271 144 260 144Q247 143 238 146Z','#1b0e11');
  }));
  remove(q.head,1.3);
  if(id==='elio')b.clearRect(179,195,14,4);
  path(b,q.collar,q.skin,'#160f19',1.4);
  b.save();b.globalCompositeOperation='destination-over';
  if(id==='elio-private')path(b,'M143 178L163 172L193 172L191 184L165 181Z','#29181b');
  if(id==='elio')path(b,'M138 194L154 190L176 190L178 198L146 197Z','#231319');
  b.restore();
  const parts={base,heads};
  if(id==='jin')drumLayers(parts,b,layer,remove);
  else if(id==='noel')celloLayers(parts,b,layer,remove,cel);
  else if(id==='ritsu')guitarLayers(parts,b,layer,remove);
  else pianoLayers(parts,b,layer,remove,id==='elio-private');
  cache.set(src,parts);return parts;
 }

 // Keep the kit and chair in register, with separate joints for each rebound.
 function drumLayers(p,b,layer,remove){
  const kit='M49 215H125L154 244L153 257L143 266L210 268L221 282L231 268L295 267L287 255L285 245L319 216H394V410H49Z';
  p.rims=layer(kit,[45,210,362,208]);
  p.arms=[];
  for(const [sleeve,hand,side] of [
   ['M139 236L138 216L152 212L154 204L167 201L186 215L186 222L178 238L163 243L153 249L150 245Z',
    'M151 254Q157 236 173 242L178 244L183 250L191 253L188 264L174 268L162 267Z',1],
   ['M259 218L266 210L281 203L290 215L301 228L298 236L286 246L273 241L264 239Z',
    'M257 247L267 240Q280 237 289 253L286 264L280 268L266 266L253 258Z',-1]]){
   const left=side===1,sx=left?135:250;
   const stick=left?'M178 247L201 217L208 224L186 255Z':'M253 254L233 225L240 218L265 246Z';
   const arm=layer(sleeve,[sx,198,62,70]);
   const fist=layer(hand,[sx,235,62,38]);
   p.arms.push({arm,fist,side});
   remove(sleeve);remove(hand);remove(stick);
  }
  remove('M138 241L155 238L171 224L185 235L195 258L184 267H142ZM247 253L264 221L288 241L299 250L299 267H258Z');
  b.save();b.globalCompositeOperation='destination-over';
  path(b,'M191 211L255 211L265 238L257 267L183 267L178 247Z','#231b21');
  path(b,'M187 254H264V266H187Z','#110d12');
  path(b,'M164 212L174 201L189 210L179 238L170 244L151 233Z','#24191c','#100a0d',2);
  path(b,'M259 214L271 201L283 214L291 237L265 244Z','#24191c','#100a0d',2);
  b.restore();
  path(b,'M196 226L188 250M252 227L259 250',null,'#a12623',2);
  const stick=surface(60,14),a=stick.getContext('2d');
  const g=a.createLinearGradient(0,2,0,12);
  g.addColorStop(0,'#ad6632');g.addColorStop(.34,'#fff5c9');g.addColorStop(.75,'#f4ce8a');g.addColorStop(1,'#925434');
  path(a,'M2 3L49 4Q55 1 57 7Q55 13 49 10L2 11Z',g,'#0c0509',2.4);
  p.stick=stick;
 }
 function drums(c,p,s){
  const {beat,drive,heat,miss,flourish}=s;
  for(const {side,arm,fist} of p.arms){
   const left=side===1;
   // Two-handed fill before the downbeat. Both speeds meet at the bar line.
   const bar=wrap(beat/4)*4, roll=band(bar,2.45,4,.34,.16)*(.26+.74*heat);
   const rebound=d=>d<.54?smooth(d/.54):smooth((1-d)/.46);
   const d=wrap(beat+(left?0:.5)),fast=wrap(beat*2+(left?0:.5));
   const rise=rebound(d)*(1-roll)+rebound(fast)*roll;
   const accent=left?band(bar,2.94,3.98,.38,.27):band(bar,.10,1.18,.4,.42);
   const lift=(rise*(.92+.15*heat+.22*accent)*drive+.4*flourish)*(1-.6*miss);
   const elbow=left?176:269,wrist=left?169:276;
   const a=side*(.28*lift-.08*drive);
   const [dx,dy]=turn(c,arm,elbow,218,side*lift*2,-9*lift,a,wrist,251);
   const contact=drive*(1-smooth(lift/.85));
   const angle=-.81+.14*drive-.82*lift+1.33*contact-.18*flourish;
   c.save();c.translate(wrist+dx,251+dy);c.rotate(a);
   path(c,'M-16 5Q-25 -1 -16 -18Q0 -27 15 -14L16 0Z','#2a2025','#110a11',2);
   path(c,'M-13 -2Q-10 -15 0 -12Q15 -10 12 3Z','#f7c0a7','#11080c',2);
   c.restore();
   c.save();c.translate(wrist+dx,251+dy);c.scale(side,1);c.rotate(angle);
   c.drawImage(p.stick,0,-7,53-24*contact,14);c.restore();
   turn(c,fist,wrist,251,dx,dy,side*(angle+.81)*.59);
  }
  c.drawImage(p.rims.img,p.rims.x,p.rims.y);
 }
 // Cello: leave bridge, neck, endpin and feet planted. The hand carries the bow.
 function celloLayers(p,b,layer,remove,cel){
  const bow='M137 260L141 256L149 257L151 269L138 267ZM169 258L290 257L299 265L297 269H169Z';
  const hand='M142 255Q146 238 162 240Q181 243 177 265Q176 275 155 271L144 269Z';
  const scroll='M251 185L265 154L278 149L284 127L306 125L315 169L284 175L273 195Z';
  p.scroll=layer(scroll,[246,120,72,80]);
  p.bow=layer(bow,[134,252,167,22]);p.bowing=layer(hand,[138,236,46,42]);
  // The raised-bow drawing exposes the entire bridge and the coat under the arm.
  // Register that clean plate to the endpin, leaving the hand and bow independent.
  remove('M110 233L140 220L157 209L182 194L188 220L181 244L199 262L150 300H100Z',0);
  b.clearRect(90,248,231,170);
  within(b,'M76 248H321V418H80ZM183 212L245 226L245 256L153 256L179 230Z',()=>cel(b,8));
  b.clearRect(135,254,22,13);
  remove("M128 225L185 209L185 221L177 240L149 251H128Z",0);
  path(b,'M207 176L208 167H235V176L224 180Z','#352f49');
 }
 function cello(c,p,s){
  const {beat,drive,heat,flourish,miss}=s;
  // Position the stroke on the strings, extending the arm before the wrist turns.
  // A full bow takes two beats. Return in shorter strokes in the fast section.
  const pulse=beat*PI/2, long=cos(pulse-.19*sin(2*pulse));
  const short=cos(2*pulse-.12*sin(4*pulse));
  const swing=long+(short-long)*(.09+.85*heat);
  const out=(.51+.48*swing)*drive*(1+.13*heat);
  const dx=-44*out-6*flourish,dy=-13*out-7*flourish+2*miss;
  const angle=.13*out+.031*drive*sin(pulse)+.084*flourish;
  // The bent elbow drops under the shoulder and opens on the outward stroke.
  const x=159+dx,y=256+dy,ex=x-9+30*out,ey=y-21+5*out;
  const g=c.createLinearGradient(163,200,185,230);
  g.addColorStop(0,'#edeaf8');g.addColorStop(.47,'#b6b7d4');g.addColorStop(1,'#6b7091');
  c.save();c.lineJoin='round';
  c.beginPath();c.moveTo(182,190);
  c.bezierCurveTo(170,196,ex+11,ey-21,ex-1,ey-17);
  c.bezierCurveTo(ex-22,ey-12,x-26,y-1,x-14,y+5);
  c.quadraticCurveTo(x+5,y+10,x+14,y-6);
  c.lineTo(ex+15,ey+12);c.lineTo(185,215);
  c.fillStyle=g;c.fill();c.strokeStyle='#130f20';c.lineWidth=3;c.stroke();
  c.beginPath();c.moveTo(ex-7,ey-12);c.lineTo(ex+11,ey-6);c.lineTo(ex+2,ey-15);
  c.lineTo(179,198);c.strokeStyle='#e6e5fb';c.lineWidth=2;c.stroke();c.restore();
  c.save();c.translate(x,y);c.rotate(.36*out);
  path(c,'M-18 1Q-25 -13 -14 -21Q0 -32 17 -15L17 -3L10 -1Z','#b4b7d6','#181222',2.4);
  path(c,'M-17 2Q-14 -20 0 -19Q15 -19 18 -4L13 3Z','#37334b','#16111d',2);
  path(c,'M-19 -11L-16 -15L-13 -12L-16 -7Z','#eee1dc','#37334b',1.7);
  c.restore();
  turn(c,p.bow,159,256,dx,dy,angle);
  turn(c,p.bowing,159,256,dx,dy,.24*out+.033*sin(pulse)*drive);
 }

 function guitarLayers(p,b,layer,remove){
  // The pick pivots inside the cuff. The fretting fingers remain on the neck.
  const sleeve='M130 227Q145 192 168 206Q187 211 183 228L186 237Q171 243 169 255L156 258L134 241Z';
  const pick='M162 248Q162 240 174 234L180 233L184 235Q197 233 206 243Q211 248 204 258L191 269Q183 272 172 261Z';
  const grip='M263 210Q263 206 268 204L276 195Q283 186 289 193Q309 202 294 226L284 236L278 235L269 230L267 219Z';
  const cuff='M255 227L267 218L286 209L299 217Q306 238 283 248L262 247L253 240Z';
  p.sleeve=layer(sleeve,[127,192,64,70]);
  p.pick=layer(pick,[158,228,61,50]);
  p.grip=layer(grip,[260,184,49,58]);
  p.cuff=layer(cuff,[250,202,60,52]);
  remove(sleeve);remove(pick);remove(grip);remove(cuff);
  b.clearRect(299,205,7,13);
  b.save();b.globalCompositeOperation='destination-over';
  path(b,'M147 229L151 207L161 197L178 185L192 195L192 254L155 258Z','#291f34','#100b17',2);
  path(b,'M248 218L283 201L293 228L270 240L252 238Z','#211628');
  b.restore();
  // Restore the small parts of the jacket and guitar previously behind the arms.
  path(b,'M151 210Q156 200 174 200L184 210L181 236L163 248L146 227Z','#2e253a');
  path(b,'M149 253L169 235L180 236L196 237L209 222L220 243L202 268L173 276Z','#221b2c');
  path(b,'M150 253L170 236L196 237L207 224',null,'#100c17',2.3);
  path(b,'M150 255L170 238L194 239',null,'#75617a',1.9);
  path(b,'M250 231L260 214L282 218L280 237L266 242L253 239Z','#1e152a','#0c0611',2);
  path(b,'M187 256L209 244L216 257L198 272Z','#e4dce6');
  const neck='M180 268L296 181L307 194L188 283Z';
  // Limit paint to the covered frets and pickups. Keep the original headstock.
  within(b,'M167 233H228V285H180ZM249 182H299V232H249Z',()=>{
   path(b,neck,'#332834','#0e0912',2.5);
   within(b,neck,()=>{
    for(let f=0;f<17;f++){
     const x=192+f*7.35,y=256.2-5.34*f;
     path(b,'M'+x+' '+y+'l12 16',null,'#d6c4bb',1.2);
    }
    for(let i=0;i<6;i++)path(b,'M175 '+(273+i*3.18)+'l134 -100',null,'#e5dcda',.73);
   });
  });
 }

 function pianoLayers(p,b,layer,remove,alt){
  // Separate cuffs, wrists and fingers from the fixed keyboard and bench.
  const near=alt?'M115 253Q133 224 154 235Q160 240 166 244L165 263L151 273Q127 269 115 260Z':
   'M125 265Q137 243 155 251L169 255Q180 254 184 258L179 274L176 286Q153 286 129 273Z';
  const hand=alt?'M146 269Q148 250 162 245Q178 251 194 250L215 241Q226 237 236 245L243 258L241 264L233 269L215 265L196 271L170 269Z':
   'M168 281Q170 264 178 260Q203 255 211 265L217 279L211 286L201 286L193 280Q179 284 168 281Z';
  const far=alt?'M192 245Q193 228 206 221Q219 214 229 229L211 245L195 251Z':
   'M184 257L190 241Q198 245 213 240L223 243L213 261L201 260Z';
  const fingers=alt?'M208 246Q206 235 216 228L223 228Q235 233 254 230L265 232L275 242L272 254L264 258L257 256L247 246L239 247Q231 237 217 242Z':
   'M207 260Q207 249 214 245Q229 238 241 245L247 256L244 266L236 265L233 266L214 266Z';
  p.near=layer(near,[110,220,80,72]);
  p.hand=layer(hand,[140,233,112,60]);
  p.far=layer(far,[181,210,58,55]);p.fingers=layer(fingers,[202,220,80,52]);
  for(const m of [near,hand,far,fingers])remove(m,1.65);
  b.save();b.globalCompositeOperation='destination-over';
  if(alt){
   path(b,'M112 249L123 217L190 229L208 220L222 237L252 224L281 227L281 268L260 276L143 277L112 262Z','#161419','#0e0a11',2);
  }else{
   path(b,'M120 242L159 237L200 246L207 253L207 292L163 288L127 279L120 269Z','#192017','#100c10',2);
   path(b,'M148 272L211 263L214 292L161 288L137 283Z','#160f10');
   path(b,'M202 255L222 264L211 274L205 282L202 282Z','#140e11');
  }
  b.restore();
  if(alt){
   path(b,'M116 249L124 242L149 228L167 244L191 248Q192 237 199 229L211 219L214 235L195 260L150 270L135 265Z','#1b1a19');
   path(b,'M119 252Q143 225 154 237L164 257L135 267Z','#2a342b');
   path(b,'M168 267L211 244L237 252L243 277L198 272Z','#1c1718');
   path(b,'M220 257L232 230L266 234L276 252L242 264Z','#150e12');
   // Ivory front edge and the alternating black keys in perspective.
   within(b,'M193 260L229 239L272 251L261 275Z',()=>{
    path(b,'M189 262L221 239L281 251L251 275Z','#eee6e3','#181118',1.2);
    path(b,'M190 259L261 276L261 283L193 268Z','#ad9f9b');
    for(let n=0;n<12;n++){
     const x=188+n*6.1,y=259+(x-188)*.238;
     path(b,'M'+x+' '+(y+7)+'v-7l30 -16',null,'#948887',.85);
     if(n%7!==3&&n%7!==6){
      path(b,'M'+(x+9)+' '+(y-4.8)+'l23 -12.5',null,'#1d1519',4.4);
      path(b,'M'+(x+10)+' '+(y-5.9)+'l23 -12.5',null,'#6c605d',1.3);
     }
    }
   });
  }else{
   path(b,'M128 256L147 240L174 254L192 240L202 248L200 259L180 275L161 282L131 271Z','#192018');
   path(b,'M129 253Q146 244 161 263L150 275L127 266Z','#2f392b');
   path(b,'M167 271L197 257L206 262L204 291L174 284L163 278Z','#161110');
   path(b,'M205 292L245 251L261 251L222 292Z','#f7f2f0');
   path(b,'M204 293L245 251',null,'#0d0a12',2.4);
   for(let n=0;n<10;n++){
    const y=253+n*4.13,x=498-y;
    path(b,'M'+x+' '+y+'h21',null,'#968f91',.91);
   }
  }
 }

 // Move rigid parts about a joint. Return the child joint in the parent's new pose.
 function turn(c,part,x,y,dx,dy,a,u=x,v=y){
  c.save();c.translate(x+dx,y+dy);c.rotate(a);
  c.drawImage(part.img,part.x-x,part.y-y);c.restore();
  return [dx+(u-x)*(cos(a)-1)-(v-y)*sin(a),dy+(v-y)*(cos(a)-1)+(u-x)*sin(a)];
 }
 function piano(c,p,s,alt){
  const {beat,drive,heat,flourish,miss}=s;
  const phase=beat*tau, span=phase/4;
  // Left hand carries the downbeat, right hand answers and adds a grace note.
  // Faster attack, longer release. Horizontal travel also follows the slope of the keys.
  const stroke=t=>{const x=t-.28*(1-cos(t));return (1-cos(x))/2};
  // Formal: even articulation and a clipped grace note. Private: one hand
  // lingers while the other enters late and sweeps back to the low keys.
  const delay=alt?.71+.5*sin(span-.36):0;
  const near=stroke(phase-delay);
  const far=alt?stroke(phase+PI+.74*cos(span)):stroke(phase+PI+.16*sin(span));
  const grace=(alt?.16:.29)*stroke(phase*2)*heat;
  const rest=1-drive, lift=rest*3+flourish*2+miss*2;
  const l=(7+2*heat)*near*drive+lift;
  const r=(6+2*heat)*(far+grace)*drive+lift+flourish*3;
  const stride=drive*(alt?1.24:.88);
  const left=(sin(span-.45)*5+sin(2*span)*1.6)*stride;
  const right=(cos(span+(alt?-.39:.95))*5+sin(2*span+.4)*1.5)*stride;
  if(alt){
   const a=(.27*right-.51*r)/28;
   const [ex,ey]=turn(c,p.far,199,241,.58*right,-.13*r,a,217,236);
   turn(c,p.fingers,217,236,ex,ey,-.015-.011*r+.003*right);
   const b=(.19*left-.37*l)/35;
   const [dx,dy]=turn(c,p.near,128,250,.78*left,-.23*l,b,155,258);
   turn(c,p.hand,155,258,dx,dy,-.039-.0065*l+.0017*left);
  }else{
   const a=(-.40*right-.36*r)/24;
   const [ex,ey]=turn(c,p.far,189,250,.70*right,-.14*r,a,212,254);
   turn(c,p.fingers,212,254,ex,ey,.054-.016*r-.009*right);
   const b=(-.38*left-.40*l)/40;
   const [dx,dy]=turn(c,p.near,135,264,3.5+.7*left,-.10*l,b,174,270);
   turn(c,p.hand,174,270,dx,dy,.042-.015*l-.011*left);
  }
 }
 function guitar(c,p,s){
  const {beat,drive,heat,flourish,miss}=s;
  const phase=beat*tau;
  // Small fret changes are held between notes. The arm leads, the hand follows.
  const fret=[-1,-.82,.38,1,-1],u=wrap(beat/4)*4,k=Math.floor(u);
  const mute=band(u,1.04,1.94,.14,.20)*(1-heat);
  const slide=k===3?smooth(u-k):smooth((u-k-.66)/.34);
  const reach=(fret[k]+(fret[k+1]-fret[k])*slide)*(6.5+heat*1.3)*drive;
  const press=.048*drive*sin(phase-.48);
  turn(c,p.cuff,260,234,reach*.48,-.3*reach,-.008*reach);
  turn(c,p.grip,280,220,reach*.79,-reach*.57,press);
  // Strumming crosses the strings, with a small delayed wrist flick on the upstroke.
  const swing=phase+.24*cos(phase);
  const stroke=drive*(1-.70*mute)*(1+.18*heat)*(.86+.14*cos(phase*.5));
  const arm=stroke*sin(swing+.19)-.50*miss-.74*flourish;
  const wrist=stroke*sin(swing-.22)-.55*miss-.74*flourish;
  const [dx,dy]=turn(c,p.sleeve,149,224,2+6.4*arm,3+1.9*arm,.132*arm,173,243);
  turn(c,p.pick,173,243,dx,dy,.165*arm+.185*wrist);
 }
 // During a performance all envelopes share one continuous audio and beat clock.
 // Never restart the stroke when the score changes, a combo pops or the clip loops.
 function motion(id,action,t,len,clock){
  const playing=action==='play'||action==='fever';
  let beat,drive,heat,flourish=0,miss=0,bow=0,rest=0,shut=false,face=0;
  if(clock){
   const {ms,cues,feverStart,feverEnd,accent,reaction}=clock;
   beat=clock.beat;
   const soft=band(ms,cues.soft[0],cues.soft[1],390);
   heat=band(ms,feverStart,feverEnd,240);
   // The recovery stays on the audio clock and never changes a judgement.
   const response={jin:510,ritsu:670,noel:820,elio:590,'elio-private':760}[id];
   miss=band(ms,reaction,reaction+response,id==='noel'?204:102,203);
   flourish=max(band(ms,accent,accent+900,190,245),band(ms,cues.flourish,cues.flourish+1280,220,285)*(1-heat))*(1-miss);
   rest=smooth((ms-cues.finish)/430);
   drive=smooth((ms+400)/450)*(1-rest)*(1-soft*.29*(1-heat))*(1-miss*.70);
   bow=band(ms,-1780,-320,570,690);
   if(action==='game_over')miss=rest;
   if(action==='clear'||action==='full_combo')flourish=rest*(action==='full_combo'?1:.73);
   shut=wrap((ms+315)/3420)<.032||bow>.74;
  }else{
   const u=wrap(t/len);
   beat=u*4;heat=action==='fever'?1:0;
   const accent=band(u,.03,.98,.25,.32);
   if(['select','entrance','success','full_combo','clear'].includes(action))flourish=accent;
   if(action==='miss'||action==='game_over')miss=accent;
   if(action==='long_idle'||action==='entrance'||action==='game_over')bow=accent;
   drive=playing?1:action==='idle'||action==='long_idle'||action==='select'?0:
    band(u,0,1,.16,.23)*(1-.72*miss)*(action==='full_combo'?1:.76);
   shut=action==='long_idle'?band(u,.24,.68,.07)>.4:band(u,.64,.64+120/len,.012)>.1;
  }
  const v=beat*tau, arc=v/4, strength=drive*(1+.32*heat);
  const bar=wrap(beat/4)*4;
  let pitch=0,dx=0,dy=0;
  // These are rotations about the illustrated neck and small translations
  // inside its collar. Never move a whole drum kit, endpin or keyboard.
  if(id==='jin'){
   const snap=cos(v-.74)*.42+cos(v/2-.54)*.58;
   pitch=.049*snap*strength-.039*miss-.080*flourish+.023*sin(arc);
   dy=3.6*snap*strength+2.4*bow-2.5*flourish-2*miss+1.1*sin(arc);
   dx=2.9*sin(v/2-.3)*strength+2*miss;
   if(heat>.72&&bar>3.04)face=4;
  }else if(id==='ritsu'){
   const check=band(bar,.06,2.84,.6,.32),up=band(bar,2.51,3.98,.4,.31);
   pitch=(.044*check-.053*up+.012*sin(v))*strength+.016*sin(arc)+.083*miss-.048*flourish;
   dx=3.1*check*drive-1.2*up-1.9*miss; dy=(2.1*check-2.3*up)*drive+1.5*cos(arc)+2.6*miss;
   if(check>.68&&heat>.45)face=1;
  }else if(id==='noel'){
   pitch=.036*sin(arc-.54)*strength+.016*sin(arc)+.040*miss-.021*flourish;
   dx=-2.6*sin(arc)*drive; dy=1.9*cos(arc-.22)+1.5*miss-.76*flourish;
   if(bar>1.28&&bar<2.26&&heat<.4)face=1;
  }else if(id==='elio'){
   const cue=cos(v/2-.33),incline=band(bar,1.80,3.59,.68,.32);
   pitch=.020*cue*strength+.012*sin(arc)+.032*incline+.053*miss-.049*flourish;
   dx=.93*sin(arc)*drive;dy=1.4*cue*strength+1.3*incline+.71*sin(arc)+1.8*miss;
  }else{
   pitch=.073*sin(arc-.35)*strength+.021*cos(v/2)+.026*sin(arc)-.039*miss-.077*flourish;
   dx=3.2*cos(arc-.28)*drive+1.3*sin(arc);dy=2.3*sin(v/2-.74)*strength+1.55*cos(arc)-1.65*miss;
   if(heat>.68&&bar<1.02)face=4;
  }
  pitch+=.063*bow;dy+=1.9*bow;
  if(miss>.29){
   const age=clock?clock.ms-clock.reaction:wrap(t/len)*len;
   if(id==='jin')face=age<225?2:4;
   if(id==='ritsu')face=3;
   if(id==='noel')face=age<200?2:1;
   if(id==='elio')face=age<313?2:3;
   if(id==='elio-private')face=age<155?2:4;
  }else if(flourish>.56)face=id==='noel'?1:4;
  else if(id==='jin'&&bow<=.74){
   const age=clock?wrap((clock.ms+315)/3420)*3420:(wrap(t/len)-.64)*len;
   if(age>=0&&age<154)face=age<38||age>=108?5:1;
  }else if(shut)face=1;
  return {drive,heat,beat,flourish,miss,face,pitch,dy,dx};
 }
 function duration(id,key,anim){
  return config[id]&&(key==='play'||key==='fever')?
   Math.round(24000/config[id].tempo)*10:anim.durationMs;
 }
 function draw(c,images,key,t,x,y,scale,clock){
  const {id,motion:cfg}=images,q=config[id];
  if(cfg.animations[key]?.dedicated && !clock)return false;
  if(!q||typeof Path2D==='undefined')return false;
  const img=images.sheets[cfg.instrumentSheet||cfg.animations.idle.image];
  if(!img?.naturalWidth)return false;
  const p=cache.get(img)||build(id,img);
  const s=motion(id,key,t,duration(id,key,cfg.animations[key]),clock);
  c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-q.anchor[0],-q.anchor[1]);
  c.drawImage(p.base,0,0);
  if(id==='jin')drums(c,p,s);
  else if(id==='noel')cello(c,p,s);
  else if(id==='ritsu')guitar(c,p,s);else piano(c,p,s,id==='elio-private');
  turn(c,p.heads[s.face],...q.neck,s.dx,s.dy,s.pitch);
  if(p.scroll)c.drawImage(p.scroll.img,p.scroll.x,p.scroll.y);
  c.restore();return true;
 }
 return {draw,duration,has:id=>!!config[id]};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=instruments;

