import { useEffect, useId, useRef, useState } from 'react'
import {date} from './data'

export function Choices({label,items,value,set}:{label:string,items:string[],value:number,set:(n:number)=>void}){
  return <div className="filter-group"><span className="filter-label">{label}</span><div className="choices" role="group" aria-label={label}>{items.map((s,i)=>
    <button key={s} aria-pressed={i===value} onClick={()=>set(i)}>{s}</button>)}</div></div>
}

export function Checks({items,values,set,label='Forecasting methods',legend}:{
  items:string[],values:number[],set:(value:number[])=>void,label?:string,legend?:'settings'|'variants'
}){
  return <div className="filter-group"><span className="filter-label">{label}{legend==='settings'&&' · A upper, B lower'}</span><div className="checks" role="group" aria-label={label}>{items.map((s,i)=>
    <label key={s}><input type="checkbox" checked={values.includes(i)} onChange={e=>
      set(e.target.checked?[...values,i].sort((a,b)=>a-b):values.filter(n=>n!==i))}/>{s}
      {legend&&<span className="filter-swatches" aria-label={i===0?'Naive: grey':legend==='settings'?'Setting A: blue, upper bar; setting B: orange, lower bar':i%2?'Setting A: blue':'Setting B: orange'}>
        {i===0?<span className="filter-swatch naive" aria-hidden="true"/>:legend==='settings'?<><span className="filter-swatch setting-a">A</span><span className="filter-swatch setting-b">B</span></>:<span className={'filter-swatch '+(i%2?'setting-a':'setting-b')} aria-hidden="true"/>}
      </span>}</label>)}</div></div>
}

export function Select({label,items,index,set,disabled}:{label:string,items:string[],index:number,set:(n:number)=>void,disabled?:(i:number)=>boolean}){
  const [open,show]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const labelId=useId()
  const valueId=useId()
  useEffect(()=>{
    if(!open)return
    const outside=(event:PointerEvent)=>{
      if(!root.current?.contains(event.target as Node))show(false)
    }
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  return <div className="category-control" ref={root} onKeyDown={event=>{
    if(event.key==='Escape'&&open){event.preventDefault();show(false);trigger.current?.focus()}
  }}>
    <span id={labelId}>{label}</span>
    <div className="category-dropdown">
      <button ref={trigger} className="category-trigger" type="button" aria-labelledby={labelId+' '+valueId} aria-expanded={open} aria-haspopup="listbox"
        onClick={()=>show(!open)} onKeyDown={event=>{
          if(event.key==='ArrowDown'||event.key==='ArrowUp'){
            event.preventDefault()
            show(true)
            requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus())
          }
        }}>
        <span id={valueId}>{items[index]}</span><span className="category-chevron" aria-hidden="true"/>
      </button>
      {open&&<div className="category-options" role="listbox" aria-labelledby={labelId}>
        {items.map((item,i)=><button type="button" key={item} role="option" aria-selected={i===index} disabled={disabled?.(i)}
          onClick={()=>{set(i);show(false);trigger.current?.focus()}}
          onKeyDown={event=>{
            if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
            event.preventDefault()
            const enabled=items.map((_,j)=>j).filter(j=>!disabled?.(j))
            const position=enabled.indexOf(i)
            const next=event.key==='Home'?enabled[0]:event.key==='End'?enabled[enabled.length-1]:
              enabled[(position+(event.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length]
            root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')[next]?.focus()
          }}>{item}{i===index&&<span aria-hidden="true">✓</span>}</button>)}
      </div>}
    </div>
  </div>
}

export function useWindow(dates:string[]){
  const last=dates.length-1
  const [[start,end],set]=useState([0,last])
  function change(a:number,b:number){
    const l=Math.max(0,Math.min(last,a)),r=Math.max(l,Math.min(last,b))
    set([l,r])
  }
  function reset(){change(0,last)}
  function zoom(a:number,b:number){
    const step=604800000
    const origin=Date.parse(dates[0])
    const left=Math.round((a-origin)/step),right=Math.round((b-origin)/step)
    change(left,right)
  }
  return {start,end,dates,change,reset,zoom}
}
export type WindowState=ReturnType<typeof useWindow>

export function Range({view}:{view:WindowState}){
  const {start,end,dates,change}=view
  const [custom,showCustom]=useState(false)
  const popup=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!custom)return
    const outside=(event:PointerEvent)=>{if(!popup.current?.contains(event.target as Node))showCustom(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[custom])
  const last=dates.length-1
  const periods:[string,number][]=[['1M',4],['6M',26],['1Y',52]]
  return <div className="time-filter">
    <span className="filter-label">Time period</span>
    <div className="range">
    <div role="group" aria-label="Recent weeks" className="presets">
      {periods.filter(([,n])=>n<dates.length).map(([label,n])=>
        <button key={label} title={'Last '+n+' weeks'} aria-pressed={end===last && start===dates.length-n}
          onClick={()=>change(dates.length-n,last)}>{label}</button>)}
      <button aria-pressed={start===0&&end===last} onClick={()=>change(0,last)}>All</button>
    </div>
    <div className="custom-date-popup" ref={popup} onKeyDown={event=>{
      if(event.key==='Escape'&&custom&&!event.defaultPrevented){showCustom(false);trigger.current?.focus()}
    }}>
      <button ref={trigger} className="custom-dates" aria-expanded={custom} onClick={()=>showCustom(!custom)}>Custom dates <span aria-hidden="true">{custom?'−':'+'}</span></button>
      {custom&&<div className="endpoints">
        {[start,end].map((n,i)=><Select key={i} label={i?'To':'From'} items={dates.map(date)} index={n}
          set={j=>i?change(start,j):change(j,end)} disabled={j=>i?j<start:j>end}/>)}
      </div>}
    </div>
    </div>
  </div>
}
