import {memo,useState} from 'react'
import type {Data} from 'plotly.js'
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
const translucent=(hex:string,opacity:number)=>`rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${opacity})`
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
    <h3>Overall forecast accuracy</h3>
    <div className="chart-filters"><Select label="Aggregation" items={['Pooled observations',...categories.map(c=>c.name)]} index={scope}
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
  const maxWape=Math.max(32,Math.ceil(Math.max(...data.categories.flatMap(c=>c.scores.values.map(r=>r[1]??0)))*1.1/5)*5)
  return <article>
    <h3>{boxes?'Distribution of store-level forecast errors':'Forecast accuracy by product category'}</h3>
    <p className="result-lead">{boxes?'Compare how MAE varies across stores. Lower values indicate smaller errors.':'Compare WAPE across categories. Lower values indicate smaller errors relative to sales.'}</p>
    <div className="controls results-panel-filters">
      <Select label="Category" items={['All categories',...data.categories.map(c=>c.name)]} index={index} set={select}/>
      <Checks items={methods} values={visible} set={toggle} label="Visible series" legend="settings"/>
      <button className="reset" onClick={()=>{select(0);toggle(all)}}>Reset</button>
    </div>
    <div className={index?'result-panels':'columns result-panels'}>{data.categories.map((cat,j)=>{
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
            xaxis:boxes?{...axis('Store-level MAE (units sold)'),rangemode:'tozero'}:{...axis('WAPE (%)'),range:[0,maxWape],dtick:5},
            margin:{l:78,r:40,t:8,b:48}}}/>
      </div>
    })}</div>
    {boxes?<p>Each store contributes one value, even if some stores have fewer evaluation weeks than others. In each boxplot, the line marks the median and the box contains the middle 50% of store MAEs, known as the interquartile range (IQR). Whiskers extend to the most extreme observations within 1.5 times the IQR. Circles mark stores beyond them.</p>:
      <p>WAPE expresses total absolute error as a percentage of total actual sales, making errors easier to compare across categories with different sales volumes.</p>}
  </article>
}

function MethodDistributions({data}:Props){
  const [method,setMethod]=useState(0)
  const [category,setCategory]=useState(0)
  const selected=category ? [data.categories[category-1]] : data.categories
  const variants=method===0?[0]:[method*2-1,method*2]
  const descriptions=[
    'MAE is the average absolute forecast error in units. Boxes show the median and middle 50% of store MAEs; whiskers extend to observations within 1.5 times the interquartile range. Points beyond them are outliers. Lower is better.',
    'WAPE divides total absolute error by total actual sales. Each store contributes one value; WAPE is undefined when its actual sales sum to zero. Lower is better.',
    'RMSE is measured in units and gives more weight to large errors. Each point is one store; the violin illustrates the distribution of store-level values. Lower is better.',
    'Bias is the average forecast minus actual sales. Stores are ordered by bias separately for each setting, so bars at the same rank can represent different stores. Negative values indicate underprediction and positive values indicate overprediction.'
  ]
  const titles=['Store-level MAE','Store-level WAPE','Store-level RMSE','Store-level bias']
  return <article className="method-distributions">
    <h3>Explore results by method</h3>
    <p>Inspect store-level errors for each method across the common evaluable test sample. Settings A and B use the same category-store-weeks. Results are exploratory.</p>
    <div className="chart-filters">
      <Select label="Forecasting method" items={methods} index={method} set={setMethod}/>
      <Select label="Category" items={['All categories',...data.categories.map(c=>c.name)]} index={category} set={setCategory}/>
    </div>
    <div className="key">{variants.map(i=><span key={i}><i style={{background:colors[i]}}/>{data.variants[i]}</span>)}</div>
    {[0,1,2,3].map(metric=><div className="distribution-section" key={metric}>
      <h4>{titles[metric]}</h4><p>{descriptions[metric]}</p>
      <div className={selected.length>1?'columns result-panels':'result-panels'}>{selected.map(cat=>{
        const groups=variants.map(i=>({i,name:data.variants[i],color:colors[i],stores:Object.entries(cat.stores).flatMap(([id,score])=>{
          const value=score.values[i][metric]
          return value==null?[]:[{id,value,n:score.n}]
        })}))
        const traces:Data[]=groups.flatMap(({i,name,color,stores},group)=>{
          const ordered=[...stores].sort((a,b)=>a.value-b.value)
          if(metric===0)return [{type:'box',orientation:'h',x:stores.map(s=>s.value),y:stores.map(()=>name),name,
            boxpoints:'outliers',marker:{color:ink,size:5},line:{color:ink,width:1.5},fillcolor:translucent(color,.45),quartilemethod:'linear',hoverinfo:'skip'} as Data]
          if(metric===1)return [{type:'histogram',x:stores.map(s=>s.value),name,bingroup:'store-wape',opacity:.65,marker:{color,line:{color:'white',width:.5}},hovertemplate:name+'<br>Bin center: %{x:.2f}%<br>Stores: %{y}<extra></extra>'} as Data]
          if(metric===2)return [
            {type:'violin',y:stores.map(s=>s.value),x:stores.map(()=>group),name,points:false,width:.65,
              line:{color},fillcolor:color,opacity:.38,hoverinfo:'skip',spanmode:'hard'} as Data,
            {type:'scatter',mode:'markers',name,x:stores.map((_,j)=>group+(((j*37)%101)/100-.5)*.34),y:stores.map(s=>s.value),
              marker:{color,size:5,opacity:.85},customdata:stores.map(s=>[s.id,s.n]),
              hovertemplate:name+'<br>Store %{customdata[0]}<br>RMSE: %{y:.2f} units<br>%{customdata[1]} weeks<extra></extra>'} as Data]
          return [{type:'bar',x:ordered.map((_,j)=>j+1),y:ordered.map(s=>s.value),name,marker:{color},
            customdata:ordered.map(s=>[s.id,s.n]),hovertemplate:name+'<br>Store %{customdata[0]}<br>Bias: %{y:+.2f} units<br>%{customdata[1]} weeks<extra></extra>'} as Data]
        })
        return <div key={cat.slug}><h4>{cat.name}</h4>
          <Chart label={cat.name+' - '+methods[method]+' - '+titles[metric]} zoom={false} height={200} empty={!groups.some(g=>g.stores.length)} traces={traces}
            layout={{barmode:metric===1?'overlay':metric===3?'group':undefined,
              xaxis:metric===0?{title:{text:'MAE (units)'},rangemode:'tozero'}:metric===1?{title:{text:'WAPE (%)'},rangemode:'tozero'}:metric===2?{tickmode:'array',tickvals:groups.map((_,i)=>i),ticktext:groups.map(g=>g.name),range:[-.6,groups.length-.4]}:{title:{text:'Stores ranked separately'}},
              yaxis:metric===0?{automargin:true}:metric===1?{title:{text:'Stores'},rangemode:'tozero'}:metric===2?{title:{text:'RMSE (units)'},rangemode:'tozero'}:{title:{text:'Bias (units)'},...zero},margin:{l:65,r:20,t:10,b:50}}}/>
          <small>{groups.map(g=>g.name+': '+g.stores.length+' stores'+(metric===1&&g.stores.length<Object.keys(cat.stores).length?' with defined WAPE':'')).join(' | ')}</small>
        </div>
      })}</div>
    </div>)}
    <p className="chart-note">Scores use the shared sample across all seven variants, which may differ from the method-specific samples in the notebooks. Each store contributes one score per setting; the tooltip reports the number of evaluable weeks. Naive has no setting B.</p>
  </article>
}

function Matrix({data}:{data:Summary}){
  const cats=data.categories
  const limit=Math.max(1,...cats.flatMap(c=>c.changes.map(v=>Math.abs(v??0))))
  const cellColor=(value:number|null)=>{
    const amount=Math.abs(value??0)/limit
    const base=[247,248,250],target=(value??0)<0?[166,50,75]:[33,107,145]
    return 'rgb('+base.map((v,i)=>Math.round(v+(target[i]-v)*amount)).join(',')+')'
  }
  return <article>
    <h3>Impact of price and promotion information</h3>
    <p>MAE reduction from setting A to B (%) = 100 &times; (MAE A &minus; MAE B) / MAE A</p>
    <div className="impact-visual"><table className="impact-matrix">
      <caption className="visually-hidden">Change in MAE by category and method. Positive values indicate lower MAE with setting B.</caption>
      <thead><tr><th scope="col"><span className="visually-hidden">Category</span></th>{methods.slice(1).map(name=><th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{cats.map(cat=><tr key={cat.slug}><th scope="row">{cat.name}</th>{cat.changes.map((value,i)=>
        <td key={i} style={{background:cellColor(value),color:Math.abs(value??0)/limit>.56?'white':'#172033'}}
          title={'MAE A: '+cat.scores.values[1+i*2][0].toFixed(2)+' units; MAE B: '+cat.scores.values[2+i*2][0].toFixed(2)+' units'}>
          {value==null?'N/A':(value>0?'+':'')+value.toFixed(1)+'%'}
        </td>)}</tr>)}</tbody>
    </table>
      <div className="impact-scale" aria-label="Color scale: red means higher MAE, blue means lower MAE">
        <div className="impact-scale-bar">{[-20,-10,0,10,20].filter(v=>Math.abs(v)<=limit).map(v=><span key={v} style={{bottom:(v+limit)/(2*limit)*100+'%'}}>{v}</span>)}</div>
        <span className="impact-scale-label">MAE reduction from setting A to B (%)</span>
      </div>
    </div>
    <p className="chart-note">A positive value means lower MAE with price and promotion information; a negative value means higher MAE. This conditional comparison assumes that commercial information is known at the forecast origin.</p>
  </article>
}

function Bias({data}:Props){
  const [visible,toggle]=useState(all)
  const biasLimit=Math.max(20,Math.ceil(Math.max(...data.pooled.values.map(v=>Math.abs(v[3])))*1.15))
  return <article>
    <h3>Mean forecast bias across all categories</h3>
    <div className="controls results-legend-filters"><Checks items={methods} values={visible} set={toggle} legend="settings"/><button className="reset" onClick={()=>toggle(all)}>Reset</button></div>
    <Chart label="Pooled forecast bias · Negative underforecasting / positive overforecasting" height={330}
      empty={!visible.length} traces={indices.filter(i=>visible.includes(model(i))).map(i=>{
        const value=data.pooled.values[i][3]
        return {...horizontal(i,data.variants[i],value),text:[format(value,3)]}
      })} layout={{barmode:'overlay',yaxis,xaxis:{...axis('Forecast bias (units sold)'),...zero,range:[-biasLimit,biasLimit]}}}/>
    <p>A bias close to zero does not necessarily mean small errors. Overpredictions and underpredictions can cancel each other out.</p>
  </article>
}

function Timing({data}:Props){
  const {times,variants,equal}=data
  const methodColors=[slate,'#C87539','#197D75','#1F5A91']
  const log={...axis('Time (s)'),type:'log' as const,dtick:1,exponentformat:'none' as const}
  return <article>
    <h3>Accuracy and execution time</h3>
    <p className="result-lead">Compare accuracy with the recorded procedure times for each method and setting.</p>
    <div className="columns time result-panels">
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

function Conclusions(){
  return <article className="results-conclusions">
    <h3>Conclusions</h3>
    <p>We compared one-week-ahead forecasts for four product categories across the same 7,861 evaluable category-store-weeks. Forecast accuracy depends on the category, and adding price and promotion information often improves accuracy when those inputs are assumed to be known in advance.</p>
    <div className="conclusion-grid">
      <div><h4>Overall accuracy</h4><p>Timestral B had the lowest pooled MAE: 33.21 units, 18.9% below Naive. Its mean category WAPE was 17.19%.</p></div>
      <div><h4>Accuracy and execution time</h4><p>XGBoost B achieved 17.49% mean category WAPE versus 17.19% for Timestral B, with shorter recorded test time (3.84 vs 161.53 seconds). Procedures and devices differed.</p></div>
      <div><h4>The best method varies by category</h4><p>Lowest MAE: XGBoost B for Bag Snacks and Oral Hygiene, Timestral B for Cold Cereal, and SARIMAX B for Frozen Pizza.</p></div>
      <div><h4>Value of commercial information</h4><p>Prices and promotions reduced MAE in 9 of 12 comparisons, including all three methods for Frozen Pizza. The comparison assumes these inputs are known in advance and does not establish a causal effect.</p></div>
    </div>
    <div className="conclusion-limitations"><h4>Limitations</h4>
      <p>The data cover 156 weeks and are inspired by real-world retail. Product availability and future conditions may differ, and advance availability of commercial inputs is unverified.</p>
      <p>Timestral may have seen related data during pretraining; this is unconfirmed. The test period informed development, so results are exploratory and not an independent estimate of generalization.</p>
    </div>
  </article>
}

export default memo(function Results({data}:Props){
  return <><div className="section-intro"><p>To compare the forecasting methods fairly, we evaluate all of them on the same store-weeks in each category. The overall results combine the four categories.</p></div>
    <Accuracy data={data}/><MethodDistributions data={data}/><Panels data={data}/><Matrix data={data}/><Panels data={data} boxes/>
    <Bias data={data}/><Timing data={data}/><Conclusions/></>
})
