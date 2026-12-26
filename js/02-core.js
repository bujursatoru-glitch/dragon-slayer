'use strict';
/* ===== LOCALIZATION: one table per language (the locale-en and locale-id blocks in index.html) ===== */
const LOC={en:{},id:{}};for(const l of['en','id']){try{LOC[l]=JSON.parse(document.getElementById('locale-'+l).textContent)}catch(e){}}
let LANG='en';
function setLang(l){LANG=(l==='id'||l==='en')?l:'en';document.documentElement.lang=LANG}
function t(k,v){let s=LOC[LANG][k];if(s==null)s=LOC.en[k];if(s==null)return k;if(v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!=null?v[n]:m);return s}
const TXR=[[/^Joining room (\w+)\u2026?$/,'p.joining',m=>({c:m[1]})],[/^Secrets found: (\d+) of (\d+)$/,'p.secrets',m=>({a:m[1],b:m[2]})]];
function tx(s){if(s==null||s===''||LANG==='en')return s;s=String(s);const P=LOC[LANG]._phrase||{};if(P[s]!=null)return P[s];for(const[r,k,f]of TXR){const m=s.match(r);if(m)return t(k,f(m))}return s}
function trc(s){if(LANG==='en'||typeof s!=='string')return s;const C=LOC[LANG]._canvas||{};if(C[s]!=null)return C[s];const m=s.match(/^\+(\d+) POTION$/);return m?t('c.potion',{n:m[1]}):s}
const NM={sword:i=>t('sw.'+i),swordD:i=>t('sw.'+i+'.d'),armor:i=>t('ar.'+i),armorD:i=>t('ar.'+i+'.d'),skill:i=>t('sk.'+i),skillD:i=>t('sk.'+i+'.d'),ach:i=>t('ac.'+i),achD:i=>t('ac.'+i+'.d'),
  stage:i=>t('st.'+i),line:i=>t('st.'+i+'.l'),enemy:k=>t('en.'+k),bossD:k=>{const v=t('en.'+k+'.d');return v==='en.'+k+'.d'?'':v},tip:()=>t('tip.'+(Math.random()*12|0))};
/* ===== SAM & SYA: DRAGON SLAYER  |  core utilities ===== */
const TAU=Math.PI*2,DEG=Math.PI/180,TPF=3,TILE=16;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const rndi=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const chance=p=>Math.random()<p;
function mulberry(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex=h=>{const n=parseInt(h.slice(1),16);return(0xff000000|((n&255)<<16)|(n&0xff00)|((n>>16)&255))>>>0};
const css=c=>'#'+((c&255)<<16|(c&0xff00)|(c>>16&255)).toString(16).padStart(6,'0');
const mul=(c,f)=>{const r=clamp((c&255)*f,0,255)|0,g=clamp((c>>8&255)*f,0,255)|0,b=clamp((c>>16&255)*f,0,255)|0;return(0xff000000|b<<16|g<<8|r)>>>0};
const mixc=(a,b,t)=>{const r=lerp(a&255,b&255,t)|0,g=lerp(a>>8&255,b>>8&255,t)|0,bl=lerp(a>>16&255,b>>16&255,t)|0;return(0xff000000|bl<<16|g<<8|r)>>>0};
const RAMP=new Map();
/* register a 3-tone material; pixels drawn in `base` get top-lit shading automatically */
function mat(base,hi,sh){const b=hex(base);RAMP.set(b,[hi?hex(hi):mul(b,1.28),sh?hex(sh):mul(b,.68)]);return b}
const OUTL=hex('#1a1224');
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ctx2d(c){const x=c.getContext('2d');x.imageSmoothingEnabled=false;return x}

/* ---- pixel buffer: every sprite in the game is plotted through this ---- */
class PB{
  constructor(w,h){this.w=w;this.h=h;this.d=new Uint32Array(w*h);this.rb()}
  rb(){this.x0=this.w;this.y0=this.h;this.x1=-1;this.y1=-1}
  clear(){if(this.x1>=0){for(let y=this.y0;y<=this.y1;y++)this.d.fill(0,y*this.w+this.x0,y*this.w+this.x1+1)}this.rb()}
  set(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return;this.d[y*this.w+x]=c;if(x<this.x0)this.x0=x;if(x>this.x1)this.x1=x;if(y<this.y0)this.y0=y;if(y>this.y1)this.y1=y}
  get(x,y){return x<0||y<0||x>=this.w||y>=this.h?0:this.d[y*this.w+x]}
  rect(x,y,w,h,c){x=Math.round(x);y=Math.round(y);for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,c)}
  stamp(x,y,t,c){x=Math.round(x);y=Math.round(y);
    if(t<=1)this.set(x,y,c);
    else if(t===2){this.set(x,y,c);this.set(x+1,y,c);this.set(x,y+1,c);this.set(x+1,y+1,c)}
    else if(t===3){this.set(x,y,c);this.set(x-1,y,c);this.set(x+1,y,c);this.set(x,y-1,c);this.set(x,y+1,c)}
    else{const r=t/2,r2=r*r;for(let j=-Math.ceil(r);j<=r;j++)for(let i=-Math.ceil(r);i<=r;i++)if((i+.0)*(i+.0)+(j+.0)*(j+.0)<=r2+.3)this.set(x+i,y+j,c)}}
  line(x0,y0,x1,y1,c,t=1){const dx=x1-x0,dy=y1-y0,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));for(let i=0;i<=n;i++)this.stamp(x0+dx*i/n,y0+dy*i/n,t,c)}
  disc(cx,cy,r,c){this.ell(cx,cy,r,r,c)}
  ell(cx,cy,rx,ry,c){for(let j=-Math.ceil(ry);j<=ry;j++)for(let i=-Math.ceil(rx);i<=rx;i++)if(i*i/(rx*rx+.01)+j*j/(ry*ry+.01)<=1.05)this.set(cx+i,cy+j,c)}
  poly(pts,c){let ymin=1e9,ymax=-1e9;for(const p of pts){ymin=Math.min(ymin,p[1]);ymax=Math.max(ymax,p[1])}
    for(let y=Math.round(ymin);y<=Math.round(ymax);y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
      xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.round(xs[i]);x<=Math.round(xs[i+1]);x++)this.set(x,y,c)}}
  bmp(rows,pal,dx,dy,flip){for(let j=0;j<rows.length;j++){const r=rows[j];for(let i=0;i<r.length;i++){const c=pal[r[i]];if(c)this.set(dx+(flip?r.length-1-i:i),dy+j,c)}}}
  /* top/front lighting using registered ramps */
  shade(){if(this.x1<0)return;const w=this.w,d=this.d,m=SCR;for(let y=this.y0;y<=this.y1;y++)for(let x=this.x0;x<=this.x1;x++){const i=y*w+x,c=d[i];m[i]=0;if(!c)continue;const r=RAMP.get(c);if(!r)continue;
      const up=y>0?d[i-w]:0,fr=x<w-1?d[i+1]:0,dn=y<this.h-1?d[i+w]:0,bk=x>0?d[i-1]:0;
      if(!up||(!fr&&dn))m[i]=1;else if((!dn&&up&&y>1&&d[i-2*w])||(!bk&&fr&&x<w-2&&d[i+2]))m[i]=2}
    for(let y=this.y0;y<=this.y1;y++)for(let x=this.x0;x<=this.x1;x++){const i=y*w+x;if(m[i]===1)d[i]=RAMP.get(d[i])[0]}
    for(let y=this.y0;y<=this.y1;y++)for(let x=this.x0;x<=this.x1;x++){const i=y*w+x;if(m[i]===2){const r=RAMP.get(d[i]);if(r)d[i]=r[1]}}}
  /* draw `s` over this buffer, leaving a dark seam where it overlaps existing pixels */
  comp(s,seam){if(s.x1<0)return;const w=this.w,d=this.d,sd=s.d;
    if(seam)for(let y=s.y0;y<=s.y1;y++)for(let x=s.x0;x<=s.x1;x++){const i=y*w+x;if(!sd[i])continue;
      if(x>0&&!sd[i-1]&&d[i-1])d[i-1]=seam;if(x<w-1&&!sd[i+1]&&d[i+1])d[i+1]=seam;if(y>0&&!sd[i-w]&&d[i-w])d[i-w]=seam;if(y<this.h-1&&!sd[i+w]&&d[i+w])d[i+w]=seam}
    for(let y=s.y0;y<=s.y1;y++)for(let x=s.x0;x<=s.x1;x++){const i=y*w+x;if(sd[i])this.set(x,y,sd[i])}}
  outline(c){const w=this.w,h=this.h,d=this.d,add=[];for(let y=Math.max(0,this.y0-1);y<=Math.min(h-1,this.y1+1);y++)for(let x=Math.max(0,this.x0-1);x<=Math.min(w-1,this.x1+1);x++){const i=y*w+x;if(d[i])continue;
      if((x>0&&d[i-1])||(x<w-1&&d[i+1])||(y>0&&d[i-w])||(y<h-1&&d[i+w]))add.push(x,y)}
    for(let i=0;i<add.length;i+=2){const x=add[i],y=add[i+1],j=y*w+x,dn=y<h-1?d[j+w]:0,rt=x<w-1?d[j+1]:0;this.set(x,y,dn&&!(y>0&&d[j-w])?mixc(c,dn,.34):rt&&!(x>0&&d[j-1])?mixc(c,rt,.18):c)}}
  put(ctx,dx,dy){ctx.putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer,this.d.byteOffset,this.w*this.h*4),this.w,this.h),dx,dy)}
  toCanvas(){const c=mkCanvas(this.w,this.h);this.put(ctx2d(c),0,0);return c}
}
const SCR=new Uint8Array(512*512);

/* ---- 3x5 bitmap font ---- */
const GLY={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
 0:'75557',1:'26227',2:'61247',3:'61216',4:'55711',5:'74616',6:'34757',7:'71222',8:'75757',9:'75716','!':'22202','?':'61202','.':'00002',',':'00024',':':'02020','-':'00700','+':'02720','/':'11244',"'":'22000','%':'51245','&':'25253','(':'12221',')':'42224','*':'05250','<':'12421','>':'42124'};
const FONTC={};
function fontCanvas(col){let c=FONTC[col];if(c)return c;const ks=Object.keys(GLY);c=mkCanvas(ks.length*4,5);const x=ctx2d(c);x.fillStyle=col;ks.forEach((k,i)=>{const g=GLY[k];for(let r=0;r<5;r++)for(let b=0;b<3;b++)if(+g[r]&(4>>b))x.fillRect(i*4+b,r,1,1)});c.idx={};ks.forEach((k,i)=>c.idx[k]=i);return FONTC[col]=c}
function txtW(s,sc=1){return s.length*4*sc-sc}
/* al: 0 left, 1 center, 2 right */
/* PERF8: each letter cell holds the letter with its three shadow copies already under it, so a letter is one drawImage instead of four. Same pixels: the cells are 4x6 and never overlap. */
const GLC={};function glyphAtlas(col,sh){const k=col+'\u0001'+(sh||'');let c=GLC[k];if(c)return c;const f=fontCanvas(col);c=mkCanvas(f.width+1,6);const x=ctx2d(c);if(sh){const d=fontCanvas(sh);x.drawImage(d,1,0);x.drawImage(d,0,1);x.drawImage(d,1,1)}x.drawImage(f,0,0);c.idx=f.idx;return GLC[k]=c}
function txt(ctx,s,x,y,col='#fff',sc=1,al=0,sh='#000'){s=String(s).toUpperCase().replace(/’/g,"'");const w=txtW(s,sc);x=Math.round(al===1?x-w/2:al===2?x-w:x);y=Math.round(y);
  const A=glyphAtlas(col,sh),cw=sh?4:3,chh=sh?6:5;for(let i=0;i<s.length;i++){const k=A.idx[s[i]];if(k!==undefined)ctx.drawImage(A,k*4,0,cw,chh,x+i*4*sc,y,cw*sc,chh*sc)}}

/* ===== humanoid puppet rig: poses -> baked sprite-sheet frames ===== */
const ang=a=>{a*=DEG;return[Math.sin(a),Math.cos(a)]};
const POSE0={x:0,y:0,t:0,hx:0,hy:0,a1:[10,10],a2:[-10,10],l1:[8,6],l2:[-8,6],w:150,w2:-150,sc:-20,cu:8,f:0,bf:0};
function fullPose(p,base){base=base||{};const o={};for(const k in POSE0){const v=p[k]!==undefined?p[k]:base[k]!==undefined?base[k]:POSE0[k];o[k]=Array.isArray(v)?v.slice():v}for(const k in base)if(!(k in o))o[k]=base[k];for(const k in p)if(!(k in POSE0))o[k]=p[k];return o}
function mixPose(a,b,t){const o={};for(const k in a){const x=a[k],y=b[k];o[k]=y===undefined?x:Array.isArray(x)?[lerp(x[0],y[0],t),lerp(x[1],y[1],t)]:(k==='f'||k==='bf')?(t<.5?x:y):lerp(x,y,t)}return o}
let LAY=null;
function layer(w,h){if(!LAY||LAY.w!==w||LAY.h!==h)LAY=new PB(w,h);LAY.clear();return LAY}

function drawWeapon(L,W,hx,hy,a,glow){if(!W)return;const[s,c]=ang(a),px=c,py=-s,k=W.kind,n=W.len;
  if(k==='sword'||k==='dagger'){const g=W.gl||2;L.line(hx-s*g,hy-c*g,hx,hy,W.grip,1);
    const bw=W.wide||1;L.line(hx+s*2,hy+c*2,hx+s*n,hy+c*n,W.blade,bw);
    if(bw>1)L.line(hx+s*3+px*.6,hy+c*3+py*.6,hx+s*(n-1)+px*.6,hy+c*(n-1)+py*.6,W.edge,1);else{L.set(hx+s*n,hy+c*n,W.edge);L.set(hx+s*(n-1),hy+c*(n-1),W.edge)}
    if(W.fuller)L.line(hx+s*4,hy+c*4,hx+s*(n-4),hy+c*(n-4),W.fuller,1);
    const gw=W.gw||2;L.line(hx+s*1.5-px*gw,hy+c*1.5-py*gw,hx+s*1.5+px*gw,hy+c*1.5+py*gw,W.guard,1);if(W.gem)L.set(hx+s*1.5,hy+c*1.5,W.gem);if(W.tipG)L.set(hx+s*(n+1),hy+c*(n+1),W.tipG);if(W.pommel)L.set(hx-s*(g+1),hy-c*(g+1),W.pommel)}
  else if(k==='club'){L.line(hx-s*2,hy-c*2,hx+s*n*.5,hy+c*n*.5,W.grip,W.wide-2||1);L.line(hx+s*n*.5,hy+c*n*.5,hx+s*n,hy+c*n,W.blade,W.wide);L.set(hx+s*n+px*2,hy+c*n+py*2,W.edge);L.set(hx+s*(n-2)-px*2,hy+c*(n-2)-py*2,W.edge);L.set(hx+s*(n-3)+px*2,hy+c*(n-3)+py*2,W.edge)}
  else if(k==='spear'){const b=W.back||6;L.line(hx-s*b,hy-c*b,hx+s*n,hy+c*n,W.grip,1);L.line(hx+s*n,hy+c*n,hx+s*(n+4),hy+c*(n+4),W.blade,2);L.set(hx+s*(n+5),hy+c*(n+5),W.edge)}
  else if(k==='axe'){L.line(hx-s*3,hy-c*3,hx+s*n,hy+c*n,W.grip,W.wide>3?2:1);const bx=hx+s*(n-3),by=hy+c*(n-3),r=W.wide||4;L.poly([[bx,by],[bx+s*r*.4+px*r,by+c*r*.4+py*r],[bx+s*r*1.4+px*r,by+c*r*1.4+py*r],[bx+s*r*1.6,by+c*r*1.6]].map(p=>[Math.round(p[0]),Math.round(p[1])]),W.blade);L.line(bx+s*r*.4+px*r,by+c*r*.4+py*r,bx+s*r*1.4+px*r,by+c*r*1.4+py*r,W.edge,1)}
  else if(k==='bow'){for(let i=-4;i<=4;i++){const u=i/4,off=(1-u*u)*3;L.set(hx+px*u*(n/2)+s*off,hy+py*u*(n/2)+c*off,W.blade)}L.line(hx+px*(n/2),hy+py*(n/2),hx-px*(n/2),hy-py*(n/2),W.edge,1)}
  else if(k==='staff'){L.line(hx-s*5,hy-c*5,hx+s*n,hy+c*n,W.grip,1);L.disc(Math.round(hx+s*(n+1)),Math.round(hy+c*(n+1)),W.orb||2,W.blade);L.set(hx+s*(n+1)-1,hy+c*(n+1)-1,W.edge)}
  else if(k==='claw'){for(let i=-1;i<=1;i++)L.line(hx,hy+i,hx+s*n+px*i,hy+c*n+py*i,W.blade,1)}
}
function drawShield(L,S,hx,hy){if(!S)return;const r=S.r;L.ell(hx+1,hy,r-1,r,S.col);L.ell(hx+1,hy,Math.max(1,r-3),Math.max(1,r-2),S.col2);L.set(hx+1,hy,S.boss);L.set(hx+1,hy-1,S.boss)}

/* draws one frame of rig R in pose P with feet origin (ox,oy) */
function drawHuman(pb,R,P,ox,oy,ground){
  const W=pb.w,H=pb.h,legLen=R.thigh+R.shin;
  const legRel=(l)=>{const[s1,c1]=ang(l[0]),[s2,c2]=ang(l[0]-l[1]);return[s1*R.thigh,c1*R.thigh,s1*R.thigh+s2*R.shin,c1*R.thigh+c2*R.shin]};
  const r1=legRel(P.l1),r2=legRel(P.l2);
  const hx=ox+P.x,hy=ground?oy-R.foot-Math.max(r1[3],r2[3])-P.y:oy-R.foot-legLen-P.y;
  const[ts,tc]=ang(P.t),nx=hx+ts*R.torso,ny=hy-tc*R.torso;
  const sx=nx-ts*1.2-ts*(R.shDrop||0),sy=ny+tc*1.2+1+tc*(R.shDrop||0);
  const arm=(a,off)=>{const[s1,c1]=ang(a[0]),[s2,c2]=ang(a[0]+a[1]);const ex=sx+off+s1*R.uarm,ey=sy+c1*R.uarm;return[sx+off,sy,ex,ey,ex+s2*R.farm,ey+c2*R.farm]};
  const A1=arm(P.a1,R.shOff||0),A2=arm(P.a2,-(R.shOff||0)-(R.shBack||0));
  const seam=R.seam||OUTL;
  const part=(fn,noShade,sm)=>{const L=layer(W,H);fn(L);if(!noShade)L.shade();pb.comp(L,sm===undefined?seam:sm)};
  const drawArm=(A,M,wp,wa,sh)=>L=>{
    if(wp&&wp.under)drawWeapon(L,wp,A[4],A[5],wa);
    L.line(A[0],A[1],A[2],A[3],M.sleeve,R.armT);L.line(A[2],A[3],A[4],A[5],M.fore,R.farmT||R.armT);
    L.stamp(A[4],A[5],R.handT||2,M.hand);if(R.armFx)R.armFx(L,A,M);
    if(R.pauldron&&M.pauld)L.stamp(A[0],A[1]-1,R.pauldron,M.pauld);
    if(sh)drawShield(L,sh,Math.round(A[4]),Math.round(A[5]));
    if(wp&&!wp.under)drawWeapon(L,wp,A[4],A[5],wa)};
  const drawLeg=(r,off,M)=>L=>{const x0=hx+off,kx=x0+r[0],ky=hy+r[1],fx=x0+r[2],fy=hy+r[3];
    L.line(x0,hy,kx,ky,M.thigh,R.legT);L.line(kx,ky,fx,fy,M.shin,R.shinT||R.legT);
    if(R.foot>0){L.rect(Math.round(fx)-(R.legT>2?1:0),Math.round(fy),R.footL||3,R.foot,M.boot)}if(R.legFx)R.legFx(L,x0,hy,kx,ky,fx,fy,M)};
  const chain=(L,C,x,y,a,cu,cols)=>{let px=x,py=y;for(let i=0;i<C.n;i++){const[s,c]=ang(a+cu*i);const qx=px+s*C.sl,qy=py+c*C.sl;L.line(px,py,qx,qy,cols[i%cols.length],C.th?C.th[i]:(i<C.n-1?2:1));px=qx;py=qy}};
  const back=R.back||R.m;
  // back arm + off-hand weapon / shield
  const backArm=()=>part(drawArm(A2,P.bf?R.m:back,R.w2,P.w2,R.shield));
  if(!P.bf)backArm();
  if(R.tail)part(L=>chain(L,R.tail,hx-1,hy-1,-70+P.sc*.4,P.cu,[R.m.tail||R.m.torso]));
  if(R.wing)part(L=>R.wing(L,sx,sy,P));
  if(!R.noLegs)part(drawLeg(r2,-(R.legGap||1),back));
  if(R.scarf&&!R.scarf.onHead)part(L=>chain(L,R.scarf,nx-1+(R.scarf.dx||0),ny+1+(R.scarf.dy||0),P.sc,P.cu,R.scarf.cols));
  if(R.cape)part(L=>{const[cs,cc]=ang(P.sc);const ex=nx+cs*R.cape.len,ey=ny+cc*R.cape.len;L.poly([[nx-1,ny],[nx+1,ny+2],[hx,hy+1],[ex+2,ey],[ex-3,ey-1]].map(p=>[Math.round(p[0]),Math.round(p[1])]),R.cape.col);L.line(nx-1,ny,ex-3,ey-1,R.cape.col,2)});
  // torso
  part(L=>{if(R.noLegs){R.wisp(L,hx,hy,P)}
    L.line(hx,hy-1,nx-ts,ny+tc+1,R.m.torso,R.torsoW);
    if(R.hipW)L.line(hx-R.hipW/2+.5,hy,hx+R.hipW/2,hy,R.m.belt||R.m.torso,2);
    if(R.torsoFx)R.torsoFx(L,hx,hy,nx,ny,ts,tc,P)});
  if(!R.noLegs)part(drawLeg(r1,(R.legGap||1),R.m));
  // head (+ hair chain behind it)
  const hd=R.head,hX=Math.round(nx-hd.ax+P.hx+ts*1.5),hY=Math.round(ny-hd.ay-P.hy+1);
  if(R.scarf&&R.scarf.onHead)part(L=>chain(L,R.scarf,hX+R.scarf.dx,hY+R.scarf.dy,P.sc,P.cu,R.scarf.cols));
  part(L=>{L.bmp(hd.bmp,hd.pal,hX,hY);const fc=hd.faces&&hd.faces[P.f];if(fc)for(const q of fc)L.set(hX+q[0],hY+q[1],hd.pal[q[2]])},true);
  part(drawArm(A1,R.m,R.w1,P.w,null));
  if(P.bf)backArm();
  pb.outline(R.outline||OUTL);
  return{hx,hy,nx,ny,hand:[A1[4],A1[5]],hand2:[A2[4],A2[5]]};
}

/* ---- sheet baker: anims = {name:{k:[[pose,frames,'h'?]...],loop,air} | {fn,n,loop,air}} ---- */
/* moves between two actions, made from each hero's own run, jump, fall and standing poses, so every hero keeps the same look:
   runStart (stand -> run), turn (run the other way), brake (run -> stand, front foot planted), apex (top of a jump) */
function linkMoves(R,A){
  const key=(a,i)=>fullPose(a.fn?a.fn(0):a.k[i||0][0],R.base),B=fullPose({},R.base),run=key(A.run),up=key(A.jump),dn=key(A.fall),ez=u=>u*u*(3-2*u);
  const arms=mixPose(run,B,.5);
  for(const k of['w','w2'])if(R[k==='w'?'w1':'w2']&&Math.abs(arms[k])<58)arms[k]=arms[k]<0?-58:58; /* a blade never points through the ground */
  const skid=Object.assign({},arms,{t:-13,x:-2,y:0,l1:[48,14],l2:[-6,58],sc:28,cu:10,hy:1}),push=Object.assign({},mixPose(B,run,.45),{t:Math.max(16,run.t*.8),x:1,l1:[44,66],l2:[-40,10],sc:-46});
  const back=Object.assign({},arms,{t:4,x:-1,y:0,l1:[26,66],l2:[-48,10],sc:36,cu:12});
  return Object.assign({runStart:{n:2,d:2/3,fn:u=>mixPose(mixPose(B,push,.6),push,u*2)},turn:{n:3,d:2/3,fn:u=>mixPose(back,push,ez(u*1.5>1?1:u*1.5))},
    brake:{n:6,d:2/3,fn:u=>mixPose(skid,B,u<.34?u*.3:ez((u-.24)/.76))},
    apex:{air:1,n:4,d:2/3,fn:u=>{const q=mixPose(up,dn,ez((u*4+1)/5));q.l1=[q.l1[0]+10,q.l1[1]+22];return q}}},A);
}
function bakeFrames(R,anims,fw,fh,ox,oy,draw){
  const list=[],meta={};draw=draw||drawHuman;
  if(anims.run&&anims.jump&&anims.fall&&anims.roll&&anims.dodge&&!anims.brake)try{anims=linkMoves(R,anims)}catch(e){console.warn('[ANIM]',e)}
  for(const name in anims){const A=anims[name],fr=[];
    if(A.fn){for(let i=0;i<A.n;i++)fr.push([fullPose(A.fn(i/A.n),R.base),A.d||1])}
    else{const K=A.k.map(k=>[fullPose(k[0],R.base),k[1],k[2]]);
      for(let i=0;i<K.length;i++){const[p,n,m]=K[i],nx=K[i+1]||(A.loop?K[0]:null);
        if(m==='h'||!nx)fr.push([p,n]);else for(let j=0;j<n;j++){const u=j/n;fr.push([j?mixPose(p,nx[0],m==='l'?u:u*u*(3-2*u)):p,1])}}}
    const ft=[];let t=0;for(const f of fr){ft.push(t);t+=f[1]*TPF}
    meta[name]={s:list.length,n:fr.length,ft,len:t,loop:!!A.loop};
    for(const f of fr)list.push({p:f[0],g:!A.air})}
  const cols=Math.min(16,list.length),rows=Math.ceil(list.length/cols);
  const cv=mkCanvas(cols*fw,rows*fh),cx=ctx2d(cv),pb=new PB(fw,fh);
  return{cv,cx,pb,list,meta,cols,fw,fh,ox,oy,R,draw,i:0};
}
function bakeStep(B,count){for(let k=0;k<count&&B.i<B.list.length;k++,B.i++){const f=B.list[B.i];B.pb.clear();B.draw(B.pb,B.R,f.p,B.ox,B.oy,f.g);B.pb.put(B.cx,(B.i%B.cols)*B.fw,(B.i/B.cols|0)*B.fh)}return B.i>=B.list.length}
function bakeAll(R,anims,fw,fh,ox,oy,draw){const B=bakeFrames(R,anims,fw,fh,ox,oy,draw);bakeStep(B,1e9);return sheetOf(B)}
function sheetOf(B){return{cv:B.cv,meta:B.meta,cols:B.cols,fw:B.fw,fh:B.fh,ox:B.ox,oy:B.oy}}
/* frame index for anim `a` at tick `t` */
function animFrame(S,a,t){const m=S.meta[a];if(!m)return 0;if(m.loop)t%=m.len;else if(t>=m.len)return m.s+m.n-1;let i=m.n-1;while(i>0&&m.ft[i]>t)i--;return m.s+i}
const FLASH={};
function drawSprite(ctx,S,a,t,x,y,face,flash,alpha){const f=animFrame(S,a,t),sx=(f%S.cols)*S.fw,sy=(f/S.cols|0)*S.fh;x=Math.round(x);y=Math.round(y);
  let src=S.cv,ssx=sx,ssy=sy;
  if(flash){let F=FLASH[S.fw+'x'+S.fh];if(!F){F=FLASH[S.fw+'x'+S.fh]=mkCanvas(S.fw,S.fh);F.x=ctx2d(F)}const fx=F.x;fx.globalCompositeOperation='copy';fx.drawImage(S.cv,sx,sy,S.fw,S.fh,0,0,S.fw,S.fh);fx.globalCompositeOperation='source-atop';fx.fillStyle=flash;fx.fillRect(0,0,S.fw,S.fh);src=F;ssx=0;ssy=0}
  if(alpha!==undefined)ctx.globalAlpha=alpha;
  if(face<0){ctx.scale(-1,1);ctx.drawImage(src,ssx,ssy,S.fw,S.fh,-(x+S.ox),y-S.oy,S.fw,S.fh);ctx.scale(-1,1)}
  else ctx.drawImage(src,ssx,ssy,S.fw,S.fh,x-S.ox,y-S.oy,S.fw,S.fh);
  if(alpha!==undefined)ctx.globalAlpha=1}

/* ===== SAM and SYA: original rigs, palettes and hand-keyed animation sets ===== */
const HFW=72,HFH=64,HOX=30,HOY=58;
const M_SKIN=mat('#f2bd90','#ffdcb6','#cf8f68'),M_SKINB=mat('#d9a078','#f2bd90','#b47a56');
/* SAM: dragon hunter. Black travelling coat with gold piping, leather cross-strap and belt, dark gloves and boots, red scarf, black hair, amber eyes (matches the key art) */
function samRig(sw,ar){
  const coat=ar&&ar.col?mat(ar.col):mat('#262233','#3a3448','#15121e'),coatB=mat(css(mul(coat,.74)),css(coat),css(mul(coat,.45)));
  const pants=mat('#2a2438','#3c3450','#18141f'),pantsB=mat('#1f1a2a','#2a2438','#120e18');
  const boot=mat('#3e2a1e','#5a3e2c','#241812'),bootB=mat('#2e1f16','#3e2a1e','#1a100c');
  const glove=mat('#4a3222','#6a4a34','#2c1c12'),gloveB=mat('#36241a','#4a3222','#201410');
  const shoulder=mat('#2e2a3c','#464056','#1a1624'),shoulderB=mat('#221e2e','#2e2a3c','#140f1c');
  const strap=mat('#6a4428','#8e5e3a','#3e2616'),gold=hex('#e0b23c'),goldL=hex('#ffe08a');
  const sole=hex('#1a100c'),cuff=hex('#8e5e3a'),knee=hex('#4c3a54');
  const red=mat('#c8302c','#f05a48','#8a1c22'),red2=mat('#a82428','#d8403a','#701418');
  return{id:'sam',thigh:5,shin:5,foot:1,footL:4,torso:9,torsoW:6,uarm:5,farm:5,armT:2,legT:2,shinT:3,legGap:1,pauldron:4,handT:2,shDrop:2,
    m:{sleeve:coat,fore:glove,hand:glove,pauld:shoulder,thigh:pants,shin:boot,boot:sole,torso:coat,belt:strap},
    back:{sleeve:coatB,fore:gloveB,hand:gloveB,pauld:shoulderB,thigh:pantsB,shin:bootB,boot:sole,torso:coatB},
    hipW:6,torsoFx:(L,hx,hy,nx,ny,ts,tc)=>{const at=(k,j)=>[nx-ts*k+tc*j,ny+tc*k+ts*j];
      /* leather cross-strap with a gold buckle */
      {const a=at(1,-2),b=at(7,2);L.line(a[0],a[1],b[0],b[1],strap,1)}
      {const q=at(4,0);L.set(q[0],q[1],gold)}
      /* gold piping down the coat front and along the hem */
      {const a=at(2,2),b=at(8,2);L.line(a[0],a[1],b[0],b[1],gold,1)}
      {const a=at(9,-2),b=at(9,2);L.line(a[0],a[1],b[0],b[1],gold,1)}
      {const q=at(2,-1);L.set(q[0],q[1],goldL)}
      {const q=at(8,0);L.set(q[0],q[1],gold)}},
    armFx:(L,A)=>{L.set(A[4]+(A[2]-A[4])*.3,A[5]+(A[3]-A[5])*.3,cuff);L.set(A[0]+(A[2]-A[0])*.5,A[1]+(A[3]-A[1])*.5,gold)},
    legFx:(L,x0,hy,kx,ky,fx,fy)=>{L.set(kx,ky,knee);L.set(kx+(fx-kx)*.3+1,ky+(fy-ky)*.3,cuff)},
    scarf:{n:6,sl:3,cols:[red,red2],dx:-2,dy:-1,th:[3,2,2,2,1,1]},
    head:{ax:7,ay:12,bmp:['...h..hH...h..','.h.hHhHLHh.hH.','hHhHLLHHLHHhHh','.hHLLHHHHLLHh.','hHHLHHHHHHLHHh','dhHHhHHhHHhHhh','dhhHhshHsshHh.','dhhhssssbbbsh.','.dhhSssswesSs.','.dhSSsssEeSss.','..dhSSssssmS..','...ddSSsss....'],
      pal:{h:hex('#2a2038'),H:hex('#463860'),L:hex('#7c6cae'),d:hex('#140e1e'),s:hex('#f6caa8'),S:hex('#d8a080'),e:hex('#e8902a'),E:hex('#8a3e10'),w:hex('#fff6d8'),b:hex('#1a1220'),m:hex('#c8806a')},
      faces:{1:[[8,8,'s'],[9,8,'s'],[8,9,'b'],[9,9,'b']],2:[[7,7,'b'],[9,10,'m'],[10,10,'E']],3:[[8,8,'b'],[9,8,'s'],[8,9,'s'],[9,9,'b'],[9,10,'m']]}},
    w1:{kind:'sword',len:16,wide:2,blade:hex(sw&&sw.blade||'#d2dcea'),edge:hex(sw&&sw.edge||'#ffffff'),fuller:hex(sw&&sw.fuller||'#6aaee8'),guard:gold,gem:hex('#ff6a3c'),pommel:gold,grip:hex('#3a2418'),gw:3,gl:3},
    base:{t:6,a1:[40,65],a2:[-25,35],l1:[22,14],l2:[-16,10],w:150,sc:-30,cu:12}};
}
/* SYA: twin-blade duelist. Brown leather bodice with gold trim and a red gem, bare-shoulder sleeves, dark leggings, long silver hair tied with a red ribbon, green eyes, elf ears (matches the key art) */
function syaRig(sw,ar){
  const suit=ar&&ar.col2?mat(ar.col2):mat('#5e3c28','#8a5c3e','#3a2416'),suitB=mat(css(mul(suit,.72)),css(suit),css(mul(suit,.45)));
  const leg=mat('#2a2238','#3e3450','#18121f'),legB=mat('#1f1a2a','#2a2238','#120e18');
  const gaunt=mat('#4a2e1c','#6e4a30','#2c1a10'),gauntB=mat('#36221a','#4a2e1c','#201410');
  const boot=mat('#3e2618','#5a3a26','#24140c'),bootB=mat('#2e1c12','#3e2618','#1a0e08'),sole=hex('#1a100c');
  const guardC=mat('#7a5034','#a8745a','#4a2e1c'),sash=mat('#c8302c','#f05a48','#8a1c22'),gold=hex('#e0b23c'),gem=hex('#ff2a3c'),gemL=hex('#ffb0b8');
  const hair=mat('#cfc6e2','#f0ecfa','#9088b0'),hair2=mat('#aaa2c8','#cfc8e2','#746c94'),ribbon=mat('#c8302c','#f05a48','#8a1c22');
  return{id:'sya',thigh:5,shin:5,foot:1,footL:3,torso:8,torsoW:5,uarm:4,farm:5,armT:2,legT:2,legGap:1,pauldron:3,handT:2,shDrop:2,
    m:{sleeve:M_SKIN,fore:gaunt,hand:M_SKIN,pauld:guardC,thigh:leg,shin:boot,boot:sole,torso:suit,belt:sash},
    back:{sleeve:M_SKINB,fore:gauntB,hand:M_SKINB,pauld:suitB,thigh:legB,shin:bootB,boot:sole,torso:suitB},
    hipW:5,torsoFx:(L,hx,hy,nx,ny,ts,tc,P)=>{const at=(k,j)=>[nx-ts*k+tc*j,ny+tc*k+ts*j];
      for(let k=3;k<=5;k++)for(let j=(k<4?0:1);j<=2;j++){const q=at(k,j);L.set(q[0],q[1],guardC)}
      {const a=at(2,-2),b=at(2,2);L.line(a[0],a[1],b[0],b[1],gold,1)}
      {const a=at(6,-2),b=at(6,2);L.line(a[0],a[1],b[0],b[1],gold,1)}
      {const q=at(3,0);L.set(q[0],q[1],gem);const r=at(3,-1);L.set(r[0],r[1],gemL)}
      const[s,c]=ang(P.sc*.6-20);L.line(hx-2,hy,hx-2+s*5,hy+c*5,sash,1);
      {const q=at(8,2);L.line(q[0],q[1],q[0]+1,q[1]+3,guardC,1);const r=at(8,-2);L.line(r[0],r[1],r[0]-1,r[1]+3,suit,1)}},
    armFx:(L,A)=>{L.set(A[2],A[3],gold);L.set(A[2]+(A[4]-A[2])*.5,A[3]+(A[5]-A[3])*.5,gold)},
    legFx:(L,x0,hy,kx,ky,fx,fy)=>{L.set(kx+(fx-kx)*.15,ky+(fy-ky)*.15,gold)},
    scarf:{n:7,sl:2.8,cols:[ribbon,hair,hair2,hair,hair2,hair,hair2],onHead:1,dx:1,dy:2,th:[2,3,3,2,2,2,1]},
    head:{ax:7,ay:12,er:6,bmp:['.rR..pPPPp....','rRRrpPWPPPpp..','rRrRPPPPpPPPp.','.rrpPPppppPPpq','.qBpppppsppppq','.qBpppssssbbs.','EqBppSssswgss.','EqpBSSsssegSs.','dqpBqSSssssm..','.qpqBqSSssS...','.q.pq.qSs.....','.q..pq........'],
      pal:{p:hex('#c8c0e6'),P:hex('#ece8fa'),W:hex('#ffffff'),q:hex('#8a80b4'),B:hex('#a89ed0'),s:hex('#fbd8c0'),S:hex('#e0aa8c'),E:hex('#f0c0a0'),d:hex('#e8283a'),e:hex('#3fb05a'),g:hex('#1e6a3a'),w:hex('#e8fff0'),m:hex('#d87a82'),b:hex('#5a5078'),r:hex('#c8302c'),R:hex('#f05a48')},
      faces:{1:[[9,6,'s'],[10,6,'s'],[9,7,'b'],[10,7,'b']],2:[[9,5,'b'],[11,8,'m'],[10,8,'S']],3:[[9,6,'b'],[10,6,'s'],[9,7,'s'],[10,7,'b'],[11,8,'m']]}},
    w1:{kind:'sword',len:12,wide:1,blade:hex(sw&&sw.blade||'#fff0c8'),edge:hex(sw&&sw.edge||'#ffffff'),guard:gold,gem:hex('#e8455a'),grip:hex('#3a2418'),gw:2,gl:2},
    w2:{kind:'sword',len:11,wide:1,blade:hex(sw&&sw.blade||'#fff0c8'),edge:hex(sw&&sw.edge||'#ffffff'),guard:gold,gem:hex('#e8455a'),grip:hex('#3a2418'),gw:2,gl:2},
    base:{t:8,a1:[35,75],a2:[-45,55],l1:[26,18],l2:[-20,12],w:135,w2:-70,sc:-28,cu:10}};
}
const sn=Math.sin,mx0=v=>Math.max(0,v);
const SAM_ANIMS=(()=>{
  const rollP=u=>{const q=360*u;return{y:-6,t:30+q,l1:[110+q,140],l2:[88+q,130],a1:[70+q,100],a2:[45+q,100],w:130+q,sc:-90+q,cu:20}};
  const kneel={y:-4,t:28,l1:[72,112],l2:[8,92],a1:[30,12],w:22,a2:[10,30],f:3},lie={y:-7,t:-88,l1:[84,8],l2:[74,22],a1:[-100,10],a2:[-78,20],w:-92,f:3,sc:-95,cu:2};
  const blk={t:-4,x:-1,a1:[70,72],w:186,a2:[62,88],l1:[30,36],l2:[-28,26]};
  return{
  idle:{loop:1,k:[[{sc:-22,cu:6},8],[{l1:[25,21],l2:[-18,16],a1:[42,62],w:147,sc:-42,cu:18,hy:-1},8],[{sc:-24,cu:8},8],[{l1:[25,21],l2:[-18,16],a1:[42,62],w:147,sc:-27,cu:14,f:1},2],[{l1:[25,21],l2:[-18,16],a1:[42,62],w:147,sc:-26,cu:13},6]]},
  breath:{loop:1,k:[[{t:2,a1:[30,128],w:215,a2:[-10,15],l1:[10,6],l2:[-10,6],sc:-18,cu:8},9],[{t:3,a1:[31,125],w:213,a2:[-11,17],l1:[13,13],l2:[-12,12],sc:-16,cu:9},3],[{t:4,a1:[32,122],w:211,a2:[-12,18],l1:[15,18],l2:[-13,16],sc:-14,cu:10},9],[{t:3,a1:[31,125],w:213,a2:[-11,17],l1:[13,13],l2:[-12,12],sc:-16,cu:9},3]]},
  walk:{loop:1,n:15,d:2/3,fn:u=>{const p=u*TAU;return{t:5,l1:[24*sn(p),6+28*mx0(Math.cos(p))],l2:[24*sn(p+Math.PI),6+28*mx0(Math.cos(p+Math.PI))],a1:[38+4*sn(p+Math.PI),65],w:150+3*sn(p),a2:[-5+22*sn(p),25],sc:-38+5*sn(2*p),cu:10}}},
  run:{loop:1,n:12,d:2/3,fn:u=>{const p=u*TAU;return{t:16,y:1.6*Math.abs(sn(p)),l1:[42*sn(p),10+62*mx0(Math.cos(p))],l2:[42*sn(p+Math.PI),10+62*mx0(Math.cos(p+Math.PI))],a1:[-35+10*sn(p+Math.PI),35],w:-75+6*sn(p),a2:[36*sn(p),60],sc:-86+8*sn(2*p),cu:6+4*sn(2*p+1)}}},
  jumpStart:{k:[[{t:14,l1:[56,96],l2:[20,76],a1:[10,60],w:120,a2:[-40,40]},2,'h']]},
  jump:{air:1,loop:1,k:[[{t:4,l1:[46,82],l2:[-20,30],a1:[60,60],w:165,a2:[-50,40],sc:-8,cu:-4},3,'h'],[{t:4,l1:[44,80],l2:[-22,32],a1:[62,58],w:166,a2:[-52,40],sc:-3,cu:-8},3,'h']]},
  fall:{air:1,loop:1,k:[[{t:-4,l1:[26,36],l2:[-10,50],a1:[110,40],w:185,a2:[-100,30],sc:-150,cu:8},3,'h'],[{t:-4,l1:[24,34],l2:[-8,52],a1:[112,40],w:186,a2:[-104,30],sc:-160,cu:-6},3,'h']]},
  land:{k:[[{t:18,l1:[58,100],l2:[25,80],a1:[20,50],w:110,a2:[-30,50],sc:-60},2,'h'],[{t:12,l1:[40,56],l2:[4,44],a1:[30,58],w:130,sc:-45},1,'h'],[{},1,'h']]},
  climb:{loop:1,k:[[{t:0,a1:[150,20],a2:[112,40],l1:[42,72],l2:[5,20],w:-150,sc:-10},4],[{t:0,a1:[112,40],a2:[150,20],l1:[5,20],l2:[42,72],w:-150,sc:-14},4]]},
  interact:{k:[[{},2],[{t:16,a2:[84,10],bf:1,a1:[20,40],w:130,l1:[30,26],l2:[-24,12]},5,'h'],[{t:10,a2:[40,30],bf:1},2],[{},1,'h']]},
  atk1:{k:[[{t:-6,x:-1,a1:[150,30],w:225,a2:[40,60],l1:[18,10],l2:[-22,12]},1,'h'],[{t:18,x:2,a1:[95,5],w:95,a2:[-40,40],l1:[40,45],l2:[-35,8],sc:-70},1,'h'],[{t:22,x:3,a1:[44,10],w:52,a2:[-55,40],l1:[42,50],l2:[-38,8],sc:-80},2,'h'],[{t:14,x:2,a1:[38,40],w:90,a2:[-40,38],l1:[32,30],l2:[-26,9]},2],[{},1,'h']]},
  atk2:{k:[[{t:14,x:1,a1:[-30,40],w:-40,a2:[50,70],l1:[35,40],l2:[-30,10]},1,'h'],[{t:6,x:3,a1:[100,10],w:120,a2:[-20,50],l1:[40,44],l2:[-34,8],sc:-60},1,'h'],[{t:-6,x:4,a1:[160,15],w:200,a2:[-40,30],l1:[36,36],l2:[-34,10],sc:-50},2,'h'],[{t:0,x:2,a1:[100,50],w:175,a2:[-30,34],l1:[28,22],l2:[-24,10]},2],[{},1,'h']]},
  atk3:{k:[[{t:-12,a1:[175,20],w:215,a2:[150,40],bf:1,l1:[10,5],l2:[-25,20]},2,'h'],[{t:24,x:3,a1:[80,10],w:80,a2:[70,30],bf:1,l1:[45,55],l2:[-40,10],sc:-75},1,'h'],[{t:32,x:4,a1:[40,15],w:62,a2:[34,40],bf:1,l1:[50,65],l2:[-42,10],sc:-85},2,'h'],[{t:18,x:3,a1:[38,45],w:100,a2:[10,40],l1:[36,36],l2:[-30,10]},3],[{},1,'h']]},
  atk4:{k:[[{t:-14,x:-3,a1:[-70,50],w:-85,a2:[60,40],l1:[10,10],l2:[-35,40],sc:20},3,'h'],[{t:26,x:5,a1:[90,0],w:90,a2:[-60,30],l1:[55,60],l2:[-50,5],sc:-90,cu:2},1,'h'],[{t:30,x:7,a1:[124,10],w:152,a2:[-70,30],l1:[58,65],l2:[-52,5],sc:-95,cu:4,f:2},3,'h'],[{t:18,x:4,a1:[70,50],w:150,a2:[-45,34],l1:[40,40],l2:[-34,8]},3],[{},1,'h']]},
  atk5:{k:[[{t:-14,x:-2,y:2,a1:[-60,40],w:-70,a2:[60,50],l1:[30,60],l2:[-20,40],sc:20,cu:14},3,'h'],[{y:-6,t:-20,a1:[170,10],w:200,a2:[150,20],bf:1,l1:[50,90],l2:[0,70],sc:-40,f:2},2,'h'],[{y:0,t:34,x:6,a1:[60,0],w:58,a2:[50,10],bf:1,l1:[58,70],l2:[-50,8],sc:-110,cu:2,f:2},1,'h'],[{t:40,x:7,y:1,a1:[40,5],w:40,a2:[30,15],bf:1,l1:[62,88],l2:[-50,10],sc:-115,f:2},4,'h'],[{t:18,x:4,a1:[50,40],w:110,a2:[0,40],l1:[42,50],l2:[-30,10]},4],[{},1,'h']]},
  heavy:{k:[[{t:10,a1:[20,90],w:160,a2:[30,80],bf:1,l1:[46,76],l2:[10,60]},2],[{t:-16,y:3,a1:[178,10],a2:[166,20],bf:1,w:206,l1:[16,26],l2:[-20,30],f:2,sc:-10},3,'h'],[{t:30,x:4,a1:[70,5],a2:[60,20],bf:1,w:70,l1:[55,70],l2:[-45,8],f:2,sc:-100},1,'h'],[{t:38,x:5,a1:[36,10],a2:[30,25],bf:1,w:66,l1:[60,86],l2:[-45,10],f:2,sc:-110},4,'h'],[{t:20,x:3,a1:[36,40],w:100,a2:[0,40],l1:[42,50],l2:[-30,10]},4],[{},1,'h']]},
  upslash:{air:1,k:[[{y:-4,t:22,a1:[-20,30],w:-10,a2:[40,60],l1:[55,90],l2:[15,70]},2,'h'],[{y:-1,t:0,a1:[110,10],w:130,a2:[-30,40],l1:[30,30],l2:[-10,10],f:2},1,'h'],[{y:0,t:-14,a1:[170,10],w:195,a2:[-60,30],l1:[22,42],l2:[-25,15],f:2,sc:10},4,'h'],[{y:0,t:-4,a1:[120,40],w:185,a2:[-70,30],l1:[26,36],l2:[-10,50]},3],[{y:0,t:-4,l1:[26,36],l2:[-10,50],a1:[110,40],w:185,a2:[-100,30],sc:-150},1,'h']]},
  runatk:{k:[[{t:20,x:-2,a1:[-50,60],w:80,a2:[40,40],l1:[40,50],l2:[-40,20]},1,'h'],[{t:34,x:5,a1:[92,0],w:90,a2:[-80,10],l1:[60,50],l2:[-55,0],sc:-90,cu:2,f:2},3,'h'],[{t:28,x:5,a1:[72,10],w:82,a2:[-70,16],l1:[56,56],l2:[-50,4],sc:-88},2,'h'],[{t:16,x:3,a1:[50,40],w:110,l1:[38,36],l2:[-30,8]},3],[{},1,'h']]},
  air1:{air:1,k:[[{t:-8,a1:[160,20],w:215,a2:[30,60],l1:[40,70],l2:[-10,40]},1,'h'],[{t:15,a1:[90,5],w:95,a2:[-50,40],l1:[46,70],l2:[-20,40],sc:-80},1,'h'],[{t:22,a1:[30,10],w:30,a2:[-70,40],l1:[50,60],l2:[-30,30],sc:-100},2,'h'],[{t:6,a1:[70,50],w:150,l1:[34,44],l2:[-12,46]},2,'h']]},
  air2:{air:1,k:[[{t:12,a1:[-20,40],w:-30,a2:[50,60],l1:[50,64],l2:[-16,40]},1,'h'],[{t:0,a1:[100,5],w:112,a2:[-30,40],l1:[44,60],l2:[-20,36],sc:-70},1,'h'],[{t:-10,a1:[165,10],w:205,a2:[-60,30],l1:[36,54],l2:[-24,30],sc:-40},2,'h'],[{t:-4,a1:[120,40],w:185,l1:[30,40],l2:[-12,48]},2,'h']]},
  airdown:{air:1,loop:1,k:[[{t:25,a1:[20,10],a2:[15,25],bf:1,w:14,l1:[60,110],l2:[30,100],sc:-170,cu:5,f:2},2,'h'],[{t:25,a1:[21,10],a2:[16,25],bf:1,w:15,l1:[62,112],l2:[32,100],sc:-176,cu:-5,f:2},2,'h']]},
  airdownLand:{k:[[{t:30,a1:[30,10],a2:[24,22],bf:1,w:24,l1:[70,110],l2:[-30,60],sc:-90,f:2},4,'h'],[{t:16,a1:[36,40],w:100,l1:[44,56],l2:[-24,30]},3],[{},1,'h']]},
  block:{k:[[{t:0,a1:[56,68],w:170,a2:[20,60]},1,'h'],[blk,1,'h']]},
  blockHit:{k:[[Object.assign({},blk,{x:-4,t:-10,a1:[76,76],w:192}),2,'h'],[Object.assign({},blk,{x:-2}),1,'h'],[blk,1,'h']]},
  dodge:{k:[[{t:-18,x:-2,y:2,l1:[40,30],l2:[-10,50],a1:[60,40],w:140,a2:[-20,30],sc:60,cu:5},3,'h'],[{t:-6,x:-1,l1:[30,24],l2:[-14,24],a1:[50,56],w:146,sc:20},2],[{},1,'h']]},
  roll:{air:1,n:8,fn:rollP},
  hurt:{k:[[{t:-20,x:-2,hx:-1,a1:[-10,40],w:70,a2:[-60,20],l1:[5,10],l2:[-25,30],f:3,sc:60},2,'h'],[{t:-12,x:-1,a1:[10,50],w:110,a2:[-40,26],l1:[12,12],l2:[-20,20],f:3,sc:20},2,'h'],[{},1,'h']]},
  knock:{air:1,loop:1,k:[[{y:-3,t:-60,a1:[-100,20],a2:[-120,10],w:-60,l1:[70,30],l2:[40,40],f:3,sc:90,cu:5},2,'h'],[{y:-3,t:-64,a1:[-104,22],a2:[-116,10],w:-64,l1:[74,30],l2:[44,42],f:3,sc:96,cu:-5},2,'h']]},
  down:{air:1,k:[[{y:-5,t:-78,l1:[80,20],l2:[60,40],a1:[-110,20],a2:[-90,20],w:-80,f:3,sc:-60},1,'h'],[{y:-6,t:-84,l1:[88,4],l2:[70,30],a1:[-104,14],a2:[-82,20],w:-88,f:3,sc:-80},1,'h'],[lie,1,'h']]},
  getup:{air:1,k:[[lie,2],[{y:-6,t:-40,l1:[84,60],l2:[40,80],a1:[-60,30],a2:[-30,40],w:-30,f:1},2],[kneel,3,'h'],[{y:-2,t:16,l1:[44,56],l2:[-6,40],a1:[34,40],w:90},2],[{y:-1},1,'h']]},
  victory:{loop:1,k:[[{t:-6,a1:[170,10],w:185,a2:[-30,80],l1:[15,5],l2:[-15,5],f:2,sc:-50,cu:14},6,'h'],[{t:-8,y:1,a1:[175,5],w:182,a2:[-32,84],l1:[16,6],l2:[-16,6],f:2,sc:-62,cu:6},4,'h'],[{t:-6,a1:[170,10],w:186,a2:[-30,80],l1:[15,5],l2:[-15,5],f:0,sc:-56,cu:-4},6,'h'],[{t:-8,y:1,a1:[175,5],w:182,a2:[-32,84],l1:[16,6],l2:[-16,6],f:2,sc:-44,cu:10},4,'h']]},
  defeat:{air:1,k:[[{y:-1,t:-10,f:3,a1:[10,40],w:80,a2:[-40,20]},3],[kneel,5],[{y:-6,t:66,l1:[60,112],l2:[-40,70],a1:[70,10],a2:[50,20],w:80,f:3},2],[{y:-7,t:88,l1:[-80,5],l2:[-86,12],a1:[100,10],a2:[84,10],w:96,f:3,sc:-96,cu:0},1,'h']]},
  special:{k:[[{t:-10,x:-2,a1:[-80,40],w:-110,a2:[70,50],l1:[20,20],l2:[-30,30],sc:10},3,'h'],[{t:24,x:4,a1:[95,0],w:95,a2:[-50,30],l1:[50,55],l2:[-45,5],sc:-90,f:2},1,'h'],[{t:28,x:5,a1:[60,10],w:60,a2:[-60,30],l1:[54,60],l2:[-46,6],sc:-95,f:2},4,'h'],[{t:16,x:3,a1:[44,44],w:110,l1:[38,36],l2:[-30,8]},3],[{},1,'h']]},
  ult:{air:1,k:[[{y:-4,t:6,a1:[120,60],w:180,a2:[100,80],bf:1,l1:[45,70],l2:[-10,60],sc:-60,cu:10},4,'h'],[{y:-4,x:1,t:6,a1:[122,60],w:182,a2:[102,80],bf:1,l1:[46,72],l2:[-10,62],sc:-100,cu:-8,f:2},4,'h'],
    [{y:14,t:-20,a1:[178,5],a2:[170,10],bf:1,w:200,l1:[40,80],l2:[-20,50],sc:-170,f:2},4,'h'],[{y:4,x:3,t:35,a1:[60,0],a2:[50,10],bf:1,w:55,l1:[60,90],l2:[-40,10],sc:-190,f:2},2,'h'],
    [{y:-5,x:4,t:40,a1:[35,5],a2:[30,15],bf:1,w:50,l1:[70,105],l2:[-45,15],f:2,sc:-100},8,'h'],[{y:-3,x:2,t:20,a1:[36,40],w:100,l1:[50,70],l2:[-24,30]},5],[{y:-1},1,'h']]},
  };})();
const SYA_ANIMS=(()=>{
  const rollP=u=>{const q=360*u;return{y:-6,t:30+q,l1:[112+q,145],l2:[90+q,135],a1:[80+q,90],a2:[50+q,95],w:150+q,w2:100+q,sc:-90+q,cu:22}};
  const kneel={y:-5,t:24,l1:[72,112],l2:[8,96],a1:[26,14],w:24,a2:[-20,30],w2:-50,f:3},lie={y:-8,t:-88,l1:[84,8],l2:[72,24],a1:[-100,10],a2:[-78,20],w:-92,w2:-70,f:3,sc:-95,cu:2};
  const blk={t:-2,x:-1,a1:[75,60],w:200,a2:[65,70],w2:160,bf:1,l1:[30,34],l2:[-26,24]};
  const sp=(a)=>a?{t:12,x:3,a1:[92,0],w:90,a2:[-92,0],w2:-90,l1:[50,50],l2:[-44,8],sc:-90,cu:8,f:2}:{t:12,x:3,a1:[-88,0],w:-90,a2:[92,0],w2:90,bf:1,l1:[-30,10],l2:[46,46],sc:90,cu:8,f:2};
  return{
  idle:{loop:1,k:[[{sc:-18,cu:5},6],[{l1:[29,25],l2:[-22,18],a1:[37,72],w:133,a2:[-46,58],sc:-38,cu:18,hy:-1},6],[{sc:-20,cu:6},6],[{l1:[29,25],l2:[-22,18],a1:[37,72],w:133,a2:[-46,58],sc:-25,cu:12,f:1},2],[{l1:[29,25],l2:[-22,18],a1:[37,72],w:133,a2:[-46,58],sc:-24,cu:11},4]]},
  breath:{loop:1,k:[[{t:2,a1:[15,15],a2:[-15,15],w:22,w2:-22,l1:[8,4],l2:[-8,4],sc:-14,cu:6},8],[{t:3,a1:[16,14],a2:[-16,14],w:23,w2:-23,l1:[10,8],l2:[-9,7],sc:-12,cu:7},3],[{t:4,a1:[17,13],a2:[-17,13],w:24,w2:-24,l1:[12,12],l2:[-10,10],sc:-10,cu:8},8],[{t:3,a1:[16,14],a2:[-16,14],w:23,w2:-23,l1:[10,8],l2:[-9,7],sc:-12,cu:7},3]]},
  walk:{loop:1,n:12,d:2/3,fn:u=>{const p=u*TAU;return{t:6,l1:[22*sn(p),6+26*mx0(Math.cos(p))],l2:[22*sn(p+Math.PI),6+26*mx0(Math.cos(p+Math.PI))],a1:[30-8*sn(p),60],w:130,a2:[-30+8*sn(p),45],w2:-75,sc:-45+6*sn(2*p),cu:9}}},
  run:{loop:1,n:12,d:2/3,fn:u=>{const p=u*TAU;return{t:30,y:1.6*Math.abs(sn(p)),l1:[46*sn(p),10+66*mx0(Math.cos(p))],l2:[46*sn(p+Math.PI),10+66*mx0(Math.cos(p+Math.PI))],a1:[-70+6*sn(p),15],a2:[-86-6*sn(p),15],w:-95,w2:-106,sc:-92+6*sn(2*p),cu:4+3*sn(2*p+1)}}},
  jumpStart:{k:[[{t:18,l1:[58,100],l2:[22,80],a1:[-20,30],a2:[-40,30],w:-40,w2:-70},2,'h']]},
  jump:{air:1,loop:1,k:[[{t:6,l1:[60,100],l2:[-30,20],a1:[-40,30],a2:[-70,20],w:-60,w2:-80,sc:-15,cu:-2},3,'h'],[{t:6,l1:[58,98],l2:[-32,22],a1:[-42,30],a2:[-72,20],w:-62,w2:-82,sc:-8,cu:-8},3,'h']]},
  fall:{air:1,loop:1,k:[[{t:-6,l1:[30,40],l2:[-5,60],a1:[130,20],a2:[-130,20],w:160,w2:-160,sc:-160,cu:8},3,'h'],[{t:-6,l1:[28,38],l2:[-3,62],a1:[134,20],a2:[-134,20],w:162,w2:-162,sc:-168,cu:-6},3,'h']]},
  land:{k:[[{t:22,l1:[60,104],l2:[26,84],a1:[-10,30],a2:[-50,40],w:60,w2:-80,sc:-70},2,'h'],[{t:14,l1:[42,58],l2:[4,46],sc:-45},1,'h'],[{},1,'h']]},
  climb:{loop:1,k:[[{t:0,a1:[150,20],a2:[112,40],l1:[42,72],l2:[5,20],w:-150,w2:-150,sc:-10},4],[{t:0,a1:[112,40],a2:[150,20],l1:[5,20],l2:[42,72],w:-150,w2:-150,sc:-16},4]]},
  interact:{k:[[{},2],[{t:16,a2:[84,10],w2:-10,bf:1,a1:[10,40],w:100,l1:[30,26],l2:[-24,12]},5,'h'],[{t:10,a2:[40,30],bf:1},2],[{},1,'h']]},
  atk1:{k:[[{t:0,a1:[120,40],w:200,l1:[22,14],l2:[-22,12]},1,'h'],[{t:16,x:2,a1:[90,0],w:82,l1:[40,40],l2:[-35,8],sc:-70},1,'h'],[{t:18,x:3,a1:[30,10],w:20,l1:[42,44],l2:[-36,8],sc:-80},1,'h'],[{t:12,x:2,a1:[34,50],w:100},2],[{},1,'h']]},
  atk2:{k:[[{t:10,x:2,a2:[-80,30],w2:-120,bf:1,a1:[20,40],w:60},1,'h'],[{t:20,x:4,a2:[95,0],w2:90,bf:1,a1:[-40,40],w:-60,l1:[45,45],l2:[-38,8],sc:-80},1,'h'],[{t:14,x:5,a2:[140,10],w2:165,bf:1,a1:[-50,40],w:-70,l1:[44,44],l2:[-38,8],sc:-60},1,'h'],[{t:10,x:3,a2:[40,60],w2:120,bf:1},2],[{},1,'h']]},
  atk3:{k:[[{t:14,x:2,a1:[-10,30],w:-20,l1:[40,44],l2:[-30,10]},1,'h'],[{t:4,x:4,a1:[100,5],w:110,l1:[44,44],l2:[-36,8],sc:-60},1,'h'],[{t:-6,x:5,a1:[160,10],w:192,l1:[40,36],l2:[-36,10],sc:-40},1,'h'],[{t:2,x:3,a1:[100,50],w:170},2],[{},1,'h']]},
  atk4:{k:[[{t:-6,x:-1,a1:[-60,80],a2:[-70,80],w:60,w2:70,bf:1},1,'h'],[{t:24,x:5,a1:[95,0],a2:[85,0],w:92,w2:88,bf:1,l1:[55,55],l2:[-50,5],sc:-92,cu:2,f:2},2,'h'],[{t:20,x:5,a1:[70,10],a2:[60,10],w:80,w2:76,bf:1,l1:[52,52],l2:[-48,6],sc:-88},1,'h'],[{t:12,x:3,bf:1},2],[{},1,'h']]},
  atk5:{k:[[{t:-10,y:3,a1:[160,20],a2:[150,30],w:215,w2:150,bf:1,l1:[40,70],l2:[-10,40],sc:-10},2,'h'],[{t:28,x:6,y:1,a1:[50,5],a2:[40,10],w:40,w2:72,bf:1,l1:[58,65],l2:[-52,5],sc:-110,f:2},1,'h'],[{t:30,x:7,a1:[36,10],a2:[-20,20],w:50,w2:-60,l1:[60,70],l2:[-52,6],sc:-100,f:2},3,'h'],[{t:16,x:4,l1:[40,40],l2:[-32,10]},3],[{},1,'h']]},
  heavy:{k:[[{t:4,x:0,a1:[-80,20],w:-100,a2:[80,20],w2:100,bf:1,l1:[30,40],l2:[-20,30]},2,'h'],[sp(1),2,'h'],[sp(0),2,'h'],[Object.assign(sp(1),{x:5}),2,'h'],[Object.assign(sp(0),{x:6}),2,'h'],[Object.assign(sp(1),{x:7,t:20}),2,'h'],[{t:14,x:4,l1:[40,40],l2:[-32,10]},3],[{},1,'h']]},
  upslash:{air:1,k:[[{y:-5,t:24,a1:[-20,30],w:-10,a2:[-40,30],w2:-40,l1:[58,96],l2:[16,74]},2,'h'],[{y:-1,t:-10,a1:[150,10],w:180,a2:[120,10],w2:170,bf:1,l1:[30,30],l2:[-10,10],f:2},1,'h'],[{y:1,t:-40,a1:[200,0],w:222,a2:[180,0],w2:200,bf:1,l1:[80,60],l2:[50,70],f:2,sc:20},2,'h'],[{y:1,t:-80,a1:[230,0],w:250,a2:[210,0],w2:230,bf:1,l1:[110,80],l2:[80,90],sc:60},2,'h'],[{y:0,t:-6,l1:[30,40],l2:[-5,60],a1:[130,20],a2:[-130,20],w:160,w2:-160,sc:-160},3,'h']]},
  runatk:{k:[[{t:35,x:0,a1:[-40,30],w:-60,a2:[-70,20],w2:-80,l1:[50,60],l2:[-40,20]},1,'h'],[{t:-26,x:3,a1:[84,10],w:92,a2:[-90,10],w2:-92,l1:[80,5],l2:[60,44],sc:-96,cu:2,f:2},4,'h'],[{t:-10,x:3,a1:[60,30],w:100,a2:[-70,20],w2:-80,l1:[60,40],l2:[30,60],sc:-80},2,'h'],[{t:10,x:2,l1:[40,44],l2:[-10,40]},2],[{},1,'h']]},
  air1:{air:1,k:[[{t:-4,a1:[130,30],w:205,l1:[44,74],l2:[-10,40]},1,'h'],[{t:14,a1:[88,0],w:84,l1:[48,70],l2:[-20,40],sc:-80},1,'h'],[{t:18,a1:[30,10],w:22,l1:[50,62],l2:[-28,30],sc:-100},1,'h'],[{t:6,a1:[50,50],w:120,l1:[36,48],l2:[-10,50]},2,'h']]},
  air2:{air:1,k:[[{t:8,a2:[-80,30],w2:-120,bf:1,l1:[50,66],l2:[-16,40]},1,'h'],[{t:18,a2:[95,0],w2:90,bf:1,a1:[-40,40],w:-60,l1:[46,62],l2:[-22,36],sc:-80},1,'h'],[{t:10,a2:[140,10],w2:165,bf:1,a1:[-50,40],w:-70,l1:[40,56],l2:[-24,30],sc:-50},1,'h'],[{t:4,bf:1,a2:[60,50],w2:140,l1:[34,46],l2:[-10,50]},2,'h']]},
  air3:{air:1,k:[[{t:-10,a1:[160,20],a2:[150,30],w:215,w2:150,bf:1,l1:[40,70],l2:[-10,40]},1,'h'],[{t:26,a1:[50,5],a2:[40,10],w:40,w2:72,bf:1,l1:[58,65],l2:[-40,20],sc:-110,f:2},1,'h'],[{t:28,a1:[20,10],a2:[-20,20],w:15,w2:-40,l1:[60,70],l2:[-40,24],sc:-100,f:2},3,'h'],[{t:6,l1:[34,46],l2:[-10,50]},2,'h']]},
  airdown:{air:1,loop:1,k:[[{t:42,a1:[62,0],a2:[52,0],w:57,w2:52,bf:1,l1:[-20,10],l2:[-40,30],sc:-150,cu:4,f:2},2,'h'],[{t:42,a1:[63,0],a2:[53,0],w:58,w2:53,bf:1,l1:[-22,10],l2:[-42,32],sc:-158,cu:-4,f:2},2,'h']]},
  airdownLand:{k:[[{t:30,a1:[36,6],a2:[30,10],w:30,w2:40,bf:1,l1:[70,110],l2:[-30,60],sc:-90,f:2},3,'h'],[{t:16,l1:[44,56],l2:[-24,30]},3],[{},1,'h']]},
  block:{k:[[{t:2,a1:[56,66],w:170,a2:[20,60],w2:120,bf:1},1,'h'],[blk,1,'h']]},
  blockHit:{k:[[Object.assign({},blk,{x:-4,t:-10}),2,'h'],[Object.assign({},blk,{x:-2}),1,'h'],[blk,1,'h']]},
  dodge:{k:[[{t:-25,x:-2,y:4,l1:[60,80],l2:[20,70],a1:[-60,20],a2:[-80,20],w:-80,w2:-100,sc:70,cu:6},3,'h'],[{t:-8,x:-1,y:1,l1:[36,40],l2:[-10,34],sc:20},2],[{},1,'h']]},
  roll:{air:1,n:8,fn:rollP},
  hurt:{k:[[{t:-20,x:-2,hx:-1,a1:[-10,40],w:60,a2:[-70,20],w2:-100,l1:[5,10],l2:[-25,30],f:3,sc:60},2,'h'],[{t:-12,x:-1,a1:[10,50],w:100,l1:[12,12],l2:[-20,20],f:3,sc:20},2,'h'],[{},1,'h']]},
  knock:{air:1,loop:1,k:[[{y:-3,t:-60,a1:[-100,20],a2:[-120,10],w:-60,w2:-140,l1:[70,30],l2:[40,40],f:3,sc:90,cu:5},2,'h'],[{y:-3,t:-64,a1:[-104,22],a2:[-116,10],w:-64,w2:-136,l1:[74,30],l2:[44,42],f:3,sc:96,cu:-5},2,'h']]},
  down:{air:1,k:[[{y:-6,t:-78,l1:[80,20],l2:[60,40],a1:[-110,20],a2:[-90,20],w:-80,w2:-60,f:3,sc:-60},1,'h'],[{y:-7,t:-84,l1:[88,4],l2:[70,30],a1:[-104,14],a2:[-82,20],w:-88,w2:-66,f:3,sc:-80},1,'h'],[lie,1,'h']]},
  getup:{air:1,k:[[lie,2],[{y:-7,t:-40,l1:[84,60],l2:[40,80],a1:[-60,30],a2:[-30,40],w:-30,w2:-60,f:1},2],[kneel,2,'h'],[{y:-2,t:16,l1:[44,56],l2:[-6,40]},2],[{y:-1},1,'h']]},
  victory:{loop:1,k:[[{t:-4,a1:[150,20],w:200,a2:[140,30],w2:150,bf:1,l1:[12,4],l2:[-14,6],f:2,sc:-40,cu:14},5,'h'],[{t:-6,y:2,a1:[156,14],w:204,a2:[146,24],w2:146,bf:1,l1:[20,30],l2:[-18,24],f:2,sc:-60,cu:4},3,'h'],[{t:-4,a1:[60,80],w:170,a2:[-60,40],w2:-110,l1:[12,4],l2:[-14,6],f:0,sc:-34,cu:12},5,'h'],[{t:-4,a1:[60,80],w:170,a2:[-60,40],w2:-110,l1:[12,4],l2:[-14,6],f:1,sc:-30,cu:12},2,'h']]},
  defeat:{air:1,k:[[{y:-1,t:-10,f:3,a1:[10,40],w:80,a2:[-40,20]},3],[kneel,5],[{y:-7,t:66,l1:[60,112],l2:[-40,70],a1:[70,10],a2:[50,20],w:80,w2:60,f:3},2],[{y:-8,t:88,l1:[-80,5],l2:[-86,12],a1:[100,10],a2:[84,10],w:96,w2:80,f:3,sc:-96,cu:0},1,'h']]},
  special:{k:[[{t:20,a1:[-60,40],a2:[-70,40],w:-80,w2:-90,l1:[50,70],l2:[10,60],sc:-20},2,'h'],[{t:40,x:4,a1:[95,0],w:95,a2:[-95,0],w2:-95,l1:[65,30],l2:[-60,0],sc:-90,cu:0,f:2},5,'h'],[{t:15,x:4,a1:[140,10],w:170,a2:[-30,20],w2:-60,l1:[50,60],l2:[-45,5],sc:-60},3,'h'],[{t:10,x:2},3],[{},1,'h']]},
  ult:{air:1,k:[[{y:-4,t:4,a1:[75,60],w:200,a2:[65,70],w2:160,bf:1,l1:[46,72],l2:[-10,62],sc:-40},3,'h'],[{y:-4,x:1,t:4,a1:[76,60],w:202,a2:[66,70],w2:162,bf:1,l1:[47,74],l2:[-10,64],sc:-90,cu:-6,f:2},3,'h'],
    [{y:10,t:-8,a1:[120,10],w:140,a2:[-120,10],w2:-140,l1:[20,50],l2:[-5,20],sc:-170,f:2},3],[{y:18,t:-8,a1:[100,10],w:120,a2:[-100,10],w2:-120,l1:[22,54],l2:[-6,22],sc:-176,cu:-6,f:2},4,'h'],
    [{y:19,t:-10,a1:[140,10],w:160,a2:[-140,10],w2:-160,l1:[20,50],l2:[-4,20],sc:-164,cu:8,f:2},4,'h'],[{y:18,t:-8,a1:[100,10],w:120,a2:[-100,10],w2:-120,l1:[22,54],l2:[-6,22],sc:-176,cu:-6,f:2},4,'h'],
    [{y:19,t:-10,a1:[140,10],w:160,a2:[-140,10],w2:-160,l1:[20,50],l2:[-4,20],sc:-164,cu:8,f:2},4,'h'],[{y:8,t:10,a1:[60,20],w:90,a2:[-60,20],w2:-90,l1:[40,60],l2:[-10,40],sc:-170},3],[{y:-4,t:24,l1:[70,110],l2:[8,94],a1:[26,14],w:24,sc:-60},2,'h'],[{y:-1},1,'h']]},
  };})();
/* quiet lines the pair trade when they rest beside each other in co-op (speaker, line, expression) */
const BOND={
  id:[['sam','Jangan terlalu jauh dariku.','normal'],['sya','Kau masih menatapku seperti itu, Sam?','smile'],['sam','Kalau ini selesai, kita pulang.','normal'],['sya','Aku di sini. Aku tidak ke mana-mana.','smile'],['sam','...Kau benar. Aku butuh napas.','sad'],['sya','Napas dulu. Naganya tidak lari.','smile'],['sam','Tanganmu dingin. Pakai sarung tanganku.','normal'],['sya','Kau ingat jurang itu? Aku tidak pernah lupa.','sad']],
  en:[['sam','Stay close to me.','normal'],['sya','Still looking at me like that, Sam?','smile'],['sam','When this is over, we go home.','normal'],['sya','I am here. I am not going anywhere.','smile'],['sam','...You are right. I need to breathe.','sad'],['sya','Breathe first. The dragon is not running.','smile'],['sam','Your hands are cold. Take my gloves.','normal'],['sya','Remember the ravine? I never forgot.','sad']]};
const HERO={
  sam:{name:'SAM',rig:samRig,anims:SAM_ANIMS,hp:120,mp:60,atk:12,spd:1.85,walk:.85,jump:5.5,crit:.08,w:10,h:23,combo:['l1','l2','l3','l4','l5'],air:['a1','a2'],col:'#5c9bd6',col2:'#ffd86a',special:'Energy Slash',ult:'Dragon Breaker',
    tag:'Balanced swordsman. Heavy hits, long reach.',stats:[8,6,5,7]},
  sya:{name:'SYA',rig:syaRig,anims:SYA_ANIMS,hp:96,mp:70,atk:9,spd:2.2,walk:1,jump:5.8,crit:.16,w:9,h:23,combo:['l1','l2','l3','l4','l5'],air:['a1','a2','a3'],col:'#ff8a3c',col2:'#c58cff',special:'Shadow Dash',ult:'Phoenix Storm',
    tag:'Twin-blade duelist. Fast, fragile, critical.',stats:[6,4,9,9]}};

/* ===== enemy rigs: humanoids share the puppet rig, creatures have their own drawers ===== */
const EFW=64,EFH=52,EOX=26,EOY=47, BFW=112,BFH=92,BOX=46,BOY=86;
function hum(o){const m=o.m,b={};for(const k in m){const c=m[k];const d=mul(c,.72);if(RAMP.has(c)&&!RAMP.has(d))RAMP.set(d,[c,mul(c,.5)]);b[k]=d}
  return Object.assign({thigh:4,shin:4,foot:1,footL:3,torso:6,torsoW:4,uarm:4,farm:4,armT:2,legT:2,legGap:1,back:b,base:{}},o)}
const HEADS={
 goblin:{ax:5,ay:7,bmp:['k...gGg..','kg.gGGGg.','kggggggg.','.kgggyegg','..kgggggG','...kgwgw.','....kgg..'],pal:{g:hex('#6aa84a'),G:hex('#98d868'),k:hex('#3c6a34'),y:hex('#ffe060'),e:hex('#201418'),w:hex('#fff6e0')},faces:{3:[[5,3,'k'],[6,3,'k']]}},
 skull:{ax:4,ay:7,bmp:['..wWWw..','.wWWWWw.','.wwwwwww','.wweewew','.bwwwwww','..bwewe.','..bwwww.'],pal:{w:hex('#e8e4d0'),W:hex('#ffffff'),b:hex('#a8a490'),e:hex('#201820')},faces:{}},
 hood:{ax:4,ay:7,bmp:['..cCCc..','.cCCCCc.','cccwwwww','ccweewew','ccbwwwww','.cbwewe.','..bwwww.'],pal:{c:hex('#5a4a3a'),C:hex('#7e6a52'),w:hex('#e8e4d0'),b:hex('#a8a490'),e:hex('#201820')},faces:{}},
 orc:{ax:5,ay:8,bmp:['...mmmm....','..qoOOOo...','.qoOOOOoo..','.qooooroo..','.qoooooooo.','.qqoowoowo.','..qoooooo..','...qqooo...'],pal:{m:hex('#3a2a2a'),o:hex('#7a9a5a'),O:hex('#a2c27a'),q:hex('#4e6a40'),r:hex('#ff5040'),w:hex('#fff6e0')},faces:{}},
 knight:{ax:4,ay:8,bmp:['pp..aAa..','.ppaAAAa.','.paAAAAAa','.zaaaaaaa','.zaazrrra','.zaaaaaAa','.zzaaaaa.','..zzaaa..'],pal:{a:hex('#4a4e68'),A:hex('#8088a8'),z:hex('#2a2c40'),r:hex('#ff4a4a'),p:hex('#8a3aa8')},faces:{}},
 assassin:{ax:4,ay:7,bmp:['..vVVv...','.vVVVVv..','vvVvvvvv.','vvvmmmcm.','.vvmmmmm.','.vvvmmm..','..vvv....'],pal:{v:hex('#3a3058'),V:hex('#5c4e88'),m:hex('#1a1428'),c:hex('#7af0ff')},faces:{}},
 lizard:{ax:5,ay:7,bmp:['h..........','.hh.dDd....','..xdDDDd...','..xddydDdd.','..xddddddDd','...xdwdwdw.','....xddd...'],pal:{d:hex('#a04030'),D:hex('#d86848'),x:hex('#682420'),h:hex('#e8d8a0'),y:hex('#ffe060'),w:hex('#fff6e0')},faces:{}},
 demon:{ax:5,ay:8,bmp:['.k....k...','.kk..kk...','..xfFFf...','.xfFFFFf..','.xfffyfyf.','.xfffffff.','..xfyyyf..','...xfff...'],pal:{f:hex('#d84a1c'),F:hex('#ff9a3c'),x:hex('#7a1c10'),k:hex('#2a1418'),y:hex('#fff08a')},faces:{}},
 ice:{ax:4,ay:6,bmp:['..I..I...','.jIi.Ii..','.jiIIIii.','jjiiicic.','jjiiiiii.','.jjiiii..'],pal:{i:hex('#8cc8e8'),I:hex('#e0f6ff'),j:hex('#4a7aa8'),c:hex('#ffffff')},faces:{}},
 grukk:{ax:6,ay:11,bmp:['....aAAAa....','h..aAAAAAa...','hh.aaAAAaaa..','.hhaaaaaaaaa.','k.kgggrrggg..','kkgggggyeggg.','.kggggggggggG','..kggggggggg.','..kkgwggwgw..','...kkgggggg..','....kkggg....'],pal:{g:hex('#5a9a44'),G:hex('#8ccc62'),k:hex('#2e5a2c'),a:hex('#6a7080'),A:hex('#a8b0c0'),h:hex('#e8dcb0'),y:hex('#ffe060'),e:hex('#201418'),w:hex('#fff6e0'),r:hex('#c8322b')},faces:{}},
 ignis:{ax:6,ay:12,bmp:['kk.......kk..','.kk.....kk...','..kk...kk....','...xfFFFf....','..xfFFFFFf...','.xffFFFFfff..','.xfffffyyfyy.','.xfffffffffF.','.xxfffffffff.','..xffyywyywf.','...xxfffff...','.....xff.....'],pal:{f:hex('#c83a18'),F:hex('#ff8a30'),x:hex('#6a1410'),k:hex('#241014'),y:hex('#fff08a'),w:hex('#ffffff')},faces:{}},
 glacius:{ax:6,ay:10,bmp:['.I....sWWs...','.II..sWWWWs..','..IIsWWWWWWs.','..ssWWwwwwww.','.sswwwbbbbbw.','.sswwbbcbbcb.','.sswwbbbbbbbb','..sswbbwbwbw.','..ssswbbbbb..','...ssswwww...'],pal:{w:hex('#dfeaf4'),W:hex('#ffffff'),s:hex('#9ab0c8'),b:hex('#5a7a9c'),c:hex('#9af6ff'),I:hex('#bfeaff')},faces:{}},
 malgrim:{ax:5,ay:11,bmp:['..o.o.o.o...','..ooooooo...','..zaAAAAa...','.zaAAAAAAa..','.zaaAAAAaaa.','.zaaaaaaaaa.','.zazrrrrraa.','.zaaaaaaaAa.','.zzaaazaaa..','..zzaazaa...','...zzaaa....'],pal:{a:hex('#3a3c54'),A:hex('#6c7494'),z:hex('#1e2030'),r:hex('#ff3a5a'),o:hex('#f2c14e')},faces:{}},
};
function eAnims(o){o=o||{};const W=o.wind||5,amp=o.amp||22,ln=o.lean||6;
  const A={
   idle:{loop:1,k:[[{},7,'h'],[{l1:[12,10],l2:[-12,10],hy:-1},7,'h']]},
   walk:{loop:1,n:6,fn:u=>{const p=u*TAU;return{t:ln,l1:[amp*sn(p),6+amp*1.2*mx0(Math.cos(p))],l2:[amp*sn(p+Math.PI),6+amp*1.2*mx0(Math.cos(p+Math.PI))],a2:[(o.sw||20)*sn(p)-6,20]}}},
   hurt:{k:[[{t:-22,x:-2,hx:-1,a1:[-20,40],a2:[-60,20],l1:[4,8],l2:[-24,28],f:3},3,'h'],[{t:-10,x:-1},2,'h']]},
   die:{air:1,k:[[{y:1,t:-40,a1:[-80,20],a2:[-100,10],l1:[50,30],l2:[20,40],f:3},2],[{y:-4,t:-76,a1:[-110,20],a2:[-90,20],l1:[80,20],l2:[60,40],f:3},2],[{y:o.lieY||-6,t:-88,a1:[-100,10],a2:[-80,20],l1:[86,6],l2:[72,24],w:-90,f:3},1,'h']]},
   air:{air:1,loop:1,k:[[{y:-2,t:-55,a1:[-100,20],a2:[-120,10],l1:[70,30],l2:[40,40],f:3},2,'h'],[{y:-2,t:-60,a1:[-106,20],a2:[-114,10],l1:[74,32],l2:[44,42],f:3},2,'h']]},
  };
  const T={
   slash:[[{t:-8,x:-1,a1:[150,30],w:222,a2:[30,50]},W,'h'],[{t:18,x:2,a1:[95,5],w:95,l1:[40,44],l2:[-34,8]},1,'h'],[{t:22,x:3,a1:[44,10],w:50,l1:[42,48],l2:[-36,8]},3,'h'],[{t:10,x:1},2],[{},1,'h']],
   stab:[[{t:-6,x:-2,a1:[-40,70],w:80,l1:[14,10],l2:[-24,20]},W,'h'],[{t:22,x:4,a1:[92,0],w:90,l1:[48,48],l2:[-44,6]},3,'h'],[{t:12,x:2},2],[{},1,'h']],
   smash:[[{t:-14,a1:[175,15],w:210,a2:[160,30],bf:1,l1:[12,8],l2:[-22,18]},W,'h'],[{t:30,x:3,a1:[62,5],w:66,a2:[52,20],bf:1,l1:[50,62],l2:[-42,8]},4,'h'],[{t:14,x:2,bf:1},3],[{},1,'h']],
   shoot:[[{t:-2,a1:[88,2],w:90,a2:[60,60],bf:0},2],[{t:-4,a1:[90,0],w:90,a2:[20,120]},W,'h'],[{t:0,a1:[92,0],w:90,a2:[-30,60]},3,'h'],[{},1,'h']],
   cast:[[{t:-8,a1:[150,20],a2:[140,30],bf:1,hy:1},W,'h'],[{t:16,x:2,a1:[92,0],a2:[80,10],bf:1},4,'h'],[{},2,'h']],
   lunge:[[{t:24,x:-3,a1:[-50,60],w:86,l1:[52,84],l2:[14,66]},W,'h'],[{t:34,x:6,a1:[92,0],w:90,a2:[-80,10],l1:[62,50],l2:[-56,0]},5,'h'],[{t:16,x:3},3],[{},1,'h']],
  };
  A.atk=o.atk?{k:T[o.atk]}:{k:T.slash};if(o.atk2)A.atk2={k:T[o.atk2]};
  if(o.block)A.block={k:[[{t:-4,x:-1,a2:[80,40],bf:1,a1:[20,60],l1:[28,30],l2:[-26,22]},1,'h']]};
  if(o.extra)Object.assign(A,o.extra);
  return A;
}
const sword=(len,wide,blade,edge,guard,grip)=>({kind:'sword',len,wide,blade:hex(blade),edge:hex(edge||'#ffffff'),guard:hex(guard||'#8a8a9a'),grip:hex(grip||'#3a2a2a'),gw:wide>1?2:1,gl:2});
const HUM={
 goblin:()=>({R:hum({thigh:3,shin:3,torso:5,uarm:3,farm:3,head:HEADS.goblin,m:{sleeve:mat('#6aa84a','#98d868','#3c6a34'),fore:mat('#6aa84a'),hand:mat('#6aa84a'),thigh:mat('#7a5a3a'),shin:mat('#6aa84a'),boot:hex('#3c2a1c'),torso:mat('#8a6a42','#b08a58','#5e462c')},w1:sword(7,1,'#c8c8d0'),base:{t:14,a1:[40,60],a2:[-30,40],l1:[26,22],l2:[-20,18],w:120}}),A:eAnims({atk:'stab',wind:4,amp:30,lean:16})}),
 skeleton:()=>({R:hum({torsoW:3,armT:1,legT:1,handT:1,footL:2,head:HEADS.skull,m:{sleeve:mat('#e8e4d0','#ffffff','#a8a490'),fore:mat('#e8e4d0'),hand:mat('#e8e4d0'),thigh:mat('#e8e4d0'),shin:mat('#e8e4d0'),boot:hex('#a8a490'),torso:mat('#d8d4c0','#f4f0e0','#989480')},torsoFx:(L,hx,hy,nx,ny)=>{for(let i=1;i<5;i+=2)L.line(hx-1,hy-i-1,hx+1,hy-i-1,hex('#3a3040'),1)},
    w1:sword(11,1,'#b8b8a8','#e8e8d8','#7a6a4a'),shield:{r:4,col:hex('#7a5a3a'),col2:hex('#9a7a52'),boss:hex('#c8c8d0')},base:{t:4,a1:[40,60],a2:[30,50],l1:[14,8],l2:[-12,8],w:150}}),A:eAnims({atk:'slash',wind:6,block:1})}),
 archer:()=>({R:hum({torsoW:3,armT:1,legT:1,handT:1,footL:2,head:HEADS.hood,m:{sleeve:mat('#5a4a3a','#7e6a52','#3a2e24'),fore:mat('#e8e4d0'),hand:mat('#e8e4d0'),thigh:mat('#e8e4d0'),shin:mat('#e8e4d0'),boot:hex('#a8a490'),torso:mat('#5a4a3a')},
    w1:{kind:'bow',len:12,blade:hex('#8a6a3a'),edge:hex('#e8e4d0')},base:{t:2,a1:[70,20],a2:[10,30],l1:[14,8],l2:[-12,8],w:90}}),A:eAnims({atk:'shoot',wind:7})}),
 orc:()=>({R:hum({thigh:4,shin:4,torso:8,torsoW:7,uarm:5,farm:5,armT:3,legT:3,handT:3,footL:4,pauldron:4,head:HEADS.orc,hipW:7,m:{sleeve:mat('#7a9a5a','#a2c27a','#4e6a40'),fore:mat('#7a9a5a'),hand:mat('#7a9a5a'),pauld:mat('#5a4a44','#7e6a60','#3a2e2c'),thigh:mat('#5a4234','#7a5c48','#3a2a22'),shin:mat('#7a9a5a'),boot:hex('#2c2018'),torso:mat('#6a5040','#8c6e58','#463428'),belt:mat('#3a2a22')},
    w1:{kind:'club',len:14,wide:4,blade:hex('#6a4a30'),edge:hex('#d8d8e0'),grip:hex('#4a3220')},base:{t:8,a1:[30,50],a2:[-20,30],l1:[18,12],l2:[-16,10],w:130}}),A:eAnims({atk:'smash',wind:9,amp:18})}),
 knight:()=>({R:hum({torso:7,torsoW:5,armT:2,legT:2,pauldron:4,head:HEADS.knight,hipW:5,m:{sleeve:mat('#4a4e68','#8088a8','#2a2c40'),fore:mat('#4a4e68'),hand:mat('#2a2c40'),pauld:mat('#5a5e7a','#9098b8','#34364c'),thigh:mat('#3a3c54','#5c6080','#22243a'),shin:mat('#4a4e68'),boot:hex('#1c1c2a'),torso:mat('#4a4e68'),belt:mat('#8a3aa8')},cape:{len:10,col:mat('#6a2a88','#8a3aa8','#461a5e')},
    w1:sword(14,2,'#9aa0b8','#e0e4f4','#8a3aa8'),shield:{r:5,col:hex('#3a3c54'),col2:hex('#5c6080'),boss:hex('#ff4a4a')},base:{t:4,a1:[40,62],a2:[36,50],l1:[18,12],l2:[-14,10],w:150,sc:-18}}),A:eAnims({atk:'slash',atk2:'lunge',wind:6,block:1})}),
 assassin:()=>({R:hum({thigh:4,shin:5,torso:6,torsoW:4,head:HEADS.assassin,m:{sleeve:mat('#3a3058','#5c4e88','#221a38'),fore:mat('#2a2244'),hand:mat('#1a1428'),thigh:mat('#2a2244','#443a6c','#18122a'),shin:mat('#3a3058'),boot:hex('#120e1e'),torso:mat('#3a3058'),belt:mat('#b82a4a')},scarf:{n:4,sl:3,cols:[mat('#b82a4a','#e84a6a','#7a1a30')],dx:-1,dy:0},
    w1:sword(8,1,'#c8f4ff','#ffffff','#5c4e88'),w2:sword(8,1,'#c8f4ff','#ffffff','#5c4e88'),base:{t:16,a1:[30,70],a2:[-40,50],l1:[28,22],l2:[-22,16],w:130,w2:-70,sc:-40}}),A:eAnims({atk:'slash',atk2:'lunge',wind:3,amp:36,lean:24})}),
 guard:()=>({R:hum({torso:7,torsoW:5,pauldron:3,head:HEADS.lizard,hipW:5,tail:{n:4,sl:3,th:[3,2,2,1]},m:{sleeve:mat('#a04030','#d86848','#682420'),fore:mat('#c8a040','#f0c860','#8a6a20'),hand:mat('#a04030'),pauld:mat('#c8a040'),thigh:mat('#a04030'),shin:mat('#c8a040'),boot:hex('#3a1c18'),torso:mat('#b89038','#e0b850','#7a5e20'),tail:mat('#a04030'),belt:mat('#682420')},
    w1:{kind:'spear',len:13,back:7,grip:hex('#6a4a30'),blade:hex('#e0e4f4'),edge:hex('#ffffff')},shield:{r:5,col:hex('#8a2a20'),col2:hex('#c8a040'),boss:hex('#ffe060')},base:{t:8,a1:[30,60],a2:[40,50],l1:[20,14],l2:[-16,12],w:95,sc:-20}}),A:eAnims({atk:'stab',atk2:'cast',wind:6,block:1})}),
 demon:()=>({R:hum({noLegs:1,torso:7,torsoW:5,uarm:4,farm:5,head:HEADS.demon,wisp:(L,hx,hy,P)=>{const c=[mat('#d84a1c','#ff9a3c','#7a1c10'),mat('#ff9a3c','#ffd060','#d84a1c')];for(let i=0;i<7;i++){const w=3-i*.45,o=Math.sin(i*.9+(P.sc||0)*.1)*1.6;L.line(hx-w+o,hy+i,hx+w+o,hy+i,c[i>3?1:0],1)}},
    m:{sleeve:mat('#d84a1c','#ff9a3c','#7a1c10'),fore:mat('#7a1c10','#b83a18','#4a1010'),hand:mat('#ffd060'),torso:mat('#b83a18','#e86a2a','#6a1410')},base:{t:10,a1:[50,50],a2:[30,60],y:6,l1:[0,0],l2:[0,0],sc:0}}),
    A:{idle:{air:1,loop:1,k:[[{sc:0},4,'h'],[{sc:10,y:7},4,'h'],[{sc:20},4,'h'],[{sc:30,y:5},4,'h']]},walk:{air:1,loop:1,k:[[{t:18,sc:0},3,'h'],[{t:18,sc:12,y:7},3,'h'],[{t:18,sc:24},3,'h']]},
      atk:{air:1,k:[[{t:-8,a1:[150,20],a2:[140,30],bf:1,y:8},7,'h'],[{t:18,x:2,a1:[92,0],a2:[80,10],bf:1,sc:10},4,'h'],[{sc:20},2,'h']]},hurt:{air:1,k:[[{t:-22,x:-2,a1:[-20,40],a2:[-60,20],sc:5},3,'h'],[{t:-8,sc:15},2,'h']]},
      air:{air:1,loop:1,k:[[{t:-30,sc:0},2,'h'],[{t:-34,sc:14},2,'h']]},die:{air:1,k:[[{t:-30,y:4,a1:[-80,20],a2:[-100,10]},2],[{t:-60,y:0,a1:[-110,20],a2:[-90,20],sc:20},2],[{t:-80,y:-4,sc:40},1,'h']]}}}),
 icemon:()=>({R:hum({thigh:3,shin:4,torso:9,torsoW:8,uarm:5,farm:6,armT:4,farmT:4,legT:3,handT:4,footL:5,pauldron:5,head:HEADS.ice,hipW:7,m:{sleeve:mat('#8cc8e8','#e0f6ff','#4a7aa8'),fore:mat('#6aa8d0','#a8dcf4','#3a6a98'),hand:mat('#e0f6ff'),pauld:mat('#bfeaff','#ffffff','#7ab0d8'),thigh:mat('#6aa8d0'),shin:mat('#8cc8e8'),boot:hex('#3a5a80'),torso:mat('#7ab8dc','#c8ecfc','#44709c')},
    torsoFx:(L,hx,hy,nx,ny)=>{L.set(nx,ny+3,hex('#ffffff'));L.set(nx+1,ny+4,hex('#9af6ff'));L.line(nx-3,ny-1,nx-5,ny-4,hex('#e0f6ff'),1)},base:{t:12,a1:[20,30],a2:[-10,30],l1:[16,10],l2:[-14,10]}}),A:eAnims({atk:'smash',atk2:'cast',wind:9,amp:16})}),
};
const BOSSRIG={
 grukk:()=>({R:hum({thigh:7,shin:7,foot:2,footL:6,torso:13,torsoW:11,uarm:8,farm:8,armT:5,farmT:5,legT:5,handT:5,legGap:3,pauldron:7,hipW:11,head:HEADS.grukk,m:{sleeve:mat('#5a9a44','#8ccc62','#2e5a2c'),fore:mat('#6a5040','#8c6e58','#463428'),hand:mat('#5a9a44'),pauld:mat('#6a7080','#a8b0c0','#3e4250'),thigh:mat('#5a4234','#7a5c48','#3a2a22'),shin:mat('#5a9a44'),boot:hex('#2c2018'),torso:mat('#7a5a3c','#a07a52','#4e3826'),belt:mat('#c8322b')},
    torsoFx:(L,hx,hy,nx,ny)=>{L.line(nx-4,ny+3,hx+4,hy-3,hex('#3a2a22'),2);L.disc(hx+1,hy-1,2,hex('#f2c14e'))},
    w1:{kind:'club',len:24,wide:7,blade:hex('#5e4028'),edge:hex('#e0e0e8'),grip:hex('#3e2a1a')},base:{t:10,a1:[30,50],a2:[-20,30],l1:[20,14],l2:[-18,12],w:135}}),
   A:eAnims({atk:'smash',atk2:'lunge',wind:8,amp:18,lieY:-11,extra:{roar:{k:[[{t:-14,a1:[-40,60],a2:[-60,50],w:200,hy:1},10,'h'],[{},2,'h']]}}})}),
 ignis:()=>({R:hum({noLegs:1,torso:14,torsoW:10,uarm:8,farm:9,armT:4,farmT:4,handT:5,pauldron:6,head:HEADS.ignis,wisp:(L,hx,hy,P)=>{const c=[mat('#c83a18','#ff8a30','#6a1410'),mat('#ff8a30','#ffd060','#c83a18')];for(let i=0;i<14;i++){const w=6-i*.42,o=Math.sin(i*.6+(P.sc||0)*.1)*2.4;L.line(hx-w+o,hy+i,hx+w+o,hy+i,c[i>8?1:0],1)}},
    wing:(L,sx,sy,P)=>{const a=-60-(P.wg||0),c=mat('#6a1410','#a02818','#3a0c0c');const[s,cc]=ang(a+180);const tx=sx+s*22,ty=sy-12-(P.wg||0)*.2;L.poly([[sx-2,sy],[tx,ty],[tx+3,ty+12],[sx-10,sy+10],[sx-14,sy+16],[sx-4,sy+8]].map(p=>[Math.round(p[0]),Math.round(p[1])]),c);L.line(sx-2,sy,tx,ty,hex('#241014'),1)},
    m:{sleeve:mat('#c83a18','#ff8a30','#6a1410'),fore:mat('#6a1410','#a02818','#3a0c0c'),hand:mat('#ffd060'),pauld:mat('#241014','#4a2028','#140a0c'),torso:mat('#a02c16','#d85a24','#5a1210')},
    torsoFx:(L,hx,hy,nx,ny)=>{L.disc(Math.round((hx+nx)/2)+1,Math.round((hy+ny)/2),2,hex('#ffd060'));L.set(Math.round((hx+nx)/2)+1,Math.round((hy+ny)/2),hex('#ffffff'))},base:{t:8,a1:[50,50],a2:[30,60],y:10,l1:[0,0],l2:[0,0],sc:0,wg:0}}),
   A:{idle:{air:1,loop:1,k:[[{sc:0,wg:0},4,'h'],[{sc:10,y:11,wg:10},4,'h'],[{sc:20,wg:20},4,'h'],[{sc:30,y:9,wg:10},4,'h']]},walk:{air:1,loop:1,k:[[{t:16,sc:0,wg:0},3,'h'],[{t:16,sc:12,y:11,wg:14},3,'h'],[{t:16,sc:24,wg:24},3,'h']]},
     atk:{air:1,k:[[{t:-8,a1:[150,20],a2:[140,30],bf:1,y:12,wg:24},8,'h'],[{t:18,x:3,a1:[92,0],a2:[80,10],bf:1,sc:10},5,'h'],[{sc:20},2,'h']]},
     atk2:{air:1,k:[[{t:-12,a1:[170,10],a2:[-170,10],y:14,wg:30,hy:1},10,'h'],[{t:20,y:6,a1:[40,10],a2:[20,10],sc:10},6,'h'],[{sc:20},2,'h']]},
     dash:{air:1,k:[[{t:30,x:-4,a1:[-60,40],a2:[-80,30],wg:30},6,'h'],[{t:44,x:6,a1:[92,0],a2:[80,0],bf:1,wg:-10,sc:30},8,'h'],[{},2,'h']]},
     hurt:{air:1,k:[[{t:-18,x:-2,a1:[-20,40],a2:[-60,20],sc:5},3,'h'],[{t:-8,sc:15},2,'h']]},air:{air:1,loop:1,k:[[{t:-20},2,'h']]},
     die:{air:1,k:[[{t:-20,y:8,a1:[-80,20],a2:[-100,10]},4],[{t:-50,y:2,a1:[-110,20],a2:[-90,20],sc:20,wg:-20},4],[{t:-80,y:-8,sc:40,wg:-30},1,'h']]}}}),
 glacius:()=>({R:hum({thigh:6,shin:7,foot:2,footL:7,torso:15,torsoW:13,uarm:9,farm:10,armT:6,farmT:6,legT:5,handT:6,legGap:3,pauldron:8,hipW:11,head:HEADS.glacius,m:{sleeve:mat('#dfeaf4','#ffffff','#9ab0c8'),fore:mat('#c8d8ea','#f0f8ff','#8aa0bc'),hand:mat('#5a7a9c','#7a9cc0','#3a5674'),pauld:mat('#bfeaff','#ffffff','#7ab0d8'),thigh:mat('#c8d8ea'),shin:mat('#dfeaf4'),boot:hex('#3a5674'),torso:mat('#d4e2f0','#ffffff','#90a8c2')},
    torsoFx:(L,hx,hy,nx,ny)=>{L.line(nx-6,ny,nx-9,ny-6,hex('#bfeaff'),2);L.line(nx-3,ny-1,nx-4,ny-7,hex('#e0f6ff'),2);for(let i=0;i<4;i++)L.set(hx-3+i*2,hy-4-i%2*3,hex('#9ab0c8'))},base:{t:14,a1:[24,30],a2:[-10,30],l1:[18,12],l2:[-16,12]}}),
   A:eAnims({atk:'smash',atk2:'cast',wind:8,amp:16,lieY:-12,extra:{roar:{k:[[{t:-12,a1:[160,20],a2:[150,30],bf:1,hy:1},10,'h'],[{},2,'h']]},roll:{air:1,loop:1,n:8,fn:u=>{const q=360*u;return{y:-9,t:30+q,l1:[110+q,140],l2:[88+q,130],a1:[70+q,100],a2:[45+q,100]}}}}})}),
 malgrim:()=>({R:hum({thigh:7,shin:7,foot:2,footL:5,torso:12,torsoW:8,uarm:7,farm:7,armT:4,farmT:3,legT:4,handT:4,legGap:2,pauldron:7,hipW:8,head:HEADS.malgrim,m:{sleeve:mat('#3a3c54','#6c7494','#1e2030'),fore:mat('#3a3c54'),hand:mat('#1e2030'),pauld:mat('#4a4e6c','#8088a8','#2a2c40'),thigh:mat('#2e3046','#4c5070','#1a1c2a'),shin:mat('#3a3c54'),boot:hex('#12121c'),torso:mat('#34364e','#5c6284','#1c1e2c'),belt:mat('#f2c14e')},cape:{len:20,col:mat('#7a1a30','#b02a48','#4a0e1c')},
    torsoFx:(L,hx,hy,nx,ny)=>{L.set(nx+1,ny+4,hex('#ff3a5a'));L.set(nx+1,ny+5,hex('#ff3a5a'));L.set(nx+2,ny+4,hex('#ff8a9a'))},
    w1:{kind:'sword',len:26,wide:3,blade:hex('#5a5e80'),edge:hex('#c8ccf0'),fuller:hex('#ff3a5a'),guard:hex('#f2c14e'),grip:hex('#2a1a20'),gw:4,gl:4},base:{t:4,a1:[40,60],a2:[-20,30],l1:[18,12],l2:[-16,10],w:150,sc:-16}}),
   A:eAnims({atk:'slash',atk2:'lunge',wind:6,amp:20,lieY:-11,block:1,extra:{atk3:{k:[[{t:-14,a1:[175,15],w:210,a2:[160,30],bf:1},7,'h'],[{t:30,x:3,a1:[62,5],w:66,a2:[52,20],bf:1,l1:[50,62],l2:[-42,8]},6,'h'],[{t:14,bf:1},3],[{},1,'h']]},roar:{k:[[{t:-8,a1:[170,10],w:185,a2:[-40,60]},10,'h'],[{},2,'h']]}}})}),
};
/* ---- creature drawers ---- */
function drawSlime(pb,R,P,ox,oy){const r=R.r*(P.s||1),sq=P.sq||0,rx=r*(1+sq*.35),ry=r*(1-sq*.35)*.82,cy=oy-ry-(P.y||0);const L=layer(pb.w,pb.h);
  L.ell(ox,Math.round(cy),rx,ry,R.col);L.rect(Math.round(ox-rx+1),Math.round(cy),Math.round(rx*2-1),Math.round(ry)+1,R.col);L.shade();
  L.set(ox-rx*.4,cy-ry*.5,R.hi);L.set(ox-rx*.4+1,cy-ry*.5,R.hi);L.set(ox-rx*.4,cy-ry*.5+1,R.hi);
  const ex=ox+rx*.25,ey=cy+ry*.05;if(P.f===3){L.line(ex-1,ey,ex,ey+1,R.eye,1);L.line(ex+3,ey+1,ex+4,ey,R.eye,1)}else{L.rect(ex-1,ey-1,R.big?2:1,2,R.eye);L.rect(ex+3,ey-1,R.big?2:1,2,R.eye)}
  if(R.crown){const cx=Math.round(ox-3),ty=Math.round(cy-ry-4);L.bmp(['o.o.o.o','ooooooo','orooboo'],{o:hex('#f2c14e'),r:hex('#ff4a4a'),b:hex('#5ac8ff')},cx,ty)}
  pb.comp(L);pb.outline(OUTL)}
const SLIME_A={idle:{loop:1,k:[[{sq:0},5,'h'],[{sq:.2},5,'h']]},walk:{loop:1,k:[[{sq:.5},3,'h'],[{sq:-.4,y:3},2,'h'],[{sq:-.2,y:7},3,'h'],[{sq:-.3,y:3},2,'h'],[{sq:.6},2,'h']]},atk:{k:[[{sq:.7},6,'h'],[{sq:-.5,y:4},3,'h'],[{sq:.4},2,'h']]},hurt:{k:[[{sq:.7,f:3},4,'h']]},air:{loop:1,k:[[{sq:-.3,f:3},2,'h']]},die:{k:[[{sq:.6,f:3},2,'h'],[{sq:1,f:3,s:.9},2,'h'],[{sq:1.6,f:3,s:.7},2,'h'],[{sq:2,f:3,s:.4},1,'h']]}};
function drawBat(pb,R,P,ox,oy){const s=R.s||1,cy=oy-10*s-(P.y||0),L=layer(pb.w,pb.h),wg=P.wing||0;
  for(const d of[-1,1]){const tx=ox+d*11*s,ty=cy-wg*8*s;L.poly([[ox+d*2,cy-1],[tx,ty],[ox+d*8*s,cy+2+wg*2],[ox+d*5*s,cy+1],[ox+d*3*s,cy+4]].map(p=>[Math.round(p[0]),Math.round(p[1])]),d<0?R.wing2:R.wing);L.line(ox+d*2,cy-1,tx,ty,R.bone,1)}
  L.ell(ox,Math.round(cy),3*s,3.4*s,R.col);L.shade();L.set(ox-2*s,cy-4*s,R.col);L.set(ox+2*s,cy-4*s,R.col);L.set(ox-3*s,cy-5*s,R.col);L.set(ox+3*s,cy-5*s,R.col);
  L.set(ox+1,cy-1,R.eye);L.set(ox+2+(s>1?1:0),cy-1,R.eye);if(P.f!==3){L.set(ox+1,cy+1,hex('#ffffff'))}
  pb.comp(L);pb.outline(OUTL)}
const BAT_A={idle:{loop:1,k:[[{wing:1},2,'h'],[{wing:.3,y:1},2,'h'],[{wing:-.6,y:2},2,'h'],[{wing:.3,y:1},2,'h']]},atk:{loop:1,k:[[{wing:1.2},2,'h'],[{wing:.9,y:1},2,'h']]},hurt:{k:[[{wing:-.8,f:3},4,'h']]},air:{loop:1,k:[[{wing:-1,f:3},2,'h']]},die:{k:[[{wing:-1,f:3},2,'h'],[{wing:-1.2,f:3,y:-2},2,'h']]}};BAT_A.walk=BAT_A.idle;
function drawSpider(pb,R,P,ox,oy){const s=R.s,ph=(P.ph||0)*TAU,rear=P.rear||0,cu=P.curl||0,by=oy-R.h-(P.y||0)+cu*R.h*.5,L=layer(pb.w,pb.h);
  const leg=(i,far)=>{const side=i<2?1:-1,k=i%2,bx=ox+side*(2+k*2)*s*.6+(side>0?2*s:-2*s),fx0=ox+side*(6+k*5)*s*(1-cu*.6)+(side>0?3*s:-4*s);
    let fx=fx0+Math.sin(ph+i*1.7+(far?Math.PI:0))*2*s,fy=oy-Math.max(0,Math.cos(ph+i*1.7+(far?Math.PI:0)))*2*s;
    if(side>0&&rear){fy-=rear*(8+k*5)*s;fx+=rear*3*s}
    const kx=(bx+fx)/2+side*1.5*s,ky=by-(4+k*2)*s*(1-cu)-(side>0?rear*5*s:0);
    L.line(bx,by,kx,ky,far?R.leg2:R.leg,s>1.5?2:1);L.line(kx,ky,fx,fy,far?R.leg2:R.leg,s>1.5?2:1)};
  for(let i=0;i<4;i++)leg(i,1);pb.comp(L);L.clear();
  L.ell(Math.round(ox-4*s),Math.round(by-rear*1*s-1*s),5.2*s,4.2*s,R.col);L.ell(Math.round(ox+3*s),Math.round(by-rear*3*s),3*s,2.6*s,R.col2);L.shade();
  L.set(ox-5*s,by-2*s,R.mark);L.set(ox-4*s,by-3*s,R.mark);L.set(ox-3*s,by-2*s,R.mark);if(s>1.5){L.rect(ox-6*s,by-3*s,3,2,R.mark);L.rect(ox-3*s,by-1*s,2,3,R.mark);L.rect(ox-8*s,by,2,2,R.mark)}
  const ex=Math.round(ox+4*s),ey=Math.round(by-rear*3*s-s*.6);L.set(ex,ey,R.eye);L.set(ex+Math.ceil(s),ey,R.eye);L.set(ex+Math.ceil(s),ey-Math.ceil(s),R.eye);if(s>1.5){L.rect(ex-1,ey-1,2,2,R.eye);L.rect(ex+3,ey-1,2,2,R.eye)}
  L.line(ex+1*s,ey+2*s,ex+1.5*s,ey+3.4*s,R.fang,1);L.line(ex-1,ey+2*s,ex-.5*s,ey+3.2*s,R.fang,1);
  pb.comp(L,OUTL);L.clear();for(let i=0;i<4;i++)leg(i,0);pb.comp(L,OUTL);pb.outline(OUTL)}
const SPIDER_A={idle:{loop:1,k:[[{ph:0},6,'h'],[{ph:0,y:-1},6,'h']]},walk:{loop:1,n:6,fn:u=>({ph:u})},atk:{k:[[{rear:.6,x:-1},3],[{rear:1,y:1},6,'h'],[{rear:.2,y:-1},3,'h'],[{},2,'h']]},atk2:{k:[[{rear:.5,y:2},8,'h'],[{rear:.1,y:-1},3,'h'],[{},1,'h']]},hurt:{k:[[{curl:.3,f:3},4,'h']]},air:{loop:1,k:[[{curl:.5},2,'h']]},die:{k:[[{curl:.4},2,'h'],[{curl:.8},2,'h'],[{curl:1},1,'h']]}};
function creature(kind,o){
  if(kind==='slime')return{R:Object.assign({r:6,col:mat('#58c860','#a0f090','#2e8a44'),hi:hex('#e8ffe0'),eye:hex('#143018')},o),A:SLIME_A,draw:drawSlime};
  if(kind==='bat')return{R:Object.assign({s:1,col:mat('#5a4078','#8a68b0','#34244c'),wing:mat('#4a3468','#6e5094','#2a1c40'),wing2:mat('#3a2854','#4a3468','#20142e'),bone:hex('#2a1c40'),eye:hex('#ff5060')},o),A:BAT_A,draw:drawBat};
  return{R:Object.assign({s:1,h:7,col:mat('#4a3a5c','#7a6490','#2a2038'),col2:mat('#5a4870','#8a74a4','#342848'),leg:hex('#6a5880'),leg2:hex('#3a2c4c'),mark:hex('#e8455a'),eye:hex('#ff4a4a'),fang:hex('#f4f0e0')},o),A:SPIDER_A,draw:drawSpider};
}
const ESHEET={};
/* returns a baking job (resumable) or the finished sheet for an enemy art key */
function enemyArtJob(key){
  let D,fw=EFW,fh=EFH,ox=EOX,oy=EOY;
  if(HUM[key])D=HUM[key]();
  else if(BOSSRIG[key]){D=BOSSRIG[key]();fw=BFW;fh=BFH;ox=BOX;oy=BOY}
  else if(key==='slime')D=creature('slime');
  else if(key==='kingslime'){D=creature('slime',{r:15,big:1,crown:1,col:mat('#3aa8c8','#8ae0f0','#1e6a8a'),hi:hex('#e8ffff')});fw=72;fh=56;ox=36;oy=52}
  else if(key==='bat')D=creature('bat');
  else if(key==='elderbat'){D=creature('bat',{s:2,col:mat('#7a3048','#b85070','#4a1a2c'),wing:mat('#6a2840','#964060','#3e1424'),wing2:mat('#521e32','#6a2840','#2e0e1a'),eye:hex('#ffe060')});fw=72;fh=56;ox=36;oy=52}
  else if(key==='spider')D=creature('spider');
  else if(key==='arachne'){D=creature('spider',{s:3,h:20,col:mat('#3a2a50','#6a5488','#1e1630'),col2:mat('#4a3864','#7a6498','#2a1e40'),mark:hex('#ffb040'),eye:hex('#ffe060')});fw=BFW;fh=BFH;ox=52;oy=BOY}
  if(!D)throw new Error('no art '+key);
  return bakeFrames(D.R,D.A,fw,fh,ox,oy,D.draw);
}

/* ===== baked effect / item / prop sprites ===== */
const SPR={};
const A_=(a,rgb)=>((a<<24)|(hex(rgb)&0xffffff))>>>0;
function pbc(w,h,fn){const p=new PB(w,h);fn(p);const c=p.toCanvas();c.ax=w>>1;c.ay=h>>1;return c}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dith=(x,y,v)=>v*16>BAYER[(y&3)*4+(x&3)];
/* crescent slash, pose-angle convention (0 down, 90 forward, 180 up) */
function arcFrames(R,a0,a1,th,cols){const out=[],S=R*2+4;
  for(let f=0;f<4;f++){out.push(pbc(S,S,p=>{const c=S/2,s0=a0+(a1-a0)*f*.24,t=th*(1-f*.2);
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=x-c+.5,dy=y-c+.5,r=Math.hypot(dx,dy);if(r>R||r<R-t-1e-6)continue;let a=Math.atan2(dx,dy)/DEG;while(a<a0)a+=360;if(a<s0||a>a1)continue;
      const u=(a-s0)/(a1-s0),w=t*Math.pow(Math.sin(Math.PI*Math.min(1,u*.9+.1)),.6)*(.35+.65*u);if(r>R||r<R-w)continue;const k=(R-r)/w;
      if(f===3&&!dith(x,y,.5))continue;
      p.set(x,y,k<.3?cols[0]:k<.62?cols[1]:(dith(x,y,.75-f*.15)?cols[2]:0)||cols[2])}}))}
  return out}
function ringFrames(R,cols){const out=[];for(let f=0;f<6;f++)out.push(pbc(R*2+2,R*2+2,p=>{const c=R+1,ro=R*(.3+f*.14),ri=ro*(f<2?0:.4+f*.11);
  for(let y=0;y<R*2+2;y++)for(let x=0;x<R*2+2;x++){const r=Math.hypot(x-c+.5,y-c+.5);if(r<=ro&&r>=ri&&(f<4||dith(x,y,.9-(f-3)*.3)))p.set(x,y,cols[Math.min(cols.length-1,f<2?0:(r>ro-2?1:2))])}}));return out}
function lightSpr(R){return pbc(R*2,R*2,p=>{for(let y=0;y<R*2;y++)for(let x=0;x<R*2;x++){const r=Math.hypot(x-R+.5,y-R+.5)/R;if(r<1){const a=r<.45?255:r<.62?(dith(x,y,.6)?255:170):r<.8?(dith(x,y,.5)?170:90):(dith(x,y,.5)?90:0);if(a)p.set(x,y,(a<<24|0xffffff)>>>0)}}})}
function tint(cv,col){const c=mkCanvas(cv.width,cv.height),x=ctx2d(c);x.drawImage(cv,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);c.ax=cv.ax;c.ay=cv.ay;return c}
const ARCS={h:[22,25,165,8],h2:[22,150,290,8],v:[27,20,215,9],up:[28,-10,200,9],big:[32,-30,230,11],sm:[15,30,160,6]},LAZY=[];
/* a property that is painted on first use and then behaves like a normal one */
function lazyArt(o,k,make){const fix=v=>Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true});Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){const v=make();fix(v);return v},set:fix});LAZY.push([o,k])}
function fxWarm(){const ric=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>6}),60));const go=d=>{do{const e=LAZY.shift();if(!e)return;e[0][e[1]]}while(d.timeRemaining()>5);ric(go)};ric(go)}
function bakeFx(){
  const H=hex;
  const AP={sam:[H('#fff0f0'),H('#ff5a6a'),H('#c8102e')],sya:[H('#ffffff'),H('#d8a8ff'),H('#8a3ae0')],shadow:[H('#ffffff'),H('#c58cff'),H('#6a3ac8')],enemy:[H('#ffffff'),H('#e8e0d0'),H('#9a8a8a')],fire:[H('#fff6c0'),H('#ffa030'),H('#d83a18')],dark:[H('#ffd0e0'),H('#e03a6a'),H('#6a1a48')],ice:[H('#ffffff'),H('#a8ecff'),H('#4a9ad8')],gold:[H('#ffffff'),H('#ffe27a'),H('#e89a2a')]};
  /* the slash crescents are the slowest effect to paint and most fights use a few of them: each is painted when first asked for, or while the menu is idle (fxWarm) */
  SPR.arc={};for(const k in AP){const o=SPR.arc[k]={};for(const n in ARCS)lazyArt(o,n,()=>arcFrames(...ARCS[n],AP[k]))}
  SPR.ring={white:ringFrames(18,[H('#ffffff'),H('#fff0b0'),H('#ffc050')]),fire:ringFrames(22,[H('#fff6c0'),H('#ffa030'),H('#d83a18')]),ice:ringFrames(18,[H('#ffffff'),H('#a8ecff'),H('#4a9ad8')]),dark:ringFrames(18,[H('#ffd0e0'),H('#c58cff'),H('#6a3ac8')]),big:ringFrames(40,[H('#fff6c0'),H('#ffa030'),H('#d83a18')])};
  SPR.light={s:lightSpr(22),m:lightSpr(40),l:lightSpr(64),xl:lightSpr(96)};
  SPR.glow={};for(const[k,c]of Object.entries({fire:'#ff8a30',blue:'#4aa8ff',gold:'#ffd060',violet:'#a060ff',ice:'#8ae8ff',red:'#ff3a4a',green:'#6aff8a',white:'#ffffff'}))SPR.glow[k]={s:tint(SPR.light.s,c),m:tint(SPR.light.m,c),l:tint(SPR.light.l,c)};
  SPR.shadow=pbc(14,4,p=>{p.ell(7,2,6,1.4,A_(90,'#000000'))});SPR.shadowL=pbc(40,7,p=>{p.ell(20,3,19,3,A_(90,'#000000'))});
  // projectiles
  SPR.wave={sam:arcFrames(16,35,145,7,AP.sam),dark:arcFrames(18,35,145,8,AP.dark),ice:arcFrames(13,35,145,6,AP.ice),fire:arcFrames(16,35,145,8,AP.fire)};
  SPR.arrow=pbc(11,3,p=>{p.line(0,1,8,1,H('#8a6a3a'));p.set(9,1,H('#e0e4f4'));p.set(10,1,H('#ffffff'));p.set(8,0,H('#c8c8d0'));p.set(8,2,H('#c8c8d0'));p.set(0,0,H('#e8e4d0'));p.set(0,2,H('#e8e4d0'))});
  SPR.fireball=[0,1,2].map(f=>pbc(11,9,p=>{p.ell(6,4,3.5,3.5,H('#ff8a30'));p.ell(7,4,2,2,H('#ffe27a'));p.set(7,4,H('#ffffff'));for(let i=0;i<4;i++)p.set(3-i+(f+i)%2,4+((i+f)%3)-1,H(i<2?'#ff8a30':'#d83a18'))}));
  SPR.shard=pbc(9,5,p=>{p.poly([[0,2],[5,0],[8,2],[5,4]],H('#a8ecff'));p.line(1,2,7,2,H('#ffffff'));p.set(5,4,H('#4a9ad8'))});
  SPR.web=pbc(7,7,p=>{p.disc(3,3,3,H('#e8e8f4'));p.set(3,3,H('#a8a8c0'));p.set(1,2,H('#ffffff'));p.set(5,4,H('#a8a8c0'))});
  SPR.venom=pbc(6,6,p=>{p.disc(3,3,2,H('#8ae04a'));p.set(2,2,H('#e0ffb0'))});
  SPR.bolt=pbc(8,8,p=>{p.disc(4,4,3,H('#c58cff'));p.disc(4,4,1.5,H('#ffffff'))});
  SPR.feather=pbc(9,5,p=>{p.poly([[0,2],[4,0],[8,2],[4,4]],H('#ffa030'));p.line(0,2,8,2,H('#fff6c0'));p.set(1,1,H('#e8502a'));p.set(1,3,H('#e8502a'))});
  SPR.rock=pbc(10,10,p=>{p.disc(5,5,4,mat('#5a5060','#8a7e90','#34303c'));p.shade();p.outline(OUTL)});
  SPR.icicle=pbc(7,14,p=>{p.poly([[0,0],[6,0],[3,13]],mat('#a8ecff','#ffffff','#4a9ad8'));p.line(2,1,3,9,H('#ffffff'));p.outline(H('#2a4a78'))});
  // pickups
  SPR.coin=[0,1,2,3].map(f=>pbc(7,7,p=>{const w=[3,2,.8,2][f];p.ell(3,3,w,3,H('#f2c14e'));if(w>1){p.set(3-(w>2?1:0),2,H('#fff6c0'));p.set(3,4,H('#b8842a'))}p.outline(H('#6a4a1a'))}));
  SPR.gem=pbc(7,8,p=>{p.poly([[3,0],[6,3],[3,7],[0,3]],H('#5ac8ff'));p.line(1,3,3,1,H('#e0f8ff'));p.set(4,5,H('#2a78c8'));p.outline(H('#1a3a68'))});
  SPR.heart=pbc(9,8,p=>{p.bmp(['.rr.rr.','rRrrrrr','rRrrrrr','.rrrrr.','..rrr..','...r...'],{r:H('#e8455a'),R:H('#ffb0b8')},1,1);p.outline(H('#5a1424'))});
  SPR.potion=pbc(8,10,p=>{p.bmp(['..cc..','..gg..','.gggg.','grRrrg','grrrrg','grrrrg','.gggg.'],{c:H('#b8905a'),g:H('#e0f0ff'),r:H('#e8455a'),R:H('#ffb0b8')},1,1);p.outline(OUTL)});
  SPR.orb=pbc(5,5,p=>{p.disc(2,2,2,H('#7af0ff'));p.set(2,2,H('#ffffff'))});
  const chest=(body,band,open)=>pbc(18,15,p=>{const B=mat(body),G=H(band);if(open){p.rect(2,7,14,7,B);p.rect(2,1,14,4,mul(B,.6));p.rect(3,5,12,2,H('#1a1016'));p.rect(2,1,14,1,G);p.set(6,5,H('#ffe27a'));p.set(9,6,H('#ffe27a'));p.set(11,5,H('#fff6c0'))}else{p.rect(2,5,14,9,B);p.rect(3,3,12,2,B);p.rect(2,8,14,1,mul(B,.55))}
    p.shade();p.rect(4,open?7:3,2,open?7:11,G);p.rect(12,open?7:3,2,open?7:11,G);if(!open){p.rect(8,8,2,3,H('#fff6c0'));p.set(8,9,H('#3a2a1a'))}p.outline(OUTL)});
  SPR.chest={wood:[chest('#8a5a34','#c8c8d0',0),chest('#8a5a34','#c8c8d0',1)],gold:[chest('#b8422e','#f2c14e',0),chest('#b8422e','#f2c14e',1)],legend:[chest('#5a3a9a','#7af0ff',0),chest('#5a3a9a','#7af0ff',1)]};
  SPR.crate=pbc(14,14,p=>{const c=mat('#9a6a3e','#c89058','#6a4426');p.rect(1,1,12,12,c);p.shade();p.rect(1,1,12,1,H('#c89058'));p.line(2,2,11,11,H('#6a4426'));p.line(11,2,2,11,H('#6a4426'));p.rect(1,1,1,12,H('#6a4426'));p.rect(12,1,1,12,H('#6a4426'));p.outline(OUTL)});
  SPR.pot=pbc(11,12,p=>{const c=mat('#b86a4a','#e89a70','#7a3e2c');p.ell(5,7,4,4,c);p.rect(3,1,5,2,c);p.shade();p.rect(3,1,5,1,H('#e89a70'));p.line(2,6,8,6,H('#f2c14e'));p.outline(OUTL)});
  SPR.brazier=[0,1].map(l=>pbc(14,18,p=>{const s=mat('#6a6a7a','#a0a0b4','#3e3e4c');p.rect(6,8,2,8,s);p.rect(3,15,8,2,s);p.poly([[1,5],[12,5],[10,9],[3,9]],s);p.shade();if(l){p.rect(3,4,8,1,H('#ffa030'));p.set(5,4,H('#fff6c0'));p.set(8,4,H('#ffe27a'))}p.outline(OUTL)}));
  SPR.torch=pbc(5,9,p=>{p.rect(2,3,1,6,H('#6a4a30'));p.rect(1,2,3,2,H('#8a8a9a'));p.outline(OUTL)});
  SPR.sign=pbc(16,22,p=>{const s=mat('#7a5a3a','#a07a52','#4e3826');p.rect(7,8,2,13,s);p.rect(1,1,14,8,s);p.shade();p.line(4,4,11,4,H('#3a2a1a'));p.line(9,2,11,4,H('#3a2a1a'));p.line(9,6,11,4,H('#3a2a1a'));p.outline(OUTL)});
  SPR.portal=[0,1,2,3].map(f=>pbc(26,36,p=>{const s=mat('#6a6a7a','#a0a0b4','#3e3e4c');p.rect(1,6,4,29,s);p.rect(21,6,4,29,s);p.rect(1,2,24,5,s);p.shade();for(let y=7;y<35;y++)for(let x=5;x<21;x++){const v=Math.sin((x+f*2)*.7)+Math.sin((y-f*3)*.5);p.set(x,y,v>.8?H('#fff6c0'):v>0?H('#7af0ff'):v>-.9?H('#3a78d8'):H('#2a3a8a'))}p.outline(OUTL)}));
  SPR.spike=pbc(16,8,p=>{for(let i=0;i<4;i++){p.poly([[i*4,7],[i*4+3,7],[i*4+1.5,0]],H('#b8c0d0'));p.line(i*4+1,6,i*4+1,2,H('#ffffff'))}p.rect(0,7,16,1,H('#5a6070'))});
  SPR.excl=pbc(5,9,p=>{p.rect(1,0,3,5,H('#ffe060'));p.rect(1,7,3,2,H('#ffe060'));p.outline(H('#5a1a10'))});
  SPR.bang=pbc(5,9,p=>{p.rect(1,0,3,5,H('#ff4a4a'));p.rect(1,7,3,2,H('#ff4a4a'));p.outline(H('#3a0a10'))});
  SPR.grass=[0,1,2].map(f=>pbc(7,6,p=>{const o=f-1;p.line(1,5,1+o,1,H('#4a9a3a'));p.line(3,5,3+o,0,H('#6ac84a'));p.line(5,5,5+o,2,H('#4a9a3a'))}));
  SPR.flower=pbc(5,7,p=>{p.line(2,6,2,3,H('#4a9a3a'));p.set(2,1,H('#ffe060'));p.set(1,1,H('#ff8ab0'));p.set(3,1,H('#ff8ab0'));p.set(2,0,H('#ff8ab0'));p.set(2,2,H('#ff8ab0'))});
  SPR.shroom=pbc(7,6,p=>{p.rect(3,3,1,3,H('#e8e4d0'));p.ell(3,2,3,2,H('#d8462f'));p.set(2,1,H('#ffffff'));p.set(5,2,H('#ffffff'))});
  SPR.flower2=pbc(5,8,p=>{p.line(2,7,2,3,H('#3a8a2e'));p.set(1,5,H('#4a9a3a'));p.set(2,1,H('#ffffff'));p.set(1,1,H('#6ab4ff'));p.set(3,1,H('#6ab4ff'));p.set(2,0,H('#6ab4ff'));p.set(2,2,H('#6ab4ff'))});
  SPR.bush=pbc(18,11,p=>{const c=[H('#86d860'),H('#4ea044'),H('#2f7a38'),H('#1d5530')];for(let y=0;y<11;y++)for(let x=0;x<18;x++){const dx=(x-8.5)/8.5,dy=(y-9)/9;if(dx*dx+dy*dy>1||(y<4&&(x*7+y*3)%5===0))continue;const l=dx*.6-dy*.8;p.set(x,y,l>.6?c[0]:l>0?c[1]:l>-.6?c[2]:c[3])}p.set(5,4,H('#ff7a8a'));p.set(12,3,H('#ffe060'));p.outline(H('#173a22'))});
  SPR.stone=pbc(10,6,p=>{p.ell(5,4,4,2.4,mat('#8a8494','#b4aec0','#5a5466'));p.shade();p.set(3,2,H('#d0cad8'));p.outline(OUTL)});
  SPR.fern=pbc(11,8,p=>{for(const[a,l]of[[-.9,6],[-.3,7],[.3,7],[.9,6]]){let x=5,y=7;for(let i=0;i<l;i++){x+=Math.sin(a)*.9;y-=Math.cos(a)*.9;p.set(x,y,H(i%2?'#4ea044':'#2f7a38'));if(i>2&&i%2)p.set(x+(a<0?-1:1),y+1,H('#6ac04e'))}}});
  SPR.glowshroom=pbc(8,8,p=>{p.rect(3,4,1,4,H('#c8f0ff'));p.rect(5,5,1,3,H('#c8f0ff'));p.ell(3,3,3,2,H('#4ae0ff'));p.ell(5,5,2,1,H('#7af0ff'));p.set(2,2,H('#ffffff'));p.outline(H('#123a50'))});
  SPR.rubble=pbc(14,7,p=>{const c=mat('#5e4e4a','#86726c','#3a2e2c');p.poly([[0,6],[3,2],[7,3],[9,1],[13,6]],c);p.shade();p.line(4,4,8,5,H('#2a1e1c'));p.set(10,3,H('#ff8a30'));p.outline(OUTL)});
  SPR.icerock=pbc(12,9,p=>{p.poly([[0,8],[2,3],[5,1],[8,2],[11,8]],mat('#8cc8e8','#e0f6ff','#4a7aa8'));p.shade();p.rect(2,2,7,1,H('#ffffff'));p.outline(H('#2a4a78'))});
  SPR.snowtuft=pbc(10,5,p=>{p.ell(5,4,4.5,2,H('#ffffff'));p.set(2,3,H('#c8e4f8'));p.set(7,4,H('#c8e4f8'));p.line(4,1,4,3,H('#5a6a50'));p.line(6,0,6,2,H('#5a6a50'))});
  SPR.magma=[0,1].map(f=>pbc(12,7,p=>{p.poly([[0,6],[2,2],[6,0],[10,2],[11,6]],mat('#2a1a1e','#4a3036','#140a0c'));p.shade();p.line(3,4,6,2,H(f?'#ffd060':'#ff7a20'));p.line(6,2,9,5,H(f?'#ff7a20':'#ffd060'));p.outline(OUTL)}));
  SPR.skullD=pbc(9,7,p=>{p.ell(4,3,3.5,3,H('#e8e4d0'));p.rect(2,5,5,2,H('#e8e4d0'));p.set(3,3,H('#201820'));p.set(5,3,H('#201820'));p.set(4,6,H('#a8a490'));p.outline(H('#4a4050'))});
  SPR.crystal=[0,1].map(f=>pbc(9,12,p=>{p.poly([[4,0],[7,5],[5,11],[2,11],[1,5]],H(f?'#9af6ff':'#5ac8e8'));p.line(4,1,3,9,H('#ffffff'));p.line(6,5,5,10,H('#2a78a8'));p.outline(H('#1a3a58'))}));
  SPR.bone=pbc(10,5,p=>{p.line(2,2,7,2,H('#e8e4d0'));p.set(1,1,H('#e8e4d0'));p.set(1,3,H('#e8e4d0'));p.set(8,1,H('#e8e4d0'));p.set(8,3,H('#e8e4d0'));p.outline(H('#4a4050'))});
  SPR.banner=[0,1,2].map(f=>pbc(12,26,p=>{p.rect(0,0,12,2,H('#8a8a9a'));for(let y=2;y<24;y++){const o=Math.round(Math.sin(y*.4+f*2.1)*1.2*(y/24));for(let x=1;x<11;x++)if(y<20||Math.abs(x-5.5)>24-y-1)p.set(x+o,y,x<3||x>8?H('#7a1a30'):H('#b02a48'))}p.set(5,9,H('#f2c14e'));p.set(6,9,H('#f2c14e'));p.set(5,10,H('#f2c14e'));p.set(6,11,H('#f2c14e'))}));
}

/* ===== procedural tilesets and parallax backgrounds for the six regions ===== */
const BGW=480,BGH=216;
const THEME=[
 {key:'forest',name:'Greenwood Forest',style:'dirt',fill:['#7a5236','#684429','#8e6644'],cap:['#4faa3e','#86de5c','#2f7a2c'],capH:5,plat:['#9a6a3e','#c89058','#5e3a22'],liquid:['#3a8ad8','#a8e0ff','#2458a8'],dark:0,amb:'#ffffff',weather:'leaf',deco:['grass','grass','grass','flower','flower2','shroom','bush','stone','fern']},
 {key:'cave',name:'Forgotten Cave',style:'rock',fill:['#3e3a5c','#2e2a48','#565278'],cap:['#5a5684','#8480b0','#2a2644'],capH:3,plat:['#5a4a5a','#86728a','#342a38'],liquid:['#2a6a8a','#7af0ff','#16405a'],dark:.62,amb:'#0a0818',weather:'drip',deco:['crystal','bone','glowshroom','stone']},
 {key:'village',name:'Burning Village',style:'dirt',fill:['#4a3430','#382624','#5e4440'],cap:['#6a5a52','#94807a','#3e302c'],capH:4,plat:['#5a3a2c','#845a44','#34201a'],liquid:['#ff8a30','#fff0a0','#d83a18'],dark:.25,amb:'#2a0c10',weather:'ember',deco:['bone','rubble','stone']},
 {key:'frozen',name:'Frozen Mountain',style:'ice',fill:['#5a82b0','#46699a','#78a4cc'],cap:['#e8f4ff','#ffffff','#a8c8e4'],capH:6,plat:['#7a9cc0','#c8e4f8','#46648a'],liquid:['#2a5aa8','#c8f0ff','#1a3a78'],dark:0,amb:'#ffffff',weather:'snow',deco:['crystal','icerock','snowtuft']},
 {key:'castle',name:'Dark Castle',style:'brick',fill:['#3a3654','#2a2640','#4c486c'],cap:['#5c587e','#8a86ac','#26223a'],capH:3,plat:['#4a3a44','#74606e','#2a2028'],liquid:['#5a2a8a','#c58cff','#34145a'],dark:.55,amb:'#0c0a18',weather:'rain',deco:['bone','rubble','stone']},
 {key:'lair',name:'Dragon’s Lair',style:'basalt',fill:['#2e2028','#20161c','#40303a'],cap:['#4a3038','#70464e','#1a0e12'],capH:3,plat:['#3a2a2e','#5e444a','#1e1418'],liquid:['#ff7a20','#fff0a0','#c82a10'],dark:.4,amb:'#1a0608',weather:'ember',deco:['bone','magma','skullD']},
];
function makeTiles(T,seed){const cv=mkCanvas(16*16,16*4),cx=ctx2d(cv),rng=mulberry(seed||7),F=T.fill.map(hex),C=T.cap.map(hex);
  const fillTile=(p,inner)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=F[0];const r=rng();
      if(T.style==='brick'){const row=y>>2,off=(row&1)*4;c=(y&3)===3||((x+off)&7)===7?F[1]:((row*3+((x+off)>>3))%5===0?F[2]:F[0])}
      else if(T.style==='ice'){c=((x+y)%7===0&&r<.7)?F[2]:r<.08?F[1]:F[0]}
      else c=r<.14?F[1]:r<.2?F[2]:F[0];
      p.set(x,y,inner?mul(c,.78):c)}
    if(T.style==='rock'||T.style==='basalt'){let x=rng()*16|0,y=0;const glow=T.style==='basalt'&&!inner&&rng()<.5;for(let i=0;i<14;i++){p.set(x,y,glow?hex(i%3?'#ff7a20':'#ffd060'):mul(F[1],.7));y++;x+=rng()<.5?(rng()<.5?-1:1):0;if(rng()<.2)break}}
    if(T.style==='dirt'&&!inner){const x=2+rng()*11|0,y=6+rng()*8|0;p.set(x,y,F[2]);p.set(x+1,y,F[2]);p.set(x,y+1,mul(F[1],.8));if(rng()<.22){const a=2+rng()*10|0,b=9+rng()*5|0,st=mul(F[1],1.3);p.set(a,b,mul(st,1.25));p.set(a+1,b,st);p.set(a,b+1,st);p.set(a+1,b+1,mul(st,.7))}if(T.key==='forest'&&rng()<.5){let x=rng()*14|0;for(let y=T.capH;y<T.capH+5;y++){p.set(x,y,mul(F[1],.75));if(rng()<.4)x+=rng()<.5?-1:1}}}};
  const edge=mul(F[1],.62);
  for(let v=0;v<2;v++)for(let m=0;m<16;m++){const p=new PB(16,16);fillTile(p,m===0);
    if(m&8)for(let y=0;y<16;y++){p.set(0,y,edge);if(rng()<.5)p.set(1,y,F[1])}
    if(m&2)for(let y=0;y<16;y++){p.set(15,y,edge);if(rng()<.5)p.set(14,y,F[1])}
    if(m&4)for(let x=0;x<16;x++){p.set(x,15,edge);p.set(x,14,F[1])}
    if(m&1)for(let x=0;x<16;x++){const d=T.capH+(rng()<.35?1:0)-(rng()<.3?1:0);for(let y=0;y<d;y++)p.set(x,y,y===0?C[1]:y>=d-1?C[2]:C[0]);if(T.style==='dirt'&&T.key==='forest'&&rng()<.3)p.set(x,d,C[2])}
    p.put(cx,m*16,v*16)}
  const P=T.plat.map(hex),put=(i,fn)=>{const p=new PB(16,16);fn(p);p.put(cx,i*16,32)};
  [0,1,2,3].forEach(i=>put(i,p=>{const x0=i===0||i===3?1:0,x1=i===2||i===3?14:15;for(let x=x0;x<=x1;x++){p.set(x,0,P[1]);p.set(x,1,P[0]);p.set(x,2,P[0]);p.set(x,3,P[0]);p.set(x,4,P[2]);if(x%5===2)p.set(x,2,P[2])}p.set(x0,0,P[0]);p.set(x1,0,P[0]);if(i===0||i===3){p.set(3,5,P[2]);p.set(3,6,P[2]);p.set(4,5,P[2])}if(i===2||i===3){p.set(12,5,P[2]);p.set(12,6,P[2]);p.set(11,5,P[2])}}));
  put(4,p=>{for(let y=0;y<16;y++){p.set(3,y,P[0]);p.set(4,y,P[2]);p.set(11,y,P[0]);p.set(12,y,P[2])}for(const y of[2,7,12]){for(let x=4;x<12;x++){p.set(x,y,P[1]);p.set(x,y+1,P[2])}}});
  put(5,p=>{fillTile(p,0);for(let i=0;i<3;i++){let x=3+i*5,y=1;for(let k=0;k<13;k++){p.set(x,y,mul(F[1],.5));y++;x+=rng()<.5?(rng()<.5?-1:1):0}}p.set(7,7,F[2]);p.set(8,8,F[2]);for(let x=0;x<16;x++){p.set(x,0,mul(F[2],1.1));}});
  put(6,p=>{for(let i=0;i<4;i++){p.poly([[i*4,15],[i*4+3,15],[i*4+1.5,7]],hex('#b8c0d0'));p.line(i*4+1,14,i*4+1,9,hex('#ffffff'));p.set(i*4+3,15,hex('#5a6070'))}});
  const Lq=T.liquid.map(hex);for(let f=0;f<4;f++)put(7+f,p=>{for(let y=3;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,((x*3+y*5+f*4)%23===0)?Lq[1]:y>12?Lq[2]:Lq[0]);for(let x=0;x<16;x++){const h=Math.round(1.2*Math.sin((x+f*4)*TAU/16));p.set(x,3+h,Lq[1]);p.set(x,2+h,x%4===f?Lq[1]:0)}});
  put(11,p=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)p.set(x,y,((x*5+y*3)%19===0)?Lq[0]:Lq[2])});
  return cv}

const tnoise=(rng,n)=>{const k=[];for(let i=0;i<n;i++)k.push([1+(i*2+(rng()*2|0)),rng()*TAU,1/(1+i*.8)]);return x=>{let v=0,s=0;for(const[f,ph,a]of k){v+=Math.sin(x*TAU*f/BGW+ph)*a;s+=a}return v/s}};
function skyStrip(stops){return pbc(BGW,BGH,p=>{for(let y=0;y<BGH;y++){let i=0;while(i<stops.length-2&&y>=stops[i+1][0])i++;const a=stops[i],b=stops[i+1],t=clamp((y-a[0])/(b[0]-a[0]),0,1);const ca=hex(a[1]),cb=hex(b[1]);
    const n=Math.max(2,Math.min(16,Math.round(Math.hypot((ca>>16&255)-(cb>>16&255),(ca>>8&255)-(cb>>8&255),(ca&255)-(cb&255))/10))),f=t*n,k=Math.min(n-1,Math.floor(f)),c0=mixc(ca,cb,k/n),c1=mixc(ca,cb,(k+1)/n);
    for(let x=0;x<BGW;x++)p.set(x,y,dith(x,y,f-k)?c1:c0)}})}
function ridgeLayer(p,rng,base,amp,col,hi,jag,snow){const n=tnoise(rng,5),c=hex(col),h=hi&&hex(hi);for(let x=0;x<BGW;x++){let v=n(x);if(jag)v=1-Math.abs(v)*2.2;const top=Math.round(base-amp*(.5+.5*v));for(let y=top;y<BGH;y++)p.set(x,y,snow&&y<top+snow*(.6+.4*Math.sin(x*.9))?hex('#ffffff'):(h&&y<top+2?h:c))}}
function blob(p,cx,cy,r,col,hi,sh,rng){for(let i=0;i<6;i++){const a=rng()*TAU,d=r*.5*rng();p.disc(Math.round(cx+Math.cos(a)*d),Math.round(cy+Math.sin(a)*d*.6),Math.round(r*(.5+rng()*.3)),hex(col))}
  if(hi)for(let i=0;i<3;i++)p.disc(Math.round(cx-r*.3+rng()*r*.6),Math.round(cy-r*.4+rng()*r*.3),Math.max(1,Math.round(r*.22)),hex(hi));if(sh)p.ell(Math.round(cx),Math.round(cy+r*.55),r*.7,r*.2,hex(sh))}
/* natural trees: tapered curved trunk with bark, flared roots, forked branches, layered leaf masses lit from the upper right */
function paintTree(p,rng,x,gy,h,P,o){o=o||{};const H=v=>typeof v==='number'?v:hex(v),bk=P.bark.map(H),lf=P.leaf.map(H),w=Math.max(2,h*(o.wf||.085)),th=h*(o.trunk||.56),lean=(rng()-.5)*h*.12,sx=x=>Math.round(x);
  const cxAt=t=>x+lean*t*t;
  for(let i=0;i<3;i++){const sd=i===0?-1:i===1?1:(rng()<.5?-1:1),rx=x+sd*w*(.2+rng()*.2),ex=x+sd*w*(1+rng()*1.2);p.line(rx,gy-3,ex,gy,bk[2],2);p.line(rx,gy-4,ex-sd,gy-1,bk[1],1)}
  for(let y=Math.round(gy);y>=gy-th;y--){const t=(gy-y)/th,ww=w*(1-t*.55)+(t<.12?(.12-t)*w*3:0),cx=cxAt(t),x0=sx(cx-ww/2),x1=sx(cx+ww/2);
    for(let xx=x0;xx<=x1;xx++){let c=bk[1];if(xx===x0)c=bk[2];else if(xx>=x1-(ww>4?1:0))c=bk[0];else if(((xx*7+(y>>2)*3+(y>>1))%6)===0)c=bk[2];p.set(xx,y,c)}}
  const cl=[],top=[cxAt(1),gy-th];cl.push([top[0],top[1]-h*.14,h*(o.crown||.3)]);
  const nb=o.br!=null?o.br:2+(rng()*2|0);for(let i=0;i<nb;i++){const t=.5+rng()*.42,sd=i%2?1:-1,bx=cxAt(t),by=gy-th*t,ex=bx+sd*h*(.16+rng()*.16),ey=by-h*(.1+rng()*.14);
    p.line(bx,by,ex,ey,bk[2],2);p.line(bx,by-1,ex,ey-1,bk[1],1);p.line((bx+ex)/2,(by+ey)/2,(bx+ex)/2+sd*h*.06,(by+ey)/2-h*.08,bk[2],1);cl.push([ex,ey-h*.05,h*(.15+rng()*.07)])}
  cl.sort((a,b)=>b[1]-a[1]);
  for(const[cx,cy,r]of cl){const D=[];for(let k=0;k<8;k++){const a=rng()*TAU,d=r*.55*rng();D.push([cx+Math.cos(a)*d,cy+Math.sin(a)*d*.7,r*(.45+rng()*.3)])}
    const x0=sx(cx-r*1.3),x1=sx(cx+r*1.3),y0=sx(cy-r*1.1),y1=sx(cy+r);
    for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){let inn=false;for(const q of D){const dx=xx-q[0],dy=yy-q[1];if(dx*dx+dy*dy<=q[2]*q[2]){inn=true;break}}
      if(!inn){if(rng()<.04){let e=false;for(const q of D){const dx=xx-q[0],dy=yy-q[1];if(dx*dx+dy*dy<=(q[2]+1.6)*(q[2]+1.6)){e=true;break}}if(e)p.set(xx,yy,lf[2])}continue}
      const l=((xx-cx)*.6-(yy-cy)*.8)/r+(rng()-.5)*.25;let c=l>.55?(dith(xx,yy,.6)?lf[0]:lf[1]):l>.05?lf[1]:l>-.45?(dith(xx,yy,.5)?lf[2]:lf[1]):l>-.8?lf[2]:lf[3];
      if(c===lf[1]&&((xx*5+yy*3)%11===0))c=lf[0];if(c===lf[2]&&((xx*3+yy*7)%13===0))c=lf[3];p.set(xx,yy,c)}}
  if(o.fruit)for(let k=0;k<5;k++){const q=cl[cl.length-1];p.set(sx(q[0]+(rng()-.5)*q[2]*1.4),sx(q[1]+(rng()-.3)*q[2]),H(o.fruit))}}
function paintBush(p,rng,x,gy,r,P){const lf=P.leaf.map(v=>typeof v==='number'?v:hex(v));for(let yy=Math.round(gy-r*1.3);yy<=gy;yy++)for(let xx=Math.round(x-r*1.6);xx<=x+r*1.6;xx++){const dx=(xx-x)/(r*1.6),dy=(yy-gy+r*.2)/(r*1.1);const d=dx*dx+dy*dy+(rng()-.5)*.12;if(d>1)continue;const l=dx*.6-dy*.8;p.set(xx,yy,l>.5?lf[0]:l>-.1?lf[1]:l>-.6?lf[2]:lf[3])}}
function makeBG(i){i=ART(i);const rng=mulberry(1000+i*77),L=[],lay=(f,fn,yo)=>{const p=new PB(BGW,BGH);fn(p);L.push({cv:p.toCanvas(),f,yo:yo||0})};let sky;
  if(i===0){sky=skyStrip([[0,'#2f6f94'],[70,'#5fb0b4'],[130,'#a8dcb8'],[180,'#eaf4c4'],[216,'#eaf4c4']]);
    lay(.08,p=>{p.disc(350,60,16,hex('#fff6d0'));p.disc(350,60,13,hex('#ffffff'));for(let k=0;k<5;k++){const cx=rng()*BGW,cy=30+rng()*50;p.ell(cx,cy,18+rng()*14,4,hex('#f4fbe8'));p.ell(cx+8,cy-3,10,3,hex('#ffffff'))}ridgeLayer(p,rng,150,60,'#6aa8a8','#86c0b8',1)});
    const far={bark:['#4e6a62','#3e5a54','#2e4640'],leaf:['#6ab09a','#4e9682','#3c7e6c','#2e6a5a']};
    lay(.22,p=>{ridgeLayer(p,rng,172,24,'#3e8a70','#4e9a7c');
      const fx=292,top=96;for(let y=top;y<BGH;y++){const w=30+Math.round((y-top)*.12);for(let x=fx-w;x<fx-6;x++)p.set(x,y,(x+y)%9===0?hex('#4a5a5a'):x>fx-11?hex('#6a7a78'):hex('#566664'));for(let x=fx+12;x<fx+12+w*.8;x++)p.set(x,y,(x*3+y)%11===0?hex('#4a5a5a'):x<fx+16?hex('#7a8a86'):hex('#566664'))}
      for(let x=fx-36;x<fx+48;x++){p.set(x,top-1,hex('#4faa3e'));p.set(x,top,hex('#3e8a3a'))}
      for(let y=top;y<BGH;y++)for(let x=fx-6;x<fx+12;x++)p.set(x,y,((x+y*2)%7<2)?hex('#e8f8ff'):x<fx-3||x>fx+9?hex('#6ab4dc'):hex('#9ad4f0'));
      for(let x=fx-60;x<fx+80;x++)for(let y=190;y<BGH;y++)p.set(x,y,y===190?hex('#c8ecff'):((x+y)%5===0?hex('#9ad4f0'):hex('#4a94c8')));
      for(let k=0;k<26;k++){const x=rng()*BGW;if(Math.abs(x-fx)<70)continue;paintTree(p,rng,x,176+rng()*10,26+rng()*20,far,{br:1})}
      const b0=fx+52,b1=fx+132,by=160;p.line(b0,by,b1,by,hex('#6a4a30'),2);for(let x=b0;x<=b1;x+=3)p.line(x,by,x,by+2,hex('#8a6a44'),1);
      for(let x=b0;x<=b1;x+=8){const sg=Math.sin((x-b0)/(b1-b0)*Math.PI)*4;p.line(x,by-6+sg,x,by,hex('#5a3a24'),1)}
      for(let x=b0;x<b1;x++){const sg=Math.sin((x-b0)/(b1-b0)*Math.PI)*4;p.set(x,by-6+sg,hex('#c8a06a'))}
      p.rect(b0-4,by-8,2,12,hex('#4a3020'));p.rect(b1+2,by-8,2,12,hex('#4a3020'))},0);
    L[1].falls=[{x:286,y:96,w:18,h:96}];
    const near={bark:['#8a6a4a','#5e4632','#3a2a1e'],leaf:['#64b452','#3e8a3c','#2a6834','#1a4628']};
    lay(.45,p=>{const xs=[];for(let x=30;x<BGW-20;x+=105+rng()*70)xs.push(x);
      for(const x of xs){const h=128+rng()*44;paintTree(p,rng,x,BGH-6,h,near,{trunk:.68+rng()*.06,wf:.06,crown:.2+rng()*.05,fruit:rng()<.3?'#ff7a6a':null})}
      for(let x=4;x<BGW;x+=26+rng()*30)paintBush(p,rng,x,BGH-6,6+rng()*6,near);
      ridgeLayer(p,rng,208,6,'#1c4a3c','#2a6a4c')})}
  else if(i===1){sky=skyStrip([[0,'#0c0a1c'],[110,'#161432'],[216,'#22204a']]);
    lay(.1,p=>{for(let y=0;y<BGH;y++)for(let x=0;x<BGW;x++)if(((x*7+y*13)%31<2)||rng()<.03)p.set(x,y,hex('#1c1a3c'));for(let k=0;k<26;k++){const x=rng()*BGW,l=14+rng()*40;p.poly([[x-5,0],[x+5,0],[x,l]],hex('#1e1c40'))}});
    lay(.28,p=>{for(let x=20;x<BGW;x+=70+rng()*50){const w=14+rng()*10;for(let y=0;y<BGH;y++){const ww=w+Math.round(8*Math.pow(Math.abs(y-BGH/2)/(BGH/2),2));p.rect(x-ww/2,y,ww,1,hex('#2a2752'));p.set(x-ww/2,y,hex('#3a3770'))}}
      for(let k=0;k<9;k++){const x=rng()*BGW,y=120+rng()*80;p.poly([[x,y-12],[x+4,y],[x-4,y]],hex('#3aa8c8'));p.line(x,y-10,x-1,y-2,hex('#9af6ff'))}});
    lay(.55,p=>{for(let k=0;k<16;k++){const x=rng()*BGW,l=20+rng()*46;p.poly([[x-7,BGH],[x+7,BGH],[x,BGH-l]],hex('#100e24'))}for(let k=0;k<14;k++){const x=rng()*BGW,l=10+rng()*30;p.poly([[x-6,0],[x+6,0],[x,l]],hex('#100e24'))}})}
  else if(i===2){sky=skyStrip([[0,'#1e0e1c'],[60,'#4a1820'],[120,'#a8341c'],[170,'#f08a2c'],[216,'#ffc050']]);
    lay(.06,p=>{for(let k=0;k<9;k++){const cx=rng()*BGW,cy=20+rng()*70;p.ell(cx,cy,30+rng()*24,7+rng()*4,hex('#2a121c'));p.ell(cx+12,cy-4,18,5,hex('#3a1820'))}ridgeLayer(p,rng,170,40,'#5a1c1c','#7a2a1c',1)});
    lay(.25,p=>{ridgeLayer(p,rng,196,14,'#34121a');for(let x=10;x<BGW;x+=60+rng()*40){const w=30+rng()*18,h=26+rng()*18,y=196-h;p.rect(x,y,w,h+20,hex('#2a0e16'));p.poly([[x-4,y],[x+w+4,y],[x+w/2+(rng()*8-4),y-16-rng()*8]],hex('#2a0e16'));p.rect(x+5,y+8,5,6,hex('#ffa030'));p.rect(x+6,y+9,3,3,hex('#fff0a0'));if(rng()<.7){p.rect(x+w-11,y+10,5,6,hex('#ff7a20'))}
        for(let k=0;k<5;k++){const fx=x+rng()*w,fh=8+rng()*14;p.poly([[fx-4,y-2],[fx+4,y-2],[fx+rng()*4-2,y-2-fh]],hex('#ff7a20'));p.poly([[fx-2,y-2],[fx+2,y-2],[fx,y-2-fh*.6]],hex('#ffd060'))}}});
    lay(.5,p=>{for(let x=0;x<BGW;x+=22+rng()*30){const h=14+rng()*30;p.rect(x,BGH-h,3,h,hex('#160810'));if(rng()<.6)p.line(x,BGH-h+6,x+20,BGH-h+2+rng()*10,hex('#160810'),2)}ridgeLayer(p,rng,210,8,'#160810')})}
  else if(i===3){sky=skyStrip([[0,'#141e4a'],[60,'#2e4e94'],[130,'#78a8d8'],[190,'#d4ecf8'],[216,'#eef8ff']]);
    lay(.05,p=>{for(let x=0;x<BGW;x++){const y0=18+Math.sin(x*TAU/BGW*2)*8+Math.sin(x*TAU/BGW*5)*3;for(let y=0;y<26;y++)if(dith(x,y,.5*(1-y/26)))p.set(x,y0+y,hex(y<8?'#7affc8':'#4ad0b0'))}for(let k=0;k<40;k++)p.set(rng()*BGW,rng()*70,hex('#ffffff'));ridgeLayer(p,rng,160,90,'#5c86b8','#7aa4d0',1,14)});
    lay(.2,p=>{ridgeLayer(p,rng,180,50,'#86aed4','#a8cae6',1,8)});
    lay(.45,p=>{ridgeLayer(p,rng,204,12,'#d8ecfa','#ffffff');for(let x=6;x<BGW;x+=26+rng()*30){const h=26+rng()*26,y=200-rng()*6;for(let k=0;k<4;k++){const w=4+k*3.2,yy=y-h+k*h/4.4;p.poly([[x-w,yy+h/4+3],[x+w,yy+h/4+3],[x,yy]],hex('#2a5a6c'));p.line(x-w+2,yy+h/4+1,x,yy+1,hex('#e8f4ff'))}p.rect(x-1,y,2,8,hex('#2a3a44'))}})}
  else if(i===4){sky=skyStrip([[0,'#121022'],[216,'#1c1832']]);
    lay(.12,p=>{for(let y=0;y<BGH;y++)for(let x=0;x<BGW;x++){const row=y>>3,off=(row&1)*10;if((y&7)===7||((x+off)%20)===19)p.set(x,y,hex('#0e0c1c'));else if((row*7+((x+off)/20|0)*3)%6===0)p.set(x,y,hex('#221e3c'))}
      for(let x=40;x<BGW;x+=120){for(let y=40;y<130;y++)for(let dx=-14;dx<=14;dx++){const top=40+Math.pow(Math.abs(dx)/14,2)*22;if(y>=top){p.set(x+dx,y,Math.abs(dx)===14||dx===0||y===88?hex('#0a0816'):dith(x+dx,y,(y-40)/110)?hex('#3a4a94'):hex('#24306e'))}}p.disc(x+6,62,5,hex('#f4f0d8'));p.disc(x+8,60,4,hex('#24306e'))}});
    lay(.3,p=>{for(let x=30;x<BGW;x+=96){p.rect(x-9,0,18,BGH,hex('#2a2648'));p.rect(x-9,0,2,BGH,hex('#3e3a66'));p.rect(x+6,0,3,BGH,hex('#1c1934'));p.rect(x-13,0,26,8,hex('#34305a'));p.rect(x-13,BGH-22,26,22,hex('#34305a'));p.rect(x-13,BGH-22,26,2,hex('#4a4680'))}});
    lay(.55,p=>{for(let x=14;x<BGW;x+=60+rng()*50){const l=30+rng()*60;for(let y=0;y<l;y+=4){p.rect(x,y,2,3,hex('#0a0814'));p.rect(x+1,y+2,2,3,hex('#0a0814'))}}ridgeLayer(p,rng,214,4,'#0a0814')})}
  else{sky=skyStrip([[0,'#0a0508'],[80,'#200a0e'],[150,'#5a1410'],[200,'#b03a14'],[216,'#e8641c']]);
    lay(.08,p=>{ridgeLayer(p,rng,120,110,'#1c0a0e','#2e1014',1);for(let x=30;x<BGW;x+=110+rng()*40){const w=6+rng()*5;for(let y=40;y<BGH;y++)for(let dx=0;dx<w;dx++)p.set(x+dx+Math.round(Math.sin(y*.1)*1.5),y,(dx===0||dx===w-1)?hex('#d83a18'):((y*3+dx*7)%11<3?hex('#fff0a0'):hex('#ff8a30')))}});
    lay(.28,p=>{for(let x=0;x<BGW;x+=50+rng()*50){const h=60+rng()*90,w=10+rng()*12;p.poly([[x-w,BGH],[x+w,BGH],[x+rng()*8-4,BGH-h]],hex('#2a1014'));p.line(x-w+2,BGH,x,BGH-h+4,hex('#4a1a1a'))}
      for(let x=60;x<BGW;x+=170){for(let k=0;k<5;k++){const bx=x+k*13;for(let t=0;t<40;t++){const u=t/40;p.rect(bx+Math.round(Math.sin(u*2.2)*14),BGH-10-Math.round(u*(60-k*4)),2,2,hex(t%7?'#4a3a3c':'#6a5658'))}}}});
    lay(.55,p=>{ridgeLayer(p,rng,206,22,'#0a0406','#b03a14',1)})}
  const B={sky,layers:L};if(i===2)B.smoke=[40,150,250,330,430];if(i===5)B.pulse=1;atmoBake(B,i);return B}
function drawBG(ctx,B,cam,VW,VH,lvH,tm){tm=tm||0;for(let x=0;x<VW;x+=BGW)ctx.drawImage(B.sky,x,VH-BGH);if(VH>BGH){ctx.drawImage(B.sky,0,0,8,1,0,0,VW,VH-BGH)}
  B.layers.forEach((l,li)=>{const ox=-Math.floor(cam.x*l.f)%BGW,oy=Math.round(VH-BGH+(lvH-VH-cam.y)*l.f*.5);
    if(l.sway&&SAVE.set.q>0){{let y0=0,d0=null;for(let y=0;;y+=8){const end=y>=BGH,dx=end?NaN:Math.round(Math.sin(tm*.03+y*.045+li)*l.sway*Math.max(0,1-y/(BGH*.78)));if(d0===null){d0=dx;y0=y;continue}if(dx!==d0){const hh=Math.min(y,BGH)-y0;if(hh>0){let sy=y0,sh=hh;const t0=l.top0|0;if(sy<t0){sh-=t0-sy;sy=t0}const dy=oy+sy;if(sh>0&&dy<VH&&dy+sh>0)for(let x=ox-BGW;x<VW;x+=BGW){const X=x+d0;if(X+BGW<=0||X>=VW)continue;ctx.drawImage(l.cv,0,sy,BGW,sh,X,dy,BGW,sh)}}y0=y;d0=dx}if(end)break}}}
    else for(let x=ox;x<VW;x+=BGW)ctx.drawImage(l.cv,x,oy+(l.top|0));
    if(l.falls&&SAVE.set.q>0)for(const f of l.falls)for(let x=ox-BGW;x<VW;x+=BGW){const X=x+f.x;if(X>VW||X+f.w<0)continue;ctx.fillStyle='#ffffff';for(let k=0;k<14;k++){const yy=((k*13+tm*1.6+(k%3)*5)%f.h)|0;ctx.fillRect(X+((k*5)%f.w),oy+f.y+yy,1,3)}ctx.fillStyle='#e8f8ff';for(let k=0;k<8;k++){const a=(tm*.12+k*.8);ctx.fillRect(X-4+((k*7+tm*.3)%(f.w+8)|0),oy+f.y+f.h-6+Math.round(Math.sin(a)*2),2,2)}}
    if(li===1&&B.smoke&&SAVE.set.q>0){for(const sx0 of B.smoke)for(let x=ox-BGW;x<VW;x+=BGW)for(let k=0;k<7;k++){const u=((tm*.004+k/7+sx0*.01)%1),px=x+sx0+Math.sin(u*6+sx0)*6+u*18,py=oy+170-u*150,r=3+u*12;if(px<-20||px>VW+20)continue;ctx.globalAlpha=.32*(1-u);ctx.fillStyle=k&1?'#3a2a2e':'#4e3c3e';ctx.beginPath();ctx.arc(px|0,py|0,r,0,TAU);ctx.fill()}ctx.globalAlpha=1}
    if(li===0&&B.clouds)drawClouds(ctx,B,cam,VW,VH,lvH,tm)});
  if(B.pulse&&SAVE.set.q>0){const g=B.pg||(B.pg=(()=>{const c=mkCanvas(1,64),x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,60,20,0)');gr.addColorStop(1,'rgba(255,90,30,1)');x.fillStyle=gr;x.fillRect(0,0,1,64);return c})());ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.1+.07*Math.sin(tm*.04);ctx.drawImage(g,0,0,1,64,0,VH*.45,VW,VH*.55);ctx.restore()}}
/* ===== ATMOSPHERE: drifting clouds, sun shafts, ground fog, foreground parallax, vignette ===== */
const ATMO={
 0:{clouds:['#f4fbe8','#ffffff','#bcd8c8'],cn:7,rays:'#fff2b8',fog:['#e6f2de',.3],fg:['#0c2418','#163a26']},
 1:{fog:['#3e3e80',.5],fg:['#0a0816','#1c1a36']},
 2:{clouds:['#3a1820','#5e2a30','#1e0c14'],cn:7,rays:'#ffa860',fog:['#5a2a24',.42],fg:['#14070b','#2a1014']},
 3:{clouds:['#e8f4ff','#ffffff','#a8c4e0'],cn:6,rays:'#e8f8ff',fog:['#f4faff',.48],fg:['#142a36','#d8ecfa']},
 4:{fog:['#3a3664',.45],fg:['#0a0812','#1e1a30']},
 5:{clouds:['#2e1012','#4a1a16','#7a2a14'],cn:6,fog:['#8a2a12',.3],fg:['#0c0405','#ff6a1c']}};
function atmoBake(B,i){const A=ATMO[i];if(!A)return;const rng=mulberry(4242+i*31);
  if(A.clouds){const[b,hc,sc]=A.clouds.map(hex);B.clouds=[];for(let k=0;k<A.cn;k++){const w=Math.round(40+rng()*64),h=Math.round(11+rng()*12);
      const cv=pbc(w+6,h+6,p=>{const n=5+(rng()*4|0);for(let j=0;j<n;j++){const cx=3+rng()*w,rx=5+rng()*w*.32,ry=3+rng()*h*.38,cy=3+h*.62-ry*.5;p.ell(Math.round(cx),Math.round(cy),rx,ry,b)}
        for(let x=0;x<p.w;x++){let top=-1,bot=-1;for(let y=0;y<p.h;y++)if(p.get(x,y)){if(top<0)top=y;bot=y}if(top<0)continue;p.set(x,top,hc);if(x%3)p.set(x,top+1,hc);p.set(x,bot,sc);if(bot-1>top+1&&(x&1))p.set(x,bot-1,sc)}});
      B.clouds.push({cv,x:rng()*(BGW+160),y:Math.round(6+rng()*64),f:.03+rng()*.05,sp:.04+rng()*.09})}}
  if(A.rays){const c=hex(A.rays);B.rays=pbc(22,190,p=>{for(let y=0;y<190;y++)for(let x=0;x<22;x++){const t=(1-y/190)*(1-Math.abs(x-10.5)/11);if(dith(x,y,t*.85))p.set(x,y,c)}})}
  if(A.fog){const c=hex(A.fog[0]),ph=rng()*9;B.fogA=A.fog[1];B.fog=pbc(BGW,44,p=>{for(let y=0;y<44;y++)for(let x=0;x<BGW;x++){const u=x/BGW*TAU,v=.52+.22*Math.sin(u*2+ph)+.14*Math.sin(u*5+y*.18+ph*2)+.1*Math.sin(u*11-y*.3),d=v*Math.sin(Math.PI*y/44);if(dith(x,y,d*.9))p.set(x,y,c)}})}
  if(A.fg){const[c0,c1]=A.fg.map(hex),H=26;B.fg=pbc(BGW,H,p=>{
    if(i===0){for(let x=0;x<BGW;x+=2+(rng()*5|0)){const h=6+rng()*18,lean=rng()*6-3;p.line(x,H,x+lean,H-h,rng()<.3?c1:c0,rng()<.4?2:1);if(rng()<.15){for(let k=0;k<5;k++)p.line(x,H-h*.5,x+(k-2)*4,H-h*.5-4+Math.abs(k-2)*2,c0,1)}}p.rect(0,H-3,BGW,3,c0)}
    else if(i===1||i===4){for(let x=0;x<BGW;x+=24+rng()*40){const h=8+rng()*16,w=5+rng()*6;if(i===1){p.poly([[x-w,H],[x+w,H],[x+rng()*2-1,H-h]],c0);p.line(x,H-h+2,x-w*.5,H-1,c1)}else{p.rect(x-w*.6,H-h,w*1.2,h,c0);p.rect(x-w*.6,H-h,1,h,c1);p.rect(x-w*.8,H-h,w*1.6,2,c0)}}p.rect(0,H-3,BGW,3,c0)}
    else if(i===2){for(let x=0;x<BGW;x+=18+rng()*28){const h=10+rng()*14;p.rect(x,H-h,3,h,c0);if(rng()<.6)p.line(x-6,H-h*.6,x+16,H-h*.5-rng()*6,c0,2)}for(let x=0;x<BGW;x+=3)p.line(x,H,x+rng()*2,H-3-rng()*6,c0);p.rect(0,H-2,BGW,2,c0)}
    else if(i===3){for(let x=0;x<BGW;x+=20+rng()*34){const h=12+rng()*12;for(let k=0;k<3;k++){const w=3+k*2.4,yy=H-h+k*h/3.4;p.poly([[x-w,yy+h/3],[x+w,yy+h/3],[x,yy]],c0);p.line(x-w+1,yy+h/3-1,x,yy+1,c1)}}p.rect(0,H-3,BGW,3,c0)}
    else{for(let x=0;x<BGW;x+=14+rng()*26){const h=6+rng()*18,w=4+rng()*7;p.poly([[x-w,H],[x+w,H],[x+rng()*4-2,H-h]],c0);if(rng()<.5)p.line(x,H-1,x+rng()*4-2,H-h*.6,c1)}p.rect(0,H-3,BGW,3,c0)}})}
  if(i===0){B.layers[1].sway=.8;B.layers[2].sway=1.6}if(i===3)B.layers[2].sway=1}
function drawClouds(ctx,B,cam,VW,VH,lvH,tm){const span=BGW+170;for(const c of B.clouds){const oy=Math.round(VH-BGH+(lvH-VH-cam.y)*c.f*.5);let x=(((c.x-cam.x*c.f+tm*c.sp)%span)+span)%span-85;for(x-=span;x<VW;x+=span)if(x>-c.cv.width)ctx.drawImage(c.cv,Math.round(x),oy+c.y)}}
function drawRays(c,B,cam,VW,VH,tm){if(!B.rays||SAVE.set.q<1)return;c.save();c.globalCompositeOperation='lighter';const span=VW+180;
  for(let i=0;i<5;i++){const a=(.16+.1*Math.sin(tm*.011+i*2.1))*(SAVE.set.q>=2?1:.65);if(a<=.02)continue;c.globalAlpha=a;const x=((i*167-cam.x*.1+tm*.025)%span+span)%span-50;c.setTransform(1+(i%3)*.5,0,-.45,1,x,-6);c.drawImage(B.rays,0,0,22,190,0,0,22,VH*1.05)}c.restore()}
function drawFog(c,B,L,cx,cy,VW,VH,tm,front){if(!B.fog||L.fogY==null)return;const q=SAVE.set.q;if(q<1||(front&&q<2))return;const y=Math.round(L.fogY-cy+(front?14:0));if(y>VH||y<-44)return;
  c.globalAlpha=B.fogA*(front?.5:1);const ox=-Math.floor(((cx*(front?1.12:.9))+tm*(front?.32:.16))%BGW);for(let x=ox;x<VW;x+=BGW)c.drawImage(B.fog,x,y);c.globalAlpha=1}
function drawFG(c,B,L,cx,cy,VW,VH){if(!B.fg||SAVE.set.q<2)return;const y=VH-B.fg.height+Math.max(0,Math.min(18,Math.round((L.h*16-VH-cy)*.3))),ox=-Math.floor((cx*1.35)%BGW);for(let x=ox;x<VW;x+=BGW)c.drawImage(B.fg,x,y)}
function fogLine(L){const ys=[];for(let x=0;x<L.w;x+=3)for(let y=0;y<L.h;y++){const t=L.t[y*L.w+x];if(t===1||t===5){ys.push(y);break}}ys.sort((a,b)=>a-b);return(ys[ys.length>>1]||14)*16-30}
function vig(k){const key=k+'_'+G.SW+'x'+G.SH;if(VIG[key])return VIG[key];const c=mkCanvas(G.SW,G.SH),x=c.getContext('2d'),w=G.SW,h=G.SH,r=Math.hypot(w,h)/2;
  const g=x.createRadialGradient(w/2,h*.52,r*.42,w/2,h*.52,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,k?'rgba(210,24,48,.6)':'rgba(8,4,18,.42)');x.fillStyle=g;x.fillRect(0,0,w,h);return VIG[key]=c}
function camZoom(a,L){let zt=1;if(a.length>1){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of a){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y-p.h);y1=Math.max(y1,p.y)}
    const zmin=Math.max(ZMIN,G.SH/(L.h*16+40));zt=clamp(Math.min(G.SW/(x1-x0+140),G.SH/(y1-y0+120)),zmin,1)}
  G.zoom=G.zoom||1;G.zoom+=(zt-G.zoom)*(zt<G.zoom?.08:.035);if(Math.abs(G.zoom-zt)<.003)G.zoom=zt;applyView()}
/* screen-space pass over the scaled world: vignette, low-health pulse, partner off-screen markers */
function drawScreen(c){const SW=G.SW,SH=G.SH,q=SAVE.set.q,tm=G.time;if(q>0)c.drawImage(vig(0),0,0);
  const me=NET.on?G.players[NET.me]:null,lo=me?me.alive&&me.hp<me.s.maxHp*.25:G.players.some(p=>p.alive&&p.hp<p.s.maxHp*.25);
  if(lo){c.globalAlpha=.35+.3*Math.sin(tm*.15);c.drawImage(vig(1),0,0);c.globalAlpha=1}
  if(G.coop&&G.players.length>1){const k=SW/G.VW;for(const p of G.players){if(me&&p===me)continue;if(!p.alive&&!NET.on)continue;const x=(p.x-G.cam.x)*k,y=(p.y-12-G.cam.y)*k;if(x>=2&&x<=SW-2&&y>=6&&y<=SH-2)continue;
      const ax=clamp(x,12,SW-12),ay=clamp(y,40,SH-16),an=Math.atan2(y-ay,x-ax);c.save();c.translate(Math.round(ax),Math.round(ay));c.fillStyle='#1a1224';c.fillRect(-7,-7,14,14);c.fillStyle=p.H.col;c.fillRect(-6,-6,12,12);c.drawImage(SPR.face[p.ch],-7,-6);
      c.rotate(an);c.fillStyle=(tm>>3)&1?'#ffffff':p.H.col;c.beginPath();c.moveTo(14,0);c.lineTo(9,-4);c.lineTo(9,4);c.closePath();c.fill();c.restore();
      const o=me||G.players.find(z=>z!==p)||p;txt(c,Math.round(Math.hypot(p.x-o.x,p.y-o.y)/16)+'M',ax,ay+9,'#ffffff',1,1)}}}


/* ===== DRAVOK THE ANCIENT DRAGON: segmented boss, composited from baked parts at runtime ===== */
/* DRAVOK v2: a lean aerial predator. Deep chest, narrow waist, long tube neck and whip tail
   built from overlapping disc stamps (outline pass + fill pass), angular horned skull, big scalloped wings */
function bakeDragonPal(P){const R={};
  const B=mat(P.B[0],P.B[1],P.B[2]),B2=hex(P.B2),BL=mat(P.BL[0],P.BL[1],P.BL[2]),HN=mat(P.HN[0],P.HN[1],P.HN[2]),G=hex(P.G),W=hex('#fff4dc'),DK=hex(P.DK),EYE=hex(P.EYE),EYE2=hex(P.EYE2);
  const scales=(L,base,shift)=>{const r=RAMP.get(base),set=new Set([base,r[0],r[1]]);for(let y=L.y0;y<=L.y1;y++)for(let x=L.x0;x<=L.x1;x++){const c=L.get(x,y);if(!set.has(c))continue;if(y%3===0&&((x+((y/3|0)&1)*2+shift)&3)===0)L.set(x,y,c===r[0]?base:B2)}};
  // ---- head (3 jaw states) ----
  const head=open=>pbc(76,50,p=>{const L=new PB(76,50),jr=open*DEG,px=22,py=30,rot=(x,y)=>{const dx=x-px,dy=y-py;return[Math.round(px+dx*Math.cos(jr)-dy*Math.sin(jr)),Math.round(py+dx*Math.sin(jr)+dy*Math.cos(jr))]};
    // horns, swept back (behind skull)
    L.poly([[30,16],[25,13],[12,6],[2,2],[8,7],[20,15],[26,19]],HN);L.poly([[24,20],[18,17],[6,15],[0,17],[8,19],[18,22]],HN);L.shade();L.set(2,2,G);L.set(3,3,G);L.set(0,17,G);p.comp(L);L.clear();
    // mouth interior + lower jaw
    if(open>2){L.poly([[24,29],[60,27],[64,30],[30,34]],hex(P.M1));L.poly([[30,30],[56,29],[54,31],[34,32]],hex(P.M2));L.poly([[36,30],[50,30],[48,31],[38,31]],hex('#ffe27a'));p.comp(L);L.clear()}
    L.poly([[18,30],[62,30],[66,32],[60,35],[34,38],[20,36],[14,33]].map(q=>rot(q[0],q[1])),B);L.shade();scales(L,B,1);
    for(let x=34;x<62;x+=5){const a=rot(x,30),b=rot(x+1.5,26.5),c=rot(x+3,30);L.poly([a,c,b],W)}
    {const a=rot(16,34),b=rot(8,40),c=rot(20,36);L.poly([a,b,c],HN)}
    for(let x=30;x<58;x+=4){const q=rot(x,36);L.set(q[0],q[1],BL)}
    p.comp(L,DK);L.clear();
    // skull and long snout
    L.poly([[14,24],[20,15],[30,11],[42,12],[54,17],[66,21],[72,24],[70,28],[62,30],[40,30],[22,31],[14,29]],B);L.shade();scales(L,B,0);
    L.line(28,15,44,16,hex(P.B[1]),1);
    for(let x=36;x<68;x+=5){L.poly([[x,30],[x+3,30],[x+1.5,34]],W)}
    L.poly([[30,17],[44,17],[47,19],[33,20]],DK);L.rect(36,18,5,2,EYE);L.set(40,18,EYE2);L.set(38,18,DK);L.set(38,19,DK);L.line(29,16,46,17,HN,1);
    L.set(68,23,DK);L.set(69,23,DK);
    for(let i=0;i<4;i++){const x=18+i*6;L.poly([[x,14-i*.5+(i?0:2)],[x+5,13-i*.8],[x-1,8-i]],HN)}
    L.poly([[14,25],[20,27],[8,31]],HN);
    for(let x=24;x<62;x+=4)L.set(x,29,BL);
    p.comp(L,DK);p.outline(OUTL)});
  R.head=[head(0),head(12),head(28)];R.head.forEach(c=>{c.ax=20;c.ay=27});R.eye=[37-20,18-27];
  // ---- tube discs: neck (throat on the front-lower side) and tail (belly underneath) ----
  const disc=r=>{const S=r*2+3,c=r+1;const fill=pbc(S,S,p=>{p.disc(c,c,r,B);p.shade();scales(p,B,r)});fill.ax=fill.ay=c;
    const out=pbc(S+2,S+2,p=>p.disc(c+1,c+1,r+1,OUTL));out.ax=out.ay=c+1;
    const br=Math.max(1,Math.round(r*.55)),bs=br*2+3,bel=[0,1].map(k=>{const q=pbc(bs,bs,p=>{p.disc(br+1,br+1,br,k?RAMP.get(BL)[0]:BL);if(br>1)p.set(br+1,br+1+br,RAMP.get(BL)[1])});q.ax=q.ay=br+1;return q});return{fill,out,bel}};
  R.disc=[];for(let r=2;r<=10;r++)R.disc[r]=disc(r);R.glow=tint(lightSpr(7),P.GL);
  R.spike=[3,5,7].map(h=>{const c=pbc(10,h+4,p=>{p.poly([[1,h+3],[7,h+3],[0,0]],HN);p.shade();p.outline(OUTL)});c.ax=4;c.ay=h+3;return c});
  R.tip=pbc(20,14,p=>{p.poly([[0,7],[7,2],[11,0],[19,7],[11,13],[7,11]],HN);p.shade();p.line(2,7,16,7,hex('#5a4a62'));p.set(18,7,G);p.outline(OUTL)});R.tip.ax=2;R.tip.ay=7;
  // ---- body: deep chest, narrow waist, strong haunch ----
  R.body=pbc(106,52,p=>{const rng=mulberry(9),L=new PB(106,52);
    const top=[[92,14],[82,10],[68,13],[54,17],[40,15],[26,12],[14,16],[4,22]];
    const pts=[[92,14],[100,22],[98,32],[88,40],[70,39],[52,35],[34,37],[16,34],[4,30],[4,22],[14,16],[26,12],[40,15],[54,17],[68,13],[82,10]];
    // dorsal spikes (behind)
    for(let x=14;x<=88;x+=7){let ty=0;for(let i=0;i<top.length-1;i++){const a=top[i],b=top[i+1];if(x<=a[0]&&x>=b[0]){ty=a[1]+(b[1]-a[1])*(a[0]-x)/(a[0]-b[0]);break}}const h=3+Math.round(5*Math.sin(Math.PI*(x-10)/86));L.poly([[x+2,ty+2],[x-4,ty+2],[x-4,ty-h]],HN)}
    L.shade();p.comp(L);L.clear();
    L.poly(pts,B);L.ell(84,23,13,12,B);L.ell(28,25,15,11,B);L.shade();scales(L,B,2);L.line(80,13,94,18,RAMP.get(B)[0],1);L.line(18,15,34,14,RAMP.get(B)[0],1);
    // belly scutes
    for(let x=10;x<98;x++){let yb=-1;for(let y=51;y>=0;y--)if(L.get(x,y)){yb=y;break}if(yb<0)continue;const d=x>70?6:x>40?4:5;for(let y=yb-d;y<=yb;y++)if(L.get(x,y))L.set(x,y,(x%4===0&&y<yb)?RAMP.get(BL)[1]:y===yb-d?RAMP.get(BL)[0]:BL)}
    p.comp(L,DK);p.outline(OUTL)});R.body.ax=52;R.body.ay=26;
  // ---- legs: lean, long, digitigrade hind legs, hooked claws ----
  const claws=(L,x,y)=>{for(let i=0;i<3;i++)L.poly([[x+i*4,y],[x+i*4+3,y],[x+i*4+4,y+4]],W)};
  const legF=dark=>pbc(32,46,p=>{const L=new PB(32,46),c=dark?mat(css(mul(B,.72)),css(B),css(mul(B,.45))):B;L.ell(12,8,8,8,c);L.poly([[6,8],[18,8],[14,22],[8,22]],c);L.line(11,21,16,34,c,5);L.shade();L.poly([[11,34],[24,36],[24,39],[11,39]],c);claws(L,13,39);p.comp(L,DK);p.outline(OUTL);for(let y=0;y<9;y++)for(let x=0;x<32;x++)if(p.get(x,y)===OUTL)p.set(x,y,0)});
  const legB=dark=>pbc(36,46,p=>{const L=new PB(36,46),c=dark?mat(css(mul(B,.72)),css(B),css(mul(B,.45))):B;L.ell(14,10,10,10,c);L.line(16,16,22,24,c,6);L.line(22,24,12,32,c,4);L.line(12,32,14,38,c,3);L.shade();L.poly([[10,37],[26,37],[26,40],[10,40]],c);claws(L,13,40);p.comp(L,DK);p.outline(OUTL);for(let y=0;y<11;y++)for(let x=0;x<36;x++)if(p.get(x,y)===OUTL)p.set(x,y,0)});
  R.legF=legF(0);R.legF.ax=12;R.legF.ay=5;R.legF2=legF(1);R.legF2.ax=12;R.legF2.ay=5;
  R.legB=legB(0);R.legB.ax=14;R.legB.ay=6;R.legB2=legB(1);R.legB2.ax=14;R.legB2.ay=6;
  // ---- wings: arm bone, four fingers, scalloped two-tone membrane ----
  const MB=mat('#7a1828','#b03448','#460a18'),MB2=mat('#6a1424','#962c3e','#3c0814'),MBd=mat('#561020','#741a2c','#30060f'),MBd2=mat('#4a0c1a','#5e1424','#280410');
  const wing=(a,dark)=>pbc(156,132,p=>{const rx=134,ry=90,L=new PB(156,132),pt=(an,len)=>[rx-Math.cos(an*DEG)*len,ry-Math.sin(an*DEG)*len];
    const wr=pt(58+a*.5,46),tips=[pt(98+a*.9,116),pt(66+a,126),pt(36+a*1.05,114),pt(8+a*.9,86)].map(t=>[t[0]+(wr[0]-rx)*.5,t[1]+(wr[1]-ry)*.5]);
    const R=q=>[Math.round(q[0]),Math.round(q[1])],mix=(u,v,k)=>[u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k];
    for(let i=0;i<tips.length-1;i++){const t1=tips[i],t2=tips[i+1],m1=mix(mix(t1,t2,.3),wr,.24),m2=mix(mix(t1,t2,.7),wr,.24),m=dark?(i&1?MBd2:MBd):(i&1?MB2:MB);L.poly([wr,t1,m1,m2,t2].map(R),m)}
    const t3=tips[3],body=[rx-4,ry+12];L.poly([wr,t3,mix(mix(t3,body,.5),wr,.2),body,[rx,ry]].map(R),dark?MBd:MB);L.shade();
    {const hl=dark?hex('#6a1a2a'):hex('#c0485a');for(const t of tips)for(let k=.08;k<.9;k+=.02){const q=mix(wr,t,k);for(const o of[-2,2])if(dith(Math.round(q[0]+o),Math.round(q[1]),.35)&&L.get(Math.round(q[0]+o),Math.round(q[1])))L.set(q[0]+o,q[1],hl)}}
    for(const t of tips){L.line(wr[0],wr[1],t[0],t[1],HN,2);const k=mix(wr,t,.55);L.set(k[0],k[1],hex('#5a4a62'))}
    L.line(rx,ry,wr[0],wr[1],dark?mat(css(mul(B,.72)),css(B),css(mul(B,.45))):B,6);L.disc(Math.round(wr[0]),Math.round(wr[1]),3,HN);L.poly([R(wr),R([wr[0]-2,wr[1]-7]),R([wr[0]+2,wr[1]-2])],W);
    for(const t of tips)L.set(t[0],t[1],G);p.comp(L);p.outline(OUTL)});
  const WA=[-34,-12,14,40];R.wing=WA.map(a=>{const c=wing(a,0);c.ax=134;c.ay=90;return c});R.wingB=WA.map(a=>{const c=wing(a,1);c.ax=134;c.ay=90;return c});
  return R}
const DPAL={
 red:{B:['#9e1c24','#d8463a','#5c0c18'],B2:'#6e1018',BL:['#e0a256','#ffd48a','#a0642c'],HN:['#2a2030','#5a4a62','#140e18'],G:'#f2c14e',DK:'#2a060e',EYE:'#ffd040',EYE2:'#ff7a1a',M1:'#4a0812',M2:'#ff7a2a',GL:'#ff9a3a'},
 silver:{B:['#a8b8e0','#e8f0ff','#5a6a98'],B2:'#7a88b8',BL:['#e4ecfa','#ffffff','#9aa8cc'],HN:['#f2f4ff','#ffffff','#8a9ac8'],G:'#9af0ff',DK:'#2a3050',EYE:'#4ac8ff',EYE2:'#1a4a80',M1:'#2a1a40',M2:'#7ad8ff',GL:'#9ad8ff'}};
let DRG={},DRGS={};
function bakeDragon(){DRG=bakeDragonPal(DPAL.red);DRGS=bakeDragonPal(DPAL.silver)}

/* ===== Web Audio: synthesized SFX + step-sequenced chiptune music (no audio files) ===== */
const AU={ctx:null,mv:.6,sv:.8,song:null,timer:0,
  init(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
      this.out=c.createDynamicsCompressor();this.out.connect(c.destination);
      this.mg=c.createGain();this.sg=c.createGain();this.mg.connect(this.out);this.sg.connect(this.out);this.vol();
      const n=c.sampleRate,b=this.nb=c.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      if(this.want)this.music(this.want)}catch(e){this.ctx=null}},
  vol(){if(!this.ctx)return;this.mg.gain.value=this.mv*this.mv*.5;this.sg.gain.value=this.sv*this.sv*.9},
  tone(type,f0,f1,dur,v,dl,dest){const c=this.ctx;if(!c)return;const t=c.currentTime+(dl||0),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dest||this.sg);o.start(t);o.stop(t+dur+.03)},
  noise(dur,v,ft,f0,f1,q,dl,dest){const c=this.ctx;if(!c)return;const t=c.currentTime+(dl||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;f.type=ft||'lowpass';f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(dest||this.sg);s.start(t,Math.random()*.5);s.stop(t+dur+.03)},
  last:{},
  sfx(n,p){if(!this.ctx||this.ctx.state!=='running')return;const now=this.ctx.currentTime;if(this.last[n]&&now-this.last[n]<.035)return;this.last[n]=now;const T=(a,b,c,d,e,f)=>this.tone(a,b,c,d,e,f),N=(a,b,c,d,e,f,g)=>this.noise(a,b,c,d,e,f,g);p=p||1;
    switch(n){
      case'sw_sam':N(.13,.5,'bandpass',900*p,260,1.2);T('triangle',260*p,120,.1,.12);break;
      case'sw_sya':N(.08,.42,'bandpass',2600*p,1100,2);T('triangle',1900*p,900,.05,.07);break;
      case'sw_heavy':N(.24,.6,'lowpass',700,110,1);T('sawtooth',150,55,.22,.2);break;
      case'sw_enemy':N(.12,.3,'bandpass',600,220,1);break;
      case'hit':N(.07,.55,'highpass',1100,600,.8);T('square',230*p,80,.09,.28);break;
      case'hit2':N(.14,.7,'lowpass',1800,200,.8);T('square',130,42,.2,.4);T('sine',70,30,.25,.5);break;
      case'crit':N(.1,.6,'highpass',1500,800,.8);T('square',1400,2300,.09,.18);T('square',240,70,.12,.3);break;
      case'clang':T('square',2093,2050,.2,.14);T('square',2637,2600,.16,.1);T('triangle',3136,3100,.24,.12);N(.04,.4,'highpass',3000,3000,.7);break;
      case'parry':T('square',2637,2637,.3,.16);T('triangle',3951,3951,.4,.16);T('square',1318,1318,.2,.1);N(.05,.5,'highpass',4000,4000,.7);break;
      case'step':N(.035,.13,'lowpass',420*p,200,1);break;
      case'jump':T('square',300,640,.12,.12);break;case'jump2':T('square',430,880,.12,.12);N(.08,.15,'bandpass',1200,2400,1);break;
      case'land':N(.07,.3,'lowpass',320,120,1);break;case'thunder':N(2.2,.5,'lowpass',380,45,.6);N(.35,.35,'highpass',1200,300,.7);T('sine',48,30,1.6,.25);break;case'dodge':N(.16,.35,'bandpass',500,2200,1.4);break;
      case'hurt':T('sawtooth',430,140,.2,.25);N(.1,.35,'lowpass',900,300,1);break;
      case'coin':T('square',1318,1318,.06,.1);T('square',1760,1760,.12,.1,.06);break;
      case'potion':[523,659,784,1046].forEach((f,i)=>T('triangle',f,f,.12,.16,i*.06));break;
      case'chest':[392,523,659,784,1046].forEach((f,i)=>T('square',f,f,.14,.1,i*.07));break;
      case'levelup':[523,659,784,1046,1318,1568].forEach((f,i)=>{T('square',f,f,.2,.1,i*.08);T('triangle',f/2,f/2,.2,.12,i*.08)});break;
      case'slime':T('sine',320,110,.14,.3);break;case'goblin':T('sawtooth',540,360,.1,.14);break;
      case'bones':for(let i=0;i<3;i++)N(.03,.3,'highpass',2400,2000,2,i*.04);break;case'bat':T('square',2400,3100,.05,.07);T('square',2800,2300,.05,.07,.05);break;
      case'orc':T('sawtooth',115,68,.28,.3);break;case'hiss':N(.14,.3,'bandpass',3200,2400,3);break;
      case'demon':T('sawtooth',210,90,.24,.22);N(.2,.25,'lowpass',700,300,1);break;case'chime':T('triangle',1900,2700,.14,.16);T('sine',2850,2850,.2,.1,.03);break;
      case'vanish':N(.18,.3,'bandpass',2400,400,2);break;case'growl':T('sawtooth',160,115,.2,.2);break;
      case'die':N(.26,.4,'lowpass',900,90,1);T('square',210,50,.24,.2);break;
      case'boom':N(.5,.8,'lowpass',1100,70,.8);T('sine',95,28,.45,.7);break;
      case'bigboom':N(1.1,.9,'lowpass',1400,50,.8);T('sine',80,22,1,.8);T('sawtooth',60,30,.7,.3);break;
      case'fire':N(.3,.35,'bandpass',700,1500,.8);break;case'breath':N(1.4,.55,'bandpass',500,1300,.7);T('sawtooth',70,50,1.3,.16);break;
      case'ice':T('triangle',2400,1400,.16,.16);N(.1,.25,'highpass',3000,5000,1);break;
      case'bolt':N(.16,.5,'highpass',1800,600,.8);T('square',1800,200,.12,.16);break;
      case'roar':{T('sawtooth',95,48,1.3,.4);T('sawtooth',142,60,1.2,.26);N(1.3,.5,'lowpass',650,180,2);for(let i=0;i<8;i++)T('square',70+Math.random()*30,50,.12,.14,i*.14)}break;
      case'broar':T('sawtooth',170,70,.7,.3);N(.7,.4,'lowpass',800,220,2);break;
      case'flap':N(.22,.4,'lowpass',260,90,1);break;case'stomp':T('sine',85,26,.4,.8);N(.3,.6,'lowpass',420,80,1);break;
      case'sp_sam':T('sawtooth',280,1250,.26,.2);N(.3,.4,'bandpass',800,3200,1.4);break;
      case'sp_sya':N(.3,.45,'bandpass',3000,500,1.8);T('triangle',2000,520,.24,.16);break;
      case'ultcharge':T('sawtooth',90,520,.7,.22);T('square',180,1040,.7,.1);N(.7,.3,'bandpass',300,2600,1.2);break;
      case'ult':N(1,.9,'lowpass',2200,60,.8);T('sine',110,24,.9,.8);T('sawtooth',440,55,.6,.25);[784,1046,1568].forEach((f,i)=>T('square',f,f,.3,.1,i*.05));break;
      case'phoenix':T('sawtooth',900,1900,.5,.16);T('triangle',1400,2600,.6,.14,.05);N(.8,.5,'bandpass',900,2400,1);break;
      case'ui':T('square',880,880,.045,.09);break;case'ui2':T('square',660,990,.08,.1);break;case'back':T('square',520,390,.07,.09);break;case'err':T('sawtooth',170,140,.14,.16);break;
      case'buy':T('square',988,988,.07,.1);T('square',1318,1318,.07,.1,.07);T('square',1976,1976,.16,.1,.14);break;
      case'break':N(.16,.5,'lowpass',1600,300,1);T('square',180,90,.1,.2);break;
      case'check':[659,784,988].forEach((f,i)=>T('triangle',f,f,.22,.16,i*.09));break;
      case'win':[523,523,523,659,784,659,784,1046].forEach((f,i)=>{T('square',f,f,i===7?.6:.14,.12,i*.13);T('triangle',f/2,f/2,i===7?.6:.14,.14,i*.13)});break;
      case'lose':[392,370,330,294,262,196].forEach((f,i)=>{T('square',f,f,i===5?.7:.22,.11,i*.2);T('triangle',f/2,f/2,i===5?.7:.22,.14,i*.2)});break;
      case'note':T('square',1046,1046,.05,.07);T('square',1568,1568,.09,.07,.05);break;case'lowhp':T('sine',72,40,.16,.5);T('sine',72,40,.16,.4,.2);break;case'heartbeat':T('sine',70,40,.18,.5);break;case'warn':T('square',740,740,.09,.1);T('square',740,740,.09,.1,.14);break;
    }},
  /* song = bpm, root(midi), scale, prog(8 bars, scale degrees), lead motifs (chord-relative), drum rows */
  music(key){this.want=key;if(!this.ctx)return;if(this.song&&this.song.key===key)return;clearInterval(this.timer);this.song=null;if(!key||!SONGS[key])return;
    const S=Object.assign({key},SONGS[key]);this.song=S;S.step=0;S.next=this.ctx.currentTime+.08;this.timer=setInterval(()=>this.pump(),30)},
  pump(){const S=this.song,c=this.ctx;if(!S||!c||c.state!=='running')return;if(S.next<c.currentTime-.3)S.next=c.currentTime+.05;const sl=60/S.bpm/4;
    while(S.next<c.currentTime+.14){this.step(S,S.step,S.next-c.currentTime,sl);S.step++;S.next+=sl}},
  step(S,st,dl,sl){const bar=(st>>4)%S.prog.length,i=st&15,deg=S.prog[bar],sc=S.scale,g=this.mg,mf=d=>{const o=Math.floor(d/sc.length),k=((d%sc.length)+sc.length)%sc.length;return 440*Math.pow(2,(S.root+sc[k]+12*o-69)/12)};
    const M={'0':0,'1':2,'2':4,'3':7,'4':9,'5':11,'6':14,a:1,b:3,c:5,d:6,e:8};
    const ld=S.lead[bar%S.lead.length],ch=ld[i];if(ch!=='.'&&ch!=='-'){let n=1;while(i+n<16&&ld[i+n]==='-')n++;const f=mf(deg+M[ch])*(S.lo||1);this.tone(S.lw||'square',f,f,sl*n*.95+.05,S.lv||.085,dl,g);if(S.l2)this.tone('triangle',f*2,f*2,sl*n*.6,.035,dl,g)}
    const bs=S.bass[i];if(bs!=='.'){const f=mf(deg+M[bs])/4;this.tone('triangle',f,f,sl*1.7,.2,dl,g)}
    if(S.arp&&(i%S.arp===0)){const f=mf(deg+[0,2,4,7][(i/S.arp|0)%4]);this.tone('square',f,f,sl*.8,.028,dl,g)}
    const D=S.dr;if(D[0][i]==='x'){this.tone('sine',150,40,.14,.5,dl,g)}if(D[1][i]==='x'){this.noise(.11,.3,'highpass',1400,900,.7,dl,g);this.tone('triangle',190,120,.07,.16,dl,g)}if(D[2][i]==='x')this.noise(.03,.09,'highpass',7000,7000,.7,dl,g)}
};
const SC={min:[0,2,3,5,7,8,10],maj:[0,2,4,5,7,9,11],phr:[0,1,3,5,7,8,10],dor:[0,2,3,5,7,9,10],har:[0,2,3,5,7,8,11]};
const SONGS={
 title:{bpm:104,root:62,scale:SC.min,prog:[0,5,3,4,0,5,6,4],lead:['0---2---3-2-1---','1---2---4-3-2---','0-1-2---3---2-1-','2---1---0---a---','3---2-3-4---3---','2---3---4-5-4---','1-2-3---4---3-2-','2-----1-0-------'],bass:'0...0...0.2.0...',arp:2,dr:['x.......x.......','....x.......x...','..x...x...x...x.'],l2:1},
 forest:{bpm:134,root:60,scale:SC.maj,prog:[0,3,4,0,5,3,4,4],lead:['0-1-2-3-2-1-2---','2-3-2-1-0---1---','1-2-3-2-1-2-3---','3-2-1-2-0-------','2---3-2-1---2---','0-1-2-3-4---3---','3-2-3-4-3-2-1---','2-1-2-3-2-------'],bass:'0.0.2.0.0.0.2.3.',arp:2,dr:['x...x...x...x...','....x.......x...','x.x.x.x.x.x.x.x.']},
 cave:{bpm:92,root:57,scale:SC.phr,prog:[0,0,1,0,3,3,1,0],lead:['0-------2---1---','3-----------2---','0---1---2-------','1-----------0---','2-------3---2---','1---------------','0---2---1---a---','0---------------'],bass:'0.......0...2...',arp:4,dr:['x.........x.....','........x.......','....x.......x...'],lw:'triangle',lv:.12,lo:2},
 village:{bpm:148,root:59,scale:SC.min,prog:[0,0,5,4,0,0,3,4],lead:['0-0-1-0-2-0-1-0-','3-2-1-2-3---2---','2-2-3-2-4-2-3-2-','2-1-0-1-2-------','0-0-1-0-2-0-3-0-','4-3-2-3-4---3---','1-1-2-1-3-1-2-1-','3-2-1-0-a-------'],bass:'0.0.0.0.0.0.2.0.',arp:1,dr:['x..x..x.x..x..x.','....x.......x...','x.x.x.x.x.x.x.x.'],lw:'sawtooth',lv:.07},
 frozen:{bpm:112,root:64,scale:SC.dor,prog:[0,3,0,4,5,3,4,0],lead:['2---3---4---3---','1---2---3-2-1---','2---1---0---1---','2-----------3---','4---3---2---3---','1---2---3---4---','3---2---1---2---','0---------------'],bass:'0...2...0...2...',arp:2,dr:['x.......x.......','....x.......x...','..x...x...x...x.'],lw:'triangle',lv:.11,lo:2,l2:0},
 castle:{bpm:122,root:57,scale:SC.har,prog:[0,3,4,0,5,3,4,4],lead:['0---2-1-0---d---','1---3-2-1---0---','2---1---2-3-4---','3-2-1-2-0-------','2---4-3-2---1---','0---1---2---3---','4---3---2---1---','2-1-2-d-0-------'],bass:'0.0.0.2.0.0.0.2.',arp:2,dr:['x.....x.x.......','....x.......x...','x.x.x.x.x.x.x.x.'],l2:1},
 lair:{bpm:152,root:55,scale:SC.phr,prog:[0,1,0,3,0,1,4,0],lead:['0-0-0-1-2-1-0---','0-0-0-1-2---1---','3-3-3-2-1-2-3---','2-1-0-1-a-------','0-0-2-0-3-0-2-0-','1-1-3-1-2---1---','4-3-2-1-2-3-4---','3-2-1-0---------'],bass:'0.0.0.0.2.0.0.0.',arp:1,dr:['x.x...x.x.x...x.','....x.......x...','x.x.x.x.x.x.x.x.'],lw:'sawtooth',lv:.07},
 boss:{bpm:170,root:57,scale:SC.min,prog:[0,0,5,6,0,0,3,4],lead:['0-1-2-1-3-2-1-0-','2---3---2-1-0---','0-1-2-1-3-2-4-3-','2---1---2-------','3-2-3-4-3-2-1-2-','4---3---2-1-0---','1-2-3-2-4-3-2-1-','2-3-4-----------'],bass:'0.0.0.2.0.0.3.2.',arp:1,dr:['x...x.x.x...x.x.','....x.......x..x','x.x.x.x.x.x.x.x.'],lw:'sawtooth',lv:.075,l2:1},
 dragon:{bpm:178,root:53,scale:SC.har,prog:[0,5,3,4,0,5,6,4],lead:['0---1---2-3-2-1-','2---3---4---3---','1-2-3-2-1-2-3-4-','3---2---d-------','3---4---5-4-3-2-','4---3---2---1---','2-3-4-3-2-3-4-5-','4-----3-2-------'],bass:'0.0.2.0.0.0.2.3.',arp:1,dr:['x..x..x.x..x..x.','....x.......x.x.','x.x.x.x.x.x.x.x.'],lw:'sawtooth',lv:.075,l2:1},
 win:{bpm:120,root:60,scale:SC.maj,prog:[0,3,4,0],lead:['0-1-2---3---2---','1-2-3---4---3---','2-3-4---3-2-1---','2---3-----------'],bass:'0...2...0...2...',arp:2,dr:['x.......x.......','....x.......x...','..x...x...x...x.'],l2:1},
};

/* ===== items, skills, achievements, save data ===== */
/* ===== difficulty: multipliers + enemy AI tier (0..4). Higher tiers unlock smarter behaviour, not just bigger numbers ===== */
const DIFF=[
 {id:'normal',hp:1,dmg:1,spd:1,cd:1,ai:0,gold:1,exp:1,heal:1},
 {id:'hard',hp:1.35,dmg:1.3,spd:1.05,cd:.9,ai:1,gold:1.15,exp:1.15,heal:.9},
 {id:'nightmare',hp:1.8,dmg:1.7,spd:1.12,cd:.78,ai:2,gold:1.3,exp:1.3,heal:.75},
 {id:'hell',hp:2.4,dmg:2.3,spd:1.2,cd:.65,ai:3,gold:1.5,exp:1.5,heal:.6},
 {id:'legend',hp:3.2,dmg:3,spd:1.3,cd:.5,ai:4,gold:1.8,exp:1.8,heal:.5}];
const DF=()=>DIFF[clamp((SAVE.set&&SAVE.set.diff)|0,0,4)];
const SWORDS={
 iron:{n:'Iron Blade',atk:0,cost:0,blade:'#cfd9e6',d:'A plain, honest blade.'},
 steel:{n:'Steel Edge',atk:4,cost:160,blade:'#e6eef8',d:'Folded steel. Holds an edge.'},
 knight:{n:'Knight’s Oath',atk:8,cost:420,blade:'#f4ecc8',edge:'#ffe27a',d:'Carried by the old royal guard.'},
 rune:{n:'Runed Saber',atk:12,cost:900,blade:'#a8f0e0',crit:.06,d:'+6% critical chance.'},
 ember:{n:'Emberfang',atk:10,leg:1,elem:'fire',arc:'fire',blade:'#ff8a30',edge:'#fff0a0',d:'Legendary. Sets enemies on fire.'},
 storm:{n:'Stormcaller',atk:11,leg:1,elem:'bolt',arc:'gold',blade:'#ffe27a',d:'Legendary. Lightning chains to a nearby foe.'},
 frost:{n:'Frostbite',atk:10,leg:1,elem:'ice',arc:'ice',blade:'#8ae8ff',d:'Legendary. Chills and slows enemies.'},
 blood:{n:'Bloodmoon',atk:9,leg:1,elem:'leech',arc:'dark',blade:'#e03a6a',edge:'#ffd0e0',d:'Legendary. Every hit restores health.'},
 bane:{n:'Dragonbane',atk:16,leg:1,elem:'bane',arc:'shadow',blade:'#c58cff',d:'Legendary. +40% damage to bosses.'},
};
const ARMORS={
 cloth:{n:'Traveler’s Garb',def:0,cost:0,d:'Light and familiar.'},
 leather:{n:'Leather Jerkin',def:3,cost:120,col:'#8a5a3a',col2:'#6a4a3a',d:'Boiled hide.'},
 chain:{n:'Chainmail',def:6,cost:380,col:'#7a8a9a',col2:'#5a6a8a',d:'Rings of forged iron.'},
 plate:{n:'Knight Plate',def:9,cost:820,col:'#b8a04a',col2:'#8a6a9a',d:'Heavy, and worth it.'},
 scale:{n:'Dragonscale Mail',def:12,leg:1,col:'#a82228',col2:'#7a1a4a',d:'Legendary. Halves fire damage.'},
};
const SKILLS=[
 {id:'edge',n:'Sharpened Edge',b:'Power',d:'+6% damage per rank.'},{id:'crit',n:'Critical Eye',b:'Power',d:'+5% critical chance per rank.'},{id:'fin',n:'Finisher',b:'Power',d:'Heavy attacks and combo finishers hit 12% harder per rank.'},
 {id:'vit',n:'Vitality',b:'Guard',d:'+12 max health per rank.'},{id:'guard',n:'Iron Guard',b:'Guard',d:'Blocking absorbs more. Longer parry window.'},{id:'wind',n:'Second Wind',b:'Guard',d:'Potions heal 15% more per rank.'},
 {id:'focus',n:'Focus',b:'Arcana',d:'+15 max energy and faster recovery per rank.'},{id:'mast',n:'Mastery',b:'Arcana',d:'Special skill deals 15% more per rank.'},{id:'awake',n:'Awakening',b:'Arcana',d:'Ultimate gauge fills 15% faster per rank.'}];
const ACH=[
 ['first','First Blood','Defeat your first enemy.'],['combo20','Flurry','Reach a 20-hit combo.'],['combo50','Unbroken','Reach a 50-hit combo.'],['chest10','Treasure Hunter','Open 10 chests.'],
 ['secret3','Sharp Eyes','Find 3 hidden rooms.'],['secret6','Cartographer','Find every hidden room.'],['legend','Storied Steel','Find a legendary weapon.'],['lvl5','Seasoned','Reach level 5.'],['lvl10','Veteran','Reach level 10.'],
 ['rich','Deep Pockets','Collect 2000 gold in total.'],['parry','Riposte','Parry 10 attacks.'],['nohit','Untouched','Beat a boss without taking damage.'],['both','Two Blades','Clear a stage with each hero.'],['coop','Side by Side','Clear a stage in co-op.'],['rush','Gauntlet','Finish Boss Rush.'],['surv10','Wall of Ash','Reach wave 10 in Ash Arena.'],
 ['b1','Warlord’s End','Defeat Grukk.'],['b2','Web Cutter','Defeat Arachne.'],['b3','Quenched','Defeat Ignis.'],['b4','Thaw','Defeat Glacius.'],['b5','Kingbreaker','Defeat Malgrim.'],['b6','Dragon Slayer','Defeat Dravok the Ancient Dragon.']];
const TIPS=['Hold Down to block. Block just before a hit lands to parry.','Up + Attack launches enemies. Follow with an air combo.','Dodge passes through attacks. A roll has more reach than a backstep.','Down + Attack in the air drives your blade into the ground.','Cracked walls break. Something is usually behind them.','Heavy attacks cannot be interrupted, and they break guards.','A full gold gauge means your ultimate is ready.','SAM hits harder. SYA hits first.','Orcs and golems shrug off light hits. Use heavy attacks or launchers.','Legendary swords hide in secret rooms, one per region.','Upgrade your sword at the forge between stages.','Bosses stagger when their yellow bar empties. That is your opening.'];
const defSave=()=>({v:2,gold:0,potions:2,lvl:1,exp:0,sp:0,skills:{},swords:['iron'],armors:['cloth'],upg:{},eq:{sam:{sword:'iron',armor:'cloth'},sya:{sword:'iron',armor:'cloth'},geral:{sword:'iron',armor:'cloth'}},char:'sam',unlocked:['sam','sya'],prog:1,best:{},ach:{},cleared:{sam:{},sya:{},geral:{}},
  stats:{kills:0,chests:0,secrets:{},maxCombo:0,gold:0,ults:0,parry:0,deaths:0},set:{mus:.6,sfx:.8,q:1,diff:0,shake:1,tOp:.6,tSz:1,tPos:{},num:1,jSens:1,autoFS:1,autoRot:1,srv:'',gname:''},seen:{}});
let SAVE=defSave();const SKEY='samsya_dragon_slayer_v2';let MEM=null,saveOK=true;
function loadGame(){let raw=null;try{raw=localStorage.getItem(SKEY)}catch(e){saveOK=false;raw=MEM}
  if(raw){try{const d=JSON.parse(raw),b=defSave();SAVE=Object.assign(b,d);SAVE.set=Object.assign(defSave().set,d.set||{});SAVE.stats=Object.assign(defSave().stats,d.stats||{});SAVE.eq=Object.assign(defSave().eq,d.eq||{});SAVE.cleared=Object.assign({sam:{},sya:{},geral:{}},d.cleared||{})}catch(e){SAVE=defSave();try{const r2=localStorage.getItem(SKEY+'_b');if(r2){const d=JSON.parse(r2),b=defSave();SAVE=Object.assign(b,d);SAVE.set=Object.assign(defSave().set,d.set||{});SAVE.stats=Object.assign(defSave().stats,d.stats||{});SAVE.eq=Object.assign(defSave().eq,d.eq||{});SAVE.cleared=Object.assign({sam:{},sya:{},geral:{}},d.cleared||{});window.DS_SAVE_RESTORED=1;console.warn('[SAVE] main save unreadable, restored the backup copy')}}catch(e2){SAVE=defSave()}}}}
function saveGame(internal){if(!internal){SAVE.meta=SAVE.meta||{t:0,sync:0};SAVE.meta.t=Date.now();if(typeof CLOUD!=='undefined')CLOUD.queue()}const s=JSON.stringify(SAVE);MEM=s;try{localStorage.setItem(SKEY,s);saveOK=true}catch(e){try{localStorage.removeItem(SKEY+'_b');localStorage.setItem(SKEY,s);saveOK=true}catch(e2){saveOK=false}}if(saveOK){const n=Date.now();if(!(n-(window.DS_BAKT||0)<90000)){window.DS_BAKT=n;try{localStorage.setItem(SKEY+'_b',s)}catch(e){}}}}
function resetSave(){if(typeof CLOUD!=='undefined')CLOUD.backup(SAVE,'reset');const set=SAVE.set;SAVE=defSave();SAVE.set=set;saveGame()}
const sk=id=>SAVE.skills[id]||0;
const expNeed=l=>{l=Math.max(1,l|0);const b=50+l*40+l*l*8;if(l<=35)return Math.round(b*1.25);const k=l-35;return Math.round(b*1.25*(1+k*.045+k*k*.0009))};
function calcStats(ch){const H=HERO[ch],e=SAVE.eq[ch],sw=SWORDS[e.sword]||SWORDS.iron,ar=ARMORS[e.armor]||ARMORS.cloth,lv=SAVE.lvl;
  return{maxHp:Math.round(H.hp+(lv-1)*8+sk('vit')*12),maxMp:H.mp+sk('focus')*15,atk:H.atk+(lv-1)*1.3+sw.atk+(SAVE.upg[e.sword]||0)*2,def:ar.def+(lv-1)*.3,crit:H.crit+sk('crit')*.05+(sw.crit||0),sw,ar,swId:e.sword,arId:e.armor,
    dmgMul:1+sk('edge')*.06,fin:1+sk('fin')*.12,mast:1+sk('mast')*.15,ultGain:1+sk('awake')*.15,mpRegen:.035+sk('focus')*.012}}
function unlockAch(id){if(SAVE.ach[id])return;SAVE.ach[id]=1;const a=ACH.find(a=>a[0]===id);if(a&&typeof UI!=='undefined'&&UI.note)UI.note('ach',{t:t('n.ach'),s:NM.ach(id),ic:ACHIC[id]});AU.sfx('check');saveGame()}
function addGold(n){SAVE.gold+=n;SAVE.stats.gold+=n;if(SAVE.stats.gold>=2000)unlockAch('rich')}
function upgCost(id){const s=SWORDS[id],l=SAVE.upg[id]||0;return Math.round((60+s.atk*8)*(l+1)*(s.leg?1.5:1))}

/* ===== input: keyboard (two layouts), multi-touch virtual pad ===== */
const BTN=['atk','heavy','jump','dodge','spc','ult','potion'];
const mkPad=()=>({mx:0,my:0,down:{},buf:{},rel:{}});
const IN={pads:[mkPad(),mkPad()],keys:{},coop:false,tj:{id:-1,x:0,y:0,mx:0,my:0},tb:{},any:false,
  A:{l:'KeyA',r:'KeyD',u:'KeyW',d:'KeyS',atk:'KeyF',heavy:'KeyG',jump:'Space',dodge:'ShiftLeft',spc:'KeyR',ult:'KeyT',potion:'KeyQ'},
  B:{l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',atk:'KeyJ',heavy:'KeyU',jump:'KeyK',dodge:'KeyL',spc:'KeyI',ult:'KeyO',potion:'KeyP'},
  press(pad,b){const p=this.pads[pad];if(!p.down[b]){p.buf[b]=9;if(this.onPress)this.onPress(pad,b)}p.down[b]=true},
  release(pad,b){this.pads[pad].down[b]=false},
  key(code,dn){if(this.keys[code]===dn)return;this.keys[code]=dn;for(const[i,M]of[[0,this.A],[1,this.B]]){const pad=this.coop?i:0;for(const b of BTN)if(M[b]===code){dn?this.press(pad,b):this.release(pad,b)}}
    if(code==='KeyC'||code==='ShiftRight'){dn?this.press(0,'dodge'):this.release(0,'dodge')}},
  poll(){const k=this.keys,ax=M=>[(k[M.r]?1:0)-(k[M.l]?1:0),(k[M.d]?1:0)-(k[M.u]?1:0)];const a=ax(this.A),b=ax(this.B),p0=this.pads[0],p1=this.pads[1];
    if(this.coop){p0.mx=a[0];p0.my=a[1];p1.mx=b[0];p1.my=b[1]}else{p0.mx=clamp(a[0]+b[0],-1,1);p0.my=clamp(a[1]+b[1],-1,1)}
    if(this.tj.id!==-1){p0.mx=this.tj.mx;p0.my=this.tj.my}},
  tick(){for(const p of this.pads)for(const b in p.buf)if(p.buf[b]>0)p.buf[b]--},
  take(p,b){if(p.buf[b]>0){p.buf[b]=0;return true}return false},
  clear(){this.keys={};this.tj.id=-1;this.tj.mx=this.tj.my=0;for(const p of this.pads){p.mx=p.my=0;p.down={};p.buf={}}if(typeof UI!=='undefined'&&UI.touchReset)UI.touchReset()},
};
addEventListener('keydown',e=>{if(e.repeat){if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();return}AU.init();
  if(typeof G!=='undefined'&&G.state==='play'){if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='Escape'||e.code==='Enter'){UI.pause();return}}
  else if(e.code==='Escape'&&typeof UI!=='undefined'){UI.back();return}
  IN.key(e.code,true)});
addEventListener('keyup',e=>IN.key(e.code,false));
addEventListener('blur',()=>IN.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden){IN.clear();if(typeof G!=='undefined'&&G.state==='play')UI.pause()}});

/* ===== enemy roster, stage scripts, level builder ===== */
const LVH=20,GRAV=.3;
const ENEMY={
 slime:{n:'Slime',art:'slime',hp:20,dmg:6,exp:5,gold:2,w:12,h:9,spd:.5,ai:'hop',snd:'slime',touch:1},
 goblin:{n:'Goblin',art:'goblin',hp:28,dmg:8,exp:9,gold:4,w:9,h:15,spd:1.2,range:16,atk:[{a:'atk',hit:12,dur:30,box:[0,-14,20,12],lunge:2,cd:45}],snd:'goblin'},
 skeleton:{n:'Skeleton Warrior',art:'skeleton',hp:46,dmg:11,exp:14,gold:6,w:9,h:19,spd:.75,range:18,block:.3,atk:[{a:'atk',hit:18,dur:39,box:[0,-22,24,22],lunge:1.2,cd:60}],snd:'bones'},
 archer:{n:'Skeleton Archer',art:'archer',hp:30,dmg:9,exp:13,gold:6,w:9,h:19,spd:.7,ai:'ranged',keep:[60,130],atk:[{a:'atk',hit:27,dur:42,proj:'arrow',cd:100}],snd:'bones'},
 orc:{n:'Orc',art:'orc',hp:90,dmg:17,exp:24,gold:10,w:13,h:24,spd:.55,range:22,armor:1,atk:[{a:'atk',hit:27,dur:54,box:[0,-28,30,28],lunge:1,cd:70,knock:1,shake:3}],snd:'orc'},
 knight:{n:'Dark Knight',art:'knight',hp:105,dmg:16,exp:30,gold:14,w:10,h:21,spd:.8,range:20,block:.45,atk:[{a:'atk',hit:18,dur:39,box:[0,-24,26,24],lunge:1.5,cd:55},{a:'atk2',hit:18,dur:45,box:[0,-16,34,12],lunge:4,cd:80,rng:[30,70],knock:1}],snd:'clang'},
 spider:{n:'Giant Spider',art:'spider',hp:38,dmg:10,exp:14,gold:6,w:16,h:10,spd:.9,ai:'spider',snd:'hiss',touch:1,atk:[{a:'atk',hit:18,dur:36,box:[0,-12,20,12],cd:50},{a:'atk2',hit:24,dur:36,proj:'web',cd:140}]},
 bat:{n:'Bat',art:'bat',hp:14,dmg:7,exp:6,gold:2,w:10,h:8,spd:1.2,ai:'bat',fly:1,snd:'bat',touch:1},
 demon:{n:'Fire Demon',art:'demon',hp:58,dmg:14,exp:22,gold:10,w:10,h:20,spd:.7,ai:'ranged',hover:1,keep:[50,120],atk:[{a:'atk',hit:21,dur:39,proj:'fireball',cd:95}],snd:'demon',elem:'fire'},
 icemon:{n:'Ice Monster',art:'icemon',hp:120,dmg:17,exp:30,gold:12,w:14,h:24,spd:.5,range:22,armor:1,atk:[{a:'atk',hit:27,dur:54,box:[0,-28,28,28],cd:70,knock:1,shake:3},{a:'atk2',hit:27,dur:48,zone:'ice',cd:130,rng:[40,150]}],snd:'chime'},
 assassin:{n:'Shadow Assassin',art:'assassin',hp:52,dmg:14,exp:26,gold:12,w:9,h:20,spd:1.5,range:18,ai:'assassin',atk:[{a:'atk',hit:9,dur:30,box:[0,-22,24,22],lunge:2,cd:40},{a:'atk2',hit:12,dur:36,box:[0,-16,32,12],lunge:4.5,cd:70,rng:[28,70]}],snd:'vanish'},
 guard:{n:'Dragon Guard',art:'guard',hp:98,dmg:16,exp:30,gold:14,w:10,h:21,spd:.8,range:26,block:.35,atk:[{a:'atk',hit:18,dur:36,box:[0,-18,32,10],lunge:2,cd:55},{a:'atk2',hit:24,dur:42,proj:'fireball',cd:110,rng:[50,150]}],snd:'growl'},
 kingslime:{n:'King Slime',art:'kingslime',hp:260,dmg:10,exp:60,gold:40,w:28,h:22,spd:.5,ai:'hop',snd:'slime',touch:1,mini:1,armor:1,quake:1,split:'slime'},
 elderbat:{n:'Elder Bat',art:'elderbat',hp:300,dmg:11,exp:80,gold:50,w:20,h:16,spd:1.4,ai:'bat',fly:1,snd:'bat',touch:1,mini:1,armor:1,split:'bat',shoot:'bolt'},
 orcchief:{n:'Orc Chieftain',base:'orc',hp:420,dmg:20,exp:110,gold:70,mini:1,elite:'#ffb040',quake:1,cdm:.55},
 icewarden:{n:'Ice Warden',base:'icemon',hp:520,dmg:20,exp:140,gold:90,mini:1,elite:'#9af6ff',quake:1,cdm:.5},
 shadowmaster:{n:'Shadow Master',base:'assassin',hp:480,dmg:18,exp:170,gold:110,mini:1,elite:'#c58cff',cdm:.5,armor:1},
 guardcaptain:{n:'Dragon Guard Captain',base:'guard',hp:640,dmg:20,exp:200,gold:140,mini:1,elite:'#ff5040',cdm:.5,armor:1},
 grukk:{n:'Grukk the Goblin Warlord',art:'grukk',boss:1,hp:620,dmg:16,exp:160,gold:120,w:22,h:40,spd:.7,snd:'orc'},
 arachne:{n:'Arachne, Brood Mother',art:'arachne',boss:1,hp:820,dmg:17,exp:240,gold:160,w:50,h:30,spd:.8,snd:'hiss'},
 ignis:{n:'Ignis, Lord of Cinders',art:'ignis',boss:1,hp:1000,dmg:19,exp:320,gold:200,w:22,h:40,spd:.9,hover:1,elem:'fire',snd:'demon'},
 glacius:{n:'Glacius the Frostbound',art:'glacius',boss:1,hp:1300,dmg:21,exp:420,gold:240,w:26,h:44,spd:.6,snd:'chime'},
 malgrim:{n:'Malgrim, the Hollow King',art:'malgrim',boss:1,hp:1500,dmg:22,exp:520,gold:300,w:20,h:42,spd:1,block:.35,snd:'clang'},
 aurelia:{n:'Aurelia, the Last Silver Dragon',boss:1,dragon:1,pal:'silver',phases:3,hp:2800,dmg:26,exp:1200,gold:800,w:88,h:48},
 dravok:{n:'Dravok the Ancient Dragon',boss:1,dragon:1,pal:'red',phases:4,hp:5200,dmg:34,exp:3000,gold:1600,w:88,h:48},
};
for(const k in ENEMY){const c=ENEMY[k];if(c.base)ENEMY[k]=Object.assign({},ENEMY[c.base],c)}
const STAGES=[
 {name:'Greenwood Forest',mini:'kingslime',boss:'grukk',music:'forest',line:'Smoke on the horizon. The road to Emberfall runs through goblin country.'},
 {name:'Forgotten Cave',mini:'elderbat',boss:'arachne',music:'cave',line:'The old mine is the only way under the ridge. Nothing in it is asleep.'},
 {name:'Burning Village',mini:'orcchief',boss:'ignis',music:'village',line:'Emberfall is still burning. Dravok left his servants to finish it.'},
 {name:'Frozen Mountain',mini:'icewarden',boss:'glacius',music:'frozen',line:'The dragon flew north over the pass. The cold has teeth of its own.'},
 {name:'Dark Castle',mini:'shadowmaster',boss:'malgrim',music:'castle',line:'King Malgrim swore himself to the dragon. His hall guards the lair.'},
 {name:'Dragon’s Lair',mini:'guardcaptain',boss:'aurelia',music:'lair',line:'Heat, ash, and the sound of something vast breathing.'},
 {name:'Crimson Rift',mini:'shadowmaster',boss:'dravok',music:'lair',line:'Below the temple, the Order kept its real weapon chained. The chain is broken.',art:5},
 /* extra modes (not part of the story): wave survival and a boss gauntlet */
 {name:'Ash Arena',mode:'survival',boss:'grukk',music:'village',line:'Hold the arena. Every wave is heavier than the last.',art:2,pool:['slime','goblin','bat','spider','skeleton','archer','orc','demon','knight','icemon','assassin','guard'],minis:['kingslime','elderbat','orcchief','icewarden','shadowmaster','guardcaptain']},
 {name:'Boss Rush',mode:'rush',boss:'dravok',music:'castle',line:'Six bosses. No checkpoints. One life bar.',art:4},
 {name:'Duel Arena',mode:'duel',boss:'grukk',music:'boss',line:'SAM against SYA. First to fall loses.',art:4}];
class LB{
  constructor(a){this.a=a;this.w=420;this.h=LVH;this.t=new Uint8Array(this.w*this.h);this.x=0;this.g=14;this.sx=0;this.o={en:[],chests:[],props:[],cps:[],arenas:[],traps:[],torches:[],deco:[],signs:[]};this.rng=mulberry(a*991+5)}
  set(x,y,v){if(x>=0&&x<this.w&&y>=0&&y<this.h)this.t[y*this.w+x]=v}
  col(x,g){for(let y=g;y<this.h;y++)this.set(x,y,1)}
  flat(n){this.sx=this.x;for(let i=0;i<n;i++)this.col(this.x++,this.g);return this}
  up(d){this.g-=d;return this}
  down(d){this.g+=d;return this}
  gap(n,k){this.sx=this.x;for(let i=0;i<n;i++){const x=this.x++;if(k==='spike'){this.col(x,this.g+2);this.set(x,this.g+1,4)}else for(let y=this.g+1;y<this.h;y++)this.set(x,y,5)}return this}
  plat(dx,dy,n){for(let i=0;i<n;i++)this.set(this.sx+dx+i,this.g-dy,2);return this}
  ladder(dx,n){for(let j=1;j<=n;j++)this.set(this.sx+dx,this.g-j,j===n?7:3);return this}
  spikes(dx,n){for(let i=0;i<n;i++)this.set(this.sx+dx+i,this.g-1,4);return this}
  px(dx){return(this.sx+dx)*16+8}
  py(dy){return(this.g-(dy||0))*16}
  e(type,dx,dy,o){this.o.en.push({type,x:this.px(dx),y:this.py(dy),o});return this}
  chest(kind,dx,loot,dy){this.o.chests.push({kind,x:this.px(dx),y:this.py(dy),loot});return this}
  crate(dx,dy){this.o.props.push({k:'crate',x:this.px(dx),y:this.py(dy)});return this}
  pot(dx,dy){this.o.props.push({k:'pot',x:this.px(dx),y:this.py(dy)});return this}
  cp(dx){this.o.cps.push({x:this.px(dx),y:this.py()});return this}
  sign(dx){this.o.signs.push({x:this.px(dx),y:this.py()});return this}
  torch(dx){this.o.torches.push({x:this.px(dx),y:this.py()});return this}
  trap(k,dx,dy,o){if(k==='drop'){this.set(this.sx+dx,this.g-dy-1,1);this.set(this.sx+dx+1,this.g-dy-1,1)}this.o.traps.push(Object.assign({k,x:this.px(dx)+(k==='drop'?8:0),y:this.py(dy),t:Math.floor(this.rng()*150)},o));return this}
  secret(dx,loot,id){const x0=this.sx+dx;for(let i=0;i<6;i++)for(let j=1;j<=3;j++)this.set(x0+i,this.g-j,1);for(let i=1;i<5;i++)for(let j=1;j<=2;j++)this.set(x0+i,this.g-j,0);this.set(x0,this.g-1,6);this.set(x0,this.g-2,6);this.o.chests.push({kind:'legend',x:(x0+3)*16+8,y:this.g*16,loot,secret:id});return this}
  arena(n,kind,key){this.flat(n);this.o.arenas.push({x0:this.sx*16,x1:this.x*16,g:this.g*16,kind,key});return this}
  done(){const w=this.x,h=this.h,t=new Uint8Array(w*h),T=(STAGES[this.a]&&STAGES[this.a].theme)||THEME[ART(this.a)],r=this.rng;for(let y=0;y<h;y++)for(let x=0;x<w;x++)t[y*w+x]=this.t[y*this.w+x];
    const sol=(x,y)=>x<0||x>=w||y>=h?1:y<0?0:(t[y*w+x]===1||t[y*w+x]===6);const mask=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(t[y*w+x]===1)mask[y*w+x]=(sol(x,y-1)?0:1)|(sol(x+1,y)?0:2)|(sol(x,y+1)?0:4)|(sol(x-1,y)?0:8);
    const inA=x=>this.o.arenas.some(A=>x*16>=A.x0&&x*16<A.x1);
    for(let x=2;x<w-1;x++)for(let y=1;y<h;y++){if(t[y*w+x]===1&&t[(y-1)*w+x]===0){if(r()<(this.a===0?.5:.38))this.o.deco.push({k:T.deco[Math.floor(r()*T.deco.length)],x:x*16+2+Math.floor(r()*8),y:y*16,f:Math.floor(r()*3)});
        if((T.dark>.3||this.a===2)&&x%11===5&&y>=10&&!this.o.cps.some(c=>Math.abs(c.x-x*16)<24))this.o.torches.push({x:x*16+8,y:y*16});break}if(t[y*w+x]!==0)break}
    return Object.assign(this.o,{i:this.a,w,h,t,mask,theme:T})}
}
const SCRIPT=[
 b=>b.flat(14).sign(4).pot(9).crate(11).flat(14).e('slime',5).e('slime',10).up(1).flat(9).e('goblin',5).pot(2).up(1).flat(10).chest('wood',3,{gold:30}).e('slime',7)
  .gap(3,'water').flat(14).plat(4,3,4).e('goblin',5).e('goblin',10).crate(6,3).down(1).flat(10).spikes(4,2).e('slime',8).gap(5,'water').plat(1,1,3)
  .flat(16).e('goblin',4).e('bat',8,4).ladder(11,5).plat(12,5,4).chest('gold',14,{gold:60,potion:1},5).flat(6).cp(3).arena(28,'mini','kingslime')
  .flat(12).pot(3).pot(5).e('goblin',9).up(2).flat(8).e('goblin',4).e('slime',6).gap(3,'spike').flat(14).secret(7,{gold:150},0).e('goblin',3)
  .down(1).flat(12).e('goblin',3).e('goblin',6).e('bat',9,4).spikes(10,2).gap(4,'water').flat(10).e('slime',3).e('slime',5).e('goblin',8).chest('wood',1,{potion:1}).flat(6).cp(3).arena(30,'boss','grukk').flat(8),
 b=>b.flat(12).sign(4).flat(12).e('bat',5,4).e('bat',9,5).pot(3).down(1).flat(10).e('spider',6).trap('drop',3,6).trap('drop',7,6).gap(3,'spike').flat(12).e('skeleton',6).e('bat',9,4).crate(2)
  .up(2).flat(8).chest('wood',4,{gold:40}).e('spider',6).gap(4,'water').plat(1,0,2).flat(14).e('skeleton',4).e('skeleton',9).trap('drop',5,7).ladder(12,5).plat(8,5,4).chest('gold',9,{gold:70,potion:1},5)
  .down(2).flat(10).spikes(3,2).e('spider',7).e('bat',5,5).flat(6).cp(3).arena(28,'mini','elderbat').flat(12).e('skeleton',5).e('spider',9).pot(2).up(1).flat(14).secret(7,{item:'storm'},1).e('bat',3,4)
  .gap(3,'water').flat(12).e('skeleton',3).e('skeleton',7).e('spider',10).trap('drop',5,6).up(1).flat(8).e('bat',3,4).e('bat',6,5).chest('wood',5,{potion:1}).flat(6).cp(3).arena(30,'boss','arachne').flat(8),
 b=>b.flat(12).sign(4).crate(8).crate(9).flat(14).e('goblin',4).e('goblin',7).e('archer',11).up(1).flat(10).trap('jet',3).trap('jet',6).e('orc',8).gap(3,'water')
  .flat(14).e('demon',6,3).e('goblin',9).plat(3,3,4).e('archer',5,3).down(1).flat(11).trap('jet',2).trap('jet',5).trap('jet',8).chest('wood',10,{gold:50}).gap(4,'water').plat(1,1,2)
  .flat(12).e('orc',5).e('archer',10).pot(2).up(2).flat(10).e('demon',4,3).e('goblin',7).ladder(9,5).plat(5,5,4).chest('gold',6,{gold:90,potion:1},5).flat(6).cp(3).arena(28,'mini','orcchief')
  .flat(14).secret(7,{item:'ember'},2).e('goblin',3).down(1).flat(12).e('demon',4,3).e('orc',8).trap('jet',10).gap(3,'water').flat(12).e('archer',4).e('archer',9).e('goblin',6).trap('jet',2)
  .up(1).flat(8).e('orc',4).chest('wood',6,{potion:1}).flat(6).cp(3).arena(30,'boss','ignis').flat(8),
 b=>b.flat(12).sign(4).pot(8).flat(14).e('skeleton',5).e('archer',11).up(1).flat(10).e('icemon',6).trap('drop',3,6).trap('drop',8,6).gap(3,'water').flat(12).e('bat',4,4).e('bat',8,5).e('skeleton',9).crate(2)
  .up(2).flat(10).chest('wood',3,{gold:60}).e('archer',7).gap(5,'water').plat(1,1,3).flat(14).e('icemon',5).e('skeleton',10).ladder(12,5).plat(8,5,4).chest('gold',9,{gold:110,potion:1},5).trap('drop',3,7)
  .down(2).flat(10).spikes(4,2).e('archer',8).flat(6).cp(3).arena(28,'mini','icewarden').flat(14).secret(7,{item:'frost'},3).e('bat',3,4).down(1).flat(12).e('icemon',4).e('archer',9).trap('drop',6,6)
  .gap(4,'water').plat(1,0,2).flat(12).e('skeleton',3).e('skeleton',6).e('icemon',9).up(1).flat(8).e('archer',5).chest('wood',2,{potion:2}).flat(6).cp(3).arena(30,'boss','glacius').flat(8),
 b=>b.flat(12).sign(4).flat(14).e('knight',6).e('archer',11).up(1).flat(10).trap('arrow',9,1,{dir:-1}).e('assassin',5).gap(3,'spike').flat(14).e('knight',4).e('knight',10).plat(4,3,4).e('archer',6,3)
  .down(1).flat(10).spikes(3,2).spikes(7,2).trap('arrow',9,1,{dir:-1}).gap(4,'water').plat(1,1,2).flat(12).e('assassin',4).e('assassin',8).crate(2).pot(10)
  .up(2).flat(10).e('archer',6).e('knight',3).ladder(9,5).plat(5,5,4).chest('gold',6,{gold:140,potion:1},5).flat(6).cp(3).arena(28,'mini','shadowmaster').flat(14).secret(7,{item:'blood'},4).e('assassin',3)
  .down(1).flat(12).e('knight',4).e('knight',8).trap('arrow',11,1,{dir:-1}).gap(3,'spike').flat(12).e('assassin',3).e('archer',6).e('archer',10).up(1).flat(8).e('knight',4).chest('wood',6,{potion:2}).flat(6).cp(3).arena(30,'boss','malgrim').flat(8),
 b=>b.flat(12).sign(4).flat(14).e('guard',6).e('demon',10,3).up(1).flat(10).trap('jet',3).trap('jet',6).e('knight',8).gap(3,'water').flat(14).e('guard',4).e('guard',10).plat(4,3,4).e('demon',6,6)
  .down(1).flat(10).trap('jet',2).trap('jet',5).trap('jet',8).gap(5,'water').plat(1,1,3).flat(12).e('knight',4).e('demon',8,3).pot(2).pot(10).up(2).flat(10).e('guard',6).ladder(9,5).plat(5,5,4).chest('gold',6,{gold:200,potion:2},5)
  .flat(6).cp(3).arena(28,'mini','guardcaptain').flat(14).secret(7,{item:'scale'},5).e('demon',3,3).down(1).flat(12).e('guard',4).e('knight',8).trap('jet',10).gap(4,'water').plat(1,0,2)
  .flat(10).e('guard',3).e('demon',6,3).chest('wood',8,{potion:2}).flat(6).cp(3).arena(38,'boss','aurelia').plat(5,3,4).plat(16,3,4).flat(6),
 /* Crimson Rift: the Order's vault under the temple. Longer, meaner, no mercy before the gate */
 b=>b.flat(12).sign(3).torch(6).flat(10).e('knight',4).e('assassin',9).crate(12,2).up(1).flat(10).e('demon',3,3).e('archer',8).spikes(4,2).gap(4,'lava').flat(12).plat(3,3,5).e('orc',6).e('knight',10).chest('wood',11,{potion:2}).down(1)
  .flat(12).e('guard',2).e('assassin',6).e('demon',9,3).gap(5,'lava').plat(1,1,4).flat(12).cp(2).arena(30,'mini','shadowmaster').flat(10).e('knight',3).e('orc',7).chest('gold',9,{gold:200}).flat(8).cp(3).arena(44,'boss','dravok').plat(6,3,4).plat(18,3,4).plat(30,3,4).flat(6),
 /* Ash Arena: one wide pit, waves spawn from both edges */
 b=>b.flat(8).cp(3).torch(2).torch(6).arena(42,'wave','survival').torch(2).torch(38).flat(8),
 /* Boss Rush: bosses back to back, a short walk between them, no checkpoints */
 b=>b.flat(10).cp(3).arena(30,'rush','grukk').flat(8).arena(30,'rush','arachne').flat(8).arena(30,'rush','ignis').flat(8).arena(30,'rush','glacius').flat(8).arena(30,'rush','malgrim').flat(8).arena(44,'boss','dravok').plat(6,3,4).plat(18,3,4).plat(30,3,4).flat(8),
 /* Duel: one flat pit with two ledges, locked the moment both fighters are inside */
 b=>b.flat(6).cp(3).arena(34,'duel','duel').plat(4,3,4).plat(26,3,4).flat(6)];
const ART=i=>STAGES[i]&&STAGES[i].art!=null?STAGES[i].art:i;const MODE=i=>STAGES[i]&&STAGES[i].mode||null;const TIER=i=>STAGES[i]&&STAGES[i].tier!=null?STAGES[i].tier:i;
function buildLevel(i){const b=new LB(i);SCRIPT[i](b);return b.done()}

/* ===== game state, physics, particles, projectiles, hazards, pickups ===== */
const CV=document.getElementById('game'),CX=(()=>{let x=null;try{x=CV.getContext('2d',{alpha:false})}catch(e){}if(!x)x=CV.getContext('2d');x.imageSmoothingEnabled=false;return x})();
const G={state:'boot',VW:320,VH:180,cam:{x:0,y:0},time:0,players:[],enemies:[],shots:[],zones:[],parts:[],fx:[],nums:[],picks:[],props:[],chests:[],wx:[],hitStop:0,shake:0,flash:0,dim:0,freeze:0,lock:null,boss:null,combo:{n:0,t:0},stats:{},pcap:220,pq:.8,coop:false,winT:0,overT:0,twin:0,twinT:0,banner:null,hpMul:1,slow:0,god:false,cheat:1};
const HSHEET={},HKEY={},ESHEET2=ESHEET;
const SOLID=t=>t===1||t===6;
const PC={fire:['#fff6c0','#ffd060','#ff8a30','#d83a18','#5a1a14'],spark:['#ffffff','#fff0a0','#ffb040'],dust:['#d8cdb8','#a89c88','#7a705e'],ice:['#ffffff','#c8f0ff','#6ab8e8'],dark:['#ffd0e0','#c58cff','#6a3ac8'],blue:['#ffffff','#8ad4ff','#3a78d8'],green:['#e0ffb0','#8ae04a','#3a8a2a'],red:['#ffffff','#ffb0b0','#e8455a'],smoke:['#6a6068','#4a4048','#2a2228'],gold:['#ffffff','#ffe27a','#e89a2a'],wood:['#c89058','#9a6a3e','#6a4426'],stone:['#a0a0b4','#6a6a7a','#3e3e4c'],heal:['#ffffff','#b0ffc0','#4ad870']};
const ARCPAL={sam:'red',sya:'dark',shadow:'dark',fire:'fire',ice:'ice',gold:'gold',dark:'dark',enemy:'spark'};
function tileAt(tx,ty){const L=G.lvl;if(tx<0||tx>=L.w)return 1;if(ty<0||ty>=L.h)return 0;return L.t[ty*L.w+tx]}
function moveEnt(e){const hw=e.w/2;e.hitWall=0;
  if(e.vx){let nx=e.x+e.vx;const ex=e.vx>0?nx+hw:nx-hw,tx=Math.floor(ex/16),y0=Math.floor((e.y-e.h+1)/16),y1=Math.floor((e.y-1)/16);
    for(let ty=y0;ty<=y1;ty++)if(SOLID(tileAt(tx,ty))){nx=e.vx>0?tx*16-hw-.01:(tx+1)*16+hw+.01;e.vx=0;e.hitWall=1;break}e.x=nx}
  const py=e.y;let ny=e.y+e.vy;e.onGround=false;const x0=Math.floor((e.x-hw+.5)/16),x1=Math.floor((e.x+hw-.5)/16);
  if(e.vy>=0){const ty=Math.floor(ny/16);for(let tx=x0;tx<=x1;tx++){const t=tileAt(tx,ty);if(SOLID(t)||((t===2||t===7)&&py<=ty*16+.01&&!(e.dropT>0))){ny=ty*16;e.vy=0;e.onGround=true;e.gt=t;if(SOLID(t))break}}}
  else{const ty=Math.floor((ny-e.h)/16);for(let tx=x0;tx<=x1;tx++)if(SOLID(tileAt(tx,ty))){ny=(ty+1)*16+e.h+.01;e.vy=0;break}}
  e.y=ny}
function clampArena(e){const L=G.lock,a=L?L.x0+7:7,b=L?L.x1-7:G.lvl.w*16-7;if(e.x<a){e.x=a;if(e.vx<0)e.vx=0;e.hitWall=1}if(e.x>b){e.x=b;if(e.vx>0)e.vx=0;e.hitWall=1}}
function groundBelow(x,y){const tx=Math.floor(x/16);for(let ty=Math.floor(y/16);ty<G.lvl.h;ty++){const t=tileAt(tx,ty);if(SOLID(t)||t===2||t===7)return ty*16}return null}
const ovl=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
const circRect=(x,y,r,b)=>{const cx=clamp(x,b[0],b[0]+b[2]),cy=clamp(y,b[1],b[1]+b[3]);return(x-cx)*(x-cx)+(y-cy)*(y-cy)<=r*r};
const PPOOL=[];
function pt(x,y,vx,vy,l,c,s,g,add){const P=G.parts;if(P.length>=G.pcap)return;const o=PPOOL.pop()||{};o.x=x;o.y=y;o.vx=vx;o.vy=vy;o.l=l;o.m=l;o.c=c;o.s=s||1;o.g=g||0;o.add=add;P.push(o)}
function sparks(x,y,n,pal,sp){n=Math.ceil(n*G.pq);for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(.5,sp||2.6);pt(x,y,Math.cos(a)*v,Math.sin(a)*v-.6,rndi(8,18),PC[pal]||PC.spark,chance(.3)?2:1,.12,1)}}
function dust(x,y,n){n=Math.ceil((n||3)*G.pq);for(let i=0;i<n;i++)pt(x+rnd(-4,4),y-1,rnd(-.8,.8),rnd(-.7,-.1),rndi(12,24),PC.dust,chance(.5)?2:1,-.01)}
function fireP(x,y,n,pal,sp){n=Math.ceil(n*G.pq);for(let i=0;i<n;i++)pt(x+rnd(-3,3),y,rnd(-.4,.4)*(sp||1),rnd(-1.6,-.5)*(sp||1),rndi(12,26),PC[pal||'fire'],chance(.4)?2:1,-.02,1)}
function fxAdd(o){o.t=0;G.fx.push(o);return o}
function ring(x,y,set){fxAdd({k:'ring',set:set||'white',x,y})}
function label(s,x,y,col,sc){fxAdd({k:'txt',s,x,y,col:col||'#fff',sc:sc||1})}
function quake(x,y,s){G.shake=Math.max(G.shake,s);dust(x,y,8);AU.sfx('stomp')}
function num(x,y,v,col,sc){if(!SAVE.set.num&&typeof v==='number')return;x+=rnd(-4,4);
  /* fresh numbers at the same spot step up instead of printing over each other */
  for(let i=G.nums.length-1,k=0;i>=0&&k<6;i--,k++){const n=G.nums[i],h=(n.sc>1?14:8);if(n.t<14&&Math.abs(n.x-x)<16&&Math.abs(n.y-y)<h)y=n.y-h}
  G.nums.push({x,y,v:String(v),col:col||'#fff',sc:sc||1,t:0,vx:rnd(-.3,.3)})}
function shoot(kind,x,y,p,sp,dmg,o){const dx=p.x-x,dy=(p.y-p.h*.5)-y,d=Math.hypot(dx,dy)||1;const s=Object.assign({kind,x,y,vx:dx/d*sp,vy:dy/d*sp,dmg,from:'e',life:220,r:4,g:0,t:0},o);G.shots.push(s);return s}
function shock(x,y,dir,dmg){G.shots.push({kind:'shock',x,y:y-6,vx:dir*2.8,vy:0,dmg,from:'e',life:110,r:7,g:0,ground:1,knock:1,t:0,pierce:1})}
function zone(x,y,w,h,dmg,kind,tele,life,o){G.zones.push(Object.assign({x,y,w,h,dmg,kind,tele,tele0:tele,life,t:0},o))}
function spawnEnemy(type,x,y,o){const c=ENEMY[type];let e;if(c.dragon)e=new Dragon(type,x,y,o);else if(c.boss)e=new Boss(type,x,y,o);else e=new Enemy(type,x,y,o);if(G.lock)e.inArena=true;G.enemies.push(e);return e}
function dropLoot(x,y,gold,extra){let n=Math.min(12,Math.max(1,Math.round(gold/3))),v=Math.max(1,Math.round(gold/n));for(let i=0;i<n;i++)G.picks.push({k:'coin',x,y:y-6,vx:rnd(-1.6,1.6),vy:rnd(-3.6,-1.6),t:0,v});if(extra)G.picks.push({k:extra,x,y:y-6,vx:rnd(-.8,.8),vy:-3,t:0})}
function gainExp(n){SAVE.exp+=n;G.stats.exp+=n;while(SAVE.exp>=expNeed(SAVE.lvl)){SAVE.exp-=expNeed(SAVE.lvl);SAVE.lvl++;SAVE.sp++;for(const p of G.players){p.refresh();if(p.alive){p.hp=p.s.maxHp;p.mp=p.s.maxMp;label('LEVEL UP!',p.x,p.y-40,'#ffe27a',2);ring(p.x,p.y-12,'white')}}AU.sfx('levelup');UI.note('level',{t:t('n.level'),s:t('n.level.s',{n:SAVE.lvl})});if(SAVE.lvl>=5)unlockAch('lvl5');if(SAVE.lvl>=10)unlockAch('lvl10')}}
function addCombo(){const c=G.combo;c.n++;c.t=130;c.pop=6;if(c.n>G.stats.combo)G.stats.combo=c.n;if(c.n>SAVE.stats.maxCombo)SAVE.stats.maxCombo=c.n;if(c.n===20)unlockAch('combo20');if(c.n===50)unlockAch('combo50')}
function giveItem(id){if(SWORDS[id]){if(!SAVE.swords.includes(id))SAVE.swords.push(id)}else if(ARMORS[id]){if(!SAVE.armors.includes(id))SAVE.armors.push(id)}const it=SWORDS[id]||ARMORS[id];UI.note(it.leg?'legend':'item',{t:t(it.leg?'n.legend':'n.item'),s:SWORDS[id]?NM.sword(id):NM.armor(id),ic:SWORDS[id]?'sword:'+id:'armor:'+id});if(it.leg)unlockAch('legend');AU.sfx('levelup');saveGame()}
function openChest(c,p){if(c.open)return;c.open=true;AU.sfx('chest');sparks(c.x,c.y-8,14,'gold');ring(c.x,c.y-8,'white');const l=c.loot||{};if(l.gold)dropLoot(c.x,c.y-6,l.gold);if(l.potion){SAVE.potions+=l.potion;label('+'+l.potion+' POTION',c.x,c.y-22,'#ff8a9a')}if(l.item)giveItem(l.item);
  SAVE.stats.chests++;if(SAVE.stats.chests>=10)unlockAch('chest10');if(c.secret!==undefined){SAVE.stats.secrets[c.secret]=1;const n=Object.keys(SAVE.stats.secrets).length;UI.toast('Hidden room','Secrets found: '+n+' of 6');if(n>=3)unlockAch('secret3');if(n>=6)unlockAch('secret6')}}
function breakProp(p){if(p.dead)return;p.dead=true;AU.sfx('break');sparks(p.x,p.y-6,10,p.k==='pot'?'stone':'wood',2);dropLoot(p.x,p.y,rndi(2,6),chance(.18)?'heart':null)}
function breakTile(tx,ty){G.lvl.t[ty*G.lvl.w+tx]=0;AU.sfx('break');sparks(tx*16+8,ty*16+8,14,'stone',2.4);G.shake=Math.max(G.shake,3)}
function updShots(){const S=G.shots;for(let i=S.length-1;i>=0;i--){const s=S[i];s.x+=s.vx;s.y+=s.vy;s.vy+=s.g||0;s.life--;s.t++;let dead=s.life<=0;
    if(s.kind==='fireball'||s.kind==='firewall'){if(s.t%2===0)fireP(s.x,s.y-(s.kind==='firewall'?rnd(0,s.h):0),1)}else if(s.kind==='shock'){if(s.t%2===0)pt(s.x,s.y+6,rnd(-.3,.3),rnd(-1.8,-.6),12,PC.dust,2)}else if(s.kind==='wave'&&s.t%2===0)pt(s.x,s.y+rnd(-10,10),-s.vx*.2,0,10,PC[ARCPAL[s.set]||'blue'],1,0,1);
    if(!s.ghost){const tl=tileAt(Math.floor(s.x/16),Math.floor(s.y/16));if(SOLID(tl))dead=true}
    if(s.ground){const t2=tileAt(Math.floor(s.x/16),Math.floor((s.y+10)/16));if(!SOLID(t2)&&t2!==2)dead=true}
    if(s.from==='e'){const b0=s.h?[s.x-s.r,s.y-s.h,s.r*2,s.h]:null;for(const p of G.players){if(!p.alive||(s.hs&&s.hs.has(p)))continue;const b=p.box();if(b0?ovl(b0,b):circRect(s.x,s.y,s.r,b)){const r=p.hurt(s.dmg,Math.sign(s.vx||1)*(s.knock?3.5:2),s.knock?-3:-1.5,{x:s.x-s.vx*4},{proj:1,slow:s.slow,knock:s.knock,elem:s.kind==='fireball'||s.kind==='firewall'?'fire':0});if(r){if(s.pierce)(s.hs=s.hs||new Set()).add(p);else dead=true}}}}
    else if(s.from==='p'){for(const e of G.enemies){if(e.st==='dead'||e.gone||s.hs.has(e))continue;const bs=e.boxes?e.boxes():[{b:e.box(),m:1}];for(const B of bs)if(circRect(s.x,s.y,s.r,B.b)){s.hs.add(e);s.src.dealHit(e,s.a,B,[s.x,s.y],Math.sign(s.vx));if(!s.pierce)dead=true;break}}
      for(const p of G.props)if(!p.dead&&circRect(s.x,s.y,s.r,[p.x-6,p.y-12,12,12]))breakProp(p)}
    if(dead){if(s.kind==='fireball'){ring(s.x,s.y,'fire');AU.sfx('fire');if(s.zone)zone(s.x,groundBelow(s.x,s.y-8)||s.y,s.zone.w,s.zone.h,s.dmg*.6,'fire',0,s.zone.life)}else if(s.kind==='icicle'||s.kind==='shard'){sparks(s.x,s.y,6,'ice');AU.sfx('ice')}else if(s.kind==='rock')dust(s.x,s.y,5);else if(s.kind==='web'||s.kind==='venom')sparks(s.x,s.y,4,'green',1.2);S.splice(i,1)}}}
function updZones(){const Z=G.zones;for(let i=Z.length-1;i>=0;i--){const z=Z[i];if(z.tele>0){z.tele--;if(z.tele===0){AU.sfx(z.kind==='ice'?'ice':z.kind==='venom'?'hiss':z.kind==='dark'?'bolt':'fire');if(z.kind==='pillar'||z.kind==='dark')G.shake=Math.max(G.shake,3)}continue}
    z.life--;z.t++;const pal=z.kind==='ice'?'ice':z.kind==='venom'?'green':z.kind==='dark'?'dark':'fire';
    if(z.kind==='ice'){if(z.t===1)sparks(z.x,z.y-8,8,'ice')}else if(G.time%2===0)fireP(z.x+rnd(-z.w/2,z.w/2),z.y-rnd(0,z.h*.7),z.kind==='pillar'||z.kind==='dark'?3:1,pal,z.kind==='pillar'?1.6:1);
    const b=[z.x-z.w/2,z.y-z.h,z.w,z.h];for(const p of G.players)if(p.alive&&ovl(b,p.box()))p.hurt(z.dmg,(p.x>z.x?1:-1)*2,-3,{x:z.x},{unblock:1,elem:pal==='fire'?'fire':0,slow:z.kind==='ice'||z.kind==='venom'});
    if(z.life<=0)Z.splice(i,1)}}
function updPicks(){const P=G.picks;for(let i=P.length-1;i>=0;i--){const k=P[i];k.t++;k.vy+=.22;k.w=6;k.h=6;let near=null,nd=1e9;for(const p of G.players)if(p.alive){const d=Math.hypot(p.x-k.x,p.y-10-k.y);if(d<nd){nd=d;near=p}}
    if(near&&k.t>18&&nd<46){k.vx+=(near.x-k.x)*.03;k.vy+=(near.y-10-k.y)*.03;k.x+=k.vx;k.y+=k.vy;k.vx*=.85;k.vy*=.85}else{k.vx*=.97;const oy=k.y;moveEnt(k);if(k.onGround){k.vy=0;k.vx*=.7}}
    if(near&&k.t>10&&nd<12){if(k.k==='coin'){addGold(k.v);G.stats.gold+=k.v;AU.sfx('coin');UI.goldNote(k.v)}else if(k.k==='heart'){near.hp=Math.min(near.s.maxHp,near.hp+Math.round(near.s.maxHp*.18*DF().heal));AU.sfx('potion');sparks(near.x,near.y-12,8,'heal',1.5)}else if(k.k==='potion'){SAVE.potions++;AU.sfx('potion');label('+1 POTION',k.x,k.y-10,'#ff8a9a')}P.splice(i,1)}else if(k.t>900||k.y>G.lvl.h*16+40)P.splice(i,1)}}
function updTraps(){const L=G.lvl,dm=10+TIER(L.i)*2;for(const t of L.traps){t.t++;
    if(t.k==='jet'){const c=t.t%170;if(c>80&&c<110&&G.time%4===0)pt(t.x+rnd(-2,2),t.y-2,rnd(-.3,.3),-1,10,PC.fire,1,0,1);if(c===110&&Math.abs(t.x-G.cam.x-G.VW/2)<G.VW)AU.sfx('fire');if(c>=110){fireP(t.x,t.y-rnd(0,40),2,'fire',1.3);const b=[t.x-6,t.y-46,12,46];for(const p of G.players)if(p.alive&&ovl(b,p.box()))p.hurt(dm,(p.x>t.x?1:-1)*2.5,-3,{x:t.x},{unblock:1,elem:'fire'})}}
    else if(t.k==='drop'){if(t.state===2){if(--t.cd<=0)t.state=0}else if(t.state===1){if(--t.cd<=0){t.state=2;t.cd=260;G.shots.push({kind:'icicle',x:t.x,y:t.y+8,vx:0,vy:1,g:.18,dmg:dm,from:'e',life:160,r:4,t:0})}}else for(const p of G.players)if(p.alive&&Math.abs(p.x-t.x)<16&&p.y>t.y&&p.y-t.y<140){t.state=1;t.cd=24;break}}
    else if(t.k==='arrow'){if(t.t%150===0&&Math.abs(t.x-G.cam.x-G.VW/2)<G.VW*.9){G.shots.push({kind:'arrow',x:t.x,y:t.y+5,vx:t.dir*3.2,vy:0,dmg:dm,from:'e',life:120,r:3,t:0});AU.sfx('sw_enemy')}}}}
function updFx(){const P=G.parts;for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.97;if(--p.l<=0){if(PPOOL.length<900)PPOOL.push(p);P[i]=P[P.length-1];P.pop()}}
  const F=G.fx;for(let i=F.length-1;i>=0;i--){const f=F[i];f.t++;const end=f.k==='arc'?8:f.k==='ring'?18:f.k==='ghost'?12:f.k==='pillar'?26:f.k==='bolt'?7:f.k==='txt'?50:20;if(f.k==='txt')f.y-=.4;if(f.t>=end)F.splice(i,1)}
  const N=G.nums;for(let i=N.length-1;i>=0;i--){const n=N[i];n.t++;n.x+=n.vx;n.y-=n.t<8?1.4:.3;if(n.t>40)N.splice(i,1)}}
function updWeather(){const W=G.wx,k=G.lvl?G.lvl.theme.weather:'ember',want=[0,22,46][SAVE.set.q]*(G.VW/320)*(k==='rain'?1.7:1)|0;if(k==='rain'){if(G.ltn>0)G.ltn--;else if(Math.random()<.003){G.ltn=16;setTimeout(()=>(NET.orig.sfx||AU.sfx).call(AU,'thunder'),250+Math.random()*900)}}while(W.length<want)W.push({x:rnd(G.VW),y:rnd(G.VH),s:rnd(.4,1),p:rnd(TAU)});if(W.length>want)W.length=want;
  for(const w of W){w.p+=.05;if(k==='snow'){w.y+=w.s*.7;w.x+=Math.sin(w.p)*.4-.2}else if(k==='ember'){w.y-=w.s*.6;w.x+=Math.sin(w.p)*.5+.15}else if(k==='leaf'){w.y+=w.s*.45;w.x+=Math.sin(w.p)*.7-.3}else if(k==='drip'){w.y+=w.s*3}else if(k==='rain'){w.y+=3.4+w.s*2.4;w.x-=1+w.s*.8}else{w.y+=Math.sin(w.p)*.15;w.x+=w.s*.12}
    if(w.y>G.VH+2){w.y=-2;w.x=rnd(G.VW)}if(w.y<-3){w.y=G.VH+2;w.x=rnd(G.VW)}if(w.x<-3)w.x=G.VW+2;if(w.x>G.VW+3)w.x=-2}}

/* ===== player controller: animation state machine + combat ===== */
const ATK={sam:{
  l1:{a:'atk1',dur:21,act:[3,8],box:[2,-26,32,24],dm:1,kb:[1.4,0],nx:9,lg:1.4,arc:'h',ay:-13},
  l2:{a:'atk2',dur:21,act:[3,8],box:[2,-30,32,28],dm:1,kb:[1.6,0],nx:9,lg:1.4,arc:'h2',ay:-14},
  l3:{a:'atk3',dur:27,act:[6,11],box:[0,-38,32,38],dm:1.3,kb:[2,0],nx:13,lg:1.2,arc:'v',ay:-14},
  l4:{a:'atk4',dur:33,act:[9,15],box:[0,-28,42,26],dm:1.35,kb:[2.2,-.6],nx:15,hs:4,sh:2,lg:2.4,arc:'big',ay:-13},
  l5:{a:'atk5',dur:39,act:[15,21],box:[0,-40,46,40],dm:2.2,kb:[4.8,-3],knock:1,hs:8,sh:4,lg:2.2,arc:'v',ay:-14,quake:1,fin:1},
  heavy:{a:'heavy',dur:45,act:[15,21],box:[0,-40,40,40],dm:2.7,kb:[3,-4.2],knock:1,heavy:1,hs:8,sh:5,armor:1,arc:'v',ay:-14,snd:'sw_heavy',quake:1,fin:1},
  up:{a:'upslash',dur:33,act:[6,13],box:[-4,-52,32,52],dm:1.3,kb:[.5,-6.2],launch:1,hop:-4.2,hopT:6,arc:'up',ay:-16,air:1},
  run:{a:'runatk',dur:30,act:[3,13],box:[0,-22,38,20],dm:1.5,kb:[3.4,-1.6],knock:1,lg:4.2,arc:'h',ay:-12},
  a1:{a:'air1',dur:18,act:[3,9],box:[0,-30,32,30],dm:.9,kb:[.8,-2.2],nx:8,arc:'h',ay:-14,air:1,fl:1},
  a2:{a:'air2',dur:20,act:[3,9],box:[0,-36,32,34],dm:1.1,kb:[1.2,-2.8],nx:9,arc:'h2',ay:-14,air:1,fl:1},
  dn:{a:'airdown',plunge:1,vx:1,vy:6.5,box:[-6,-26,20,30],dm:1.2,kb:[1,2],land:{a:'airdownLand',dur:24,box:[-26,-18,52,18],dm:1.7,kb:[2.5,-3.5],knock:1,hs:6,sh:5,fin:1}},
  spc:{dm:2.4,kb:[3,-2],knock:1,hs:4,sh:3,spc:1},ult:{dm:5.2,kb:[2,-5.5],launch:1,hs:3,sh:6,spc:0,ult0:1},
 },sya:{
  l1:{a:'atk1',dur:15,act:[3,7],box:[2,-26,28,24],dm:.8,kb:[1.2,0],nx:7,lg:1.4,arc:'sm',ay:-13},
  l2:{a:'atk2',dur:15,act:[3,7],box:[2,-28,30,26],dm:.8,kb:[1.2,0],nx:7,lg:1.6,arc:'h2',ay:-13},
  l3:{a:'atk3',dur:15,act:[3,7],box:[2,-34,28,32],dm:.9,kb:[1.3,-.5],nx:7,lg:1.6,arc:'up',ay:-13},
  l4:{a:'atk4',dur:18,act:[3,9],box:[2,-22,34,16],dm:1,kb:[2,0],nx:9,lg:2.6,arc:'sm',ay:-12},
  l5:{a:'atk5',dur:30,act:[6,12],box:[0,-34,38,34],dm:1.7,kb:[4,-2.8],knock:1,hs:6,sh:3,lg:3.2,arc:'big',ay:-13,fin:1},
  heavy:{a:'heavy',dur:45,act:[6,34],re:[12,18,24,30],box:[-22,-28,48,26],dm:.85,kb:[1,-.6],heavy:1,hs:2,sh:2,lg:1.6,arcs:[6,12,18,24,30],arc:'h',ay:-13,fin:1},
  up:{a:'upslash',dur:33,act:[6,18],re:[12],box:[-8,-50,32,50],dm:.9,kb:[.4,-6.4],launch:1,hop:-4.6,hopT:6,arc:'up',ay:-16,air:1},
  run:{a:'runatk',dur:30,act:[3,15],box:[-4,-16,36,16],dm:1.4,kb:[1,-4.5],launch:1,lg:5,arc:'sm',ay:-8},
  a1:{a:'air1',dur:15,act:[3,7],box:[0,-30,28,30],dm:.75,kb:[.6,-2.2],nx:6,arc:'sm',ay:-14,air:1,fl:1},
  a2:{a:'air2',dur:15,act:[3,7],box:[0,-32,30,32],dm:.75,kb:[.6,-2.4],nx:6,arc:'h2',ay:-14,air:1,fl:1},
  a3:{a:'air3',dur:24,act:[3,9],box:[0,-34,34,36],dm:1.3,kb:[2,4],knock:1,arc:'v',ay:-14,air:1,fl:1,fin:1},
  dn:{a:'airdown',plunge:1,vx:3.6,vy:5.5,box:[-4,-24,22,28],dm:1.1,kb:[1.5,2],land:{a:'airdownLand',dur:21,box:[-20,-16,44,16],dm:1.4,kb:[2,-3],knock:1,hs:4,sh:3,fin:1}},
  spc:{dm:1.9,kb:[1,-2.5],hs:3,sh:2,spc:1,box:[-10,-26,30,26]},spc2:{dm:1.3,kb:[3,-3],knock:1,hs:5,sh:3,spc:1,box:[-30,-32,60,32]},ult:{dm:.95,kb:[.5,-2.4],hs:1,sh:2,ult0:1},
 }};
class Player{
  constructor(i,ch){this.i=i;this.ch=ch;this.H=HERO[ch];this.pad=IN.pads[i];this.x=0;this.y=0;this.vx=0;this.vy=0;this.w=this.H.w;this.h=this.H.h;this.face=1;this.st='free';this.t=0;this.an='idle';this.at=0;this.inv=0;this.jumps=0;this.coy=0;this.cool={dodge:0,spc:0};
    this.idleT=0;this.runT=0;this.ult=0;this.hs=new Set();this.q=false;this.ci=0;this.ai=0;this.dropT=0;this.dmgTaken=0;this.landT=0;this.js=0;this.slowT=0;this.safe=[0,0];this.refresh();this.hp=this.s.maxHp;this.mp=this.s.maxMp;this.lag=this.hp}
  refresh(){this.s=calcStats(this.ch);this.S=HSHEET[this.ch];this.arc=this.s.sw.arc||this.ch;if(this.hp>this.s.maxHp)this.hp=this.s.maxHp}
  get alive(){return this.st!=='dead'}
  anim(a,re){if(this.an!==a||re){this.an=a;this.at=0}}
  box(){return[this.x-this.w/2,this.y-this.h,this.w,this.h]}
  arcFx(a,alt){fxAdd({k:'arc',set:this.arc,n:a.arc,x:this.x+this.face*5,y:this.y+(a.ay||-13),face:this.face,flip:alt})}
  start(k){const a=ATK[this.ch][k];this.st='atk';this.t=0;this.ca=a;this.hs.clear();this.q=false;this.anim(a.a,1);if(a.plunge){this.vx=this.face*a.vx;this.vy=a.vy}}
  update(){const pad=this.pad,s=this.s;this.t++;this.at++;if(this.inv>0)this.inv--;if(this.cool.dodge>0)this.cool.dodge--;if(this.cool.spc>0)this.cool.spc--;if(this.dropT>0)this.dropT--;if(this.landT>0)this.landT--;if(this.js>0)this.js--;if(this.slowT>0)this.slowT--;
    if(this.alive){this.mp=Math.min(s.maxMp,this.mp+s.mpRegen);if(this.lag>this.hp)this.lag-=.5;else this.lag=this.hp}
    const mx=pad.mx,my=pad.my,amx=Math.abs(mx);let climb=false;
    switch(this.st){
      case'free':this.free(pad,mx,my,amx);break;
      case'atk':this.attack(pad,mx,my);break;
      case'block':this.vx*=.7;this.anim(this.an==='blockHit'&&this.at<12?'blockHit':'block');if(amx>.4)this.face=mx>0?1:-1;if(my<.5||!this.onGround)this.st='free';else this.acts(pad,mx,my);break;
      case'dodge':{const d=this.dk;if(d.air&&this.t<10){this.vy=0;this.noG=1}if(this.t>d.dur-6)this.vx*=.8;if(this.t%3===0&&SAVE.set.q>0)fxAdd({k:'ghost',S:this.S,an:this.an,at:this.at,x:this.x,y:this.y,face:this.face,col:this.H.col});if(this.t>=d.dur){this.st='free';this.t=0}}break;
      case'hurt':this.vx*=.85;if(this.t>14)this.st='free';break;
      case'knock':if(this.onGround&&this.t>4){this.st='down';this.t=0;this.anim('down',1);dust(this.x,this.y,6);AU.sfx('land');this.vx*=.3;this.inv=70}break;
      case'down':this.vx*=.8;if(this.t>22||(this.t>10&&(pad.down.atk||pad.down.jump||amx>.5))){this.st='getup';this.t=0;this.anim('getup',1)}break;
      case'getup':if(this.t>=20){this.st='free';this.inv=Math.max(this.inv,18)}break;
      case'climb':climb=true;this.climb(pad,mx,my);break;
      case'spc':this.special();break;
      case'ult':this.ultimate();break;
      case'interact':this.vx*=.6;if(this.t===9&&this.tc)openChest(this.tc,this);if(this.t>=30)this.st='free';break;
      case'dead':this.vx*=.9;break;
      case'victory':this.vx*=.7;break;
    }
    if(!climb){if(!this.noG)this.vy=Math.min(7,this.vy+GRAV);this.noG=0;const wasG=this.onGround,pvy=this.vy;moveEnt(this);clampArena(this);if(G.coop){const o=G.players.find(q=>q!==this&&q.alive);if(o&&this.alive)this.x=clamp(this.x,o.x-COOP_SPAN,o.x+COOP_SPAN)}
      if(!wasG&&this.onGround){if(pvy>2.4){this.landT=9;AU.sfx('land');dust(this.x,this.y,4)}this.ai=0}}
    if(this.alive){const ft=tileAt(Math.floor(this.x/16),Math.floor((this.y-3)/16));
      if(ft===4&&this.inv<=0&&this.st!=='ult'){this.hurt(12+TIER(G.lvl.i)*2,-this.face*2,-4,null,{unblock:1,knock:0});this.vy=-4}
      if(ft===5||this.y>G.lvl.h*16+24)this.pit();
      if(this.onGround&&this.gt===1&&G.time%8===0&&!G.lvl.traps.some(t=>Math.abs(t.x-this.x)<14))this.safe=[this.x,this.y]}
  }
  free(pad,mx,my,amx){const H=this.H,run=amx>.6;
    if(amx>.15){this.face=mx>0?1:-1;const tv=Math.sign(mx)*(run?H.spd:H.walk)*(this.slowT>0?.55:1);this.vx+=(tv-this.vx)*(this.onGround?.3:.15)}else this.vx*=this.onGround?.7:.95;
    const wasRun=this.runT,M=this.S.meta;this.runT=run&&this.onGround?this.runT+1:0;
    /* lk = [animation, ticks left]: a short linking move. Only the picture: speed and control are the same as before */
    if(this.lk&&--this.lkT<=0)this.lk='';
    if(run&&this.onGround&&M.turn){if(this.runT>1&&this.vx*this.face<0&&this.lk!=='turn'){this.lk='turn';this.lkT=6}else if(this.runT===1&&(this.an==='idle'||this.an==='breath'||this.an==='brake')){this.lk='runStart';this.lkT=4}else if(this.lk==='brake')this.lk=''}
    else if(!run&&amx<=.15&&wasRun>9&&this.onGround&&M.brake){this.lk='brake';this.lkT=12;if(SAVE.set.q>0)dust(this.x+this.face*5,this.y,2)}
    else if(this.lk&&(amx>.15||!this.onGround))this.lk='';
    if(this.onGround){this.coy=6;this.jumps=0}else if(this.coy>0)this.coy--;
    const lt=tileAt(Math.floor(this.x/16),Math.floor((this.y-10)/16));
    if((lt===3||lt===7)&&my<-.5&&this.vy>=-1){this.st='climb';this.t=0;this.vx=0;this.vy=0;this.anim('climb',1);return}
    if(this.onGround&&this.gt===7&&my>.6){this.st='climb';this.t=0;this.y+=12;this.vx=0;this.vy=0;this.anim('climb',1);return}
    if(IN.take(pad,'jump')){if(my>.5&&this.onGround&&(this.gt===2||this.gt===7)){this.dropT=12;this.y+=2;this.onGround=false}
      else if(this.coy>0){this.vy=-H.jump;this.coy=0;this.jumps=1;this.onGround=false;AU.sfx('jump');dust(this.x,this.y,3);this.js=5}
      else if(this.jumps<2){this.vy=-H.jump*.92;this.jumps=2;AU.sfx('jump2');ring(this.x,this.y-2,'white');this.js=4}}
    if(this.vy<-1.5&&!pad.down.jump)this.vy+=.35;
    if(this.acts(pad,mx,my))return;
    if(this.onGround&&my>.5&&amx<.5&&this.gt!==7){this.st='block';this.t=0;this.anim('block',1);return}
    const up=my<-.5;if(up&&!this.upP&&this.onGround){const c=this.nearChest();if(c){this.st='interact';this.t=0;this.tc=c;this.face=c.x>this.x?1:-1;this.anim('interact',1)}}this.upP=up;
    if(this.st!=='free')return;
    if(!this.onGround){this.anim(this.js>0?'jumpStart':M.apex&&this.vy>-1&&this.vy<1.4?'apex':this.vy<.6?'jump':'fall');this.idleT=0}
    else if(amx>.15){this.anim(run?this.lk||'run':'walk');this.idleT=0;if(run&&this.an==='run'&&this.at%12===0){AU.sfx('step',this.ch==='sya'?1.3:1);if(SAVE.set.q>0)dust(this.x-this.face*4,this.y,1)}}
    else if(this.landT>0)this.anim('land');
    else if(this.lk==='brake'){this.anim('brake');this.idleT=0}
    else{this.idleT++;this.anim(this.idleT>220?'breath':'idle');this.bond()}
  }
  /* SAM and SYA are a couple: in co-op, when both stand still side by side with no enemy nearby they turn to face each other,
     a little spark rises between them and they trade a quiet line. Purely cosmetic, host-simulated like everything else. */
  bond(){if(!G.coop||G.pvp||G.state!=='play'||NET.on&&NET.role==='guest'){this.bondT=0;return}
    const o=G.players.find(q=>q&&q!==this&&q.st!=='dead');if(!o){this.bondT=0;return}
    const d=o.x-this.x,ad=Math.abs(d);
    if(ad<6||ad>34||Math.abs(o.y-this.y)>20||this.idleT<30||o.st!=='free'||G.boss&&!G.boss.gone||G.enemies.some(e=>!e.gone&&Math.abs(e.x-this.x)<120&&Math.abs(e.y-this.y)<60)){this.bondT=0;return}
    this.bondT=(this.bondT||0)+1;
    if(this.bondT===20)this.face=d>0?1:-1;
    if(this.i!==0)return;
    if(this.bondT===70){sparks((this.x+o.x)/2,Math.min(this.y,o.y)-20,5,'red',.9);ring((this.x+o.x)/2,Math.min(this.y,o.y)-18,'red')}
    if(this.bondT%520===140){const L=BOND[LANG==='id'?'id':'en'],n=(SAVE.stats.bond=(SAVE.stats.bond||0)+1),ln=L[(n-1)%L.length];if(window.STORY&&STORY.bark)STORY.bark(ln[0],ln[1],ln[2]);sparks((this.x+o.x)/2,Math.min(this.y,o.y)-22,4,'red',.8)}}
  nearChest(){for(const c of G.chests)if(!c.open&&Math.abs(c.x-this.x)<20&&Math.abs(c.y-this.y)<14)return c;return null}
  acts(pad,mx,my){
    if(IN.take(pad,'ult')){if(this.ult>=100){this.startUlt();return 1}AU.sfx('err')}
    if(IN.take(pad,'spc')){if(this.mp>=25&&this.cool.spc<=0){this.mp-=25;this.cool.spc=40;this.st='spc';this.t=0;this.hs.clear();this.anim('special',1);AU.sfx('sp_'+this.ch);return 1}AU.sfx('err')}
    if(IN.take(pad,'potion'))this.potion();
    if(IN.take(pad,'dodge')&&this.cool.dodge<=0){this.dodge(mx);return 1}
    if(IN.take(pad,'heavy')){this.start(this.onGround?'heavy':'dn');return 1}
    if(IN.take(pad,'atk')||(pad.down.atk&&this.t>3&&this.st==='free')){
      if(!this.onGround){if(my>.5){this.start('dn');return 1}const l=this.H.air;if(this.ai<l.length){this.start(l[this.ai++]);return 1}return 0}
      if(my<-.5){if(this.nearChest())return 0;this.start('up');return 1}
      if(this.runT>16){this.start('run');return 1}
      this.ci=0;this.start(this.H.combo[0]);return 1}
    return 0}
  dodge(mx){const air=!this.onGround,dir=Math.abs(mx)>.3?Math.sign(mx):0;this.cool.dodge=34;this.st='dodge';this.t=0;this.pdT=0;AU.sfx('dodge');
    if(air){const d=dir||this.face;this.face=d;this.dk={dur:16,iT:10,air:1};this.vx=d*4.2;this.vy=0;this.anim('roll',1)}
    else if(dir){this.face=dir;this.dk={dur:24,iT:17};this.vx=dir*3.5;this.anim('roll',1);dust(this.x,this.y,3)}
    else{this.dk={dur:18,iT:13};this.vx=-this.face*3.2;this.anim('dodge',1);dust(this.x,this.y,3)}}
  climb(pad,mx,my){const tx=Math.floor(this.x/16);this.x+=((tx*16+8)-this.x)*.3;this.anim('climb');if(Math.abs(my)<.3)this.at--;
    if(IN.take(pad,'jump')){this.st='free';this.vy=-3.6;this.vx=mx*1.6;this.jumps=1;return}
    if(my<-.3){const ny=this.y+my*1.15,t1=tileAt(tx,Math.floor((ny-10)/16));if(t1!==3&&t1!==7){const ty=Math.floor((this.y-10)/16);this.y=ty*16;this.st='free';this.vy=0;this.onGround=true;this.gt=7}else this.y=ny}
    else if(my>.3){const ny=this.y+my*1.3;if(SOLID(tileAt(tx,Math.floor(ny/16)))){this.y=Math.floor(ny/16)*16;this.st='free'}else{const t1=tileAt(tx,Math.floor((ny-10)/16));if(t1!==3&&t1!==7){this.st='free'}this.y=ny}}}
  attack(pad,mx,my){const a=this.ca,t=this.t,H=this.H;
    if(a.plunge){this.vx=this.face*a.vx;this.vy=Math.max(this.vy,a.vy);this.hitTest(a,a.box);if(t%2===0)pt(this.x,this.y-10,rnd(-.3,.3),-1,10,PC[ARCPAL[this.arc]],1,0,1);
      if(this.onGround){const l=a.land;this.ca=Object.assign({act:[0,5]},l);this.t=0;this.hs.clear();this.anim(l.a,1);quake(this.x,this.y,l.sh);AU.sfx('hit2');ring(this.x,this.y-4,'white');this.vx=0}return}
    if(this.onGround)this.vx*=.78;else if(a.fl){this.vx*=.96;if(this.vy>0)this.vy*=.6}
    if(t===a.act[0]){if(a.lg&&this.onGround)this.vx=this.face*a.lg*(Math.abs(mx)>.3&&Math.sign(mx)===this.face?1.3:1);if(!a.arcs&&a.a!=='airdownLand'){AU.sfx(a.snd||'sw_'+this.ch,.9+Math.random()*.25);this.arcFx(a)}}
    if(a.arcs&&a.arcs.includes(t)){this.arcFx(a,a.arcs.indexOf(t)%2);AU.sfx('sw_sya',.9+Math.random()*.3)}
    if(a.quake&&t===a.act[0]+2&&this.onGround){quake(this.x+this.face*24,this.y,4)}if((a.fin||a.heavy)&&SAVE.set.q>=2&&t>=a.act[0]-3&&t<=a.act[1]&&t%2===0)fxAdd({k:'ghost',S:this.S,an:this.an,at:this.at,x:this.x,y:this.y,face:this.face,col:this.H.col2});
    if(a.hop&&t===a.hopT){this.vy=a.hop;this.onGround=false;this.jumps=1}
    if(a.re&&a.re.includes(t))this.hs.clear();
    if(t>=a.act[0]&&t<=a.act[1])this.hitTest(a,a.box);
    if(t>2&&(IN.take(pad,'atk')||(pad.down.atk&&t>7)))this.q=true;
    if(t>a.act[1]){if(IN.take(pad,'dodge')&&this.cool.dodge<=0){this.dodge(mx);return}
      if(this.hs.size&&pad.buf.jump>0&&!a.hop&&(this.onGround||this.jumps<2)){this.st='free';return}
      if(!a.heavy&&this.onGround&&IN.take(pad,'heavy')){this.start('heavy');return}
      if(IN.take(pad,'spc')&&this.mp>=25&&this.cool.spc<=0){pad.buf.spc=3;this.st='free';this.acts(pad,mx,my);return}}
    if(a.nx&&this.q&&t>=a.nx){if(a.air){if(!this.onGround&&this.ai<H.air.length){this.start(my>.5?'dn':H.air[this.ai++]);return}}else{this.ci++;if(this.ci<H.combo.length){if(Math.abs(mx)>.3)this.face=mx>0?1:-1;this.start(my<-.5?'up':H.combo[this.ci]);return}}}
    if(a.air&&!a.hop&&this.onGround&&t>a.act[1]){this.st='free';return}
    if(a.hop&&this.onGround&&t>a.hopT+5){this.st='free';return}
    if(t>=a.dur){this.st='free';this.t=0}}
  hitTest(a,bx){const f=this.face,x=f>0?this.x+bx[0]:this.x-bx[0]-bx[2],y=this.y+bx[1],w=bx[2],h=bx[3],R=[x,y,w,h];let any=false;
    for(const e of G.enemies){if(e.st==='dead'||e.gone||this.hs.has(e))continue;const bs=e.boxes?e.boxes():[{b:e.box(),m:1}];
      for(const B of bs)if(ovl(R,B.b)){this.hs.add(e);this.dealHit(e,a,B,[clamp(this.x+f*w*.6,B.b[0],B.b[0]+B.b[2]),clamp(y+h/2,B.b[1],B.b[1]+B.b[3])]);any=true;break}}
    if(G.pvp&&G.duel&&G.duel.st==='fight')for(const q of G.players){if(q===this||!q.alive||this.hs.has(q)||!ovl(R,q.box()))continue;this.hs.add(q);const s=this.s,crit=chance(s.crit);let d=s.atk*a.dm*s.dmgMul*(a.fin?s.fin:1)*(a.spc?s.mast:1)*.55*(crit?1.6:1);d=Math.max(1,Math.round(d));const r=q.hurt(d,f*a.kb[0]*.7,a.kb[1]*.7,this,{});if(r&&r!=='parry'){sparks(q.x,q.y-12,crit?10:5,ARCPAL[this.arc]);AU.sfx(crit?'crit':'hit');G.hitStop=Math.max(G.hitStop,2)}any=true}
    for(const p of G.props)if(!p.dead&&ovl(R,[p.x-6,p.y-12,12,12]))breakProp(p);
    for(const c of G.chests)if(!c.open&&ovl(R,[c.x-8,c.y-12,16,12]))openChest(c,this);
    for(let ty=Math.floor(y/16);ty<=Math.floor((y+h)/16);ty++)for(let tx=Math.floor(x/16);tx<=Math.floor((x+w)/16);tx++)if(tileAt(tx,ty)===6)breakTile(tx,ty);
    return any}
  dealHit(e,a,B,p,dir){const s=this.s,f=dir||this.face,crit=chance(s.crit);let d=s.atk*a.dm*s.dmgMul*(a.fin?s.fin:1)*(a.spc?s.mast:1)*(B.m||1)*rnd(.92,1.08)*(crit?(s.cdm||1.8):1)*G.cheat;
    if(s.sw.elem==='bane'&&e.c.boss)d*=1.4;if(s.wx&&s.wx.boss&&(e.c.boss||e.c.mini))d*=1+s.wx.boss;if(G.twin>0)d*=1.5;d=Math.max(1,Math.round(d));
    const r=e.hit({dmg:d,kx:f*a.kb[0],ky:a.kb[1],launch:a.launch,knock:a.knock,heavy:a.heavy,crit,src:this,weak:(B.m||1)>1,chain:a.chain});if(r&&r!==-1&&window.MWU)MWU.onHit(this,e,d,crit,a);
    if(r===-1){G.hitStop=Math.max(G.hitStop,3);return}if(!r)return;
    sparks(p[0],p[1],crit?12:6,ARCPAL[this.arc]);if(crit)ring(p[0],p[1],'white');AU.sfx(crit?'crit':(a.heavy||a.knock)?'hit2':'hit',.9+Math.random()*.2);
    G.hitStop=Math.max(G.hitStop,(a.hs||2)+(crit?2:0));if(a.sh||crit)G.shake=Math.max(G.shake,(a.sh||0)+(crit?2:0));
    addCombo();if(!a.ult0)this.ult=Math.min(100,this.ult+(1.6+a.dm*1.5)*s.ultGain);this.mp=Math.min(s.maxMp,this.mp+1.2);
    const el=s.sw.elem;if(el==='fire'){e.burn=150}else if(el==='ice'){e.slow=140;sparks(p[0],p[1],3,'ice',1.2)}else if(el==='leech'){this.hp=Math.min(s.maxHp,this.hp+Math.max(1,Math.round(d*.05)))}
    else if(el==='bolt'&&!a.chain){let best=null,bd=80;for(const o of G.enemies)if(o!==e&&o.st!=='dead'&&!o.gone){const dd=Math.hypot(o.x-e.x,o.y-e.y);if(dd<bd){bd=dd;best=o}}
      if(best){fxAdd({k:'bolt',x0:p[0],y0:p[1],x1:best.x,y1:best.y-best.h/2});AU.sfx('bolt');best.hit({dmg:Math.max(1,Math.round(d*.5)),kx:0,ky:0,src:this,chain:1})}}}
  hurt(dmg,kx,ky,src,o){o=o||{};if(!this.alive||this.inv>0||this.st==='ult'||G.winT>0)return 0;if(this.st==='dodge'&&this.t<this.dk.iT){if(src&&!this.pdT&&this.t>=2){this.pdT=1;AU.sfx('parry');ring(this.x,this.y-12,'white');label('PERFECT!',this.x,this.y-34,'#9ae8ff');G.hitStop=5;this.ult=Math.min(100,this.ult+6);this.cool.dodge=0;if(src.pd!==undefined)src.pd=60;sparks(this.x,this.y-12,8,'blue',2)}return 0}if(this.st==='spc'&&this.ch==='sya'&&this.t<24)return 0;
    const sx=src?src.x:this.x-kx;
    if(this.st==='block'&&(sx-this.x)*this.face>=0&&!o.unblock){
      if(this.t<=(DF().ai>=3?5:7)+sk('guard')*2){AU.sfx('parry');ring(this.x+this.face*8,this.y-14,'white');label('PARRY!',this.x,this.y-34,'#ffe27a');G.hitStop=7;this.ult=Math.min(100,this.ult+8);this.inv=14;SAVE.stats.parry++;if(SAVE.stats.parry>=10)unlockAch('parry');if(src&&src.stunned&&!o.proj)src.stunned(80);return'parry'}
      dmg=Math.max(1,Math.round(dmg*Math.max(.05,.25-sk('guard')*.06)));this.anim('blockHit',1);AU.sfx('clang');this.vx=kx*.5;sparks(this.x+this.face*7,this.y-14,6,'spark');if(!G.god)this.hp-=dmg;num(this.x,this.y-this.h,dmg,'#c8c8d0');this.inv=8;if(this.hp<=0){this.hp=0;this.die(kx)}return'block'}
    if(o.elem==='fire'&&this.s.arId==='scale')dmg*=.5;{const K=G.defK||30;dmg=Math.max(1,Math.round(dmg*(K/(K+this.s.def))))}
    if(!G.god){this.hp-=dmg;this.dmgTaken+=dmg;G.stats.dmg+=dmg}G.bossHitless=false;this.inv=45;num(this.x,this.y-this.h,dmg,'#ff6a6a');AU.sfx('hurt');G.shake=Math.max(G.shake,2);this.ult=Math.min(100,this.ult+dmg*.3);sparks(this.x,this.y-12,5,'red',1.8);
    if(o.slow)this.slowT=150;
    if(this.hp<=0){this.hp=0;this.die(kx);return'hit'}
    if(this.st==='atk'&&this.ca.armor&&this.t<this.ca.act[1])return'hit';if(this.st==='climb')this.st='free';
    if(o.knock||dmg>this.s.maxHp*.22){this.st='knock';this.t=0;this.vx=kx;this.vy=Math.min(ky,-3);this.onGround=false;this.anim('knock',1)}else{this.st='hurt';this.t=0;this.vx=kx*.6;this.anim('hurt',1)}
    return'hit'}
  die(kx){this.st='dead';this.t=0;this.vx=kx||0;this.anim('defeat',1);SAVE.stats.deaths++;G.dim=0;AU.sfx('lose')}
  pit(){if(!G.god)this.hp-=Math.round(this.s.maxHp*.15);AU.sfx('hurt');if(this.hp<=0){this.hp=0;this.die(0);this.x=this.safe[0];this.y=this.safe[1];this.vy=0;return}this.x=this.safe[0];this.y=this.safe[1];this.vx=this.vy=0;this.inv=90;this.st='free';ring(this.x,this.y-10,'white')}
  potion(){if(SAVE.potions<=0||this.hp>=this.s.maxHp){AU.sfx('err');return}SAVE.potions--;const h=Math.round(this.s.maxHp*.45*(1+sk('wind')*.15)*DF().heal);this.hp=Math.min(this.s.maxHp,this.hp+h);AU.sfx('potion');num(this.x,this.y-this.h-4,'+'+h,'#7aff9a');UI.note('potion',{t:t('n.potion'),s:t('n.potion.s',{h,n:SAVE.potions})});for(let i=0;i<12;i++)pt(this.x+rnd(-8,8),this.y-rnd(0,20),0,rnd(-1,-.3),rndi(14,28),PC.heal,1,0,1)}
  special(){const t=this.t,A=ATK[this.ch];
    if(this.ch==='sam'){this.vx*=.8;if(t<9)pt(this.x-this.face*rnd(6,16),this.y-rnd(4,24),this.face*.8,0,8,PC.blue,1,0,1);
      if(t===9){G.shots.push({kind:'wave',set:this.arc,x:this.x+this.face*14,y:this.y-14,vx:this.face*5.2,vy:0,dmg:0,from:'p',src:this,life:46,r:15,pierce:1,hs:new Set(),a:A.spc,t:0,ghost:1});G.shake=Math.max(G.shake,3);this.vx=-this.face*1.5}if(t>=36)this.st='free'}
    else{if(t<6)this.vx*=.6;else if(t<21){this.vx=this.face*7;this.vy=0;this.noG=1;if(t%2===0)fxAdd({k:'ghost',S:this.S,an:this.an,at:this.at,x:this.x,y:this.y,face:this.face,col:'#c58cff'});this.hitTest(A.spc,A.spc.box)}
      else{if(t===21){this.hs.clear();fxAdd({k:'arc',set:'shadow',n:'big',x:this.x,y:this.y-13,face:this.face});AU.sfx('sw_heavy')}if(t<27)this.hitTest(A.spc2,A.spc2.box);this.vx*=.8}if(t>=42)this.st='free'}}
  startUlt(){this.ult=0;this.st='ult';this.t=0;this.hs.clear();this.anim('ult',1);AU.sfx('ultcharge');G.freeze=Math.max(G.freeze,44);G.dim=1;SAVE.stats.ults++;this.vx=0;this.vy=0;label(this.H.ult.toUpperCase(),this.x,this.y-46,this.H.col2,2);if(G.twinT>0){G.twin=260;label('TWIN SLAYER!',this.x,this.y-60,'#ffffff',2)}G.twinT=150}
  ultimate(){const t=this.t,A=ATK[this.ch].ult;this.vx=0;this.vy=0;this.noG=1;this.inv=10;
    if(this.ch==='sam'){if(t<24){const a=rnd(TAU);pt(this.x+Math.cos(a)*30,this.y-14+Math.sin(a)*30,-Math.cos(a)*2,-Math.sin(a)*2,12,PC.gold,1,0,1)}
      if(t===42){AU.sfx('ult');G.shake=10;G.flash=8;ring(this.x+this.face*10,this.y-4,'big');dust(this.x,this.y,14)}
      if(t>=42&&t<=78&&(t-42)%4===0){const i=(t-42)/4;for(const d of i?[-1,1]:[1]){const px=this.x+d*i*24,gy=groundBelow(px,this.y-20)||this.y;fxAdd({k:'pillar',x:px,y:gy,col:i%2?'#8ad4ff':'#ffe27a',h:70+((i*37)%30)});fireP(px,gy,4,'gold',2);
          for(const e of G.enemies){if(e.st==='dead'||e.gone)continue;const bs=e.boxes?e.boxes():[{b:e.box(),m:1}];for(const B of bs)if(Math.abs(B.b[0]+B.b[2]/2-px)<14+B.b[2]/2&&B.b[1]+B.b[3]>gy-130){this.dealHit(e,A,{b:B.b,m:1},[e.x,e.y-10],d);break}}}
        G.shake=Math.max(G.shake,4);AU.sfx('boom')}
      if(t>=96){this.st='free';G.dim=0}}
    else{if(t===18)AU.sfx('phoenix');
      if(t>=27&&t<76){const cy=this.y-30;if(t%2===0){const a=rnd(TAU);pt(this.x+Math.cos(a)*8,cy+Math.sin(a)*8,Math.cos(a)*3.4,Math.sin(a)*3.4,rndi(14,26),PC.fire,2,.02,1)}
        if(t%6===0){fxAdd({k:'arc',set:'fire',n:'big',x:this.x,y:cy,face:(t/6)%2?1:-1});G.shots.push({kind:'feather',x:G.cam.x+rnd(G.VW),y:G.cam.y-6,vx:rnd(-1.5,1.5),vy:4,dmg:0,from:'fx',life:70,r:2,t:0,hs:new Set(),ghost:0})}
        if((t-27)%8===0){G.shake=Math.max(G.shake,3);for(const e of G.enemies){if(e.st==='dead'||e.gone||Math.abs(e.x-this.x)>G.VW*.75)continue;const b=e.boxes?e.boxes()[0].b:e.box();this.dealHit(e,A,{b,m:1},[b[0]+b[2]/2,b[1]+b[3]/2],e.x>this.x?1:-1);fireP(e.x,e.y-6,5,'fire',1.5)}}}
      if(t===76){AU.sfx('ult');G.flash=6;ring(this.x,this.y-30,'big')}if(t>=100){this.st='free';G.dim=0}}}
  draw(c){if(this.inv>0&&this.alive&&this.st!=='dodge'&&this.st!=='ult'&&(G.time>>1&1))return;
    if(this.st==='ult'&&SAVE.set.q>0){c.globalCompositeOperation='lighter';c.globalAlpha=.5;const g=SPR.glow[this.ch==='sam'?'blue':this.ch==='geral'?'ice':'fire'].m;c.drawImage(g,Math.round(this.x-g.ax),Math.round(this.y-14-g.ay));c.globalAlpha=1;c.globalCompositeOperation='source-over'}
    let yo=0;if(this.st==='ult'){const fr=animFrame(this.S,'ult',this.at)}
    drawSprite(c,this.S,this.an,this.at,this.x,this.y,this.face,this.st==='block'&&this.an==='blockHit'&&this.at<4?'#ffffff':null)}
}

/* ===== enemies: shared AI, five scripted bosses ===== */
class Enemy{
  constructor(type,x,y,o){const c=ENEMY[type];this.c=c;this.type=type;this.x=x;this.y=y;this.vx=0;this.vy=0;this.w=c.w;this.h=c.h;this.face=-1;this.maxHp=this.hp=Math.round(c.hp*G.hpMul*DF().hp*(G.wS||1));this.dmg=Math.round(c.dmg*DF().dmg*(G.wD||1));this.ai=DF().ai;this.pd=0;this.combo=0;this.flank=0;this.counter=0;this.S=ESHEET[c.art];this.an='idle';this.at=rndi(0,40);this.st='idle';this.t=0;this.cd=rndi(20,70);this.cd2=120;this.flash=0;this.home=x;this.hy=y;this.fly=!!(c.fly||c.hover);
    this.poiseMax=c.mini?c.hp*.14:c.hp*.3;this.poise=this.poiseMax;this.burn=0;this.slow=0;this.alpha=1;this.act=false;this.o=o||{};this.tele=0;this.sw=0;this.hs=new Set();this.split=0;this.onGround=false}
  anim(a,re){if(!this.S.meta[a])a='idle';if(this.an!==a||re){this.an=a;this.at=0}}
  box(){return[this.x-this.w/2,this.y-this.h,this.w,this.h]}
  target(){let b=null,bd=1e9;for(const p of G.players)if(p.alive){const d=Math.abs(p.x-this.x)+Math.abs(p.y-this.y)*.5;if(d<bd){bd=d;b=p}}return b}
  stunned(n){if(this.st==='dead')return;this.st='stun';this.t=0;this.stun=n;this.ca=null;this.mv=null;this.alpha=1;if(this.S)this.anim('hurt',1);label('STUNNED',this.x,this.y-this.h-8,'#ffe27a')}
  status(){this.at++;this.t++;if(this.flash>0)this.flash--;if(this.cd>0)this.cd--;if(this.pd>0)this.pd--;if(this.tele>0)this.tele--;if(this.slow>0)this.slow--;
    if(this.burn>0&&this.st!=='dead'){this.burn--;if(G.time%3===0)fireP(this.x+rnd(-4,4),this.y-rnd(2,this.h),1);if(this.burn%30===0){const d=Math.max(1,Math.round(2+this.maxHp*.01));this.hp-=d;num(this.x,this.y-this.h,d,'#ff9a4a');if(this.hp<=0){this.hp=0;this.die({kx:0,ky:0})}}}}
  update(){const c=this.c;this.status();const p=this.target();let grav=!this.fly;
    switch(this.st){
      case'dead':this.vx*=.92;grav=true;if(this.t>42){this.gone=true;sparks(this.x,this.y-this.h/2,10,'smoke',1.6);dust(this.x,this.y,5)}break;
      case'hurt':this.vx*=.85;if(this.fly)this.vy*=.8;if(this.t>this.stun)this.st='chase';break;
      case'air':grav=true;if(this.onGround&&this.t>4){this.st='down';this.t=0;this.anim('die',1);dust(this.x,this.y,4);this.vx*=.4}break;
      case'down':grav=true;this.vx*=.8;if(this.t>30){this.st='chase';this.t=0;this.anim('idle',1)}break;
      case'block':this.vx*=.7;if(this.counter&&this.t>12&&c.atk&&c.atk.length){this.counter=0;const a=c.atk.find(q=>!q.proj&&!q.zone&&!q.rng)||c.atk[0];this.begin(a);label('COUNTER',this.x,this.y-this.h-10,'#ff6a6a');break}if(this.t>24)this.st='chase';break;
      case'stun':this.vx*=.8;if(this.fly)this.vy*=.8;if(this.t>this.stun){this.st='chase';this.anim('idle',1)}break;
      case'tele':this.tp(p);break;
      case'atk':this.doAtk(p);break;
      default:this.think(p)}
    if(grav){this.vy=Math.min(7,this.vy+GRAV);moveEnt(this)}else{this.x+=this.vx;this.y+=this.vy;this.onGround=false}
    if(this.inArena)clampArena(this);else this.x=clamp(this.x,8,G.lvl.w*16-8);
    if(this.y>G.lvl.h*16+60&&this.st!=='dead'){this.hp=0;this.die({kx:0,ky:0});this.gone=true}
    if(c.touch&&this.act&&this.st!=='dead'&&this.st!=='hurt'&&this.st!=='down'&&this.st!=='air'&&this.st!=='stun'){const b=this.box();for(const q of G.players)if(q.alive&&ovl(b,q.box())){if(q.hurt(this.dmg,(q.x>this.x?1:-1)*2.4,-2.5,this,{knock:c.mini})==='parry')break}}}
  think(p){const c=this.c;if(!p){this.anim('idle');this.vx*=.8;if(this.fly)this.vy*=.8;return}const dx=p.x-this.x,dy=p.y-this.y,ad=Math.abs(dx),sp=c.spd*DF().spd*(this.slow>0?.5:1);
    if(!this.act){if(ad<(c.aggro||G.VW*.55)&&Math.abs(dy)<110)this.act=true;else{this.anim('idle');this.vx*=.8;if(this.fly)this.vy=(this.hy+Math.sin(G.time*.05+this.home)*4-this.y)*.1;return}}
    this.st='chase';const dir=dx>0?1:-1;
    switch(c.ai){
      case'hop':this.face=dir;if(this.onGround){this.vx*=.6;if(this.air1){this.air1=0;this.anim('idle',1);if(c.quake){quake(this.x,this.y,4);shock(this.x,this.y,1,this.dmg*.7);shock(this.x,this.y,-1,this.dmg*.7)}}
          if(this.cd<=0){this.vy=-(c.mini?4.6:3.2)-rnd(1);this.vx=dir*(1+rnd(.7))*(c.mini?1.5:1)*(this.slow>0?.5:1);this.cd=c.mini?rndi(50,80):rndi(40,80);this.anim('walk',1);AU.sfx(c.snd);this.onGround=false}}else this.air1=1;break;
      case'bat':this.face=dir;if(this.sw===0){this.anim('idle');this.vx+=(dir*sp*.6-this.vx)*.05;this.vy=(this.hy+Math.sin(G.time*.07+this.home)*6-this.y)*.1;
          if(c.shoot&&--this.cd2<=0){this.cd2=150;for(let i=-1;i<=1;i++){const s=shoot('bolt',this.x,this.y-8,p,2.4,this.dmg*.7),a=i*.3,vx=s.vx,vy=s.vy;s.vx=vx*Math.cos(a)-vy*Math.sin(a);s.vy=vx*Math.sin(a)+vy*Math.cos(a)}AU.sfx('bolt')}
          if(this.cd<=0&&ad<130){this.sw=1;this.swT=0;this.tx=p.x;this.ty=p.y-10;this.anim('atk',1);AU.sfx(c.snd)}}
        else if(this.sw===1){const ex=this.tx-this.x,ey=this.ty-this.y,d=Math.hypot(ex,ey)||1,v=c.mini?3:2.4;this.vx=ex/d*v;this.vy=ey/d*v;if(d<6||++this.swT>70){this.sw=2;this.swT=0}}
        else{this.vx*=.95;this.vy=-1.5;this.anim('idle');if(this.y<=this.hy||++this.swT>90){this.sw=0;this.cd=c.mini?rndi(50,90):rndi(70,130)}}break;
      case'spider':this.face=dir;if(!this.onGround)break;if(ad<24&&this.cd<=0){this.begin(c.atk[0]);break}
        if(ad>40&&ad<110&&this.cd<=0&&chance(.5)){this.vy=-3.8;this.vx=dir*clamp(ad/26,1.6,3.4);this.cd=90;this.anim('atk',1);AU.sfx(c.snd);this.onGround=false;break}
        if(ad>=80&&this.cd<=0){this.begin(c.atk[1]);break}this.walk(dir,sp,ad>14);break;
      case'ranged':{this.face=dir;const k=c.keep;let mv=0;if(ad<k[0])mv=-dir;else if(ad>k[1])mv=dir;
        if(c.hover){const gy=groundBelow(this.x,this.y-30)||this.hy;this.vy=((gy-26+Math.sin(G.time*.06+this.home)*5)-this.y)*.08;this.vx+=(mv*sp-this.vx)*.08;this.anim(mv?'walk':'idle')}else this.walk(mv,sp,mv!==0);
        /* shots are aimed at the target, so a wider height window lets archers answer a player on a platform above or below instead of standing idle */
        if(this.cd<=0&&ad<k[1]+40&&Math.abs(dy)<100)this.begin(c.atk[0])}break;
      case'assassin':if(this.cd<=0&&ad>56&&ad<220&&this.onGround&&chance(.03)){this.st='tele';this.t=0;AU.sfx('vanish');break}
      default:this.face=dir;
        /* evade: from Nightmare up, a grounded enemy that sees the player start a swing at close range may hop back out of reach */
        if(this.ai>=2&&this.onGround&&!c.mini&&p.st==='atk'&&p.t<=3&&ad<c.range+18&&Math.abs(dy)<24&&(p.x-this.x)*p.face<0&&chance(.22+this.ai*.1)){this.vx=-dir*(2.6+this.ai*.3);this.vy=-2.2;this.onGround=false;this.anim('walk',1);this.cd=Math.max(this.cd,10);label('EVADE',this.x,this.y-this.h-10,'#c8c8d0');return}
        /* flank: when another enemy already holds the player's front, circle round to the back */
        if(this.ai>=2&&!this.flank&&this.onGround&&ad<70&&ad>c.range+6&&G.enemies.some(e=>e!==this&&!e.gone&&e.st!=='dead'&&!e.c.fly&&Math.abs(e.x-p.x)<c.range+8&&(e.x-p.x)*(this.x-p.x)>0)&&chance(.02*this.ai))this.flank=90+rndi(0,40);
        if(this.flank>0){this.flank--;const tx=p.x-dir*(c.range+14);if(Math.abs(tx-this.x)<6||this.flank===1){this.flank=0}else{this.walk(tx>this.x?1:-1,sp*1.15,true);this.face=tx>this.x?1:-1;break}}
        if(this.onGround&&this.cd<=0){for(const a of c.atk){if(a.rng?(ad>=a.rng[0]&&ad<=a.rng[1]&&chance(.04)):(ad<=c.range+4&&Math.abs(dy)<30)){this.begin(a);return}}}
        /* A foe that cannot get at the player used to stand still for good: stopped by a ledge, or right under or over a player on another level
           (close enough to stop walking, too far up or down to strike). Now it waits a moment, walks back a few steps and returns, so it still reads as alive. */
        if(this.pace>0){this.pace--;this.face=-dir;this.walk(-dir,sp*.55,true);if(this.ledge>0)this.pace=0}
        else{const near=ad<=c.range*.8;this.walk(dir,sp,!near);
          /* the wait counter only grows while the player stays above or below; landing on the same level clears it, so jumping over a foe no longer sends it pacing */
          if(near&&this.onGround&&Math.abs(dy)>=30)this.ledge=(this.ledge|0)+1;else if(near)this.ledge=0;
          if(this.ledge>=(this.lgN||(this.lgN=50+rndi(0,50)))){this.ledge=0;this.lgN=0;this.pace=30+rndi(0,40)}}}}
  begin(a){this.st='atk';this.t=0;this.ca=a;this.hs.clear();this.anim(a.a,1);if(a.hit>=15)this.tele=this.ai>=4?Math.round(a.hit*.6):a.hit}
  walk(dir,sp,go){if(!go||!dir){this.vx*=.7;this.anim('idle');return}
    if(this.onGround){const fx=this.x+dir*(this.w/2+4),ty=Math.floor((this.y+2)/16);let ok=false;for(let k=0;k<3;k++){const t=tileAt(Math.floor(fx/16),ty+k);if(SOLID(t)||t===2||t===7){ok=true;break}if(t===5||t===4)break}
      if(!ok){this.vx*=.5;this.anim('idle');this.ledge=(this.ledge|0)+1;return}if(this.hitWall){this.vy=-4.8;this.onGround=false}}
    this.ledge=0;this.vx+=(dir*sp-this.vx)*.2;this.anim('walk')}
  tp(p){this.vx=0;if(this.t<12)this.alpha=1-this.t/12;if(this.t===12&&p){let nx=p.x-p.face*26;if(!groundBelow(nx,p.y-8)||SOLID(tileAt(Math.floor(nx/16),Math.floor((p.y-8)/16))))nx=p.x+p.face*26;this.x=nx;this.y=p.y;this.vy=0;this.face=p.x>this.x?1:-1;sparks(this.x,this.y-10,8,'dark')}
    if(this.t>12)this.alpha=Math.min(1,(this.t-12)/8);if(this.t>=20){this.alpha=1;this.begin(this.c.atk[0])}}
  doAtk(p){const a=this.ca,c=this.c,t=this.t;if(!a){this.st='chase';return}this.vx*=.82;if(c.hover)this.vy*=.8;
    if(t===a.hit){AU.sfx(a.proj||a.zone?c.snd:'sw_enemy');if(a.lunge)this.vx=this.face*a.lunge;
      if(a.proj&&p){const o={};let sp=3;if(a.proj==='arrow'){o.g=.03;sp=3.4;o.r=3}else if(a.proj==='web'){o.slow=1;sp=2.4}else if(a.proj==='fireball'){sp=2.6;o.r=5}
        const n=c.mini&&a.proj==='fireball'?3:1;for(let i=0;i<n;i++){const s=shoot(a.proj,this.x+this.face*10,this.y-this.h*.6,p,sp,this.dmg*.8,o);if(a.proj==='arrow')s.vy-=.5;if(n>1){const an=(i-1)*.28,vx=s.vx,vy=s.vy;s.vx=vx*Math.cos(an)-vy*Math.sin(an);s.vy=vx*Math.sin(an)+vy*Math.cos(an)}}}
      if(a.zone&&p){const n=c.mini?5:3;for(let i=0;i<n;i++)zone(p.x+(i-(n-1)/2)*24,groundBelow(p.x,p.y-8)||p.y,20,30,this.dmg*.8,a.zone,26+i*5,28)}
      if(a.shake&&Math.abs(this.x-G.cam.x-G.VW/2)<G.VW){quake(this.x+this.face*20,this.y,a.shake);if(c.quake)shock(this.x+this.face*18,this.y,this.face,this.dmg*.7)}}
    if(a.box&&t>=a.hit&&t<a.hit+7){const bx=a.box,R=[this.face>0?this.x+bx[0]:this.x-bx[0]-bx[2],this.y+bx[1],bx[2],bx[3]];for(const q of G.players)if(q.alive&&!this.hs.has(q)&&ovl(R,q.box())){this.hs.add(q);q.hurt(this.dmg,this.face*(a.knock?3.6:2.2),a.knock?-3.4:-1.5,this,{knock:a.knock})}}
    if(this.st==='atk'&&t>=a.dur){this.st='chase';this.cd=Math.round((a.cd+rndi(0,24))*(c.cdm||1)*DF().cd);this.ca=null;
      /* combo attacks: from Hard up, a grounded melee enemy may chain straight into a second swing while the player is still close */
      if(this.ai>=1&&this.combo<(this.ai>=3?2:1)&&p&&!c.fly&&!c.hover&&c.atk&&c.atk.length&&Math.abs(p.x-this.x)<=c.range+10&&Math.abs(p.y-this.y)<30&&chance(.35+this.ai*.12)){this.combo++;const alt=c.atk.find(q=>q!==a&&!q.proj&&!q.zone&&!q.rng)||c.atk.find(q=>!q.proj&&!q.zone&&!q.rng);if(alt){this.cd=0;this.begin(alt);label('!',this.x,this.y-this.h-10,'#ffb04a');return}}
      this.combo=0}}
  hit(o){const c=this.c;if(this.st==='dead'||this.gone||this.st==='intro')return 0;this.act=true;this.alpha=1;
    if(c.block&&!this.mv&&(this.st==='chase'||this.st==='idle'||this.st==='block')&&!o.heavy&&!o.launch&&!o.chain&&o.src&&(o.src.x-this.x)*this.face>0&&chance(this.st==='block'?.75:c.block)){this.st='block';this.t=0;this.anim('block',1);AU.sfx('clang');sparks(this.x+this.face*8,this.y-this.h*.6,6,'spark');this.vx=(o.kx||0)*.3;num(this.x,this.y-this.h-4,'BLOCK','#c8c8d0');if(this.ai>=3&&chance(.55))this.counter=1;return-1}
    let d=o.dmg;if(this.st==='stun'||this.st==='down')d=Math.round(d*1.25);if(this.pd>0){d=Math.round(d*1.4);this.pd=0}this.hp-=d;this.flash=7;num(this.x,this.y-this.h-2,d,o.crit?'#ffe27a':o.weak?'#ff9a4a':'#ffffff',o.crit?2:1);
    if(this.hp<=0){this.hp=0;this.die(o);return d}
    if(c.boss){this.stag-=d*(o.heavy?1.6:1);if(this.stag<=0&&this.st!=='stun'){this.stag=this.stagMax;this.stunned(120);AU.sfx('hit2');G.shake=Math.max(G.shake,5)}return d}
    const fl=!c.armor||o.heavy||o.launch||o.knock||(this.poise-=d)<=0;
    if(fl){if(c.armor)this.poise=this.poiseMax;this.ca=null;this.sw=0;
      if(c.mini&&this.st!=='air'){this.st='hurt';this.t=0;this.stun=14;this.vx=(o.kx||0)*.5;this.anim('hurt',1)}
      else if(o.launch||o.knock||(!this.onGround&&!this.fly)||this.st==='air'){this.st='air';this.t=0;this.vx=o.kx||0;this.vy=o.ky?o.ky:-2.4;this.onGround=false;this.anim('air',1)}
      else{this.st='hurt';this.t=0;this.stun=o.heavy?26:16;this.vx=o.kx||0;if(this.fly)this.vy=0;this.anim('hurt',1)}}
    if(c.split&&!this.split&&this.hp<this.maxHp*.5){this.split=1;for(let i=-1;i<=1;i+=2){const e=spawnEnemy(c.split,this.x+i*20,this.y-(this.fly?0:4));e.act=true;e.vx=i*2;e.vy=-3;if(e.fly)e.hy=this.hy}AU.sfx(c.snd)}
    return d}
  die(o){const c=this.c;this.st='dead';this.t=0;if(this.S)this.anim('die',1);this.vx=(o.kx||0)*1.2;this.vy=o.launch?o.ky:-2.6;this.onGround=false;this.ca=null;this.mv=null;this.alpha=1;AU.sfx('die');
    SAVE.stats.kills++;G.stats.kills++;unlockAch('first');gainExp(Math.round(c.exp*DF().exp));dropLoot(this.x,this.y-4,Math.round(c.gold*DF().gold),chance(c.mini||c.boss?1:.07)?(chance(.5)?'heart':'potion'):null);
    if(c.mini||c.boss){G.hitStop=14;G.shake=8;ring(this.x,this.y-this.h/2,'big');AU.sfx('boom')}}
  draw(c){const f=this.c;if(f.elite&&SAVE.set.q>0&&this.st!=='dead'){c.globalAlpha=.35+Math.sin(G.time*.15)*.1;c.globalCompositeOperation='lighter';const g=SPR.glow.gold.s;c.drawImage(tintCache(SPR.light.s,f.elite),Math.round(this.x-g.ax),Math.round(this.y-this.h/2-g.ay));c.globalCompositeOperation='source-over';c.globalAlpha=1}
    drawSprite(c,this.S,this.an,this.at,this.x,this.y,this.face,this.flash>0?'#ffffff':null,this.alpha<1?this.alpha:undefined);
    if(this.flash<=0&&this.st!=='dead'){if(f.elite)drawSprite(c,this.S,this.an,this.at,this.x,this.y,this.face,f.elite,.28);else if(this.slow>0)drawSprite(c,this.S,this.an,this.at,this.x,this.y,this.face,'#8ae8ff',.35)}
    if(this.tele>0&&(G.time&2))c.drawImage(SPR.excl,Math.round(this.x-2),Math.round(this.y-this.h-13));
    if(!f.boss&&!f.mini&&this.hp<this.maxHp&&this.st!=='dead'){const x=Math.round(this.x-7),y=Math.round(this.y-this.h-5);c.fillStyle='#1a1224';c.fillRect(x-1,y-1,16,3);c.fillStyle='#e8455a';c.fillRect(x,y,Math.ceil(14*this.hp/this.maxHp),1)}}
}
const TC={};function tintCache(cv,col){const k=cv.width+col;return TC[k]||(TC[k]=tint(cv,col))}
class Boss extends Enemy{
  constructor(type,x,y,o){super(type,x,y,o);this.stagMax=this.stag=this.maxHp*.16;this.st='intro';this.t=0;this.gap=50;this.sum=0;this.ph=1;this.act=true;this.mv=null;this.M=MOVES[type];this.anim(this.S.meta.roar?'roar':'atk',1)}
  strike(bx,by,bw,bh,mul,o){const R=[this.face>0?this.x+bx:this.x-bx-bw,this.y+by,bw,bh];for(const q of G.players)if(q.alive&&!this.hs.has(q)&&ovl(R,q.box())){this.hs.add(q);q.hurt(this.dmg*mul,this.face*(o.knock?3.8:2.4),o.knock?-3.6:-1.6,this,o)}}
  update(){const c=this.c;this.status();const p=this.target();this.ph=this.hp<this.maxHp*.5?2:1;
    if(this.st==='dead'){this.vx*=.9;if(this.t%8===0){ring(this.x+rnd(-16,16),this.y-rnd(4,this.h),'fire');AU.sfx('boom');G.shake=Math.max(G.shake,4)}if(this.t>90){this.gone=true;sparks(this.x,this.y-this.h/2,20,'smoke',2)}}
    else if(this.st==='intro'){this.vx=0;if(this.t===10){AU.sfx('broar');G.shake=5}if(this.t>70){this.st='chase';this.anim('idle',1)}}
    else if(this.st==='stun'||this.st==='block'){this.vx*=.8;if(this.t>(this.st==='stun'?this.stun:24)){this.st='chase';this.anim('idle',1)}}
    else if(p){if(this.mv){if(this.M[this.mv.n](this,this.mv.t++,p)){this.mv=null;this.gap=Math.round((this.ph>1?rndi(18,36):rndi(34,58))*DF().cd);this.alpha=1;this.landed=0;this.hyT=null}}
      else{this.st='chase';const dx=p.x-this.x,ad=Math.abs(dx);this.face=dx>0?1:-1;if(ad>(c.hover?70:this.w+18)){this.vx+=(this.face*c.spd-this.vx)*.15;this.anim('walk')}else{this.vx*=.8;this.anim('idle')}
        if(--this.gap<=0){this.mv={n:this.M.pick(this,p,ad),t:0};this.hs.clear()}}}
    else{this.vx*=.8;this.anim('idle')}
    if(c.hover&&this.st!=='dead'){const ty=this.hyT!=null?this.hyT:G.arenaG-30+Math.sin(G.time*.05)*5;this.vy=(ty-this.y)*.1;this.x+=this.vx;this.y+=this.vy;this.hitWall=0}else{this.vy=Math.min(7,this.vy+GRAV);moveEnt(this)}
    clampArena(this)}
  die(o){super.die(o);if(this.type==='malgrim'&&!SAVE.swords.includes('bane'))giveItem('bane')}
}
const MOVES={
 grukk:{
  pick(b,p,ad){if(b.sum<(b.hp<b.maxHp*.66?1:0)+(b.hp<b.maxHp*.33?1:0))return'summon';if(ad>110)return chance(.6)?'charge':'leap';return chance(.6)?'smash':chance(.5)?'charge':'leap'},
  smash(b,t){if(t===0){b.anim('atk',1);b.tele=22}b.vx*=.8;if(t===24)AU.sfx('sw_heavy');if(t>=24&&t<32)b.strike(4,-44,46,44,1.3,{knock:1});if(t===27){quake(b.x+b.face*34,b.y,5);shock(b.x+b.face*30,b.y,b.face,b.dmg*.8)}return t>62},
  charge(b,t){if(t===0){b.anim('atk2',1);b.tele=24}if(t<24)b.vx*=.8;else if(t<72){b.vx=b.face*3.4;b.strike(0,-30,26,30,1,{knock:1});if(t%4===0)dust(b.x,b.y,2);if(b.hitWall){b.stunned(80);G.shake=6;AU.sfx('hit2');return true}}else b.vx*=.8;return t>86},
  leap(b,t,p){if(t===0){b.anim('atk',1);b.tele=16;b.tx=p.x}if(t<16)b.vx*=.8;if(t===16){b.vy=-6.2;b.vx=clamp((b.tx-b.x)/40,-4,4);b.onGround=false}if(t>20&&b.onGround&&!b.landed){b.landed=1;b.vx=0;quake(b.x,b.y,7);shock(b.x,b.y,1,b.dmg*.8);shock(b.x,b.y,-1,b.dmg*.8);b.lt=t}
    if(b.landed){b.vx=0;if(t<b.lt+6)b.strike(-24,-20,48,20,1.2,{knock:1});if(t>b.lt+40)return true}return t>170},
  summon(b,t){b.vx*=.8;if(t===0){b.anim('roar',1);AU.sfx('broar');b.sum++;G.shake=4}if(t===20){spawnEnemy('goblin',b.x-60,b.y).act=true;spawnEnemy('goblin',b.x+60,b.y).act=true}return t>44}},
 arachne:{
  pick(b,p,ad){if(b.sum<(b.hp<b.maxHp*.6?1:0)+(b.hp<b.maxHp*.3?1:0))return'brood';if(ad>120)return chance(.5)?'pounce':'web';if(b.ph>1&&chance(.3))return'rain';return chance(.5)?'bite':chance(.5)?'pounce':'web'},
  bite(b,t){if(t===0){b.anim('atk',1);b.tele=20}b.vx*=.8;if(t===27){b.vx=b.face*3;AU.sfx('hiss')}if(t>=27&&t<36)b.strike(10,-26,42,26,1.2,{knock:1});return t>58},
  pounce(b,t,p){if(t===0){b.anim('atk2',1);b.tele=22;b.tx=p.x}if(t<24)b.vx*=.8;if(t===24){b.vy=-6.5;b.vx=clamp((b.tx-b.x)/44,-4.5,4.5);b.anim('air',1);b.onGround=false}if(t>28&&!b.onGround)b.strike(-26,-28,52,28,1.1,{knock:1});
    if(t>28&&b.onGround){b.vx=0;if(!b.landed){b.landed=1;b.lt=t;quake(b.x,b.y,5);b.anim('idle',1)}if(t>b.lt+30)return true}return t>170},
  web(b,t,p){if(t===0){b.anim('atk2',1);b.tele=18}b.vx*=.8;if(t===20||t===32||t===44){shoot('web',b.x+b.face*30,b.y-22,p,2.6,b.dmg*.5,{slow:1});AU.sfx('hiss')}return t>64},
  brood(b,t){b.vx*=.8;if(t===0){b.anim('atk2',1);b.sum++;AU.sfx('broar')}if(t===20)for(let i=-1;i<=1;i++)spawnEnemy('spider',b.x+i*50,b.y-4).act=true;return t>44},
  rain(b,t,p){if(t===0){b.anim('atk',1);AU.sfx('hiss')}b.vx*=.8;if(t%12===0&&t<60)zone(p.x+rnd(-60,60),b.y,22,40,b.dmg*.7,'venom',36,26);return t>70}},
 ignis:{
  pick(b,p,ad){if(b.ph>1&&chance(.3))return'meteor';const r=Math.random();return r<.3?'volley':r<.55?'pillars':r<.8?'dash':'blink'},
  volley(b,t,p){if(t===0){b.anim('atk',1);b.tele=22}b.vx*=.85;if(t===24||t===36||t===48||(b.ph>1&&t===60)){shoot('fireball',b.x+b.face*16,b.y-24,p,3,b.dmg*.7,{r:5});AU.sfx('fire')}return t>78},
  pillars(b,t,p){if(t===0){b.anim('atk2',1);AU.sfx('warn')}b.vx*=.85;if(t===10||t===28||t===46||(b.ph>1&&t===64))zone(p.x+p.vx*14,G.arenaG,26,70,b.dmg*.9,'pillar',34,24);return t>92},
  dash(b,t,p){if(t===0){b.anim('dash',1);b.tele=18;b.ty=p.y-2}if(t<18){b.vx*=.8;b.hyT=b.ty}else if(t<44){b.vx=b.face*5;b.strike(-6,-36,32,36,1.2,{knock:1});if(t%5===0)zone(b.x,G.arenaG,20,26,b.dmg*.5,'fire',0,60);if(b.x<=G.lock.x0+9||b.x>=G.lock.x1-9)return true}else{b.vx*=.8;b.hyT=null}return t>62},
  blink(b,t,p){b.vx*=.8;if(t===0){AU.sfx('vanish');sparks(b.x,b.y-20,14,'fire')}if(t<12)b.alpha=1-t/12;if(t===12)b.x=clamp(p.x+(chance(.5)?90:-90),G.lock.x0+30,G.lock.x1-30);if(t>12)b.alpha=Math.min(1,(t-12)/10);
    if(t===22){b.face=p.x>b.x?1:-1;ring(b.x,b.y-20,'fire');AU.sfx('fire');b.strike(-30,-50,60,56,1,{knock:1})}return t>34},
  meteor(b,t,p){b.vx*=.8;if(t===0){b.anim('atk2',1);AU.sfx('broar');G.shake=4}if(t%10===0&&t<70)zone(rnd(G.lock.x0+20,G.lock.x1-20),G.arenaG,24,60,b.dmg*.8,'pillar',40,22);return t>92}},
 glacius:{
  pick(b,p,ad){if(b.ph>1&&chance(.25))return'rain';if(ad>130)return chance(.5)?'roll':'spikes';const r=Math.random();return r<.4?'smash':r<.7?'spikes':'roll'},
  smash(b,t){if(t===0){b.anim('atk',1);b.tele=22}b.vx*=.8;if(t===24)AU.sfx('sw_heavy');if(t>=24&&t<32)b.strike(4,-48,50,48,1.3,{knock:1});if(t===27){quake(b.x+b.face*34,b.y,6);shock(b.x+b.face*30,b.y,b.face,b.dmg*.8);zone(b.x+b.face*56,b.y,24,34,b.dmg*.8,'ice',6,30)}return t>64},
  spikes(b,t){if(t===0){b.anim('atk2',1);b.tele=22}b.vx*=.8;if(t===24){for(let i=1;i<=(b.ph>1?8:5);i++)zone(b.x+b.face*(20+i*26),b.y,22,34,b.dmg*.8,'ice',i*7,30);AU.sfx('ice')}return t>84},
  roll(b,t){if(t===0){b.anim('roar',1);b.tele=24;b.bn=0}if(t<24){b.vx*=.8;return false}if(t===24)b.anim('roll',1);b.vx=b.face*4;b.strike(-16,-30,32,30,1.1,{knock:1});if(t%6===0)dust(b.x,b.y,2);
    if(b.x<=G.lock.x0+9||b.x>=G.lock.x1-9||b.hitWall){b.face*=-1;b.x+=b.face*4;b.bn++;b.hs.clear();G.shake=5;AU.sfx('stomp');if(b.bn>=(b.ph>1?3:2)){b.vx=0;b.stunned(70);return true}}return t>420},
  rain(b,t){b.vx*=.8;if(t===0){b.anim('roar',1);AU.sfx('broar');G.shake=5}if(t%9===0&&t>10&&t<90)G.shots.push({kind:'icicle',x:rnd(G.lock.x0+16,G.lock.x1-16),y:G.cam.y-10,vx:0,vy:2,g:.12,dmg:b.dmg*.7,from:'e',life:200,r:4,t:0});return t>100}},
 malgrim:{
  pick(b,p,ad){if(b.ph>1&&chance(.3))return'shadow';if(ad>100)return chance(.5)?'lunge':'wave';const r=Math.random();return r<.45?'combo':r<.7?'lunge':'wave'},
  combo(b,t,p){b.vx*=.82;if(t===0){b.anim('atk',1);b.tele=16}if(t===18){b.vx=b.face*2.4;AU.sfx('sw_enemy')}if(t>=18&&t<26)b.strike(2,-44,46,44,1,{});
    if(t===40){b.face=p.x>b.x?1:-1;b.anim('atk',1);b.hs.clear()}if(t===58){b.vx=b.face*2.4;AU.sfx('sw_enemy')}if(t>=58&&t<66)b.strike(2,-44,46,44,1,{});
    if(t===80){b.face=p.x>b.x?1:-1;b.anim('atk3',1);b.hs.clear();b.tele=20}if(t===101)AU.sfx('sw_heavy');if(t>=101&&t<110)b.strike(2,-50,52,50,1.5,{knock:1});if(t===104)quake(b.x+b.face*34,b.y,6);return t>146},
  lunge(b,t){if(t===0){b.anim('atk2',1);b.tele=18}if(t<18)b.vx*=.8;if(t===18){b.vx=b.face*6;AU.sfx('sw_heavy')}if(t>=18&&t<34)b.strike(0,-26,50,16,1.2,{knock:1});if(t>=34)b.vx*=.8;return t>62},
  wave(b,t){b.vx*=.8;if(t===0){b.anim('atk',1);b.tele=16}if(t===18||(b.ph>1&&t===40)){G.shots.push({kind:'wave',set:'dark',x:b.x+b.face*20,y:b.y-18,vx:b.face*3.6,vy:0,dmg:b.dmg*.9,from:'e',life:120,r:13,g:0,t:0,pierce:1,ghost:1,knock:1});AU.sfx('sp_sam')}if(b.ph>1&&t===22)b.anim('atk',1);return t>(b.ph>1?74:54)},
  shadow(b,t,p){b.vx*=.6;const k=t%44;if(t>=132){b.alpha=1;return true}if(k===0){AU.sfx('vanish');sparks(b.x,b.y-20,10,'dark')}if(k<10)b.alpha=1-k/10;
    if(k===12){b.x=clamp(p.x-p.face*40,G.lock.x0+16,G.lock.x1-16);b.face=p.x>b.x?1:-1;b.anim('atk',1);b.hs.clear();b.tele=14}if(k>=12)b.alpha=Math.min(1,(k-12)/6);if(k===28){b.vx=b.face*2;AU.sfx('sw_enemy')}if(k>=28&&k<36)b.strike(2,-44,46,44,1.1,{});return false}},
};

/* ===== DRAVOK THE ANCIENT DRAGON: three phases, cinematic death ===== */
function dspr(c,s,x,y,d,rot){c.save();c.translate(Math.round(x),Math.round(y));if(d<0)c.scale(-1,1);if(rot)c.rotate(rot);c.drawImage(s,-s.ax,-s.ay);c.restore()}
function dragonGeo(D){const d=D.dir,n0=[D.x+d*40,D.y-12],H=[D.hx,D.hy],C=[(n0[0]+H[0])/2-d*8,Math.min(n0[1],H[1])-26],neck=[];
  for(let i=0;i<6;i++){const u=(i+.6)/6.6,a=(1-u)*(1-u),b=2*u*(1-u),cc=u*u;neck.push([a*n0[0]+b*C[0]+cc*H[0],a*n0[1]+b*C[1]+cc*H[1]])}
  const tail=[];let tx=D.x-d*42,ty=D.y+2;for(let i=0;i<10;i++){const a=D.tailA+i*D.tailCurl+Math.sin(G.time*.06+i*.6)*.1;tx-=d*Math.cos(a)*10;ty+=Math.sin(a)*10;if(ty>D.gy-5)ty=D.gy-5;tail.push([tx,ty])}
  return{n0,neck,tail,C,H}}
/* neck/tail tubes: dense disc stamps along the curve, outline pass first, then fill */
function dragonTube(c,P,flash,d,down,R){const S=(R||DRG).disc;for(const q of P)dspr(c,S[q[2]].out,q[0],q[1],d);for(const q of P){const s=S[q[2]].fill;dspr(c,flash?(s._w||(s._w=tint(s,'#ffffff'))):s,q[0],q[1],d)}
  if(flash)return;for(let i=0;i<P.length;i++){const q=P[i],a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;let nx=-ty*d,ny=tx*d;if(down&&ny<0){nx=-nx;ny=-ny}const r=q[2],s=S[r].bel[i&1];c.drawImage(s,Math.round(q[0]+nx*r*.5-s.ax),Math.round(q[1]+ny*r*.5-s.ay))}}
function drawDragon(c,D){const d=D.dir,g=dragonGeo(D),R=(D.c&&window.DRGX&&DRGX[D.c.pal])||(D.c&&D.c.pal==='silver'?DRGS:DRG),wfi=[0,1,2,3,2,1][Math.floor(D.wf)%6],a=D.alpha===undefined?1:D.alpha;if(a<=0)return;if(a<1)c.globalAlpha=a;
  const W=(s,f)=>f>0?(s._w||(s._w=tint(s,'#ffffff'))):s,tuck=D.fly?-9:0;
  dspr(c,R.wingB[wfi],D.x-d*12,D.y-18,d);dspr(c,R.legB2,D.x-d*32,D.y+6+tuck,d);dspr(c,R.legF2,D.x+d*22,D.y+6+tuck,d);
  // tail: resample the chain into a tapering tube
  const tp=[[D.x-d*38,D.y+2]].concat(g.tail),T=[];for(let i=0;i<tp.length-1;i++)for(let k=0;k<3;k++){const u=k/3,q=[tp[i][0]+(tp[i+1][0]-tp[i][0])*u,tp[i][1]+(tp[i+1][1]-tp[i][1])*u];T.push([q[0],q[1],Math.max(2,Math.round(8-(i*3+k)*.2))])}
  for(let i=2;i<T.length-4;i+=4)dspr(c,R.spike[i<12?1:0],T[i][0]+d*2,T[i][1]-T[i][2]+1,d);
  const L=T[T.length-1];dspr(c,R.tip,L[0],L[1],-d);dragonTube(c,T,D.flashB,d,1,R);
  dspr(c,W(R.body,D.flashB),D.x,D.y,d);
  // neck: quadratic curve from chest to skull, 15 stamps tapering 9 -> 6
  const N=[],n0=g.n0,C=g.C,H=[D.hx-d*6,D.hy+2];for(let i=0;i<15;i++){const u=i/14,A=(1-u)*(1-u),Bq=2*u*(1-u),Cq=u*u;N.push([A*n0[0]+Bq*C[0]+Cq*H[0],A*n0[1]+Bq*C[1]+Cq*H[1],Math.round(9-u*3)])}
  for(let i=2;i<N.length-1;i+=3)dspr(c,R.spike[i<8?2:1],N[i][0]-d*(N[i][2]-2),N[i][1]-N[i][2]+2,d);
  dragonTube(c,N,D.flashB,d,0,R);
  const n5=g.neck[5],ha=clamp(Math.atan2(D.hy-n5[1],d*(D.hx-n5[0])),-1,1);dspr(c,W(R.head[D.jaw|0],D.flashH),D.hx,D.hy,d,ha*.6);
  if(SAVE.set.q>0&&R.glow){const e=R.eye,ca=Math.cos(ha*.6),sa=Math.sin(ha*.6),ex=D.hx+d*(e[0]*ca-e[1]*sa),ey=D.hy+(e[0]*sa+e[1]*ca),gs=R.glow;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(a<1?a:1)*(.55+.25*Math.sin(G.time*.2));c.drawImage(gs,Math.round(ex-7),Math.round(ey-7));c.restore();if(a<1)c.globalAlpha=a}
  dspr(c,R.legB,D.x-d*24,D.y+8+tuck,d);dspr(c,R.legF,D.x+d*30,D.y+8+tuck,d);dspr(c,R.wing[wfi],D.x-d*2,D.y-14,d);c.globalAlpha=1}
class Dragon extends Enemy{
  constructor(type,x,y,o){super(type,x,y,o);const A=G.lock;this.x0=A.x0;this.x1=A.x1;this.gy=y;this.homeX=A.x1-100;this.x=A.x1+150;this.y=y-150;this.dir=-1;this.st='intro';this.t=0;this.mv=null;this.gap=60;this.jaw=0;this.wf=0;this.tailA=.2;this.tailCurl=.05;this.flashH=0;this.flashB=0;
    this.stagMax=this.stag=this.maxHp*.1;this.hx=this.x-80;this.hy=this.y-40;this.hr=.12;this.fly=1;this.w=88;this.h=48;this.act=true;this.ph=1;this.noStag=0;this.rage=0;this.apoc=0;this.apN=0}
  box(){return[this.x-44,this.y-24,88,48]}
  boxes(){return[{b:[this.dir>0?this.hx-2:this.hx-44,this.hy-16,46,28],m:1.5},{b:this.box(),m:1}]}
  rest(){return[this.x+this.dir*84,this.y-44+Math.sin(G.time*.04)*3]}
  mouth(){return[this.hx+this.dir*40,this.hy+4]}
  headHit(mul){const b=this.boxes()[0].b;for(const q of G.players)if(q.alive&&!this.hs.has(q)&&ovl(b,q.box())){this.hs.add(q);q.hurt(this.dmg*mul,this.dir*4,-3.5,this,{knock:1})}}
  pick(p){const ad=Math.abs(p.x-this.x),front=(p.x-this.x)*this.dir>0,L=['bite','breath','slam'];if(!front||ad<70)return chance(.65)?'tail':'slam';if(ad<160)L.push('bite');if(this.ph>=2)L.push('volley','flight');if(this.ph>=3)L.push('firewave','meteor','firewave');if(this.rage)L.push('volley','bite','meteor');let n;do{n=pick(L)}while(n===this.last);this.last=n;return n}
  update(){this.t++;this.at++;if(this.flashH>0)this.flashH--;if(this.flashB>0)this.flashB--;if(this.burn>0)this.burn--;const p=this.target(),d=this.dir,np=this.c.phases||3,r=this.hp/this.maxHp;const ph=np===4?(r<.25?4:r<.5?3:r<.75?2:1):(r<.33?3:r<.66?2:1);
    if(ph!==this.ph&&this.st!=='intro'&&this.st!=='dead'){this.ph=ph;if(np===4&&ph>=3&&!this.rage){this.rage=1;AU.sfx('roar');G.shake=10;label('RAGE',this.x,this.y-70,'#ff4a3a',2);for(let i=0;i<30;i++)fireP(this.x+rnd(-50,50),this.y+rnd(-30,20),2,'fire',3);this.mv=null;this.gap=10}
      if(np===4&&ph===4){this.apoc=1;this.mv=null;this.gap=1}}
    if(this.rage&&SAVE.set.q>0&&G.time%2===0&&this.st!=='dead')fireP(this.x+rnd(-40,40),this.y+rnd(-20,10),1,'fire',1.2);
    if(this.rage&&G.time%40<4)this.flashB=Math.max(this.flashB,1);
    let ht=this.rest();this.hr=.1;
    if(this.st==='dead'){this.death();return}
    if(this.st==='intro'){if(this.t<100){this.x+=(this.homeX-this.x)*.05;this.y+=(this.gy-110-this.y)*.05;this.wf=(G.time*.22)%6;if(this.t%16===0)AU.sfx('flap')}
      else if(this.t<130){this.y+=(this.gy-44-this.y)*.25;this.wf=3;if(this.t===128)quake(this.x,this.gy,8)}
      else{this.y=this.gy-44;this.fly=0;if(this.t===135){AU.sfx('roar');G.shake=9}if(this.t<200){ht=[this.x+d*70,this.y-84];this.jaw=2;if(this.t%4===0)G.shake=Math.max(G.shake,3)}else{this.jaw=0;this.st='idle';this.gap=40}}}
    else if(this.st==='stun'){ht=[this.x+d*70,this.gy-12];this.jaw=0;this.hr=.2;if(this.t>this.stun){this.st='idle';this.gap=30;AU.sfx('broar')}}
    else if(this.mv){const r=DMOVES[this.mv.n](this,this.mv.t++,p||this);if(r===true){this.mv=null;this.gap=Math.round((this.ph>=3?rndi(20,40):this.ph===2?rndi(36,60):rndi(50,80))*(this.rage?.6:1)*DF().cd);this.jaw=0}else if(r)ht=r}
    else{if(p)ht[1]+=clamp((p.y-30-ht[1])*.2,-10,14);if(--this.gap<=0&&p){let n;if(this.apoc){this.apoc=0;n='apocalypse'}else{n=this.pick(p);if(this.ph===4&&++this.apN>=4){this.apN=0;n='apocalypse'}}this.mv={n,t:0};this.hs.clear()}}
    this.hx+=(ht[0]-this.hx)*this.hr;this.hy+=(ht[1]-this.hy)*this.hr;if(this.hy>this.gy-8)this.hy=this.gy-8;
    if(!this.fly&&this.st!=='intro'&&!(this.mv&&this.mv.n==='slam'))this.wf=2.4+Math.sin(G.time*.05)*.5;
    if(!this.fly){const b=this.box();for(const q of G.players)if(q.alive&&ovl(b,q.box())){q.x=q.x>this.x?this.x+50:this.x-50;q.vx=0}}}
  hit(o){if(this.st==='dead'||this.st==='intro')return 0;let d=o.dmg;if(this.st==='stun')d=Math.round(d*1.3);this.hp-=d;if(o.weak)this.flashH=6;else this.flashB=6;
    const bx=o.weak?this.hx+this.dir*20:clamp(o.src?o.src.x:this.x,this.x-40,this.x+40),by=o.weak?this.hy-18:this.y-30;num(bx,by,d,o.crit?'#ffe27a':o.weak?'#ff9a4a':'#ffffff',o.crit?2:1);
    if(this.hp<=0){this.hp=0;this.st='dead';this.t=0;this.mv=null;G.freeze=0;AU.music(null);AU.sfx('roar');SAVE.stats.kills++;G.stats.kills++;gainExp(this.c.exp);for(const s of G.shots)if(s.from==='e')s.life=0;G.zones.length=0;return d}
    if(!this.fly&&!this.noStag){this.stag-=d*(o.weak?1.5:1)*(o.heavy?1.4:1);if(this.stag<=0&&this.st!=='stun'){this.stag=this.stagMax;this.st='stun';this.t=0;this.stun=150;this.mv=null;if(this.flipped){this.dir*=-1;this.flipped=0}label((this.c.dn||(this.c.pal==='silver'?'AURELIA':'DRAVOK'))+' IS DOWN!',this.x,this.y-70,'#ffe27a',2);AU.sfx('stomp');G.shake=8;this.y=this.gy-44;this.tailA=.2;this.tailCurl=.05}}
    return d}
  death(){const t=this.t;G.slowmo=t<240;this.jaw=2;this.fly=0;
    if(t<200){this.hx+=((this.x+this.dir*(70+Math.sin(t*.2)*30))-this.hx)*.2;this.hy+=((this.y-60+Math.cos(t*.27)*30)-this.hy)*.2;this.y+=(this.gy-44-this.y)*.1;this.wf=(t*.3)%6;
      if(t%7===0){const g=dragonGeo(this),q=pick([[this.x+rnd(-40,40),this.y+rnd(-20,20)],...g.neck,[this.hx+this.dir*20,this.hy]]);ring(q[0],q[1],'fire');sparks(q[0],q[1],8,'fire',3);if(t%14===0)AU.sfx('boom');G.shake=Math.max(G.shake,4)}if(t%60===30)AU.sfx('broar')}
    else if(t<260){this.hx+=((this.x+this.dir*80)-this.hx)*.1;this.hy+=((this.gy-10)-this.hy)*.12;this.y+=(this.gy-30-this.y)*.05;this.jaw=0;this.wf=3;if(t===200){AU.sfx('stomp');G.shake=8}}
    if(t===260){AU.sfx('bigboom');G.flash=40;G.shake=14;ring(this.x,this.y,'big');ring(this.hx,this.hy,'big');for(let i=0;i<40;i++)fireP(this.x+rnd(-60,60),this.y+rnd(-30,20),2,'fire',3);dropLoot(this.x,this.gy-10,this.c.gold)}
    if(t>260)this.alpha=Math.max(0,1-(t-260)/50);if(t>320){this.gone=true;G.slowmo=false}}
  draw(c){drawDragon(c,this);if(this.mv&&this.mv.t<24&&(G.time&2))c.drawImage(SPR.bang,Math.round(this.hx+this.dir*20-2),Math.round(this.hy-34))}
}
const DMOVES={
 bite(D,t,p){const d=D.dir;if(t===0)AU.sfx('warn');if(t<26){D.jaw=2;D.hr=.15;return[D.x+d*50,D.y-74]}
  if(t===26){const n0=[D.x+d*40,D.y-12];let bx=p.x-d*30,by=p.y-12;const dd=Math.hypot(bx-n0[0],by-n0[1]);if(dd>130){bx=n0[0]+(bx-n0[0])/dd*130;by=n0[1]+(by-n0[1])/dd*130}D.bt=[bx,Math.min(by,D.gy-12)];D.hs.clear();AU.sfx('broar')}
  if(t<36){D.hr=.42;D.jaw=2;D.headHit(1.1);return D.bt}if(t===36){D.jaw=0;AU.sfx('hit2');G.shake=Math.max(G.shake,4);dust(D.hx+d*30,D.gy,6)}if(t<70){D.hr=.3;D.jaw=0;return D.bt}return t>84},
 breath(D,t,p){const d=D.dir;if(t===0)AU.sfx('warn');if(t<40){D.jaw=1;D.hr=.12;const m=D.mouth();if(t%2===0){const a=rnd(TAU);pt(m[0]+Math.cos(a)*24,m[1]+Math.sin(a)*24,-Math.cos(a)*1.6,-Math.sin(a)*1.6,12,PC.fire,1,0,1)}return[D.x+d*60,D.y-80]}
  if(t===40)AU.sfx('breath');const dur=D.ph===3?130:96;
  if(t<40+dur){D.jaw=2;D.hr=.1;const u=(t-40)/dur,far=d<0?D.x0+10:D.x1-10,near=D.x+d*120,bx=near+(far-near)*(D.ph===3?(u<.5?u*2:2-u*2):u),m=D.mouth();
    for(let i=0;i<3;i++)pt(m[0],m[1],(bx-m[0])/22+rnd(-.4,.4),(D.gy-6-m[1])/22+rnd(-.3,.3),22,PC.fire,chance(.5)?3:2,0,1);if(t%3===0&&t>50)zone(bx,D.gy,30,30,D.dmg*.55,'fire',0,18);if(t%20===0){G.shake=Math.max(G.shake,2);if(t>60)AU.sfx('fire')}return[D.x+d*76,D.y-28]}
  return t>40+dur+26},
 slam(D,t){if(t===0)AU.sfx('warn');if(t<30){D.y+=(D.gy-72-D.y)*.12;D.wf=.5;return[D.x+D.dir*60,D.y-70]}if(t<36){D.y+=(D.gy-44-D.y)*.5;D.wf=3}
  if(t===36){D.y=D.gy-44;quake(D.x+D.dir*30,D.gy,9);shock(D.x+D.dir*50,D.gy,D.dir,D.dmg*.7);shock(D.x-D.dir*50,D.gy,-D.dir,D.dmg*.7);for(let i=0;i<(D.ph>1?5:3);i++)G.shots.push({kind:'rock',x:rnd(D.x0+20,D.x1-20),y:G.cam.y-10-i*26,vx:0,vy:2,g:.12,dmg:D.dmg*.5,from:'e',life:200,r:5,t:0})}
  return t>74},
 tail(D,t,p){if(t===0)AU.sfx('warn');if(t<18){D.tailA+=(-1.3-D.tailA)*.2;D.tailCurl=-.02;return[D.x+D.dir*40,D.y-70]}
  if(t===18){if((p.x-D.x)*D.dir>0){D.dir*=-1;D.flipped=1;D.hx=D.x+D.dir*60;dust(D.x,D.gy,10)}AU.sfx('flap');D.hs.clear()}
  if(t<40){D.tailA+=(.5-D.tailA)*.24;D.tailCurl=.04;if(t>21){const g=dragonGeo(D);for(const q of G.players){if(!q.alive||D.hs.has(q))continue;const b=q.box();for(const s of g.tail)if(circRect(s[0],s[1],9,b)){D.hs.add(q);q.hurt(D.dmg*.9,-D.dir*4.5,-4,D,{knock:1});break}}}if(t===30)quake(D.x-D.dir*100,D.gy,6)}
  else{D.tailA+=(.2-D.tailA)*.1;D.tailCurl=.05}
  if(t===66&&D.flipped){D.dir*=-1;D.flipped=0;D.hx=D.x+D.dir*60;dust(D.x,D.gy,8)}return t>78},
 volley(D,t,p){const n=D.ph===3?5:3,k=t-24;D.hr=.15;if(k>=0&&k%16===0&&k/16<n){const m=D.mouth();shoot('fireball',m[0],m[1],p,3.3,D.dmg*.6,{r:5});AU.sfx('fire');D.jaw=2}else if(k%16===8)D.jaw=1;return t>24+n*16+16?true:[D.x+D.dir*66,D.y-64]},
 flight(D,t){const passes=D.ph===3?3:2;if(t===0){D.fly=1;D.pass=0;D.landing=0;AU.sfx('flap');D.noStag=1}D.wf=(t*.25)%6;if(t%14===0)AU.sfx('flap');
  if(t<50){D.y+=(D.gy-150-D.y)*.07;return[D.x+D.dir*80,D.y-20]}
  if(D.pass<passes){const tx=D.dir<0?D.x0-70:D.x1+70;D.x+=D.dir*3.3;D.y+=(D.gy-140-D.y)*.1;D.jaw=2;
    if(t%13===0&&D.x>D.x0+10&&D.x<D.x1-10){const m=D.mouth();G.shots.push({kind:'fireball',x:m[0],y:m[1],vx:D.dir*.8,vy:3.4,dmg:D.dmg*.6,from:'e',life:160,r:5,g:0,t:0,zone:{w:30,h:26,life:64}});AU.sfx('fire')}
    if((D.dir<0&&D.x<tx)||(D.dir>0&&D.x>tx)){D.pass++;D.dir*=-1;D.hx=D.x+D.dir*60}return[D.x+D.dir*70,D.y+26]}
  if(!D.landing){D.landing=1;D.lt=t;D.homeX=D.dir<0?D.x1-100:D.x0+100}
  const lt=t-D.lt;D.x+=(D.homeX-D.x)*.08;if(lt<40)D.y+=(D.gy-120-D.y)*.1;else{D.y+=(D.gy-44-D.y)*.3;D.wf=3}
  if(lt>=52){D.y=D.gy-44;D.x=D.homeX;D.fly=0;quake(D.x,D.gy,9);shock(D.x+D.dir*50,D.gy,D.dir,D.dmg*.7);D.landing=0;D.noStag=0;D.st='stun';D.t=0;D.stun=90;D.mv=null;D.gap=30;D.jaw=0;return}
  return[D.x+D.dir*80,D.y-20]},
 firewave(D,t){if(t===0){AU.sfx('roar');G.shake=8}if(t<40){D.jaw=2;if(t%4===0)G.shake=Math.max(G.shake,3);return[D.x+D.dir*60,D.y-84]}
  if(t===45||t===90||t===135){G.shots.push({kind:'firewall',x:D.x+D.dir*70,y:D.gy,vx:D.dir*2.5,vy:0,dmg:D.dmg*.8,from:'e',life:230,r:8,h:38,g:0,t:0,pierce:1,ghost:1,knock:1});AU.sfx('breath');D.jaw=2}
  D.hr=.2;return t>170?true:[D.x+D.dir*76,D.y-20+(t%45<12?0:-20)]},
 /* RED DRAGON APOCALYPSE: the dragon climbs to the centre of the arena, the sky burns, fire pillars rake the floor,
    two fire walls close in from both edges, then the dragon dives. Pillars are telegraphed, walls can be jumped: hard, never unfair. */
 apocalypse(D,t,p){const cx=(D.x0+D.x1)/2;
  if(t===0){AU.sfx('roar');G.shake=12;G.flash=18;D.fly=1;D.noStag=1;label('RED DRAGON APOCALYPSE',cx,D.gy-120,'#ff4a3a',2);for(const q of G.players)q.inv=Math.max(q.inv,40)}
  D.wf=(t*.3)%6;if(t%12===0)AU.sfx('flap');D.jaw=2;
  if(t<70){D.x+=(cx-D.x)*.08;D.y+=(D.gy-150-D.y)*.08;if(t%6===0&&SAVE.set.q>0)fireP(cx+rnd(-120,120),G.cam.y+rnd(0,20),2,'fire',2);return[D.x+D.dir*40,D.y+20]}
  if(t<230){if(t%4===0)G.shake=Math.max(G.shake,2);if(SAVE.set.q>0&&t%2===0)pt(rnd(D.x0,D.x1),G.cam.y-4,rnd(-.3,.3),rnd(1.5,2.8),rndi(20,40),PC.fire,2,0,1);
    if(t%14===0){zone(chance(.4)?p.x+rnd(-24,24):rnd(D.x0+16,D.x1-16),D.gy,24,70,D.dmg*.7,'pillar',40,22)}
    if(t===90||t===160){for(const s of[-1,1])G.shots.push({kind:'firewall',x:s<0?D.x0+10:D.x1-10,y:D.gy,vx:-s*2.1,vy:0,dmg:D.dmg*.8,from:'e',life:150,r:8,h:34,g:0,t:0,pierce:1,ghost:1,knock:1});AU.sfx('breath')}
    if(t%30===0){const m=D.mouth();shoot('fireball',m[0],m[1],p,3.6,D.dmg*.6,{r:5});AU.sfx('fire')}
    D.x+=(cx+Math.sin(t*.05)*60-D.x)*.06;return[D.x+D.dir*50,D.y+30]}
  if(t<250){D.y+=(D.gy-120-D.y)*.1;return[D.x+D.dir*60,D.y-20]}
  if(t<262){D.y+=(D.gy-44-D.y)*.5;D.wf=3}
  if(t===262){D.y=D.gy-44;D.fly=0;D.noStag=0;D.homeX=D.x;quake(D.x,D.gy,12);shock(D.x+D.dir*50,D.gy,D.dir,D.dmg*.8);shock(D.x-D.dir*50,D.gy,-D.dir,D.dmg*.8);for(let i=0;i<7;i++)G.shots.push({kind:'rock',x:rnd(D.x0+20,D.x1-20),y:G.cam.y-10-i*22,vx:0,vy:2,g:.12,dmg:D.dmg*.5,from:'e',life:200,r:5,t:0});AU.sfx('bigboom');G.flash=20;
    D.st='stun';D.t=0;D.stun=110;D.mv=null;D.gap=30;D.jaw=0;label('STRIKE NOW!',D.x,D.y-70,'#ffe27a',2);return true}
  return t>262},
 meteor(D,t,p){if(t===0){AU.sfx('roar');G.shake=8}D.jaw=2;if(t%4===0&&t<60)G.shake=Math.max(G.shake,2);if(t>10&&t%9===0&&t<90)zone(chance(.35)?p.x+rnd(-20,20):rnd(D.x0+16,D.x1-16),D.gy,24,64,D.dmg*.7,'pillar',44,22);return t>110?true:[D.x+D.dir*56,D.y-86]},
};

/* ===== level flow, main loop, world renderer, HUD ===== */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let LC=null,LX=null,WB=null,WX=null,VIG={};const ZMIN=.6,COOP_SPAN=340;
function applyView(){const z=G.zoom||1;G.VW=Math.ceil(G.SW/z);G.VH=Math.ceil(G.SH/z)}
/* ---------- LANDSCAPE ONLY ----------
   The game is always laid out in landscape. If the physical viewport is portrait (the phone's rotation lock is on, or the
   browser refused screen.orientation.lock), the whole page is rotated 90 degrees with CSS so the player still sees a
   landscape game without touching any setting. VP holds the logical (landscape) size; --vw/--vh replace vw/vh in the CSS;
   touch coordinates are mapped back through toLogical(). Setting autoRot=0 in Settings turns this off. */
const VP={w:innerWidth,h:innerHeight,rot:false};
function vpUpdate(){const pw=innerWidth,ph=innerHeight,touch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window,allow=!(typeof SAVE!=='undefined'&&SAVE.set&&SAVE.set.autoRot===0);
  const want=ph>pw*1.1&&touch&&allow;VP.rot=want;VP.w=want?ph:pw;VP.h=want?pw:ph;const d=document.documentElement,b=document.body;
  d.classList.toggle('vrot',want);d.style.setProperty('--vw',VP.w/100+'px');d.style.setProperty('--vh',VP.h/100+'px');
  if(want){b.style.width=ph+'px';b.style.height=pw+'px';b.style.transform=`rotate(-90deg) translate(-${ph}px,0)`}else{b.style.width='';b.style.height='';b.style.transform=''}
  d.classList.toggle('shortH',VP.h<=420);d.classList.toggle('shortH2',VP.h<=520);d.classList.toggle('wideW',VP.w>=700)}
function toLogical(cx,cy){return VP.rot?[innerHeight-cy,cx]:[cx,cy]}
function tryLock(){try{const o=screen.orientation;if(o&&o.lock)return o.lock('landscape').then(()=>true,()=>false)}catch(e){}return Promise.resolve(false)}
function resize(){vpUpdate();const w=VP.w,h=VP.h,dpr=Math.min(devicePixelRatio||1,3),port=h>w*1.1;G.portrait=port;const cw=w,ch=port?Math.round(w*.62):h;
  let s=Math.max(1,Math.round(ch*dpr/(port?170:184))),VH=Math.ceil(ch*dpr/s),VW=Math.ceil(cw*dpr/s);if(VW>480){s=Math.ceil(cw*dpr/480);VH=Math.ceil(ch*dpr/s);VW=Math.ceil(cw*dpr/s)}
  /* setting a canvas size empties it (a black flash), also when the size is the same; one fullscreen change calls this many times.
     So: same size = keep the picture; new size = carry the old picture over until the next frame is drawn. */
  const cs=cw+'px',hs=ch+'px';if(CV.style.width!==cs)CV.style.width=cs;if(CV.style.height!==hs)CV.style.height=hs;G.cssH=ch;
  if(!WB||CV.width!==VW||CV.height!==VH||G.SW!==VW||G.SH!==VH){let old=null;if(WB&&CV.width&&CV.height)try{old=mkCanvas(CV.width,CV.height);old.getContext('2d').drawImage(CV,0,0)}catch(e){old=null}
    CV.width=VW;CV.height=VH;CX.imageSmoothingEnabled=false;if(old)try{CX.drawImage(old,0,0,VW,VH);old.width=old.height=0}catch(e){}
    G.SW=VW;G.SH=VH;const mw=Math.ceil(VW/ZMIN)+2,mh=Math.ceil(VH/ZMIN)+2;WB=mkCanvas(mw,mh);WX=ctx2d(WB);LC=mkCanvas(mw,mh);LX=ctx2d(LC);VIG={};G.redraw=1}
  applyView();document.body.classList.toggle('port',port);if(typeof UI!=='undefined'&&UI.layoutTouch){UI.layoutTouch();UI.touchVis()}}
function setQuality(){const q=clamp(SAVE.set.q|0,0,3);SAVE.set.q=q;G.pcap=[70,220,500,900][q];G.pq=[.45,.8,1.2,1.6][q]}
function bakeHero(ch){const e=(NET.on&&NET.role==='guest'&&NET.eqOv&&NET.eqOv[ch])||SAVE.eq[ch],key=e.sword+'|'+e.armor+(window.MWU&&MWU.lookKey?MWU.lookKey(ch):'');if(HKEY[ch]===key&&HSHEET[ch])return;const H=HERO[ch];let R=H.rig(SWORDS[e.sword],ARMORS[e.armor]);if(window.MWU&&MWU.dress)R=MWU.dress(ch,R,e);HSHEET[ch]=bakeAll(R,H.anims,HFW,HFH,HOX,HOY);HKEY[ch]=key;if(window.MWU&&MWU.dressed)MWU.dressed(ch,H,e,R)}
function computeMask(L){const w=L.w,h=L.h,t=L.t,sol=(x,y)=>x<0||x>=w||y>=h?1:y<0?0:(t[y*w+x]===1||t[y*w+x]===6);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(t[y*w+x]===1)L.mask[y*w+x]=(sol(x,y-1)?0:1)|(sol(x+1,y)?0:2)|(sol(x,y+1)?0:4)|(sol(x-1,y)?0:8)}
async function startLevel(i){if(NET.on){G.coop=true;IN.coop=false;if(NET.role==='host')NET.hostStart(i)}G.state='load';UI.show('load',i);AU.music(null);await sleep(30);
  const L=buildLevel(i),st=STAGES[i],chars=(window.DS4&&DS4.roster)?DS4.roster():(G.coop?['sam','sya']:[SAVE.char]),arts=new Set();
  for(const e of L.en)arts.add(ENEMY[e.type].art);for(const A of L.arenas){const c=ENEMY[A.key];if(c&&c.art)arts.add(c.art);if(c&&c.split)arts.add(ENEMY[c.split].art)}
  if(st.pool)for(const k of st.pool.concat(st.minis||[])){const c=ENEMY[k];if(c.art)arts.add(c.art);if(c.split)arts.add(ENEMY[c.split].art)}
  {const SUMN={grukk:'goblin',arachne:'spider'},chk=k=>{const c=ENEMY[k];if(!c)return;const b=String(c.art||k).split('@')[0],m=SUMN[k]||SUMN[b];if(m&&MODE(i)!=='duel')arts.add(ENEMY[m].art)};chk(st.boss);for(const e of L.en)chk(e.type);for(const A of L.arenas)chk(A.key);if(st.minis)st.minis.forEach(chk)}
  for(const k in ESHEET)if(!arts.has(k))delete ESHEET[k];
  const jobs=[...arts].filter(k=>!ESHEET[k]);let done=0;const total=jobs.length+chars.length+2,prog=()=>UI.loadProg(++done/total);
  for(const ch of chars){bakeHero(ch);prog();await sleep(0)}
  for(const k of jobs){const B=enemyArtJob(k);while(!bakeStep(B,24))await sleep(0);ESHEET[k]=sheetOf(B);prog();await sleep(0)}
  L.tiles=makeTiles(L.theme,i+3);prog();await sleep(0);L.bg=makeBG(i);prog();await sleep(0);
  G.lvl=L;G.players=chars.map((c,k)=>new Player(k,c));G.enemies=[];G.shots=[];G.zones=[];G.parts=[];G.fx=[];G.nums=[];G.picks=[];G.wx=[];G.props=L.props;G.chests=L.chests;G.lock=null;G.boss=null;G.combo={n:0,t:0};
  G.pvp=0;G.duel=null;G.rushN=0;G.wave=0;G.hitStop=0;G.shake=0;G.flash=0;G.dim=0;G.freeze=0;G.winT=0;G.overT=0;G.twin=0;G.twinT=0;G.slowmo=false;G.time=0;G.go=0;G.hpMul=G.coop?1.6:1;G.stats={kills:0,gold:0,exp:0,combo:0,dmg:0,t:0};
  if(!(NET.on&&NET.role==='guest'))for(const e of L.en)G.enemies.push(new Enemy(e.type,e.x,e.y,e.o));
  const sy=14*16;G.players.forEach((p,k)=>{p.x=40+k*18;p.y=sy;p.safe=[p.x,sy]});G.cp={x:40,y:sy};G.cam.x=0;G.cam.y=sy-G.VH*.64;
  setQuality();G.banner={t:0,si:i};G.zoom=1;applyView();G.team=null;G.ltn=0;L.fogY=fogLine(L);
  if(NET.on){NET.syncT=0;if(NET.role==='host'){G.players[NET.hi].pad=IN.pads[0];G.players[NET.gi].pad=IN.pads[1]}}
  G.state=NET.on&&NET.role==='host'&&NET.peer?'sync':'play';UI.show('hud');AU.music(st.music);IN.clear();UI.wake(true)}
function retry(){const L=G.lvl;if(MODE(L.i)&&MODE(L.i)!=='world'){startLevel(L.i);return}if(SAVE.set.hardcore&&!NET.on){const g=Math.round(SAVE.gold*.2);SAVE.gold-=g;saveGame();UI.toast('Hardcore',t('hc.over',{g}));startLevel(L.i);return}for(const A of L.arenas)if(A.on&&!A.done){A.on=false;A.e=null}G.enemies=G.enemies.filter(e=>!e.inArena);G.lock=null;G.boss=null;G.shots=[];G.zones=[];G.overT=0;G.slowmo=false;G.dim=0;G.freeze=0;G.hitStop=0;
  G.players.forEach((p,k)=>{p.refresh();p.st='free';p.hp=p.s.maxHp;p.mp=p.s.maxMp;p.x=G.cp.x+k*14;p.y=G.cp.y;p.vx=p.vy=0;p.inv=90;p.anim('idle',1);p.safe=[p.x,p.y]});G.state='play';UI.show('hud');AU.music(STAGES[L.i].music);IN.clear();if(NET.on&&NET.peer)NET.send({t:'ui',s:'retry'})}
function arenas(){const L=G.lvl;for(const A of L.arenas){if(A.done)continue;
    if(A.kind==='wave'){survivalArena(A);continue}
    if(A.kind==='duel'){duelArena(A);continue}
    if(!A.on){if(G.players.some(p=>p.alive&&p.x>A.x0+44&&p.x<A.x1)){A.on=true;G.lock={x0:A.x0,x1:A.x1};G.arenaG=A.g;for(const p of G.players)if(p.x<A.x0+10){p.x=A.x0+20;p.y=A.g;p.vy=0}
        const c=ENEMY[A.key];A.e=spawnEnemy(A.key,ENEMY[A.key].dragon?A.x1:Math.min(A.x1-60,A.x0+Math.max(200,G.VW*.75)),A.g-(c.fly?46:0));A.e.act=true;A.e.inArena=true;A.e.face=-1;G.boss=A.e;G.bossHitless=true;AU.music(A.key==='dravok'||ENEMY[A.key].dmus?'dragon':'boss');AU.sfx('warn');G.banner={t:0,ek:A.key,kind:A.kind,boss:1}}}
    else if(A.e.gone||(A.e.st==='dead'&&A.e.t>40&&!ENEMY[A.key].dragon)){A.done=true;G.lock=null;G.boss=null;for(const e of G.enemies)if(e.inArena&&e!==A.e&&e.st!=='dead'){e.hp=0;e.die({kx:0,ky:0})}
      for(const p of G.players)if(!p.alive){p.st='free';p.hp=Math.round(p.s.maxHp*.5);p.inv=90;p.anim('idle',1)}G.overT=0;if(G.bossHitless)unlockAch('nohit');
      SAVE.stats.bosses=(SAVE.stats.bosses||0)+1;DQ.add('boss',1);
      if(A.kind==='boss'){G.winT=1;UI.note('boss',{t:t('n.boss'),s:NM.enemy(A.key),ic:ENEMY[A.key].dragon?'dragon':'bossskull'});if(!MODE(L.i))unlockAch('b'+(L.i+1))}else{AU.music(STAGES[L.i].music);label(A.kind==='rush'?'NEXT':'PATH CLEAR',A.e.x,A.g-50,'#ffe27a',2);G.go=200;if(A.kind==='rush'){G.rushN=(G.rushN||0)+1;SAVE.stats.rushBoss=Math.max(SAVE.stats.rushBoss||0,G.rushN)}}saveGame()}}}
/* DUEL (PvP): both fighters locked in one arena, best of three rounds. Player attacks hit the other player only while
   G.pvp is set (see Player.hitTest). Works in an online room (host simulates, guest sends inputs, exactly like co-op) and
   with two players on one keyboard. */
function duelArena(A){if(!G.coop||G.players.length<2)return;
  if(!A.on){if(G.players.every(p=>p.alive&&p.x>A.x0+30)){A.on=true;G.lock={x0:A.x0,x1:A.x1};G.arenaG=A.g;G.pvp=1;G.duel={r:1,s:[0,0],t:0,st:'count'};duelReset(A);AU.music('boss');AU.sfx('warn')}return}
  const D=G.duel;D.t++;
  if(D.st==='count'){if(D.t%60===1&&D.t<=180)label(String(4-Math.ceil(D.t/60)),(A.x0+A.x1)/2,A.g-60,'#ffe27a',2);if(D.t===180){label('FIGHT!',(A.x0+A.x1)/2,A.g-60,'#ff6a3c',2);AU.sfx('roar');D.st='fight';for(const p of G.players)p.inv=0}else for(const p of G.players){p.vx=0;p.inv=2}return}
  if(D.st==='fight'){const dead=G.players.findIndex(p=>!p.alive);if(dead<0)return;const w=dead===0?1:0;D.s[w]++;D.st='end';D.t=0;G.overT=0;label(G.players[w].ch.toUpperCase()+' +1',(A.x0+A.x1)/2,A.g-60,'#ffe27a',2);
    if(D.s[w]>=2){D.winner=w;SAVE.stats.pvpW=SAVE.stats.pvpW||0;SAVE.stats.pvpL=SAVE.stats.pvpL||0;const me=NET.on?(NET.role==='host'?NET.hi:NET.gi):0;if(w===me)SAVE.stats.pvpW++;else SAVE.stats.pvpL++;saveGame();BOARD.publish();
      setTimeout(()=>{if(G.state!=='play')return;G.state='win';UI.wake(false);const r={w,s:D.s.slice(),ch:G.players[w].ch,i:G.lvl.i};if(NET.on&&NET.role==='host'&&NET.peer)NET.send({t:'ui',s:'duel',r});UI.show('duel',r)},900)}
    return}
  if(D.st==='end'&&D.t>120&&D.winner===undefined){D.r++;D.st='count';D.t=0;duelReset(A);G.overT=0}}
function duelReset(A){G.players.forEach((p,k)=>{p.refresh();p.st='free';p.hp=p.s.maxHp;p.mp=p.s.maxMp;p.x=k?A.x1-40:A.x0+40;p.y=A.g;p.vx=p.vy=0;p.face=k?-1:1;p.inv=2;p.anim('idle',1);p.safe=[p.x,p.y]});G.shots=[];G.zones=[]}
/* SURVIVAL: endless waves inside one arena. Each wave spawns more and stronger enemies from the stage pool, every fifth wave
   brings a mini boss, every third wave drops a heart. The arena never 'finishes': the run ends when every player falls. */
function survivalArena(A){const L=G.lvl,st=STAGES[L.i];
  if(!A.on){if(G.players.some(p=>p.alive&&p.x>A.x0+44&&p.x<A.x1)){A.on=true;G.lock={x0:A.x0,x1:A.x1};G.arenaG=A.g;for(const p of G.players)if(p.x<A.x0+10){p.x=A.x0+20;p.y=A.g;p.vy=0}A.wave=0;A.rest=60;A.alive=[];G.wave=0;AU.music('boss');AU.sfx('warn')}return}
  A.alive=A.alive.filter(e=>!e.gone&&e.st!=='dead');
  if(A.alive.length){A.rest=90;return}
  if(--A.rest>0)return;
  const w=++A.wave;G.wave=w;SAVE.stats.survBest=Math.max(SAVE.stats.survBest||0,w);if(w>=10)unlockAch('surv10');DQ.add('wave',w);
  const m=1+w*.07,dm=1+w*.04,n=Math.min(10,2+Math.floor(w*.8)),pool=st.pool.slice(0,Math.min(st.pool.length,3+Math.floor(w/2)));
  label('WAVE '+w,(A.x0+A.x1)/2,A.g-60,'#ffe27a',2);AU.sfx('warn');for(const p of G.players)if(!p.alive){p.st='free';p.hp=Math.round(p.s.maxHp*.4);p.inv=90;p.anim('idle',1)}G.overT=0;
  const sp=(type,k)=>{const c=ENEMY[type],side=k%2?A.x1-30:A.x0+30,e=spawnEnemy(type,side,A.g-(c.fly?46:0));e.act=true;e.inArena=true;e.face=side>(A.x0+A.x1)/2?-1:1;e.maxHp=Math.round(e.maxHp*m);e.hp=e.maxHp;e.dmg=Math.round(e.dmg*dm);e.inv=20;ring(e.x,e.y-10,'fire');A.alive.push(e);return e};
  if(w%5===0&&st.minis){const b=sp(st.minis[Math.floor(w/5-1)%st.minis.length],0);G.boss=b;G.banner={t:0,ek:b.type,kind:'mini',boss:1}}
  for(let i=0;i<n;i++)sp(pool[Math.floor(Math.random()*pool.length)],i);
  if(w%3===0)G.picks.push({k:'heart',x:(A.x0+A.x1)/2,y:A.g-40,vx:0,vy:-1,t:0,v:1});
  saveGame()}
function checkpoints(){for(const cp of G.lvl.cps)if(!cp.on&&G.players.some(p=>p.alive&&p.x>cp.x-8)){cp.on=true;G.cp={x:cp.x,y:cp.y};AU.sfx('check');label('CHECKPOINT',cp.x,cp.y-34,'#ffe27a');ring(cp.x,cp.y-14,'fire');
    for(const p of G.players){if(!p.alive){p.st='free';p.x=cp.x;p.y=cp.y;p.hp=1;p.anim('idle',1)}p.hp=Math.min(p.s.maxHp,p.hp+Math.round(p.s.maxHp*.35))}G.overT=0;saveGame()}}
function updCam(){const al=G.players.filter(p=>p.alive),a=al.length?al:G.players;let x=0,y=0;for(const p of a){x+=p.x+p.face*18;y+=p.y}x/=a.length;y/=a.length;const L=G.lvl;camZoom(a,L);let tx=x-G.VW/2,ty=y-G.VH*.64;
  if(G.lock){const lw=G.lock.x1-G.lock.x0;tx=lw<=G.VW?G.lock.x0-(G.VW-lw)/2:clamp(tx,G.lock.x0,G.lock.x1-G.VW);if(G.boss&&G.boss.c.dragon)ty-=20}else tx=clamp(tx,0,Math.max(0,L.w*16-G.VW));
  ty=Math.min(ty,L.h*16-G.VH);G.cam.x+=(tx-G.cam.x)*.12;G.cam.y+=(ty-G.cam.y)*.1}
function step(){if(!G.lvl)return;G.time++;G.stats.t++;if(G.hitStop>0){G.hitStop--;updFx();return}
  if(G.shake>0)G.shake*=.86;if(G.flash>0)G.flash--;if(G.twin>0)G.twin--;if(G.twinT>0)G.twinT--;if(G.combo.t>0&&--G.combo.t===0)G.combo.n=0;if(G.combo.pop>0)G.combo.pop--;if(G.go>0)G.go--;
  if(G.dim>0&&!G.players.some(p=>p.st==='ult'))G.dim=0;
  if(!(G.slowmo&&(G.time&1))){for(const p of G.players)p.update();if(G.freeze>0)G.freeze--;else{const DZ=window.PERF6&&PERF6.dz;for(const e of G.enemies)if(!(DZ&&DZ(e)))e.update();updShots();updZones();updTraps()}if(G.enemies.some(e=>e.gone))G.enemies=G.enemies.filter(e=>!e.gone)}
  updPicks();updFx();updWeather();arenas();checkpoints();updCam();if(G.banner&&++G.banner.t>(G.banner.kind==='boss'&&ENEMY[G.banner.ek].dragon?230:170))G.banner=null;
  if(G.winT>0){G.winT++;if(G.winT===40){for(const p of G.players)if(p.alive){p.st='victory';p.anim('victory',1)}AU.music(null);AU.sfx('win')}if(G.winT>210)finishLevel()}
  else if(!G.pvp&&G.players.every(p=>!p.alive)){if(++G.overT>110){G.state='over';BOARD.tally(G.stats);UI.show('over')}}}
function finishLevel(){const L=G.lvl,i=L.i,s=G.stats,sec=Math.round(s.t/60);BOARD.tally(s);const dq=s.dmg*120/Math.max(120,(G.players[0]&&G.players[0].s&&G.players[0].s.maxHp)||120);let sc=(dq<40?3:dq<120?2:dq<260?1:0)+(s.combo>=40?3:s.combo>=20?2:s.combo>=10?1:0)+(sec<240?2:sec<420?1:0);const grade=sc>=7?'S':sc>=5?'A':sc>=3?'B':'C',bonus={S:150,A:90,B:50,C:20}[grade]*(TIER(i)+1);
  addGold(bonus);if(!MODE(i))SAVE.prog=Math.max(SAVE.prog,Math.min(7,i+2));if(MODE(i)==='rush'){SAVE.stats.rushBest=Math.min(SAVE.stats.rushBest||1e9,sec);SAVE.stats.rushClear=(SAVE.stats.rushClear||0)+1;unlockAch('rush')}const ord='CBAS';if(!SAVE.best[i]||ord.indexOf(grade)>ord.indexOf(SAVE.best[i]))SAVE.best[i]=grade;
  for(const p of G.players)SAVE.cleared[p.ch][i]=1;if(Object.keys(SAVE.cleared.sam).length&&Object.keys(SAVE.cleared.sya).length)unlockAch('both');if(G.coop)unlockAch('coop');saveGame();if(NET.on&&NET.role==='host'&&NET.peer)NET.send({t:'ui',s:'win',r:{grade,bonus,sec,s,i},rw:{gold:s.gold+bonus,exp:s.exp}});G.state='win';UI.wake(false);UI.show(i>=5&&!MODE(i)?'ending':'win',{grade,bonus,sec,s,i})}
/* ---------- rendering ---------- */
const TT={t:0};
function drawTitle(c){const VW=G.SW,VH=G.SH;TT.t++;if(!TT.bg){TT.bg=makeBG(2);TT.tiles=makeTiles(THEME[2],5)}const cam={x:TT.t*.35,y:120};drawBG(c,TT.bg,cam,VW,VH,300,TT.t);drawRays(c,TT.bg,cam,VW,VH,TT.t);
  const load=G.state==='load';
  /* fog bands drifting across the town */
  if(SAVE.set.q>0){c.fillStyle='rgba(120,60,70,.10)';for(let i=0;i<3;i++){const fx=((TT.t*(.25+i*.12))%(VW+200))-200,fy=VH*.5+i*18;c.fillRect(0,fy|0,VW,10+i*4);c.fillStyle='rgba(160,80,80,.08)';c.fillRect(fx|0,(fy-6)|0,160,22)}}
  if(DRG.head){const D=TT.D||(TT.D={dir:-1,jaw:1,tailA:.1,tailCurl:.03,fly:1,gy:9999,flashB:0,flashH:0}),sc=load?2.1:1.55;D.x=VW*(load?.8:.84)+Math.sin(TT.t*.008)*6;D.y=VH*(load?.42:.36)+Math.sin(TT.t*.02)*5;D.hx=D.x-84;D.hy=D.y-16+Math.sin(TT.t*.03)*4;D.wf=(TT.t*.05)%6;D.jaw=(TT.t%400)<60?2:1;
    const sv=G.time;G.time=TT.t;c.save();c.translate(D.x,D.y);c.scale(sc,sc);c.translate(-D.x,-D.y);drawDragon(c,D);c.restore();G.time=sv;
    /* glowing gold eye */
    const ex=D.x+(D.hx-D.x)*sc,ey=D.y+(D.hy-D.y)*sc-6*sc,g=.55+.45*Math.sin(TT.t*.09);c.fillStyle=`rgba(255,210,60,${g*.9})`;c.fillRect((ex-2)|0,(ey-1)|0,4,2);c.fillStyle=`rgba(255,120,30,${g*.35})`;c.fillRect((ex-6)|0,(ey-4)|0,12,8);
    if(D.jaw===2&&SAVE.set.q>0)for(let i=0;i<6;i++){c.fillStyle=i%2?'#ff8a30':'#ffe27a';c.fillRect((ex-60*sc+Math.random()*40)|0,(ey+10+Math.random()*16)|0,2,2)}}
  const gy=VH-26;for(let x=-(Math.floor(cam.x*1.6)%16)-16;x<VW+16;x+=16){c.drawImage(TT.tiles,16,0,16,16,x,gy,16,16);c.drawImage(TT.tiles,0,0,16,16,x,gy+16,16,16)}
  if(load){if(HSHEET.sam){c.save();const px=VW*.17,s2=2.2,fy=gy+8;const gl=c.createRadialGradient(px,fy-30,4,px,fy-30,70);gl.addColorStop(0,'rgba(255,140,60,.28)');gl.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=gl;c.fillRect(px-80,fy-110,160,120);c.translate(px,fy);c.scale(s2,s2);c.translate(-px,-fy);drawSprite(c,HSHEET.sam,'idle',TT.t,px,fy,1);c.restore();const sw=.5+.5*Math.sin(TT.t*.08);c.fillStyle=`rgba(140,210,255,${sw*.22})`;c.fillRect((px+14)|0,(fy-66)|0,26,44)}}
  else if(HSHEET.sam&&HSHEET.sya){drawSprite(c,HSHEET.sya,'run',TT.t+9,VW*.26-30,gy,1);drawSprite(c,HSHEET.sam,'run',TT.t,VW*.26,gy,1)}
  for(let i=0;i<(SAVE.set.q>1?48:24);i++){const x=(i*53+TT.t*(.3+i%3*.2))%VW,y=VH-((i*37+TT.t*(.4+i%4*.15))%VH);c.fillStyle=i%3?'#ff8a30':'#ffd060';c.fillRect(x|0,y|0,1,1)}
  c.fillStyle=load?'rgba(16,8,26,.22)':'rgba(16,8,26,.34)';c.fillRect(0,0,VW,VH);if(!load){const lg=c.createLinearGradient(0,0,VW*.62,0);lg.addColorStop(0,'rgba(10,6,18,.78)');lg.addColorStop(1,'rgba(10,6,18,0)');c.fillStyle=lg;c.fillRect(0,0,VW,VH)}}
/* a column of light: glow, body and white core with ragged pixel edges, a torn top and a flare on the ground. Three frames per colour are
   painted once (at first use) and only stretched to the wanted width, so a frame costs one drawImage per column */
const BEAM={},BEAM_DARK=['#6a3ac8','#c58cff','#ffffff'],BEAM_FIRE=['#d83a18','#ff8a30','#fff0a0'];
function beamSet(P){const k=P.join();let B=BEAM[k];if(B)return B;B=BEAM[k]=[];const W=36,H=128,m=W/2;
  for(let f=0;f<3;f++){const cv=mkCanvas(W,H),g=ctx2d(cv);let s=17+f*31;const rn=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
    for(let y=0;y<H;y++){const up=y<22?y/22:1,dn=y>H-9?(y-H+9)/9:0,j=((y>>1)+f)&1;if(up<1&&rn()>up*1.25)continue;
      const w0=Math.round((9+(rn()<.3?2:0)+j)*(.55+.45*up)+dn*dn*8),w1=Math.round((6+(rn()<.2?1:0))*(.4+.6*up)+dn*5),w2=Math.round((2+(rn()<.35?1:0))*up+dn*2);
      g.globalAlpha=.34;g.fillStyle=P[0];g.fillRect(m-w0-2,y,(w0+2)*2,1);g.globalAlpha=.6;g.fillRect(m-w0,y,w0*2,1);g.globalAlpha=1;g.fillStyle=P[1];g.fillRect(m-w1,y,w1*2,1);if(w2>0){g.fillStyle=P[2];g.fillRect(m-w2,y,w2*2,1)}}
    for(let i=0;i<9;i++){g.fillStyle=i&1?P[2]:P[1];g.fillRect((m-13+rn()*26)|0,(rn()*H*.8)|0,1,2+(rn()*3|0))}
    B.push(cv)}return B}
function drawBeam(c,x,y,w,h,k,t,P){if(k<=0)return;const cv=beamSet(P)[(t>>1)%3],W=Math.max(3,Math.round(w*2.2*k)),hh=Math.min(128,h);
  if(h<=128){const top=Math.min(24,hh>>1);x=Math.round(x-W/2);y=Math.round(y);c.drawImage(cv,0,0,36,top,x,y-hh,W,top);c.drawImage(cv,0,128-(hh-top),36,hh-top,x,y-hh+top,W,hh-top)}else c.drawImage(cv,0,0,36,128,Math.round(x-W/2),Math.round(y-h),W,h)}
/* a level opens from the hero outwards (pixel iris, 0.45 s). Not in duels, where every frame counts */
const IRIS={L:null,t:0};
function drawIris(c){const L=G.lvl;if(IRIS.L!==L){if(G.state!=='play')return;IRIS.L=L;IRIS.t=G.pvp||SAVE.set.rbFx===0&&SAVE.set.p6Ultra?0:performance.now()}
  if(!IRIS.t)return;const u=(performance.now()-IRIS.t)/450;if(u>=1){IRIS.t=0;return}
  const P=G.players[NET.on?NET.me|0:0]||G.players[0];if(!P)return;const VW=G.VW,VH=G.VH,px=clamp(P.x-G.cam.x,0,VW),py=clamp(P.y-14-G.cam.y,0,VH),R=Math.hypot(Math.max(px,VW-px),Math.max(py,VH-py))*u*u*(3-2*u)+10;
  c.fillStyle='#07040a';for(let y=0;y<VH;y+=3){const d=y+1-py,q=R*R-d*d;if(q<=0){c.fillRect(0,y,VW,3);continue}const s=Math.round(Math.sqrt(q)/2)*2,a=Math.round(px-s),b=Math.round(px+s);if(a>0)c.fillRect(0,y,a,3);if(b<VW)c.fillRect(b,y,VW-b,3)}}
function drawWorld(c){const L=G.lvl,VW=G.VW,VH=G.VH,T=L.theme,q=SAVE.set.q;let sx=0,sy=0;if(G.shake>.4&&SAVE.set.shake){sx=rnd(-G.shake,G.shake);sy=rnd(-G.shake,G.shake)}
  const cx=Math.round(G.cam.x+sx),cy=Math.round(G.cam.y+sy),tm=G.time;if(L.dirty){computeMask(L);L.dirty=0}
  drawBG(c,L.bg,{x:cx,y:cy},VW,VH,L.h*16,tm);drawRays(c,L.bg,{x:cx},VW,VH,tm);if(G.ltn>0){c.globalAlpha=G.ltn/16*.3;c.fillStyle='#dce8ff';c.fillRect(0,0,VW,VH);c.globalAlpha=1}drawFog(c,L.bg,L,cx,cy,VW,VH,tm,0);c.save();c.translate(-cx,-cy);const vis=(x,m)=>x>cx-(m||28)&&x<cx+VW+(m||28);
  const flame=(x,y,s)=>{const h=3+((tm>>2)+x)%3;c.fillStyle='#ff8a30';c.fillRect(x-s,y-h,s*2+1,h);c.fillStyle='#ffd060';c.fillRect(x-s+1,y-h+1,s*2-1,h-1);c.fillStyle='#fff6c0';c.fillRect(x,y-2,1,2);c.fillStyle='#ff8a30';c.fillRect(x+(((tm>>3)+x)&1?-1:1),y-h-2,1,2)};
  for(const s of L.signs)if(vis(s.x))c.drawImage(SPR.sign,s.x-8,s.y-22);
  for(const t of L.torches)if(vis(t.x)){c.fillStyle='#3e3e4c';c.fillRect(t.x,t.y-20,1,20);c.fillStyle='#6a6a7a';c.fillRect(t.x-2,t.y-22,5,2);flame(t.x,t.y-22,2)}
  for(const d of L.deco)if(vis(d.x)){const s=d.k==='grass'?SPR.grass[(d.f+((tm+d.x*3)>>5))%3]:d.k==='crystal'?SPR.crystal[((tm+d.x)>>5)&1]:d.k==='magma'?SPR.magma[((tm+d.x)>>4)&1]:SPR[d.k];c.drawImage(s,d.x,d.y-s.height+(d.k==='bone'?2:0))}
  for(const p of L.cps)if(vis(p.x)){c.drawImage(SPR.brazier[p.on?1:0],p.x-7,p.y-18);if(p.on)flame(p.x,p.y-14,3)}
  for(const h of G.chests)if(vis(h.x))c.drawImage(SPR.chest[h.kind][h.open?1:0],h.x-9,h.y-15);
  for(const p of G.props)if(!p.dead&&vis(p.x)){const s=SPR[p.k];c.drawImage(s,Math.round(p.x-s.width/2),p.y-s.height+1)}
  for(const t of L.traps)if(vis(t.x)){if(t.k==='jet'){c.fillStyle='#3e3e4c';c.fillRect(t.x-4,t.y-2,8,2);c.fillStyle='#1a1224';c.fillRect(t.x-2,t.y-3,4,1)}else if(t.k==='drop'){if(t.state!==2)c.drawImage(SPR.icicle,t.x-3+(t.state===1?(tm&2)-1:0),t.y)}else{c.fillStyle='#1a1224';c.fillRect(t.x-2,t.y+2,5,6);c.fillStyle='#6a6a7a';c.fillRect(t.x-3,t.y+1,7,1)}}
  const tx0=Math.max(0,cx>>4),tx1=Math.min(L.w-1,(cx+VW)>>4),ty0=Math.max(0,cy>>4),ty1=Math.min(L.h-1,(cy+VH)>>4),lf=tm>>3,isP=v=>v===2||v===7;
  if(!(window.DS4P&&DS4P.tiles(c,L,tx0,tx1,ty0,ty1,lf)))for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const t=L.t[ty*L.w+tx];if(!t)continue;const X=tx*16,Y=ty*16;
    if(t===1)c.drawImage(L.tiles,L.mask[ty*L.w+tx]*16,((tx*7+ty*3)&1)*16,16,16,X,Y,16,16);
    else if(isP(t)){const l=tx>0&&isP(L.t[ty*L.w+tx-1]),r=tx<L.w-1&&isP(L.t[ty*L.w+tx+1]);c.drawImage(L.tiles,(l&&r?1:l?2:r?0:3)*16,32,16,16,X,Y,16,16);if(t===7)c.drawImage(L.tiles,64,32,16,16,X,Y,16,16)}
    else if(t===3)c.drawImage(L.tiles,64,32,16,16,X,Y,16,16);else if(t===6)c.drawImage(L.tiles,80,32,16,16,X,Y,16,16);else if(t===4)c.drawImage(L.tiles,96,32,16,16,X,Y,16,16);
    else if(t===5){const top=ty===0||L.t[(ty-1)*L.w+tx]!==5;c.drawImage(L.tiles,(top?7+((lf+tx)&3):11)*16,32,16,16,X,Y,16,16)}}
  if(G.dim>0){c.fillStyle='rgba(8,4,20,.5)';c.fillRect(cx,cy,VW,VH)}
  for(const z of G.zones){const x=Math.round(z.x-z.w/2),w=z.w,col=z.kind==='ice'?'#8ae8ff':z.kind==='venom'?'#8ae04a':z.kind==='dark'?'#c58cff':'#ff5a30';
    if(z.tele>0){/* warning: the light rises from the ground and reaches the top at the moment of the strike */
      if(!z.tele0||z.tele>z.tele0)z.tele0=z.tele;const u=1-z.tele/z.tele0,hh=Math.round(z.h*u);c.fillStyle=col;c.globalAlpha=.1;c.fillRect(x,z.y-z.h,w,z.h);c.globalAlpha=.16+u*.16;c.fillRect(x,z.y-hh,w,hh);
      c.globalAlpha=1;if((tm>>2)&1||u>.8){c.fillRect(x,z.y-2,w,2);c.fillRect(x,z.y-hh,w,1)}c.fillRect(x,z.y-z.h,3,1);c.fillRect(x,z.y-z.h,1,3);c.fillRect(x+w-3,z.y-z.h,3,1);c.fillRect(x+w-1,z.y-z.h,1,3)}
    else if(z.kind==='ice'){const k=Math.min(1,z.t/5)*(z.life<6?z.life/6:1);for(let i=0;i<3;i++){c.save();c.translate(Math.round(z.x-10+i*7),z.y);c.scale(1,-(k*z.h/14));c.drawImage(SPR.icicle,0,0);c.restore()}}
    else if(z.kind==='pillar'||z.kind==='dark'){drawBeam(c,z.x,z.y,w,z.h+10,z.life<6?z.life/6:1,tm,z.kind==='dark'?BEAM_DARK:BEAM_FIRE)}
    else{const fh=z.h*.6;for(let i=0;i<w;i+=3){const hh=Math.round(fh*(.4+.6*Math.abs(Math.sin(i*1.7+tm*.3))));c.fillStyle=z.kind==='venom'?(i%2?'#8ae04a':'#3a8a2a'):(i%2?'#ff8a30':'#ffd060');c.fillRect(x+i,z.y-hh,2,hh)}}}
  if(q>0){const sh=(e,big)=>{if(!vis(e.x,60))return;const gy=groundBelow(e.x,e.y-2);if(gy==null||gy-e.y>90)return;const s=big?SPR.shadowL:SPR.shadow;c.globalAlpha=clamp(1-(gy-e.y)/90,.2,1);c.drawImage(s,Math.round(e.x-s.ax),gy-2);c.globalAlpha=1};for(const e of G.enemies)if(e.st!=='dead')sh(e,e.w>20);for(const p of G.players)sh(p)}
  for(const k of G.picks){if(!vis(k.x,24))continue;const s=k.k==='coin'?SPR.coin[((tm>>3)+(k.x|0))&3]:SPR[k.k];c.drawImage(s,Math.round(k.x-s.ax),Math.round(k.y-s.height+1))}
  for(const e of G.enemies)if(vis(e.x,220))e.draw(c);for(const p of G.players)p.draw(c);
  if(G.coop&&G.players.length>1)G.players.forEach((p,i)=>{if(!p.alive)return;const me=NET.on&&i===NET.me,s=NET.on?(me?trc('YOU'):(NET.pname||'P'+(i+1)).slice(0,8)):'P'+(i+1);txt(c,s,p.x,p.y-p.h-15-((tm>>4)&1),p.H.col,1,1)});
  for(const s of G.shots){if(!vis(s.x,72))continue;const x=Math.round(s.x),y=Math.round(s.y);let sp=null;
    switch(s.kind){case'arrow':sp=SPR.arrow;break;case'fireball':sp=SPR.fireball[(tm>>2)%3];break;case'shard':sp=SPR.shard;break;case'web':sp=SPR.web;break;case'venom':sp=SPR.venom;break;case'bolt':sp=SPR.bolt;break;case'feather':sp=SPR.feather;break;case'rock':sp=SPR.rock;break;case'icicle':sp=SPR.icicle;break;
      case'wave':sp=(SPR.wave[s.set]||SPR.wave.sam)[(tm>>1)&1];break;
      case'shock':c.fillStyle='#d8cdb8';c.fillRect(x-4,y+3,8,3);c.fillStyle='#ffffff';c.fillRect(x-2,y-1,4,4);c.fillRect(x-1,y-4,2,3);break;
      case'firewall':for(let i=0;i<s.h;i+=2){const w=Math.round((6+4*Math.sin(i*.5+tm*.4))*(1-i/s.h*.5));c.fillStyle=i<s.h*.4?'#fff0a0':i<s.h*.7?'#ff8a30':'#d83a18';c.fillRect(x-w,y-i-2,w*2,2)}break}
    if(!sp)continue;if(s.kind==='fireball'&&Math.abs(s.vy)>Math.abs(s.vx)*1.5){c.save();c.translate(x,y);c.rotate(s.vy>0?Math.PI/2:-Math.PI/2);c.drawImage(sp,-sp.ax,-sp.ay);c.restore()}else if(s.vx<0){c.save();c.translate(x,y);c.scale(-1,1);c.drawImage(sp,-sp.ax,-sp.ay);c.restore()}else c.drawImage(sp,x-sp.ax,y-sp.ay)}
  for(const f of G.fx){switch(f.k){
      case'arc':{const fr=(SPR.arc[f.set]||SPR.arc.sam)[f.n]||SPR.arc.sam.h,s=fr[Math.min(3,f.t>>1)];c.save();c.translate(Math.round(f.x),Math.round(f.y));c.scale(f.face,f.flip?-1:1);if(q>=2)c.globalCompositeOperation='lighter';c.drawImage(s,-s.ax,-s.ay);c.restore();c.globalCompositeOperation='source-over'}break;
      case'ring':{const fr=SPR.ring[f.set]||SPR.ring.white,s=fr[Math.min(5,(f.t/3)|0)];c.drawImage(s,Math.round(f.x-s.ax),Math.round(f.y-s.ay))}break;
      case'ghost':drawSprite(c,f.S,f.an,f.at,f.x,f.y,f.face,f.col,.5*(1-f.t/12));break;
      case'pillar':drawBeam(c,f.x,f.y,14,f.h,f.t<4?f.t/4:1-(f.t-4)/22,f.t,[f.col,f.col,'#ffffff']);break;
      case'bolt':{c.fillStyle=f.t&1?'#ffffff':'#ffe27a';let px=f.x0,py=f.y0;for(let i=1;i<=8;i++){const u=i/8,x=f.x0+(f.x1-f.x0)*u+(i<8?rnd(-5,5):0),y=f.y0+(f.y1-f.y0)*u+(i<8?rnd(-5,5):0),st=Math.max(1,Math.max(Math.abs(x-px),Math.abs(y-py))|0);for(let j=0;j<=st;j++)c.fillRect(Math.round(px+(x-px)*j/st),Math.round(py+(y-py)*j/st),1,1);px=x;py=y}}break;
      case'txt':txt(c,trc(f.s),f.x,f.y,f.col,f.sc,1);break}}
  for(let pass=0;pass<2;pass++){if(pass&&q>=2)c.globalCompositeOperation='lighter';const pX0=cx-4,pX1=cx+VW+4,pY0=cy-4,pY1=cy+VH+4;for(const p of G.parts){if(!!p.add!==!!pass||p.x<pX0||p.x>pX1||p.y<pY0||p.y>pY1)continue;c.fillStyle=p.c[Math.min(p.c.length-1,((1-p.l/p.m)*p.c.length)|0)];c.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}}c.globalCompositeOperation='source-over';
  for(const n of G.nums){const pop=q>0&&n.t<5?1:0;if(n.t>32)c.globalAlpha=(41-n.t)/9;txt(c,trc(n.v),n.x,n.y-pop*2,n.col,n.sc+pop,1);if(n.t>32)c.globalAlpha=1}
  if(G.lock)for(const bx of[G.lock.x0,G.lock.x1])for(let y=cy-(cy%6);y<cy+VH;y+=6){c.fillStyle=((y+tm)>>2)&1?'#ffe27a':'#ff6a5a';c.fillRect(bx-1+Math.round(Math.sin((y+tm)*.2)),y,2,4)}
  c.restore();drawFog(c,L.bg,L,cx,cy,VW,VH,tm,1);drawFG(c,L.bg,L,cx,cy,VW,VH);
  if(T.dark>0){if(q>0){LX.globalCompositeOperation='source-over';LX.clearRect(0,0,VW,VH);LX.globalAlpha=T.dark*(1-(G.ltn||0)/16*.55);LX.fillStyle=T.amb;LX.fillRect(0,0,VW,VH);LX.globalAlpha=1;LX.globalCompositeOperation='destination-out';
      const li=(s,x,y)=>LX.drawImage(s,Math.round(x-cx-s.ax),Math.round(y-cy-s.ay)),SL=SPR.light;for(const p of G.players)li(SL.l,p.x,p.y-12);
      for(const t of L.torches)if(vis(t.x,60))li(((tm>>3)+t.x)&1?SL.m:SL.s,t.x,t.y-22);for(const p of L.cps)if(p.on&&vis(p.x,60))li(SL.m,p.x,p.y-14);for(const d of L.deco)if((d.k==='crystal'||d.k==='glowshroom'||d.k==='magma')&&vis(d.x))li(SL.s,d.x+4,d.y-6);
      for(const s of G.shots)if(vis(s.x))li(SL.s,s.x,s.y);for(const z of G.zones)if(z.tele<=0)li(SL.m,z.x,z.y-10);for(const f of G.fx)if(f.k==='arc'||f.k==='ring'||f.k==='pillar')li(SL.m,f.x,f.y);
      for(const t of L.traps)if(t.k==='jet'&&t.t%170>=110&&vis(t.x))li(SL.m,t.x,t.y-20);if(G.boss){if(G.boss.c.dragon){li(SL.xl,G.boss.x,G.boss.y);li(SL.l,G.boss.hx,G.boss.hy)}else li(SL.l,G.boss.x,G.boss.y-20)}
      for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx+=2)if(L.t[ty*L.w+tx]===5&&(ty===0||L.t[(ty-1)*L.w+tx]!==5)&&L.i!==1&&L.i!==4)li(SL.m,tx*16+8,ty*16+6);
      c.drawImage(LC,0,0,VW,VH,0,0,VW,VH)}else{c.globalAlpha=T.dark*.4;c.fillStyle=T.amb;c.fillRect(0,0,VW,VH);c.globalAlpha=1}}
  if(q>=2){c.globalCompositeOperation='lighter';c.globalAlpha=.4;const gl=(k,x,y)=>{const s=SPR.glow[k].s;c.drawImage(s,Math.round(x-cx-s.ax),Math.round(y-cy-s.ay))};for(const t of L.torches)if(vis(t.x,40))gl('fire',t.x,t.y-22);for(const s of G.shots)if(s.kind==='fireball')gl('fire',s.x,s.y);for(const p of L.cps)if(p.on)gl('fire',p.x,p.y-14);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  const wk=T.weather,wc=wk==='snow'?'#ffffff':wk==='ember'?'#ff9a3c':wk==='leaf'?'#a8d848':wk==='drip'?'#6ab8e8':wk==='rain'?'#9ab8e8':'#8a84a8';c.fillStyle=wc;if(wk==='rain'){c.globalAlpha=.55;for(const w of G.wx){const x=w.x|0,y=w.y|0;c.fillRect(x,y,1,3);c.fillRect(x+1,y-3,1,3)}c.globalAlpha=1}else for(const w of G.wx)c.fillRect(w.x|0,w.y|0,wk==='leaf'?2:1,wk==='drip'?3:1);
  if(G.flash>0){c.globalAlpha=Math.min(1,G.flash/8);c.fillStyle='#ffffff';c.fillRect(0,0,VW,VH);c.globalAlpha=1}
}
function drawHUD(c){const VW=G.SW,VH=G.SH,tm=G.time,TM=NET.on&&NET.role==='guest'&&G.team?G.team:[SAVE.gold,SAVE.potions,SAVE.lvl,SAVE.exp];
  G.players.forEach((p,i)=>{const r=i===1,fx=r?VW-20:4;c.fillStyle='#1a1224';c.fillRect(fx,4,16,16);c.fillStyle=p.H.col;c.fillRect(fx,4,16,1);c.fillRect(fx,19,16,1);c.fillRect(fx,4,1,16);c.fillRect(fx+15,4,1,16);c.drawImage(SPR.face[p.ch],fx+1,6);
    const bar=(y,w,h,v,lag,col,bg)=>{const x=r?VW-24-w:24,vw=Math.ceil(w*clamp(v,0,1));c.fillStyle='#1a1224';c.fillRect(x-1,y-1,w+2,h+2);c.fillStyle=bg;c.fillRect(x,y,w,h);if(lag){const lw=Math.ceil(w*clamp(lag,0,1));c.fillStyle='#ffe27a';c.fillRect(r?x+w-lw:x,y,lw,h)}c.fillStyle=col;c.fillRect(r?x+w-vw:x,y,vw,h);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(r?x+w-vw:x,y,vw,1)};
    bar(5,Math.min(96,46+p.s.maxHp*.22|0),5,p.hp/p.s.maxHp,p.lag/p.s.maxHp,'#e8455a','#3a1a24');bar(12,Math.min(70,30+p.s.maxMp*.4|0),3,p.mp/p.s.maxMp,0,'#4aa8ff','#16243a');const full=p.ult>=100;bar(17,50,3,p.ult/100,0,full&&(tm&8)?'#ffffff':'#ffd060','#3a2a12');if(full)txt(c,'ULT!',r?VW-78:78,16,'#ffe27a',1,r?2:0)});
  c.drawImage(SPR.coin[0],4,23);txt(c,TM[0],13,24,'#ffe27a');const gw=txtW(String(TM[0]))+18;c.drawImage(SPR.potion,gw+2,21);txt(c,'x'+TM[1],gw+11,24,'#ff8a9a');txt(c,'LV'+TM[2],gw+30,24,'#c8f0ff');if(G.wave&&G.lvl&&MODE(G.lvl.i)==='survival'){const ws='WAVE '+G.wave;txt(c,ws,Math.round(G.VW/2-txtW(ws)/2),4,'#ffe27a')}if(G.lvl&&MODE(G.lvl.i)==='rush'){const rs=(G.rushN|0)+'/6';txt(c,rs,Math.round(G.VW/2-txtW(rs)/2),4,'#ff8a9a')}
  const en=expNeed(TM[2]);c.fillStyle='#1a1224';c.fillRect(4,32,60,2);c.fillStyle='#7af0ff';c.fillRect(4,32,Math.round(60*clamp(TM[3]/en,0,1)),2);
  if(G.combo.n>1){const n=G.combo.n,sc=n>=20?3:2,col=n>=50?'#ff5a5a':n>=20?'#ffb040':'#ffe27a',x=VW-6,y=(G.coop?40:26)-(G.combo.pop>0?2:0);txt(c,String(n),x,y,col,sc,2);txt(c,trc('HITS'),x,y+sc*5+3,'#ffffff',1,2);c.fillStyle=col;c.fillRect(x-24,y+sc*5+10,Math.round(24*G.combo.t/130),1)}
  const b=G.boss;if(b&&b.st!=='intro'&&!b.gone&&!(G.banner&&G.banner.kind==='boss'&&G.banner.t<130))drawBossBar(c,b,VW,VH);
  if(G.banner){const B=G.banner;if(B.kind==='boss')drawCine(c,B,VW,VH);else{const a0=B.si!=null?NM.stage(B.si):NM.enemy(B.ek),b0=B.si!=null?(STAGES[B.si].wl||t('c.stage',{n:B.si+1})):t('c.guardian'),a=B.t<20?B.t/20:B.t>140?Math.max(0,(170-B.t)/30):1,y=(VH*.3)|0;
    c.globalAlpha=a*.7;c.fillStyle='#0a0614';c.fillRect(0,y,VW,30);c.globalAlpha=a;c.fillStyle=B.boss?'#c8322b':'#f2b63d';c.fillRect(0,y,VW,1);c.fillRect(0,y+29,VW,1);txt(c,b0,VW/2,y+4,B.boss?'#ff6a5a':'#ffe27a',1,1);txt(c,a0,VW/2,y+13,'#ffffff',txtW(a0,2)>VW-10?1:2,1);c.globalAlpha=1}}
  if(G.go>0&&(tm>>4)&1)txt(c,trc('GO >'),VW-8,VH>>1,'#ffe27a',2,2);
  if(G.state==='sync'||(NET.on&&NET.role==='guest'&&!NET.cur&&G.state==='play')){c.fillStyle='rgba(10,6,20,.7)';c.fillRect(0,(VH>>1)-10,VW,20);txt(c,trc(G.state==='sync'?'WAITING FOR YOUR PARTNER...':'SYNCING WITH HOST...'),VW/2,(VH>>1)-3,'#ffe27a',1,1)}}
function render(){window.DSFRAME=(window.DSFRAME|0)+1;G.redraw=0;if(G.lvl&&(G.state==='play'||G.state==='pause'||G.state==='over'||G.state==='win'||G.state==='sync')){if(G.VW===G.SW&&G.VH===G.SH){CX.setTransform(1,0,0,1,0,0);CX.globalAlpha=1;CX.globalCompositeOperation='source-over';CX.imageSmoothingEnabled=false;drawWorld(CX);drawIris(CX);CX.setTransform(1,0,0,1,0,0);CX.globalAlpha=1;CX.globalCompositeOperation='source-over'}else{drawWorld(WX);drawIris(WX);CX.imageSmoothingEnabled=true;CX.drawImage(WB,0,0,G.VW,G.VH,0,0,G.SW,G.SH)}CX.imageSmoothingEnabled=false;drawScreen(CX);drawHUD(CX)}else drawTitle(CX)}
let lastT=0,acc=0;
function tick(){IN.poll();hpWatch();const prev=G.state;
  if(G.state==='play'){if(NET.on&&NET.role==='guest')NET.guestTick();else if(!UI.rotBlock()){NET.emit=NET.on&&NET.role==='host'&&NET.peer;step();NET.emit=false}}
  else if(G.state==='sync'&&++NET.syncT>720){G.state='play';UI.show('hud')}
  if(NET.on&&NET.role==='host')NET.hostTick(prev);IN.tick()}
/* PERF6: phone rAF timestamps jitter by 1-2 ms. A 15.4 ms frame used to run no game step and the next one two, so a steady 60 Hz screen still showed hitches.
   Intervals close to whole 60 Hz frames are snapped to them; 90/120 Hz intervals are left as they are. Weak phones catch up at most 3 steps per frame. */
function frame(ts){requestAnimationFrame(frame);let dt=ts-lastT;lastT=ts;if(dt>200||dt<0)dt=16.667;const sn=Math.round(dt/16.667);if(sn>=1&&sn<=6&&Math.abs(dt-sn*16.667)<2.5)dt=sn*16.667;acc+=dt;let n=0;const mx=(window.PERF6&&PERF6.maxSteps)||4;while(acc>=16.66&&n<mx){tick();acc-=16.667;n++}if(n>=mx)acc=0;render()}
async function boot(){loadGame();setLang(SAVE.set.lang||((navigator.language||'').toLowerCase().startsWith('id')?'id':'en'));AU.mv=SAVE.set.mus;AU.sv=SAVE.set.sfx;UI.init();UI.applyStatic();resize();UI.show('load');await sleep(20);bakeFx();UI.loadProg(.3);await sleep(0);DRG=bakeDragonPal(DPAL.red);UI.loadProg(.5);await sleep(0);bakeHero('sam');UI.loadProg(.75);await sleep(0);bakeHero('sya');
  SPR.face={sam:pbc(14,12,p=>{const h=samRig().head;p.bmp(h.bmp,h.pal,0,0)}),sya:pbc(14,12,p=>{const h=syaRig().head;p.bmp(h.bmp,h.pal,0,0)})};UI.loadProg(1);setQuality();G.state='title';UI.show('title');AU.music('title');requestAnimationFrame(frame);setTimeout(fxWarm,3000)}

/* ===== DOM menus, toasts, touch controls ===== */
const $=s=>document.querySelector(s),UIE=$('#ui'),TCH=$('#touch');
const TDEF={l:{joy:[13,72],atk:[88,76],jump:[75,88],heavy:[93,48],dodge:[78,56],spc:[64,80],ult:[83,30],potion:[9,38]},p:{joy:[24,50],atk:[80,56],jump:[62,74],heavy:[90,28],dodge:[66,36],spc:[44,86],ult:[84,84],potion:[42,18]}};
const TSZ={joy:104,atk:72,jump:62,heavy:54,dodge:54,spc:50,ult:50,potion:42},TLB={atk:'ATK',jump:'JUMP',heavy:'HVY',dodge:'DODGE',spc:'SKILL',ult:'ULT',potion:'POT'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const UI={cur:null,ret:[],who:null,ptr:{},edit:false,isTouch:false,pv:0,
  init(){this.isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;
    let h='<div id="joy" data-k="joy"><i></i></div>';for(const b of BTN)h+=`<button class="tb" data-b="${b}" data-k="${b}" tabindex="-1"><img alt="" src="${IC(TBI[b])}"><s>${t('tb.'+b)}</s></button>`;TCH.innerHTML=h+'<p class="rot">Rotate your phone for a wider view</p>';
    UIE.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled)return;AU.init();this.act(el.dataset.a)});
    UIE.addEventListener('input',e=>{const k=e.target.dataset.s;if(!k)return;const v=+e.target.value;SAVE.set[k]=v;if(k==='mus'){AU.mv=v;AU.vol()}if(k==='sfx'){AU.sv=v;AU.vol();AU.sfx('ui')}this.layoutTouch();saveGame()});
    $('#pauseBtn').addEventListener('click',()=>{AU.init();this.pause()});
    addEventListener('touchstart',()=>{if(!this.isTouch){this.isTouch=true;this.touchVis()}AU.init()},{passive:true});addEventListener('pointerdown',()=>AU.init());
    tryLock();const first=()=>{removeEventListener('pointerdown',first,true);removeEventListener('touchend',first,true);if(this.isTouch&&SAVE.set.autoFS)this.goFull().then(ok=>{if(!ok)tryLock()})};addEventListener('pointerdown',first,true);addEventListener('touchend',first,true);
    addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)tryLock();setTimeout(resize,120)});
    addEventListener('resize',()=>resize());addEventListener('orientationchange',()=>setTimeout(resize,200));document.addEventListener('contextmenu',e=>e.preventDefault());
    TCH.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-k]');e.preventDefault();if(this.edit){if(el)this.drag={el,id:e.pointerId};return}
      if(el&&el.dataset.b){const b=el.dataset.b;this.ptr[e.pointerId]=b;IN.press(0,b);el.classList.add('dn');return}
      const r=this.tchRect(),L=toLogical(e.clientX,e.clientY),x=L[0]-r.left,y=L[1]-r.top;if(x<r.width*.5&&IN.tj.id===-1){IN.tj.id=e.pointerId;IN.tj.x=x;IN.tj.y=y;const j=$('#joy');j.style.left=x+'px';j.style.top=y+'px';j.classList.add('dn')}});
    addEventListener('pointermove',e=>{const r=this.tchRect(),Lp=toLogical(e.clientX,e.clientY);if(this.drag&&this.drag.id===e.pointerId){const k=this.drag.el.dataset.k,m=G.portrait?'p':'l',P=SAVE.set.tPos[m]||(SAVE.set.tPos[m]={});P[k]=[clamp((Lp[0]-r.left)/r.width*100,4,96),clamp((Lp[1]-r.top)/r.height*100,6,94)];this.layoutTouch();return}
      if(e.pointerId!==IN.tj.id)return;const R=44*SAVE.set.tSz/(SAVE.set.jSens||1),j=IN.tj;let dx=Lp[0]-r.left-j.x,dy=Lp[1]-r.top-j.y;const d=Math.hypot(dx,dy);if(d>R){j.x+=dx*(1-R/d);j.y+=dy*(1-R/d);dx*=R/d;dy*=R/d;const el=$('#joy');el.style.left=j.x+'px';el.style.top=j.y+'px'}
      const nx=dx/R,ny=dy/R;j.mx=Math.abs(nx)<.24?0:nx;j.my=Math.abs(ny)<.5?0:ny;$('#joy i').style.transform=`translate(${dx}px,${dy}px)`});
    const up=e=>{const b=this.ptr[e.pointerId];if(b){IN.release(0,b);delete this.ptr[e.pointerId];const el=TCH.querySelector(`[data-b="${b}"]`);if(el)el.classList.remove('dn')}
      if(e.pointerId===IN.tj.id){IN.tj.id=-1;IN.tj.mx=IN.tj.my=0;this.layoutTouch();$('#joy').classList.remove('dn');$('#joy i').style.transform=''}if(this.drag&&this.drag.id===e.pointerId){this.drag=null;saveGame()}};
    addEventListener('pointerup',up);addEventListener('pointercancel',up);
    $('#scanX').addEventListener('click',()=>SCAN.close());$('#portOK').addEventListener('click',()=>{this.portOK=true;this.touchVis()});
    $('#fsBtn').addEventListener('click',()=>{AU.init();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else this.goFull()});
    document.addEventListener('fullscreenchange',()=>{setTimeout(resize,120);this.touchVis()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(G.state==='play'||G.state==='pause'))this.wake(true)});
    setInterval(()=>this.preview(),50)},
  touchReset(){for(const k in this.ptr){const el=TCH.querySelector(`[data-b="${this.ptr[k]}"]`);if(el)el.classList.remove('dn')}this.ptr={};const j=$('#joy');if(j){j.classList.remove('dn');$('#joy i').style.transform=''}},
  layoutTouch(){const m=G.portrait?'p':'l',P=SAVE.set.tPos[m]||{},sz=SAVE.set.tSz;TCH.style.setProperty('--op',SAVE.set.tOp);TCH.style.top=G.portrait?G.cssH+'px':'0';
    for(const el of TCH.querySelectorAll('[data-k]')){const k=el.dataset.k;if(k==='joy'&&IN.tj.id!==-1)continue;const p=P[k]||TDEF[m][k];el.style.left=p[0]+'%';el.style.top=p[1]+'%';const s=TSZ[k]*sz*(G.portrait?1:Math.min(1,VP.h/380));el.style.width=el.style.height=s+'px';el.style.fontSize=Math.max(7,s*.15)+'px'}},
  touchVis(){const on=this.edit||(this.isTouch&&G.state==='play');TCH.classList.toggle('show',on);TCH.classList.toggle('edit',this.edit);$('#pauseBtn').classList.toggle('show',G.state==='play'&&!this.edit)},
  toast(a,b){const d=document.createElement('div');d.className='toast';d.innerHTML=`<b>${esc(a)}</b><span>${esc(b)}</span>`;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),3000)},
  show(n,arg){this.cur=n;this.arg=arg;if(n==='hud'){UIE.className='off';UIE.innerHTML='';this.touchVis();return}UIE.className='on s-'+n;UIE.innerHTML=this.S[n].call(this,arg);this.touchVis();const f=UIE.querySelector('.pri,button:not([disabled])');if(f&&!this.isTouch)f.focus()},
  loadProg(v){const b=$('#lbar i');if(b)b.style.width=Math.round(v*100)+'%';const p=$('#lbar b');if(p)p.textContent=Math.round(v*100)+'%'},
  go(n){this.ret.push(this.cur);this.show(n)},
  back(){if(this.edit){this.act('editdone');return}if(this.cur==='title'||this.cur==='hud'||this.cur==='load'||this.cur==='win'||this.cur==='over'||this.cur==='ending')return;AU.sfx('back');if(this.cur==='pause'){this.act('resume');return}const r=this.ret.pop()||(G.state==='pause'?'pause':'title');this.show(r)},
  pause(){if(G.state!=='play')return;if(NET.on&&NET.role==='guest'){NET.send({t:'req',a:'pause'});return}if(NET.on&&NET.peer)NET.send({t:'ui',s:'pause'});G.state='pause';IN.clear();this.ret=[];this.show('pause');AU.sfx('ui2')},
  act(a){const[k,x,y]=a.split(':');AU.sfx(k==='back'?'back':'ui');
    switch(k){
      case'play':this.ret=['title'];this.show('map');break;
      case'go':if(x==='title'){this.ret=[];this.show('title')}else this.go(x);break;
      case'back':this.back();break;
      case'sel':SAVE.char=x;saveGame();this.show('chars');break;
      case'mode':G.coop=x==='2';IN.coop=G.coop;this.show('chars');break;
      case'stage':startLevel(+x);break;
      case'who':this.who=x;this.show('inv');break;
      case'equip':SAVE.eq[this.who||SAVE.char][x]=y;saveGame();this.show('inv');break;
      case'buy':{const it=(x==='sword'?SWORDS:ARMORS)[y];if(SAVE.gold>=it.cost){SAVE.gold-=it.cost;(x==='sword'?SAVE.swords:SAVE.armors).push(y);SAVE.eq[this.who||SAVE.char][x]=y;AU.sfx('buy');saveGame()}this.show('inv')}break;
      case'upg':{const c=upgCost(x);if(SAVE.gold>=c&&(SAVE.upg[x]||0)<5){SAVE.gold-=c;SAVE.upg[x]=(SAVE.upg[x]||0)+1;AU.sfx('buy');saveGame()}this.show('inv')}break;
      case'pot':if(SAVE.gold>=40){SAVE.gold-=40;SAVE.potions++;AU.sfx('buy');saveGame()}this.show('inv');break;
      case'skill':if(SAVE.sp>0&&sk(x)<3){SAVE.sp--;SAVE.skills[x]=sk(x)+1;AU.sfx('buy');saveGame()}this.show('skills');break;
      case'q':SAVE.set.q=+x;setQuality();saveGame();this.show('settings');break;
      case'diff':SAVE.set.diff=clamp(+x,0,4);saveGame();this.show('settings');break;
      case'tog':SAVE.set[x]=SAVE.set[x]?0:1;saveGame();if(x==='autoRot')resize();this.show(this.cur==='map'?'map':'settings');break;
      case'lbper':BOARD.per=x;BOARD.rows=null;this.show('board');break;
      case'lbcat':BOARD.cat=x;BOARD.rows=null;this.show('board');break;
      case'edit':this.edit=true;this.isTouchWas=this.isTouch;UIE.className='on s-edit';UIE.innerHTML='<div class="editbar"><span>Drag each control to where your thumbs rest.</span><button data-a="editreset">Reset</button><button class="pri" data-a="editdone">Done</button></div>';this.layoutTouch();this.touchVis();break;
      case'editreset':SAVE.set.tPos={};this.layoutTouch();saveGame();break;
      case'editdone':this.edit=false;saveGame();this.show('settings');break;
      case'full':{const d=document.documentElement;try{const p=d.requestFullscreen?d.requestFullscreen():null;if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>this.toast('Fullscreen is blocked here','Rotate your phone instead'));else if(!p)this.toast('Fullscreen is not available','Rotate your phone instead')}catch(e){this.toast('Fullscreen is blocked here','Rotate your phone instead')}}break;
      case'reset':if(x==='yes'){resetSave();this.toast('Save erased','A fresh journey begins');this.show('settings')}else{UIE.querySelector('[data-a="reset"]').outerHTML='<button class="danger" data-a="reset:yes">Erase everything? Tap again</button>'}break;
      case'resume':for(const p of G.players){bakeHero(p.ch);p.refresh()}G.state='play';this.show('hud');IN.clear();break;
      case'retry':retry();break;
      case'quit':G.state='title';G.lvl=null;AU.music('title');this.ret=['title'];this.show('map');saveGame();break;
      case'next':startLevel(+x);break}},
  preview(){if(this.cur!=='chars')return;this.pv++;const seq=['idle','run','atk1','atk2','atk3','heavy','special','victory'];for(const cv of UIE.querySelectorAll('canvas[data-pv]')){const ch=cv.dataset.pv,S=HSHEET[ch];if(!S)continue;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,cv.width,cv.height);const a=seq[Math.floor(this.pv/26)%seq.length],t=(this.pv%26)*3;drawSprite(x,S,a,S.meta[a].loop?this.pv*3:t,cv.width/2-4,cv.height-5,1)}},
  S:{
   load(i){const st=i!=null?STAGES[i]:null;return`<div class="load">${st?`<h2>${esc(st.name)}</h2><p class="line">${esc(st.line)}</p>`:'<h2>Sharpening blades</h2>'}<div id="lbar"><i></i></div><p class="tip">${esc(pick(TIPS))}</p></div>`},
   title(){return`<div class="title"><div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">Dragon Slayer</div></div><nav class="menu"><button class="pri" data-a="play">Play</button><button data-a="go:chars">Character selection</button><button data-a="go:settings">Settings</button><button data-a="go:credits">Credits</button></nav><p class="by">CREATED BY SAM</p></div>`},
   chars(){const nm=['Power','Guard','Speed','Critical'];let h='<div class="panel wide"><h2>Choose your blade</h2><div class="cards">';for(const ch of['sam','sya']){const H=HERO[ch],on=SAVE.char===ch;
       h+=`<div class="card ${on?'on':''}" style="--c:${H.col}"><canvas data-pv="${ch}" width="80" height="68"></canvas><div class="ci"><h3>${H.name}</h3><p>${H.tag}</p><div class="stats">${H.stats.map((v,i)=>`<label>${nm[i]}<span><i style="width:${v*10}%"></i></span></label>`).join('')}</div><p class="sk">Special: ${H.special}<br>Ultimate: ${H.ult}</p><button data-a="sel:${ch}" ${on?'disabled':''}>${on?'Selected':'Select '+H.name}</button></div></div>`}
     return h+`</div><div class="row"><button class="seg ${G.coop?'':'on'}" data-a="mode:1">1 player</button><button class="seg ${G.coop?'on':''}" data-a="mode:2">2 players, one keyboard</button></div>${G.coop?'<p class="hint">Player 1 is SAM on WASD, F, G, Space. Player 2 is SYA on arrows, J, U, K.</p>':''}<div class="row end"><button data-a="back">Back</button><button class="pri" data-a="play">Continue</button></div></div>`},
   map(){let h=`<div class="panel wide"><div class="bar"><h2>World map</h2><p class="res"><b class="g">${SAVE.gold} gold</b><b>Level ${SAVE.lvl}</b><b class="p">${SAVE.potions} potions</b></p></div><ol class="stages">`;
     STAGES.forEach((s,i)=>{const lock=i+1>SAVE.prog&&!(window.RB&&RB.admAll&&RB.admAll());h+=`<li><button class="stage" data-a="stage:${i}" ${lock?'disabled':''}><b>${i+1}</b><span class="nm">${esc(s.name)}</span><span class="bs">${lock?'Locked':esc(ENEMY[s.boss].n)}</span>${SAVE.best[i]?`<i class="gr">${SAVE.best[i]}</i>`:''}</button></li>`});
     return h+`</ol><div class="row"><button data-a="go:inv">Inventory and forge</button><button data-a="go:skills">Skills${SAVE.sp?' ('+SAVE.sp+')':''}</button><button data-a="go:ach">Achievements</button><button data-a="go:chars">Hero: ${HERO[SAVE.char].name}${G.coop?' + SYA':''}</button><button data-a="go:title">Title</button></div></div>`},
   inv(){const who=this.who||(this.who=SAVE.char),eq=SAVE.eq[who],row=(type,id,it)=>{const own=(type==='sword'?SAVE.swords:SAVE.armors).includes(id),on=eq[type]===id,lv=SAVE.upg[id]||0;let act;
       if(own){act=on?'<span class="tag">Equipped</span>':`<button data-a="equip:${type}:${id}">Equip</button>`;if(type==='sword'&&lv<5)act+=`<button data-a="upg:${id}" ${SAVE.gold<upgCost(id)?'disabled':''}>Forge +1 for ${upgCost(id)}</button>`}
       else if(it.leg)act='<span class="tag dim">Not found yet</span>';else act=`<button data-a="buy:${type}:${id}" ${SAVE.gold<it.cost?'disabled':''}>Buy for ${it.cost}</button>`;
       return`<li class="${on?'on':''} ${it.leg?'leg':''}"><div><b>${esc(it.n)}${lv?' +'+lv:''}</b><small>${type==='sword'?'Attack +'+(it.atk+lv*2):'Defense +'+it.def}. ${esc(it.d)}</small></div><div class="acts">${act}</div></li>`};
     const s=calcStats(who);return`<div class="panel wide"><div class="bar"><h2>Inventory and forge</h2><p class="res"><b class="g">${SAVE.gold} gold</b></p></div><div class="row"><button class="seg ${who==='sam'?'on':''}" data-a="who:sam">SAM</button><button class="seg ${who==='sya'?'on':''}" data-a="who:sya">SYA</button><span class="sum">HP ${s.maxHp}, attack ${Math.round(s.atk)}, defense ${Math.round(s.def)}, critical ${Math.round(s.crit*100)}%</span></div>
      <div class="cols"><section><h3>Swords</h3><ul class="items">${Object.keys(SWORDS).map(k=>row('sword',k,SWORDS[k])).join('')}</ul></section><section><h3>Armor</h3><ul class="items">${Object.keys(ARMORS).map(k=>row('armor',k,ARMORS[k])).join('')}</ul><h3>Potions</h3><ul class="items"><li><div><b>Healing potion, you carry ${SAVE.potions}</b><small>Restores 45% health.</small></div><div class="acts"><button data-a="pot" ${SAVE.gold<40?'disabled':''}>Buy for 40</button></div></li></ul></section></div><div class="row end"><button data-a="back">Back</button></div></div>`},
   skills(){let h=`<div class="panel wide"><div class="bar"><h2>Skill tree</h2><p class="res"><b>${SAVE.sp} skill point${SAVE.sp===1?'':'s'}</b></p></div><div class="cols three">`;for(const b of['Power','Guard','Arcana'])h+=`<section><h3>${b}</h3><ul class="items">${SKILLS.filter(s=>s.b===b).map(s=>`<li><div><b>${s.n}</b><small>${s.d}</small><span class="pips">${[0,1,2].map(i=>`<i class="${sk(s.id)>i?'on':''}"></i>`).join('')}</span></div><div class="acts"><button data-a="skill:${s.id}" ${SAVE.sp<1||sk(s.id)>=3?'disabled':''}>${sk(s.id)>=3?'Max':'Learn'}</button></div></li>`).join('')}</ul></section>`;return h+'</div><p class="hint">Each level grants one skill point.</p><div class="row end"><button data-a="back">Back</button></div></div>'},
   settings(){const s=SAVE.set,sl=(k,l,mn,mx,st)=>`<label class="sl">${l}<input type="range" data-s="${k}" min="${mn}" max="${mx}" step="${st}" value="${s[k]}"></label>`;
     return`<div class="panel"><h2>Settings</h2>${sl('mus','Music volume',0,1,.05)}${sl('sfx','Effects volume',0,1,.05)}<div class="row"><span class="lb">Graphics</span>${['Low','Medium','High'].map((n,i)=>`<button class="seg ${s.q===i?'on':''}" data-a="q:${i}">${n}</button>`).join('')}</div>
      <div class="row"><button class="seg ${s.shake?'on':''}" data-a="tog:shake">Screen shake ${s.shake?'on':'off'}</button><button class="seg ${s.num?'on':''}" data-a="tog:num">Damage numbers ${s.num?'on':'off'}</button></div>
      <h3>Touch controls</h3>${sl('tOp','Button opacity',.15,1,.05)}${sl('tSz','Button size',.7,1.4,.05)}<div class="row"><button data-a="edit">Move buttons</button><button data-a="full">Fullscreen</button></div>
      <h3>Keyboard</h3><p class="hint">Move with arrows or WASD. Attack J or F. Heavy U or G. Jump K or Space. Dodge L or Shift. Special I or R. Ultimate O or T. Potion P or Q. Hold Down to block. Up at a chest opens it. Esc pauses.</p>
      <div class="row end">${G.state==='pause'?'':'<button class="danger" data-a="reset">Erase save data</button>'}<button class="pri" data-a="back">Back</button></div>${saveOK?'':'<p class="hint">This browser is blocking storage, so progress lasts only until the page closes.</p>'}</div>`},
   credits(){return`<div class="panel"><h2>Credits</h2><p class="big">CREATED BY SAM</p><p>Game design, direction and world: SAM.</p><p class="hint">Every sprite, animation frame, background, sound effect and song in this game is generated in code at load time. No external art or audio files are used.</p><div class="row end"><button class="pri" data-a="back">Back</button></div></div>`},
   ach(){return`<div class="panel wide"><div class="bar"><h2>Achievements</h2><p class="res"><b>${Object.keys(SAVE.ach).length} of ${ACH.length}</b></p></div><ul class="ach">${ACH.map(a=>`<li class="${SAVE.ach[a[0]]?'on':''}"><b>${esc(a[1])}</b><small>${esc(a[2])}</small></li>`).join('')}</ul><div class="row end"><button class="pri" data-a="back">Back</button></div></div>`},
   pause(){return`<div class="panel narrow"><h2>Paused</h2><nav class="menu"><button class="pri" data-a="resume">Resume</button><button data-a="go:inv">Inventory</button><button data-a="go:skills">Skills${SAVE.sp?' ('+SAVE.sp+')':''}</button><button data-a="go:settings">Settings</button><button data-a="retry">Restart from checkpoint</button><button data-a="quit">Leave stage</button></nav></div>`},
   over(){return`<div class="panel narrow over"><h2>You fell</h2><p>${esc(STAGES[G.lvl.i].name)} is not finished with you. The last checkpoint still burns.</p><nav class="menu"><button class="pri" data-a="retry">Retry from checkpoint</button><button data-a="quit">Leave stage</button></nav></div>`},
   win(r){const m=Math.floor(r.sec/60),s=String(r.sec%60).padStart(2,'0');return`<div class="panel narrow win"><h2>Stage clear</h2><div class="grade g${r.grade}">${r.grade}</div><dl><dt>Time</dt><dd>${m}:${s}</dd><dt>Best combo</dt><dd>${r.s.combo} hits</dd><dt>Damage taken</dt><dd>${r.s.dmg}</dd><dt>Enemies defeated</dt><dd>${r.s.kills}</dd><dt>Gold found</dt><dd>${r.s.gold}</dd><dt>Clear bonus</dt><dd>+${r.bonus}</dd></dl><nav class="menu">${r.i<5?`<button class="pri" data-a="next:${r.i+1}">Next stage</button>`:''}<button data-a="quit">World map</button></nav></div>`},
   ending(r){return`<div class="panel narrow win"><h2>The dragon is slain</h2><div class="grade g${r.grade}">${r.grade}</div><p>Dravok’s fire goes out over the mountain. Emberfall will be rebuilt, and two names will be carved over its gate.</p><p class="big">SAM &amp; SYA</p><p class="by">CREATED BY SAM</p><nav class="menu"><button class="pri" data-a="quit">World map</button></nav></div>`}}
};
/* ===== tiny QR encoder (byte mode, ECC level M, versions 1-25) used for offline WebRTC signaling ===== */
const QR=(()=>{
  const ECC=[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28];
  const NB=[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21];
  const gmul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
  const rawMods=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const dataCW=v=>Math.floor(rawMods(v)/8)-ECC[v]*NB[v];
  function rsDiv(d){const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<d;j++){r[j]=gmul(r[j],root);if(j+1<d)r[j]^=r[j+1]}root=gmul(root,2)}return r}
  function rsRem(data,div){const r=new Array(div.length).fill(0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=gmul(c,f))}return r}
  function alignPos(v){if(v===1)return[];const n=Math.floor(v/7)+2,size=v*4+17,step=v===32?26:Math.ceil((v*4+4)/(n*2-2))*2,r=[6];for(let p=size-7;r.length<n;p-=step)r.splice(1,0,p);return r}
  function encode(text){
    const bytes=Array.from(new TextEncoder().encode(text));let ver=0;
    for(let v=1;v<=25;v++){const cap=dataCW(v)*8,need=4+(v<=9?8:16)+bytes.length*8;if(need<=cap){ver=v;break}}
    if(!ver)throw new Error('Text too long for QR');
    const bits=[],push=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
    push(4,4);push(bytes.length,ver<=9?8:16);for(const b of bytes)push(b,8);
    const cap=dataCW(ver)*8;push(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];data.push(b)}
    for(let p=0xEC;data.length<dataCW(ver);p^=0xEC^0x11)data.push(p);
    const nb=NB[ver],el=ECC[ver],raw=Math.floor(rawMods(ver)/8),nShort=nb-raw%nb,shortLen=Math.floor(raw/nb),div=rsDiv(el),blocks=[];
    for(let i=0,k=0;i<nb;i++){const dat=data.slice(k,k+shortLen-el+(i<nShort?0:1));k+=dat.length;const ec=rsRem(dat,div);if(i<nShort)dat.push(0);blocks.push(dat.concat(ec))}
    const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==shortLen-el||j>=nShort)all.push(b[i])});
    const size=ver*4+17,M=[],F=[];for(let y=0;y<size;y++){M.push(new Array(size).fill(false));F.push(new Array(size).fill(false))}
    const fn=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
    for(let i=0;i<size;i++){fn(6,i,i%2===0);fn(i,6,i%2===0)}
    const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size)fn(x,y,d!==2&&d!==4)}};
    finder(3,3);finder(size-4,3);finder(3,size-4);
    const al=alignPos(ver),na=al.length;for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)fn(al[i]+dx,al[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
    const drawFormat=mask=>{const d=(0<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>((b>>>i)&1)!==0;
      for(let i=0;i<=5;i++)fn(8,i,g(i));fn(8,7,g(6));fn(8,8,g(7));fn(7,8,g(8));for(let i=9;i<15;i++)fn(14-i,8,g(i));
      for(let i=0;i<8;i++)fn(size-1-i,8,g(i));for(let i=8;i<15;i++)fn(8,size-15+i,g(i));fn(8,size-8,true)};
    drawFormat(0);
    if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const bit=((b>>>i)&1)!==0,a=size-11+i%3,c=Math.floor(i/3);fn(a,c,bit);fn(c,a,bit)}}
    let i=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<size;v++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-v:v;if(!F[y][x]&&i<all.length*8){M[y][x]=((all[i>>>3]>>>(7-(i&7)))&1)!==0;i++}}}
    const maskF=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&maskF[m](x,y))M[y][x]=!M[y][x]};
    const penalty=()=>{let p=0;for(let y=0;y<size;y++){let run=1;for(let x=1;x<=size;x++){if(x<size&&M[y][x]===M[y][x-1])run++;else{if(run>=5)p+=run-2;run=1}}}
      for(let x=0;x<size;x++){let run=1;for(let y=1;y<=size;y++){if(y<size&&M[y][x]===M[y-1][x])run++;else{if(run>=5)p+=run-2;run=1}}}
      for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
      let dark=0;for(const r of M)for(const c of r)if(c)dark++;p+=Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10;return p};
    let best=0,bp=1e9;for(let m=0;m<8;m++){apply(m);drawFormat(m);const p=penalty();if(p<bp){bp=p;best=m}apply(m)}
    apply(best);drawFormat(best);return{size,M,ver}}
  function canvas(text,px){const q=encode(text),s=px||Math.max(3,Math.floor(300/(q.size+8))),c=document.createElement('canvas');c.width=c.height=(q.size+8)*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
    for(let y=0;y<q.size;y++)for(let X=0;X<q.size;X++)if(q.M[y][X])x.fillRect((X+4)*s,(y+4)*s,s,s);return c}
  return{encode,canvas};
})();

/* ===== NETWORK CO-OP: host-authoritative, two transports =====
   LOCAL HOTSPOT : WebRTC DataChannel, offer/answer exchanged as QR codes (no internet, no server)
   ONLINE / LAN  : WebSocket relay server (server/server.js) with room codes and reconnect tokens
   The host simulates everything (both heroes, enemies, damage, loot). The guest sends its pad
   every tick and renders interpolated snapshots + replayed effect events. */
const NET_PROTO=3;
const ONLINE_SERVER_URL='';  /* e.g. 'wss://samsya-server.onrender.com/ws'  (leave '' to use the server that served this page) */
const r2=v=>Math.round(v*100)/100;

/* ---- compact SDP: keeps only what a DataChannel needs, so it fits in a scannable QR ---- */
function sdpPack(sdp,kind){const g=k=>{const m=sdp.match(new RegExp('a='+k+':([^\\r\\n]*)'));return m?m[1].trim():''};
  const fp=(g('fingerprint').split(' ')[1]||'');const bin=fp.split(':').map(h=>String.fromCharCode(parseInt(h,16))).join('');
  const su={actpass:'x',active:'a',passive:'p'}[g('setup')]||'x';const C=[];
  for(const m of sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gi)){const c=m[1]+','+(+m[2]).toString(36)+(m[3]==='srflx'?',s':'');if(!C.includes(c))C.push(c)}
  return['SS1',kind,su,g('ice-ufrag'),g('ice-pwd'),btoa(bin).replace(/=+$/,''),C.join(';')].join('|')}
function sdpUnpack(s,want){s=String(s||'').trim().replace(/\s+/g,'');const p=s.split('|');if(p[0]!=='SS1'||p.length<7)throw new Error('That is not a SAM & SYA connection code');
  const[,kind,su,uf,pw,fb,cs]=p;if(want&&kind!==want)throw new Error(want==='O'?'This is an answer code. Scan the HOST invite instead.':'This is an invite code. Scan the code shown on your partner\u2019s phone after they joined.');
  const bin=atob(fb+'='.repeat((4-fb.length%4)%4)),fp=[...bin].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0').toUpperCase()).join(':');
  const L=['v=0','o=- 4611731400430051336 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','a=msid-semantic: WMS','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
    'a=ice-ufrag:'+uf,'a=ice-pwd:'+pw,'a=ice-options:trickle','a=fingerprint:sha-256 '+fp,'a=setup:'+({x:'actpass',a:'active',p:'passive'}[su]||'actpass'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144'];
  (cs?cs.split(';'):[]).forEach((c,i)=>{const[ip,pt,t]=c.split(',');L.push(`a=candidate:${i+1} 1 udp ${2122260223-i*256} ${ip} ${parseInt(pt,36)} typ ${t==='s'?'srflx':'host'} generation 0`)});
  L.push('a=end-of-candidates');return L.join('\r\n')+'\r\n'}

/* ---- NETCODE v2: shared settings and state coalescing ----
   NETCFG is kept outside the save file (key ds_netcfg): p2p = direct connection for online rooms,
   pred = guest-side movement prediction. Both can be switched from the connection panel. */
const NETCFG=(()=>{const d={p2p:1,pred:1};try{Object.assign(d,JSON.parse(localStorage.getItem('ds_netcfg')||'{}'))}catch(e){}return d})();
function netcfgSave(){try{localStorage.setItem('ds_netcfg',JSON.stringify(NETCFG))}catch(e){}}
const FB_GAP=45,FB_SWEEP=900,P2P_HI=48000,P2P_TRIES=3,EV_SOFT=180;
/* A direct connection shows each phone's public IP address to the other phone. Rooms opened by code are between
   people who know each other; Quick Match pairs strangers, so it stays on the relay unless this is set to true. */
const P2P_QUICK=false;
const P2P_ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
const EV_FX={pt:1,sparks:1,dust:1,fireP:1};
/* effect events are cosmetic except breakTile and music: when a merged snapshot grows too large, particles go first */
function evTrim(ev){if(ev.length<=EV_SOFT)return ev;let cut=ev.length-EV_SOFT;const o=[];for(const e of ev){if(cut>0&&EV_FX[e[0]]){cut--;continue}o.push(e)}
  if(o.length<=EV_SOFT*2)return o;let c2=o.length-EV_SOFT*2;return o.filter(e=>{if(c2>0&&(e[0]==='num'||e[0]==='fxAdd'||e[0]==='sfx')){c2--;return false}return true})}
/* fold an unsent snapshot A into the newer snapshot B. Snapshots carry enemy deltas and effect events,
   so an old one cannot simply be dropped: its deltas and events move into the one that replaces it. */
function snapMerge(A,B){if(!A||A.L!==B.L||B.full)return B;
  const E=Object.assign({},A.e);for(const id in B.e)E[id]=E[id]?Object.assign({},E[id],B.e[id]):B.e[id];
  let rm=A.rm?A.rm.filter(id=>!(id in B.e)):[];if(B.rm){for(const id of B.rm)delete E[id];rm=rm.concat(B.rm)}
  B.e=E;if(rm.length)B.rm=rm;else delete B.rm;
  if(A.ev)B.ev=evTrim(B.ev?A.ev.concat(B.ev):A.ev);
  if(A.w&&!B.w)B.w=A.w;if(A.full)B.full=1;B.mc=(A.mc|0)+1+(B.mc|0);return B}

/* ---- transport: WebRTC (local) ---- */
class RTCT{
  constructor(h){this.h=h;this.kind='rtc';this.pc=new RTCPeerConnection({iceServers:[]});this.pc.onconnectionstatechange=()=>{const s=this.pc.connectionState;if(s==='failed'||s==='closed')this.lost('rtc '+s)}}
  bind(dc){this.dc=dc;dc.bufferedAmountLowThreshold=8000;dc.onbufferedamountlow=()=>this.pump();dc.onopen=()=>this.h.peer(true);dc.onclose=()=>this.lost('channel closed');dc.onmessage=e=>this.h.msg(e.data)}
  lost(r){if(this.dead)return;this.dead=true;this.h.peer(false,r)}
  gather(){return new Promise(res=>{const pc=this.pc;if(pc.iceGatheringState==='complete')return res();const t=setTimeout(res,3500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);res()}})})}
  async offer(){this.bind(this.pc.createDataChannel('g',{ordered:true}));await this.pc.setLocalDescription(await this.pc.createOffer());await this.gather();return sdpPack(this.pc.localDescription.sdp,'O')}
  async answer(code){const sdp=sdpUnpack(code,'O');this.pc.ondatachannel=e=>this.bind(e.channel);await this.pc.setRemoteDescription({type:'offer',sdp});await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gather();return sdpPack(this.pc.localDescription.sdp,'A')}
  async accept(code){await this.pc.setRemoteDescription({type:'answer',sdp:sdpUnpack(code,'A')})}
  send(s){if(this.dc&&this.dc.readyState==='open'){if(this.dc.bufferedAmount>1e6)return;this.dc.send(s)}}
  /* state (snapshots, input) is latest-wins: while the channel is congested it is merged instead of queued or dropped */
  sendObj(o){const dc=this.dc;if(!dc||dc.readyState!=='open')return;if(o.t==='s')this.ps=snapMerge(this.ps,o);else if(o.t==='in')this.pin=o;else{try{dc.send(JSON.stringify(o))}catch(e){}return}this.pump()}
  pump(){const dc=this.dc;if(!dc||dc.readyState!=='open'||dc.bufferedAmount>P2P_HI)return;try{if(this.pin){dc.send(JSON.stringify(this.pin));this.pin=null}if(this.ps){dc.send(JSON.stringify(this.ps));this.ps=null}}catch(e){}}
  close(){this.dead=true;try{this.dc&&this.dc.close()}catch(e){}try{this.pc.close()}catch(e){}}
}
/* ---- transport: WebSocket relay (online, or LAN server running in Termux) ---- */
class WST{
  constructor(h,url){this.h=h;this.kind='ws';this.url=url;this.code=null;this.token=null;this.want=null;this.tries=0;this.closed=false}
  open(first){this.want=first;this.connect()}
  connect(){let ws;try{ws=this.ws=new WebSocket(this.url)}catch(e){this.h.err('Bad server address');return}
    ws.onopen=()=>{this.tries=0;ws.send(JSON.stringify(this.token?{t:'rejoin',code:this.code,token:this.token,v:NET_PROTO}:this.want))};
    ws.onmessage=e=>{const d=e.data;if(d[0]==='>'){this.h.msg(d.slice(1));return}let m;try{m=JSON.parse(d)}catch(x){return}
      if(m.t==='created'||m.t==='joined'||m.t==='rejoined'){this.code=m.code;this.token=m.token;this.slot=m.slot;this.h.room(m)}
      else if(m.t==='peer')this.h.peer(!!m.on,m.on?'':'partner offline');
      else if(m.t==='err'){this.h.err(m.m);if(m.fatal){this.closed=true;ws.close()}}};
    ws.onclose=()=>{if(this.closed)return;this.h.link(false);if(this.token&&this.tries<30){this.tries++;setTimeout(()=>{if(!this.closed)this.connect()},2000)}else if(!this.token)this.h.err('Cannot reach the multiplayer server')};
    ws.onerror=()=>{}}
  send(s){if(this.ws&&this.ws.readyState===1)this.ws.send('>'+s)}
  sendObj(o){const ws=this.ws;if(!ws||ws.readyState!==1)return;if(o.t==='s')this.ps=snapMerge(this.ps,o);else if(o.t==='in')this.pin=o;else{ws.send('>'+JSON.stringify(o));return}this.pump()}
  pump(){const ws=this.ws;if(!ws||ws.readyState!==1)return;if(ws.bufferedAmount>P2P_HI){if(!this.pt)this.pt=setTimeout(()=>{this.pt=0;this.pump()},30);return}
    if(this.pin){ws.send('>'+JSON.stringify(this.pin));this.pin=null}if(this.ps){ws.send('>'+JSON.stringify(this.ps));this.ps=null}}
  close(){this.closed=true;clearTimeout(this.pt);try{this.ws&&this.ws.send(JSON.stringify({t:'leave'}))}catch(e){}try{this.ws&&this.ws.close()}catch(e){}}
}

/* ---- transport: Firebase Realtime Database relay (online rooms on GitHub Pages, no own server) ----
   rooms/{CODE}: host uid, guest uid, p0/p1 presence, m/0 and m/1 message inboxes (batched, deleted after reading)
   v2 keeps the same paths and the same message format. What changed is how the inboxes are used:
   - State is latest-wins. While a write is still waiting for its acknowledgment, newer snapshots are merged
     into the unsent one and newer input replaces the unsent input. A slow link now lowers the update rate
     instead of growing a queue of stale state (that queue is what produced pings above 2000 ms).
   - Only a window of writes may be unacknowledged. The window follows the acknowledgment time: it shrinks as soon
     as writes take clearly longer than the best time seen on this connection (a queue is forming) and grows back
     while they do not. That acknowledgment time is the server response time shown in the connection panel.
   - The first message after an idle gap leaves at once; the old fixed 50 ms wait is gone.
   - Read messages are deleted with one multi-path update per FB_SWEEP ms, not one remove per message.
   - With both players present the room doubles as signaling for a direct WebRTC channel. Snapshots, input
     and pings move to it; presence and control messages stay here, and this relay remains the fallback. */
class FBT{
  constructor(h,role,code){this.h=h;this.kind='fb';this.role=role;this.slot=role==='host'?0:1;this.code=String(code||'').toUpperCase().trim();this.un=[];this.closed=false;this.other=false;this.conn=null;this.D=null;
    this.rel=[];this.pin=null;this.ps=null;this.ppi=null;this.ppo=null;this.ft=0;this.infl=0;this.gen=0;this.lastTx=0;this.del=[];this.dt=0;this.bulk=true;this.srv=0;this.srvMin=0;this.cw=3;this.okN=0;this.nTx=0;this.bTx=0;this.nRx=0;this.nP2P=0;this.bP2P=0;this.p2p=null;this.p2pN=0}
  static mk(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(5));let c='';for(const b of r)c+=A[b%A.length];return c}
  p(x){return'rooms/'+this.code+(x?'/'+x:'')}
  denied(e){return/permission/i.test(((e&&e.code)||'')+' '+((e&&e.message)||''))}
  fatal(m){this.h.err(m);this.close(true)}
  async open(){this.ot=setTimeout(()=>{if(!this.closed&&!this.live)this.fatal(t('mp.fail',{c:'timeout'}))},15000);
    const D=await CLOUD.rtdb();if(this.closed)return;if(!D){this.fatal(t('mp.nodb'));return}
    this.D=D;const F=D.fn,db=D.db,uid=CLOUD.user&&CLOUD.user.uid;if(!uid){this.fatal(t('mp.needlogin'));return}
    try{
      if(this.role==='host'){let ok=false;
        for(let i=0;i<6&&!ok;i++){this.code=FBT.mk();const ex=await F.get(F.ref(db,this.p()));if(ex.exists())continue;
          await F.set(F.ref(db,this.p()),{host:uid,v:NET_PROTO,t:F.serverTimestamp()});ok=true}
        if(!ok)throw new Error('no free room code');if(this.closed)return;
        this.listen();this.h.room({t:'created',code:this.code})}
      else{const sn=await F.get(F.ref(db,this.p()));if(this.closed)return;
        if(!sn.exists()){this.fatal(t('mp.noroom'));return}
        const r=sn.val()||{};if(r.v!==NET_PROTO){this.fatal('Both players need the same game version');return}
        if(r.guest&&r.guest!==uid&&r.p1){this.fatal(t('mp.full'));return}
        await F.set(F.ref(db,this.p('guest')),uid);await F.remove(F.ref(db,this.p('m/1')));if(this.closed)return;
        this.listen();this.h.room({t:'joined',code:this.code})}
    }catch(e){console.error('[RTDB]',e);if(!this.closed)this.fatal(this.denied(e)?t('mp.rules'):t('mp.fail',{c:(e&&(e.code||e.message))||'?'}))}}
  listen(){this.live=true;clearTimeout(this.ot);const F=this.D.fn,db=this.D.db,me=F.ref(db,this.p('p'+this.slot)),ot=1-this.slot;
    this.un.push(F.onValue(F.ref(db,'.info/connected'),sn=>{if(this.closed)return;const on=sn.val()===true;
      if(on){F.onDisconnect(me).remove().catch(()=>{});F.set(me,true).catch(e=>console.warn('[RTDB] presence',e))}
      if(this.conn!==null&&on!==this.conn){if(on){this.srvMin=0;this.cw=3;this.okN=0}this.h.link(on);if(on&&this.other)this.h.peer(true)}this.conn=on;if(on)this.kick()}));
    this.un.push(F.onValue(F.ref(db,this.p('p'+ot)),sn=>{if(this.closed)return;const on=sn.val()===true;if(on===this.other)return;this.other=on;
      if(on){this.h.peer(true);this.p2pN=0;clearTimeout(this.p2pT);this.p2pT=setTimeout(()=>this.p2pStart(),400)}else{this.p2pStop('',1);this.rel=[];this.pin=this.ps=this.ppi=this.ppo=null;this.h.peer(false,'Partner left')}}));
    this.un.push(F.onChildAdded(F.ref(db,this.p('m/'+this.slot)),sn=>{const v=sn.val();this.trash(sn);if(this.closed||!v||typeof v.d!=='string')return;
      this.nRx++;for(const x of v.d.split('\n'))if(x){if(x.startsWith('{"t":"rtc"'))this.sig(x);else this.h.msg(x)}}));
    if(this.role==='guest')this.un.push(F.onValue(F.ref(db,this.p('host')),sn=>{if(!sn.exists()&&!this.closed){this.other=false;this.h.peer(false,'Partner left');this.fatal(t('mp.closed'))}}))}
  /* read messages: deleted in bulk; falls back to one remove per message if the rules refuse the multi-path update */
  trash(sn){if(!this.bulk){this.D.fn.remove(sn.ref).catch(()=>{});return}this.del.push(sn.key);if(!this.dt)this.dt=setTimeout(()=>this.sweep(),FB_SWEEP)}
  sweep(){clearTimeout(this.dt);this.dt=0;if(!this.del.length||!this.D)return;const F=this.D.fn,base=this.p('m/'+this.slot),keys=this.del,u={};this.del=[];for(const k of keys)u[k]=null;
    F.update(F.ref(this.D.db,base),u).catch(e=>{if(!this.denied(e))return;this.bulk=false;for(const k of keys)F.remove(F.ref(this.D.db,base+'/'+k)).catch(()=>{})})}
  /* outgoing. s / in / pi / po are latest-wins slots, everything else is an ordered reliable queue */
  send(x){if(this.closed||!this.other||!this.D)return;this.rel.push(x);this.kick()}
  sendObj(o){if(this.closed||!this.other||!this.D)return;const k=o.t;
    if(k==='s')this.ps=snapMerge(this.ps,o);else if(k==='in')this.pin=o;else if(k==='pi')this.ppi=o;else if(k==='po')this.ppo=o;else{this.rel.push(JSON.stringify(o));this.kick();return}
    if(this.dcOK())this.fast();else this.kick()}
  win(){return this.cw}
  kick(){if(this.ft||this.closed||!this.D)return;const now=performance.now();
    if(this.infl>=this.win()){if(this.conn&&now-this.lastTx>6000){this.gen++;this.infl=0}else return}
    const w=this.lastTx+FB_GAP-now;this.ft=setTimeout(()=>{this.ft=0;this.flush()},w>0?w:0)}
  flush(force){clearTimeout(this.ft);this.ft=0;if(!this.D||this.closed)return;if(this.infl>=this.win()&&!force)return;
    const parts=this.rel;this.rel=[];
    if(!this.dcOK()){if(this.ppo){parts.push(JSON.stringify(this.ppo));this.ppo=null}if(this.ppi){parts.push(JSON.stringify(this.ppi));this.ppi=null}if(this.pin){parts.push(JSON.stringify(this.pin));this.pin=null}if(this.ps){parts.push(JSON.stringify(this.ps));this.ps=null}}
    if(!parts.length)return;const d=parts.join('\n'),F=this.D.fn,t0=performance.now(),g=this.gen;this.lastTx=t0;this.infl++;this.nTx++;this.bTx+=d.length;
    F.push(F.ref(this.D.db,this.p('m/'+(1-this.slot))),{d}).then(()=>{if(g!==this.gen)return;this.infl--;const ms=performance.now()-t0;this.srv=this.srv?this.srv*.8+ms*.2:ms;if(!this.srvMin||ms<this.srvMin)this.srvMin=ms;
      if(ms>this.srvMin*1.6+60){this.okN=0;if(this.cw>2)this.cw--}else if(++this.okN>=4){this.okN=0;if(this.cw<12)this.cw++}
      if(this.rel.length||this.ppi||this.ppo||this.pin||this.ps)this.kick()},e=>{if(g===this.gen)this.infl--;console.warn('[RTDB] send',e)})}
  /* direct channel: Firebase carries only the offer, the answer and the ICE candidates */
  dcOK(){const P=this.p2p;return!!(P&&P.up&&P.dc&&P.dc.readyState==='open')}
  fast(){const P=this.p2p,dc=P.dc;try{if(this.ppo){dc.send(JSON.stringify(this.ppo));this.ppo=null}if(this.ppi){dc.send(JSON.stringify(this.ppi));this.ppi=null}
      if(dc.bufferedAmount>P2P_HI)return;                 /* congested: keep merging, onbufferedamountlow resumes */
      if(this.pin){dc.send(JSON.stringify(this.pin));this.pin=null}if(this.ps){const x=JSON.stringify(this.ps);this.ps=null;dc.send(x);this.nP2P++;this.bP2P+=x.length}}catch(e){}}
  rtcSend(o){if(this.closed||!this.other||!this.D)return;this.rel.push(JSON.stringify(Object.assign({t:'rtc'},o)));this.kick()}
  p2pNew(id){const pc=new RTCPeerConnection({iceServers:P2P_ICE}),P={pc,dc:null,up:false,id:id||Math.random().toString(36).slice(2,8),t0:performance.now(),rx:0,rd:0,cq:[]};this.p2p=P;
    pc.onicecandidate=e=>{if(e.candidate&&this.p2p===P)this.rtcSend({c:e.candidate.toJSON(),i:P.id})};
    pc.onconnectionstatechange=()=>{const st=pc.connectionState;if(this.p2p===P&&(st==='failed'||st==='closed'))this.p2pStop(st)};
    P.to=setTimeout(()=>{if(this.p2p===P&&!P.up)this.p2pStop('timeout')},15000);
    P.bind=dc=>{P.dc=dc;dc.bufferedAmountLowThreshold=8000;
      dc.onopen=()=>{if(this.p2p!==P||this.closed)return;P.up=true;P.rx=performance.now();clearTimeout(P.to);if(this.h.path)this.h.path('p2p')};
      dc.onclose=()=>{if(this.p2p===P)this.p2pStop('closed')};
      dc.onbufferedamountlow=()=>{if(this.p2p===P&&this.dcOK()&&(this.pin||this.ps))this.fast()};
      dc.onmessage=e=>{if(this.p2p!==P||this.closed)return;P.rx=performance.now();this.h.msg(e.data)}};
    return P}
  p2pOK(){return!!NETCFG.p2p&&typeof RTCPeerConnection!=='undefined'&&(P2P_QUICK||NET.pvpIntent!=='quick')}
  p2pStart(){if(this.role!=='host'||this.closed||!this.other||!this.p2pOK()||this.p2pN>=P2P_TRIES)return;
    if(this.p2p&&(this.p2p.up||performance.now()-this.p2p.t0<15000))return;this.p2pStop('',1);this.p2pN++;let P;
    try{P=this.p2pNew();P.bind(P.pc.createDataChannel('g',{ordered:true}))}catch(e){this.p2pStop('',1);return}
    P.pc.createOffer().then(o=>P.pc.setLocalDescription(o)).then(()=>{if(this.p2p===P)this.rtcSend({o:P.pc.localDescription.sdp,i:P.id})}).catch(()=>{if(this.p2p===P)this.p2pStop('offer')})}
  sig(x){let m;try{m=JSON.parse(x)}catch(e){return}if(!this.p2pOK()||this.closed)return;
    if(m.x){if(this.p2p&&this.p2p.id===m.i)this.p2pStop('peer',1);return}
    const ice=P=>{P.rd=1;for(const c of P.cq)P.pc.addIceCandidate(c).catch(()=>{});P.cq=[]};
    if(m.o){if(this.role!=='guest')return;this.p2pStop('',1);let P;try{P=this.p2pNew(m.i)}catch(e){return}P.pc.ondatachannel=e=>P.bind(e.channel);
      P.pc.setRemoteDescription({type:'offer',sdp:m.o}).then(()=>{ice(P);return P.pc.createAnswer()}).then(a=>P.pc.setLocalDescription(a)).then(()=>{if(this.p2p===P)this.rtcSend({a:P.pc.localDescription.sdp,i:P.id})}).catch(()=>{if(this.p2p===P)this.p2pStop('answer')});return}
    const P=this.p2p;if(!P||P.id!==m.i)return;
    if(m.a){if(this.role==='host')P.pc.setRemoteDescription({type:'answer',sdp:m.a}).then(()=>ice(P)).catch(()=>{if(this.p2p===P)this.p2pStop('accept')})}
    else if(m.c){if(P.rd)P.pc.addIceCandidate(m.c).catch(()=>{});else P.cq.push(m.c)}}
  /* a direct channel that stops delivering is dropped after 3.5 s; the game continues on the relay */
  p2pCheck(){const P=this.p2p;if(P&&P.up&&performance.now()-P.rx>3500)this.p2pStop('stall')}
  p2pStop(why,quiet){const P=this.p2p;if(!P)return;this.p2p=null;clearTimeout(P.to);const was=P.up;P.up=false;try{if(P.dc)P.dc.onclose=null,P.dc.close()}catch(e){}try{P.pc.onconnectionstatechange=null;P.pc.close()}catch(e){}
    if(!quiet&&!this.closed&&this.other)this.rtcSend({x:1,i:P.id});
    if(this.closed)return;if(was&&this.h.path)this.h.path('relay');
    if(this.role==='host'&&this.other&&why!=='timeout'){clearTimeout(this.p2pT);this.p2pT=setTimeout(()=>this.p2pStart(),was?20000:6000)}
    if(this.pin||this.ps||this.ppi||this.ppo)this.kick()}
  close(gone){if(this.closed)return;if(!gone){this.flush(true);this.sweep()}this.p2pStop('',1);this.closed=true;clearTimeout(this.ft);clearTimeout(this.ot);clearTimeout(this.dt);clearTimeout(this.p2pT);for(const u of this.un){try{u()}catch(e){}}this.un=[];
    if(!this.D||gone)return;const F=this.D.fn,db=this.D.db,q=r=>F.remove(F.ref(db,this.p(r))).catch(()=>{});
    try{F.onDisconnect(F.ref(db,this.p('p'+this.slot))).cancel().catch(()=>{})}catch(e){}
    if(this.role==='host')setTimeout(()=>q(''),400);else{q('p1');q('m/1');q('guest')}}
}

const NET={on:false,role:null,mode:null,tr:null,peer:false,link:true,hero:'sam',rdy:[false,false],code:'',status:'',rtt:0,name:'',pname:'',inGame:false,lost:false,
  evq:[],depth:0,emit:false,orig:{},es:new Map(),known:new Set(),broken:new Set(),nid:0,rate:2,delay:5,
  q:[],cur:null,rt:null,et:new Map(),eo:new Map(),pc:[0,0,0,0,0,0,0],rpc:[0,0,0,0,0,0,0],lastIn:'',inT:0,lastRx:0,worldSig:'',
  get gi(){return this.hero==='sam'?1:0},              /* guest's player index */
  get hi(){return this.hero==='sam'?0:1},              /* host's player index */
  get me(){return this.role==='guest'?this.gi:this.hi},
  fbOK(){return CLOUD.configured()&&!!FIREBASE_CONFIG.databaseURL&&/^https?:$/.test(location.protocol)},
  serverLabel(){const u=this.serverURL();return u==='firebase'?t('srv.fb'):u},
  serverURL(){const s=(SAVE.set.srv||ONLINE_SERVER_URL||'').trim();if(s)return s;if(this.fbOK())return'firebase';if(/^https?:$/.test(location.protocol))return(location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws';return''},
  handlers(){return{msg:d=>this.rx(d),peer:(on,r)=>this.onPeer(on,r),room:m=>this.onRoom(m),err:m=>{this.status=m;UI.toast('Multiplayer',m);UI.netRefresh()},link:on=>{this.link=on;if(!on)this.onPeer(false,'Reconnecting to the server\u2026');this.status=on?'':'Reconnecting to the server\u2026';UI.netRefresh()},path:p=>{if(this.onPath)this.onPath(p)}}},
  begin(role,mode){this.end(true);this.on=true;this.role=role;this.mode=mode;this.peer=false;this.lost=false;this.rdy=[false,false];this.hero=SAVE.char||'sam';this.rate=mode==='local'?2:3;this.delay=mode==='local'?6:10;this.status='';this.name=CLOUD.name()||'Player';this.pname='';this.inGame=false},
  end(silent){if(this.tr){try{this.send({t:'bye'})}catch(e){}this.tr.close()}this.tr=null;this.on=false;this.role=null;this.peer=false;this.inGame=false;this.q=[];this.cur=null;this.et.clear();this.eo.clear();this.es.clear();this.known.clear();
    if(this.pingT){clearInterval(this.pingT);this.pingT=0}if(!silent&&G.lvl){G.state='title';G.lvl=null;AU.music('title')}},
  send(o){const tr=this.tr;if(!tr)return;if(tr.sendObj)tr.sendObj(o);else tr.send(JSON.stringify(o))},
  /* --- local hotspot (WebRTC) --- */
  async camWarm(){try{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(t=>t.stop());return true}catch(e){return false}},
  async hostLocal(){this.begin('host','local');this.tr=new RTCT(this.handlers());UI.netRefresh();await this.camWarm();this.offerCode=await this.tr.offer();return this.offerCode},
  async hostAccept(code){await this.tr.accept(code);this.status='Connecting\u2026';UI.netRefresh()},
  async joinLocal(code){this.begin('guest','local');this.tr=new RTCT(this.handlers());this.answerCode=await this.tr.answer(code);return this.answerCode},
  /* --- online / LAN server --- */
  online(role,code){const url=this.serverURL();
    if(url==='firebase'){if(!CLOUD.user){UI.toast('Multiplayer',t('mp.needlogin'));UI.go('account');return false}
      this.begin(role,'online');this.rate=4;this.delay=12;this.tr=new FBT(this.handlers(),role,code);this.status='Connecting to server\u2026';this.tr.open();return true}
    if(!url){UI.toast('Multiplayer','Set the server address first (Multiplayer \u2192 Server)');return false}
    this.begin(role,'online');this.tr=new WST(this.handlers(),url);this.status='Connecting to server\u2026';this.tr.open(role==='host'?{t:'create',v:NET_PROTO}:{t:'join',code:String(code||'').toUpperCase().trim(),v:NET_PROTO});return true},
  onRoom(m){this.code=m.code;this.link=true;this.status=m.t==='created'?'Waiting for your partner\u2026':'';if(m.t==='created')UI.show('room');UI.netRefresh()},
  onPeer(on,why){const was=this.peer;this.peer=on;this.lastRx=performance.now();
    if(on){this.lost=false;this.status='';this.send({t:'hi',v:NET_PROTO,name:this.name,role:this.role});
      if(!this.pingT)this.pingT=setInterval(()=>this.tickSlow(),1000);
      if(this.role==='host'){this.sendLobby();if(this.inGame&&G.lvl)this.resume()}
      if(!this.inGame&&UI.cur!=='room')UI.show('room');UI.netRefresh();if(!was)UI.toast('Multiplayer',this.role==='host'?'Partner joined':'Connected to host')}
    else if(was){this.status=why||'Connection lost';this.rdy=[false,false];
      if(this.inGame){if(this.role==='host'){if(G.state==='play'||G.state==='sync')G.state='pause'}else{G.state='pause'}this.lost=true;UI.show('netlost')}else UI.netRefresh();UI.toast('Multiplayer','Partner disconnected')}},
  tickSlow(){if(!this.peer)return;this.send({t:'pi',c:performance.now()});if(this.tr&&this.tr.kind==='rtc'&&performance.now()-this.lastRx>7000)this.onPeer(false,'No signal from partner')},
  sendLobby(){if(this.role==='host')this.send({t:'lob',hero:this.hero,rdy:this.rdy})},
  setReady(on){const i=this.role==='host'?0:1;this.rdy[i]=on;if(this.role==='host')this.sendLobby();else this.send({t:'rdy',on});UI.netRefresh()},
  setHero(h){if(this.role!=='host')return;this.hero=h;this.rdy=[false,false];this.sendLobby();UI.netRefresh()},
  leave(){this.end(false);G.coop=false;IN.coop=false;UI.ret=[];UI.show('title')},
  /* --- messages --- */
  rx(raw){let m;try{m=JSON.parse(raw)}catch(e){return}this.lastRx=performance.now();
    switch(m.t){
      case'hi':if(m.v!==NET_PROTO){UI.toast('Multiplayer','Both players need the same game version');this.leave();return}this.pname=String(m.name||'').slice(0,20);UI.netRefresh();break;
      case'pi':this.send({t:'po',c:m.c});break;
      case'po':this.rtt=Math.round(performance.now()-m.c);UI.netChip();break;
      case'lob':if(this.role==='guest'){this.hero=m.hero;this.rdy=m.rdy;UI.netRefresh()}break;
      case'rdy':if(this.role==='host'){this.rdy[1]=!!m.on;this.sendLobby();UI.netRefresh()}break;
      case'bye':UI.toast('Multiplayer','Your partner left the room');this.onPeer(false,'Partner left');break;
      case'start':if(this.role==='guest')this.guestStart(m);break;
      case'lvok':if(this.role==='host'&&G.lvl){this.es.clear();this.known.clear();this.worldSig='';this.rpc=m.pc||[0,0,0,0,0,0,0];this.send({t:'bt',b:[...this.broken]});if(G.state==='sync'||(G.state==='pause'&&this.waitResume)){G.state='play';UI.show('hud');if(this.waitResume)UI.toast('Multiplayer','Partner is back')}this.lost=false;this.waitResume=false}break;
      case'bt':if(this.role==='guest'&&G.lvl){for(const i of m.b)G.lvl.t[i]=0;G.lvl.dirty=1}break;
      case'in':if(this.role==='host')this.applyInput(m.m);break;
      case's':if(this.role==='guest'&&G.lvl&&m.L===G.lvl.i){this.q.push(m);if(this.q.length>40)this.q.splice(0,this.q.length-40)}break;
      case'ui':if(this.role==='guest')this.guestUI(m);break;
      case'req':if(this.role==='host')this.hostReq(m.a);break;
    }},
  hostReq(a){if(a==='pause'&&G.state==='play')UI.pause();else if(a==='resume'&&G.state==='pause'&&!this.lost)UI.act('resume');else if(a==='retry'&&G.state==='over')UI.act('retry')},
  guestUI(m){switch(m.s){
      case'pause':if(G.lvl){G.state='pause';IN.clear();UI.ret=[];UI.show('pause')}break;
      case'resume':if(G.lvl){G.state='play';UI.show('hud');IN.clear()}break;
      case'over':G.state='over';UI.show('over');break;
      case'retry':G.state='play';G.shots=[];G.zones=[];UI.show('hud');IN.clear();break;
      case'win':G.state='win';this.reward(m);UI.show(m.r.i>=5&&!MODE(m.r.i)?'ending':'win',m.r);break;
      case'duel':{G.state='win';const me=this.gi;SAVE.stats.pvpW=SAVE.stats.pvpW||0;SAVE.stats.pvpL=SAVE.stats.pvpL||0;if(m.r.w===me)SAVE.stats.pvpW++;else SAVE.stats.pvpL++;saveGame();BOARD.publish();UI.show('duel',m.r);break}
      case'lobby':G.state='title';G.lvl=null;this.inGame=false;this.rdy=[false,false];AU.music('title');UI.show('room');break}},
  reward(m){const w=m.rw||{};addGold(w.gold||0);SAVE.exp+=w.exp||0;while(SAVE.exp>=expNeed(SAVE.lvl)){SAVE.exp-=expNeed(SAVE.lvl);SAVE.lvl++;SAVE.sp++}
    const i=m.r.i;if(!MODE(i))SAVE.prog=Math.max(SAVE.prog,Math.min(7,i+2));SAVE.cleared[this.hero==='sam'?'sya':'sam'][i]=1;const ord='CBAS';if(!SAVE.best[i]||ord.indexOf(m.r.grade)>ord.indexOf(SAVE.best[i]))SAVE.best[i]=m.r.grade;unlockAch('coop');saveGame()},
  /* --- host side --- */
  hostStart(i){this.inGame=true;this.broken.clear();this.es.clear();this.known.clear();this.worldSig='';this.evq=[];this.rpc=[0,0,0,0,0,0,0];
    this.send({t:'start',lvl:i,hero:this.hero,eq:SAVE.eq,lv:SAVE.lvl})},
  resume(){this.waitResume=true;this.send({t:'start',lvl:G.lvl.i,hero:this.hero,eq:SAVE.eq,lv:SAVE.lvl,resume:1});this.status='Partner is loading\u2026';UI.netRefresh()},
  applyInput(m){const p=IN.pads[1];if(!Array.isArray(m))return;p.mx=clamp(+m[0]||0,-1,1);p.my=clamp(+m[1]||0,-1,1);const d=m[2]|0,pc=m[3]||[];
    BTN.forEach((b,i)=>{p.down[b]=!!(d>>i&1);if((pc[i]|0)>this.rpc[i]){p.buf[b]=9;this.rpc[i]=pc[i]|0}})},
  hostTick(prev){if(!this.peer||!G.lvl)return;
    if(prev==='play'&&G.state==='over')this.send({t:'ui',s:'over'});
    if(G.state!=='play')return;if(G.time%this.rate)return;this.snap()},
  snap(){const S={t:'s',k:G.time,L:G.lvl.i};
    S.p=G.players.map(p=>[r2(p.x),r2(p.y),p.face,p.an,p.at,p.st,Math.round(p.hp),Math.round(p.mp),Math.round(p.ult),Math.round(p.lag),p.inv,p.s.maxHp,p.s.maxMp]);
    const cx=G.players.reduce((a,p)=>a+p.x,0)/G.players.length,R=Math.max(560,G.VW*1.3),E={},rm=[],seen=new Set();
    for(const e of G.enemies){if(!e.nid)e.nid=++this.nid;const known=this.es.has(e.nid);if(!known&&Math.abs(e.x-cx)>R&&e!==G.boss)continue;if(known&&Math.abs(e.x-cx)>R*1.4&&e!==G.boss){seen.add(e.nid);continue}
      seen.add(e.nid);const o={};for(const k in e){const v=e[k],ty=typeof v;if(ty==='number')o[k]=r2(v);else if(ty==='string'||ty==='boolean')o[k]=v}o.mvt=e.mv?e.mv.t:-1;
      const pv=this.es.get(e.nid);let d=null;for(const k in o)if(!pv||pv[k]!==o[k])(d||(d={}))[k]=o[k];if(d)E[e.nid]=d;this.es.set(e.nid,o)}
    for(const id of this.es.keys())if(!seen.has(id)){rm.push(id);this.es.delete(id)}
    S.e=E;if(rm.length)S.rm=rm;
    S.sh=G.shots.map(s=>[s.kind,r2(s.x),r2(s.y),r2(s.vx),r2(s.vy),r2(s.g||0),s.set||'',s.h||0,s.t|0]);
    S.z=G.zones.map(z=>[r2(z.x),r2(z.y),z.w,z.h,z.kind,z.tele,z.life,z.t]);
    S.pk=G.picks.map(k=>[k.k,r2(k.x),r2(k.y),k.t]);
    S.tr=G.lvl.traps.map(t=>[t.t,t.state||0,r2(t.y)]);
    const L=G.lvl,bits=a=>a.map(f=>f?1:0).join(''),w=[bits(G.chests.map(c=>c.open)),bits(G.props.map(p=>p.dead)),bits(L.cps.map(c=>c.on)),G.lock?G.lock.x0+','+G.lock.x1:'',G.boss&&!G.boss.gone?(G.boss.nid||0):0].join('|');
    if(w!==this.worldSig||G.time%60===0){S.w=w;this.worldSig=w}
    const c=G.combo;S.g=[r2(G.shake),G.flash,r2(G.dim),G.freeze,G.winT,G.overT,G.twin,G.slowmo?1:0,G.go,c.n,c.t,c.pop||0];
    S.b=G.banner?[G.banner.si==null?-1:G.banner.si,G.banner.ek||'',G.banner.kind||'',G.banner.t]:0;S.tm=[SAVE.gold,SAVE.potions,SAVE.lvl,SAVE.exp];
    if(this.evq.length){S.ev=this.evq;this.evq=[]}this.send(S)},
  /* --- guest side --- */
  async guestStart(m){this.inGame=true;this.hero=m.hero;this.eqOv=m.eq;this.q=[];this.cur=null;this.rt=null;this.et.clear();this.eo.clear();
    await startLevel(m.lvl);this.send({t:'lvok',pc:this.pc});if(m.resume)UI.toast('Multiplayer','Reconnected')},
  sendInput(){const p=IN.pads[0];let d=0;BTN.forEach((b,i)=>{if(p.down[b])d|=1<<i});const s=r2(p.mx)+'|'+r2(p.my)+'|'+d+'|'+this.pc.join(',');
    if(s!==this.lastIn||++this.inT>(this.tr&&this.tr.kind==='fb'&&!this.tr.dcOK()?30:12)){this.lastIn=s;this.inT=0;this.send({t:'in',m:[r2(p.mx),r2(p.my),d,this.pc]})}},
  mkEnemy(type){const c=ENEMY[type];if(!c)return null;const o=Object.create(c.dragon?Dragon.prototype:c.boss?Boss.prototype:Enemy.prototype);o.c=c;o.type=type;o.S=ESHEET[c.art];o.o={};o.hs=new Set();o.mv=null;return o},
  apply(S){const L=G.lvl;
    S.p.forEach((a,i)=>{const p=G.players[i];if(!p)return;[p.x,p.y,p.face,p.an,p.at,p.st,p.hp,p.mp,p.ult,p.lag,p.inv]=a;p.s=Object.assign({},p.s,{maxHp:a[11],maxMp:a[12]})});
    for(const id in S.e){const d=S.e[id];let tr=this.et.get(+id);if(!tr){tr={};this.et.set(+id,tr)}Object.assign(tr,d);let ob=this.eo.get(+id);
      if(!ob){ob=this.mkEnemy(tr.type);if(!ob)continue;Object.assign(ob,tr);this.eo.set(+id,ob)}else Object.assign(ob,d);
      ob.x=tr.x;ob.y=tr.y;ob.at=tr.at;if(tr.hx!==undefined){ob.hx=tr.hx;ob.hy=tr.hy}ob.mv=tr.mvt>=0?{t:tr.mvt}:null;ob.nid=+id}
    if(S.rm)for(const id of S.rm){this.et.delete(id);this.eo.delete(id)}
    G.enemies=[...this.eo.values()].filter(e=>e.S||e.c.dragon);
    G.shots=S.sh.map(a=>({kind:a[0],x:a[1],y:a[2],vx:a[3],vy:a[4],g:a[5],set:a[6],h:a[7],t:a[8]}));
    G.zones=S.z.map(a=>({x:a[0],y:a[1],w:a[2],h:a[3],kind:a[4],tele:a[5],life:a[6],t:a[7]}));
    G.picks=S.pk.map(a=>({k:a[0],x:a[1],y:a[2],t:a[3]}));
    S.tr.forEach((a,i)=>{const t=L.traps[i];if(t){t.t=a[0];t.state=a[1];t.y=a[2]}});
    if(S.w){const[ch,pr,cp,lk,bs]=S.w.split('|');G.chests.forEach((c,i)=>c.open=ch[i]==='1');G.props.forEach((p,i)=>p.dead=pr[i]==='1');L.cps.forEach((c,i)=>c.on=cp[i]==='1');
      G.lock=lk?{x0:+lk.split(',')[0],x1:+lk.split(',')[1]}:null;this.bossId=+bs}
    G.boss=this.bossId?this.eo.get(this.bossId)||null:null;
    const g=S.g;[G.shake,G.flash,G.dim,G.freeze,G.winT,G.overT,G.twin]=g;G.slowmo=!!g[7];G.go=g[8];G.combo={n:g[9],t:g[10],pop:g[11]};
    G.banner=S.b?{si:S.b[0]<0?null:S.b[0],ek:S.b[1]||null,kind:S.b[2]||null,boss:!!S.b[1],t:S.b[3]}:null;G.team=S.tm;
    if(S.ev)for(const e of S.ev)this.play(e);
    this.cur=S},
  play(e){const n=e[0],a=e.slice(1);try{
      if(n==='fxAdd'){const o=a[0];if(o.Sk){const[k,id]=o.Sk.split(':');o.S=k==='h'?HSHEET[id]:ESHEET[id];if(!o.S)return}this.orig.fxAdd(o)}
      else if(n==='sfx')this.orig.sfx.apply(AU,a);else if(n==='music')this.orig.music.apply(AU,a);
      else if(n==='breakTile'){this.orig.breakTile(a[0],a[1]);G.lvl.dirty=1}
      else if(this.orig[n])this.orig[n].apply(null,a)}catch(x){}},
  guestTick(){this.sendInput();if(!this.q.length&&!this.cur)return;
    const latest=this.q.length?this.q[this.q.length-1].k:this.cur.k,target=latest-this.delay;
    if(this.rt===null||Math.abs(this.rt-target)>45)this.rt=target;else this.rt+=1+clamp((target-this.rt)*.03,-.25,.25);
    while(this.q.length&&this.q[0].k<=this.rt)this.apply(this.q.shift());
    const A=this.cur;if(!A)return;const B=this.q[0];G.time=Math.max(0,Math.floor(this.rt));
    const el=this.rt-A.k,u=B?clamp(el/(B.k-A.k),0,1):0;
    if(B){A.p.forEach((a,i)=>{const b=B.p[i],p=G.players[i];if(!b||!p)return;if(Math.abs(b[0]-a[0])<48&&Math.abs(b[1]-a[1])<48){p.x=lerp(a[0],b[0],u);p.y=lerp(a[1],b[1],u)}p.at=b[3]===a[3]&&b[4]>=a[4]?Math.round(lerp(a[4],b[4],u)):a[4]+Math.round(el)});
      for(const[id,ob]of this.eo){const tr=this.et.get(id),d=B.e[id];if(!tr)continue;const bx=d&&d.x!==undefined?d.x:tr.x,by=d&&d.y!==undefined?d.y:tr.y;
        if(Math.abs(bx-tr.x)<64){ob.x=lerp(tr.x,bx,u);ob.y=lerp(tr.y,by,u)}if(tr.hx!==undefined&&d&&d.hx!==undefined){ob.hx=lerp(tr.hx,d.hx,u);ob.hy=lerp(tr.hy,d.hy!==undefined?d.hy:tr.hy,u)}
        ob.at=d&&d.at!==undefined&&(d.an===undefined||d.an===tr.an)&&d.at>=tr.at?Math.round(lerp(tr.at,d.at,u)):tr.at+Math.min(12,Math.round(el))}
      if(B.pk.length===A.pk.length)G.picks.forEach((k,i)=>{const b=B.pk[i];if(b[0]===k.k){k.x=lerp(A.pk[i][1],b[1],u);k.y=lerp(A.pk[i][2],b[2],u)}})}
    else{A.p.forEach((a,i)=>{const p=G.players[i];if(p)p.at=a[4]+Math.min(10,Math.round(el))});for(const[id,ob]of this.eo){const tr=this.et.get(id);if(tr)ob.at=tr.at+Math.min(10,Math.round(el))}}
    for(const s of G.shots){s.x+=s.vx;s.y+=s.vy;s.vy+=s.g||0;s.t++}
    updFx();updWeather();updCam();if(G.shake>0)G.shake*=.9},
  /* wrap leaf effect functions so the host can stream them to the guest as tiny events */
  install(){const evArg=v=>{if(v&&typeof v==='object'&&!Array.isArray(v)){const o={};for(const k in v){const x=v[k],t=typeof x;if(t==='number')o[k]=r2(x);else if(t==='string'||t==='boolean')o[k]=x}
        if(v.S){for(const k in HSHEET)if(HSHEET[k]===v.S)o.Sk='h:'+k;for(const k in ESHEET)if(ESHEET[k]===v.S)o.Sk='e:'+k}return o}return typeof v==='number'?r2(v):v};
    const wrap=(name,get,set,extra)=>{const f=get();this.orig[name]=f;set(function(...a){if(extra)extra(a);if(NET.emit&&NET.depth===0&&NET.evq.length<400)NET.evq.push([name,...a.map(evArg)]);NET.depth++;try{return f.apply(this,a)}finally{NET.depth--}})};
    for(const n of['pt','sparks','dust','fireP','fxAdd','num'])wrap(n,()=>window[n],f=>window[n]=f);
    wrap('breakTile',()=>window.breakTile,f=>window.breakTile=f,a=>{if(NET.role==='host'&&G.lvl)NET.broken.add(a[1]*G.lvl.w+a[0])});
    wrap('sfx',()=>AU.sfx,f=>AU.sfx=f);wrap('music',()=>AU.music,f=>AU.music=f);
    IN.onPress=(pad,b)=>{if(NET.role==='guest'&&pad===0){const i=BTN.indexOf(b);if(i>=0)NET.pc[i]++}}},
};

/* ---- QR scanner (BarcodeDetector on Android Chrome; paste box is always available as fallback) ---- */
const SCAN={async open(cb){if(!('BarcodeDetector'in window)){UI.toast('Camera scan unavailable','Paste the code into the box instead');return}
    let det;try{det=new BarcodeDetector({formats:['qr_code']})}catch(e){UI.toast('Camera scan unavailable','Paste the code instead');return}
    const box=$('#scan'),v=box.querySelector('video');try{this.st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}catch(e){UI.toast('Camera blocked','Allow camera access, or paste the code');return}
    v.srcObject=this.st;await v.play().catch(()=>{});box.classList.add('on');this.run=true;
    const loop=async()=>{if(!this.run)return;try{const r=await det.detect(v);const hit=r.find(x=>String(x.rawValue).startsWith('SS1|'));if(hit){this.close();AU.sfx('check');cb(hit.rawValue);return}}catch(e){}setTimeout(loop,180)};loop()},
  close(){this.run=false;const box=$('#scan');box.classList.remove('on');if(this.st){this.st.getTracks().forEach(t=>t.stop());this.st=null}}};

/* ===== ACCOUNT + CLOUD SAVE (Firebase Authentication + Cloud Firestore) =====
   ┌─────────────────────────── FIREBASE CONFIGURATION (ISI SENDIRI) ───────────────────────────┐
   Ambil dari: Firebase Console > Project settings (ikon roda gigi) > General > Your apps >
   pilih Web app (ikon </>) > "SDK setup and configuration" > opsi "Config".
   Salin keenam nilai di bawah PERSIS seperti di console. apiKey web bukan rahasia,
   tetapi JANGAN PERNAH menaruh service account / private key di file ini.
   Kalau FIREBASE_CONFIG = null, game berjalan sebagai Tamu dengan simpanan lokal saja.
   └────────────────────────────────────────────────────────────────────────────────────────────┘ */
const FIREBASE_CONFIG={
  apiKey: "AIzaSyAwTQCb0SVF-aLydfKB8SP63eqy4RLICZI",
  authDomain: "dragon-slayer-7bb37.firebaseapp.com",
  projectId: "dragon-slayer-7bb37",
  databaseURL: "https://dragon-slayer-7bb37-default-rtdb.asia-southeast1.firebasedatabase.app",
  storageBucket: "dragon-slayer-7bb37.firebasestorage.app",
  messagingSenderId: "448032787002",
  appId: "1:448032787002:web:cfd17e6182f28b45738303",
  measurementId: "G-B0BS2PVH7L"
};
/* ===== AKHIR FIREBASE CONFIGURATION ===== */
const FB_VER='10.12.2';
const BKEY=SKEY+'_backup';
const CLOUD={st:'off',sync:'idle',user:null,m:null,auth:null,db:null,busy:false,dirty:false,ready:false,signing:false,timer:0,retry:0,last:0,err:'',conflict:null,cfSeen:false,hooked:false,
  configured(){const c=FIREBASE_CONFIG;if(!c||!c.apiKey||!c.projectId||!c.authDomain||!c.appId)return false;return!/\.\.\.|your-project|YOUR_|ISI_/i.test(c.apiKey+c.projectId+c.authDomain+c.appId)},
  webOrigin(){return/^https?:$/.test(location.protocol)},
  webview(){return/; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|musical_ly|TikTok|Snapchat|Twitter/.test(navigator.userAgent||'')},
  lastUser(){try{return JSON.parse(localStorage.getItem('ds_lastuser')||'null')}catch(e){return null}},
  /* signInWithRedirect only works reliably when the page is served from the authDomain itself
     (Firebase Hosting). On GitHub Pages, Chrome's third-party storage partitioning makes the redirect
     come back signed out, so the popup flow is used there. */
  redirectOK(){const h=location.hostname,a=(FIREBASE_CONFIG&&FIREBASE_CONFIG.authDomain)||'';return!!a&&(h===a||/\.(web\.app|firebaseapp\.com)$/.test(h))},
  name(){return this.user?(this.user.displayName||'Player').split(' ')[0]:(SAVE.set.gname||'')},
  guestId(){if(!SAVE.gid){SAVE.gid='G-'+Math.random().toString(36).slice(2,8).toUpperCase();saveGame()}return SAVE.gid},
  inGame(){return!(G.state==='title'||G.state==='boot')},
  hm(ms){try{return new Date(ms).toLocaleTimeString(LANG==='id'?'id-ID':'en-GB',{hour:'2-digit',minute:'2-digit'})}catch(e){return new Date(ms).toLocaleTimeString()}},
  label(){
    if(this.st==='nocfg')return{c:'s-idle',s:t('cs.nocfg')};
    if(this.st==='off'||this.st==='loading')return{c:'s-busy',s:t('cs.loading')};
    if(!this.webOrigin())return{c:'s-warn',s:t('cs.proto')};
    if(this.st==='offline')return{c:'s-bad',s:t('cs.fail')};
    if(this.signing)return{c:'s-busy',s:t('cs.signing')};
    if(!this.user)return{c:'s-idle',s:t('cs.guest')};
    if(this.conflict)return{c:'s-warn',s:t('cs.conf')};
    if(this.sync==='check')return{c:'s-busy',s:t('cs.check')};
    if(this.sync==='syncing')return{c:'s-busy',s:t('cs.sync')};
    if(!navigator.onLine)return{c:'s-warn',s:t('cs.off')};
    if(this.sync==='err')return{c:'s-bad',s:t('cs.err')};
    if(this.sync==='pending')return{c:'s-warn',s:t('cs.pend')};
    return{c:'s-ok',s:this.last?t('cs.ok',{t:this.hm(this.last)}):t('cs.ok0')}},
  chip(){const L=this.label();return`<button id="cloudchip" class="cloudchip ${L.c}" data-a="acct" aria-live="polite"><i></i><span>${esc(L.s)}</span></button>`},
  stat(){const L=this.label();return`<p class="hint cstat ${L.c}" id="cloudst" aria-live="polite"><i></i><span>${esc(L.s)}</span></p>`},
  paint(){const L=this.label();for(const id of['cloudchip','cloudst']){const el=document.getElementById(id);if(!el)continue;el.className=(id==='cloudchip'?'cloudchip ':'hint cstat ')+L.c;const sp=el.querySelector('span');if(sp)sp.textContent=L.s}},
  setSync(s,e){this.sync=s;if(e!==undefined)this.err=e;this.paint()},
  why(e){return(e&&e.code)||(e&&e.message)||'error'},
  msg(e){const c=(e&&e.code)||'';
    if(/api-key-not-valid|invalid-api-key/.test(c))return t('e.key');
    const M={'auth/unauthorized-domain':t('e.domain',{d:location.hostname}),'auth/operation-not-allowed':t('e.provider'),'auth/popup-blocked':t('e.blocked'),
      'auth/network-request-failed':t('e.net'),'auth/web-storage-unsupported':t('e.storage'),'permission-denied':t('e.perm'),'unavailable':t('e.net'),'not-found':t('e.db')};
    return M[c]||t('e.gen',{c:c||(e&&e.message)||'?'})},
  fail(e,title){console.error('[Firebase]',e);UI.toast(title||'Sign-in failed',this.msg(e))},

  async init(){if(!this.configured()){this.st='nocfg';this.paint();return}
    if(this.st==='loading'||this.auth)return;
    this.st='loading';this.paint();UI.refreshIf('account');
    let A,U,F;
    try{const b='https://www.gstatic.com/firebasejs/'+FB_VER+'/';[A,U,F]=await Promise.race([Promise.all([import(b+'firebase-app.js'),import(b+'firebase-auth.js'),import(b+'firebase-firestore.js')]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('sdk-timeout')),15000))])}
    catch(e){console.warn('[Firebase] SDK load failed',e);this.st='offline';this.paint();UI.refreshIf('account');addEventListener('online',()=>{if(this.st==='offline')this.init()},{once:true});
      this.sdkTry=(this.sdkTry||0)+1;clearTimeout(this.sdkT);this.sdkT=setTimeout(()=>{if(this.st==='offline')this.init()},Math.min(60000,4000*Math.pow(2,this.sdkTry-1)));return}
    try{this.m={...A,...U,...F};const app=this.app=A.getApps().length?A.getApp():A.initializeApp(FIREBASE_CONFIG);
      /* LOCAL persistence, stated explicitly: IndexedDB first, then localStorage; session storage only if both are unavailable */
      try{this.auth=U.initializeAuth?U.initializeAuth(app,{persistence:[U.indexedDBLocalPersistence,U.browserLocalPersistence,U.browserSessionPersistence].filter(Boolean),popupRedirectResolver:U.browserPopupRedirectResolver}):U.getAuth(app)}catch(e){this.auth=U.getAuth(app)}
      this.auth.languageCode=LANG;this.db=F.getFirestore(app)}
    catch(e){this.st='offline';this.err=this.why(e);this.paint();UI.refreshIf('account');console.error('[Firebase] init',e);return}
    /* currentUser is still null while the stored session is being read. Reporting 'signed out' here made the
       Login button appear for a moment on every start, and a tap on it opened Google's account screen again. */
    this.st=this.auth.currentUser?'in':'loading';clearTimeout(this.kt);this.kt=setTimeout(()=>{if(this.st==='loading'&&this.auth)this.authChange(this.auth.currentUser)},10000);
    U.getRedirectResult(this.auth).then(c=>{if(c&&c.user&&window.ACCT)return ACCT.afterGoogle(c)}).catch(e=>{this.signing=false;this.fail(e)});
    U.onAuthStateChanged(this.auth,u=>this.authChange(u));
    if(!this.hooked){this.hooked=true;
      addEventListener('online',()=>{this.paint();if(this.user){if(!this.ready&&!this.conflict)this.reconcile();else this.queue(1)}});
      addEventListener('offline',()=>this.paint());
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')this.flush()});
      addEventListener('pagehide',()=>this.flush())}
    this.paint();UI.refreshIf('account')},

  authChange(u){const prev=this.user&&this.user.uid;this.user=u;this.st=u?'in':'out';this.signing=false;clearTimeout(this.kt);this.sdkTry=0;
    try{if(u)localStorage.setItem('ds_lastuser',JSON.stringify({uid:u.uid,n:(u.displayName||'').split(' ')[0]}));else localStorage.removeItem('ds_lastuser')}catch(e){}
    if(!u){this.ready=false;this.conflict=null;clearTimeout(this.timer);this.setSync('idle','')}
    else if(u.uid!==prev){this.ready=false;this.conflict=null;this.cfSeen=false;this.retry=0;this.reconcile()}
    this.paint();UI.refreshIf('account');UI.refreshIf('title')},

  login(){if(this.signing)return;if(this.st==='loading'&&this.auth){UI.toast('Account',t('cs.loading'));return}
    if(!this.auth){if(this.st==='nocfg')UI.toast('Account',t('acc.nocfg'));else{UI.toast('Account',t('acc.gfail'));this.st='off';this.init()}return}
    if(!this.webOrigin()){UI.toast('Sign-in failed',t('e.proto'));return}
    if(this.webview()){UI.toast('Sign-in failed',t('e.webview'));return}
    const U=this.m,p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});this.auth.languageCode=LANG;
    /* signInWithPopup is called synchronously inside the tap so Android Chrome treats it as user-initiated */
    const pr=U.signInWithPopup(this.auth,p);
    this.signing=true;this.paint();UI.refreshIf('account');
    pr.catch(e=>{const c=(e&&e.code)||'';
      if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'||c==='auth/user-cancelled')return;
      if((c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment')&&this.redirectOK()){this.signing=true;return U.signInWithRedirect(this.auth,p).catch(x=>this.fail(x))}
      this.fail(e)}).finally(()=>{this.signing=false;this.paint();UI.refreshIf('account')})},

  async logout(){if(!this.auth)return;try{await this.flush()}catch(e){}
    try{await this.m.signOut(this.auth);UI.toast('Account','Signed out. Your progress stays on this device.')}catch(e){this.fail(e,'Account')}},

  async rtdb(){if(this.D)return this.D;if(!this.app||!FIREBASE_CONFIG||!FIREBASE_CONFIG.databaseURL)return null;
    try{const M=await import('https://www.gstatic.com/firebasejs/'+FB_VER+'/firebase-database.js');this.D={fn:M,db:M.getDatabase(this.app)};return this.D}catch(e){console.error('[RTDB] load',e);return null}},
  ref(){return this.m.doc(this.db,'saves',this.user.uid)},
  summary(s){return{lvl:s.lvl||1,gold:s.gold||0,prog:s.prog||1,ach:Object.keys(s.ach||{}).length}},
  fresh(s){return(s.lvl||1)===1&&(s.prog||1)===1&&(s.gold||0)===0&&(s.exp||0)===0&&!Object.keys(s.ach||{}).length},
  core(s){const x=Object.assign({},s);for(const k of['meta','gid','set','seen'])delete x[k];return JSON.stringify(x)},
  norm(cs){const d=defSave(),o=Object.assign(d,cs);o.set=Object.assign(defSave().set,cs.set||{});o.stats=Object.assign(defSave().stats,cs.stats||{});o.eq=Object.assign(defSave().eq,cs.eq||{});o.cleared=Object.assign({sam:{},sya:{},geral:{}},cs.cleared||{});return o},
  backup(obj,why){if(!obj||this.fresh(obj))return;try{localStorage.setItem(BKEY,JSON.stringify({t:Date.now(),why,save:obj}))}catch(e){}},
  backupInfo(){try{const b=JSON.parse(localStorage.getItem(BKEY)||'null');return b&&b.save&&typeof b.save==='object'?b:null}catch(e){return null}},
  install(obj,meta){const gid=SAVE.gid;SAVE=this.norm(obj);SAVE.gid=gid;SAVE.meta=meta;
    if(SAVE.set.lang&&SAVE.set.lang!==LANG){setLang(SAVE.set.lang);UI.applyStatic()}
    AU.mv=SAVE.set.mus;AU.sv=SAVE.set.sfx;try{AU.vol()}catch(e){}
    for(const ch of['sam','sya'])HKEY[ch]=null;bakeHero('sam');bakeHero('sya')},
  adopt(cs,client){this.backup(SAVE,'cloud-load');this.install(cs,{t:client,sync:client,uid:this.user?this.user.uid:undefined});saveGame(true)},
  restore(){const b=this.backupInfo();if(!b)return false;const cur=SAVE,meta=SAVE.meta||{t:0,sync:0};
    try{localStorage.setItem(BKEY,JSON.stringify({t:Date.now(),why:'swap',save:cur}))}catch(e){}
    this.install(b.save,{t:0,sync:meta.sync||0,uid:meta.uid});saveGame();return true},

  /* Runs once per sign-in. Decides between cloud and device without ever discarding either silently. */
  async reconcile(){if(!this.user)return;const uid=this.user.uid;this.setSync('check','');
    let snap;try{snap=await this.m.getDoc(this.ref())}
    catch(e){if(!this.user||this.user.uid!==uid)return;this.setSync('err',this.why(e));console.error('[Firestore] read',e);
      UI.toast('Cloud save',e&&(e.code==='permission-denied'||e.code==='not-found')?this.msg(e):t('cs.unreach'));this.later();return}
    if(!this.user||this.user.uid!==uid)return;
    const meta=SAVE.meta||(SAVE.meta={t:0,sync:0});
    if(!snap.exists()){this.ready=true;meta.uid=uid;if(await this.push(true))UI.toast('Cloud save','Progress backed up to your account');return}
    const c=snap.data();let cs=null;try{cs=JSON.parse(c.save||'null')}catch(e){}
    if(!cs||typeof cs!=='object'||this.fresh(cs)){this.ready=true;meta.uid=uid;if(!this.fresh(SAVE))await this.push(true);else{this.last=c.client||0;this.setSync('ok')}return}
    const same=meta.uid?meta.uid===uid:(!!meta.sync&&meta.sync===c.client);
    if(same&&meta.sync===c.client){this.ready=true;meta.uid=uid;saveGame(true);this.last=c.client;if(meta.t>meta.sync)this.queue(1);else this.setSync('ok');return}
    if(this.core(SAVE)===this.core(this.norm(cs))){this.ready=true;Object.assign(meta,{uid,t:c.client,sync:c.client});saveGame(true);this.last=c.client;this.setSync('ok');return}
    if((this.fresh(SAVE)||(same&&meta.t<=meta.sync))&&!this.inGame()){
      this.adopt(cs,c.client);this.ready=true;this.last=c.client;this.setSync('ok');
      UI.toast('Cloud save','Loaded your progress from the cloud');UI.refreshIf('title');UI.refreshIf('account');return}
    this.conflict={cloud:cs,client:c.client};this.setSync('conflict');
    if(!this.inGame()&&(UI.cur==='title'||UI.cur==='account'||UI.cur==='load')){this.cfSeen=true;UI.show('conflict')}},

  useCloud(){const c=this.conflict;if(!c)return;this.adopt(c.cloud,c.client);this.conflict=null;this.ready=true;this.last=c.client;this.setSync('ok')},
  keepLocal(){const c=this.conflict;if(!c)return Promise.resolve(false);this.backup(this.norm(c.cloud),'cloud-replaced');this.conflict=null;this.ready=true;
    SAVE.meta=SAVE.meta||{t:0,sync:0};SAVE.meta.uid=this.user&&this.user.uid;return this.push(true)},

  later(){clearTimeout(this.timer);this.retry=Math.min(this.retry+1,6);
    this.timer=setTimeout(()=>{if(!this.user||this.conflict)return;if(this.ready)this.push();else this.reconcile()},Math.min(300000,4000*2**this.retry))},
  async push(force){if(!this.user||!this.ready||this.conflict)return false;
    if(!navigator.onLine){this.setSync('pending');return false}
    if(this.busy){this.dirty=true;return false}
    const uid=this.user.uid;this.busy=true;this.dirty=false;this.setSync('syncing');
    try{const now=Date.now();SAVE.meta=SAVE.meta||{t:now,sync:0};SAVE.meta.uid=uid;
      const body={save:JSON.stringify(SAVE),client:now,updatedAt:this.m.serverTimestamp(),name:this.user.displayName||'',summary:this.summary(SAVE),v:3};
      /* Another device on the same account may have saved since this one last synced. A plain setDoc wrote over that copy without looking.
         The write now happens in a transaction that first reads the cloud stamp: if it is one this device never saw, nothing is written and
         the normal sign-in check (reconcile) decides, which ends in the existing "choose a save" screen when both sides have progress.
         push(true) stays an intentional overwrite (first upload, or the player picked "keep this device"). */
      /* stamps this device tried to write: a write can land in the cloud while its answer is lost on a weak signal, and that copy is still this device's own */
      let stale=false;const mine=this.mine||(this.mine=[]);mine.push(now);if(mine.length>24)mine.shift();
      if(force!==true&&this.m.runTransaction){const ref=this.ref(),seen=[this.last||0,SAVE.meta.sync||0].concat(mine);
        try{stale=await this.m.runTransaction(this.db,async tx=>{const sn=await tx.get(ref),c=sn.exists()?(sn.data().client||0):0;if(c&&seen.indexOf(c)<0)return true;tx.set(ref,body);return false})}
        /* A refused, offline or busy answer goes to the normal error path below, which retries later through this same check: writing blind here
           would let a phone that just came back online overwrite the newer copy. Only an unexpected failure of the transaction itself falls back to the old plain write. */
        catch(e){const k=e&&e.code;if(['permission-denied','unauthenticated','unavailable','deadline-exceeded','cancelled','aborted','resource-exhausted'].indexOf(k)>=0)throw e;console.warn('[Firestore] guarded write failed, plain write used',k||e);await this.m.setDoc(this.ref(),body)}}
      else await this.m.setDoc(this.ref(),body);
      if(!this.user||this.user.uid!==uid)return false;
      if(stale){this.busy=false;this.ready=false;this.cfSeen=false;this.reconcile();return false}
      SAVE.meta.sync=now;if(SAVE.meta.t<now)SAVE.meta.t=now;saveGame(true);this.last=now;this.retry=0;this.err='';
      this.busy=false;if(SAVE.meta.t>now||this.dirty){this.dirty=false;this.queue()}else this.setSync('ok');return true}
    catch(e){this.err=this.why(e);console.error('[Firestore] write',e);this.setSync('err');if(e&&e.code==='permission-denied')UI.toast('Cloud save',t('e.perm'));this.later();return false}
    finally{this.busy=false;this.paint()}},
  async pull(){if(!this.user)return;this.setSync('check','');
    try{const s=await this.m.getDoc(this.ref());if(!s.exists()){this.setSync('ok');UI.toast('Cloud save','Nothing saved in the cloud yet');return}
      const c=s.data(),cs=JSON.parse(c.save||'{}');this.adopt(cs,c.client);this.conflict=null;this.ready=true;this.last=c.client;this.setSync('ok','');
      UI.toast('Cloud save','Loaded your progress from the cloud');UI.refreshIf('account')}
    catch(e){this.setSync('err',this.why(e));this.fail(e,'Cloud save')}},
  queue(now){if(!this.user)return;if(!this.ready||this.conflict){this.paint();return}
    clearTimeout(this.timer);if(!this.busy)this.setSync('pending');this.timer=setTimeout(()=>this.push(),now?400:6000)},
  async flush(){clearTimeout(this.timer);if(this.user&&this.ready&&!this.conflict&&SAVE.meta&&SAVE.meta.t>SAVE.meta.sync)return this.push()},
};

/* =====================================================================
   DS4 | ACCOUNT CORE  (username + password, then link Google)
   Sits right behind CLOUD so it is in place before the first sign-in event.
   Rules it keeps:
   - The player ID is the Firebase UID. Nothing here ever creates a second
     UID for a player who already has one, and no save document is edited.
   - A username is stored in Firebase Authentication as a sign-in address
     (username@ACCT.DOMAIN). Passwords go to Firebase Authentication only,
     which keeps them salted and hashed; the game never stores or logs them.
   - usernames/{lowercase} in Firestore is the public "is it taken" index.
   - Google is linked to the signed-in account (same UID). A Google account
     that is not linked to any player does not open a new player.
   ===================================================================== */
const ACCT=window.ACCT={DOMAIN:'users.dragon-slayer-7bb37.firebaseapp.com',BAK:'ds_acct_bak_v1',gate:null,busy:false,idx:{},
  tr(en,id){return LANG==='id'?id:en},
  defer(){let res;const p=new Promise(r=>{res=r});return{promise:p,resolve:res}},
  norm(n){return String(n==null?'':n).trim()},
  key(n){return this.norm(n).toLowerCase()},
  email(n){return this.key(n)+'@'+this.DOMAIN},
  /* '' when the name is fine, otherwise the reason */
  checkName(n){n=this.norm(n);const T=(a,b)=>this.tr(a,b);
    if(n.length<3)return T('Username needs at least 3 characters.','Username minimal 3 karakter.');
    if(n.length>16)return T('Username can have 16 characters at most.','Username maksimal 16 karakter.');
    if(!/^[A-Za-z0-9_]+$/.test(n))return T('Use letters, numbers and _ only (no spaces).','Hanya huruf, angka, dan _ (tanpa spasi).');
    if(/^_|_$/.test(n))return T('Username cannot start or end with _.','Username tidak boleh diawali atau diakhiri _.');
    if(/^\d+$/.test(n))return T('Username cannot be numbers only.','Username tidak boleh angka semua.');
    return''},
  checkPass(p,n){p=String(p==null?'':p);const T=(a,b)=>this.tr(a,b),k=this.key(n);
    if(p.length<8)return T('Password needs at least 8 characters.','Password minimal 8 karakter.');
    if(p.length>64)return T('Password can have 64 characters at most.','Password maksimal 64 karakter.');
    if(!/[A-Za-z]/.test(p)||!/\d/.test(p))return T('Password needs letters and at least one number.','Password harus berisi huruf dan minimal satu angka.');
    if(k&&p.toLowerCase().indexOf(k)>=0)return T('Password must not contain the username.','Password tidak boleh memuat username.');
    return''},
  /* 0..4 for the strength bar */
  strength(p){p=String(p||'');if(!p)return 0;if(p.length<8)return 1;let s=1;if(/[A-Za-z]/.test(p)&&/\d/.test(p))s++;if(p.length>=12||(/[a-z]/.test(p)&&/[A-Z]/.test(p)))s++;if(/[^A-Za-z0-9]/.test(p)&&p.length>=10)s++;return Math.min(4,s)},
  prov(u){u=u||CLOUD.user;const o={pw:null,google:null};if(u)for(const p of u.providerData||[]){if(p.providerId==='password')o.pw=p;else if(p.providerId==='google.com')o.google=p}return o},
  hasPw(u){return!!this.prov(u).pw},
  hasGoogle(u){return!!this.prov(u).google},
  /* the username of an account (display capitals kept when known) */
  username(u){u=u||CLOUD.user;const p=this.prov(u).pw;if(!p||!p.email||String(p.email).indexOf('@'+this.DOMAIN)<0)return'';const k=String(p.email).split('@')[0],d=String(u.displayName||'');return d.toLowerCase()===k?d:k},
  googleEmail(u){const g=this.prov(u).google;return g?(g.email||''):''},
  ready(){return!!(CLOUD.auth&&CLOUD.m&&CLOUD.m.createUserWithEmailAndPassword)},
  /* device-side safety copy taken before every account change; newest three are kept */
  backup(why){try{const L=JSON.parse(localStorage.getItem(this.BAK)||'[]'),a=Array.isArray(L)?L:[];a.unshift({t:Date.now(),why,uid:(CLOUD.user&&CLOUD.user.uid)||(SAVE.meta&&SAVE.meta.uid)||'',save:JSON.parse(JSON.stringify(SAVE))});
      a.length=Math.min(a.length,3);for(;;){try{localStorage.setItem(this.BAK,JSON.stringify(a));break}catch(e){if(a.length<=1)break;a.pop()}}}catch(e){}},
  backups(){try{const L=JSON.parse(localStorage.getItem(this.BAK)||'[]');return Array.isArray(L)?L:[]}catch(e){return[]}},
  /* true = free, false = taken, null = the index could not be read (rules missing or offline): Authentication still refuses a duplicate */
  async available(n){const k=this.key(n);if(!CLOUD.db||!CLOUD.m)return null;const c=this.idx[k];if(c&&Date.now()-c.t<20000)return c.v;
    try{const s=await CLOUD.m.getDoc(CLOUD.m.doc(CLOUD.db,'usernames',k));const me=!!(CLOUD.user&&s.exists()&&s.data().uid===CLOUD.user.uid),v=!s.exists()||me;this.idx[k]={t:Date.now(),v};this.idxOK=true;return v}
    catch(e){this.idxOK=false;this.idxErr=(e&&e.code)||'error';return null}},
  /* write the index entry for this account: 'ok', 'taken', 'norules' or 'err' */
  async claim(user,name){const m=CLOUD.m,k=this.key(name);if(!m||!CLOUD.db||!user)return'err';
    try{try{await user.getIdToken(true)}catch(e){}
      const ref=m.doc(CLOUD.db,'usernames',k);
      await m.runTransaction(CLOUD.db,async tx=>{const s=await tx.get(ref);if(s.exists()){if(s.data().uid!==user.uid){const e=new Error('taken');e.code='ds/username-taken';throw e}return}tx.set(ref,{uid:user.uid,name:this.norm(name),at:m.serverTimestamp()})});
      this.idx[k]={t:Date.now(),v:true};this.idxOK=true;return'ok'}
    catch(e){const c=(e&&e.code)||'';if(c==='ds/username-taken')return'taken';if(c==='permission-denied'){this.idxOK=false;console.warn('[ACCT] usernames index is not writable: add the Firestore rules for /usernames');return'norules'}console.warn('[ACCT] claim',e);return'err'}},
  /* a new account must not inherit a save that belongs to another account on this phone */
  freshSave(){try{CLOUD.backup(SAVE,'new-account')}catch(e){}const set=SAVE.set,gid=SAVE.gid,seen=SAVE.seen&&SAVE.seen.devq?{devq:1}:{};SAVE=defSave();SAVE.set=set;SAVE.seen=seen;if(gid)SAVE.gid=gid;saveGame(true);
    try{for(const ch in HKEY)HKEY[ch]=null}catch(e){}},
  msg(e){const c=(e&&e.code)||'',T=(a,b)=>this.tr(a,b);
    if(c==='ds/username-taken'||c==='auth/email-already-in-use'||c==='auth/credential-already-in-use')return T('That username is already taken. Try another one.','Username itu sudah dipakai pemain lain. Coba yang lain.');
    if(c==='auth/invalid-credential'||c==='auth/invalid-login-credentials'||c==='auth/wrong-password'||c==='auth/user-not-found')return T('Wrong username or password.','Username atau password salah.');
    if(c==='auth/too-many-requests')return T('Too many attempts. Wait a few minutes and try again.','Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
    if(c==='auth/network-request-failed'||c==='unavailable')return T('No connection to the server. Check your internet.','Tidak tersambung ke server. Periksa internetmu.');
    if(c==='auth/operation-not-allowed')return T('Username sign-in is not switched on for this game yet (Firebase: enable Email/Password).','Login username belum diaktifkan di server game (Firebase: aktifkan Email/Password).');
    if(c==='auth/weak-password')return T('That password is too weak.','Password terlalu lemah.');
    if(c==='auth/user-disabled')return T('This account has been disabled.','Akun ini dinonaktifkan.');
    if(c==='auth/requires-recent-login'||c==='ds/reauth')return T('For safety, sign in again and then repeat this step.','Demi keamanan, masuk ulang dulu lalu ulangi langkah ini.');
    if(c==='ds/google-used')return T('That Google account is already linked to another player. One Google account belongs to one player.','Akun Google itu sudah terhubung ke pemain lain. Satu akun Google hanya untuk satu pemain.');
    if(c==='auth/provider-already-linked')return T('This account is already linked to Google.','Akun ini sudah terhubung ke Google.');
    if(c==='auth/popup-blocked')return T('The browser blocked the Google window. Allow pop-ups and try again.','Browser memblokir jendela Google. Izinkan pop-up lalu coba lagi.');
    if(c==='ds/not-ready')return T('The server is still connecting. Try again in a moment.','Server masih menyambung. Coba lagi sebentar.');
    if(c==='ds/no-google')return T('This Google account is not linked to any player yet. Sign in with your username, or register first, then link Google in Account settings.','Akun Google ini belum terhubung ke pemain mana pun. Masuk dengan username, atau daftar dulu, lalu hubungkan Google di Pengaturan Akun.');
    if(c==='ds/invalid')return(e&&e.message)||T('Check the form.','Periksa isian.');
    try{return CLOUD.msg(e)}catch(x){return T('Something went wrong ('+(c||'?')+').','Terjadi kesalahan ('+(c||'?')+').')}},
  err(code,message){const e=new Error(message||code);e.code=code;return e},

  /* ---- register: username + password -> one new Firebase user ---- */
  async register(name,pass,pass2){const C=CLOUD,U=C.m;name=this.norm(name);
    const e1=this.checkName(name);if(e1)throw this.err('ds/invalid',e1);
    const e2=this.checkPass(pass,name);if(e2)throw this.err('ds/invalid',e2);
    if(pass2!==undefined&&pass!==pass2)throw this.err('ds/invalid',this.tr('The two passwords do not match.','Konfirmasi password tidak sama.'));
    if(!this.ready())throw this.err('ds/not-ready');
    if(C.user)throw this.err('ds/invalid',this.tr('Sign out first to create another account.','Keluar dulu untuk membuat akun lain.'));
    if(this.busy)throw this.err('ds/not-ready');this.busy=true;
    const owned=!!(SAVE.meta&&SAVE.meta.uid),g=this.gate=this.defer();let out={ok:false};
    try{if(await this.available(name)===false)throw this.err('ds/username-taken');
      this.backup('register');
      const cred=await U.createUserWithEmailAndPassword(C.auth,this.email(name),pass);
      try{await U.updateProfile(cred.user,{displayName:name})}catch(e){}
      const cl=await this.claim(cred.user,name);
      out={ok:true,fresh:owned,uid:cred.user.uid};this.fresh1=cred.user.uid;
      try{localStorage.setItem('ds_acct_new',JSON.stringify({uid:cred.user.uid,t:Date.now()}))}catch(e){}
      return{user:cred.user,claim:cl,fresh:owned}}
    finally{this.busy=false;g.resolve(out);if(this.gate===g)this.gate=null}},

  /* ---- sign in with username + password ---- */
  async login(name,pass){const C=CLOUD,U=C.m;name=this.norm(name);
    if(!name||!pass)throw this.err('ds/invalid',this.tr('Enter your username and password.','Isi username dan password.'));
    if(this.checkName(name))throw this.err('auth/invalid-credential');
    if(!this.ready())throw this.err('ds/not-ready');
    if(this.busy)throw this.err('ds/not-ready');this.busy=true;
    try{const cred=await U.signInWithEmailAndPassword(C.auth,this.email(name),pass);return{user:cred.user}}
    finally{this.busy=false}},

  /* a Google sign-in that just created an empty Firebase user (nothing linked, no save) is not an account of this game */
  async isStray(cred){try{const U=CLOUD.m,info=U.getAdditionalUserInfo?U.getAdditionalUserInfo(cred):null;if(!info||info.isNewUser!==true)return false;
      const u=cred.user,pv=(u.providerData||[]).map(p=>p.providerId);if(pv.length!==1||pv[0]!=='google.com')return false;
      const md=u.metadata||{};if(!md.creationTime||md.creationTime!==md.lastSignInTime)return false;
      const s=await U.getDoc(U.doc(CLOUD.db,'saves',u.uid));if(s.exists())return false;return true}
    catch(e){return false}},
  async dropStray(user){const U=CLOUD.m;try{await U.deleteUser(user)}catch(e){try{await U.signOut(CLOUD.auth)}catch(e2){}}},
  /* the result of any Google sign-in (popup, redirect or the app's native token) ends here */
  async afterGoogle(cred,g){let ok=true;try{if(cred&&cred.user&&await this.isStray(cred)){ok=false;await this.dropStray(cred.user);
        UI.toast(this.tr('Google sign-in','Login Google'),this.msg({code:'ds/no-google'}));try{if(this.onNoGoogle)this.onNoGoogle()}catch(e){}}}
    catch(e){}
    if(g)g.resolve({ok});return ok},
  /* sign in with Google: for accounts that already have Google (old players, linked players) */
  loginGoogle(){const C=CLOUD;if(C.signing)return;
    if(C.st==='loading'&&C.auth){UI.toast('Account',t('cs.loading'));return}
    if(!C.auth){if(C.st==='nocfg')UI.toast('Account',t('acc.nocfg'));else{UI.toast('Account',t('acc.gfail'));C.st='off';C.init()}return}
    if(!C.webOrigin()){UI.toast('Sign-in failed',t('e.proto'));return}
    if(C.webview()){UI.toast('Sign-in failed',t('e.webview'));return}
    const U=C.m,p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});C.auth.languageCode=LANG;
    const g=this.gate=this.defer();
    /* signInWithPopup is called synchronously inside the tap so Android Chrome treats it as user-initiated */
    let pr;try{pr=U.signInWithPopup(C.auth,p)}catch(e){g.resolve({ok:true});this.gate=null;C.fail(e);return}
    C.signing=true;C.paint();UI.refreshIf('account');
    return pr.then(cred=>this.afterGoogle(cred,g)).catch(e=>{g.resolve({ok:true});const c=(e&&e.code)||'';
      if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'||c==='auth/user-cancelled')return;
      if((c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment')&&C.redirectOK()){C.signing=true;return U.signInWithRedirect(C.auth,p).catch(x=>C.fail(x))}
      C.fail(e)}).finally(()=>{C.signing=false;if(this.gate===g)this.gate=null;C.paint();UI.refreshIf('account')})},

  /* ---- link Google to the signed-in account: same UID, one more way to get in ---- */
  linkGoogle(){const C=CLOUD,U=C.m,u=C.auth&&C.auth.currentUser;
    if(!u||!U)return Promise.reject(this.err('ds/not-ready'));
    if(this.hasGoogle(u))return Promise.reject(this.err('auth/provider-already-linked'));
    if(C.webview())return Promise.reject(this.err('ds/invalid',t('e.webview')));
    const p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});C.auth.languageCode=LANG;
    this.backup('link-google');const uid=u.uid;
    let pr;try{pr=U.linkWithPopup(u,p)}catch(e){return Promise.reject(e)}
    return pr.then(async cred=>{try{await u.reload()}catch(e){}C.user=C.auth.currentUser||u;
        if(C.user.uid!==uid)console.error('[ACCT] UID changed while linking; this must never happen');
        try{C.queue(1)}catch(e){}C.paint();return{ok:true,email:this.googleEmail(C.user),uid:C.user.uid}})
      .catch(e=>{const c=(e&&e.code)||'';if(c==='auth/credential-already-in-use'||c==='auth/email-already-in-use'||c==='auth/account-exists-with-different-credential')throw this.err('ds/google-used');throw e})},
  /* the same link for an app wrapper that signs in natively and hands over a Google ID token */
  async linkGoogleToken(tok){const C=CLOUD,U=C.m,u=C.auth&&C.auth.currentUser;if(!u||!U)throw this.err('ds/not-ready');this.backup('link-google');
    try{await U.linkWithCredential(u,U.GoogleAuthProvider.credential(tok))}catch(e){const c=(e&&e.code)||'';if(c==='auth/credential-already-in-use'||c==='auth/email-already-in-use')throw this.err('ds/google-used');throw e}
    try{await u.reload()}catch(e){}C.user=C.auth.currentUser||u;C.paint();return{ok:true,email:this.googleEmail(C.user),uid:C.user.uid}},

  /* ---- an account that only has Google (every player from before this update) gets a username + password on the SAME uid ---- */
  async addPassword(name,pass,pass2){const C=CLOUD,U=C.m,u=C.auth&&C.auth.currentUser;name=this.norm(name);
    if(!u||!U)throw this.err('ds/not-ready');
    if(this.hasPw(u))throw this.err('ds/invalid',this.tr('This account already has a username.','Akun ini sudah punya username.'));
    const e1=this.checkName(name);if(e1)throw this.err('ds/invalid',e1);
    const e2=this.checkPass(pass,name);if(e2)throw this.err('ds/invalid',e2);
    if(pass2!==undefined&&pass!==pass2)throw this.err('ds/invalid',this.tr('The two passwords do not match.','Konfirmasi password tidak sama.'));
    if(this.busy)throw this.err('ds/not-ready');this.busy=true;const uid=u.uid;
    try{if(await this.available(name)===false)throw this.err('ds/username-taken');
      this.backup('add-username');
      await U.linkWithCredential(u,U.EmailAuthProvider.credential(this.email(name),pass));
      try{await U.updateProfile(u,{displayName:name})}catch(e){}
      try{await u.reload()}catch(e){}C.user=C.auth.currentUser||u;
      if(C.user.uid!==uid)console.error('[ACCT] UID changed while adding a username; this must never happen');
      const cl=await this.claim(C.user,name);try{C.queue(1)}catch(e){}C.paint();
      return{ok:true,claim:cl,uid:C.user.uid}}
    finally{this.busy=false}},

  /* ---- password change. With `old` the player proves the current password; without it a fresh Google sign-in is the proof ---- */
  async setPassword(pass,pass2,old){const C=CLOUD,U=C.m,u=C.auth&&C.auth.currentUser;if(!u||!U)throw this.err('ds/not-ready');
    const name=this.username(u);if(!name)throw this.err('ds/invalid',this.tr('Create a username first.','Buat username dulu.'));
    const e2=this.checkPass(pass,name);if(e2)throw this.err('ds/invalid',e2);
    if(pass2!==undefined&&pass!==pass2)throw this.err('ds/invalid',this.tr('The two passwords do not match.','Konfirmasi password tidak sama.'));
    if(old)await U.reauthenticateWithCredential(u,U.EmailAuthProvider.credential(this.email(name),old));
    await U.updatePassword(u,pass);return{ok:true}},
  /* fresh proof of identity through Google, for the step above (must run inside a tap) */
  reauthGoogle(){const C=CLOUD,U=C.m,u=C.auth&&C.auth.currentUser;if(!u||!U)return Promise.reject(this.err('ds/not-ready'));
    const p=new U.GoogleAuthProvider();let pr;try{pr=U.reauthenticateWithPopup(u,p)}catch(e){return Promise.reject(e)}return pr.then(()=>({ok:true}))},
};
/* Google sign-in and the first cloud check go through the account layer */
CLOUD.login0=CLOUD.login;CLOUD.login=function(){return ACCT.loginGoogle()};
{const rc0=CLOUD.reconcile;CLOUD.reconcile=async function(){const g=ACCT.gate;
  if(g){let r=null;try{r=await Promise.race([g.promise,new Promise(res=>setTimeout(()=>res(null),20000))])}catch(e){}
    if(r&&r.ok===false)return;
    if(r&&r.fresh&&this.user&&r.uid===this.user.uid)ACCT.freshSave()}
  return rc0.apply(this,arguments)}}
/* the cloud save carries the account name the leaderboard and friends see */
{const lo0=CLOUD.logout;CLOUD.logout=async function(){const r=await lo0.apply(this,arguments);try{if(ACCT.onLogout)ACCT.onLogout()}catch(e){}return r}}

/* ===== UI EXTENSION: multiplayer lobby, account/cloud, credits, fullscreen, rotate, wake lock ===== */
const faceImg=ch=>{const k='_u'+ch;if(!SPR[k]&&SPR.face){const c=mkCanvas(28,24),x=ctx2d(c);x.drawImage(SPR.face[ch],0,0,28,24);SPR[k]=c.toDataURL()}return SPR[k]||''};
Object.assign(UI,{portOK:false,joinCode:'',P:{},
  goFull(){const d=document.documentElement,rq=d.requestFullscreen||d.webkitRequestFullscreen;const lock=()=>{try{const o=screen.orientation;if(o&&o.lock)o.lock('landscape').catch(()=>{})}catch(e){}};
    if(document.fullscreenElement||document.webkitFullscreenElement){lock();return Promise.resolve(true)}if(!rq)return Promise.resolve(false);
    try{return Promise.resolve(rq.call(d,{navigationUI:'hide'})).then(()=>{lock();this.touchVis();return true}).catch(()=>false)}catch(e){return Promise.resolve(false)}},
  autoFull(){if(this.isTouch&&SAVE.set.autoFS)this.goFull()},
  async wake(on){this.wlOn=!!on;try{if(on&&'wakeLock'in navigator&&!this.wl&&!this.wlAsk){this.wlAsk=1;let l=null;try{l=await navigator.wakeLock.request('screen')}finally{this.wlAsk=0}l.addEventListener('release',()=>{if(this.wl===l)this.wl=null});if(this.wlOn)this.wl=l;else l.release()}else if(!on&&this.wl){const l=this.wl;this.wl=null;l.release()}}catch(e){}},
  rotBlock(){return $('#rotate').classList.contains('on')&&!NET.on},
  tchRect(){const k=VP.w+'x'+VP.h+(G.portrait?'p':'l')+G.cssH,c=this._tr;if(c&&c.k===k)return c;const w=TCH.offsetWidth,r={k,left:TCH.offsetLeft,top:TCH.offsetTop,width:w||VP.w,height:TCH.offsetHeight||VP.h};if(w)this._tr=r;return r},
  refreshIf(n){if(this.cur===n)this.show(n)},
  netRefresh(){const st=$('#netst');if(st)st.textContent=tx(NET.status)||'';if(this.cur==='room'||this.cur==='netlost')this.show(this.cur);this.netChip()},
  netChip(){const el=$('#netchip');if(!el)return;const on=NET.on&&(G.state==='play'||G.state==='pause'||G.state==='sync'||this.cur==='room');el.classList.toggle('on',on);
    if(on)el.innerHTML=`<i class="${NET.peer?'ok':'bad'}"></i>${NET.peer?(NET.rtt?NET.rtt+' ms':tx('linked')):(NET.link?tx('offline'):tx('server\u2026'))}`},
  copy(id){const t=$('#'+id);if(!t)return;const v=t.value;(navigator.clipboard&&isSecureContext?navigator.clipboard.writeText(v):Promise.reject()).then(()=>this.toast('Copied','Send it to your partner')).catch(()=>{t.select();try{document.execCommand('copy');this.toast('Copied','Send it to your partner')}catch(e){this.toast('Copy failed','Select the text and copy it')}})},
  share(text,title){if(navigator.share)navigator.share({title:title||'SAM & SYA',text}).catch(()=>{});else this.toast('Sharing unavailable','Use Copy instead')},
});
/* extra touch-time visibility: fullscreen button, rotate overlay, net chip */
{const tv=UI.touchVis;UI.touchVis=function(){tv.call(this);const play=G.state==='play'||G.state==='sync';
  $('#fsBtn').classList.toggle('show',this.isTouch&&play&&!this.edit&&!(document.fullscreenElement||document.webkitFullscreenElement));
  $('#rotate').classList.toggle('on',G.portrait&&!VP.rot&&this.isTouch&&play&&!this.portOK&&!this.edit);this.netChip()}}
{const sh=UI.show;UI.show=function(n,arg){sh.call(this,n,arg);if(this.P[n])try{this.P[n].call(this,arg)}catch(e){}}}
{const tst=UI.toast;UI.toast=function(a,b){const T=$('#toasts');while(T.children.length>=3)T.firstChild.remove();tst.call(this,a,b)}}

const UIX={
  play(){this.autoFull();this.ret=['title'];this.show('map')},
  stage(x){if(NET.on&&NET.role==='guest')return;if(NET.on&&!NET.peer){this.toast('Multiplayer','Your partner is not connected');return}this.autoFull();startLevel(+x)},
  next(x){if(NET.on&&!NET.peer){this.toast('Multiplayer','Your partner is not connected');return}startLevel(+x)},
  full(){this.goFull().then(ok=>{if(!ok)this.toast('Fullscreen blocked','Rotate your phone to landscape instead')})},
  resume(){if(NET.on&&NET.role==='guest'){NET.send({t:'req',a:'resume'});return}if(NET.on&&NET.lost){this.toast('Multiplayer','Still waiting for your partner');return}
    for(const p of G.players){bakeHero(p.ch);p.refresh()}G.state='play';this.show('hud');IN.clear();if(NET.on&&NET.peer)NET.send({t:'ui',s:'resume'})},
  retry(){if(NET.on&&NET.role==='guest'){NET.send({t:'req',a:'retry'});this.toast('Multiplayer','Asked the host to retry');return}retry()},
  quit(){if(NET.on){if(NET.role!=='host')return;NET.inGame=false;NET.rdy=[false,false];NET.send({t:'ui',s:'lobby'})}G.state='title';G.lvl=null;AU.music('title');this.wake(false);this.ret=[NET.on?'room':'title'];this.show('map');saveGame()},
  couch(){G.coop=true;IN.coop=true;this.go('chars')},
  mp(){this.go('mp')},
  srv(){const v=($('#srvIn')||{}).value||'';SAVE.set.srv=v.trim();saveGame();this.toast('Server saved',NET.serverLabel()||'Using no server');this.show('mp')},
  lhost(){NET.offerCode=null;const p=NET.hostLocal();this.show('lhost');p.then(()=>{if(this.cur==='lhost')this.show('lhost')}).catch(e=>{this.toast('Hotspot',e.message||'Could not create invite');NET.end(true);this.show('mp')})},
  rehost(){NET.offerCode=null;if(NET.tr)NET.tr.close();NET.tr=new RTCT(NET.handlers());this.show('lhost');NET.tr.offer().then(c=>{NET.offerCode=c;if(this.cur==='lhost')this.show('lhost')}).catch(e=>this.toast('Hotspot',e.message))},
  scanA(){SCAN.open(code=>this.acceptAnswer(code))},
  pasteA(){this.acceptAnswer(($('#pasteA')||{}).value)},
  ljoin(){if(!NET.inGame)NET.end(true);NET.answerCode=null;this.show('ljoin')},
  scanO(){SCAN.open(code=>this.makeAnswer(code))},
  pasteO(){this.makeAnswer(($('#pasteO')||{}).value)},
  copy(x){this.copy(x)},
  share(x){const t=$('#'+x);if(t)this.share(t.value,'SAM & SYA connection code')},
  ohost(){if(NET.online('host'))this.show('room')},
  joincode(){const c=(($('#codeIn')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==5){this.toast('Room code','Room codes have 5 characters');return}this.joinCode=c;if(NET.online('guest',c)){NET.status='Joining room '+c+'\u2026';this.show('room')}},
  invite(){const url=/^https?:$/.test(location.protocol)?location.origin+location.pathname+'?room='+NET.code:'';this.share(`Join my SAM & SYA: Dragon Slayer room. Code: ${NET.code}${url?'\n'+url:''}`,'SAM & SYA co-op')},
  ready(){NET.setReady(!NET.rdy[NET.role==='host'?0:1])},
  hero(x){NET.setHero(x)},
  netstart(){this.ret=['room'];this.show('map')},
  netroom(){this.show('room')},
  netleave(){SCAN.close();NET.leave();this.wake(false)},
  solo(){const hi=NET.hi,me=G.players[hi];NET.end(true);G.coop=false;IN.coop=false;if(me){me.pad=IN.pads[0];G.players=[me]}G.state='play';this.show('hud');IN.clear()},
  acct(){this.go('account')},
  login(){CLOUD.login()},
  logout(){CLOUD.logout()},
  cpush(){CLOUD.push(true).then(ok=>this.toast('Cloud save',ok?'Saved to your account':CLOUD.err?CLOUD.msg({code:CLOUD.err}):'Could not save. Check your connection.'))},
  cfopen(){if(CLOUD.conflict)this.show('conflict')},
  restore(x){if(x==='yes'){if(CLOUD.restore())this.toast('Cloud save',t('acc.restored'));this.show('account')}else{const b=UIE.querySelector('[data-a="restore"]');if(b)b.outerHTML=`<button class="danger" data-a="restore:yes">${t('acc.restore2')}</button>`}},
  cpull(){CLOUD.pull()},
  gname(){const v=(($('#gnIn')||{}).value||'').trim().slice(0,16);SAVE.set.gname=v;saveGame();this.toast('Name saved',v||'Player')},
  useCloud(){if(CLOUD.conflict){CLOUD.useCloud();this.toast('Cloud save','Cloud progress loaded')}this.show('title')},
  keepLocal(){if(CLOUD.conflict)CLOUD.keepLocal().then(ok=>{if(ok)this.toast('Cloud save','This device\u2019s progress was uploaded')});this.show('title')},
};
UI.acceptAnswer=async function(code){try{await NET.hostAccept(code);NET.status='Connecting\u2026';this.netRefresh()}catch(e){this.toast('Connection code',e.message||'Invalid code')}};
UI.makeAnswer=async function(code){try{const re=NET.inGame;if(re){if(NET.tr)NET.tr.close();NET.tr=new RTCT(NET.handlers());NET.answerCode=await NET.tr.answer(code)}else await NET.joinLocal(code);this.show('ljoin')}catch(e){this.toast('Connection code',e.message||'Invalid code')}};
{const act0=UI.act;UI.act=function(a){const[k,x,y]=a.split(':');if(UIX[k]){AU.sfx(k==='back'?'back':'ui');UIX[k].call(this,x,y);return}return act0.call(this,a)}}

const DEVN='MUHAMAD SYAMSURI AL AZIZ';
Object.assign(UI.S,{
  title(){const nm=CLOUD.user?esc(CLOUD.name()):'Guest';return`<div class="title"><div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">Dragon Slayer</div></div>
    <nav class="menu"><button class="pri" data-a="play">Play</button><button data-a="mp">Multiplayer</button><button data-a="go:chars">Character selection</button><button data-a="acct">Account \u00b7 ${nm}</button><button data-a="go:settings">Settings</button><button data-a="go:credits">Credits</button></nav>
    <p class="by">CREATED BY SAM</p><p class="dev">DEVELOPER ${DEVN}</p></div>`},
  mp(){const url=NET.serverURL();return`<div class="panel wide"><h2>Multiplayer</h2><p class="hint">Two players. Player 1 and Player 2 split SAM and SYA, and each phone controls only its own hero.</p>
    <div class="mpg"><section class="mpc"><h3>Local hotspot</h3><p>No internet. Both phones on one hotspot or Wi-Fi. Connection codes are swapped by QR.</p><button class="pri" data-a="lhost">Host game</button><button data-a="ljoin">Join game</button></section>
    <section class="mpc"><h3>Online</h3><p>Play with a friend anywhere through the room server.</p><button class="pri" data-a="ohost">Create room</button><button data-a="go:ojoin">Join with code</button></section>
    <section class="mpc"><h3>Same device</h3><p>Two players sharing one keyboard.</p><button data-a="couch">2 players, one keyboard</button></section></div>
    <details class="srv"><summary>Server address</summary><p class="hint">Online rooms and the offline LAN server (Termux) use this address. Now: <b>${esc(url||'not set')}</b></p>
    <div class="row"><input id="srvIn" value="${esc(SAVE.set.srv||'')}" placeholder="wss://your-server/ws or ws://192.168.43.1:8787/ws" autocomplete="off"><button data-a="srv">Save</button></div></details>
    <div class="row end"><button data-a="back">Back</button></div></div>`},
  lhost(){const c=NET.offerCode,re=NET.inGame;return`<div class="panel"><h2>${re?'Reconnect partner':'Host local game'}</h2>
    <ol class="steps"><li>Turn on your hotspot, or join the same Wi-Fi as your partner.</li><li>Your partner opens the game and taps <b>Join game</b>.</li><li>They scan this invite.</li><li>You scan the answer that appears on their phone.</li></ol>
    <div class="qrbox" id="qrO">${c?'':'<p class="hint">Creating invite\u2026</p>'}</div>
    ${c?`<details><summary>Can\u2019t scan? Use text</summary><textarea readonly id="codeO" rows="3">${esc(c)}</textarea><div class="row"><button data-a="copy:codeO">Copy</button><button data-a="share:codeO">Share</button></div></details>
    <div class="row"><button class="pri" data-a="scanA">Scan partner\u2019s answer</button></div><textarea id="pasteA" rows="2" placeholder="\u2026or paste the answer code"></textarea><div class="row"><button data-a="pasteA">Connect</button></div>`:''}
    <p class="hint" id="netst">${esc(NET.status)}</p><div class="row end"><button data-a="netleave">${re?'Leave room':'Cancel'}</button></div></div>`},
  ljoin(){const a=NET.answerCode;return`<div class="panel"><h2>Join local game</h2>
    ${a?`<ol class="steps"><li>Show this answer to the host and let them scan it.</li><li>The game connects by itself.</li></ol><div class="qrbox" id="qrA"></div>
      <details><summary>Can\u2019t scan? Use text</summary><textarea readonly id="codeA" rows="3">${esc(a)}</textarea><div class="row"><button data-a="copy:codeA">Copy</button><button data-a="share:codeA">Share</button></div></details>`
    :`<ol class="steps"><li>Connect to the host\u2019s hotspot or Wi-Fi.</li><li>Scan the invite on the host\u2019s screen.</li></ol><div class="row"><button class="pri" data-a="scanO">Scan host invite</button></div>
      <textarea id="pasteO" rows="2" placeholder="\u2026or paste the invite code"></textarea><div class="row"><button data-a="pasteO">Continue</button></div>`}
    <p class="hint" id="netst">${esc(NET.status)}</p><div class="row end"><button data-a="netleave">Cancel</button></div></div>`},
  ojoin(){return`<div class="panel narrow"><h2>Join online room</h2><p>Enter the 5-character code from your friend.</p><input id="codeIn" class="code" maxlength="5" value="${esc(this.joinCode)}" autocapitalize="characters" autocomplete="off" placeholder="ABCDE">
    <nav class="menu"><button class="pri" data-a="joincode">Join room</button><button data-a="back">Back</button></nav><p class="hint">Server: ${esc(NET.serverURL()||'not set')}</p></div>`},
  room(){const me=NET.role==='host'?0:1,h=NET.hero,o=h==='sam'?'sya':'sam',R=NET.rdy,host=NET.role==='host';
    const slot=(i,ch,who)=>`<div class="slot ${R[i]?'rd':''}" style="--c:${HERO[ch].col}"><img src="${faceImg(ch)}" alt=""><div><small>Player ${i+1}${i===0?' \u00b7 Host':''}${i===me?' \u00b7 You':''}</small><b>${HERO[ch].name}</b><span>${esc(who)}</span></div><i>${R[i]?'READY':i===1&&!NET.peer?'\u2026':'\u2014'}</i></div>`;
    const hn=host?NET.name:NET.pname||'Host',gn=NET.peer?(host?NET.pname||'Partner':NET.name):'Waiting for player\u2026';
    return`<div class="panel"><div class="bar"><h2>${NET.mode==='local'?'Local room':NET.code?'Room '+esc(NET.code):'Online room'}</h2><span class="tag">${NET.peer?'Connected'+(NET.rtt?' \u00b7 '+NET.rtt+' ms':''):'Not connected'}</span></div>
    <div class="slots">${slot(0,h,hn)}${slot(1,o,gn)}</div>
    ${host?`<div class="row"><span class="lb">You play</span><button class="seg ${h==='sam'?'on':''}" data-a="hero:sam">SAM</button><button class="seg ${h==='sya'?'on':''}" data-a="hero:sya">SYA</button></div><p class="hint">Player 2 automatically gets the other hero.</p>`:''}
    <div class="row"><button class="${R[me]?'seg on':'pri'}" data-a="ready" ${NET.peer?'':'disabled'}>${R[me]?'Ready \u2713':'Ready'}</button>
    ${host?`<button class="pri" data-a="netstart" ${NET.peer&&R[0]&&R[1]?'':'disabled'}>Choose stage</button>`:''}${host&&NET.mode==='online'&&NET.code?'<button data-a="invite">Invite friend</button>':''}</div>
    <p class="hint" id="netst">${esc(NET.status||(host?(NET.peer?'When both players are ready, choose a stage.':NET.mode==='online'&&NET.code?'Share the room code '+NET.code+' with your friend.':''):'The host chooses the stage once both players are ready.'))}</p>
    <div class="row end"><button class="danger" data-a="netleave">Leave room</button></div></div>`},
  netlost(){const host=NET.role==='host';return`<div class="panel narrow"><h2>Partner disconnected</h2><p>${esc(NET.status||'The connection dropped.')}</p>
    <p class="hint">${NET.mode==='online'?'Waiting up to a minute for them to come back. The game resumes by itself.':host?'Make a new invite and let them scan it again.':'Ask the host for a new invite and scan it.'}</p>
    <nav class="menu">${NET.mode==='local'?(host?'<button class="pri" data-a="rehost">New invite</button>':'<button class="pri" data-a="ljoin">Scan new invite</button>'):''}${host?'<button data-a="solo">Continue alone</button>':''}<button class="danger" data-a="netleave">Leave room</button></nav></div>`},
  account(){const u=CLOUD.user,cfg=CLOUD.configured();
    if(u)return`<div class="panel"><h2>Account</h2><div class="acct">${u.photoURL?`<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${esc(u.displayName||'Player')}</b><small>${esc(u.email||'')}</small><small>Player ID ${esc(u.uid.slice(0,12))}</small></div></div>
      <p>Progress, gold, EXP, gear, skills, achievements, settings and stats are synced to your Google account. Saving happens automatically a few seconds after changes.</p>
      <p class="hint">${CLOUD.last?'Last cloud save '+new Date(CLOUD.last).toLocaleTimeString():'Not saved to the cloud in this session yet'}${navigator.onLine?'':' \u00b7 offline, will sync when back online'}${CLOUD.err?' \u00b7 '+esc(CLOUD.err):''}</p>
      <div class="row"><button class="pri" data-a="cpush">Save to cloud now</button><button data-a="cpull">Load from cloud</button><button data-a="logout">Sign out</button></div><div class="row end"><button data-a="back">Back</button></div></div>`;
    return`<div class="panel"><h2>Account</h2><div class="acct"><img src="${faceImg(SAVE.char||'sam')}" alt=""><div><b>Guest</b><small>Player ID ${esc(CLOUD.guestId())}</small></div></div>
      <p>Your progress is saved on this device. Sign in with Google to back it up and continue on another phone.</p>
      <div class="row"><button class="pri" data-a="login" ${cfg&&CLOUD.st!=='loading'&&CLOUD.st!=='offline'?'':'disabled'}>Sign in with Google</button></div>
      ${!cfg?'<p class="hint">Cloud save is not set up in this build yet. The developer adds a Firebase config to enable it. Guest play works fully without it.</p>':CLOUD.st==='offline'?'<p class="hint">Google services could not load. Check your internet connection.</p>':''}
      <h3>Name in multiplayer</h3><div class="row"><input id="gnIn" maxlength="16" value="${esc(SAVE.set.gname||'')}" placeholder="Player" autocomplete="off"><button data-a="gname">Save</button></div>
      <div class="row end"><button data-a="back">Back</button></div></div>`},
  conflict(){const c=CLOUD.conflict;if(!c)return this.S.title.call(this);const a=CLOUD.summary(SAVE),b=CLOUD.summary(c.cloud),card=(t,s)=>`<div class="mpc"><h3>${t}</h3><p>Level ${s.lvl}<br>Stage ${Math.min(6,s.prog)} unlocked<br>${s.gold} gold<br>${s.ach} achievements</p></div>`;
    return`<div class="panel"><h2>Two different saves</h2><p>This phone and your Google account have different progress. Choose which one to keep. The other is replaced.</p><div class="mpg">${card('This device',a)}${card('Cloud \u00b7 '+new Date(c.client).toLocaleDateString(),b)}</div>
      <div class="row end"><button data-a="keepLocal">Keep this device</button><button class="pri" data-a="useCloud">Use cloud save</button></div></div>`},
  credits(){return`<div class="credits"><div class="roll"><div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">Dragon Slayer</div></div>
    <h3>DEVELOPER</h3><p class="big">${DEVN}</p><h3>CREATED BY</h3><p class="big">SAM</p>
    <p class="hint">Every sprite, animation frame, background, sound effect and song is generated in code at load time.</p></div><button class="pri" data-a="back">Back</button></div>`},
  pause(){const n=NET.on,g=n&&NET.role==='guest';return`<div class="panel narrow"><h2>Paused</h2>${n?'<p class="hint">The game is paused for both players.</p>':''}<nav class="menu"><button class="pri" data-a="resume">Resume</button>
    ${n?'':`<button data-a="go:inv">Inventory</button><button data-a="go:skills">Skills${SAVE.sp?' ('+SAVE.sp+')':''}</button>`}<button data-a="go:settings">Settings</button><button data-a="full">Fullscreen</button>
    ${g?'':'<button data-a="retry">Restart from checkpoint</button><button data-a="quit">Leave stage</button>'}${n?'<button class="danger" data-a="netleave">Leave room</button>':''}</nav></div>`},
  over(){const g=NET.on&&NET.role==='guest';return`<div class="panel narrow over"><h2>You fell</h2><p>${esc(STAGES[G.lvl.i].name)} is not finished with you. The last checkpoint still burns.</p><nav class="menu"><button class="pri" data-a="retry">${g?'Ask host to retry':'Retry from checkpoint'}</button>${g?'<button class="danger" data-a="netleave">Leave room</button>':'<button data-a="quit">Leave stage</button>'}</nav></div>`},
  win(r){const m=Math.floor(r.sec/60),s=String(r.sec%60).padStart(2,'0'),g=NET.on&&NET.role==='guest';return`<div class="panel narrow win"><h2>Stage clear</h2><div class="grade g${r.grade}">${r.grade}</div><dl><dt>Time</dt><dd>${m}:${s}</dd><dt>Best combo</dt><dd>${r.s.combo} hits</dd><dt>Damage taken</dt><dd>${r.s.dmg}</dd><dt>Enemies defeated</dt><dd>${r.s.kills}</dd><dt>Gold found</dt><dd>${r.s.gold}</dd><dt>Clear bonus</dt><dd>+${r.bonus}</dd></dl>
    ${g?'<p class="hint">Rewards added to your save. Waiting for the host\u2026</p><nav class="menu"><button class="danger" data-a="netleave">Leave room</button></nav>':`<nav class="menu">${r.i<5?`<button class="pri" data-a="next:${r.i+1}">Next stage</button>`:''}<button data-a="quit">${NET.on?'Stage select':'World map'}</button></nav>`}</div>`},
  ending(r){const g=NET.on&&NET.role==='guest';return`<div class="panel narrow win"><h2>The dragon is slain</h2><div class="grade g${r.grade}">${r.grade}</div><p>Dravok\u2019s fire goes out over the mountain. Emberfall will be rebuilt, and two names will be carved over its gate.</p><p class="big">SAM &amp; SYA</p><p class="by">CREATED BY SAM</p><p class="dev">DEVELOPER ${DEVN}</p><nav class="menu">${g?'<button class="danger" data-a="netleave">Leave room</button>':`<button class="pri" data-a="quit">${NET.on?'Stage select':'World map'}</button>`}</nav></div>`},
});
UI.P.lhost=function(){const q=$('#qrO');if(q&&NET.offerCode){q.innerHTML='';q.appendChild(QR.canvas(NET.offerCode))}};
UI.P.ljoin=function(){const q=$('#qrA');if(q&&NET.answerCode){q.innerHTML='';q.appendChild(QR.canvas(NET.answerCode))}};
UI.P.ojoin=function(){const i=$('#codeIn');if(i&&!this.isTouch)i.focus()};

/* ===== VISUAL OVERHAUL 2.0: pixel icon set, map scenes, portraits, notifications, localized screens ===== */
const ICN={},ICU={},SCN={},PORT={};
function starPts(cx,cy,R,r,n){const o=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,q=i%2?r:R;o.push([Math.round(cx+Math.cos(a)*q),Math.round(cy+Math.sin(a)*q)])}return o}
function icoSword(p,bl,ed,gd,glow){const B=hex(bl),E=hex(ed),G=hex(gd||'#f2c14e'),Gd=mul(G,.62),R=hex('#5a3a2a');
  if(glow){const g=hex(glow);for(let t=0;t<10;t++){p.set(4+t,9-t,g);p.set(7+t,11-t,g)}p.set(15,0,g)}
  for(let t=1;t<=8;t++){p.set(5+t,10-t,B);p.set(6+t,10-t,E)}p.set(14,1,E);
  [[3,8],[4,9],[5,10],[6,11],[7,12]].forEach(q=>p.set(q[0],q[1],G));p.set(4,10,Gd);p.set(6,12,Gd);p.set(5,10,hex('#4ad0ff'));p.set(4,11,R);p.set(3,12,R);p.set(2,13,G)}
function mirrorInto(p,fn){const q=new PB(16,16);fn(q);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=q.get(x,y);if(c)p.set(15-x,y,c)}}
const IDEF={
 sword:(p,id)=>{const s=id&&SWORDS[id];icoSword(p,s?s.blade:'#d2dcea',s&&s.edge||'#ffffff','#f2c14e',s&&s.leg?'#9a6ae8':null)},
 swordleg:p=>icoSword(p,'#c58cff','#ffffff','#f2c14e','#7a4ac8'),
 swordglow:p=>icoSword(p,'#ffe27a','#ffffff','#f2c14e','#ff8a30'),
 cross:p=>{icoSword(p,'#d2dcea','#ffffff');mirrorInto(p,q=>icoSword(q,'#d2dcea','#ffffff'))},
 twin:p=>{icoSword(p,'#8ad4ff','#ffffff');mirrorInto(p,q=>icoSword(q,'#ffb070','#ffffff'))},
 heart:p=>p.bmp(['................','...rrr...rrr....','..rWWrr.rrrrr...','.rWWrrrrrrrrrr..','.rWrrrrrrrrrrd..','.rrrrrrrrrrrrd..','..rrrrrrrrrrd...','...rrrrrrrrd....','....rrrrrrd.....','.....rrrrd......','......rrd.......','.......d........'],{r:hex('#e8455a'),W:hex('#ffd0d8'),d:hex('#a8283c')},0,2),
 shield:p=>{p.poly([[2,1],[13,1],[13,8],[8,14],[2,8]],mat('#8a9ab4','#d8e2f0','#566078'));p.shade();p.poly([[4,3],[11,3],[11,8],[8,11],[4,8]],hex('#3a5a9a'));p.line(8,4,8,10,hex('#f2c14e'));p.line(5,6,11,6,hex('#f2c14e'));p.set(3,2,hex('#ffffff'))},
 potion:p=>{const g=hex('#d8ecff');p.rect(6,1,4,1,hex('#b8905a'));p.rect(6,2,4,3,g);p.disc(8,10,5,g);for(let y=8;y<=15;y++)for(let x=3;x<=13;x++)if(p.get(x,y)===g)p.set(x,y,y===8?hex('#ff9aa8'):hex('#e8455a'));p.set(5,7,hex('#ffffff'));p.set(5,9,hex('#ffffff'));p.set(10,12,hex('#ff9aa8'));p.set(9,10,hex('#ffffff'))},
 eye:p=>{p.ell(8,8,7,4,hex('#f4f0e0'));p.disc(8,8,3,hex('#e8a030'));p.disc(8,8,2,hex('#e8455a'));p.rect(8,6,1,5,hex('#1a1020'));p.set(7,6,hex('#ffffff'));p.line(1,8,3,5,hex('#1a1020'));p.line(15,8,13,5,hex('#1a1020'))},
 bolt:p=>{p.poly([[10,0],[3,9],[7,9],[5,15],[13,6],[9,6],[12,0]],mat('#7ad4ff','#e0f8ff','#2a78c8'));p.shade();p.set(9,2,hex('#ffffff'))},
 rune:p=>{for(let a=0;a<TAU;a+=.06)p.set(8+Math.cos(a)*6.6,8+Math.sin(a)*6.6,hex('#9a6ae8'));p.poly(starPts(8,8,5,2.2,5),mat('#c58cff','#ffffff','#7a4ac8'));p.shade();p.set(8,8,hex('#ffffff'))},
 flame:p=>{p.poly([[8,0],[12,5],[14,10],[11,15],[5,15],[2,10],[4,5],[6,8]],hex('#e8502a'));p.poly([[8,4],[11,9],[10,14],[6,14],[5,10],[7,8]],hex('#ffa030'));p.poly([[8,8],[9,11],[8,14],[7,14],[6,12]],hex('#fff0a0'))},
 ult:p=>{p.poly([[8,0],[12,5],[14,10],[11,15],[5,15],[2,10],[4,5],[6,8]],hex('#ffb030'));p.poly([[8,4],[11,9],[10,14],[6,14],[5,10],[7,8]],hex('#ffe27a'));p.poly([[8,8],[9,11],[8,14],[7,14],[6,12]],hex('#ffffff'))},
 armor:(p,id)=>{const a=id&&ARMORS[id],col=a&&a.col||'#6a8ab0',m=mat(col);p.poly([[3,4],[6,2],[10,2],[13,4],[13,9],[11,14],[5,14],[3,9]],m);p.ell(3,4,2,2,m);p.ell(13,4,2,2,m);p.shade();p.line(8,4,8,12,mul(hex(col),.6));p.line(4,10,12,10,hex('#f2c14e'));p.rect(7,1,3,2,hex('#120e1c'));if(a&&a.leg){p.set(8,6,hex('#ffe27a'));p.set(6,5,hex('#ff8a30'))}},
 helm:p=>{const s=mat('#9aa6ba','#e6eef8','#5e6880');p.ell(8,8,6,6,s);p.rect(2,8,13,6,s);p.shade();p.line(4,10,12,10,hex('#120e1c'));p.line(8,1,8,4,hex('#d8362f'));p.set(9,0,hex('#ff6a55'))},
 coin:p=>{p.disc(5,5,3,mat('#d8a43a','#ffe27a','#8a6020'));p.disc(9,9,5,mat('#f2c14e','#fff0a0','#b8842a'));p.shade();for(let a=0;a<TAU;a+=.2)p.set(9+Math.cos(a)*3,9+Math.sin(a)*3,hex('#c8942a'));p.set(9,9,hex('#fff6c0'));p.set(9,8,hex('#fff6c0'))},
 gem:p=>{p.poly([[8,1],[14,6],[8,15],[2,6]],hex('#5ac8ff'));p.poly([[8,1],[14,6],[8,6]],hex('#a8ecff'));p.poly([[2,6],[8,6],[8,15]],hex('#2a78c8'));p.set(6,4,hex('#ffffff'))},
 trophy:p=>{const g=mat('#f2c14e','#fff0a0','#b8842a');p.poly([[3,1],[13,1],[12,6],[9,9],[7,9],[4,6]],g);p.rect(7,9,2,3,g);p.rect(4,12,8,3,g);p.shade();for(const[x,y]of[[2,2],[1,3],[1,4],[2,5],[3,6],[13,2],[14,3],[14,4],[13,5],[12,6]])p.set(x,y,hex('#f2c14e'));p.poly(starPts(8,4,2.6,1.1,5),hex('#ffffff'));p.rect(5,13,6,1,hex('#8a5a14'))},
 skull:p=>{const b=hex('#efe8d4');p.ell(8,7,6,5.5,b);p.rect(5,11,6,3,b);p.rect(4,6,3,3,hex('#2a1a24'));p.rect(9,6,3,3,hex('#2a1a24'));p.set(8,10,hex('#2a1a24'));for(const x of[6,8,10])p.set(x,13,hex('#a8a090'))},
 bossskull:p=>{p.poly([[3,5],[0,0],[5,3]],hex('#c8322b'));p.poly([[13,5],[16,0],[11,3]],hex('#c8322b'));const b=hex('#efe8d4');p.ell(8,8,6,5.5,b);p.rect(5,12,6,3,b);p.rect(4,7,3,3,hex('#2a1a24'));p.rect(9,7,3,3,hex('#2a1a24'));p.set(5,8,hex('#ff3a3a'));p.set(10,8,hex('#ff3a3a'));p.set(8,11,hex('#2a1a24'));for(const x of[6,8,10])p.set(x,14,hex('#a8a090'))},
 chest:p=>{const w=mat('#9a6a3e','#c89058','#6a4426');p.rect(2,7,12,7,w);p.rect(2,3,12,4,w);p.shade();p.rect(2,6,12,1,hex('#4a2e1c'));p.rect(4,3,2,11,hex('#f2c14e'));p.rect(10,3,2,11,hex('#f2c14e'));p.rect(7,7,2,3,hex('#fff0a0'))},
 dragon:p=>{p.poly([[5,6],[1,0],[7,5]],hex('#3a2a40'));p.poly([[8,5],[6,1],[10,5]],hex('#3a2a40'));p.poly([[1,9],[5,5],[10,5],[15,8],[15,10],[9,11],[3,12]],mat('#c82a2c','#ff6a50','#801c26'));p.shade();p.poly([[3,12],[9,11],[13,13],[5,14]],hex('#801c26'));p.rect(9,7,2,1,hex('#ffe060'));p.set(14,8,hex('#2a0a10'));for(const x of[10,12,14])p.set(x,11,hex('#ffffff'))},
 crown:p=>{p.poly([[1,13],[1,5],[4,9],[8,2],[12,9],[15,5],[15,13]],mat('#f2c14e','#fff0a0','#b8842a'));p.shade();p.set(8,10,hex('#e8455a'));p.set(4,11,hex('#5ac8ff'));p.set(12,11,hex('#5ac8ff'));for(const[x,y]of[[1,4],[8,1],[15,4]])p.set(x,y,hex('#ffffff'))},
 star:p=>{p.poly(starPts(8,8,7.5,3.2,5),mat('#f2c14e','#fff0a0','#b8842a'));p.shade()},
 combo:p=>{p.line(2,12,12,2,hex('#ffffff'),2);p.line(5,15,15,5,hex('#7ad4ff'),1);p.line(0,9,9,0,hex('#7ad4ff'),1)},
 key:p=>{const g=hex('#f2c14e');p.disc(5,5,4,g);p.disc(5,5,1,0);p.set(5,5,0);p.line(7,7,14,14,g,2);p.rect(11,13,2,2,g);p.rect(13,10,2,2,g)},
 scroll:p=>{p.rect(2,3,12,10,hex('#f0e3c2'));p.rect(1,2,2,12,hex('#c8b48a'));p.rect(13,2,2,12,hex('#c8b48a'));for(const[x,y]of[[4,11],[5,10],[7,10],[8,9],[9,8]])p.set(x,y,hex('#8a6a3a'));p.line(10,5,12,7,hex('#e8455a'));p.line(12,5,10,7,hex('#e8455a'))},
 lock:p=>{const s=hex('#c8d0dc');p.rect(5,2,1,6,s);p.rect(10,2,1,6,s);p.rect(6,1,4,1,s);p.rect(3,7,10,8,mat('#f2c14e','#fff0a0','#b8842a'));p.shade();p.rect(8,9,1,3,hex('#3a2a12'))},
 flag_id:p=>{p.rect(1,3,14,5,hex('#e8304a'));p.rect(1,8,14,5,hex('#ffffff'));p.rect(1,3,14,1,hex('#ff6a7a'))},
 flag_en:p=>{const W=hex('#ffffff'),R=hex('#d8283a');p.rect(1,3,14,10,hex('#1f3f8f'));p.line(1,3,14,12,W);p.line(14,3,1,12,W);p.rect(1,6,14,4,W);p.rect(6,3,4,10,W);p.rect(1,7,14,2,R);p.rect(7,3,2,10,R)},
 jump:p=>{p.line(3,9,8,4,hex('#ffffff'),2);p.line(8,4,13,9,hex('#ffffff'),2);p.line(3,14,8,9,hex('#7ad4ff'),2);p.line(8,9,13,14,hex('#7ad4ff'),2)},
 dodge:p=>{p.line(1,5,8,5,hex('#7ad4ff'));p.line(3,8,11,8,hex('#ffffff'),2);p.line(1,11,8,11,hex('#7ad4ff'));p.poly([[11,4],[15,8],[11,12]],hex('#ffffff'))},
 heavy:p=>{const s=mat('#c8d2e2','#ffffff','#7c889e');p.poly([[6,2],[10,2],[10,9],[8,12],[6,9]],s);p.shade();p.rect(4,1,8,2,hex('#f2c14e'));p.rect(7,0,2,1,hex('#5a3a2a'));for(const[a,b,c,d]of[[2,15,4,12],[14,15,12,12],[1,11,3,11],[15,11,13,11]])p.line(a,b,c,d,hex('#ffe27a'))},
 spc:p=>{p.poly(starPts(8,8,7.5,2.6,8),hex('#7ad4ff'));p.poly(starPts(8,8,4,1.6,4),hex('#ffffff'))},
 info:p=>{p.disc(8,8,7,hex('#5a4a8a'));p.rect(7,7,2,5,hex('#ffffff'));p.rect(7,4,2,2,hex('#ffffff'))},
 net:p=>{for(const cx of[4,12])for(let a=0;a<TAU;a+=.2)p.set(cx+Math.cos(a)*3,8+Math.sin(a)*3,hex('#7ad4ff'));p.line(7,8,9,8,hex('#ffffff'))},
 cloud:p=>{const w=hex('#e8f4ff');p.ell(8,10,6,3.5,w);p.disc(6,8,3,w);p.disc(10,7,4,w);p.set(9,4,hex('#ffffff'))},
 wing:p=>{p.poly([[2,14],[6,6],[12,1],[14,2],[11,8],[7,13]],mat('#e0f0ff','#ffffff','#8ab0d0'));p.shade();for(let i=0;i<4;i++)p.line(5+i*2,12-i*2,8+i*2,13-i*3,hex('#8ab0d0'))},
 gear:p=>{const s=mat('#9aa6ba','#e6eef8','#5e6880');for(let i=0;i<8;i++){const a=i*Math.PI/4;p.disc(8+Math.round(Math.cos(a)*6),8+Math.round(Math.sin(a)*6),1.5,s)}p.disc(8,8,5,s);p.shade();p.disc(8,8,2,0)},
};
function ICV(k){if(ICN[k])return ICN[k];const p=new PB(16,16),i=k.indexOf(':'),n=i<0?k:k.slice(0,i),a=i<0?null:k.slice(i+1);(IDEF[n]||IDEF.info)(p,a);p.outline(OUTL);const c=p.toCanvas();c.ax=c.ay=8;return ICN[k]=c}
function IC(k){return ICU[k]||(ICU[k]=ICV(k).toDataURL())}
/* tiny region illustrations for the world map and the loading card */
function sceneURL(i){i=ART(i);if(SCN[i])return SCN[i];const W=64,Hh=36,p=new PB(W,Hh),H=hex;
  const sky=[['#5fb0b4','#c8ecc8'],['#0c0a1c','#22204a'],['#3a1420','#f08a2c'],['#2e4e94','#d4ecf8'],['#0e0c1c','#2a2448'],['#1c080c','#b03a14']][i];
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)p.set(x,y,dith(x,y,y/Hh)?H(sky[1]):H(sky[0]));
  const fill=(f,c)=>{for(let x=0;x<W;x++){const top=Math.round(f(x));for(let y=top;y<Hh;y++)p.set(x,y,H(c))}};
  if(i===0){p.disc(52,8,4,H('#fff6d0'));fill(x=>24+Math.sin(x*.16)*2,'#3e8a70');for(const k of[6,19,33,47,59]){p.rect(k,17,2,13,H('#5e4632'));p.disc(k+1,14,6,H('#3e8a3c'));p.disc(k+2,12,3,H('#64b452'));p.set(k+3,11,H('#9ae07a'))}p.rect(0,30,W,2,H('#4faa3e'));p.rect(0,32,W,4,H('#7a5236'));p.rect(28,22,5,8,H('#9ad4f0'))}
  if(i===1){for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const dx=(x-32)/22,dy=(y-26)/18;if(dx*dx+dy*dy>1)p.set(x,y,H(((x+y)%7)?'#2e2a48':'#3a3660'))}for(const[x,y,h]of[[12,32,8],[50,31,7],[33,34,5],[22,30,4]]){p.poly([[x-2,y],[x+2,y],[x,y-h]],H('#3aa8c8'));p.set(x,y-h+2,H('#9af6ff'))}for(const x of[18,30,44])p.poly([[x-3,0],[x+3,0],[x,8]],H('#1c1a3c'))}
  if(i===2){fill(x=>30,'#34121a');for(const[x,w]of[[4,16],[24,14],[42,18]]){p.rect(x,18,w,14,H('#2a0e16'));p.poly([[x-2,18],[x+w+2,18],[x+w/2,9]],H('#2a0e16'));p.rect(x+3,22,3,3,H('#ffa030'));p.poly([[x+4,16],[x+8,16],[x+6,6]],H('#ff7a20'));p.poly([[x+5,16],[x+7,16],[x+6,10]],H('#ffd060'))}}
  if(i===3){p.poly([[0,32],[20,4],[40,32]],H('#5c86b8'));p.poly([[26,32],[46,8],[64,32]],H('#7aa4d0'));p.poly([[16,9],[20,4],[24,9],[21,8]],H('#ffffff'));p.poly([[42,13],[46,8],[50,13],[46,11]],H('#ffffff'));p.rect(0,30,W,6,H('#eef8ff'));for(let k=0;k<20;k++)p.set((k*29)%W,(k*13)%28,H('#ffffff'))}
  if(i===4){p.disc(52,7,4,H('#f4f0d8'));p.disc(54,6,3,H('#0e0c1c'));const c=H('#06050e');p.rect(18,14,28,22,c);p.rect(13,7,8,29,c);p.rect(43,7,8,29,c);for(const x of[13,16,19,43,46,49])p.rect(x,5,2,2,c);for(const x of[20,26,32,38,44])p.rect(x,12,3,2,c);for(const[x,y]of[[24,20],[38,20],[31,17],[16,12],[46,12]])p.rect(x,y,2,3,H('#ffd060'));p.rect(29,28,6,8,H('#2a1e10'));p.rect(0,34,W,2,H('#1c1832'))}
  if(i===5){p.poly([[4,36],[26,10],[38,10],[60,36]],H('#2a1014'));p.rect(26,9,12,2,H('#ff7a20'));for(let y=11;y<36;y++){p.set(31+Math.round(Math.sin(y*.4)*2),y,H(y%3?'#ff7a20':'#ffd060'));p.set(34+Math.round(Math.sin(y*.3+1)*3),y,H('#ff5a1a'))}p.poly([[42,9],[47,5],[52,8],[58,3],[55,9],[49,10]],H('#0a0406'));for(let k=0;k<10;k++)p.set((k*23)%W,(k*7)%20,H('#ff9a3c'))}
  return SCN[i]=p.toCanvas().toDataURL()}
function portraitURL(ch){const S=HSHEET[ch];if(!S)return faceImg(ch);const key=ch+'|'+(HKEY[ch]||'');if(PORT[key])return PORT[key];const f=S.meta.idle.s,sx=(f%S.cols)*S.fw,sy=(f/S.cols|0)*S.fh,c=mkCanvas(20,20),x=ctx2d(c);x.drawImage(S.cv,sx+S.ox-9,sy+S.oy-34,20,20,0,0,20,20);return PORT[key]=c.toDataURL()}
const SKIC={edge:'sword',crit:'eye',fin:'swordglow',vit:'heart',guard:'shield',wind:'potion',focus:'bolt',mast:'rune',awake:'flame'},BRIC={Power:'sword',Guard:'shield',Arcana:'rune'};

/* ---------- LEADERBOARD (Firestore collection 'board', one document per signed-in player) ----------
   Each client writes only its own document (enforced by firestore.rules); the boards are read with orderBy + limit.
   Weekly / monthly boards rank points earned in that period, stored under a per-period field name (w_2026_48, m_2026_11)
   so each board is a single-field query and needs no composite index. */
const BOARD={cat:'lvl',per:'g',rows:null,busy:false,loading:false,err:null,
  keys(){const d=new Date(),y=d.getUTCFullYear(),j=new Date(Date.UTC(y,0,1)),wk=Math.ceil((((d-j)/864e5)+j.getUTCDay()+1)/7);return{w:'w_'+y+'_'+String(wk).padStart(2,'0'),m:'m_'+y+'_'+String(d.getUTCMonth()+1).padStart(2,'0')}},
  tally(s){if(!s||s._tallied)return;s._tallied=1;const st=SAVE.stats,k=this.keys();st.play=(st.play||0)+Math.round((s.t||0)/60);const pts=(s.exp|0)+(s.kills|0)*2+(s.gold|0);const P=SAVE.lb||(SAVE.lb={});if(P.wk!==k.w){P.wk=k.w;P.wkPts=0}if(P.mo!==k.m){P.mo=k.m;P.moPts=0}P.wkPts+=pts;P.moPts+=pts;DQ.add('kill',s.kills|0);saveGame();this.publish()},
  doc(){const st=SAVE.stats,k=this.keys(),P=SAVE.lb||{},d={name:String((CLOUD.user&&CLOUD.user.displayName)||SAVE.set.gname||'Hunter').slice(0,24),ch:SAVE.char==='sya'?'sya':'sam',lvl:SAVE.lvl|0,boss:st.bosses|0,surv:st.survBest|0,pvpW:st.pvpW|0,pvpL:st.pvpL|0,pvp:1000+25*((st.pvpW|0)-(st.pvpL|0)),play:st.play|0,ach:Object.keys(SAVE.ach||{}).length,upd:Date.now(),wk:k.w,wkPts:P.wk===k.w?P.wkPts|0:0,mo:k.m,moPts:P.mo===k.m?P.moPts|0:0};
    /* administrators do not compete: their row carries no score and no period, so no board query returns it */
    if(this.staff()){for(const f of['lvl','boss','surv','pvpW','pvpL','pvp','play','ach','wkPts','moPts'])d[f]=0;d.wk='';d.mo=''}return d},
  staff(){try{return!!(window.RB&&RB.SHOP&&(RB.SHOP.admin||RB.SHOP.staff))}catch(e){return false}},
  own(id){try{return!!(window.RB&&RB.SHOP&&RB.SHOP.isOwner&&RB.SHOP.isOwner(id))}catch(e){return false}},
  async publish(){if(!CLOUD.user||!CLOUD.db||!CLOUD.m||this.busy)return;this.busy=true;try{const m=CLOUD.m;await m.setDoc(m.doc(CLOUD.db,'board',CLOUD.user.uid),Object.assign(this.doc(),{updatedAt:m.serverTimestamp()}),{merge:true})}catch(e){console.warn('[LB] publish',e)}this.busy=false},
  field(){return this.per==='w'?'wkPts':this.per==='m'?'moPts':this.cat},
  async fetch(){if(!CLOUD.db||!CLOUD.m||this.loading)return;this.loading=true;this.err=null;try{const m=CLOUD.m,k=this.keys(),col=m.collection(CLOUD.db,'board'),q=this.per==='w'?m.query(col,m.where('wk','==',k.w),m.orderBy('wkPts','desc'),m.limit(30)):this.per==='m'?m.query(col,m.where('mo','==',k.m),m.orderBy('moPts','desc'),m.limit(30)):m.query(col,m.orderBy(this.field(),'desc'),m.limit(30));const sn=await m.getDocs(q);this.rows=sn.docs.map(d=>Object.assign({id:d.id},d.data())).filter(r=>(r.lvl|0)>0&&!this.own(r.id))}catch(e){console.warn('[LB] fetch',e);this.err=CLOUD.why?CLOUD.why(e):String(e);this.rows=[]}this.loading=false;UI.refreshIf('board')},
  val(r){const f=this.field();if(this.per!=='g')return(r[f]|0)+' pts';switch(this.cat){case'play':{const m=r.play|0;return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'}case'pvp':return(r.pvp|0)+' ('+(r.pvpW|0)+'W/'+(r.pvpL|0)+'L)';case'surv':return'wave '+(r.surv|0);default:return String(r[this.cat]|0)}}};
/* ---------- DAILY QUEST: one deterministic quest per UTC day, tracked locally, reward once ---------- */
const DQ={key(){const d=new Date();return d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate()},
  get(){const k=this.key(),Q=SAVE.dq||(SAVE.dq={});if(Q.k!==k){let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))|0;const r=mulberry(h),i=Math.floor(r()*3),pr=Math.max(1,SAVE.prog|0);Q.k=k;Q.t=['kill','boss','wave'][i];Q.n=[18+pr*6,1+(pr>3?1:0),3+pr][i];Q.p=0;Q.done=0}return Q},
  add(k,n){const Q=this.get();if(Q.done||Q.t!==k)return;Q.p=k==='wave'?Math.max(Q.p,n):Math.min(Q.n,Q.p+n);if(Q.p>=Q.n){Q.done=1;const g=150+(SAVE.prog|0)*40;addGold(g);SAVE.potions++;if(typeof UI!=='undefined'&&UI.toast)UI.toast(t('dq.h'),t('dq.done',{g}));saveGame()}},
  html(){const Q=this.get();return`<div class="dq"><b>${t('dq.h')}</b> ${esc(t('dq.'+Q.t,{n:Q.n}))}<span>${Q.done?'✓':t('dq.prog',{a:Math.min(Q.p,Q.n),b:Q.n})}</span></div>`}};
const ACHIC={rush:'bossskull',surv10:'shield',first:'skull',combo20:'combo',combo50:'combo',chest10:'chest',secret3:'key',secret6:'scroll',legend:'swordleg',lvl5:'star',lvl10:'crown',rich:'coin',parry:'shield',nohit:'heart',both:'cross',coop:'twin',b1:'bossskull',b2:'bossskull',b3:'bossskull',b4:'bossskull',b5:'bossskull',b6:'dragon'};
const TBI={atk:'sword',jump:'jump',heavy:'heavy',dodge:'dodge',spc:'spc',ult:'ult',potion:'potion'};
const img=(k,cls)=>`<img class="${cls||'pi'}" src="${IC(k)}" alt="">`,tile=(k,cls)=>`<span class="ic ${cls||''}">${img(k)}</span>`;
const hd=(k,title,right)=>`<div class="bar"><h2 class="h2i">${img(k,'hi')}${esc(title)}</h2>${right||''}</div>`;
/* ---- canvas-side HUD pieces ---- */
function drawBossBar(c,b,VW,VH){const w=Math.min(210,VW-110),x=(VW-w)>>1,y=VH-12,nm=NM.enemy(b.type);
  c.fillStyle='rgba(10,6,20,.62)';c.fillRect(x-18,y-14,w+30,24);c.drawImage(ICV('bossskull'),x-18,y-15);txt(c,nm,x+2,y-9,'#f0e3c2',1,0);
  if(b.c.dragon){const ph=b.ph||1,np=b.c.phases||3;txt(c,t('c.phase'),x+w-20-np*8-txtW(t('c.phase')),y-9,'#a898b8',1,0);for(let i=0;i<np;i++){const px=x+w-22+i*8,on=i<ph;c.fillStyle='#1a1224';c.fillRect(px-1,y-10,7,7);c.fillStyle=on?(i===2?'#ff5a4a':'#ffe27a'):'#3a2a3a';c.fillRect(px,y-9,5,5)}}
  c.fillStyle='#1a1224';c.fillRect(x-2,y-2,w+4,8);c.fillStyle='#f2b63d';c.fillRect(x-1,y-1,w+2,6);c.fillStyle='#3a1a24';c.fillRect(x,y,w,4);
  const f=clamp(b.hp/b.maxHp,0,1);b._lag=b._lag==null?f:Math.max(f,b._lag-.004);c.fillStyle='#ffe27a';c.fillRect(x,y,Math.ceil(w*b._lag),4);c.fillStyle='#c8322b';const hw=Math.ceil(w*f);c.fillRect(x,y,hw,4);c.fillStyle='#ff7a6a';c.fillRect(x,y,hw,1);
  if(b.c.dragon)for(const k of(b.c.phases===4?[.25,.5,.75]:[.33,.66])){c.fillStyle='#1a1224';c.fillRect(x+Math.round(w*k),y,1,4)}
  if(b.stagMax){c.fillStyle='#1a1224';c.fillRect(x,y+5,w,2);c.fillStyle=b.st==='stun'?'#ffffff':'#ffe27a';c.fillRect(x,y+5,Math.ceil(w*clamp(b.stag/b.stagMax,0,1)),1)}}
function drawCine(c,B,VW,VH){const D=ENEMY[B.ek].dragon?230:170,tt=B.t,k=clamp(Math.min(tt/16,(D-tt)/20),0,1),bh=Math.round(VH*.14*k);c.fillStyle='#000';c.fillRect(0,0,VW,bh);c.fillRect(0,VH-bh,VW,bh);
  if(tt<26)return;const a=clamp(Math.min((tt-26)/12,(D-tt)/20),0,1);if(a<=0)return;c.globalAlpha=a;
  const nm=NM.enemy(B.ek),m=nm.match(/^([^,]+?)(?:,\s*|\s+the\s+)(.+)$/i),main=m?m[1]:nm,epi=m?m[2]:'',y0=bh+8,w=Math.min(VW,(tt-26)*16);
  c.fillStyle='rgba(110,8,20,.78)';c.fillRect(0,y0,w,36);c.fillStyle='#f2b63d';c.fillRect(0,y0,w,1);c.fillRect(0,y0+35,w,1);c.drawImage(ICV(ENEMY[B.ek].dragon?'dragon':'bossskull'),8,y0+10);
  const sc=txtW(main,3)>VW-48?2:3;txt(c,main,30,y0+5,'#ffffff',sc,0,'#3a0610');if(epi)txt(c,epi,30,y0+8+sc*5,'#ffe27a',1,0);
  txt(c,t('c.boss'),VW-8,y0+40,'#ff6a5a',1,2);const d=NM.bossD(B.ek);if(bh>=9&&d)txt(c,d,VW/2,VH-bh+((bh-5)>>1),'#c8b8d8',txtW(d)>VW-8?1:1,1);c.globalAlpha=1}
/* ---- low health watcher ---- */
function hpWatch(){if(G.state!=='play'||!G.players.length)return;G.players.forEach((p,i)=>{if(NET.on&&i!==NET.me)return;const lo=p.alive&&p.hp<p.s.maxHp*.25;if(lo&&!p._lo&&G.time-(p._loT||-9999)>600){UI.note('lowhp',{t:t('n.low'),s:t('n.low.s')});p._loT=G.time}p._lo=lo})}
/* ---- notification system 2.0 ---- */
const NOTEK={level:{c:'#ffe27a',ic:'crown',burst:1,dur:2600},skill:{c:'#7ad4ff',ic:'rune',snd:'note',dur:2400},item:{c:'#f2b63d',ic:'chest',dur:2400},legend:{c:'#c58cff',ic:'swordleg',burst:1,dur:3000},
  ach:{c:'#ffd060',ic:'trophy',snd:'note',burst:1,dur:2800},boss:{c:'#ff5a4a',ic:'bossskull',burst:1,dur:3000},lowhp:{c:'#ff4a5a',ic:'heart',snd:'lowhp',dur:1900},potion:{c:'#ff8a9a',ic:'potion',dur:1500},gold:{c:'#ffd060',ic:'coin',dur:1300},info:{c:'#a898b8',ic:'info',snd:'note',dur:2600}};
const usfx=n=>{try{(NET.orig&&NET.orig.sfx||AU.sfx).call(AU,n)}catch(e){}};
Object.assign(UI,{
  note(kind,o){const T=$('#toasts'),K=NOTEK[kind]||NOTEK.info;if(!T)return;
    if(kind==='gold'){const ex=T.querySelector('.note.k-gold:not(.out)');if(ex){ex._v+=o.v||0;ex.querySelector('b').textContent=t('n.gold',{n:ex._v});clearTimeout(ex._tm);ex._tm=setTimeout(()=>this.noteOut(ex),K.dur);ex.classList.remove('bump');void ex.offsetWidth;ex.classList.add('bump');return}}
    const live=()=>T.querySelectorAll('.note:not(.out)');while(live().length>=3)this.noteOut(live()[0],1);
    const d=document.createElement('div');d.className='note k-'+kind+(K.burst?' burst':'');d.style.setProperty('--nc',K.c);d.setAttribute('role','status');
    d.innerHTML=`<img src="${IC(o.ic||K.ic)}" alt=""><div><b>${esc(o.t)}</b>${o.s?`<span>${esc(o.s)}</span>`:''}</div>`;d._v=o.v||0;T.appendChild(d);if(K.snd)usfx(K.snd);d._tm=setTimeout(()=>this.noteOut(d),o.dur||K.dur)},
  noteOut(d,fast){if(!d||d.classList.contains('out'))return;clearTimeout(d._tm);if(fast){d.remove();return}d.classList.add('out');setTimeout(()=>d.remove(),280)},
  toast(a,b){this.note('info',{t:tx(a),s:tx(b),ic:/cloud/i.test(a)?'cloud':/multi|hotspot|connect|room|server/i.test(a)?'net':'info'})},
  goldNote(v){this.note('gold',{t:t('n.gold',{n:v}),v})},
  applyStatic(){const r=$('#rotate');if(r){r.setAttribute('aria-label',t('rot.t'));r.querySelector('h2').textContent=t('rot.t');r.querySelector('p').textContent=t('rot.p');$('#portOK').textContent=t('rot.b')}
    const sc=$('#scan p');if(sc)sc.textContent=t('scan.p');const sx=$('#scanX');if(sx)sx.textContent=t('cancel');const rh=$('#touch .rot');if(rh)rh.textContent=t('rot.hint');this.touchLabels()},
  touchLabels(){for(const el of TCH.querySelectorAll('.tb')){const s=el.querySelector('s'),l=t('tb.'+el.dataset.b);if(s)s.textContent=l;el.setAttribute('aria-label',l)}},
  rerender(){const pn=UIE.querySelector('.panel'),st=pn?pn.scrollTop:0,ut=UIE.scrollTop;this.show(this.cur,this.arg);const p2=UIE.querySelector('.panel');if(p2)p2.scrollTop=st;UIE.scrollTop=ut},
});
Object.assign(UIX,{
  lang(x){setLang(x);SAVE.set.lang=LANG;saveGame();this.applyStatic();this.rerender();this.note('info',{t:t('n.lang'),s:t('n.lang.s'),ic:'flag_'+LANG})},
  skinfo(x){this.skSel=x;this.rerender()},
  skill(x){if(SAVE.sp>0&&sk(x)<3){SAVE.sp--;SAVE.skills[x]=sk(x)+1;AU.sfx('buy');saveGame();this.skSel=x;this.note('skill',{t:t('n.skill'),s:t('n.rank',{s:NM.skill(x),r:sk(x)}),ic:SKIC[x]})}this.rerender()},
  edit(){this.edit=true;UIE.className='on s-edit';UIE.innerHTML=`<div class="editbar"><span>${t('edit.hint')}</span><button data-a="editreset">${t('reset')}</button><button class="pri" data-a="editdone">${t('done')}</button></div>`;this.layoutTouch();this.touchVis()},
  reset(x){if(x==='yes'){resetSave();this.toast('Save erased','A fresh journey begins');this.show('settings')}else{const b=UIE.querySelector('[data-a="reset"]');if(b)b.outerHTML=`<button class="danger" data-a="reset:yes">${t('erase2')}</button>`}},
});
/* ---- localized screens ---- */
Object.assign(UI.S,{
  load(i){const st=i!=null;clearInterval(this.tipIv);this.tipIv=setInterval(()=>{const e=$('.load .tip');if(!e||this.cur!=='load'){clearInterval(this.tipIv);return}e.classList.remove('in');void e.offsetWidth;e.textContent=NM.tip();e.classList.add('in')},3200);
    return`<div class="load cine"><div class="logo small"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">DRAGON SLAYER</div></div>${st?`<h2>${esc(NM.stage(i))}</h2><p class="line">${esc(NM.line(i))}</p>`:`<h2>${t('load.def')}</h2>`}<div id="lbar"><i></i><b>0%</b></div><p class="tip in">${esc(NM.tip())}</p></div>`},
  title(){const nm=CLOUD.user?esc(CLOUD.name()):t('guest'),o=LANG==='id'?'en':'id';return`<div class="title t2"><button class="langchip" data-a="lang:${o}" aria-label="${t('lang.h')}">${img('flag_'+LANG,'fl')}${LANG.toUpperCase()}</button><button class="lbchip" data-a="go:board">${img('trophy','fl')}${t('lb.btn')}</button>
    <div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">DRAGON SLAYER</div></div>
    <nav class="tmenu"><button class="pri" data-a="play">${img('sword')}<span>${t('menu.play')}</span></button><button data-a="mp">${img('net')}<span>${t('menu.mp')}</span></button><button data-a="go:chars">${img('crown')}<span>${t('menu.chars')}</span></button><button data-a="acct">${img('armor')}<span>${t('menu.account',{n:nm})}</span></button><button data-a="go:settings">${img('gear')}<span>${t('menu.settings')}</span></button><button data-a="go:credits">${img('scroll')}<span>${t('menu.credits')}</span></button></nav>
    <p class="by">${t('created')}</p><p class="dev">${t('developer')} ${DEVN}</p>${CLOUD.chip()}</div>`},
  chars(){const nm=['power','guard','speed','crit'],si=['sword','shield','wing','eye'];let h=`<div class="panel wide">${hd('crown',t('chars.title'))}<div class="cards">`;
    for(const ch of['sam','sya']){const H=HERO[ch],on=SAVE.char===ch;
      h+=`<div class="card hero ${on?'on':''}" style="--c:${H.col}"><div class="pvw"><img class="art" src="${HDART[ch]}" alt="${H.name}"><canvas data-pv="${ch}" width="64" height="56"></canvas></div><div class="ci"><h3>${H.name}</h3><p>${esc(t('hero.'+ch+'.tag'))}</p><div class="stats">${H.stats.map((v,i)=>`<label>${img(si[i],'si')}<em>${t('stat.'+nm[i])}</em><span><i style="width:${v*10}%"></i></span><b>${v}</b></label>`).join('')}</div><p class="sk">${t('special')}: ${esc(t('hero.'+ch+'.sp'))}<br>${t('ultimate')}: ${esc(t('hero.'+ch+'.ult'))}</p><button data-a="sel:${ch}" ${on?'disabled':''}>${on?t('selected'):t('select',{n:H.name})}</button></div></div>`}
    return h+`</div><div class="row"><button class="seg ${G.coop?'':'on'}" data-a="mode:1">${t('mode.1')}</button><button class="seg ${G.coop?'on':''}" data-a="mode:2">${t('mode.2')}</button></div>${G.coop?`<p class="hint">${t('coop.hint')}</p>`:''}<div class="row end"><button data-a="back">${t('back')}</button><button class="pri" data-a="play">${t('continue')}</button></div></div>`},
  /* MODE HUB: one card per game mode; the story card opens the stage list (stages screen) */
  map(){const res=`<p class="res"><b class="g">${img('coin','ri')}${SAVE.gold}</b><b>${t('level',{n:SAVE.lvl})}</b><b class="p">${img('potion','ri')}${SAVE.potions}</b></p>`,dn=t('diff.'+(SAVE.set.diff|0)),rb=SAVE.stats.rushBest;
    const cards=[
      {ic:'sword',img:sceneURL(Math.min(6,Math.max(0,(SAVE.prog|0)-1))),nm:t('mode.story'),d:t('mode.story.d'),df:dn,sub:t('mode.story.s',{n:Math.min(7,SAVE.prog|0)}),rw:t('mode.story.r'),a:'go:stages',lv:t('mode.lv',{n:1})},
      {ic:'flame',img:sceneURL(7),nm:NM.stage(7),d:t('surv.d'),df:dn,lock:SAVE.prog<2,req:t('surv.lock'),sub:SAVE.stats.survBest?t('surv.bestn',{n:SAVE.stats.survBest}):'',rw:t('mode.surv.r'),a:'stage:7',lv:t('mode.lv',{n:3})},
      {ic:'rune',img:sceneURL(8),nm:NM.stage(8),d:t('rush.d'),df:dn,lock:!SAVE.best[6],req:t('rush.lock'),sub:rb?t('rush.bestn',{m:Math.floor(rb/60),s:String(rb%60).padStart(2,'0')}):'',rw:t('mode.rush.r'),a:'stage:8',lv:t('mode.lv',{n:12})},
      {ic:'net',img:sceneURL(9),nm:NM.stage(9),d:t('duel.d'),df:t('mode.pvp'),lock:!(G.coop||NET.on&&NET.role==='host'),req:t('duel.lock'),sub:(SAVE.stats.pvpW||SAVE.stats.pvpL)?`${SAVE.stats.pvpW|0}W / ${SAVE.stats.pvpL|0}L`:'',rw:t('mode.duel.r'),a:'stage:9',lv:t('mode.lv',{n:5})},
      {ic:'chest',img:sceneURL(4),nm:t('mode.hard'),d:t('hardcore.d'),df:t('mode.hard.df'),sub:t('hardcore',{v:t(SAVE.set.hardcore?'on':'off')}),rw:t('mode.hard.r'),a:'tog:hardcore',btn:t(SAVE.set.hardcore?'off':'on'),lv:t('mode.lv',{n:8})}];
    let h=`<div class="panel wide hub">${hd('scroll',t('map.title'),res)}<ol class="modes">`;
    for(const c of cards)h+=`<li class="mc ${c.lock?'lk':''}"><div class="mimg"><img src="${c.img}" alt="">${c.lock?img('lock','lki'):''}<span class="mdf">${esc(c.df)}</span></div><div class="mtx"><b>${img(c.ic)}${esc(c.nm)}</b><p>${esc(c.d)}</p><small class="${c.lock?'req':''}">${esc(c.lock?c.req:(c.sub||c.lv))}</small><small class="rw">${esc(c.rw)}</small></div><button class="${c.lock?'':'pri'}" data-a="${c.a}" ${c.lock?'disabled':''}>${c.lock?t('locked'):esc(c.btn||t('mode.enter'))}</button></li>`;
    h+=`</ol>${DQ.html()}`;
    const sp=SAVE.sp?' ('+SAVE.sp+')':'';h+=`<div class="row"><button data-a="go:board">${img('trophy','bi')}${t('lb.btn')}</button><button data-a="go:inv">${img('chest','bi')}${t('inv.title')}</button><button data-a="go:skills">${img('rune','bi')}${t('skills.btn')}${sp}</button>`;
    h+=NET.on?`<button data-a="netroom">${img('net','bi')}${t('back.room')}</button>`:`<button data-a="go:ach">${img('trophy','bi')}${t('ach.btn')}</button><button data-a="go:chars">${img('crown','bi')}${t('hero.btn',{n:HERO[SAVE.char].name+(G.coop?' + SYA':'')})}</button><button data-a="go:title">${t('title.btn')}</button>`;
    return h+'</div></div>'},
  /* STAGE LIST: the story chapters */
  stages(){let h=`<div class="panel wide">${hd('sword',t('mode.story'),`<p class="res"><b class="g">${img('coin','ri')}${SAVE.gold}</b><b>${t('level',{n:SAVE.lvl})}</b><b class="p">${img('potion','ri')}${SAVE.potions}</b></p>`)}<ol class="stages2">`;
    STAGES.forEach((s,i)=>{if(s.mode)return;const lock=i+1>SAVE.prog&&!(window.RB&&RB.admAll&&RB.admAll());h+=`<li><button class="stg ${lock?'lk':''}" data-a="stage:${i}" ${lock?'disabled':''}><span class="sc"><img src="${sceneURL(i)}" alt="">${lock?img('lock','lki'):''}<b>${i+1}</b>${SAVE.best[i]?`<i class="gr g${SAVE.best[i]}">${SAVE.best[i]}</i>`:''}</span><span class="nm">${esc(NM.stage(i))}</span><span class="bs">${lock?t('locked'):esc(NM.enemy(s.boss))}</span></button></li>`});
    return h+`</ol><div class="row"><button data-a="back">${t('back')}</button></div></div>`},
  inv(){const who=this.who||(this.who=SAVE.char),eq=SAVE.eq[who],row=(type,id,it)=>{const own=(type==='sword'?SAVE.swords:SAVE.armors).includes(id),on=eq[type]===id,lv=SAVE.upg[id]||0;let act;
      if(own){act=on?`<span class="tag">${t('equipped')}</span>`:`<button data-a="equip:${type}:${id}">${t('equip')}</button>`;if(type==='sword'&&lv<5)act+=`<button data-a="upg:${id}" ${SAVE.gold<upgCost(id)?'disabled':''}>${t('forge',{c:upgCost(id)})}</button>`}
      else if(it.leg)act=`<span class="tag dim">${t('notfound')}</span>`;else act=`<button data-a="buy:${type}:${id}" ${SAVE.gold<it.cost?'disabled':''}>${t('buy',{c:it.cost})}</button>`;
      const n=type==='sword'?NM.sword(id):NM.armor(id),d=type==='sword'?NM.swordD(id):NM.armorD(id);
      return`<li class="${on?'on':''} ${it.leg?'leg':''}">${tile((type==='sword'?'sword:':'armor:')+id,(it.leg?'leg ':'')+(!own&&it.leg?'off':''))}<div class="tx"><b>${esc(n)}${lv?' +'+lv:''}</b><small>${type==='sword'?t('atk',{n:it.atk+lv*2}):t('def',{n:it.def})}. ${esc(d)}</small></div><div class="acts">${act}</div></li>`};
    const s=calcStats(who);return`<div class="panel wide">${hd('chest',t('inv.title'),`<p class="res"><b class="g">${img('coin','ri')}${SAVE.gold}</b></p>`)}<div class="row"><button class="seg ${who==='sam'?'on':''}" data-a="who:sam">SAM</button><button class="seg ${who==='sya'?'on':''}" data-a="who:sya">SYA</button><span class="sum">${t('sum',{hp:s.maxHp,a:Math.round(s.atk),d:Math.round(s.def),c:Math.round(s.crit*100)})}</span></div>
      <div class="cols"><section><h3>${img('sword','hi3')}${t('swords')}</h3><ul class="items">${Object.keys(SWORDS).map(k=>row('sword',k,SWORDS[k])).join('')}</ul></section><section><h3>${img('armor','hi3')}${t('armor')}</h3><ul class="items">${Object.keys(ARMORS).map(k=>row('armor',k,ARMORS[k])).join('')}</ul><h3>${img('potion','hi3')}${t('potion.h')}</h3><ul class="items"><li>${tile('potion')}<div class="tx"><b>${t('potion.n',{n:SAVE.potions})}</b><small>${t('potion.d')}</small></div><div class="acts"><button data-a="pot" ${SAVE.gold<40?'disabled':''}>${t('buy',{c:40})}</button></div></li></ul></section></div><div class="row end"><button data-a="back">${t('back')}</button></div></div>`},
  skills(){const sel=this.skSel||'edge',S=SKILLS.find(s=>s.id===sel)||SKILLS[0],r=sk(S.id);let h=`<div class="panel wide">${hd('rune',t('skills.title'),`<p class="res"><b>${SAVE.sp===1?t('sp1'):t('sp',{n:SAVE.sp})}</b></p>`)}<div class="tree">`;
    for(const b of['Power','Guard','Arcana']){h+=`<section class="br"><h3>${img(BRIC[b],'hi3')}${t('br.'+b)}</h3>`;SKILLS.filter(s=>s.b===b).forEach((s,i)=>{const n=sk(s.id);h+=`${i?`<i class="link ${n?'on':''}"></i>`:''}<button class="node ${n?'got':''} ${n>=3?'max':''} ${s.id===sel?'sel':''}" data-a="skinfo:${s.id}" title="${esc(NM.skillD(s.id))}">${tile(SKIC[s.id],n?'':'off')}<span class="nt"><b>${esc(NM.skill(s.id))}</b><span class="pips">${[0,1,2].map(k=>`<i class="${n>k?'on':''}"></i>`).join('')}</span></span></button>`});h+='</section>'}
    return h+`</div><div class="skdet">${tile(SKIC[S.id],'lg '+(r?'':'off'))}<div class="tx"><b>${esc(NM.skill(S.id))}</b><small>${t('rank',{r})}</small><p>${esc(NM.skillD(S.id))}</p></div><button class="pri" data-a="skill:${S.id}" ${SAVE.sp<1||r>=3?'disabled':''}>${r>=3?t('max'):t('learn')}</button></div><p class="hint">${t('skills.hint')}</p><div class="row end"><button data-a="back">${t('back')}</button></div></div>`},
  settings(){const s=SAVE.set,sl=(k,l,mn,mx,st)=>`<label class="sl">${l}<input type="range" data-s="${k}" min="${mn}" max="${mx}" step="${st}" value="${s[k]}"></label>`,ov=v=>t(v?'on':'off');
    return`<div class="panel">${hd('gear',t('settings.title'))}<h3>${t('lang.h')}</h3><div class="row langs"><button class="seg ${LANG==='id'?'on':''}" data-a="lang:id">${img('flag_id','fl')}Bahasa Indonesia</button><button class="seg ${LANG==='en'?'on':''}" data-a="lang:en">${img('flag_en','fl')}English</button></div>
      ${sl('mus',t('music'),0,1,.05)}${sl('sfx',t('sfx'),0,1,.05)}<div class="row"><span class="lb">${t('gfx')}</span>${[0,1,2,3].map(i=>`<button class="seg ${s.q===i?'on':''}" data-a="q:${i}">${t('q'+i)}</button>`).join('')}</div><p class="hint">${t('gfx.hint')}</p>
      <h3>${t('diff.h')}</h3><div class="row"><span class="lb">${t('diff.lb')}</span>${DIFF.map((d,i)=>`<button class="seg ${(s.diff|0)===i?'on':''}" data-a="diff:${i}" ${G.lvl&&G.state==='pause'?'disabled':''}>${t('diff.'+i)}</button>`).join('')}</div><p class="hint">${t('diff.'+(s.diff|0)+'.d')}</p>
      <div class="row"><button class="seg ${s.shake?'on':''}" data-a="tog:shake">${t('shake',{v:ov(s.shake)})}</button><button class="seg ${s.num?'on':''}" data-a="tog:num">${t('nums',{v:ov(s.num)})}</button></div>
      <h3>${t('touch')}</h3>${sl('tOp',t('opacity'),.15,1,.05)}${sl('tSz',t('size'),.7,1.4,.05)}${sl('jSens',t('joy'),.6,1.6,.05)}<div class="row"><button class="seg ${s.hardcore?'on':''}" data-a="tog:hardcore" ${G.lvl&&G.state==='pause'?'disabled':''}>${t('hardcore',{v:ov(s.hardcore)})}</button></div><p class="hint">${t('hardcore.d')}</p><div class="row"><button class="seg ${s.autoRot!==0?'on':''}" data-a="tog:autoRot">${t('autorot',{v:ov(s.autoRot!==0)})}</button></div><div class="row"><button class="seg ${s.autoFS?'on':''}" data-a="tog:autoFS">${t('autofs',{v:ov(s.autoFS)})}</button></div><div class="row"><button data-a="edit">${t('move')}</button><button data-a="full">${t('full')}</button></div>
      <h3>${t('keyboard')}</h3><p class="hint">${t('keys')}</p><div class="row end">${G.state==='pause'?'':`<button class="danger" data-a="reset">${t('erase')}</button>`}<button class="pri" data-a="back">${t('back')}</button></div>${saveOK?'':`<p class="hint">${t('nostore')}</p>`}</div>`},
  credits(){return`<div class="credits"><div class="roll" style="max-height:calc(70 * var(--vh,1vh));overflow-y:auto;touch-action:pan-y;padding-top:24px"><div class="duo"><img src="${HDART.sam}" alt="SAM"><img src="${HDART.sya}" alt="SYA"></div><div class="logo"><div class="l1">SAM <em>&amp;</em> SYA</div><div class="l2">DRAGON SLAYER</div></div><h3>${t('developer')}</h3><p class="big">${DEVN}</p><h3>SPECIAL THANKS — DEVELOPMENT TEAM</h3><p style="max-width:46ch;margin:4px 0">Kiara Azella P<br>Octa Shafira<br>Dwi Rizky Aditya Pradipta Darma<br>Tio Idawanto<br>Amel<br>Bayu</p><p class="hint" style="max-width:52ch">${LANG==='id'?'DRAGON-SLAYER bukan hanya tentang sebuah perjalanan dalam dunia fantasi. Game ini dibangun melalui proses belajar, kerja keras, ide, dan bantuan dari orang-orang yang ikut percaya pada proyek ini.<br><br>Setiap kontribusi, sekecil apa pun, menjadi bagian dari perjalanan DRAGON-SLAYER.<br><br>Terima kasih telah menjadi bagian dari perjalanan ini.':'DRAGON-SLAYER is not only about a journey through a fantasy world. This game was built through learning, hard work, ideas and the help of people who believed in this project.<br><br>Every contribution, however small, has become part of the journey of DRAGON-SLAYER.<br><br>Thank you for being part of this journey.'}</p><h3>${t('createdby')}</h3><p class="big">SAM</p><p class="hint">${t('credits.p')}</p></div><button class="pri" data-a="back">${t('back')}</button></div>`},
  ach(){return`<div class="panel wide">${hd('trophy',t('ach.title'),`<p class="res"><b>${t('of',{a:Object.keys(SAVE.ach).length,b:ACH.length})}</b></p>`)}<ul class="ach">${ACH.map(a=>{const on=SAVE.ach[a[0]];return`<li class="${on?'on':''}">${tile(ACHIC[a[0]]||'trophy',on?'':'off')}<div><b>${esc(NM.ach(a[0]))}</b><small>${esc(NM.achD(a[0]))}</small></div></li>`}).join('')}</ul><div class="row end"><button class="pri" data-a="back">${t('back')}</button></div></div>`},
  pause(){const n=NET.on,g=n&&NET.role==='guest',sp=SAVE.sp?' ('+SAVE.sp+')':'';return`<div class="panel narrow"><h2>${t('pause.title')}</h2>${n?`<p class="hint">${t('pause.net')}</p>`:''}<nav class="menu"><button class="pri" data-a="resume">${t('resume')}</button>
    ${n?'':`<button data-a="go:inv">${img('chest','bi')}${t('inv.short')}</button><button data-a="go:skills">${img('rune','bi')}${t('skills.btn')}${sp}</button>`}<button data-a="go:settings">${img('gear','bi')}${t('settings.title')}</button><button data-a="full">${t('full')}</button>
    ${g?'':`<button data-a="retry">${t('restart')}</button><button data-a="quit">${t('leave')}</button>`}${n?`<button class="danger" data-a="netleave">${t('leaveroom')}</button>`:''}</nav></div>`},
  over(){const g=NET.on&&NET.role==='guest';if(MODE(G.lvl.i)==='survival'&&!g)return`<div class="panel narrow over"><h2>${t('surv.over')}</h2><dl><dt>${t('surv.wave')}</dt><dd>${G.wave|0}</dd><dt>${t('surv.best')}</dt><dd>${SAVE.stats.survBest|0}</dd><dt>${t('win.kills')}</dt><dd>${G.stats.kills}</dd><dt>${t('win.gold')}</dt><dd>${G.stats.gold}</dd></dl><nav class="menu"><button class="pri" data-a="stage:${G.lvl.i}">${t('retry.mode')}</button><button data-a="quit">${t('leave')}</button></nav></div>`;
    if(MODE(G.lvl.i)==='rush'&&!g)return`<div class="panel narrow over"><h2>${t('over.title')}</h2><p>${esc(t('rush.over',{n:G.rushN|0}))}</p><nav class="menu"><button class="pri" data-a="stage:${G.lvl.i}">${t('retry.mode')}</button><button data-a="quit">${t('leave')}</button></nav></div>`;
    return`<div class="panel narrow over"><h2>${t('over.title')}</h2><p>${esc(t('over.line',{s:NM.stage(G.lvl.i)}))}</p><nav class="menu"><button class="pri" data-a="retry">${g?t('askretry'):t('retry')}</button>${g?`<button class="danger" data-a="netleave">${t('leaveroom')}</button>`:`<button data-a="quit">${t('leave')}</button>`}</nav></div>`},
  win(r){const m=Math.floor(r.sec/60),s=String(r.sec%60).padStart(2,'0'),g=NET.on&&NET.role==='guest';return`<div class="panel narrow win"><h2>${t('win.title')}</h2><div class="grade g${r.grade}">${r.grade}</div><dl><dt>${t('win.time')}</dt><dd>${m}:${s}</dd><dt>${t('win.combo')}</dt><dd>${t('win.hits',{n:r.s.combo})}</dd><dt>${t('win.dmg')}</dt><dd>${r.s.dmg}</dd><dt>${t('win.kills')}</dt><dd>${r.s.kills}</dd><dt>${t('win.gold')}</dt><dd>${r.s.gold}</dd><dt>${t('win.bonus')}</dt><dd>+${r.bonus}</dd></dl>
    ${g?`<p class="hint">${t('win.wait')}</p><nav class="menu"><button class="danger" data-a="netleave">${t('leaveroom')}</button></nav>`:`<nav class="menu">${r.i<5?`<button class="pri" data-a="next:${r.i+1}">${t('next')}</button>`:MODE(r.i)?`<button class="pri" data-a="stage:${r.i}">${t('retry.mode')}</button>`:''}<button data-a="quit">${NET.on?t('stagesel'):t('worldmap')}</button></nav>`}</div>`},
  board(){const cats=[['lvl','lb.lvl'],['boss','lb.boss'],['surv','lb.surv'],['pvp','lb.pvp'],['play','lb.play'],['ach','lb.ach']],pers=[['g','lb.global'],['w','lb.week'],['m','lb.month']],me=CLOUD.user&&CLOUD.user.uid;
    let h=`<div class="panel wide">${hd('trophy',t('lb.title'),'')}`;if(!CLOUD.user)h+=`<p class="hint">${t('lb.off')}</p>`;
    h+=`<div class="row">${pers.map(([k,l])=>`<button class="seg ${BOARD.per===k?'on':''}" data-a="lbper:${k}">${t(l)}</button>`).join('')}</div>`;if(BOARD.per==='g')h+=`<div class="row">${cats.map(([k,l])=>`<button class="seg ${BOARD.cat===k?'on':''}" data-a="lbcat:${k}">${t(l)}</button>`).join('')}</div>`;
    if(!BOARD.rows||BOARD.loading){if(CLOUD.db&&!BOARD.loading)BOARD.fetch();h+=CLOUD.db?`<p class="hint">${t('lb.loading')}</p>`:''}else if(BOARD.err)h+=`<p class="hint">${esc(BOARD.err)}</p>`;else if(!BOARD.rows.length)h+=`<p class="hint">${t('lb.empty')}</p>`;
    else h+=`<ol class="lb">${BOARD.rows.map((r,i)=>`<li class="${r.id===me?'me':''}"><b>${i+1}</b><img class="sb-port" src="${portraitURL(r.ch==='sya'?'sya':'sam')}" alt=""><span>${esc(r.name||'?')}${r.id===me?` <small>(${t('lb.you')})</small>`:''}</span><i>${esc(BOARD.val(r))}</i></li>`).join('')}</ol>`;
    return h+`<div class="row"><button data-a="back">${t('back')}</button></div></div>`},
  duel(r){const g=NET.on&&NET.role==='guest';return`<div class="panel narrow win"><h2>${esc(t('duel.win',{n:HERO[r.ch].name}))}</h2><div class="grade gS">${t('duel.score',{a:r.s[0],b:r.s[1]})}</div><p>${t('lb.pvp')}: ${SAVE.stats.pvpW|0}W / ${SAVE.stats.pvpL|0}L</p><nav class="menu">${g?`<p class="hint">${t('win.wait')}</p><button class="danger" data-a="netleave">${t('leaveroom')}</button>`:`<button class="pri" data-a="stage:${r.i}">${t('duel.rematch')}</button><button data-a="quit">${NET.on?t('stagesel'):t('worldmap')}</button>`}</nav></div>`},
  ending(r){const g=NET.on&&NET.role==='guest';return`<div class="panel narrow win"><h2>${t('end.title')}</h2><div class="grade g${r.grade}">${r.grade}</div><p>${t('end.p')}</p><p class="big">SAM &amp; SYA</p><p class="by">${t('created')}</p><p class="dev">${t('developer')} ${DEVN}</p><nav class="menu">${g?`<button class="danger" data-a="netleave">${t('leaveroom')}</button>`:`<button class="pri" data-a="quit">${NET.on?t('stagesel'):t('worldmap')}</button>`}</nav></div>`},
  mp(){const url=NET.serverLabel();return`<div class="panel wide">${hd('net',t('mp.title'))}<p class="hint">${t('mp.hint')}</p>
    <div class="mpg"><section class="mpc"><h3>${t('local.h')}</h3><p>${t('local.p')}</p><button class="pri" data-a="lhost">${t('host')}</button><button data-a="ljoin">${t('join')}</button></section>
    <section class="mpc"><h3>${t('online.h')}</h3><p>${t('online.p')}</p><button class="pri" data-a="ohost">${t('create')}</button><button data-a="go:ojoin">${t('joincode')}</button></section>
    <section class="mpc"><h3>${t('same.h')}</h3><p>${t('same.p')}</p><button data-a="couch">${t('mode.2')}</button></section></div>
    <details class="srv"><summary>${t('srv.sum')}</summary><p class="hint">${t('srv.p',{u:'<b>'+esc(url||t('notset'))+'</b>'})}</p>
    <div class="row"><input id="srvIn" value="${esc(SAVE.set.srv||'')}" placeholder="wss://your-server/ws or ws://192.168.43.1:8787/ws" autocomplete="off"><button data-a="srv">${t('save')}</button></div></details>
    <div class="row end"><button data-a="back">${t('back')}</button></div></div>`},
  lhost(){const c=NET.offerCode,re=NET.inGame;return`<div class="panel"><h2>${re?t('lh.re'):t('lh.title')}</h2>
    <ol class="steps"><li>${t('lh.s1')}</li><li>${t('lh.s2')}</li><li>${t('lh.s3')}</li><li>${t('lh.s4')}</li></ol>
    <div class="qrbox" id="qrO">${c?'':`<p class="hint">${t('creating')}</p>`}</div>
    ${c?`<details><summary>${t('cantscan')}</summary><textarea readonly id="codeO" rows="3">${esc(c)}</textarea><div class="row"><button data-a="copy:codeO">${t('copy')}</button><button data-a="share:codeO">${t('share')}</button></div></details>
    <div class="row"><button class="pri" data-a="scanA">${t('scanA')}</button></div><textarea id="pasteA" rows="2" placeholder="${t('pasteA')}"></textarea><div class="row"><button data-a="pasteA">${t('connect')}</button></div>`:''}
    <p class="hint" id="netst">${esc(tx(NET.status))}</p><div class="row end"><button data-a="netleave">${re?t('leaveroom'):t('cancel')}</button></div></div>`},
  ljoin(){const a=NET.answerCode;return`<div class="panel"><h2>${t('lj.title')}</h2>
    ${a?`<ol class="steps"><li>${t('lj.a1')}</li><li>${t('lj.a2')}</li></ol><div class="qrbox" id="qrA"></div>
      <details><summary>${t('cantscan')}</summary><textarea readonly id="codeA" rows="3">${esc(a)}</textarea><div class="row"><button data-a="copy:codeA">${t('copy')}</button><button data-a="share:codeA">${t('share')}</button></div></details>`
    :`<ol class="steps"><li>${t('lj.s1')}</li><li>${t('lj.s2')}</li></ol><div class="row"><button class="pri" data-a="scanO">${t('scanO')}</button></div>
      <textarea id="pasteO" rows="2" placeholder="${t('pasteO')}"></textarea><div class="row"><button data-a="pasteO">${t('continue')}</button></div>`}
    <p class="hint" id="netst">${esc(tx(NET.status))}</p><div class="row end"><button data-a="netleave">${t('cancel')}</button></div></div>`},
  ojoin(){return`<div class="panel narrow"><h2>${t('oj.title')}</h2><p>${t('oj.p')}</p><input id="codeIn" class="code" maxlength="5" value="${esc(this.joinCode)}" autocapitalize="characters" autocomplete="off" placeholder="ABCDE">
    <nav class="menu"><button class="pri" data-a="joincode">${t('joinroom')}</button><button data-a="back">${t('back')}</button></nav><p class="hint">${t('server',{u:esc(NET.serverLabel()||t('notset'))})}</p></div>`},
  room(){const me=NET.role==='host'?0:1,h=NET.hero,o=h==='sam'?'sya':'sam',R=NET.rdy,host=NET.role==='host';
    const slot=(i,ch,who)=>`<div class="slot ${R[i]?'rd':''}" style="--c:${HERO[ch].col}"><img src="${portraitURL(ch)}" alt=""><div><small>${t('pn',{n:i+1})}${i===0?' \u00b7 Host':''}${i===me?' \u00b7 '+t('you'):''}</small><b>${HERO[ch].name}</b><span>${esc(who)}</span></div><i>${R[i]?t('ready').toUpperCase():i===1&&!NET.peer?'\u2026':'\u2014'}</i></div>`;
    const hn=host?NET.name:NET.pname||'Host',gn=NET.peer?(host?NET.pname||t('partner'):NET.name):t('waitp');
    return`<div class="panel">${hd('net',NET.mode==='local'?t('room.local'):NET.code?t('room.code',{c:esc(NET.code)}):t('room.online'),`<span class="tag">${NET.peer?t('connected')+(NET.rtt?' \u00b7 '+NET.rtt+' ms':''):t('notconn')}</span>`)}
    <div class="slots">${slot(0,h,hn)}${slot(1,o,gn)}</div>
    ${host?`<div class="row"><span class="lb">${t('youplay')}</span><button class="seg ${h==='sam'?'on':''}" data-a="hero:sam">SAM</button><button class="seg ${h==='sya'?'on':''}" data-a="hero:sya">SYA</button></div><p class="hint">${t('p2auto')}</p>`:''}
    <div class="row"><button class="${R[me]?'seg on':'pri'}" data-a="ready" ${NET.peer?'':'disabled'}>${t('ready')}${R[me]?' \u2713':''}</button>
    ${host?`<button class="pri" data-a="netstart" ${NET.peer&&R[0]&&R[1]?'':'disabled'}>${t('choose')}</button>`:''}${host&&NET.mode==='online'&&NET.code?`<button data-a="invite">${t('invite')}</button>`:''}</div>
    <p class="hint" id="netst">${esc(tx(NET.status)||(host?(NET.peer?t('hostready'):NET.mode==='online'&&NET.code?t('sharecode',{c:NET.code}):''):t('guestwait')))}</p>
    <div class="row end"><button class="danger" data-a="netleave">${t('leaveroom')}</button></div></div>`},
  netlost(){const host=NET.role==='host';return`<div class="panel narrow"><h2>${t('nl.title')}</h2><p>${esc(tx(NET.status)||t('nl.drop'))}</p>
    <p class="hint">${NET.mode==='online'?t('nl.online'):host?t('nl.host'):t('nl.guest')}</p>
    <nav class="menu">${NET.mode==='local'?(host?`<button class="pri" data-a="rehost">${t('newinvite')}</button>`:`<button class="pri" data-a="ljoin">${t('scannew')}</button>`):''}${host?`<button data-a="solo">${t('solo')}</button>`:''}<button class="danger" data-a="netleave">${t('leaveroom')}</button></nav></div>`},
  account(){const u=CLOUD.user,cfg=CLOUD.configured(),bk=CLOUD.backupInfo(),
      bak=bk?`<p class="hint">${t('acc.bak',{d:new Date(bk.t).toLocaleString(LANG==='id'?'id-ID':'en-GB')})}</p><div class="row"><button data-a="restore">${t('acc.restore')}</button></div>`:'';
    if(u)return`<div class="panel">${hd('cloud',t('acc.title'))}<div class="acct">${u.photoURL?`<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${esc(u.displayName||t('player'))}</b><small>${esc(u.email||'')}</small><small>${t('pid',{id:esc(u.uid.slice(0,12))})}</small></div></div>
      <p>${t('acc.sync')}</p>${CLOUD.stat()}${CLOUD.err&&CLOUD.sync==='err'?`<p class="hint">${esc(CLOUD.msg({code:CLOUD.err}))}</p>`:''}
      <div class="row">${CLOUD.conflict?`<button class="pri" data-a="cfopen">${t('acc.cf')}</button>`:`<button class="pri" data-a="cpush">${t('acc.push')}</button>`}<button data-a="cpull">${t('acc.pull')}</button><button data-a="logout">${t('acc.out')}</button></div>
      ${bak}<div class="row end"><button data-a="back">${t('back')}</button></div></div>`;
    const busy=CLOUD.st==='loading'||CLOUD.st==='off'||CLOUD.signing;
    return`<div class="panel">${hd('cloud',t('acc.title'))}<div class="acct"><img src="${portraitURL(SAVE.char||'sam')}" alt=""><div><b>${t('guest')}</b><small>${t('pid',{id:esc(CLOUD.guestId())})}</small></div></div>
      <p>${t('acc.guest')}</p>${CLOUD.stat()}<div class="row"><button class="pri" data-a="login" ${cfg&&!busy?'':'disabled'}>${CLOUD.signing?t('acc.signing'):CLOUD.st==='offline'?t('acc.retry'):t('acc.in')}</button></div>
      ${!cfg?`<p class="hint">${t('acc.nocfg')}</p>`:!CLOUD.webOrigin()?`<p class="hint">${t('e.proto')}</p>`:CLOUD.st==='offline'?`<p class="hint">${t('acc.gfail')}</p>`:''}
      <h3>${t('acc.name')}</h3><div class="row"><input id="gnIn" maxlength="16" value="${esc(SAVE.set.gname||'')}" placeholder="${t('player')}" autocomplete="off"><button data-a="gname">${t('save')}</button></div>
      ${bak}<div class="row end"><button data-a="back">${t('back')}</button></div></div>`},
  conflict(){const c=CLOUD.conflict;if(!c)return this.S.title.call(this);const a=CLOUD.summary(SAVE),b=CLOUD.summary(c.cloud),card=(tt,s)=>`<div class="mpc"><h3>${tt}</h3><p>${t('cf.sum',{l:s.lvl,s:Math.min(6,s.prog),g:s.gold,a:s.ach})}</p></div>`;
    return`<div class="panel"><h2>${t('cf.title')}</h2><p>${t('cf.p')}</p><div class="mpg">${card(t('cf.dev'),a)}${card(t('cf.cloud',{d:new Date(c.client).toLocaleDateString()}),b)}</div>
      <p class="hint">${t('cf.safe')}</p><div class="row end"><button data-a="keepLocal">${t('cf.keep')}</button><button class="pri" data-a="useCloud">${t('cf.use')}</button></div></div>`},
});

window.DBG={G,IN,UI,NET,CLOUD,QR,startLevel,step,tick,sdpPack,sdpUnpack,get SAVE(){return SAVE},HERO,ENEMY};
NET.install();
{const show0=UI.show;UI.show=function(n,a){if(n==='title'&&CLOUD.conflict&&!CLOUD.cfSeen&&!NET.on){CLOUD.cfSeen=true;n='conflict'}const r=show0.call(this,n,a);if(n==='title'||n==='account')CLOUD.paint();return r}}
boot().then(()=>{CLOUD.init();const rp=String(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);if(rp){UI.joinCode=rp;UI.show('ojoin')}});

