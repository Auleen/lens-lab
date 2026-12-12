import {useEffect,useRef} from 'react'
const CW=64
export default function Ruler({items,v,lo=0,hi=items.length-1,set,label}){
 const r=useRef()
 useEffect(()=>{const e=r.current;if(Math.round(e.scrollLeft/CW)!==v-lo)e.scrollTo({left:(v-lo)*CW})},[v,lo,hi])
 return <div className="ruler" role="group" aria-label={label}>
  <div className="rscroll" ref={r} onScroll={e=>{const i=lo+Math.max(0,Math.min(hi-lo,Math.round(e.currentTarget.scrollLeft/CW)));if(i!==v)set(i)}}>
   {items.slice(lo,hi+1).map((t,i)=><button key={lo+i} className={'cell'+(lo+i===v?' cur':'')} onClick={()=>set(lo+i)} aria-label={label+' '+t} aria-pressed={lo+i===v}>{t}</button>)}
  </div><i className="needle"/>
 </div>}
