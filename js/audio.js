/* PRISMFALL audio: real files from audio/ when present, otherwise built-in synth sounds and generative music. */
/* Drop real files into audio/ with these names and they replace the built-in sounds. */
const FILES={'music-menu':'audio/music-menu.mp3','music-game':'audio/music-game.mp3','music-fast':'audio/music-fast.mp3',
 move:'audio/move.mp3',rotate:'audio/rotate.mp3',drop:'audio/hard-drop.mp3',lock:'audio/lock.mp3',hold:'audio/hold.mp3',
 clear:'audio/clear.mp3',burst:'audio/prism-burst.mp3',combo:'audio/combo.mp3',gem:'audio/gem.mp3',level:'audio/level-up.mp3',
 prism:'audio/prism-time.mp3',perfect:'audio/perfect-clear.mp3',count:'audio/countdown.mp3',go:'audio/go.mp3',over:'audio/game-over.mp3',record:'audio/new-record.mp3',click:'audio/click.mp3'};
const AU={c:null,buf:{}};
function ac(){if(AU.c){if(AU.c.state==='suspended')AU.c.resume().catch(()=>{});return AU.c}
 try{const c=new(window.AudioContext||window.webkitAudioContext)();AU.c=c;AU.master=c.createGain();AU.master.connect(c.destination);
  AU.sfx=c.createGain();AU.sfx.gain.value=cfg.sfx?1:0;AU.sfx.connect(AU.master);
  AU.lp=c.createBiquadFilter();AU.lp.type='lowpass';AU.lp.frequency.value=18000;AU.lp.connect(AU.master);
  AU.mus=c.createGain();AU.mus.gain.value=cfg.music?.55:0;AU.mus.connect(AU.lp);
  const dl=c.createDelay();dl.delayTime.value=.33;const fb=c.createGain();fb.gain.value=.28;const wet=c.createGain();wet.gain.value=.22;
  AU.mus.connect(dl);dl.connect(fb).connect(dl);dl.connect(wet).connect(AU.lp);
  AU.nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=AU.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  loadFiles()}catch(e){return null}return AU.c}
async function loadFiles(){if(location.protocol==='file:')return;
 await Promise.all(Object.entries(FILES).map(async([k,u])=>{try{const r=await fetch(u);if(!r.ok||!(r.headers.get('content-type')||'audio').match(/audio|octet|mpeg|ogg|wav/))return;AU.buf[k]=await AU.c.decodeAudioData(await r.arrayBuffer())}catch(e){}}));
 if(MUS.cur.startsWith('gen'))music(MUS.kind,true)}
function osc(f,t,dur,type,vol,bus,o={}){const c=AU.c,x=c.createOscillator(),g=c.createGain();x.type=type;x.frequency.setValueAtTime(f,t);if(o.to)x.frequency.exponentialRampToValueAtTime(o.to,t+dur);
 const a=o.atk||.005;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 let n=x;if(o.cut){const f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=o.cut;x.connect(f2);n=f2}if(o.det)x.detune.value=o.det;
 n.connect(g).connect(bus);x.start(t);x.stop(t+dur+.05)}
function nz(t,dur,vol,bus,type='highpass',f=1000,f2){const c=AU.c,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.nb;fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl).connect(g).connect(bus);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
const mtof=m=>440*2**((m-69)/12);
const SYN={
 move:t=>osc(380,t,.04,'square',.025,AU.sfx,{cut:1800}),
 rotate:t=>osc(620,t,.07,'triangle',.07,AU.sfx,{to:860}),
 drop:t=>{osc(160,t,.18,'sine',.32,AU.sfx,{to:50});nz(t,.12,.18,AU.sfx,'lowpass',2400,300)},
 lock:t=>osc(240,t,.06,'triangle',.07,AU.sfx),
 hold:t=>{osc(520,t,.1,'sine',.08,AU.sfx,{to:360});osc(780,t+.05,.1,'sine',.05,AU.sfx)},
 clear:(t,o)=>{const n=o.n||1;[0,4,7,12].slice(0,n+1).forEach((s,i)=>osc(mtof(72+s),t+i*.05,.25,'triangle',.11,AU.sfx));nz(t,.25,.08,AU.sfx,'bandpass',3000,9000)},
 burst:t=>{[0,4,7,11,14,19].forEach((s,i)=>{osc(mtof(69+s),t+i*.045,.6,'sawtooth',.045,AU.sfx,{cut:4000});osc(mtof(81+s),t+i*.045,.5,'sine',.05,AU.sfx)});nz(t,.7,.14,AU.sfx,'bandpass',600,12000)},
 combo:(t,o)=>osc(mtof(76+Math.min(o.n||1,12)),t,.16,'square',.05,AU.sfx,{cut:3000}),
 gem:t=>{osc(1760,t,.3,'sine',.08,AU.sfx);osc(2637,t+.06,.35,'sine',.06,AU.sfx)},
 level:t=>[0,4,7,12,16].forEach((s,i)=>osc(mtof(72+s),t+i*.07,.3,'square',.05,AU.sfx,{cut:3500})),
 prism:t=>{for(let i=0;i<12;i++)osc(mtof(84+[0,3,7,10,12,15][i%6]+(i>5?12:0)),t+i*.035,.4,'sine',.05,AU.sfx);nz(t,.9,.1,AU.sfx,'bandpass',12000,500)},
 perfect:t=>[0,4,7,12,7,12,16,19].forEach((s,i)=>osc(mtof(72+s),t+i*.08,.35,'triangle',.1,AU.sfx)),
 count:t=>osc(880,t,.1,'square',.05,AU.sfx,{cut:2500}),
 go:t=>[0,7,12].forEach(s=>osc(mtof(84+s),t,.4,'square',.04,AU.sfx,{cut:3000})),
 over:t=>[7,3,0,-5,-12].forEach((s,i)=>osc(mtof(64+s),t+i*.16,.4,'triangle',.11,AU.sfx)),
 record:t=>[0,4,7,12,16,19,24].forEach((s,i)=>osc(mtof(72+s),t+i*.06,.4,'sine',.09,AU.sfx)),
 click:t=>osc(700,t,.03,'square',.03,AU.sfx,{cut:2000}),
 /* levels 31+ */
 nova:t=>{osc(110,t,.5,'sine',.38,AU.sfx,{to:38});nz(t,.55,.16,AU.sfx,'bandpass',300,9000);[0,5,12].forEach((s,i)=>osc(mtof(91+s),t+.05+i*.04,.35,'sine',.05,AU.sfx))},
 defuse:t=>[0,7,12,19].forEach((s,i)=>osc(mtof(79+s),t+i*.05,.22,'triangle',.07,AU.sfx)),
 erupt:t=>{osc(70,t,.9,'sawtooth',.16,AU.sfx,{to:32,cut:340});nz(t,.9,.32,AU.sfx,'lowpass',900,80);osc(46,t+.08,.7,'sine',.35,AU.sfx)},
 cool:t=>{nz(t,.7,.12,AU.sfx,'highpass',2500,9000);osc(520,t,.4,'sine',.05,AU.sfx,{to:240})},
 magma:t=>{osc(58,t,.7,'sawtooth',.12,AU.sfx,{cut:260,to:44});nz(t,.5,.14,AU.sfx,'lowpass',600,120)},
 tick:t=>osc(1320,t,.05,'square',.03,AU.sfx,{cut:3200})};
function sfx(k,o={}){if(!cfg.sfx)return;const c=ac();if(!c)return;const t=c.currentTime;
 if(AU.buf[k]){const s=c.createBufferSource(),g=c.createGain();s.buffer=AU.buf[k];s.playbackRate.value=o.rate||1;g.gain.value=o.vol||1;s.connect(g).connect(AU.sfx);s.start(t);return}
 SYN[k]&&SYN[k](t,o)}

/* generative synthwave: A minor, Am - F - C - G */
const PROG=[[45,[57,60,64]],[41,[53,57,60]],[48,[55,60,64]],[43,[55,59,62]]];
const MEL=[[[76,0,0,74,0,0,72,0,69,0,72,0,74,0,0,0],[72,0,0,69,0,0,72,0,74,0,76,0,72,0,0,0],[79,0,0,76,0,0,74,0,72,0,74,0,76,0,0,0],[74,0,0,0,76,0,79,0,81,0,0,0,0,0,0,0]],
 [[81,0,0,79,0,0,76,0,74,0,76,0,79,0,0,0],[77,0,0,76,0,0,72,0,69,0,72,0,74,0,0,0],[76,0,79,0,84,0,0,0,83,0,79,0,76,0,0,0],[74,0,0,0,72,0,71,0,69,0,0,0,0,0,0,0]]];
const MUS={timer:null,step:0,next:0,src:null,cur:'',kind:''};
function music(kind,force){const c=ac();if(!c)return;MUS.kind=kind;
 const fk=kind==='game'&&G&&(G.level>=10||G.danger)&&AU.buf['music-fast']?'music-fast':'music-'+kind;
 const want=AU.buf[fk]?fk:'gen-'+kind;if(MUS.cur===want&&!force)return;stopMusic();MUS.cur=want;
 if(AU.buf[fk]){const s=c.createBufferSource(),g=c.createGain();s.buffer=AU.buf[fk];s.loop=true;g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(1,c.currentTime+.8);s.connect(g).connect(AU.mus);s.start();MUS.src={s,g};return}
 MUS.step=0;MUS.next=c.currentTime+.08;MUS.timer=setInterval(sched,25)}
function stopMusic(){if(MUS.timer){clearInterval(MUS.timer);MUS.timer=null}
 if(MUS.src){const c=AU.c,{s,g}=MUS.src;g.gain.cancelScheduledValues(c.currentTime);g.gain.setValueAtTime(g.gain.value,c.currentTime);g.gain.linearRampToValueAtTime(0,c.currentTime+.5);s.stop(c.currentTime+.55);MUS.src=null}MUS.cur=''}
function sched(){const c=AU.c;if(!c||c.state!=='running')return;const menu=MUS.kind==='menu',pr=G&&G.prismT>0;
 const bpm=menu?86:Math.min(150,104+(G.level-1)*3)*(pr?.8:1),sp=60/bpm/4;
 while(MUS.next<c.currentTime+.15){step(MUS.step,MUS.next,sp,menu);MUS.next+=sp;MUS.step++}}
function step(n,t,sp,menu){const bar=Math.floor(n/16)%4,s=n%16,[root,ch]=PROG[bar],B=AU.mus;
 const lv=menu?0:Math.min(5,1+Math.floor((G.level-1)/2)+(G.prismT>0?1:0));
 if(s===0)ch.forEach((m,i)=>{osc(mtof(m),t,sp*16,'sawtooth',.03,B,{atk:.35,cut:menu?900:1500,det:i*7-7});osc(mtof(m),t,sp*16,'sawtooth',.02,B,{atk:.35,cut:menu?900:1500,det:9})});
 if(!menu&&s%2===0)osc(mtof(root-12+(s%4===2?12:0)),t,sp*1.7,'square',.06,B,{cut:520});
 if(menu&&s%4===0)osc(mtof(root-12),t,sp*3.5,'triangle',.07,B);
 if(lv>=1&&(s===0||s===8||(lv>=3&&(s===4||s===12)))){osc(150,t,.22,'sine',.42,B,{to:42})}
 if(lv>=2&&(s===4||s===12)){nz(t,.13,.13,B,'highpass',1600);osc(210,t,.06,'triangle',.06,B)}
 if(lv>=2&&s%2===1)nz(t,.035,.035,B,'highpass',7500);
 if(menu||lv>=3){const tones=[...ch,ch[0]+12,ch[1]+12];osc(mtof(tones[(n*(menu?1:3))%tones.length]+12),t,sp*.95,'triangle',menu?.028:.024,B)}
 const ph=Math.floor(n/64)%4,m=MEL[ph%2][bar][s];
 if(m&&(menu?ph%2===0:ph>0||lv>=2))osc(mtof(m),t,sp*2.6,'square',.028,B,{cut:2400,atk:.01})}
function setMusic(on){cfg.music=on;persist();if(AU.c)AU.mus.gain.setTargetAtTime(on?.55:0,AU.c.currentTime,.1);syncSound()}
function setSfx(on){cfg.sfx=on;persist();if(AU.c)AU.sfx.gain.setTargetAtTime(on?1:0,AU.c.currentTime,.05);syncSound()}
function syncSound(){$('#bMusic').classList.toggle('off',!cfg.music);$('#bSfx').classList.toggle('off',!cfg.sfx);
 for(const id of['#mMusic','#pMusic'])$(id).textContent='Music: '+(cfg.music?'on':'off');for(const id of['#mSfx','#pSfx'])$(id).textContent='Effects: '+(cfg.sfx?'on':'off');
 for(const id of['#mVib','#pVib'])$(id).textContent='Vibration: '+(cfg.haptics?'on':'off')}
