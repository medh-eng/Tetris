/* PRISMFALL shared browser setup: DOM helper, constants, saved settings and the live game state.
   Loaded after core.js and before audio.js, render.js and game.js (plain scripts, shared global scope). */
const $=s=>document.querySelector(s);
const {COLS,ROWS,HID,SHAPES,MODES,WORLDS,MAXLV,PRISM_T}=PF;
const fmtT=PF.fmtTime;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* gem colours of the equipped skin: I O T S Z J L, 7 = obsidian stone, 8-12 = shards P U V T5 W, 13 = magma.
   Set by setSkin() from core.js SKINS */
let GEM=PF.SKINS[0].colors.slice(),SKIN=PF.SKINS[0];
/* input repeat and timings (seconds) */
const DAS=.15,ARR=.04,CLEAR_T=.34;

let cfg={music:1,sfx:1,best:{marathon:0,master:0,ascent:0,apex:0,ultra:0,sprint:0},seen:0,daily:{key:'',best:0,plays:0},streak:{last:'',n:0},reach:1,intro:[],skin:'crystal',unlocked:['crystal'],stats:PF.emptyStats(),seasons:{},haptics:1,wins:0};
const timed=m=>m==='ultra'||m==='daily'; /* two-minute score attack modes */
try{Object.assign(cfg,JSON.parse(localStorage.getItem('prismfall1')||'{}'))}catch(e){}
cfg.stats={...PF.emptyStats(),...cfg.stats};if(!Array.isArray(cfg.unlocked))cfg.unlocked=['crystal'];if(!cfg.seasons||typeof cfg.seasons!=='object')cfg.seasons={};
/* a skin stays unlocked once earned, even after its season ends or a Daily streak breaks */
const owned=id=>cfg.unlocked.includes(id);
function setSkin(id){SKIN=PF.skinById(owned(id)?id:'crystal');GEM=SKIN.colors.slice();cfg.skin=SKIN.id}
setSkin(cfg.skin);
const persist=()=>{try{localStorage.setItem('prismfall1',JSON.stringify(cfg))}catch(e){}};

/* G = the running game (null in the menu); state = 'menu' | 'count' | 'play' | 'pause' | 'over' */
let G=null,state='menu';
const VERSION='1.3.0';
/* true inside the Android app (Capacitor); false in a browser */
const NATIVE=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
