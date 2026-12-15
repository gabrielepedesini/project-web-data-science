import {useState,type ReactNode} from 'react'
import {Chart,line,blue,orange,slate,ink,zero} from './Chart'
import {Checks,Choices,Range,useWindow} from './Controls'
import type {SeriesProps} from './Explorer'
import {methods,type Detail,type Forecast,type Value} from './data'
import type {Data} from 'plotly.js'

const symbols=['square','diamond','diamond','triangle-up','triangle-up','circle','circle']
const glyphs=['■','◆','◆','▲','▲','●','●']
const palette=[slate,blue,orange,blue,orange,blue,orange]
const tooltipNumber=new Intl.NumberFormat('en-US',{maximumFractionDigits:2})
const tooltipValue=(value:Value,signed=false)=>value==null?'—':(signed&&value>0?'+':'')+tooltipNumber.format(value)
export default function Forecasts({series,id,data,index,aggregate=false,allSeries,storeControl}:SeriesProps & {aggregate?:boolean,allSeries?:Detail[],storeControl?:ReactNode}){
  const [setting,set]=useState(1)
  const [models,toggle]=useState([3])
  const rows:Forecast[]=aggregate ? series.forecasts[id].map(reference=>{
    const observations=(allSeries??[series]).flatMap(category=>Object.values(category.forecasts)).flatMap(store=>store.filter(row=>row[0]===reference[0] && row[1]===reference[1] && row[2] && row[3]!=null && Array.from({length:7},(_,i)=>typeof row[4+i*3]==='number').every(Boolean)))
    const sum=(values:number[])=>values.length ? values.reduce((a,b)=>a+b,0) : null
    const variants=Array.from({length:7},(_,i)=>[
      sum(observations.map(row=>row[4+i*3] as number)),observations.length>0,''
    ]).flat()
    return [reference[0],reference[1],observations.length>0,sum(observations.map(row=>row[3] as number)),...variants] as Forecast
  }) : series.forecasts[id]
  const x=rows.map(r=>r[0])
  const view=useWindow(x)
  const {start,end}=view
  const included=rows.slice(start,end+1)
  const n=included.filter(r=>r[2]).length
  const variants=models.flatMap(i=>!i?[0]:setting===2?[2*i-1,2*i]:[2*i-1+setting])
  const actual=rows.map(r=>r[3])
  const selected=variants.map(i=>{
    const values=rows.map(r=>r[2]?r[4+i*3] as Value:null)
    const errors=values.map((v,j)=>v==null||actual[j]==null?null:v-actual[j]!)
    const trace=(error:boolean):Data=>({
      ...line(data.variants[i],x,error?errors:values,palette[i]),mode:'lines+markers',
      marker:{symbol:symbols[i],size:7,color:palette[i],line:{width:1,color:'white'}},
      line:{color:palette[i],width:1.9,dash:!i?'dot':i%2?'dash':'solid'},
      customdata:rows.map((r,j)=>[tooltipValue(values[j]),tooltipValue(errors[j],true),r[2]?'':'<br>Outside common sample']),
      hovertemplate:'<b>'+data.variants[i]+'</b> · %{customdata[0]} units<br>Error · %{customdata[1]} units%{customdata[2]}<extra></extra>'
    })
    return {i,trace,values,errors}
  })
  const categoryName=allSeries?'all categories':data.categories[index].name
  const scope=!variants.length?'Actual sales only':'Common evaluable sample'
  const context=(allSeries?'All categories':data.categories[index].name)+' · '+(aggregate?'All retained stores':'Store '+id)+' · '+scope
  const empty=!selected.some(s=>s.values.slice(start,end+1).some(v=>v!=null))
  const extent=Math.max(1,...selected.flatMap(s=>s.errors.slice(start,end+1).flatMap(v=>v==null?[]:[Math.abs(v)])))*1.1
  const excluded=included.filter(r=>!r[2])
  return <>
    <div className="forecast-filters" aria-label="Forecast filters">
      {storeControl&&<div className="forecast-store-control">{storeControl}</div>}
      <Choices label="Information setting" items={['Setting A','Setting B','Both']} value={setting} set={set}/>
      <Checks label="Forecasting methods" items={methods} values={models} set={toggle}/>
      <Range view={view}/>
    </div>
    <div className="charthead"><h4>{aggregate?'Actual vs. predicted sales across stores for ':'Actual vs. predicted sales for '}<em className="chart-scope">{categoryName}</em></h4></div>
    <div className="key"><span><b>━</b> Actual sales</span>{selected.map(({i})=>
      <span key={i}><b style={{color:palette[i]}}>{!i?'···':i%2?'╌╌':'━'}{glyphs[i]}</b> {data.variants[i]}</span>)}</div>
    <Chart label={'Actual sales and saved forecasts · '+context} height={440} view={view}
      traces={[{...line('Actual',x,actual,ink),mode:'lines+markers',marker:{size:5,color:ink},line:{color:ink,width:2.9},
        customdata:rows.map(r=>r[2]?'':' · Outside common sample'),
        hovertemplate:'<b>Actual</b> · %{y:,.0f} units%{customdata}<extra></extra>'},...selected.map(s=>s.trace(false))]}
      layout={{yaxis:{title:{text:'Units sold'},rangemode:'tozero'}}}/>
    <p className="chart-note">{aggregate ? 'Each weekly total sums actual sales and forecasts over the same common evaluable category-store pairs. The number included may vary by week; missing forecasts are not treated as zero.' : `${n} of ${included.length} selected weeks are in the common sample.`} {allSeries&&'Categories with higher sales contribute more to the total; errors can cancel across categories and stores.'} For each forecast, the models use sales observed up to the preceding week. Once the actual sales for that week are available, they can be used to forecast the next one.</p>
    {!variants.length?<p role="status">Select a model to compare forecasts and errors.</p>:<>
    <div className="charthead"><h4>Weekly forecast errors for <em className="chart-scope">{categoryName}</em></h4></div>
    <Chart label={context+' · Forecast minus actual sales'} view={view} height={255} empty={empty}
      traces={selected.map(s=>({...s.trace(true),hovertemplate:'<b>'+data.variants[s.i]+'</b> · %{y:+,.2f} units<extra></extra>'}))}
      layout={{yaxis:{...zero,title:{text:'Error (units)'},range:[-extent,extent]}}}/>
    <p className="chart-note">{aggregate ? 'Each value is the sum of forecast errors across the common evaluable stores for that week. Positive values indicate overprediction; negative values indicate underprediction.' : 'Each value is the forecast minus actual sales for that week. Positive values indicate overprediction; negative values indicate underprediction.'}</p>
    </>}
    {!aggregate && !!excluded.length && <div className="information-block"><h4>Excluded weeks ({excluded.length})</h4>
      {excluded.map(r=><p key={r[0]}>{r[0]} · {data.variants.flatMap((l,i)=>r[5+i*3]?[]:[l+' — '+(r[6+i*3]??'Missing')]).join(', ')}</p>)}
    </div>}
  </>
}
