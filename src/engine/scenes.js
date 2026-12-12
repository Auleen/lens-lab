export const W=1280,H=800
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gray=v=>{const g=Math.round(v*255);return`rgb(${g},${g},${g})`};
const lg=(x0,y0,x1,y1,st)=>c=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,k])=>g.addColorStop(o,k));return g};
function mk(fn){
 const c=document.createElement("canvas");c.width=W;c.height=H;const d=c.cloneNode();
 const a=c.getContext("2d"),b=d.getContext("2d");
 const P=(f,col,dep)=>{
  a.fillStyle=typeof col==="function"?col(a):col;
  b.fillStyle=typeof dep==="function"?dep(b):gray(dep);
  a.beginPath();b.beginPath();f(a);f(b);a.fill();b.fill()};
 fn(P);return{c,d}}
function lake(P){
 const r=rng(7);
 P(c=>c.rect(0,0,W,545),lg(0,0,0,520,[[0,"#2c4472"],[.55,"#d9876c"],[1,"#ebb988"]]),1);
 P(c=>c.arc(880,360,170,0,7),c=>{const g=c.createRadialGradient(880,360,10,880,360,200);g.addColorStop(0,"rgba(255,235,190,.85)");g.addColorStop(1,"rgba(255,190,140,0)");return g},1);
 P(c=>c.arc(880,360,46,0,7),"#fff6d8",1);
 const ridge=(base,amp,f,ph,col,d)=>{const ys=[];for(let x=0;x<=W;x+=8)ys.push(base-amp*(.5+.5*(Math.sin(x*.004*f+ph)*.55+Math.sin(x*.011*f+ph*2)*.3+Math.sin(x*.029*f+ph*3)*.15)));
  P(c=>{c.moveTo(0,545);ys.forEach((y,i)=>c.lineTo(i*8,y));c.lineTo(W,545)},col,d)};
 ridge(420,60,1.3,0,"#8e6f8e",.97);ridge(455,70,2.1,1,"#6b5a82",.88);ridge(490,55,3,2,"#473f68",.78);ridge(522,45,4.4,3,"#2b2e52",.68);
 P(c=>c.rect(0,540,W,260),lg(0,540,0,800,[[0,"#e9a982"],[.4,"#6d5c86"],[1,"#17213f"]]),lg(0,540,0,800,[[0,gray(.66)],[1,gray(.12)]]));
 for(let i=0;i<40;i++){const x=r()*W,y=528+r()*14;P(c=>c.arc(x,y,3.2,0,7),"#ffe6a0",.67)}
 for(let i=0;i<14;i++){const y=566+i*i*1.6+i*8,rx=70+i*6-r()*20;P(c=>c.ellipse(880,y,rx,3+i*.5,0,0,7),"#ffe9bd",Math.max(.1,.6-i*.035))}
 const pine=(x,y,s,d)=>{P(c=>c.rect(x-8*s,y-60*s,16*s,60*s),"#0a111a",d);
  for(let k=0;k<5;k++){const w=(34+k*20)*s,ty=y-(330-k*60)*s,h=110*s;P(c=>{c.moveTo(x,ty);c.lineTo(x-w,ty+h);c.lineTo(x+w,ty+h)},"#0d1520",d)}};
 pine(980,790,.7,.28);pine(300,790,.8,.2);pine(120,780,1.1,.12);pine(1160,780,1.2,.1);
 for(let i=0;i<220;i++){const x=r()*W,h=40+r()*110,w=5+r()*8,tx=x+r()*30-15,d=.03+r()*.05;P(c=>{c.moveTo(x-w,H);c.lineTo(tx,H-h);c.lineTo(x+w,H)},"#0b1a14",d)}}
function portrait(P){
 const r=rng(11);
 P(c=>c.rect(0,0,W,H),lg(0,0,0,H,[[0,"#0c1233"],[1,"#35204a"]]),1);
 for(let i=0;i<9;i++){const x=i*150-20+r()*20,w=120+r()*50,h=260+r()*260;
  P(c=>c.rect(x,H-h-80,w,h+80),"#121733",.9);
  for(let j=0;j<10;j++){const wx=x+10+r()*(w-30),wy=H-h-60+r()*h;P(c=>c.rect(wx,wy,8,10),"#ffd98a",.9)}}
 const pal=["#ffd98a","#8fe3ff","#ff9ac9","#fff1c9"];
 for(let i=0;i<80;i++){const x=r()*W,y=80+r()*620,rad=3+r()*6,col=pal[i%4],d=.93+r()*.07;P(c=>c.arc(x,y,rad,0,7),col,d)}
 const S=.3;
 P(c=>c.ellipse(640,860,320,260,0,0,7),"#2c3d5c",S);
 P(c=>c.rect(590,470,100,120),"#c58a6e",S);
 P(c=>c.ellipse(640,380,108,138,0,0,7),"#e2ab8c",S-.01);
 P(c=>c.ellipse(640,345,116,128,0,Math.PI,2*Math.PI),"#2a1812",S-.01);
 P(c=>c.ellipse(535,395,20,66,0,0,7),"#2a1812",S-.01);P(c=>c.ellipse(745,395,20,66,0,0,7),"#2a1812",S-.01);
 for(const dx of[-42,42]){
  P(c=>c.ellipse(640+dx,385,17,9,0,0,7),"#f4efe8",S-.01);P(c=>c.arc(640+dx,385,7,0,7),"#3a2a20",S-.01);
  P(c=>c.arc(640+dx,385,3,0,7),"#0a0a0a",S-.01);P(c=>c.ellipse(640+dx,360,24,4,0,0,7),"#2a1812",S-.01)}
 P(c=>{c.moveTo(640,390);c.lineTo(629,440);c.lineTo(651,440)},"#cf9577",S-.01);
 P(c=>c.ellipse(640,478,28,9,0,0,7),"#b5504d",S-.01);
 P(c=>c.ellipse(60,760,220,80,-.5,0,7),"#173d2a",.04);P(c=>c.ellipse(1230,740,240,90,.5,0,7),"#173d2a",.04);
 P(c=>c.ellipse(170,860,200,70,.2,0,7),"#2c6b45",.05)}
export const SC={lake:{...mk(lake),fp:[.68,.5]},port:{...mk(portrait),fp:[.5,.47]}};

