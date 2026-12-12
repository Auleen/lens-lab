import {useEffect,useRef,useState} from 'react'
import Dial from './Dial.jsx'
import Ruler from './Ruler.jsx'
import {render,OW,OH} from './engine/pipeline.js'
import {APS,ISOS,SHS,ZOOMS,LENSES,FILMS,SCENES} from './data.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const minAp=L=>APS.findIndex(a=>a>=L.min-.001)
function Hist({h}){
 const r=useRef()
 useEffect(()=>{const x=r.current.getContext('2d');x.clearRect(0,0,96,40);const m=Math.max(1,...h);x.fillStyle='rgba(255,255,255,.85)'
  h.forEach((v,i)=>{const t=Math.sqrt(v/m)*38;x.fillRect(i*2,40-t,2,t)})},[h])
 return <canvas ref={r} width="96" height="40" className="hist" aria-label="Histogram"/>}
export default function App(){
 const [scene,setScene]=useState('lake'),[lens,setLens]=useState('kit'),[film,setFilm]=useState('none')
 const [ai,setAi]=useState(7),[si,setSi]=useState(3),[ii,setIi]=useState(0),[ec,setEc]=useState(6),[zi,setZi]=useState(2)
 const [pt,setPt]=useState(SCENES.lake.fp),[grid,setGrid]=useState(true)
 const [frames,setFrames]=useState(36),[roll,setRoll]=useState([]),[flash,setFlash]=useState(false)
 const [st,setSt]=useState({ev:0,sp:0,hist:new Array(48).fill(0)})
 const [tab,setTab]=useState('ap'),cv=useRef(),L=LENSES[lens],F=FILMS[film]
 const P={scene,fl:ZOOMS[zi],ap:APS[ai],iso:ISOS[ii],sh:1/SHS[si],ec:(ec-6)/2,fx:pt[0],fy:pt[1],L,F}
 useEffect(()=>{
  const g=cv.current.getContext('2d')
  const id=requestAnimationFrame(()=>setSt(render(g,P,.5))),t=setTimeout(()=>setSt(render(g,P,1)),180)
  return()=>{cancelAnimationFrame(id);clearTimeout(t)}},[scene,zi,ai,ii,si,ec,pt,L,F])
 const pickLens=k=>{const l=LENSES[k];setLens(k);setAi(a=>Math.max(a,minAp(l)));setZi(z=>clamp(z,l.z[0],l.z[1]))}
 const pickFilm=k=>{setFilm(k);setFrames(36)}
 const pickScene=k=>{setScene(k);setPt(SCENES[k].fp)}
 const tap=e=>{const r=e.currentTarget.getBoundingClientRect();setPt([clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)])}
 const shoot=()=>{if(!frames)return;render(cv.current.getContext('2d'),P,1)
  setFlash(true);setTimeout(()=>setFlash(false),160);setFrames(f=>f-1)
  setRoll(r=>[{src:cv.current.toDataURL('image/jpeg',.7),t:`${F.name}, f/${APS[ai]}, 1/${SHS[si]}, ISO ${ISOS[ii]}`},...r].slice(0,36))}
 const S=[
  {k:'ap',label:'Aperture',lo:minAp(L),v:ai,set:setAi,items:APS.map(x=>'f/'+x)},
  {k:'sh',label:'Shutter',v:si,set:setSi,items:SHS.map(x=>'1/'+x)},
  {k:'iso',label:'ISO',v:ii,set:setIi,items:ISOS},
  {k:'ec',label:'Exposure',v:ec,set:setEc,items:Array.from({length:13},(_,q)=>{const e=(q-6)/2;return(e>0?'+':'')+e})},
  {k:'zm',label:'Zoom',lo:L.z[0],hi:L.z[1],v:zi,set:setZi,items:ZOOMS.map(x=>x+'mm')}]
 const cur=S.find(s=>s.k===tab),evT=(st.ev>=0?'+':'')+st.ev.toFixed(1)
 return <div className="stage">
  <div className="cam">
   <div className="top">
    <span className="brand">LENS LAB</span><div className="shoe"/>
    <span className="cnt">{frames>0?`${frames} frames left`:'Roll finished, load new film'}</span>
    <button className="shutter" onClick={shoot} disabled={!frames} aria-label="Take photo"/>
   </div>
   <div className="body">
    <section className="bezel">
     <div className={'lcd'+(flash?' blink':'')} onClick={tap}>
      <canvas ref={cv} width={OW} height={OH} aria-label="Simulated photograph"/>
      {grid&&<div className="grid"/>}
      <div className="af" style={{left:pt[0]*100+'%',top:pt[1]*100+'%'}}/>
      <div className="tb">
       <span className="m">M</span><b>1/{SHS[si]}</b><b>f/{APS[ai]}</b><b>ISO {ISOS[ii]}</b>
       <div className="ev">{Array.from({length:13},(_,i)=><i key={i} className={i%2?'':'big'}/>)}<em style={{left:(clamp(st.ev,-3,3)+3)/6*100+'%'}}/></div>
       <span className={Math.abs(st.ev)>1.2?'evt bad':'evt'}>{evT} EV</span>
      </div>
      <div className="tr"><Hist h={st.hist}/></div>
      <div className="bb"><span>{F.name}</span><span>{L.name}, {ZOOMS[zi]}mm</span>{st.sp>=1&&<span className="warn">Camera shake</span>}</div>
     </div>
    </section>
    <aside className="ctrls">
     <div className="dials">{S.map(s=><Dial key={s.k} label={s.label} n={s.items.length} lo={s.lo} hi={s.hi} v={s.v} set={s.set} text={s.items[s.v]}/>)}</div>
     <label className="sel"><span>Lens</span><select value={lens} onChange={e=>pickLens(e.target.value)}>{Object.entries(LENSES).map(([k,l])=><option key={k} value={k}>{l.name}, {l.sub}</option>)}</select></label>
     <label className="sel"><span>Scene</span><select value={scene} onChange={e=>pickScene(e.target.value)}>{Object.entries(SCENES).map(([k,s])=><option key={k} value={k}>{s.name}</option>)}</select></label>
     <label className="sel"><span>Film</span><select value={film} onChange={e=>pickFilm(e.target.value)}>{Object.entries(FILMS).map(([k,f])=><option key={k} value={k}>{f.name}</option>)}</select></label>
     <label className="chk"><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Grid lines</label>
     <p className="hint">Drag a dial, or use the arrow keys. Tap the screen to move the focus point.</p>
    </aside>
   </div>
  </div>
  <section className="bay">
   <div className="info" style={{'--c':F.c}}>
    <h2>{F.name}</h2>
    <p className="spec">{F.spec}</p>
    <p>{F.desc}</p>
    <p><b>Best for:</b> {F.best}</p>
    <p className="fine">Looks are approximations inspired by each film stock. Changing film loads a fresh roll of 36.</p>
   </div>
  </section>
  <div className="dock">
   <Ruler key={cur.k} label={cur.label} items={cur.items} v={cur.v} lo={cur.lo} hi={cur.hi} set={cur.set}/>
   <div className="tabs">
    {S.map(s=><button key={s.k} className={s.k===tab?'on':''} onClick={()=>setTab(s.k)}><small>{s.label}</small><b>{s.items[s.v]}</b></button>)}
    <button className="shutter" onClick={shoot} disabled={!frames} aria-label="Take photo">{frames}</button>
   </div>
  </div>
  {roll.length>0&&<section className="roll" aria-label="Photos taken">{roll.map((r,i)=><img key={roll.length-i} src={r.src} alt={r.t} title={r.t}/>)}</section>}
 </div>}
