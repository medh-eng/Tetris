/* PRISMFALL game flow: applies the core rules (core.js) to the live game, runs the loop,
   menus and input. Rules themselves (scoring, kicks, levels, stones) live in core.js and are unit-tested. */

/* =================== RULE HELPERS ON THE LIVE GAME =================== */
let pieces=PF.randomizer();
const adv=()=>!!G&&PF.hasWorlds(G.mode);
const worldOf=PF.worldOf;
const lockDelay=()=>PF.lockDelay(G.mode,G.level);
const riseEvery=()=>G.mode==='daily'?G.daily.twist.rise:PF.riseEvery(G.mode,G.level);
/* world features for levels 31+ (shards, nova, phantom, magma, pulsar); {} in other modes */
const feat=()=>G&&!G.daily?PF.features(G.mode,G.level):{};
/* give every newly settled block its settle time (Mirage fades blocks by age) */
function stamp(){for(const r of G.b)for(const c of r)if(c&&c.at==null)c.at=G.clock}
const ghostY=()=>PF.ghostY(G.b,G.cur);
const grounded=()=>PF.grounded(G.b,G.cur);
const collide=(m,x,y)=>PF.collide(G.b,m,x,y);

/* =================== GAME STATE =================== */
function newGame(mode,from){const daily=mode==='daily'?PF.dailyRules(PF.dateKey()):null;
 pieces=daily?PF.randomizer(PF.seeded(daily.seed),daily.twist.gem):PF.randomizer();const lv0=daily?daily.twist.level:from||PF.startLevel(mode);
 G={mode,b:PF.emptyBoard(),q:[],cur:null,hold:null,canHold:true,score:0,lines:0,level:lv0,startLv:lv0,combo:-1,b2b:false,
  charge:0,prismT:0,fall:0,lockT:0,resets:0,lowest:0,clearing:null,time:0,left:PF.ULTRA_SECONDS,danger:false,bursts:0,maxCombo:0,gems:0,sinceRise:0,stones:0,daily,rng:daily?PF.seeded(daily.seed^0x5bd1e995):Math.random,
  sinceMagma:0,clock:0,reveal:0,novas:0,defused:0,erupted:0,cooled:0,sinceTremor:0,sinceMirror:0,tremorDir:Math.random()<.5?-1:1,quakes:0,flips:0};
 reach();for(let i=0;i<6;i++)G.q.push(pieces.next(feat()));spawn();hud();drawSide()}
/* remember the highest level reached in a worlds mode: it unlocks Marathon world starts */
function reach(){if(adv()&&G.level>(cfg.reach||1)){cfg.reach=G.level;persist()}}
function spawn(p){p=p||G.q.shift();while(G.q.length<6)G.q.push(pieces.next(feat()));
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
function doHold(){if(!G.cur||G.clearing||!G.canHold)return;if(feat().noHold){sfx('lock');$('#holdCard').animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:180});return}const cur=PF.resetPiece(G.cur);
 const out=G.hold;G.hold=cur;sfx('hold');if(out)spawn(out);else spawn();G.canHold=false;drawSide()}
/* rising rows: obsidian stone (one gap) and, from world 8, solid magma. Returns true if it ended the game */
function maybeRise(){if(G.prismT>0)return false;const e=riseEvery(),mg=feat().magma;let rose=false;
 if(e&&G.sinceRise>=e){G.sinceRise=0;if(!PF.riseStone(G.b,Math.floor(G.rng()*COLS))){end('Crushed by stone');return true}rose=true}
 if(mg&&G.sinceMagma>=mg){G.sinceMagma=0;if(!PF.riseMagma(G.b)){end('Swallowed by magma');return true}rose=true;sfx('magma')}
 if(!rose)return false;sfx('drop',{rate:.55,vol:.8});if(!RM)shake(5);vib(25);riseFlash=.35;stamp();checkDanger();return false}
/* levels 61+: quakes shove rows sideways, mirrors flip the well. Run between pieces. */
function shifts(){const f=feat();
 if(f.tremor&&G.sinceTremor>=f.tremor){G.sinceTremor=0;PF.quake(G.b,G.tremorDir);G.quakes++;banner(G.tremorDir<0?'◀ Quake':'Quake ▶');sfx('erupt',{rate:1.6});
  if(!RM)$('#well').animate([{transform:'none'},{transform:`translateX(${G.tremorDir*10}px)`},{transform:`translateX(${-G.tremorDir*4}px)`},{transform:'none'}],{duration:300});vib([20,20,30]);G.tremorDir=Math.random()<.5?-1:1;G.reveal=Math.max(G.reveal,.5)}
 if(f.mirror&&G.sinceMirror>=f.mirror){G.sinceMirror=0;PF.mirror(G.b);G.flips++;banner('Mirror');sfx('prism');if(!RM)$('#board').animate([{transform:'scaleX(1)'},{transform:'scaleX(.04)'},{transform:'scaleX(1)'}],{duration:320,easing:'ease-in-out'});G.reveal=Math.max(G.reveal,.6)}}
/* after a piece settles (and any clear is done): pulsars at 0 erupt, then rows may rise */
function settle(){shifts();const e=PF.eruptPulsars(G.b);
 if(e){G.erupted+=e;banner('Pulsar erupts!');sfx('erupt');if(!RM)shake(8);vib([40,30,60]);riseFlash=.6;
  for(let i=0;i<Math.min(3,e*PF.PULSAR_ROWS);i++)if(!PF.riseStone(G.b,Math.floor(G.rng()*COLS))){end('Pulsar overload');return true}stamp()}
 else if(PF.minFuse(G.b)<=3)sfx('tick');
 checkDanger();return maybeRise()}
function lock(){const p=G.cur,f=feat();G.sinceRise++;if(f.magma)G.sinceMagma++;if(f.tremor)G.sinceTremor++;if(f.mirror)G.sinceMirror++;
 PF.tickPulsars(G.b);
 const visible=PF.placePiece(G.b,p,f.fuse||PF.PULSAR_FUSE);stamp();G.cur=null;G.canHold=true;
 if(!visible){end('Topped out');return}
 const rows=PF.fullRows(G.b);
 if(!rows.length){G.combo=-1;sfx('lock');if(settle())return;spawn();return}
 const blast=PF.novaRows(G.b,rows),all=rows.concat(blast).sort((a,b)=>a-b);
 const n=rows.length,{gems,stones,pulsars}=PF.countSpecial(G.b,all),prism=G.prismT>0;
 G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);
 const sc=PF.scoreClear({lines:n,level:G.level,combo:G.combo,b2b:G.b2b,gems,stones,prism,blasts:blast.length,pulsars});
 if(sc.quad)G.bursts++;G.b2b=sc.b2b;G.gems+=gems;G.stones+=stones;G.novas+=blast.length;G.defused+=pulsars;
 G.score+=sc.points;G.lines+=n;
 if(!f.noPrism)G.charge=PF.chargeAfterClear(G.charge,{lines:n,gems,combo:G.combo,prism,blasts:blast.length,pulsars});
 G.clearing={rows:all,t:0,cool:n>=PF.COOL_LINES};G.reveal=1;const quad=sc.quad,msg=sc.msg;
 sfx(quad?'burst':'clear',{n,rate:1+(n-1)*.12});if(G.combo>0)setTimeout(()=>sfx('combo',{n:G.combo,rate:1+G.combo*.06}),120);if(gems)setTimeout(()=>sfx('gem'),180);
 if(blast.length)sfx('nova');if(pulsars)setTimeout(()=>sfx('defuse'),90);
 vib(quad||blast.length?[30,30,40]:20);if(msg)banner(msg);shatter(all,quad||blast.length>0);if((quad||blast.length)&&!RM)shake(quad?9:7);hud()}
function finishClear(){const {rows,cool}=G.clearing;G.clearing=null;
 PF.clearRows(G.b,rows);
 /* a 2+ line clear cools the highest magma row */
 if(cool){const r=G.b.findIndex(row=>row[0]&&row[0].m);if(r>=0){shatter([r],false);PF.coolMagma(G.b);G.cooled++;G.score+=PF.coolPoints(G.level,G.prismT>0);sfx('cool');setTimeout(()=>banner('Magma cooled!'),380)}}
 if(PF.isEmpty(G.b)){G.score+=PF.perfectClearBonus(G.level);banner('Perfect clear!');sfx('perfect')}
 const lv=PF.levelFor(G.mode,G.lines,G.startLv);let intro=-1;
 if(lv>G.level){const w0=worldOf(G.level);G.level=lv;reach();const w=worldOf(lv),newW=adv()&&w!==w0;if(newW&&needsIntro(w))intro=w;
  setTimeout(()=>{banner(newW?`World ${w+1}: ${WORLDS[w][1]}`:lv===MAXLV&&adv()?'Final level!':'Level '+lv);sfx('level');if(newW)setTimeout(()=>banner(WORLDS[w][2]),1300)},G.lines%10<4?500:0);music('game')}
 if(G.mode==='sprint'&&G.lines>=PF.SPRINT_LINES){end('Sprint complete');return}
 if(PF.isVictory(G.mode,G.lines,G.startLv)){victory();return}
 checkDanger();hud();liveUnlocks();if(settle())return;if(spawn()&&intro>=0)worldIntro(intro,()=>{show('');state='play';last=performance.now()})}
function checkDanger(){const d=PF.inDanger(G.b);if(d!==G.danger){G.danger=d;document.body.classList.toggle('danger',d);music('game')}}
function prismGo(){if(state!=='play'||!G||G.charge<100||G.prismT>0||feat().noPrism)return;G.prismT=PRISM_T;G.charge=0;document.body.classList.add('ptime');banner('Prism Time ×2');sfx('prism');
 if(AU.c){AU.lp.frequency.setTargetAtTime(1100,AU.c.currentTime,.15);if(MUS.src)MUS.src.s.playbackRate.setTargetAtTime(.85,AU.c.currentTime,.2)}hud()}
function prismEnd(){document.body.classList.remove('ptime');if(AU.c){AU.lp.frequency.setTargetAtTime(18000,AU.c.currentTime,.3);if(MUS.src)MUS.src.s.playbackRate.setTargetAtTime(1,AU.c.currentTime,.3)}hud()}

/* =================== GEM SKINS AND LIFETIME STATS =================== */
const gameStats=g=>({mode:g.mode,lines:g.lines,bursts:g.bursts,gems:g.gems,stones:g.stones,level:g.level,maxCombo:Math.max(0,g.maxCombo)});
const todayStreak=()=>PF.liveStreak(cfg.streak,PF.dateKey());
/* everything the unlock rules look at; pass a game to see the numbers as if it had ended now */
function profile(g){const date=PF.dateKey(),gs=g&&gameStats(g);
 return{stats:gs?PF.addStats(cfg.stats,gs):cfg.stats,seasons:gs?PF.addSeasonStats(cfg.seasons,date,gs):cfg.seasons,streak:todayStreak(),date}}
/* Adds any skin earned to cfg.unlocked. Returns the ids that are new. */
function syncUnlocks(){const p=profile(),got=PF.SKINS.filter(k=>!owned(k.id)&&PF.skinUnlocked(k,p)).map(k=>k.id);cfg.unlocked.push(...got);return got}
/* Adds the finished (or quit) game to lifetime and festive-season stats, once. Returns newly unlocked skin ids. */
function record(){if(!G||G.recorded||!G.lines&&!G.score)return[];G.recorded=true;const gs=gameStats(G);
 cfg.stats=PF.addStats(cfg.stats,gs);cfg.seasons=PF.addSeasonStats(cfg.seasons,PF.dateKey(),gs);const got=syncUnlocks();persist();return got}
/* Mid-game: a banner the moment a skin is earned (it is saved when the game ends). */
function liveUnlocks(){const p=profile(G);G.told=G.told||[];
 PF.SKINS.forEach(k=>{if(!owned(k.id)&&!G.told.includes(k.id)&&PF.skinUnlocked(k,p)){G.told.push(k.id);setTimeout(()=>{banner(k.name+' skin unlocked!');sfx('gem')},1700)}})}
function useSkin(id){if(!owned(id))return;setSkin(id);persist();buildSprites();drawSide()}
const PREV={};
function skinMenu(){const box=$('#skins'),p=profile();box.innerHTML='';
 PF.SKINS.forEach(k=>{const own=owned(k.id),pr=PF.skinProgress(k,p),b=document.createElement('button');
  b.className='sk'+(own?'':' lock')+(SKIN.id===k.id?' on':'')+(k.season?' fest':'');b.dataset.s=k.id;b.setAttribute('aria-label',k.name+(own?'':' (locked: '+k.how+')'));
  if(k.season&&!own)b.insertAdjacentHTML('beforeend',`<span class="tag">${pr.open?'Until '+k.season.until:'Opens '+k.season.opens}</span>`);
  b.appendChild(PREV[k.id]=PREV[k.id]||skinPreview(k,18));
  b.insertAdjacentHTML('beforeend',`<b>${k.name}</b>`+(own?`<small>${SKIN.id===k.id?'Equipped':'Tap to use'}</small>`:!pr.open?`<small>${k.how}</small>`:
   `<small>${k.how}</small><span class="bar"><i style="width:${Math.round(pr.have/pr.need*100)}%"></i></span><small>${pr.have.toLocaleString()} / ${pr.need.toLocaleString()}</small>`));
  box.appendChild(b)})}
$('#skins').addEventListener('click',e=>{const b=e.target.closest('.sk');if(!b||!owned(b.dataset.s))return;ac();sfx('click');useSkin(b.dataset.s);skinMenu()});

/* =================== LOOP =================== */
const held={left:0,right:0,soft:0};let dasDir=0,dasT=0,arrT=0;
let riseFlash=0;
function update(dt){if(riseFlash>0)riseFlash=Math.max(0,riseFlash-dt);if(state!=='play'||!G)return;
 G.clock+=dt;if(G.reveal>0)G.reveal=Math.max(0,G.reveal-dt*.7);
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
function menu(){state=G&&state!=='over'&&G.cur?'pause':'menu';if(state==='menu')delete document.body.dataset.world;
 $('#modes').innerHTML=MODES.map(([k,n,d])=>{if(k==='daily')return dailyCard();const b=cfg.best[k];
  if(PF.modeLocked(k,cfg.reach))return`<button class="mc locked" data-m="${k}"><span><b>${n} 🔒</b><small>Reach level ${PF.APEX_UNLOCK} in Marathon, Master or Ascent to unlock.</small></span><em></em></button>`;
  return`<button class="mc" data-m="${k}"><span><b>${n}</b><small>${d}</small></span><em>${b?(k==='sprint'?fmtT(b):b.toLocaleString()):''}</em></button>`}).join('');
 $('#bResume').hidden=state!=='pause';skinMenu();show('ovMenu');music('menu')}
function start(mode,from){ac();sfx('click');if(G&&state!=='over')record();newGame(mode,from);document.body.classList.remove('ptime','danger');show('');state='count';held.left=held.right=held.soft=0;dasDir=0;
 const w=adv()?worldOf(G.level):-1,go=()=>{show('');countdown()},intro=()=>w>=0&&needsIntro(w)?worldIntro(w,go):go();
 if(!cfg.seen){cfg.seen=1;persist();show('ovHow');$('#bHowOk').onclick=intro;return}intro()}
/* World intro card: shown the first time a player reaches each world from 6 (Shardstorm) on. */
const INTRO=[,,,,,
 ['Shards and nova gems','Five-block <b>shards</b> join the falling pieces: P, U, V, T and W shapes with a cut-glass mark. Some pieces carry a white <b>nova</b> star: clear its row and it also blasts away the row below, stones included. Novas can chain.'],
 ['Fading stack','A few seconds after a gem settles it fades to faint glass. Every clear lights the whole stack up again, and so does Prism Time. Remember where your holes are.'],
 ['Rising magma','Solid <b>magma</b> rows rise from the floor. They never count as a line. Clear <b>2 or more lines at once</b> to cool the top magma row away, or blast it with a nova. The orange bar shows when the next one comes.'],
 ['Countdown gems','Some gems carry a <b>pulsar</b> with a number. It drops by one with every piece you place. Clear its row before it reaches 0, or it erupts into stone and pushes <b>2 stone rows</b> up.'],
 ['Everything at once','Shards, nova gems, mirage, magma and faster pulsars all at once. Reach level 61 to open the last sky.'],
 ['Quakes','Every few pieces a <b>quake</b> shoves each row of the stack one column sideways, if it has room. The arrow at the top of the well shows which way the next one goes and how many pieces are left.'],
 ['The well flips','Every 10 pieces the whole well <b>flips left to right</b>. Build so your stack still works the other way round. Magma rises here too.'],
 ['Darkness','You only see <b>one</b> next piece and <b>Hold is sealed</b>. Settled gems fade in half a second. Pulsars are back.'],
 ['Invisible','Settled gems <b>vanish</b> the moment they land. Only clears, quakes and pulsars give you a glimpse. <b>Prism Time is sealed</b>. Stones rise every 6 pieces.'],
 ['The final world','An invisible stack, one-piece preview, no Hold, no Prism Time, quakes, mirrors, magma, fast pulsars, stones every 5 pieces and the shortest lock in the game. Clear level 90 to win. Very few people ever will.']];
const needsIntro=w=>!!INTRO[w]&&!(cfg.intro||[]).includes(w);
function worldIntro(w,then){state='intro';cfg.intro=[...(cfg.intro||[]),w];persist();
 $('#introW').textContent=`World ${w+1} · levels ${WORLDS[w][0]}–${WORLDS[w+1]?WORLDS[w+1][0]-1:MAXLV}`;$('#introT').textContent=WORLDS[w][1];$('#introB').innerHTML=`<b>${INTRO[w][0]}.</b> ${INTRO[w][1]}`;
 $('#ovIntro .panel').dataset.w=w;show('ovIntro');sfx('level');$('#bIntroOk').onclick=()=>{sfx('click');then()}}
/* Marathon world picker: start from the first level of any world already reached */
function victory(){G.won=true;const br=$('#board').getBoundingClientRect();
 for(let i=0;i<(RM?20:220);i++){const a=Math.random()*6.28,sp=120+Math.random()*420;parts.push({x:br.left+br.width/2,y:br.top+br.height/2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-200,l:1.4+Math.random(),m:2,c:GEM[i%7],s:4+Math.random()*7,rot:0,vr:(Math.random()-.5)*10,tri:1})}
 cfg.wins=(cfg.wins||0)+1;banner('ZENITH CONQUERED');sfx('perfect');setTimeout(()=>end('Zenith conquered'),1600);state='won'}
function worldPicker(){const open=PF.unlockedWorlds(cfg.reach);
 $('#worlds').innerHTML=WORLDS.map((w,i)=>{const ok=open.includes(i),last=WORLDS[i+1]?WORLDS[i+1][0]-1:MAXLV;
  return`<button class="wc" data-w="${i}" ${ok?'':'disabled'}><i>${i+1}</i><span><b>${w[1]}</b><small>${ok?`Levels ${w[0]}–${last}`:`Reach level ${w[0]}`}</small></span></button>`}).join('');show('ovWorld')}
function countdown(){let n=3;const el=$('#count');music('game');
 const tick=()=>{if(n>0){el.textContent=n;sfx('count');}else{el.textContent='GO';sfx('go')}el.classList.remove('go');void el.offsetWidth;el.classList.add('go');
  if(n-->0)setTimeout(tick,520);else setTimeout(()=>{el.textContent='';state='play'},420)};tick()}
function pause(){if(state!=='play')return;state='pause';show('ovPause');syncSound()}
function resume(){show('');state='play';last=performance.now();music('game')}
function end(title){state='over';const won=G.won;G.cur=null;document.body.classList.remove('ptime','danger');if(AU.c)AU.lp.frequency.setTargetAtTime(18000,AU.c.currentTime,.2);
 let nb=false,big,res;
 if(G.mode==='sprint'){const done=G.lines>=PF.SPRINT_LINES;big=done?fmtT(G.time):`${G.lines}/${PF.SPRINT_LINES}`;if(done&&(!cfg.best.sprint||G.time<cfg.best.sprint)){cfg.best.sprint=G.time;nb=true}
  res=[['Time',fmtT(G.time)],['Score',G.score.toLocaleString()],['Best',cfg.best.sprint?fmtT(cfg.best.sprint):'none']]}
 else if(G.mode==='daily'){const d=G.daily;big=G.score.toLocaleString();if(cfg.daily.key!==d.key)cfg.daily={key:d.key,best:0,plays:0};
  cfg.daily.plays++;if(G.score>cfg.daily.best){cfg.daily.best=G.score;nb=G.score>0}cfg.streak=PF.updateStreak(cfg.streak,d.key);
  title=`Daily #${d.day}: ${title}`;res=[['Lines',G.lines],['Today best',cfg.daily.best.toLocaleString()],['Streak',cfg.streak.n+(cfg.streak.n===1?' day':' days')]]}
 else{big=G.score.toLocaleString();if(G.score>(cfg.best[G.mode]||0)){cfg.best[G.mode]=G.score;nb=G.score>0}res=[['Lines',G.lines],['Level',G.level],['Best',cfg.best[G.mode].toLocaleString()]]}
 res.push(['Prism Bursts',G.bursts],G.level>60&&adv()?['Quakes',G.quakes+G.flips]:G.level>30&&adv()?['Nova rows',G.novas]:['Max combo',Math.max(0,G.maxCombo)],G.level>=49&&adv()?['Pulsars defused',G.defused]:G.level>=43&&adv()?['Magma cooled',G.cooled]:adv()||G.daily&&G.daily.twist.rise?['Stones',G.stones]:['Gems',G.gems]);
 const got=record();persist();
 const us=$('#endSkin');us.hidden=!got.length;us.innerHTML=got.map(id=>{const k=PF.skinById(id);return`<div><span><small>New gem skin</small><b>${k.name}</b></span><button class="btn" data-s="${id}">Use it</button></div>`}).join('');
 $('#ovEnd .panel').classList.toggle('won',!!won);$('#endT').textContent=title;$('#endBig').textContent=big;$('#endNew').hidden=!nb;$('#endRes').innerHTML=res.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('');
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
$('#modes').addEventListener('click',e=>{const b=e.target.closest('.mc');if(!b)return;if(b.classList.contains('locked')){sfx('lock');b.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:200});return}if(b.dataset.m==='marathon'&&PF.unlockedWorlds(cfg.reach).length>1){sfx('click');worldPicker();return}start(b.dataset.m)});
$('#worlds').addEventListener('click',e=>{const b=e.target.closest('.wc');if(b&&!b.disabled)start('marathon',WORLDS[+b.dataset.w][0])});
$('#bWorldBack').onclick=()=>{sfx('click');menu()};
$('#bResume').onclick=()=>{sfx('click');resume()};$('#bHow').onclick=()=>{show('ovHow');$('#bHowOk').onclick=menu};
$('#bCont').onclick=resume;$('#bRestart').onclick=()=>start(G.mode,G.startLv);$('#bQuit').onclick=()=>{record();state='menu';G=null;menu()};
$('#bAgain').onclick=()=>start(G.mode,G.startLv);$('#bMenu2').onclick=()=>{state='menu';menu()};
$('#bCopy').onclick=e=>{const b=e.target,t=G.mode==='daily'?`PRISMFALL Daily #${G.daily.day} (${G.daily.twist.name}): ${$('#endBig').textContent} · ${G.lines} lines · ${G.bursts} Prism Bursts · ${cfg.streak.n}-day streak`:`PRISMFALL ${MODES.find(m=>m[0]===G.mode)[1]}: ${$('#endBig').textContent} (level ${G.level}, ${G.lines} lines${G.won?', ZENITH CONQUERED':''})`;
 const done=m=>{b.textContent=m;setTimeout(()=>b.textContent='Share result',1600)},copy=()=>navigator.clipboard.writeText(t).then(()=>done('Copied'),()=>done('Copy failed'));
 const S=NATIVE&&window.Capacitor.Plugins.Share;if(S){S.share({text:t}).catch(()=>{});return}
 if(navigator.share&&matchMedia('(pointer: coarse)').matches){navigator.share({text:t}).catch(()=>{});return}copy()};
$('#endSkin').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;sfx('click');useSkin(b.dataset.s);b.textContent='Equipped';b.disabled=true});
for(const id of['#mVib','#pVib'])$(id).onclick=()=>{cfg.haptics=cfg.haptics?0:1;persist();syncSound();vib(25)};
$('#bAbout').onclick=()=>{sfx('click');$('#ver').textContent='v'+VERSION;show('ovAbout')};$('#bAboutOk').onclick=()=>{sfx('click');menu()};
/* leaving the app or tab: pause the game and silence all audio until the player comes back */
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(AU.c)AU.c.suspend().catch(()=>{})}else if(AU.c)AU.c.resume().catch(()=>{})});

/* =================== BOOT =================== */
/* offline play for the web build (the Android app already has every file inside it) */
if(!NATIVE&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* testing aid for the web build: open index.html?unlock to reach every world and mode */
if(/[?&]unlock\b/.test(location.search)){cfg.reach=PF.MAXLV;persist()}
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch');
addEventListener('resize',layout);
if(syncUnlocks().length)persist();
syncSound();layout();menu();requestAnimationFrame(frame);
document.addEventListener('pointerdown',()=>{if(ac()&&state==='menu'&&!MUS.cur)music('menu')},{once:true});
