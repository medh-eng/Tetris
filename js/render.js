/* PRISMFALL drawing: gem sprites, the well, side panels, HUD, sky and particle effects, layout. */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(h,w,k)=>{const a=hex(h);return`rgb(${a.map(v=>Math.round(v+(w-v)*k)).join(',')})`};
let SPR=[],SPRG=[],SPRN=[],SPRU=[],dpr=1;
const mixh=(h,w,k)=>'#'+hex(h).map(v=>Math.round(v+(w-v)*k).toString(16).padStart(2,'0')).join('');
const rgba=(h,a)=>`rgba(${hex(h).join(',')},${a})`;
/* One block sprite. style comes from the equipped skin (core.js SKINS) and paints the block and its gem mark.
   mark: 1 gem, 2 nova star, 3 pulsar ring. cut: shard pieces get an extra facet pattern.
   Nova, pulsar and shard marks are gameplay signals, so they look the same in every skin. */
function sprite(col,s,mark,cut,style='crystal',idx=0){const c=document.createElement('canvas');c.width=c.height=Math.ceil(s*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);
 (PAINT[style]||PAINT.crystal)(x,col,s,mark===1,idx);const m=s/2,b=s*.22;
 if(cut){x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=Math.max(1,s*.045);x.beginPath();x.moveTo(m,b);x.lineTo(s-b,m);x.lineTo(m,s-b);x.lineTo(b,m);x.closePath();x.stroke();
  x.strokeStyle='rgba(255,255,255,.25)';x.beginPath();x.moveTo(b,b);x.lineTo(s-b,s-b);x.moveTo(s-b,b);x.lineTo(b,s-b);x.stroke()}
 if(mark===2){const R=s*.36,r2=s*.1;x.fillStyle='#fff';x.shadowColor='#fff';x.shadowBlur=s*.45;x.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?r2:R;x.lineTo(m+Math.cos(a)*rr,m+Math.sin(a)*rr)}x.closePath();x.fill();x.shadowBlur=0}
 if(mark===3){x.fillStyle='rgba(10,8,30,.55)';x.beginPath();x.arc(m,m,s*.3,0,6.28);x.fill();
  x.strokeStyle='#fff';x.shadowColor='#ff4fb8';x.shadowBlur=s*.35;x.lineWidth=Math.max(1.2,s*.07);x.beginPath();x.arc(m,m,s*.3,0,6.28);x.stroke();x.shadowBlur=0}
 return c}
const poly=(x,pts,f)=>{x.beginPath();pts.forEach(([a,c],i)=>i?x.lineTo(a,c):x.moveTo(a,c));x.closePath();x.fillStyle=f;x.fill()};
const diamond=(x,m,q,f)=>poly(x,[[m,m-q],[m+q*.8,m],[m,m+q],[m-q*.8,m]],f);
const PAINT={
 /* faceted cut jewel (the original look) */
 crystal(x,col,s,gem){const p=Math.max(1,s*.05),r=s*.16,b=s*.22;x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  let g=x.createLinearGradient(0,0,s,s);g.addColorStop(0,mix(col,255,.45));g.addColorStop(.5,col);g.addColorStop(1,mix(col,0,.45));x.fillStyle=g;x.fillRect(0,0,s,s);
  poly(x,[[0,0],[s,0],[s-b,b],[b,b]],'rgba(255,255,255,.42)');poly(x,[[0,0],[b,b],[b,s-b],[0,s]],'rgba(255,255,255,.2)');
  poly(x,[[s,0],[s,s],[s-b,s-b],[s-b,b]],'rgba(0,0,0,.2)');poly(x,[[0,s],[b,s-b],[s-b,s-b],[s,s]],'rgba(0,0,0,.34)');
  g=x.createLinearGradient(b,b,s-b,s-b);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(.6,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(b,b,s-2*b,s-2*b);
  x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=Math.max(1,s*.04);x.beginPath();x.moveTo(b*.6,b*1.5);x.lineTo(b*1.5,b*.6);x.stroke();
  if(gem){const m=s/2,q=s*.2;x.shadowColor='#fff';x.shadowBlur=s*.3;diamond(x,m,q,'#fff');x.shadowBlur=0;diamond(x,m,q*.45,col)}
  x.restore();x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=1;x.beginPath();x.roundRect(p+.5,p+.5,s-2*p-1,s-2*p-1,r);x.stroke()},
 /* Christmas: frosted tile with a snow cap and a snowflake; gem = a glowing gold star */
 xmas(x,col,s,gem){const p=Math.max(1,s*.05),r=s*.16,m=s/2;x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  let g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,mix(col,255,.3));g.addColorStop(.6,col);g.addColorStop(1,mix(col,0,.4));x.fillStyle=g;x.fillRect(0,0,s,s);
  x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.moveTo(0,0);x.lineTo(s,0);x.lineTo(s,s*.16);
  for(let i=4;i>=0;i--){const cx=i*s/4;x.quadraticCurveTo(cx+s/8,s*(i%2?.3:.2),cx,s*.17)}x.closePath();x.fill();
  if(!gem){x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=Math.max(.8,s*.045);x.lineCap='round';x.beginPath();const R=s*.2,cy=m+s*.07;
   for(let i=0;i<6;i++){const a=i*Math.PI/3,ex=m+Math.cos(a)*R,ey=cy+Math.sin(a)*R;x.moveTo(m,cy);x.lineTo(ex,ey);
    const t=.62,bx=m+Math.cos(a)*R*t,by=cy+Math.sin(a)*R*t,k=R*.28;x.moveTo(bx,by);x.lineTo(bx+Math.cos(a+.8)*k,by+Math.sin(a+.8)*k);x.moveTo(bx,by);x.lineTo(bx+Math.cos(a-.8)*k,by+Math.sin(a-.8)*k)}x.stroke()}
  if(gem){const q=s*.27,cy=m+s*.06,pts=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?q*.42:q;pts.push([m+Math.cos(a)*rr,cy+Math.sin(a)*rr])}
   x.shadowColor='#ffd84a';x.shadowBlur=s*.4;poly(x,pts,'#ffd84a');x.shadowBlur=0;diamond(x,m,q*.22,'#fff8d0')}
  x.restore();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=Math.max(1,s*.04);x.beginPath();x.roundRect(p+.5,p+.5,s-2*p-1,s-2*p-1,r);x.stroke()},
 /* New Year: midnight tile with a firework burst and confetti, gold rim; gem = a gold coin */
 newyear(x,col,s,gem,idx){const p=Math.max(1,s*.05),r=s*.14,m=s/2,rnd=PF.seeded(idx*53+11);x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  let g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,mix(col,0,.78));g.addColorStop(1,mix(col,0,.35));x.fillStyle=g;x.fillRect(0,0,s,s);
  g=x.createRadialGradient(m,m,0,m,m,s*.45);g.addColorStop(0,rgba(col,.55));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,s,s);
  if(!gem){x.strokeStyle=mix(col,255,.45);x.fillStyle=mix(col,255,.7);x.lineWidth=Math.max(.7,s*.035);x.lineCap='round';
   for(let i=0;i<12;i++){const a=i*Math.PI/6+.2,r1=s*.1,r2=s*(i%2?.27:.34);x.beginPath();x.moveTo(m+Math.cos(a)*r1,m+Math.sin(a)*r1);x.lineTo(m+Math.cos(a)*r2,m+Math.sin(a)*r2);x.stroke();
    x.beginPath();x.arc(m+Math.cos(a)*(r2+s*.05),m+Math.sin(a)*(r2+s*.05),Math.max(.6,s*.025),0,6.29);x.fill()}
   x.fillStyle='#fff';x.beginPath();x.arc(m,m,Math.max(.8,s*.05),0,6.29);x.fill()}
  for(let i=0;i<4;i++){x.fillStyle=i%2?'#ffd700':'#fff';x.globalAlpha=.8;x.fillRect(rnd()*s,rnd()*s*.9,Math.max(.8,s*.05),Math.max(.6,s*.03))}x.globalAlpha=1;
  if(gem){const q=s*.25;x.shadowColor='#ffd700';x.shadowBlur=s*.35;x.fillStyle='#b8860b';x.beginPath();x.arc(m,m,q,0,6.29);x.fill();x.shadowBlur=0;
   g=x.createRadialGradient(m-q*.3,m-q*.35,q*.05,m,m,q*.85);g.addColorStop(0,'#fffbe0');g.addColorStop(.45,'#ffd700');g.addColorStop(1,'#d4a017');x.fillStyle=g;x.beginPath();x.arc(m,m,q*.82,0,6.29);x.fill();
   x.fillStyle='rgba(140,90,0,.55)';x.font=`700 ${Math.round(q)}px Outfit,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('★',m,m+q*.05)}
  x.restore();x.strokeStyle='#ffd700';x.lineWidth=Math.max(1,s*.05);x.beginPath();x.roundRect(p+x.lineWidth/2,p+x.lineWidth/2,s-2*p-x.lineWidth,s-2*p-x.lineWidth,r);x.stroke()},
 /* dark glass tile with a glowing tube outline */
 neon(x,col,s,gem){const lw=Math.max(1.5,s*.09),p=s*.07+lw/2,r=s*.2,box=()=>{x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r)};
  box();x.fillStyle=mix(col,0,.84);x.fill();
  let g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s*.5);g.addColorStop(0,rgba(col,.38));g.addColorStop(1,rgba(col,0));x.fillStyle=g;box();x.fill();
  x.shadowColor=col;x.shadowBlur=s*.32;x.strokeStyle=col;x.lineWidth=lw;box();x.stroke();x.shadowBlur=0;
  x.strokeStyle=mix(col,255,.75);x.lineWidth=Math.max(.8,s*.03);box();x.stroke();
  if(gem){const m=s/2,q=s*.19;x.shadowColor='#fff';x.shadowBlur=s*.35;x.strokeStyle='#fff';x.lineWidth=Math.max(1,s*.06);
   x.beginPath();x.moveTo(m,m-q);x.lineTo(m+q*.8,m);x.lineTo(m,m+q);x.lineTo(m-q*.8,m);x.closePath();x.stroke();x.shadowBlur=0;diamond(x,m,q*.4,'#fff')}},
 /* polished veined stone with a gold rim */
 marble(x,col,s,gem,idx){const p=Math.max(1,s*.05),r=s*.12,rnd=PF.seeded(idx*977+13);x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  let g=x.createLinearGradient(0,0,s*.4,s);g.addColorStop(0,mix(col,255,.68));g.addColorStop(.55,mix(col,255,.38));g.addColorStop(1,mix(col,0,.12));x.fillStyle=g;x.fillRect(0,0,s,s);
  const vein=(w,st)=>{x.strokeStyle=st;x.lineWidth=w;x.beginPath();const y0=rnd()*s;x.moveTo(-2,y0);x.bezierCurveTo(s*.3,y0+(rnd()-.5)*s,s*.7,rnd()*s,s+2,rnd()*s);x.stroke()};
  for(let i=0;i<3;i++)vein(Math.max(.8,s*(.02+rnd()*.03)),rgba(mixh(col,0,.45),.42));
  for(let i=0;i<2;i++)vein(Math.max(.6,s*.018),'rgba(255,255,255,.55)');
  g=x.createLinearGradient(0,0,s*.6,s*.6);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(.5,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s);
  if(gem){const m=s/2,q=s*.19;x.fillStyle='#f3d27a';x.beginPath();x.arc(m,m,q*1.15,0,6.29);x.fill();
   g=x.createRadialGradient(m-q*.35,m-q*.35,q*.1,m,m,q);g.addColorStop(0,'#fff');g.addColorStop(.35,mix(col,255,.2));g.addColorStop(1,mix(col,0,.35));x.fillStyle=g;x.beginPath();x.arc(m,m,q*.9,0,6.29);x.fill()}
  x.restore();x.strokeStyle='#e2c275';x.lineWidth=Math.max(1,s*.05);x.beginPath();x.roundRect(p+x.lineWidth/2,p+x.lineWidth/2,s-2*p-x.lineWidth,s-2*p-x.lineWidth,r);x.stroke()},
 /* festival tile: rangoli flower, gold border and dots; gem = a glowing diya flame */
 festival(x,col,s,gem){const p=Math.max(1,s*.05),r=s*.18,m=s/2;x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  let g=x.createRadialGradient(m,m*.8,s*.05,m,m,s*.75);g.addColorStop(0,mix(col,255,.38));g.addColorStop(.55,col);g.addColorStop(1,mix(col,0,.4));x.fillStyle=g;x.fillRect(0,0,s,s);
  x.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.ellipse(m+Math.cos(a)*s*.15,m+Math.sin(a)*s*.15,s*.09,s*.045,a,0,6.29);x.fill()}
  x.fillStyle='#ffe08a';x.beginPath();x.arc(m,m,s*.06,0,6.29);x.fill();
  const d=s*.17;for(const[a,b]of[[d,d],[s-d,d],[d,s-d],[s-d,s-d]]){x.beginPath();x.arc(a,b,Math.max(.8,s*.035),0,6.29);x.fill()}
  poly(x,[[0,0],[s,0],[s*.75,s*.12],[s*.25,s*.12]],'rgba(255,255,255,.18)');
  if(gem){const q=s*.24;x.fillStyle=mix(col,0,.5);x.beginPath();x.arc(m,m,q*.95,0,6.29);x.fill();
   x.fillStyle='#b5651d';x.beginPath();x.ellipse(m,m+q*.45,q*.7,q*.28,0,0,Math.PI);x.fill();
   x.shadowColor='#ffcc33';x.shadowBlur=s*.4;g=x.createLinearGradient(0,m-q,0,m+q*.45);g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffd84a');g.addColorStop(1,'#ff6a00');x.fillStyle=g;
   x.beginPath();x.moveTo(m,m-q);x.quadraticCurveTo(m+q*.5,m,m,m+q*.45);x.quadraticCurveTo(m-q*.5,m,m,m-q);x.fill();x.shadowBlur=0}
  x.restore();x.strokeStyle='#ffd36b';x.lineWidth=Math.max(1,s*.06);x.beginPath();x.roundRect(p+x.lineWidth/2,p+x.lineWidth/2,s-2*p-x.lineWidth,s-2*p-x.lineWidth,r);x.stroke()},
 /* a tiny star with a ring and a starfield behind */
 supernova(x,col,s,gem,idx){const p=Math.max(1,s*.05),r=s*.16,rnd=PF.seeded(idx*131+7);x.save();x.beginPath();x.roundRect(p,p,s-2*p,s-2*p,r);x.clip();
  x.fillStyle=mix(col,0,.82);x.fillRect(0,0,s,s);
  x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<7;i++){const z=rnd();x.fillRect(rnd()*s,rnd()*s,Math.max(.6,s*.03*z),Math.max(.6,s*.03*z))}
  let g=x.createRadialGradient(s*.42,s*.42,0,s*.5,s*.5,s*.62);g.addColorStop(0,'#fff');g.addColorStop(.16,mix(col,255,.45));g.addColorStop(.42,col);g.addColorStop(.72,rgba(col,.25));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,s,s);
  x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=Math.max(.7,s*.025);x.beginPath();x.ellipse(s/2,s/2,s*.42,s*.13,-.55,0,6.29);x.stroke();
  if(gem){const m=s/2,q=s*.3;x.shadowColor='#ffd84a';x.shadowBlur=s*.4;poly(x,[[m,m-q],[m+q*.22,m-q*.22],[m+q,m],[m+q*.22,m+q*.22],[m,m+q],[m-q*.22,m+q*.22],[m-q,m],[m-q*.22,m-q*.22]],'#ffe27a');x.shadowBlur=0;diamond(x,m,q*.25,'#fff')}
  x.restore();x.strokeStyle=rgba(mixh(col,255,.4),.6);x.lineWidth=Math.max(1,s*.04);x.beginPath();x.roundRect(p+.5,p+.5,s-2*p-1,s-2*p-1,r);x.stroke()}
};
/* Small preview of a skin for the menu: all 7 gems plus one carrying a gem, in a 4 x 2 grid. */
function skinPreview(skin,b){const c=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,2);c.width=4*b*d;c.height=2*b*d;c.style.width=4*b+'px';c.style.height=2*b+'px';
 const x=c.getContext('2d'),save=dpr;dpr=d;[0,1,2,3,4,5,6,2].forEach((k,i)=>x.drawImage(sprite(skin.colors[k],b,i===7?1:0,false,skin.style,k),(i%4)*b*d,Math.floor(i/4)*b*d));dpr=save;return c}
let CELL=24,PC=14;const SPRP=[],SPRPG=[],SPRPN=[],SPRPU=[];
function buildSprites(){const cut=i=>PF.isShard(i),st=SKIN.style,sp=(c,sz,mk,i)=>sprite(c,sz,mk,cut(i),st,i);
 SPR=GEM.map((c,i)=>sp(c,CELL,0,i));SPRG=GEM.map((c,i)=>sp(c,CELL,1,i));SPRN=GEM.map((c,i)=>sp(c,CELL,2,i));SPRU=GEM.map((c,i)=>sp(c,CELL,3,i));
 GEM.forEach((c,i)=>{SPRP[i]=sp(c,PC,0,i);SPRPG[i]=sp(c,PC,1,i);SPRPN[i]=sp(c,PC,2,i);SPRPU[i]=sp(c,PC,3,i)})}
/* sprite for a piece-matrix value (1 plain, 2 gem, 3 nova, 4 pulsar) or a board cell */
const pieceSpr=(v,t,mini)=>(mini?[,SPRP,SPRPG,SPRPN,SPRPU]:[,SPR,SPRG,SPRN,SPRU])[v][t];
/* Mirage strength: [seconds before fading, seconds to fade, faintest alpha] for phantom 1, 2, 3 */
const PHASE=[,[1.1,1.3,.08],[.5,.7,.05],[.12,.25,0]];
const cellSpr=k=>(k.g?SPRG:k.n?SPRN:k.p!=null?SPRU:SPR)[k.c];
const bc=$('#board').getContext('2d'),hc=$('#hold').getContext('2d'),nc=$('#next').getContext('2d');
function drawBoard(now){const w=COLS*CELL,h=(ROWS-HID)*CELL;bc.setTransform(dpr,0,0,dpr,0,0);bc.clearRect(0,0,w,h);
 const g=bc.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(10,9,34,.92)');g.addColorStop(1,'rgba(22,16,60,.92)');bc.fillStyle=g;bc.fillRect(0,0,w,h);
 bc.strokeStyle='rgba(180,170,255,.07)';bc.lineWidth=1;bc.beginPath();for(let x=1;x<COLS;x++){bc.moveTo(x*CELL+.5,0);bc.lineTo(x*CELL+.5,h)}for(let y=1;y<ROWS-HID;y++){bc.moveTo(0,y*CELL+.5);bc.lineTo(w,y*CELL+.5)}bc.stroke();
 if(!G)return;const F=feat(),ph=F.phantom&&G.prismT<=0&&state!=='over';
 for(let r=HID;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=G.b[r][c];if(!k)continue;const x=c*CELL,y=(r-HID)*CELL;
  /* Mirage: settled gems fade to glass after a moment; clears (G.reveal) light them up again */
  if(ph&&!k.m&&k.p==null){const age=G.clock-(k.at||0),[d,f,lo]=PHASE[F.phantom];bc.globalAlpha=Math.max(G.reveal,age<d?1:Math.max(lo,1-(age-d)/f))}
  bc.drawImage(cellSpr(k),x,y,CELL,CELL);bc.globalAlpha=1;
  if(k.m){bc.fillStyle=`rgba(255,${150+Math.round(60*Math.sin(now/260+c*1.3+r))},40,${.16+.12*Math.sin(now/330+c*.9-r)})`;bc.fillRect(x+1,y+1,CELL-2,CELL-2)}
  if(k.p!=null){const hot=k.p<=3,pulse=hot?.5+.5*Math.sin(now/(k.p<=1?70:120)):0;
   if(hot){bc.fillStyle=`rgba(255,40,80,${.25+.35*pulse})`;bc.fillRect(x+1,y+1,CELL-2,CELL-2)}
   bc.font=`800 ${Math.round(CELL*(.46+pulse*.08))}px Outfit,sans-serif`;bc.textAlign='center';bc.textBaseline='middle';bc.lineWidth=Math.max(2,CELL*.12);bc.strokeStyle='rgba(10,6,30,.9)';
   bc.strokeText(k.p,x+CELL/2,y+CELL/2+1);bc.fillStyle=hot?'#ffe1e8':'#fff';bc.fillText(k.p,x+CELL/2,y+CELL/2+1)}}
 if(G.clearing){const k=G.clearing.t/CLEAR_T;for(const r of G.clearing.rows){const y=(r-HID)*CELL;bc.fillStyle=`rgba(255,255,255,${.85*(1-k)})`;bc.fillRect(0,y,w,CELL);
  bc.fillStyle=`rgba(255,255,255,${.6*(1-k)})`;bc.fillRect(0,y+CELL/2-CELL*k*.5,w,CELL*k)}}
 const re=riseEvery();if(re&&state!=='over'){const k=Math.min(1,G.sinceRise/re),warn=re-G.sinceRise<=2;bc.fillStyle='rgba(255,255,255,.08)';bc.fillRect(0,h-4,w,4);
  bc.fillStyle=warn?`rgba(255,80,100,${.6+.4*Math.sin(now/90)})`:'rgba(190,195,230,.6)';bc.fillRect(0,h-4,w*k,4)}
 if(F.magma&&state!=='over'){const k=Math.min(1,G.sinceMagma/F.magma),warn=F.magma-G.sinceMagma<=2;bc.fillStyle='rgba(255,120,40,.1)';bc.fillRect(0,h-9,w,4);
  bc.fillStyle=warn?`rgba(255,90,30,${.6+.4*Math.sin(now/90)})`:'rgba(255,140,60,.7)';bc.fillRect(0,h-9,w*k,4)}
 /* quake / mirror warning at the top of the well */
 if(state!=='over'){const warn=[];if(F.tremor){const n=F.tremor-G.sinceTremor;if(n<=3)warn.push((G.tremorDir<0?'◀ QUAKE ':'QUAKE ▶ ')+n)}if(F.mirror){const n=F.mirror-G.sinceMirror;if(n<=3)warn.push('⇋ MIRROR '+n)}
  if(warn.length){bc.font=`800 ${Math.round(CELL*.5)}px Outfit,sans-serif`;bc.textAlign='center';bc.textBaseline='top';bc.fillStyle=`rgba(255,${warn.some(x=>/ 1$/.test(x))?90:200},120,${.65+.35*Math.sin(now/100)})`;bc.fillText(warn.join('   '),w/2,CELL*.25)}}
 if(riseFlash>0){bc.fillStyle=`rgba(200,205,255,${riseFlash*.6})`;bc.fillRect(0,h-CELL,w,CELL)}
 const p=G.cur;if(p){const gy=ghostY(),col=GEM[p.t];
  p.m.forEach((row,r)=>row.forEach((v,c)=>{if(!v||gy+r<HID)return;const x=(p.x+c)*CELL,y=(gy+r-HID)*CELL;bc.fillStyle=col+'22';bc.strokeStyle=col+'aa';bc.lineWidth=2;bc.beginPath();bc.roundRect(x+3,y+3,CELL-6,CELL-6,CELL*.14);bc.fill();bc.stroke()}));
  const glow=!RM;if(glow){bc.shadowColor=col;bc.shadowBlur=CELL*.6}
  p.m.forEach((row,r)=>row.forEach((v,c)=>{if(v&&p.y+r>=HID)bc.drawImage(pieceSpr(v,p.t),(p.x+c)*CELL,(p.y+r-HID)*CELL,CELL,CELL)}));
  bc.shadowBlur=0;
  if(G.lockT>0){bc.fillStyle=`rgba(255,255,255,${G.lockT/lockDelay()*.35})`;p.m.forEach((row,r)=>row.forEach((v,c)=>{if(v&&p.y+r>=HID)bc.fillRect((p.x+c)*CELL+2,(p.y+r-HID)*CELL+2,CELL-4,CELL-4)}))}}
 if(G.prismT>0){bc.fillStyle=`hsla(${(now/8)%360},100%,70%,.07)`;bc.fillRect(0,0,w,h)}}
function drawMini(ctx,p,cx,cy){const m=p.m;let x0=9,x1=-1,y0=9,y1=-1;m.forEach((r,y)=>r.forEach((v,x)=>{if(v){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}));
 const ox=cx-(x1-x0+1)*PC/2,oy=cy-(y1-y0+1)*PC/2;m.forEach((r,y)=>r.forEach((v,x)=>{if(v)ctx.drawImage(pieceSpr(v,p.t,1),ox+(x-x0)*PC,oy+(y-y0)*PC,PC,PC)}))}
let NEXTN=5;
function drawSide(){if(!G)return;const hw=hc.canvas.width/dpr,hh=hc.canvas.height/dpr;hc.setTransform(dpr,0,0,dpr,0,0);hc.clearRect(0,0,hw,hh);
 if(G.hold){hc.globalAlpha=G.canHold?1:.35;drawMini(hc,G.hold,hw/2,hh/2);hc.globalAlpha=1}
 const nw=nc.canvas.width/dpr,nh=nc.canvas.height/dpr,hor=document.body.classList.contains('narrow'),sl=(hor?nw:nh)/NEXTN;nc.setTransform(dpr,0,0,dpr,0,0);nc.clearRect(0,0,nw,nh);
 const F=feat(),nn=Math.min(NEXTN,F.preview||NEXTN);$('#holdCard').classList.toggle('sealed',!!F.noHold);
 G.q.slice(0,nn).forEach((p,i)=>{nc.globalAlpha=i?.8:1;hor?drawMini(nc,p,sl*i+sl/2,nh/2):drawMini(nc,p,nw/2,sl*i+sl/2)});nc.globalAlpha=1}
function hud(){if(!G)return;$('#sScore').textContent=G.score.toLocaleString();$('#sLevel').textContent=G.level;
 if(G.mode==='sprint'){$('#lLines').textContent='Left';$('#sLines').textContent=Math.max(0,40-G.lines);$('#lBest').textContent='Time'}
 else if(timed(G.mode)){$('#lLines').textContent='Lines';$('#sLines').textContent=G.lines;$('#lBest').textContent='Time'}
 else{$('#lLines').textContent='Lines';$('#sLines').textContent=G.lines;$('#lBest').textContent='Best';$('#sBest').textContent=Math.max(cfg.best[G.mode]||0,G.score).toLocaleString()}
 const pr=$('#prism');pr.style.setProperty('--p',(G.prismT>0?G.prismT/PRISM_T*100:G.charge)+'%');pr.classList.toggle('ready',G.charge>=100&&!G.prismT);pr.classList.toggle('live',G.prismT>0);
 const sealed=!!feat().noPrism;pr.classList.toggle('sealed',sealed);if(sealed){$('#prismLbl').textContent='Sealed'}else
 $('#prismLbl').textContent=G.prismT>0?Math.ceil(G.prismT)+'s':G.charge>=100?'Ready!':Math.floor(G.charge)+'%';
 document.body.dataset.world=adv()?worldOf(G.level):'';
 $('#modeLbl').textContent=(G.mode==='daily'?`Daily #${G.daily.day} · ${G.daily.twist.name}`:MODES.find(m=>m[0]===G.mode)[1])+(adv()?' · '+WORLDS[worldOf(G.level)][1]:'')}
function clockHud(){if(!G)return;if(G.mode==='sprint')$('#sBest').textContent=fmtT(G.time);if(timed(G.mode))$('#sBest').textContent=fmtT(G.left).replace(/\.\d+$/,'')}

/* =================== FX =================== */
const fxc=$('#fx').getContext('2d'),bgc=$('#bg').getContext('2d');let W=0,H=0,parts=[],streaks=[],beams=[],stars=[],prisms=[],amb=[];
function shatter(rows,big){const br=$('#board').getBoundingClientRect();
 for(const r of rows){const y=br.top+(r-HID+.5)*CELL;beams.push({y,h:CELL,l:.45,x0:br.left,w:br.width});
  for(let c=0;c<COLS;c++){const k=G.b[r][c];if(!k)continue;const col=GEM[k.c],x=br.left+(c+.5)*CELL,n=RM?1:(big?5:3);
   for(let i=0;i<n;i++){const a=Math.random()*6.28,s=(80+Math.random()*260)*(big?1.4:1);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,l:.7+Math.random()*.5,m:1.2,c:col,s:CELL*(.18+Math.random()*.25),rot:Math.random()*6,vr:(Math.random()-.5)*14,tri:1})}
   if(k.g||k.n||k.p!=null)for(let i=0;i<(k.n?24:10);i++){const a=Math.random()*6.28,s=60+Math.random()*200;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.8,m:.8,c:'#fff',s:3,rot:0,vr:0})}}}}
function shake(a){$('#well').animate([{transform:'none'},{transform:`translate(${a*.6}px,${a}px)`},{transform:`translate(${-a*.5}px,${-a*.4}px)`},{transform:'none'}],{duration:240})}
/* vibration: native haptics in the Android app, navigator.vibrate in browsers; off when the player turns it off */
const vib=ms=>{if(!cfg.haptics)return;const peak=Array.isArray(ms)?Math.max(...ms):ms;
 try{const H=NATIVE&&window.Capacitor.Plugins.Haptics;if(H){H.impact({style:peak>=35?'HEAVY':peak>=20?'MEDIUM':'LIGHT'});return}navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
function resizeFx(){W=innerWidth;H=innerHeight;for(const id of['#fx','#bg']){const c=$(id);c.width=W*dpr;c.height=H*dpr}
 stars=Array.from({length:Math.round(W*H/5000)},()=>({x:Math.random()*W,y:Math.random()*H,z:Math.random()*.9+.1,t:Math.random()*6}));
 amb=Array.from({length:70},()=>({x:Math.random()*W,y:Math.random()*H,z:Math.random()*.8+.2,t:Math.random()*6.28,r:Math.random(),a:Math.random()*6.28}));
 prisms=Array.from({length:12},()=>({x:Math.random()*W,y:Math.random()*H,s:20+Math.random()*70,a:Math.random()*6,va:(Math.random()-.5)*.2,vy:-(4+Math.random()*10)}))}
function drawBg(now,dt){const x=bgc;x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#0a0820';x.fillRect(0,0,W,H);
 const pr=G&&G.prismT>0,wd=G&&adv()?worldOf(G.level):-1,base=pr?(now*.09)%360:wd>=5?WHUE[wd]+(G.level-WORLDS[wd][0])*9:190+((G?G.level:1)-1)*37;x.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){const hue=base+i*55,y0=H*(.22+i*.2),amp=H*.07,sp=now*.00025*(i+1)*(pr?3:1);
  const g=x.createLinearGradient(0,y0-amp*2,0,y0+amp*3);g.addColorStop(0,`hsla(${hue},90%,60%,0)`);g.addColorStop(.5,`hsla(${hue},90%,60%,${pr?.28:.16})`);g.addColorStop(1,`hsla(${hue+30},90%,50%,0)`);
  x.fillStyle=g;x.beginPath();x.moveTo(0,H);for(let px=0;px<=W;px+=24)x.lineTo(px,y0+Math.sin(px*.004+sp+i)*amp+Math.sin(px*.011-sp*1.7)*amp*.4);x.lineTo(W,H);x.closePath();x.fill()}
 for(const s of stars){const a=(.3+.7*Math.abs(Math.sin(s.t+now*.0012)))*s.z;x.fillStyle=`rgba(255,255,255,${a*.8})`;x.fillRect(s.x,s.y,s.z*1.8,s.z*1.8)}
 x.globalCompositeOperation='source-over';
 for(const p of prisms){if(!RM){p.y+=p.vy*dt;p.a+=p.va*dt;if(p.y<-90){p.y=H+60;p.x=Math.random()*W}}x.save();x.translate(p.x,p.y);x.rotate(p.a);x.beginPath();x.moveTo(0,-p.s*.6);x.lineTo(p.s*.52,p.s*.3);x.lineTo(-p.s*.52,p.s*.3);x.closePath();
  x.fillStyle=`hsla(${base+40},80%,70%,.05)`;x.fill();x.strokeStyle=`hsla(${base+40},90%,80%,.16)`;x.lineWidth=1.2;x.stroke();x.restore()}
 if(wd>=5)ambience(x,wd,now,RM?0:dt)}
/* sky hue and ambience for worlds 6-10 */
const WHUE=[,,,,,320,185,12,285,255,30,200,230,270,45];
function ambience(x,w,now,dt){const cx=W/2,cy=H*.45,R=Math.hypot(W,H)*.6;
 if(w===5){x.globalCompositeOperation='lighter';x.lineWidth=1.5;for(const p of amb){p.x+=200*p.z*dt;p.y+=420*p.z*dt;if(p.y>H+40){p.y=-40;p.x=Math.random()*W-H*.3}if(p.x>W+40)p.x=-40;
  const l=34*p.z;x.strokeStyle=p.r<.5?`hsla(320,100%,75%,${.32*p.z})`:`hsla(85,100%,70%,${.26*p.z})`;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-l*.43,p.y-l*.9);x.stroke()}}
 else if(w===6){x.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const y0=((i/5)*H-now*.018*(1+i*.3))%H,yy=y0<0?y0+H:y0;const g=x.createLinearGradient(0,yy-40,0,yy+40);
   g.addColorStop(0,'rgba(160,255,250,0)');g.addColorStop(.5,'rgba(160,255,250,.06)');g.addColorStop(1,'rgba(160,255,250,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,yy-40);
   for(let px=0;px<=W;px+=30)x.lineTo(px,yy+Math.sin(px*.012+now*.0016+i)*14);x.lineTo(W,yy+40);x.lineTo(0,yy+40);x.closePath();x.fill()}
  for(const p of amb){const a=Math.max(0,Math.sin(p.t+now*.002*p.z));x.fillStyle=`rgba(220,255,255,${a*.5*p.z})`;x.fillRect(p.x,p.y,2,2)}}
 else if(w===7){x.globalCompositeOperation='lighter';const g=x.createLinearGradient(0,H*.55,0,H);g.addColorStop(0,'rgba(255,60,10,0)');g.addColorStop(1,`rgba(255,70,15,${.2+.06*Math.sin(now*.002)})`);x.fillStyle=g;x.fillRect(0,H*.55,W,H*.45);
  for(const p of amb){p.y-=(40+70*p.z)*dt;p.x+=Math.sin(now*.0015+p.t)*24*dt;if(p.y<-10){p.y=H+10;p.x=Math.random()*W}const a=Math.min(1,p.y/H+.2)*p.z;x.fillStyle=`rgba(255,${120+Math.round(p.r*100)},40,${a*.8})`;x.beginPath();x.arc(p.x,p.y,1+p.z*2,0,6.28);x.fill()}}
 else if(w===8){x.globalCompositeOperation='lighter';for(let k=0;k<4;k++){const ph=(now/1700+k/4)%1;x.strokeStyle=`hsla(${300-k*20},100%,70%,${(1-ph)*.22})`;x.lineWidth=2+ph*6;x.beginPath();x.arc(cx,cy,ph*R,0,6.28);x.stroke()}
  for(const p of amb){const a=Math.max(0,Math.sin(p.t+now*.004));x.fillStyle=`rgba(255,160,240,${a*.4*p.z})`;x.fillRect(p.x,p.y,2,2)}}
 else if(w===9){x.globalCompositeOperation='lighter';x.lineWidth=2;for(let a=0;a<3;a++){x.strokeStyle=`hsla(${255+a*25},100%,70%,.1)`;x.beginPath();
   for(let t=.04;t<=1;t+=.02){const ang=a*2.094+t*7-now*.00035,rr=t*R;x.lineTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*.75)}x.stroke()}
  for(const p of amb){p.a+=(.5/(.15+p.r))*dt*.4;p.r-=.05*dt*p.z;if(p.r<.03){p.r=1;p.a=Math.random()*6.28}const rr=p.r*R;x.fillStyle=`rgba(200,180,255,${.6*p.z*Math.min(1,p.r*3)})`;x.fillRect(cx+Math.cos(p.a)*rr,cy+Math.sin(p.a)*rr*.75,2,2)}
  x.globalCompositeOperation='source-over';const g=x.createRadialGradient(cx,cy,0,cx,cy,R*.22);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.6,'rgba(20,0,40,.35)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx-R*.22,cy-R*.22,R*.44,R*.44)}
 else if(w===10){x.globalCompositeOperation='lighter';const j=Math.sin(now*.03)*(G&&feat().tremor&&feat().tremor-G.sinceTremor<=1?3:0);x.strokeStyle='rgba(255,170,80,.12)';x.lineWidth=1.5;
  for(let i=0;i<6;i++){const y=H*(.15+i*.15);x.beginPath();for(let px=0;px<=W;px+=18)x.lineTo(px+j,y+((px*7+i*31)%23-11)*.9+Math.sin(px*.02+now*.002+i)*6);x.stroke()}}
 else if(w===11){x.globalCompositeOperation='lighter';for(const p of amb){const a=Math.max(0,Math.sin(p.t+now*.002));x.fillStyle=`rgba(150,220,255,${a*.45*p.z})`;x.fillRect(p.x,p.y,2,2);x.fillRect(W-p.x,p.y,2,2)}
  x.strokeStyle='rgba(160,230,255,.12)';x.lineWidth=2;x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,H);x.stroke()}
 else if(w===12){x.globalCompositeOperation='source-over';x.fillStyle='rgba(0,0,0,.45)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
  for(const p of amb){const a=Math.max(0,Math.sin(p.t+now*.0008))**4;x.fillStyle=`rgba(180,190,255,${a*.6*p.z})`;x.fillRect(p.x,p.y,1.5,1.5)}}
 else if(w>=13){x.globalCompositeOperation='source-over';x.fillStyle=w===13?'rgba(0,0,0,.55)':'rgba(0,0,0,.4)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
  const r0=Math.min(W,H)*.2,g=x.createRadialGradient(cx,cy,r0*.8,cx,cy,r0*1.25);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,w===13?'rgba(255,140,60,.28)':'rgba(255,230,140,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r0*1.3,0,6.28);x.fill();
  for(const p of amb){p.a+=(.6/(.15+p.r))*dt*.4;p.r-=.07*dt*p.z;if(p.r<.12){p.r=1;p.a=Math.random()*6.28}const rr=p.r*R;x.fillStyle=w===13?`rgba(255,170,90,${.5*p.z})`:`rgba(255,240,180,${.55*p.z})`;x.fillRect(cx+Math.cos(p.a)*rr,cy+Math.sin(p.a)*rr*.35,2,2)}
  if(w===14){x.strokeStyle=`rgba(255,240,190,${.08+.05*Math.sin(now*.003)})`;x.lineWidth=1;for(let k=0;k<12;k++){const a=k*.5236+now*.0001;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);x.stroke()}}
  x.globalCompositeOperation='source-over';x.fillStyle='#000';x.beginPath();x.arc(cx,cy,r0*.85,0,6.28);x.fill()}
 x.globalCompositeOperation='source-over'}
function drawFx(dt){const x=fxc;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
 beams=beams.filter(b=>(b.l-=dt)>0);for(const b of beams){const k=b.l/.45,g=x.createLinearGradient(0,b.y-b.h*2,0,b.y+b.h*2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,`rgba(255,255,255,${.7*k})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;const ex=(1-k)*60;x.fillRect(b.x0-ex,b.y-b.h*2,b.w+ex*2,b.h*4)}
 streaks=streaks.filter(s=>(s.l-=dt)>0);for(const s of streaks){const g=x.createLinearGradient(0,s.y1,0,s.y2+CELL);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,s.c);x.globalAlpha=s.l/.3*.7;x.fillStyle=g;x.fillRect(s.x-CELL*.35,s.y1,CELL*.7,s.y2-s.y1+CELL)}
 x.globalAlpha=1;parts=parts.filter(p=>(p.l-=dt)>0);for(const p of parts){p.vx*=.97;p.vy=p.vy*.97+520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;x.globalAlpha=Math.min(1,p.l/p.m*1.5);x.fillStyle=p.c;
  if(p.tri){x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.beginPath();x.moveTo(0,-p.s);x.lineTo(p.s*.8,p.s*.6);x.lineTo(-p.s*.8,p.s*.6);x.closePath();x.fill();x.restore()}else{x.beginPath();x.arc(p.x,p.y,p.s,0,6.28);x.fill()}}
 x.globalAlpha=1;x.globalCompositeOperation='source-over'}

/* =================== LAYOUT =================== */
function layout(){dpr=Math.min(devicePixelRatio||1,2);const VW=document.documentElement.clientWidth||innerWidth,VH=document.documentElement.clientHeight||innerHeight,touch=document.body.classList.contains('touch'),narrow=VW<720;document.body.classList.toggle('narrow',narrow);
 const sw=150;document.documentElement.style.setProperty('--sw',sw+'px');
 const padH=touch?($('#pad').offsetHeight||58)+8:0,bot=Math.max(10,parseFloat(getComputedStyle($('#app')).paddingBottom)||10);
 let hw,hh,nw,nh;
 if(narrow){PC=Math.max(7,Math.min(14,Math.floor((VW-210)/18.2)));NEXTN=3;hw=PC*4.4;hh=PC*2.4;nw=PC*4.6*3;nh=hh}
 else{const iw=sw-14;NEXTN=5;hw=nw=iw;hh=PC*2.8;}
 const avH=VH-$('#play').getBoundingClientRect().top-padH-bot-6-(narrow?hh+13+12+8+6:0),avW=narrow?VW-24:Math.min(VW,900)-2*sw-36;
 CELL=Math.max(12,Math.floor(Math.min(avH/(ROWS-HID),avW/COLS)));
 if(!narrow){PC=Math.max(8,Math.min(Math.floor(CELL*.7),Math.floor((sw-14)/4.6)));hh=PC*2.8;nh=PC*2.9*NEXTN}
 const bd=$('#board');bd.width=COLS*CELL*dpr;bd.height=(ROWS-HID)*CELL*dpr;bd.style.width=COLS*CELL+'px';bd.style.height=(ROWS-HID)*CELL+'px';
 const sz=(c,w,h)=>{c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px'};sz($('#hold'),hw,hh);sz($('#next'),nw,nh);
 buildSprites();resizeFx();drawSide()}
