import {SC,W,H} from './scenes.js'
export const OW=640,OH=400,N=OW*OH
const LIN=new Float32Array(256).map((_,i)=>(i/255)**2.2);
function pass(src,dst,lines,len,ls,es,r){
 const inv=1/(2*r+1);
 for(let l=0;l<lines;l++)for(let c=0;c<3;c++){
  const base=l*ls+c;let sum=0;
  for(let i=-r;i<=r;i++)sum+=src[base+Math.min(len-1,Math.max(0,i))*es];
  for(let x=0;x<len;x++){dst[base+x*es]=sum*inv;sum+=src[base+Math.min(len-1,x+r+1)*es]-src[base+Math.max(0,x-r)*es]}}}
function blur(s,w,h,rx,ry){
 let a=s;
 if(rx>=1){a=new Float32Array(s.length);pass(s,a,h,w,w*3,3,rx)}
 if(ry>=1){const o=new Float32Array(s.length);pass(a,o,w,h,3,w*3,ry);a=o}
 return a}
const cache=new Map();let tcv,pcv
function getBase(scene,fl,res){
 const key=scene+'|'+fl+'|'+res;if(cache.has(key))return cache.get(key)
 const w=OW*res,h=OH*res,n=w*h
 tcv=tcv||document.createElement('canvas');if(tcv.width!==w){tcv.width=w;tcv.height=h}
 const t=tcv.getContext('2d',{willReadFrequently:true})
 const sc=SC[scene],z=fl/24,sw=W/z,sh=H/z,sx=(W-sw)/2,sy=(H-sh)/2
 t.drawImage(sc.c,sx,sy,sw,sh,0,0,w,h);const ci=t.getImageData(0,0,w,h).data
 t.drawImage(sc.d,sx,sy,sw,sh,0,0,w,h);const di=t.getImageData(0,0,w,h).data
 const lin=new Float32Array(n*3),d=new Float32Array(n)
 for(let i=0;i<n;i++){
  const r=LIN[ci[i*4]],g=LIN[ci[i*4+1]],b=LIN[ci[i*4+2]]
  const m=Math.max(r,g,b),k=1+5*Math.min(1,Math.max(0,(m-.8)/.2))
  lin[i*3]=r*k;lin[i*3+1]=g*k;lin[i*3+2]=b*k;d[i]=di[i*4]/255}
 const lv=[lin,...[2,4,8,13].map(r=>{const q=Math.max(1,Math.round(r*res));return blur(lin,w,h,q,q)})]
 const o={lv,d,w,h,n};if(cache.size>2)cache.delete(cache.keys().next().value);cache.set(key,o);return o}
const tm=x=>{x=Math.max(0,x);return Math.pow(x<.7?x:.7+.3*(1-Math.exp(-(x-.7)/.3)),1/2.2)}
export function render(ctx,{scene,fl,ap,iso,sh,ec,fx,fy,L,F},res=1){
 const {lv,d:dd,w,h,n}=getBase(scene,fl,res)
 const fo=dd[Math.min(h-1,Math.floor(fy*h))*w+Math.min(w-1,Math.floor(fx*w))]
 const ev=Math.log2(iso/100)+2*Math.log2(8/ap)+Math.log2(sh*125)+ec,gain=2**ev,K=26*(fl/85)*(1.4/ap)
 let buf=new Float32Array(n*3)
 for(let i=0;i<n;i++){
  const c=Math.min(13,Math.max(0,K*Math.abs(dd[i]-fo)-.8));let j,t
  if(c<2){j=0;t=c/2}else if(c<4){j=1;t=(c-2)/2}else if(c<8){j=2;t=(c-4)/4}else{j=3;t=(c-8)/5}
  const A=lv[j],B=lv[j+1],k=i*3
  buf[k]=A[k]+(B[k]-A[k])*t;buf[k+1]=A[k+1]+(B[k+1]-A[k+1])*t;buf[k+2]=A[k+2]+(B[k+2]-A[k+2])*t}
 const hs=sh*fl,sp=hs>1?Math.min(26,4*Math.log2(hs)):0,sr=sp*res
 if(sr>=1)buf=blur(buf,w,h,Math.round(sr),Math.round(sr*.3))
 const hr=Math.max(1,Math.round(9*res)),hb=F.hal?blur(buf,w,h,hr,hr):null
 let out=ctx
 if(res!==1){pcv=pcv||document.createElement('canvas');if(pcv.width!==w){pcv.width=w;pcv.height=h}out=pcv.getContext('2d')}
 const img=out.createImageData(w,h),px=img.data,hist=new Array(48).fill(0)
 const vg=L.vig*(1+Math.max(0,Math.min(1,(5.6-ap)/4))),cx=w/2,cy=h/2,ns=.011*Math.sqrt(iso/100)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=i*3,dx=(x-cx)/cx,dy=(y-cy)/cy,r2=(dx*dx+dy*dy)/2
  const g=gain*Math.max(.04,1-vg*r2)
  let R,G=buf[k+1],B
  if(L.ca){const o=Math.round(L.ca*res*dx*(.4+r2))
   R=buf[(y*w+Math.min(w-1,Math.max(0,x+o)))*3];B=buf[(y*w+Math.min(w-1,Math.max(0,x-o)))*3+2]}
  else{R=buf[k];B=buf[k+2]}
  R*=g*L.t[0];G*=g*L.t[1];B*=g*L.t[2]
  if(hb){const ex=Math.max(0,(hb[k]+hb[k+1]+hb[k+2])/3*g-.35)*F.hal*2;R+=ex;G+=ex*.25;B+=ex*.05}
  R=tm(R);G=tm(G);B=tm(B)
  const lum=.2126*R+.7152*G+.0722*B,sw=(1-lum)*(1-lum),hw=lum*lum,sat=F.sat
  R=lum+(R-lum)*sat+F.s[0]*sw+F.h[0]*hw;G=lum+(G-lum)*sat+F.s[1]*sw+F.h[1]*hw;B=lum+(B-lum)*sat+F.s[2]*sw+F.h[2]*hw
  R=F.lift+((R-.5)*F.con+.5)*(1-F.lift);G=F.lift+((G-.5)*F.con+.5)*(1-F.lift);B=F.lift+((B-.5)*F.con+.5)*(1-F.lift)
  const sg=ns*(1.15-lum)+F.g,nn=(Math.random()+Math.random()-1)*sg*2,cn=F.mono?0:sg
  R+=nn+(Math.random()-.5)*cn;G+=nn+(Math.random()-.5)*cn;B+=nn+(Math.random()-.5)*cn
  const o4=i*4;px[o4]=R*255;px[o4+1]=G*255;px[o4+2]=B*255;px[o4+3]=255
  hist[Math.min(47,Math.max(0,(.299*R+.587*G+.114*B)*48|0))]++}
 out.putImageData(img,0,0)
 if(res!==1)ctx.drawImage(pcv,0,0,OW,OH)
 return{ev,sp,hist}}
