import {useRef} from 'react'
export default function Dial({label,n,lo=0,hi=n-1,v,set,text}){
 const d=useRef(null),go=x=>set(Math.max(lo,Math.min(hi,x))),locked=lo===hi
 return <div className="dialbox">
  <span className="dl">{label}</span>
  <div className={'dial'+(locked?' locked':'')} role="slider" tabIndex={0} aria-label={label} aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={v} aria-valuetext={text}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);d.current={x:e.clientX,y:e.clientY,v}}}
   onPointerMove={e=>{const s=d.current;if(s)go(s.v+Math.round((e.clientX-s.x-(e.clientY-s.y))/14))}}
   onPointerUp={()=>d.current=null} onPointerCancel={()=>d.current=null}
   onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();go(v+1)}if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();go(v-1)}}}>
   <i style={{transform:`rotate(${-135+270*v/(n-1)}deg)`}}/>
  </div>
  <div className="dr">
   <button onClick={()=>go(v-1)} aria-label={'Decrease '+label}>−</button><b>{text}</b><button onClick={()=>go(v+1)} aria-label={'Increase '+label}>+</button>
  </div>
 </div>}
