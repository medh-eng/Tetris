/* PRISMFALL shared browser setup: DOM helper, constants, saved settings and the live game state.
   Loaded after core.js and before audio.js, render.js and game.js (plain scripts, shared global scope). */
const $=s=>document.querySelector(s);
const {COLS,ROWS,HID,SHAPES,MODES,WORLDS,MAXLV,PRISM_T}=PF;
const fmtT=PF.fmtTime;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* gem colours: I O T S Z J L, index 7 = obsidian stone */
const GEM=['#45e6ff','#ffd84a','#b46bff','#3cf08c','#ff3b5c','#3d6bff','#ff8a1f','#6e7391'];
/* input repeat and timings (seconds) */
const DAS=.15,ARR=.04,CLEAR_T=.34;

let cfg={music:1,sfx:1,best:{marathon:0,master:0,ultra:0,sprint:0},seen:0,daily:{key:'',best:0,plays:0},streak:{last:'',n:0}};
const timed=m=>m==='ultra'||m==='daily'; /* two-minute score attack modes */
try{Object.assign(cfg,JSON.parse(localStorage.getItem('prismfall1')||'{}'))}catch(e){}
const persist=()=>{try{localStorage.setItem('prismfall1',JSON.stringify(cfg))}catch(e){}};

/* G = the running game (null in the menu); state = 'menu' | 'count' | 'play' | 'pause' | 'over' */
let G=null,state='menu';
