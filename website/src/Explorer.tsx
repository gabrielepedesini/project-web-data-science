import {useEffect,useRef,useState} from 'react'
import {stateName,storeLabel,useFile,type Summary,type Detail} from './data'
import {Range,Select,useWindow} from './Controls'
import {Chart,line,blue,orange} from './Chart'
import Forecasts from './Forecasts'
import History from './History'
import Correlations from './Correlations'

export interface SeriesProps {series:Detail,id:string,data:Summary,index:number}
export default function Explorer({data,forecast}:{data:Summary,forecast:boolean}){
  const [index,category]=useState(-1)
  const [detailIndex]=useState(1)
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
      {forecast ? <p>All methods produce rolling one-week forecasts using sales observed up to the preceding week. Setting A uses sales history and calendar information; setting B also uses price and promotion summaries for the forecast week, assuming they are known when the forecast is made. For a fair comparison, all methods and settings are evaluated on the same valid category-store-weeks, matched by store, forecast week and forecast origin. Naive has no price-and-promotion variant.</p> :
        <p>We use dunnhumby's <a href="https://www.dunnhumby.com/source-files/" target="_blank" rel="noopener noreferrer"><em>Breakfast at the Frat</em> dataset &#8599;</a>. The data cover 156 consecutive weeks, from 14 January 2009 to 4 January 2012.</p>}
    </div>
    {!forecast&&<DatasetOverview data={data} series={allSeries} error={allFiles.find(item=>item?.error)?.error}/>}
    <div className="category-analysis-heading"><h3>{forecast?'Forecasts by category':'Detailed category exploration'}</h3><p>{forecast?'Compare forecasts and errors across categories and individual stores.':'Explore weekly sales, sales distributions, prices and promotions for each category.'}</p></div>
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
            <Forecasts data={data} series={file.data} index={index} id={selected} storeControl={<Select label="Store" items={stores.map(s=>storeLabel(s,data))} index={stores.indexOf(selected)} set={i=>store(stores[i])}/>}/>
          </div>}
        </div>}
      </div> :
      index<0 ? <>
        <AllCategoryHistory series={allSeries}/>
        <div className="store-exploration"><a className="store-toggle" href="#category-selection">Explore a single category <span aria-hidden="true">&#8593;</span></a></div>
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
  return <div className="data-sections"><article className="all-category-history">
    <h4>Weekly sales across <em className="chart-scope">all categories</em></h4>
    <p>Recorded units are summed across the four product categories and their retained stores.</p>
    <div className="chart-filters"><Range view={view}/></div>
    <div className="charthead"><h5>Total recorded units</h5></div>
    <Chart label="All categories · weekly recorded units across retained category-store pairs" height={360} view={view}
      traces={[{...line('Recorded sales',dates,totals.map(row=>row.value)),fill:'tozeroy',fillcolor:'rgba(32,92,145,.055)',mode:'lines+markers',marker:{size:4,color:blue},customdata:totals.map(row=>row.n),hovertemplate:'%{y:,} units · %{customdata} category-store observations<extra></extra>'}]}
      layout={{yaxis:{title:{text:'Units sold'},rangemode:'tozero'}}}/>
    <p className="chart-note">Totals combine units of different products. Categories with larger sales volumes contribute more. Only recorded observations are included; missing observations are not treated as zero.</p>
  </article></div>
}

function DatasetOverview({data,series,error}:{data:Summary,series:Detail[],error?:string}){
  const products=Object.entries(data.product_counts).sort((a,b)=>a[1]-b[1])
  const productColors:Record<string,string>={'BAG SNACKS':'#C65D26','COLD CEREAL':'#205C91','FROZEN PIZZA':'#A45169','ORAL HYGIENE PRODUCTS':'#197D75'}
  const stateColors:Record<string,string>={IN:'#205C91',KY:'#A45169',OH:'#197D75',TX:'#C65D26'}
  const states=Object.values(data.locations).reduce<Record<string,number>>((counts,location)=>{
    counts[location.state]=(counts[location.state]??0)+1
    return counts
  },{})
  const locations=Object.entries(states).sort((a,b)=>a[1]-b[1])
  const flags=['TPR_ONLY','DISPLAY','FEATURE']
  const labels=['Price reduction only','In-store display','Promotional flyer']
  const flagColors=[orange,'#bfd9e7','#87919C']
  const flagLabels=['Recorded (1)','Not recorded (0)','Other or missing']
  const priceGroups=Object.entries(data.price_comparison).filter(([,counts])=>counts.some(Boolean)).reverse()
  const priceLabels=['Below base','Equal to base','Above base','Price unavailable']
  const priceColors=['#216B91','#bfd9e7',orange,'#526073']
  return <div className="dataset-overview">
    <h3>Products and stores in the source tables</h3>
    <p>These counts describe the product and store lookup tables, not sales or the stores retained for forecasting.</p>
    <div className="columns result-panels">
      <div><h4>Products by category</h4>
        <Chart label="Distinct products in the product lookup table by category" zoom={false} height={300}
          traces={[{type:'bar',orientation:'h',y:products.map(([name])=>name.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())),x:products.map(([,count])=>count),marker:{color:products.map(([name])=>productColors[name]??blue)},hovertemplate:'%{y}: %{x} products<extra></extra>'}]}
          layout={{xaxis:{range:[0,Math.max(...products.map(([,count])=>count))*1.18]},yaxis:{automargin:true,ticks:'outside',ticklen:9,tickcolor:'rgba(0,0,0,0)'},annotations:products.map(([name,count])=>({x:count,y:name.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()),text:String(count),showarrow:false,xanchor:'left',xshift:9,font:{color:'#172033',size:12}})),margin:{l:155,r:20,t:12,b:30}}}/>
        <p className="dataset-chart-caption">Distinct products (UPCs)</p>
      </div>
      <div><h4>Stores by state</h4>
        <Chart label="Distinct stores in the store lookup table by state" zoom={false} height={300}
          traces={[{type:'bar',orientation:'h',y:locations.map(([state])=>stateName(state)),x:locations.map(([,count])=>count),marker:{color:locations.map(([state])=>stateColors[state]??blue)},hovertemplate:'%{y}: %{x} stores<extra></extra>'}]}
          layout={{xaxis:{range:[0,Math.max(...locations.map(([,count])=>count))*1.18]},yaxis:{automargin:true,ticks:'outside',ticklen:9,tickcolor:'rgba(0,0,0,0)'},annotations:locations.map(([state,count])=>({x:count,y:stateName(state),text:String(count),showarrow:false,xanchor:'left',xshift:9,font:{color:'#172033',size:12}})),margin:{l:90,r:20,t:12,b:30}}}/>
        <p className="dataset-chart-caption">Distinct stores</p>
      </div>
    </div>
    <p className="chart-note">Products are counted by unique UPC; stores are counted by unique store ID. Store lookup counts include stores that may not be eligible for the forecasting comparison.</p>
    <div className="promotion-overview">
      <h3>Promotion indicators in the source data</h3>
      <p>Each bar summarizes one indicator across the original product-store-week sales rows. Indicators can occur together.</p>
      <div className="key">{flagLabels.map((label,i)=><span key={label}><i style={{background:flagColors[i]}}/>{label}</span>)}</div>
      <Chart label="Promotion indicator values as a percentage of original sales rows" height={290} zoom={false}
        traces={flagLabels.map((label,i)=>({type:'bar',orientation:'h',name:label,y:labels,
          x:flags.map(flag=>{const values=data.promotion_counts[flag];return 100*values[i]/values.reduce((a,b)=>a+b,0)}),
          marker:{color:flagColors[i]},text:flags.map(flag=>{const values=data.promotion_counts[flag];const percentage=100*values[i]/values.reduce((a,b)=>a+b,0);return percentage>=4?percentage.toFixed(1)+'%':''}),
          textposition:'inside',insidetextanchor:'middle',hovertemplate:label+': %{x:.2f}%<extra></extra>'}))}
        layout={{barmode:'stack',xaxis:{title:{text:'Percentage of sales rows'},range:[0,100]},yaxis:{automargin:true},margin:{l:155,r:20,t:12,b:50}}}/>
      <p className="chart-note">The denominator is all original sales rows for each indicator. Recorded means the flag equals 1; other or missing values are counted separately. These descriptive shares do not measure promotional effects.</p>
      <div className="charthead"><h4>Recorded price relative to base price</h4></div>
      <p>For each combination of indicators, compare the recorded price with the recorded base price.</p>
      <div className="key">{priceLabels.map((label,i)=><span key={label}><i style={{background:priceColors[i]}}/>{label}</span>)}</div>
      <Chart label="Recorded price relative to base price by promotion indicator combination" height={360} zoom={false}
        traces={priceLabels.map((label,i)=>({type:'bar',orientation:'h',name:label,y:priceGroups.map(([name])=>name),
          x:priceGroups.map(([,counts])=>100*counts[i]/counts.reduce((a,b)=>a+b,0)),
          customdata:priceGroups.map(([,counts])=>[counts[i],counts.reduce((a,b)=>a+b,0)]),
          marker:{color:priceColors[i]},text:priceGroups.map(([,counts])=>{const percentage=100*counts[i]/counts.reduce((a,b)=>a+b,0);return percentage>=10?percentage.toFixed(1)+'%':''}),
          textposition:'inside',insidetextanchor:'middle',hovertemplate:label+': %{x:.2f}%<br>%{customdata[0]:,} of %{customdata[1]:,} rows<extra></extra>'}))}
        layout={{barmode:'stack',xaxis:{title:{text:'Percentage of rows within each combination'},range:[0,100]},yaxis:{automargin:true},margin:{l:155,r:20,t:12,b:55}}}/>
      <p className="chart-note">Each bar uses the original sales rows with that combination as its denominator. Other or unknown combinations are included when present; missing prices are reported separately. The meaning of base price is not verified, and this comparison does not establish a causal effect.</p>
      {series.length === 4 ? <Correlations series={series}/> : <p role="status">{error || 'Loading correlation data...'}</p>}
    </div>
  </div>
}
