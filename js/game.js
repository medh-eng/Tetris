/* PRISMFALL game flow: applies the core rules (core.js) to the live game, runs the loop,
   menus and input. Rules themselves (scoring, kicks, levels, stones) live in core.js and are unit-tested. */

/* =================== RULE HELPERS ON THE LIVE GAME =================== */
let pieces=PF.randomizer();
const adv=()=>!!G&&PF.hasWorlds(G.mode);
const worldOf=PF.worldOf;
const lockDelay=()=>PF.lockDelay(G.mode,G.level);
const riseEvery=()=>G.mode==='daily'?G.daily.twist.rise:PF.riseEvery(G.mode,G.level);
const ghostY=()=>PF.ghostY(G.b,G.cur);
const grounded=()=>PF.grounded(G.b,G.cur);
const collide=(m,x,y)=>PF.collide(G.b,m,x,y);

/* =================== GAME STATE =================== */
function newGame(mode){const daily=mode==='daily'?PF.dailyRules(PF.dateKey()):null;
 pieces=daily?PF.randomizer(PF.seeded(daily.seed),daily.twist.gem):PF.randomizer();const lv0=daily?daily.twist.level:PF.startLevel(mode);
 G={mode,b:PF.emptyBoard(),q:[],cur:null,hold:null,canHold:true,score:0,lines:0,level:lv0,startLv:lv0,combo:-1,b2b:false,
  charge:0,prismT:0,fall:0,lockT:0,resets:0,lowest:0,clearing:null,time:0,left:PF.ULTRA_SECONDS,danger:false,bursts:0,maxCombo:0,gems:0,sinceRise:0,stones:0,daily,rng:daily?PF.seeded(daily.seed^0x5bd1e995):Math.random};
 for(let i=0;i<6;i++)G.q.push(pieces.next());spawn();hud();drawSide()}
function spawn(p){p=p||G.q.shift();while(G.q.length<6)G.q.push(pieces.next());
 G.cur=PF.spawnPiece(p);G.fall=0;G.lockT=0;G.resets=0;G.lowest=G.cur.y;
 if(collide(G.cur.m,G.cur.x,G.cur.y)){end('Topped out');return false}drawSide();return true}
function touched(){if(grounded()&&G.resets<PF.LOCK_RESETS){G.lockT=0;G.resets++}}
function shift(dx){if(!G.cur||G.clearing)return false;if(collide(G.cur.m,G.cur.x+dx,G.cur.y))return false;G.cur.x+=dx;touched();sfx('move');return true}
function rotate(dir){const p=G.cur;if(!p||G.clearing)return;
 const r=PF.tryRotate(G.b,p,dir);if(r){G.cur=r;touched()}if(r||p.t===1)sfx('rotate')}
function softStep(){if(collide(G.cur.m,G.cur.x,G.cur.y+1))return false;G.cur.y++;if(G.cur.y>G.lowest){G.lowest=G.cur.y;G.resets=0}return true}
function hardDrop(){if(!G.cur||G.clearing)return;const y0=G.cur.y,y=ghostY(),d=y-y0;G.cur.y=y;G.score+=PF.hardDropPoints(d);
 const br=$('#board').getBoundingClientRect();G.cur.m.forEach((row,r)=>row.forEach((v,c)=>{if(v&&y+r>=HID)streaks.push({x:br.left+(G.cur.x+c)*CELL+CELL/2,y1:br.top+Math.max(0,y0+r-HID)*CELL,y2:br.top+(y+r-HID)*CELL,c:GEM[G.cur.t],l:.3})}));
 sfx('drop');if(d>2&&!RM)shake(Math.min(2+d*.35,7));vib(15);lock()}
function doHold(){if(!G.cur||G.clearing||!G.canHold)return;const cur=PF.resetPiece(G.cur);
 const out=G.hold;G.hold=cur;sfx('hold');if(out)spawn(out);else spawn();G.canHold=false;drawSide()}
/* obsidian: a stone row with one gap pushes the stack up. Returns true if it ended the game */
function maybeRise(){const e=riseEvery();if(!e||G.prismT>0||G.sinceRise<e)return false;G.sinceRise=0;
 if(!PF.riseStone(G.b,Math.floor(G.rng()*COLS))){end('Crushed by stone');return true}
 sfx('drop',{rate:.55,vol:.8});if(!RM)shake(5);vib(25);riseFlash=.35;checkDanger();return false}
function lock(){const p=G.cur;G.sinceRise++;
 const visible=PF.placePiece(G.b,p);G.cur=null;G.canHold=true;
 if(!visible){end('Topped out');return}
 const rows=PF.fullRows(G.b);
 if(!rows.length){G.combo=-1;sfx('lock');checkDanger();if(maybeRise())return;spawn();return}
 const n=rows.length,{gems,stones}=PF.countSpecial(G.b,rows),prism=G.prismT>0;
 G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);
 const sc=PF.scoreClear({lines:n,level:G.level,combo:G.combo,b2b:G.b2b,gems,stones,prism});
 if(sc.quad)G.bursts++;G.b2b=sc.b2b;G.gems+=gems;G.stones+=stones;
 G.score+=sc.points;G.lines+=n;
 G.charge=PF.chargeAfterClear(G.charge,{lines:n,gems,combo:G.combo,prism});
 G.clearing={rows,t:0};const quad=sc.quad,msg=sc.msg;
 sfx(quad?'burst':'clear',{n,rate:1+(n-1)*.12});if(G.combo>0)setTimeout(()=>sfx('combo',{n:G.combo,rate:1+G.combo*.06}),120);if(gems)setTimeout(()=>sfx('gem'),180);
 vib(quad?[30,30,40]:20);if(msg)banner(msg);shatter(rows,quad);if(quad&&!RM)shake(9);hud()}
function finishClear(){const rows=G.clearing.rows;G.clearing=null;
 PF.clearRows(G.b,rows);
 if(PF.isEmpty(G.b)){G.score+=PF.perfectClearBonus(G.level);banner('Perfect clear!');sfx('perfect')}
 const lv=PF.levelFor(G.mode,G.lines,G.startLv);
 if(lv>G.level){const w0=worldOf(G.level);G.level=lv;const w=worldOf(lv),newW=adv()&&w!==w0;
  setTimeout(()=>{banner(newW?`World ${w+1}: ${WORLDS[w][1]}`:lv===MAXLV&&adv()?'Final level!':'Level '+lv);sfx('level');if(newW)setTimeout(()=>banner(WORLDS[w][2]),1300)},G.lines%10<4?500:0);music('game')}
 if(G.mode==='sprint'&&G.lines>=PF.SPRINT_LINES){end('Sprint complete');return}
 checkDanger();hud();if(maybeRise())return;spawn()}
function checkDanger(){const d=PF.inDanger(G.b);if(d!==G.danger){G.danger=d;document.body.classList.toggle('danger',d);music('game')}}
function prismGo(){if(state!=='play'||!G||G.charge<100||G.prismT>0)return;G.prismT=PRISM_T;G.charge=0;document.body.classList.add('ptime');banner('Prism Time ×2');sfx('prism');
 if(AU.c){AU.lp.frequency.setTargetAtTime(1100,AU.c.currentTime,.15);if(MUS.src)MUS.src.s.playbackRate.setTargetAtTime(.85,AU.c.currentTime,.2)}hud()}
function prismEnd(){document.body.classList.remove('ptime');if(AU.c){AU.lp.frequency.setTargetAtTime(18000,AU.c.currentTime,.3);if(MUS.src)MUS.src.s.playbackRate.setTargetAtTime(1,AU.c.currentTime,.3)}hud()}

/* =================== LOOP =================== */
const held={left:0,right:0,soft:0};let dasDir=0,dasT=0,arrT=0;
let riseFlash=0;
function update(dt){if(riseFlash>0)riseFlash=Math.max(0,riseFlash-dt);if(state!=='play'||!G)return;
 if(G.clearing){G.clearing.t+=dt;if(G.clearing.t>=CLEAR_T)finishClear();return}
 if(!G.cur)return;const slow=G.prismT>0?.5:1;
 if(G.mode==='sprint')G.time+=dt*slow;
 if(timed(G.mode)){G.left-=dt*slow;if(G.left<=0){G.left=0;end("Time's up");return}}
 if(G.prismT>0){G.prismT-=dt;if(G.prismT<=0){G.prismT=0;prismEnd()}}
 if(dasDir){dasT+=dt;if(dasT>DAS){arrT+=dt;while(arrT>=ARR){arrT-=ARR;if(!shift(dasDir))break}}}
 let iv=PF.gravity(G.level)*(G.prismT>0?3:1);if(held.soft)iv=Math.min(iv,.03);
 G.fall+=dt;while(G.fall>=iv){G.fall-=iv;if(softStep()){if(held.soft)G.score+=PF.softDropPoints(1)}else{G.fall=0;break}}
 if(grounded()){G.lockT+=dt;if(G.lockT>=lockDelay())lock()}else G.lockT=0}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);drawBg(now,dt);drawBoard(now);drawFx(dt);if(state==='play'){clockHud();if(Math.floor(now/120)!==Math.floor((now-dt*1000)/120))hud()}requestAnimationFrame(frame)}

/* =================== FLOW =================== */
function show(id){document.querySelectorAll('.ov').forEach(o=>o.classList.toggle('show',o.id===id))}
function banner(t){const s=$('#banner span');s.textContent=t;s.classList.remove('go');void s.offsetWidth;s.classList.add('go')}
function dailyCard(){const d=PF.dailyRules(PF.dateKey()),today=cfg.daily.key===d.key,st=PF.liveStreak(cfg.streak,d.key);
 return`<button class="mc daily" data-m="daily"><span><b>Daily #${d.day} · ${d.twist.name}</b><small>${d.twist.desc}. Same pieces for everyone today, 2 minutes.</small></span><em>${today&&cfg.daily.best?cfg.daily.best.toLocaleString():'New'}${st?`<small>${st}-day streak</small>`:''}</em></button>`}
function menu(){state=G&&state!=='over'&&G.cur?'pause':'menu';
 $('#modes').innerHTML=MODES.map(([k,n,d])=>{if(k==='daily')return dailyCard();const b=cfg.best[k];return`<button class="mc" data-m="${k}"><span><b>${n}</b><small>${d}</small></span><em>${b?(k==='sprint'?fmtT(b):b.toLocaleString()):''}</em></button>`}).join('');
 $('#bResume').hidden=state!=='pause';show('ovMenu');music('menu')}
function start(mode){ac();sfx('click');newGame(mode);document.body.classList.remove('ptime','danger');show('');state='count';held.left=held.right=held.soft=0;dasDir=0;
 if(!cfg.seen){cfg.seen=1;persist();show('ovHow');$('#bHowOk').onclick=()=>{show('');countdown()};return}countdown()}
function countdown(){let n=3;const el=$('#count');music('game');
 const tick=()=>{if(n>0){el.textContent=n;sfx('count');}else{el.textContent='GO';sfx('go')}el.classList.remove('go');void el.offsetWidth;el.classList.add('go');
  if(n-->0)setTimeout(tick,520);else setTimeout(()=>{el.textContent='';state='play'},420)};tick()}
function pause(){if(state!=='play')return;state='pause';show('ovPause');syncSound()}
function resume(){show('');state='play';last=performance.now();music('game')}
function end(title){state='over';G.cur=null;document.body.classList.remove('ptime','danger');if(AU.c)AU.lp.frequency.setTargetAtTime(18000,AU.c.currentTime,.2);
 let nb=false,big,res;
 if(G.mode==='sprint'){const done=G.lines>=PF.SPRINT_LINES;big=done?fmtT(G.time):`${G.lines}/${PF.SPRINT_LINES}`;if(done&&(!cfg.best.sprint||G.time<cfg.best.sprint)){cfg.best.sprint=G.time;nb=true}
  res=[['Time',fmtT(G.time)],['Score',G.score.toLocaleString()],['Best',cfg.best.sprint?fmtT(cfg.best.sprint):'none']]}
 else if(G.mode==='daily'){const d=G.daily;big=G.score.toLocaleString();if(cfg.daily.key!==d.key)cfg.daily={key:d.key,best:0,plays:0};
  cfg.daily.plays++;if(G.score>cfg.daily.best){cfg.daily.best=G.score;nb=G.score>0}cfg.streak=PF.updateStreak(cfg.streak,d.key);
  title=`Daily #${d.day}: ${title}`;res=[['Lines',G.lines],['Today best',cfg.daily.best.toLocaleString()],['Streak',cfg.streak.n+(cfg.streak.n===1?' day':' days')]]}
 else{big=G.score.toLocaleString();if(G.score>(cfg.best[G.mode]||0)){cfg.best[G.mode]=G.score;nb=G.score>0}res=[['Lines',G.lines],['Level',G.level],['Best',cfg.best[G.mode].toLocaleString()]]}
 res.push(['Prism Bursts',G.bursts],['Max combo',Math.max(0,G.maxCombo)],adv()||G.daily&&G.daily.twist.rise?['Stones',G.stones]:['Gems',G.gems]);persist();
 $('#endT').textContent=title;$('#endBig').textContent=big;$('#endNew').hidden=!nb;$('#endRes').innerHTML=res.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('');
 stopMusic();sfx(nb?'record':'over');setTimeout(()=>{show('ovEnd')},RM?0:700)}

/* =================== INPUT =================== */
function press(a){ac();if(a==='pause'){state==='play'?pause():state==='pause'&&$('#ovPause').classList.contains('show')&&resume();return}
 if(state!=='play'||!G||!G.cur&&a!=='prism')return;
 if(a==='left'||a==='right'){held[a]=1;dasDir=a==='left'?-1:1;dasT=0;arrT=0;shift(dasDir)}
 else if(a==='soft')held.soft=1;else if(a==='rot')rotate(1);else if(a==='ccw')rotate(-1);else if(a==='drop')hardDrop();else if(a==='hold')doHold();else if(a==='prism')prismGo()}
function release(a){if(!(a in held))return;held[a]=0;if(a==='left'||a==='right'){dasDir=held.right&&a==='left'?1:held.left&&a==='right'?-1:0;dasT=0;arrT=0}}
const KEY={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'soft',ArrowUp:'rot',KeyX:'rot',KeyZ:'ccw',ControlLeft:'ccw',Space:'drop',KeyC:'hold',ShiftLeft:'hold',ShiftRight:'hold',KeyE:'prism',KeyV:'prism',KeyP:'pause',Escape:'pause'};
addEventListener('keydown',e=>{const a=KEY[e.code];if(!a)return;e.preventDefault();if(e.repeat)return;press(a)});
addEventListener('keyup',e=>{const a=KEY[e.code];if(a)release(a)});
document.querySelectorAll('.pb').forEach(b=>{const a=b.dataset.a;b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');b.setPointerCapture(e.pointerId);press(a)});
 const up=()=>{b.classList.remove('dn');release(a)};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('contextmenu',e=>e.preventDefault())});
let tp=null;const boardEl=$('#board');boardEl.style.touchAction='none';
boardEl.addEventListener('pointerdown',e=>{ac();try{boardEl.setPointerCapture(e.pointerId)}catch(_){}tp={x:e.clientX,y:e.clientY,t:performance.now(),mx:0,moved:false}});
boardEl.addEventListener('pointermove',e=>{if(!tp||state!=='play')return;const dx=e.clientX-tp.x,steps=Math.trunc(dx/CELL)-tp.mx;if(steps){for(let i=0;i<Math.abs(steps);i++)shift(Math.sign(steps));tp.mx+=steps;tp.moved=true}
 const dy=e.clientY-tp.y;if(dy>CELL*1.2&&Math.abs(dy)>Math.abs(dx)){held.soft=1;tp.moved=true}});
addEventListener('pointerup',e=>{if(!tp)return;const dx=e.clientX-tp.x,dy=e.clientY-tp.y,dtm=performance.now()-tp.t,o=tp;tp=null;held.soft=0;
 if(state!=='play')return;if(dy>60&&dtm<260&&Math.abs(dy)>Math.abs(dx)*1.5){press('drop');return}if(dy<-60&&dtm<300&&Math.abs(dy)>Math.abs(dx)){press('hold');return}
 if(!o.moved&&Math.abs(dx)<10&&Math.abs(dy)<10&&dtm<300)press('rot')});
$('#prism').onclick=()=>press('prism');$('#holdCard').addEventListener('pointerdown',e=>{e.preventDefault();press('hold')});$('#bPause').onclick=()=>{ac();state==='play'?pause():state==='pause'?resume():null};
$('#bMusic').onclick=()=>{ac();setMusic(cfg.music?0:1);if(cfg.music)music(state==='menu'?'menu':'game',true)};$('#bSfx').onclick=()=>{ac();setSfx(cfg.sfx?0:1);sfx('click')};
for(const id of['#mMusic','#pMusic'])$(id).onclick=()=>{ac();setMusic(cfg.music?0:1)};for(const id of['#mSfx','#pSfx'])$(id).onclick=()=>{ac();setSfx(cfg.sfx?0:1);sfx('click')};
$('#modes').addEventListener('click',e=>{const b=e.target.closest('.mc');if(b)start(b.dataset.m)});
$('#bResume').onclick=()=>{sfx('click');resume()};$('#bHow').onclick=()=>{show('ovHow');$('#bHowOk').onclick=menu};
$('#bCont').onclick=resume;$('#bRestart').onclick=()=>start(G.mode);$('#bQuit').onclick=()=>{state='menu';G=null;menu()};
$('#bAgain').onclick=()=>start(G.mode);$('#bMenu2').onclick=()=>{state='menu';menu()};
$('#bCopy').onclick=e=>{const t=G.mode==='daily'?`PRISMFALL Daily #${G.daily.day} (${G.daily.twist.name}): ${$('#endBig').textContent} · ${G.lines} lines · ${G.bursts} Prism Bursts · ${cfg.streak.n}-day streak`:`PRISMFALL ${MODES.find(m=>m[0]===G.mode)[1]}: ${$('#endBig').textContent} (${G.lines} lines, ${G.bursts} Prism Bursts)`;navigator.clipboard.writeText(t).then(()=>e.target.textContent='Copied',()=>e.target.textContent='Copy failed');setTimeout(()=>e.target.textContent='Copy result',1600)};
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

/* =================== BOOT =================== */
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch');
addEventListener('resize',layout);
syncSound();layout();menu();requestAnimationFrame(frame);
document.addEventListener('pointerdown',()=>{if(ac()&&state==='menu'&&!MUS.cur)music('menu')},{once:true});
