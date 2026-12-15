import {useEffect,useMemo,useRef,useState} from 'react'
import {Chart,line,blue,orange} from './Chart'
import {Choices,Range,Select,useWindow} from './Controls'
import type {SeriesProps} from './Explorer'
import {stateName,storeLabel,type Value} from './data'

const indicators=['Flyer','Display','Price reduction only','Mean reduction among reduced products','Share of products below base']
const indicatorDescriptions=[
  'Percentage of recorded category products that appeared in a promotional flyer.',
  'Percentage of recorded category products included in an in-store display.',
  'Percentage of recorded category products with a temporary price reduction shown on a shelf tag, without a display or advertisement.',
  'Average reduction among products with a lower price. Each product has the same weight.',
  'Percentage of all recorded products whose price is below base price.'
]
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const available=(values:Value[])=>values.filter((value):value is number=>value!=null)
function median(values:number[]){
  const sorted=[...values].sort((a,b)=>a-b),n=sorted.length
  return n?(sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2:null
}

export default function History({series,data,index,id}:SeriesProps){
  const [field,select]=useState(3)
  const [store,choose]=useState(id)
  const [showStore,toggle]=useState(false)
  const [compare,setCompare]=useState(false)
  const [detailMode,setDetailMode]=useState(1)
  const [salesState,setSalesState]=useState('IN')
  const [commercialState,setCommercialState]=useState('All states')
  const [seasonalState,setSeasonalState]=useState('All states')
  const [distributionState,setDistributionState]=useState('All states')
  const [showCategoryButton,setShowCategoryButton]=useState(false)
  const sectionRef=useRef<HTMLDivElement>(null)
  const {calendar,history}=series
  const states=useMemo(()=>['All states',...Array.from(new Set(Object.keys(history).map(s=>data.locations[s].state))).sort()],[history,data])
  const ids=useMemo(()=>Object.keys(history).filter(s=>salesState==='All states'||data.locations[s].state===salesState),[history,data,salesState])
  const stores=useMemo(()=>ids.map(s=>history[s]),[history,ids])
  const allStores=useMemo(()=>Object.values(history),[history])
  const commercialStores=useMemo(()=>Object.keys(history).filter(s=>commercialState==='All states'||data.locations[s].state===commercialState).map(s=>history[s]),[history,data,commercialState])
  const seasonalStores=useMemo(()=>Object.keys(history).filter(s=>seasonalState==='All states'||data.locations[s].state===seasonalState).map(s=>history[s]),[history,data,seasonalState])
  const dates=useMemo(()=>calendar.map(w=>w[0]),[calendar])
  const salesView=useWindow(dates)
  const commercialView=useWindow(dates)
  const distributionView=useWindow(dates)
  const name=data.categories[index].name
  const weekly=useMemo(()=>calendar.map((_,i)=>{
    const values=available(allStores.map(rows=>rows[i][0]))
    return {value:values.length?values.reduce((a,b)=>a+b,0):null,n:values.length}
  }),[calendar,allStores])
  const stateWeekly=useMemo(()=>calendar.map((_,i)=>{
    const values=available(stores.map(rows=>rows[i][0]))
    return {value:values.length?values.reduce((a,b)=>a+b,0):null,n:values.length}
  }),[calendar,stores])
  const commercial=useMemo(()=>calendar.map((_,i)=>{
    const values=available(commercialStores.map(rows=>rows[i][field+3] as Value))
    return {value:median(values),n:values.length}
  }),[calendar,commercialStores,field])
  const commercialValues=available(commercial.slice(commercialView.start,commercialView.end+1).map(row=>row.value))
  const commercialMax=Math.max(1,...commercialValues)
  const seasonal=useMemo(()=>months.map((_,m)=>{
    const values=seasonalStores.flatMap(rows=>rows.flatMap((row,i)=>calendar[i][1]===m+1&&row[0]!=null?[row[0]]:[]))
    return {value:median(values),n:values.length}
  }),[calendar,seasonalStores])
  const distributionStores=Object.keys(history).filter(s=>distributionState==='All states'||data.locations[s].state===distributionState)
  const observedSales=distributionStores.flatMap(s=>available(history[s].slice(distributionView.start,distributionView.end+1).map(row=>row[0])))
  const selectedId=ids.includes(store)?store:ids[0]
  const selected=history[selectedId]
  const area=(state:string)=>state==='All states'?'All retained stores':stateName(state)+' · Retained stores'
  useEffect(()=>{
    let frame=0
    const update=()=>{
      frame=0
      const section=sectionRef.current
      const selector=document.getElementById('category-selection')
      if(!section||!selector)return
      const header=document.querySelector('header')?.getBoundingClientRect().height??0
      const bounds=section.getBoundingClientRect()
      setShowCategoryButton(selector.getBoundingClientRect().bottom<header && bounds.bottom>header && bounds.top<window.innerHeight)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
    update()
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    return ()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)}
  },[])
  return <div ref={sectionRef} className="data-sections">
    <article>
      <h4>Weekly sales across <em className="chart-scope">{name}</em> stores</h4>
      <p>The original observations refer to individual products, stores and weeks. We sum recorded product sales within each category and store to obtain a separate weekly sales series for each category-store pair.</p>
      <div className="chart-filters"><Range view={salesView}/></div>
      <div className="charthead"><h5>Total recorded units</h5></div>
      <Chart label={name+' · All retained stores · Weekly total of observed units'} height={360} view={salesView}
        traces={[{...line('Observed sales',dates,weekly.map(r=>r.value)),fill:'tozeroy',fillcolor:'rgba(32,92,145,.055)',
          mode:'lines+markers',marker:{size:4,color:blue},customdata:weekly.map(r=>r.n),
          hovertemplate:'%{y:,} units · %{customdata} store(s)<extra></extra>'}]}
        layout={{yaxis:{title:{text:'Units sold'},rangemode:'tozero'}}}/>
      <p className="chart-note">Weekly total of observed units across {Object.keys(history).length} retained stores. Hover to see the number of stores with observations each week.</p>
      <div className="store-exploration">
        <button className="store-toggle" aria-expanded={showStore} onClick={()=>toggle(!showStore)}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h18M5 10v10h14V10M4 10l1-5h14l1 5M9 20v-6h6v6"/></svg>
          {showStore?'Hide state and store view':'Explore states and stores'} <span aria-hidden="true">{showStore?'−':'+'}</span>
        </button>
        {showStore&&<div className="store-panel">
          <div className="controls">
            <Choices label="View" items={['State total','Individual store']} value={detailMode===1?0:1} set={i=>{setDetailMode(i===0?1:0);if(i===1)setSalesState('All states');else if(salesState==='All states')setSalesState(states[1])}}/>
            {detailMode===0
              ? <Select label="Store" items={ids.map(s=>storeLabel(s,data))} index={ids.indexOf(selectedId)} set={i=>choose(ids[i])}/>
              : <Select label="State" items={states.slice(1).map(stateName)} index={Math.max(0,states.indexOf(salesState)-1)} set={i=>setSalesState(states[i+1])}/>}
            <label className="comparison-toggle"><input type="checkbox" checked={compare} onChange={event=>setCompare(event.target.checked)}/>Compare with all retained stores</label>
          </div>
          <div className="store-key"><span>{detailMode===0?'Store '+selectedId:area(salesState)+' ('+stores.length+')'}</span>{compare&&<span>{detailMode===0?'Mean':'Total'} · All retained stores</span>}</div>
          <Chart label={name+' · '+(detailMode===0?'Store '+selectedId:area(salesState))+' · Weekly recorded units'} height={300} view={salesView}
            traces={[
              detailMode===0?{...line('Store '+selectedId,dates,selected.map(r=>r[0])),hovertemplate:'<b>Store '+selectedId+'</b> · %{y:,.0f} units<extra></extra>'}:
                {...line(area(salesState),dates,stateWeekly.map(r=>r.value)),customdata:stateWeekly.map(r=>r.n),
                  hovertemplate:'%{y:,} units · %{customdata} store(s)<extra>'+stateName(salesState)+'</extra>'},
              ...(compare?[{...line((detailMode===0?'Mean':'Total')+' · All retained stores',dates,weekly.map(r=>detailMode===0&&r.value!==null?r.value/r.n:r.value),orange),
                line:{color:orange,width:2,dash:'dash' as const},customdata:weekly.map(r=>r.n),
                hovertemplate:detailMode===0?'%{y:,.2f} units per store · %{customdata} store(s)<extra>Mean · All retained stores</extra>':
                  '%{y:,.0f} units · %{customdata} store(s)<extra>Total · All retained stores</extra>'}]:[])
            ]}
            layout={{yaxis:{title:{text:'Units sold'},rangemode:'tozero'}}}/>
          <p className="chart-note">{detailMode===1?'Weekly total of observed units across retained stores in '+stateName(salesState)+(compare?' and across all retained stores.':'.')+' Hover to see the number of stores.':compare?'Weekly units for the selected store and the mean across stores with observations each week.':'Weekly recorded units for the selected store.'}</p>
        </div>}
      </div>
    </article>
    <article>
      <h4>Sales distribution for <em className="chart-scope">{name}</em></h4>
      <p>Explore how weekly sales vary across retained stores.</p>
      <div className="chart-filters">
        <Select label="State" items={states.map(stateName)} index={states.indexOf(distributionState)} set={i=>setDistributionState(states[i])}/>
        <Range view={distributionView}/>
      </div>
      <div className="charthead"><h5>Distribution of recorded sales</h5></div>
      <Chart label={name+' sales distribution across selected store-weeks'} height={320} zoom={false} empty={!observedSales.length}
        traces={[{type:'histogram',x:observedSales,marker:{color:blue,line:{color:'white',width:.5}},hovertemplate:'Bin center: %{x} units<br>Store-weeks: %{y}<extra></extra>'}]}
        layout={{xaxis:{title:{text:'Recorded units per store-week'}},yaxis:{title:{text:'Store-weeks'},rangemode:'tozero'},bargap:.03}}/>
      <p className="chart-note">Each observation is one retained store in one selected week. Missing observations are excluded. The distribution is descriptive and includes test-period weeks when selected.</p>
    </article>
    <article>
      <h4>Prices and promotions for <em className="chart-scope">{name}</em></h4>
      <p>For each category-store-week, we also summarize the prices and promotional indicators of the recorded products. Products are weighted equally, without using sales from the week being forecast.</p>
      <div className="chart-filters">
        <Select label="Indicator" items={indicators} index={field} set={select}/>
        <Select label="State" items={states.map(stateName)} index={states.indexOf(commercialState)} set={i=>setCommercialState(states[i])}/>
        <Range view={commercialView}/>
      </div>
      <div className="charthead"><h5>{indicators[field]}</h5></div>
      <p className="indicator-description">{indicatorDescriptions[field]}</p>
      <Chart label={name+' · '+area(commercialState)+' · Weekly median · '+indicators[field]+' (%)'} height={340} view={commercialView}
        empty={!commercial.slice(commercialView.start,commercialView.end+1).some(r=>r.n)}
        traces={[{...line(indicators[field],dates,commercial.map(r=>r.value),orange),mode:'lines+markers',
          marker:{size:5,symbol:'diamond'},customdata:commercial.map(r=>r.n),
          hovertemplate:'%{y:.2f}% · %{customdata} stores<extra></extra>'}]}
        layout={{yaxis:{title:{text:'Percentage'},range:[-commercialMax*.05,commercialMax*1.08],zeroline:true,zerolinecolor:'#9CA3AF',zerolinewidth:1}}}/>
      <p className="chart-note">Weekly median across {commercialStores.length} retained stores in the selected area. This comparison does not measure the causal effect of a price change or promotion.</p>
    </article>
    <article>
      <h4>Seasonality for <em className="chart-scope">{name}</em></h4>
      <p>The data cover 156 consecutive weeks, about three years, leaving few annual cycles for model selection and evaluation.</p>
      <div className="controls"><Select label="State" items={states.map(stateName)} index={states.indexOf(seasonalState)} set={i=>setSeasonalState(states[i])}/></div>
      <div className="charthead"><h5>Median recorded sales by month</h5></div>
      <Chart label={name+' · '+area(seasonalState)+' · '+seasonal.reduce((n,m)=>n+m.n,0).toLocaleString('en-US')+' store-weeks'} height={350}
        traces={[{type:'bar',x:months,y:seasonal.map(a=>a.value),marker:{color:blue},customdata:seasonal.map(a=>a.n),
          hovertemplate:'<b>%{x}</b> · %{y:,.2f} units<br>%{customdata} store-weeks<extra></extra>'}]}
        layout={{xaxis:{title:{text:'Month of week ending'}},yaxis:{title:{text:'Median recorded units'}}}}/>
      <p className="chart-note">Median recorded units by month of week ending across {seasonalStores.length} retained stores. Hover to see the number of store-weeks.</p>
    </article>
    {showCategoryButton&&<a className="back-to-category" href="#category-selection"><span aria-hidden="true">↑</span> Change category</a>}
  </div>
}
