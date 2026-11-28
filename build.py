import re,sys
SRC='/home/claude/bujursatoru-glitch/dragon-slayer/index.html';OUT='/home/claude/m1/index.html';D='/home/claude/mwu/'
s=open(SRC,encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,('PATCH MISS',old[:80],s.count(old));s=s.replace(old,new)
# --- small, exact changes inside the main script so that 50 extra maps do not disturb the old stages ---
rep("const MODE=i=>STAGES[i]&&STAGES[i].mode||null;","const MODE=i=>STAGES[i]&&STAGES[i].mode||null;const TIER=i=>STAGES[i]&&STAGES[i].tier!=null?STAGES[i].tier:i;")
rep("T=THEME[ART(this.a)],r=this.rng","T=(STAGES[this.a]&&STAGES[this.a].theme)||THEME[ART(this.a)],r=this.rng")
rep("dm=10+L.i*2;","dm=10+TIER(L.i)*2;")
rep("this.hurt(12+G.lvl.i*2,","this.hurt(12+TIER(G.lvl.i)*2,")
rep("function retry(){const L=G.lvl;if(MODE(L.i)){startLevel(L.i);return}","function retry(){const L=G.lvl;if(MODE(L.i)&&MODE(L.i)!=='world'){startLevel(L.i);return}")
rep("[grade]*(i+1);","[grade]*(TIER(i)+1);")
rep("this.maxHp=this.hp=Math.round(c.hp*G.hpMul*DF().hp);this.dmg=Math.round(c.dmg*DF().dmg);","this.maxHp=this.hp=Math.round(c.hp*G.hpMul*DF().hp*(G.wS||1));this.dmg=Math.round(c.dmg*DF().dmg*(G.wD||1));")
rep("if(s.sw.elem==='bane'&&e.c.boss)d*=1.4;","if(s.sw.elem==='bane'&&e.c.boss)d*=1.4;if(s.wx&&s.wx.boss&&(e.c.boss||e.c.mini))d*=1+s.wx.boss;")
rep("weak:(B.m||1)>1,chain:a.chain});","weak:(B.m||1)>1,chain:a.chain});if(r&&r!==-1&&window.MWU)MWU.onHit(this,e,d,crit,a);")
rep("const i=m.r.i;SAVE.prog=Math.max(SAVE.prog,Math.min(7,i+2));","const i=m.r.i;if(!MODE(i))SAVE.prog=Math.max(SAVE.prog,Math.min(7,i+2));")
rep("R=D.c&&D.c.pal==='silver'?DRGS:DRG","R=(D.c&&window.DRGX&&DRGX[D.c.pal])||(D.c&&D.c.pal==='silver'?DRGS:DRG)")
rep("label((this.c.pal==='silver'?'AURELIA':'DRAVOK')+' IS DOWN!'","label((this.c.dn||(this.c.pal==='silver'?'AURELIA':'DRAVOK'))+' IS DOWN!'")
rep("AU.music(A.key==='dravok'?'dragon':'boss')","AU.music(A.key==='dravok'||ENEMY[A.key].dmus?'dragon':'boss')")
rep("b0=B.si!=null?t('c.stage',{n:B.si+1}):t('c.guardian')","b0=B.si!=null?(STAGES[B.si].wl||t('c.stage',{n:B.si+1})):t('c.guardian')")
rep("key=e.sword+'|'+e.armor;if(HKEY[ch]===key&&HSHEET[ch])return;const H=HERO[ch];HSHEET[ch]=bakeAll(H.rig(SWORDS[e.sword],ARMORS[e.armor]),H.anims,HFW,HFH,HOX,HOY);HKEY[ch]=key}","key=e.sword+'|'+e.armor+(window.MWU&&MWU.lookKey?MWU.lookKey(ch):'');if(HKEY[ch]===key&&HSHEET[ch])return;const H=HERO[ch];let R=H.rig(SWORDS[e.sword],ARMORS[e.armor]);if(window.MWU&&MWU.dress)R=MWU.dress(ch,R,e);HSHEET[ch]=bakeAll(R,H.anims,HFW,HFH,HOX,HOY);HKEY[ch]=key;if(window.MWU&&MWU.dressed)MWU.dressed(ch,H,e,R)}")
rep('<meta name="theme-color" content="#07050c">','<meta name="theme-color" content="#5a0c12">')
rep('<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">','<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png"><link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">')
js=''.join(open(D+f,encoding='utf-8').read()+'\n' for f in ['w1-data.js','w2-core.js','w3-maps.js','w5-visual.js','w4-ui.js'])
mod='''<script>
/* =====================================================================
   DRAGON SLAYER | MASSIVE WORLD UPDATE
   50 maps in 10 regions, Lobby World, Tio the blacksmith, crafting, new equipment,
   pets and eggs, Bian the merchant, quests, Hall of Legends.
   Loaded after the game, the story engine, 1 VS 1 and the netcode. It wraps existing
   functions and adds data; no old stage, save field, login or database path is removed.
   All new progress lives under SAVE.w and travels with the existing local and cloud save.
   Server-checked parts (Dragon Egg roll, Bian, Hall of Legends) call Cloud Functions when
   they are deployed and fall back to this device when they are not.
   ===================================================================== */
(function(){'use strict';
if(typeof UI==='undefined'||typeof STAGES==='undefined'||typeof SAVE==='undefined')return;
'''+js+'''})();
</script>
'''
anchor="<script>\n/* =====================================================================\n   DRAGON SLAYER | BOOT, ACCOUNT STATUS"
assert s.count(anchor)==1;s=s.replace(anchor,mod+anchor)
css=open(D+'world.css',encoding='utf-8').read()
assert s.count('</style>\n</head>')==1 or s.count('</head>')==1
s=s.replace('</head>','<style id="mwu-css">\n'+css+'</style>\n</head>',1)
open(OUT,'w',encoding='utf-8').write(s)
open('/tmp/mwu.js','w').write("(function(){'use strict';\n"+js+"})();")
print('built',len(s))
