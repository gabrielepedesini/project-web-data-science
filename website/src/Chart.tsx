import { useLayoutEffect,useRef,useState,memo } from 'react'
import Plotly from 'plotly.js-cartesian-dist-min'
import type {Data,PlotData,Layout,PlotlyHTMLElement,PlotRelayoutEvent} from 'plotly.js'
import type {WindowState} from './Controls'
import type {Value} from './data'

export const blue='#205C91', orange='#C65D26', slate='#87919C', ink='#172033'
export const colors=[slate,blue,orange,blue,orange,blue,orange]
export const grid='#E1E5E9'
export const zero={zeroline:true,zerolinecolor:ink,zerolinewidth:1.4}
export function line(name:string,x:string[],y:Value[],color=blue):Partial<PlotData>{
  return {type:'scatter',name,x,y,mode:'lines',line:{color,width:2},connectgaps:false}
}

interface Props {
  label:string
  traces:Data[]
  layout?:Partial<Layout>
  height?:number
  view?:WindowState
  empty?:boolean
  zoom?:boolean
}
const stamp=(value:unknown)=>typeof value==='number'?value:Date.parse(String(value).replace(' ','T').slice(0,23)+(String(value).length>10?'Z':''))
export const Chart=memo(function Chart({label,traces,layout={},height=310,view,empty,zoom=true}:Props){
  const el=useRef<HTMLDivElement>(null)
  const [message,setMessage]=useState('')
  const [ready,setReady]=useState(false)
  const [visible,show]=useState(false)
  const [seen,markSeen]=useState(false)
  const [small,narrow]=useState(false)
  const current=useRef(view)
  current.current=view
  useLayoutEffect(()=>{
    const node=el.current!
    const observer=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){show(true);observer.disconnect()}
    },{rootMargin:'500px'})
    observer.observe(node)
    const reveal=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){markSeen(true);reveal.disconnect()}
    },{threshold:Math.min(.7,window.innerHeight*.55/Math.max(1,node.clientHeight))})
    reveal.observe(node)
    const resize=new ResizeObserver(()=>{
      narrow(node.clientWidth<450)
      if(node.clientWidth && node.firstChild) Promise.resolve(Plotly.Plots.resize(node)).catch(()=>{})
    })
    resize.observe(node)
    return ()=>{observer.disconnect();reveal.disconnect();resize.disconnect();Plotly.purge(node)}
  },[])
  useLayoutEffect(()=>{
    if(!visible || empty)return
    const node=el.current as HTMLElement as PlotlyHTMLElement
    const axis={automargin:true,fixedrange:false,tickfont:{size:small?11:12,color:'#455369'},ticks:'outside' as const,ticklen:9,tickcolor:'rgba(0,0,0,0)',zeroline:false}
    const time:Partial<Layout['xaxis'] & object>={}
    if(view){
      const {dates,start,end}=view
      const padding=start===end?259200000:86400000
      Object.assign(time,{type:'date',fixedrange:false,autorange:false,
        minallowed:Date.parse(dates[0])-302400000,maxallowed:Date.parse(dates.at(-1)!)+302400000,range:[Date.parse(dates[start])-padding,Date.parse(dates[end])+padding],
        tickformat:end-start<40?'%d %b':'%b %Y',hoverformat:'%d %b %Y',nticks:small?4:9,
        rangeslider:{visible:false}})
      if(end-start<8)Object.assign(time,{tickmode:'array',tickvals:dates.slice(start,end+1),tickangle:small?-45:0})
    }
    const handle=(event:PlotRelayoutEvent)=>{
      const v=current.current
      if(!v)return
      const e=event as Record<string,any>
      if(e['xaxis.autorange']){v.reset();return}
      const a=stamp(e['xaxis.range[0]']??e['xaxis.range']?.[0])
      const b=stamp(e['xaxis.range[1]']??e['xaxis.range']?.[1])
      if(Number.isFinite(a)&&Number.isFinite(b))v.zoom(a,b)
    }
    let live=true
    const opts:Partial<Layout>={
      autosize:true,showlegend:false,hovermode:view?'x unified':'closest',dragmode:zoom?'pan':false,
      font:{family:'Inter Variable, Arial, sans-serif',color:ink,size:small?11:12},
      hoverlabel:{namelength:-1,bgcolor:'#f8fbfd',bordercolor:'#c8dce9',align:'left',font:{family:'Inter Variable, Arial, sans-serif',color:ink,size:small?11:13}},
      margin:{l:42,r:20,t:14,b:42},...layout,
      xaxis:{...axis,showgrid:false,...time,...layout.xaxis,...(!zoom?{fixedrange:true}:{})},
      yaxis:{...axis,gridcolor:grid,nticks:6,...layout.yaxis,...(!zoom?{fixedrange:true}:{})}
    }
    Plotly.react(node,traces,opts,{displayModeBar:zoom,modeBarButtons:[['zoomIn2d','zoomOut2d','resetScale2d']],scrollZoom:false,displaylogo:false,doubleClick:false,
      edits:{},showTips:false}).then(()=>{
      if(!live)return
      node.on('plotly_relayout',handle)
      setReady(true);setMessage('')
    }).catch(()=>{if(live)setMessage('Unable to render chart. Reload the page.')})
    return ()=>{live=false;node.removeAllListeners?.('plotly_relayout')}
  },[visible,empty,traces,layout,view,height,small,zoom])

  return <figure aria-label={label}>
    <div ref={el} className={seen&&ready?'chart-revealed':'chart-awaiting'} role="img" aria-label={label} style={{height:empty?1:height,visibility:empty?'hidden':undefined}}/>
    {!ready&&!empty&&!message&&<small className="loading" role="status">Loading chart…</small>}
    {empty && <p role="status">No observations for this selection.</p>}
    {message && <p role="alert">{message}</p>}
  </figure>
})
