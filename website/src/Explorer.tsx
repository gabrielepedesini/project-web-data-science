import {useEffect,useRef,useState} from 'react'
import {storeLabel,useFile,type Summary,type Detail} from './data'
import {Range,Select,useWindow} from './Controls'
import {Chart,line,blue} from './Chart'
import Forecasts from './Forecasts'
import History from './History'

export interface SeriesProps {series:Detail,id:string,data:Summary,index:number}
export default function Explorer({data,forecast}:{data:Summary,forecast:boolean}){
  const [index,category]=useState(-1)
  const [detailIndex,setDetailIndex]=useState(1)
  const [id,store]=useState('10019')
  const [notice,setNotice]=useState('')
  const [showForecastStore,setShowForecastStore]=useState(false)
  const [showForecastCategory,setShowForecastCategory]=useState(false)
  const pendingCategory=useRef<string|null>(null)
  const cat=data.categories[index<0?detailIndex:index]
  const file=useFile<Detail>(cat.slug)
  const a=useFile<Detail>(data.categories[0].slug)
  const b=useFile<Detail>(data.categories[1].slug)
  const c=useFile<Detail>(data.categories[2].slug)
  const d=useFile<Detail>(data.categories[3].slug)
  const allFiles=[a,b,c,d]
  const allSeries=allFiles.flatMap(item=>item?.data?[item.data]:[])
  const stores=Object.keys(cat.stores)
  const selected=stores.includes(id)?id:stores[0]
  useEffect(()=>{
    if(file?.data && pendingCategory.current===cat.slug){
      pendingCategory.current=null
      setNotice(cat.name)
    }
  },[file,cat])
  useEffect(()=>{
    if(!notice)return
    const timer=window.setTimeout(()=>setNotice(''),3500)
    return ()=>window.clearTimeout(timer)
  },[notice])
  useEffect(()=>{
    if(!forecast)return
    let frame=0
    const update=()=>{
      frame=0
      const selector=document.getElementById('forecast-category-selection')
      const section=document.getElementById('forecast-explorer')
      if(!selector||!section)return
      const header=document.querySelector('header')?.getBoundingClientRect().height??0
      const bounds=section.getBoundingClientRect()
      setShowForecastCategory(selector.getBoundingClientRect().bottom<header && bounds.bottom>header && bounds.top<window.innerHeight)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
    update()
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    return ()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)}
  },[forecast])
  return <>
    <div className="section-intro">
      {forecast ? <p>All methods produce rolling one-week forecasts. For each forecast, the models use sales observed up to the preceding week.</p> :
        <p>We use dunnhumby’s <a href="https://www.dunnhumby.com/source-files/" target="_blank" rel="noopener noreferrer"><em>Breakfast at the Frat</em> dataset ↗</a>. The data cover 156 consecutive weeks, from 14 January 2009 to 4 January 2012.</p>}
      {forecast && <div className="information-block"><h4>Information settings and common sample</h4>
        <p>Setting A uses sales history and calendar information. Setting B adds price and promotion summaries for the week being forecast. Setting B therefore assumes that these commercial inputs are known when the forecast is made.</p>
        <p>For a fair comparison, all methods and settings are evaluated on the same valid category-store-weeks, matched by store, forecast week and forecast origin. Naive has no price-and-promotion variant.</p>
      </div>}
    </div>
    <div id={forecast?'forecast-category-selection':'category-selection'} className="controls series">
      {forecast&&<div className="category-context"><span>Explore forecasts</span><small>Choose a category to compare all retained stores</small></div>}
      {!forecast&&<div className="category-context"><span>Explore by category</span><small>Choose a category to update the charts below</small></div>}
      <Select label="Product category" items={['All categories',...data.categories.map(c=>c.name)]} index={index+1} set={value=>{
        const i=value-1
        if(i!==index){pendingCategory.current=i<0?null:data.categories[i].slug;setNotice('');category(i);setShowForecastStore(false)}
      }}/>
    </div>
    {index<0 && allSeries.length!==4 ? <p role="status">{allFiles.find(item=>item?.error)?.error||'Loading weekly observations…'}</p> :
      !file?.data ? <p role="status">{file?.error||'Loading weekly observations…'}</p> :
      forecast ? <div>
        <Forecasts data={data} series={file.data} index={index<0?detailIndex:index} id={selected} aggregate allSeries={index<0?allSeries:undefined}/>
        {index>=0&&<div className="store-exploration">
          <button className="store-toggle" aria-expanded={showForecastStore} aria-controls="forecast-store-panel" onClick={()=>setShowForecastStore(!showForecastStore)}>
            {showForecastStore?'Hide individual store forecasts':'Explore an individual store'} <span aria-hidden="true">{showForecastStore?'−':'+'}</span>
          </button>
          {showForecastStore&&<div className="store-panel" id="forecast-store-panel">
            <Select label="Store" items={stores.map(s=>storeLabel(s,data))} index={stores.indexOf(selected)} set={i=>store(stores[i])}/>
            <Forecasts data={data} series={file.data} index={index} id={selected}/>
          </div>}
        </div>}
      </div> :
      index<0 ? <>
        <AllCategoryHistory series={allSeries}/>
        <div className="information-block"><h3>Explore a single category</h3><p>Select a category to explore stores, prices, promotions and seasonality.</p>
          <Select label="Product category" items={data.categories.map(c=>c.name)} index={detailIndex} set={setDetailIndex}/>
        </div>
        <History key={cat.slug} data={data} series={file.data} index={detailIndex} id={selected}/>
      </> : <History key={cat.slug} data={data} series={file.data} index={index} id={selected}/>}
    <div className="category-notice" role="status" aria-live="polite" aria-atomic="true">
      {notice&&<div><span aria-hidden="true">✓</span><p><strong>Category updated</strong><small>{notice}</small></p></div>}
    </div>
    {forecast&&showForecastCategory&&<a className="back-to-category" href="#forecast-category-selection"><span aria-hidden="true">↑</span> Change category</a>}
  </>
}

function AllCategoryHistory({series}:{series:Detail[]}){
  const dates=series[0].calendar.map(week=>week[0])
  const view=useWindow(dates)
  const totals=dates.map((date,i)=>{
    const values=series.flatMap(category=>Object.values(category.history).map(rows=>rows[i]?.[0]).filter((value):value is number=>value!=null))
    return {value:values.length?values.reduce((sum,value)=>sum+value,0):null,n:values.length,date}
  })
  return <article className="all-category-history">
    <h3>Weekly sales across all categories</h3>
    <p>Recorded units are summed across the four product categories and their retained stores.</p>
    <div className="chart-filters"><Range view={view}/></div>
    <Chart label="All categories · weekly recorded units across retained category-store pairs" height={360} view={view}
      traces={[{...line('Recorded sales',dates,totals.map(row=>row.value)),fill:'tozeroy',fillcolor:'rgba(32,92,145,.055)',mode:'lines+markers',marker:{size:4,color:blue},customdata:totals.map(row=>row.n),hovertemplate:'%{y:,} units · %{customdata} category-store observations<extra></extra>'}]}
      layout={{yaxis:{title:{text:'Units sold'},rangemode:'tozero'}}}/>
    <p className="chart-note">Totals combine units of different products. Categories with larger sales volumes contribute more. Only recorded observations are included; missing observations are not treated as zero.</p>
  </article>
}
