import {memo,useState} from 'react'
import type {Data,Layout} from 'plotly.js'
import {Chart,colors,ink,grid,zero,slate} from './Chart'
import {Checks,Select} from './Controls'
import {format,methods,metrics,type Summary} from './data'

type Props={data:Summary}
const all=[0,1,2,3]
const indices=[0,1,2,3,4,5,6]
const model=(i:number)=>Math.ceil(i/2)
const y=(i:number)=>!i?0:model(i)+(i%2?-.17:.17)
const yaxis={range:[3.5,-.5],tickmode:'array' as const,tickvals:all,ticktext:methods,showgrid:false}
const axis=(text:string)=>({title:{text},gridcolor:grid,showgrid:true})
const horizontal=(i:number,name:string,value:number):Data=>({
  type:'bar',name,orientation:'h',x:[value],y:[y(i)],width:.298,
  marker:{color:colors[i]},cliponaxis:false,textposition:'outside',textfont:{size:11,color:ink},
  hovertemplate:'<b>'+name+'</b> · %{x:+,.2f} units<extra></extra>'
})
function Accuracy({data}:{data:Summary}){
  const {categories,pooled,variants,equal}=data
  const [scope,setScope]=useState(0)
  const [metric,sort]=useState(0)
  const [asc,direction]=useState(true)
  const group=categories[scope-1]?.scores??pooled
  const value=(i:number)=>metric===4?equal[i]:group.values[i][metric]??Infinity
  const order=[...indices].sort((a,b)=>(value(a)-value(b))*(asc?1:-1))
  const bestMae=Math.min(...group.values.map(row=>row[0]))
  const maeOrder=[...indices].sort((a,b)=>group.values[a][0]-group.values[b][0])
  return <article>
    <div className="charthead"><h3>Overall forecast accuracy</h3>
      <Select label="Aggregation" items={['Pooled observations',...categories.map(c=>c.name)]} index={scope}
        set={n=>{setScope(n);if(metric===4){sort(0);direction(true)}}}/></div>
    <p className="accuracy-intro">MAE is the primary measure: lower values indicate more accurate forecasts. Select a column heading to sort.</p>
    <div className="scroll accuracy-table"><table>
      <caption>{group.n.toLocaleString('en-US')} common store-weeks · WAPE in %, other errors in units</caption>
      <colgroup><col className="accuracy-variant-column"/><col/><col/><col/><col/><col className="accuracy-mean-column"/></colgroup>
      <thead><tr><th>Variant</th>{[...metrics,'Mean category WAPE'].map((m,i)=>
        <th key={m} aria-sort={metric===i?(asc?'ascending':'descending'):'none'}><button disabled={scope>0&&i===4} onClick={()=>{direction(metric===i?!asc:true);sort(i)}}>{m}{scope>0&&i===4?'':metric===i?asc?' ↑':' ↓':' ↕'}</button></th>)}</tr></thead>
      <tbody>{order.map(i=><tr key={i} className={group.values[i][0]===bestMae?'best-mae':undefined}><td><i style={{background:colors[i]}}/>{variants[i]} {group.values[i][0]===bestMae&&<span className="best-mae-label">Lowest MAE</span>}</td>
        {group.values[i].map((v,j)=><td key={j}>{format(v,j)}</td>)}<td>{scope?'—':format(equal[i],1)}</td></tr>)}</tbody>
    </table></div>
    <div className="information-block accuracy-measures"><h4>How to read this table</h4>
      <p>Each row represents a forecasting method and information setting. Setting A uses sales history and calendar information; setting B also assumes that prices and promotions are known in advance. Naive uses the most recent sales and has no setting B.</p>
      <p>The table initially ranks variants by MAE, our primary measure. {scope ? 'For this category, the highlighted row has the lowest MAE across its common evaluable store-weeks.' : `Across the common evaluable observations, ${variants[maeOrder[0]]} has the lowest MAE (${format(group.values[maeOrder[0]][0])} units), followed by ${variants[maeOrder[1]]} (${format(group.values[maeOrder[1]][0])} units).`} The aggregation selector lets you inspect individual categories, and column headings change the sort order.</p>
      {!scope&&<p>Pooled WAPE combines errors and sales across all observations. Mean category WAPE averages the four category WAPEs, giving each category equal weight; the two columns can therefore produce different rankings. Bias shows the direction of average errors, but positive and negative errors can cancel out.</p>}
      <p>These are exploratory results from the saved forecasts. Setting B depends on the assumption that commercial inputs are available at the forecast origin.</p>
    </div>
  </article>
}

function Panels({data,boxes=false}:Props & {boxes?:boolean}){
  const [index,select]=useState(0)
  const [visible,toggle]=useState(all)
  const ids=indices.filter(i=>visible.includes(model(i)))
  return <article>
    <h3>{boxes?'Distribution of store-level forecast errors':'Forecast accuracy by product category'}</h3>
    <div className="controls results-panel-filters">
      <Select label="Category" items={['All categories',...data.categories.map(c=>c.name)]} index={index} set={select}/>
      <Checks items={methods} values={visible} set={toggle} label="Visible series" legend="settings"/>
      <button className="reset" onClick={()=>{select(0);toggle(all)}}>Reset</button>
    </div>
    <div className={index?'':'columns'}>{data.categories.map((cat,j)=>{
      if(index && index!==j+1)return null
      const values=cat.scores.values.map(r=>r[1])
      const stores=Object.entries(cat.stores)
      const traces:Data[]=ids.map(i=>{
        const name=data.variants[i]
        if(boxes) return {
          type:'box',name,orientation:'h',x:stores.map(([,s])=>s.values[i][0]),y:stores.map(()=>y(i)),
          text:stores.map(([id,s])=>'Store '+id+' · '+s.n+' weeks'),width:.285,fillcolor:colors[i],
          marker:{color:ink,symbol:'circle-open',size:5},line:{color:'#485666',width:1},
          boxpoints:'outliers',quartilemethod:'linear',hovertemplate:'<b>'+name+'</b><br>MAE · %{x:,.2f} units<extra></extra>'
        }
        const wape=values[i]
        if(wape==null)return {type:'bar',name,x:[null],y:[y(i)],orientation:'h'}
        const label=wape.toFixed(2)
        return {...horizontal(i,name,wape),text:[wape===Math.min(...values.filter((v):v is number=>v!=null))?'<b>'+label+'</b>':label],
          hovertemplate:'<b>'+name+'</b> · %{x:.2f}%<extra></extra>'}
      })
      return <div key={cat.slug}><h4>{cat.name}</h4>
        <Chart zoom={false} label={cat.name+' · '+(boxes?stores.length+' stores · MAE (units)':cat.scores.n.toLocaleString('en-US')+' store-weeks · WAPE (%)')}
          traces={traces} empty={!ids.length} layout={{barmode:'overlay',boxmode:'overlay',yaxis:{...yaxis,type:'linear'},
            xaxis:boxes?{...axis('Store-level MAE (units sold)'),rangemode:'tozero'}:{...axis('WAPE (%)'),range:[0,32],dtick:5},
            margin:{l:78,r:40,t:8,b:48}}}/>
      </div>
    })}</div>
    {boxes?<p>Each store contributes one value, even if some stores have fewer evaluation weeks than others. In each boxplot, the line marks the median and the box contains the middle 50% of store MAEs, known as the interquartile range (IQR). Whiskers extend to the most extreme observations within 1.5 times the IQR. Circles mark stores beyond them.</p>:
      <p>WAPE expresses total absolute error as a percentage of total actual sales, making errors easier to compare across categories with different sales volumes.</p>}
  </article>
}

function Matrix({data}:{data:Summary}){
  const cats=data.categories
  const limit=Math.max(1,...cats.flatMap(c=>c.changes.map(v=>Math.abs(v??0))))
  const x=methods.slice(1),y=cats.map(c=>c.name)
  const annotations:Layout['annotations']=cats.flatMap((c,j)=>c.changes.map((v,k)=>({
    x:x[k],y:y[j],showarrow:false,text:v==null?'—':(v>0?'+':'')+v.toFixed(1)+'%',
    font:{size:15,color:Math.abs(v??0)/limit>.56?'white':ink}
  })))
  return <article>
    <h3>Impact of price and promotion information</h3>
    <p>MAE reduction from setting A to B (%) &nbsp; = &nbsp; 100 × (MAE A − MAE B) / MAE A</p>
    <div className="scroll"><div className="matrix">
      <Chart label="MAE change with price and promotion information · Blue improves, red worsens" height={345}
        traces={[{type:'heatmap',x,y,z:cats.map(c=>c.changes),xgap:4,ygap:4,zmin:-limit,zmax:limit,
          colorscale:[[0,'#A6324B'],[.5,'#F7F8FA'],[1,'#216B91']],colorbar:{ticksuffix:'%',thickness:13},
          customdata:cats.map(c=>x.map((_,k)=>'MAE A · '+c.scores.values[1+k*2][0].toFixed(2)+' units<br>MAE B · '+c.scores.values[2+k*2][0].toFixed(2)+' units')),
          hovertemplate:'<b>%{y} · %{x}</b><br>%{customdata}<br>MAE reduction · %{z:+.2f}%<extra></extra>'}]}
        layout={{annotations,xaxis:{side:'top'},yaxis:{autorange:'reversed',showgrid:false},margin:{t:38,l:155,r:65,b:10}}}/>
    </div></div>
    <p>A positive value indicates an improvement. The MAE is lower when price and promotion information is included. A negative value indicates that the MAE is higher. This comparison assumes that the commercial information is known at the forecast origin.</p>
  </article>
}

function Bias({data}:Props){
  const [visible,toggle]=useState(all)
  return <article>
    <h3>Mean forecast bias across all categories</h3>
    <div className="controls results-legend-filters"><Checks items={methods} values={visible} set={toggle} legend="settings"/><button className="reset" onClick={()=>toggle(all)}>Reset</button></div>
    <Chart label="Pooled forecast bias · Negative underforecasting / positive overforecasting" height={330}
      empty={!visible.length} traces={indices.filter(i=>visible.includes(model(i))).map(i=>{
        const value=data.pooled.values[i][3]
        return {...horizontal(i,data.variants[i],value),text:[format(value,3)]}
      })} layout={{barmode:'overlay',yaxis,xaxis:{...axis('Forecast bias (units sold)'),...zero,range:[-20,20]}}}/>
    <p>A bias close to zero does not necessarily mean small errors. Overpredictions and underpredictions can cancel each other out.</p>
  </article>
}

function Timing({data}:Props){
  const {times,variants,equal}=data
  const methodColors=[slate,'#C87539','#197D75','#1F5A91']
  const log={...axis('Time (s)'),type:'log' as const,dtick:1,exponentformat:'none' as const}
  return <article>
    <h3>Accuracy and execution time</h3>
    <div className="columns time">
      <div><h4>Training and validation time</h4>
        <Chart label="Recorded validation seconds · Setting A upper / B lower" height={350}
          traces={times.map((t,i)=>{
            const s=t.validation.elapsed_seconds
            return {...horizontal(i,variants[i],s-.1),base:.1,text:[s.toFixed(2)+' s'],
              hovertemplate:'<b>'+variants[i]+'</b> · '+s.toFixed(2)+' s<extra></extra>'}
          })} layout={{barmode:'overlay',yaxis,xaxis:{...log,range:[-1,4.301]},margin:{l:78,r:45,t:12,b:50}}}/>
      </div>
      <div><h4>Test accuracy and time</h4>
        <Chart label="Mean category WAPE · ◆ Setting A / ● Setting B and Naive" height={350}
          traces={times.map((t,i)=>({
            name:variants[i],type:'scatter',mode:'text+markers',text:[variants[i]],
            textposition:i===0?'top right':i%2?'top center':'bottom center',
            marker:{size:10,color:methodColors[model(i)],symbol:i%2?'diamond':'circle'},
            x:[t.test.elapsed_seconds],y:[equal[i]],hovertemplate:'<b>'+variants[i]+'</b><br>Test time · %{x:.2f} s<br>Mean category WAPE · %{y:.2f}%<extra></extra>'
          }))} layout={{xaxis:{...log,range:[Math.log10(.15),Math.log10(1100)]},yaxis:{range:[15.5,25],title:{text:'Mean category WAPE (%)'}}}}/>
      </div>
    </div>
    <p>Training and validation time is shown on the left. The right panel shows test accuracy versus test time. Points closer to the lower-left corner have lower WAPE and shorter times.</p>
    <div className="information-block"><h4>Recorded times and devices</h4><div className="scroll"><table>
      <thead><tr><th>Variant</th><th>Device</th><th>Validation (s)</th><th>Test (s)</th><th>Mean category WAPE</th></tr></thead>
      <tbody>{times.map((t,i)=><tr key={i}><td>{variants[i]}</td><td>{t.device.toUpperCase()}</td>
        <td title={t.validation.recorded_utc}>{t.validation.elapsed_seconds.toFixed(3)}</td>
        <td title={t.test.recorded_utc}>{t.test.elapsed_seconds.toFixed(3)}</td><td>{format(equal[i],1)}</td></tr>)}</tbody>
    </table></div></div>
    <p>Accuracy is the mean of the four category WAPEs, giving each category equal weight.</p>
    <p>Each timing covers all four categories for the indicated setting. SARIMAX compares eight orders, XGBoost evaluates 100 configurations, and Timestral compares three history lengths without retraining the pretrained model. Naive has no parameters to select and its validation reference covers only weeks 105–130.</p>
    <p>Test timing includes final fitting where applicable and forecasting. Data loading and Timestral model loading are excluded. Timestral used CUDA and the other methods used CPU. In the Timestral timing run, history length was selected separately for A and B. The saved forecasts used a shared selection. The recorded times reflect these different procedures and devices.</p>
  </article>
}

export default memo(function Results({data}:Props){
  return <><div className="section-intro"><p>To compare the forecasting methods fairly, we evaluate all of them on the same store-weeks in each category. The overall results combine the four categories.</p></div>
    <Accuracy data={data}/><Panels data={data}/><Matrix data={data}/><Panels data={data} boxes/>
    <Bias data={data}/><Timing data={data}/></>
})
