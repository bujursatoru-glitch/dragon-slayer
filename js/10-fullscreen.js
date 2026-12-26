/* =====================================================================
   FULLSCREEN TOTAL  |  rasa aplikasi Android, fullscreen sejak awal
   - Fullscreen selalu diminta LANGSUNG di dalam gesture pemain (pointerup / touchend / click), tidak pernah dari timer,
     jadi tidak diblokir browser.
   - PWA terpasang (manifest display: fullscreen) sudah tampil penuh sejak dibuka, tanpa tombol apa pun.
   - Di tab browser, Chrome mewajibkan satu sentuhan: gerbang MULAI FULLSCREEN (#fsgate) muncul di atas layar loading,
     loading tetap berjalan dan terlihat di belakangnya. Setelah itu fullscreen dijaga sampai gameplay.
   - Setelah sentuhan itu, layar loading langsung lanjut ke menu utama begitu siap (tanpa ketukan kedua), kecuali
     pemain masih harus memilih login, main tanpa akun, atau coba lagi.
   - Sentuhan pada login Google, bagikan, salin, dan undang tidak pernah dipakai untuk fullscreen: browser hanya memberi
     satu izin per sentuhan, dan popup login harus mendapatkannya.
   - Tombol MULAI PETUALANGAN di layar loading tetap masuk fullscreen bila gerbang tidak dipakai (seperti sebelumnya).
   - Tombol masuk permainan (Main, 1 VS 1, Multipemain, stage, Dungeon, Boss Raid, PvP, Ulangi, Lanjut) memicu fullscreen.
   - startLevel dibungkus: semua mode yang memuat level ikut masuk fullscreen. Bila tidak ada gesture (mis. tamu
     multipemain yang levelnya dimulai host), fullscreen dipasang pada sentuhan berikutnya.
   - Setelah bermain, bila fullscreen lepas (gestur Kembali Android, pindah aplikasi), sentuhan berikutnya memasangnya lagi.
   - Orientasi dikunci ke landscape bila didukung; bila gagal, rotasi CSS bawaan game tetap menangani tampilan.
   - Mengikuti pengaturan "Layar penuh otomatis". Hanya untuk perangkat sentuh; desktop tidak berubah.
   Modul ini hanya membungkus fungsi yang ada dan tidak menyentuh akun, Firebase, multipemain, atau sistem game.
   ===================================================================== */
(function(){'use strict';
if(typeof UI==='undefined')return;
const D=document,E=D.documentElement,mm=q=>{try{return matchMedia(q).matches}catch(e){return false}};
const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement||null;
const canFS=()=>!!(E.requestFullscreen||E.webkitRequestFullscreen)&&D.fullscreenEnabled!==false&&D.webkitFullscreenEnabled!==false;
const appFull=()=>mm('(display-mode: fullscreen)');
const installed=()=>appFull()||mm('(display-mode: standalone)')||navigator.standalone===true;
const touch=()=>!!UI.isTouch||mm('(pointer:coarse)')||'ontouchstart'in window;
const autoOn=()=>{try{const v=SAVE.set.autoFS;return v!==0&&v!==false}catch(e){return true}};
const S={armed:false,pending:null,fails:0,hinted:false,stop:false,ins:[]};
/* some phones and app wrappers throw the page out of fullscreen right away; asking again on every tap made the whole screen blink.
   Three automatic entries within 45 s: stop asking for this session, the manual button stays. */
function flap(){const n=performance.now();S.ins.push(n);if(S.ins.length>3)S.ins.shift();if(S.ins.length===3&&n-S.ins[0]<45000)S.stop=true}

/* landscape lock with legacy fallbacks; never throws */
function lockLand(){let p=null;
  try{const o=screen.orientation;if(o&&o.lock)p=o.lock('landscape')}catch(e){p=null}
  if(p&&p.then)return p.then(()=>true,()=>false);
  try{const f=screen.lockOrientation||screen.mozLockOrientation||screen.msLockOrientation;if(f)return Promise.resolve(!!f.call(screen,'landscape'))}catch(e){}
  return Promise.resolve(false)}
window.tryLock=lockLand;

/* Android reports the new size a little late after fullscreen/rotation, so lay out again a few times */
function relayout(){if(typeof resize!=='function')return;try{resize()}catch(e){}setTimeout(()=>{try{resize()}catch(e){}},180);setTimeout(()=>{try{resize()}catch(e){}},480)}

const PH={
  'Fullscreen is not available':'Layar penuh tidak tersedia',
  'Tap Share, then Add to Home Screen':'Ketuk Bagikan, lalu Tambahkan ke Layar Utama',
  'Open the browser menu, then Install app or Add to Home screen':'Buka menu browser, lalu Instal aplikasi atau Tambahkan ke Layar utama'};
function fallback(){if(S.hinted||installed())return;S.hinted=true;lockLand();
  let n=0;try{n=+localStorage.getItem('ds_fs_hint')||0;if(n>=3)return;localStorage.setItem('ds_fs_hint',n+1)}catch(e){}
  try{const P=LOC.id._phrase||(LOC.id._phrase={});for(const k in PH)if(P[k]==null)P[k]=PH[k]}catch(e){}
  const ios=/iP(hone|od|ad)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const show=()=>{if(D.getElementById('bootx')){setTimeout(show,600);return}try{UI.toast('Fullscreen is not available',ios?'Tap Share, then Add to Home Screen':'Open the browser menu, then Install app or Add to Home screen')}catch(e){}};setTimeout(show,500)}

/* must be called synchronously from a player gesture. quiet=true: a failure is not counted (no gesture was guaranteed) */
function enter(quiet){
  if(fsEl()||appFull()){lockLand();return Promise.resolve(true)}
  if(!canFS()){if(!quiet)fallback();return Promise.resolve(false)}
  if(S.pending)return S.pending;
  if(S.stop&&quiet!==0)return Promise.resolve(false);
  try{const ua=navigator.userActivation;if(ua&&!ua.isActive)return Promise.resolve(false)}catch(e){}
  let p;
  try{if(E.requestFullscreen)p=E.requestFullscreen({navigationUI:'hide'});
    else{E.webkitRequestFullscreen();p=new Promise((ok,no)=>setTimeout(()=>fsEl()?ok():no(),350))}}
  catch(e){p=Promise.reject(e)}
  S.pending=Promise.resolve(p).then(()=>{S.fails=0;flap();lockLand().then(relayout);relayout();try{UI.touchVis()}catch(e){}return true},
    ()=>{if(!quiet&&++S.fails>=2)fallback();return false}).then(r=>{S.pending=null;return r});
  return S.pending}

/* existing hooks now use the gesture-safe version */
UI.goFull=function(){return enter(0)};
UI.autoFull=function(){S.armed=true;S.fails=0;if(touch()&&autoOn())enter(false)};

/* every way into a level (story, Dungeon, Boss Raid, PvP duel, survival, multiplayer) goes through startLevel */
if(typeof window.startLevel==='function'){const sl0=window.startLevel;
  window.startLevel=function(){S.armed=true;S.fails=0;
    try{const ua=navigator.userActivation;if(touch()&&autoOn()&&!fsEl()&&ua&&ua.isActive)enter(true)}catch(e){}
    return sl0.apply(this,arguments)}}
{const sh=UI.show;UI.show=function(n){if(n==='hud'||n==='load')S.armed=true;return sh.apply(this,arguments)}}

/* buttons that start or return to play; matched by action name or by label so new modes are covered too */
const PLAY_A=/^(play|mp|stage|next|retry|resume|couch|solo|mode|netstart|ready|continue|start|duel|pv|vs|1v1|raid|boss|dungeon|arena|surv|rush)/i;
const PLAY_T=/^\s*(main|play|mulai|start|lanjut(kan)?|continue|ulangi|retry|1\s*vs\s*1|pvp|dungeon|boss\s*raid|multipemain|multiplayer)\b/i;
/* actions that need the tap's own permission (popup login, share sheet, clipboard) or that live on the loading screen */
const SENS_A=/^(login|logout|sign|google|invite|pvinvite|pvcopy|copy|share|link|unlink|export|import|del)/i;
const SENS_T=/google|login|logout|keluar akun|bagikan|share|salin|copy|undang|invite/i;
function isSensitive(el){if(el.tagName==='A'&&el.getAttribute('href'))return true;if(el.closest('#bootx'))return true;
  const a=(el.dataset&&el.dataset.a)||'';return (a&&SENS_A.test(a))||SENS_T.test(el.textContent||'')}
function onTap(e){
  if(e.type==='pointerup'&&e.pointerType==='mouse')return;
  if(!touch()||!autoOn()||fsEl()||appFull())return;
  const tg=e.target;if(!tg||!tg.closest)return;
  if(tg.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(tg.closest('#fsgate,#dsac'))return;
  const el=tg.closest('[data-a],button,a');
  if(el&&isSensitive(el))return;
  if(el&&!el.disabled){const a=(el.dataset&&el.dataset.a)||'';
    if((a&&PLAY_A.test(a.split(':')[0]))||PLAY_T.test(el.textContent||'')){S.armed=true;S.fails=0}}
  if(!S.armed||S.fails>=3)return;
  enter(e.type!=='click')}
addEventListener('pointerup',onTap,{capture:true,passive:true});
addEventListener('touchend',onTap,{capture:true,passive:true});
addEventListener('click',onTap,true);

/* MULAI FULLSCREEN gate (static markup near #bootx, its own tiny script requests fullscreen inside the tap) */
function gateTapped(){S.armed=true;S.fails=0;setTimeout(()=>{if(!fsEl()&&!appFull()){S.fails=2;fallback()}else lockLand().then(relayout)},900)}
if(window.DS_FSGATE&&DS_FSGATE.tapped)gateTapped();
addEventListener('ds-fsgate',gateTapped);

/* after the player's first tap (gate) or inside the installed app, go from loading straight to the main menu when ready */
if(window.BOOTX){let since=0;const iv=setInterval(()=>{const B=window.BOOTX;if(!B||B.started){clearInterval(iv);return}
  const go=(window.DS_FSGATE&&DS_FSGATE.tapped)||(touch()&&installed());if(!go){since=0;return}
  let st=null;try{st=B.stage()}catch(e){}
  if(st&&st.btn==='start'&&st.ok&&!st.extra&&B.shown>=99.5){if(!since)since=performance.now();else if(performance.now()-since>900){clearInterval(iv);try{B.start()}catch(e){}}}else since=0},150)}

/* MULAI PETUALANGAN already enters fullscreen inside its tap; from then on the session stays in fullscreen */
if(window.BOOTX&&typeof BOOTX.start==='function'){const st0=BOOTX.start;BOOTX.start=function(){if(!this.started){S.armed=true;S.fails=0}return st0.apply(this,arguments)}}

/* keep layout right whenever fullscreen changes (also when the player leaves it) */
const autoWorks=()=>autoOn()&&canFS()&&S.fails<2&&S.armed&&!S.stop;
const fsChange=()=>{if(fsEl())lockLand();relayout();const f=D.getElementById('fsfab');if(f&&!fsEl()&&autoWorks())f.classList.remove('on')};
D.addEventListener('fullscreenchange',fsChange);D.addEventListener('webkitfullscreenchange',fsChange);
if(appFull()||installed())lockLand();

/* the manual fullscreen buttons (#fsBtn, #fsfab) stay only as a fallback: hidden while automatic fullscreen works */
{const tv=UI.touchVis;if(tv)UI.touchVis=function(){tv.apply(this,arguments);const b=D.getElementById('fsBtn');
  if(b&&(appFull()||(autoOn()&&canFS()&&S.fails<2)))b.classList.remove('show')}}

window.FSX={enter,lockLand,state:S};
})();
