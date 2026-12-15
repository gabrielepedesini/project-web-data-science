import {useState} from 'react'
import {methods,date} from './data'

const models = [
  'Naive predicts the most recent observed weekly sales for each category-store series. It has no price-and-promotion variant.',
  'SARIMAX models each store separately. For each category and information setting, eight orders are compared using validation MAE. The selected order is shared across stores, with parameters fitted separately for each store. Selection requires converged fits and complete validation predictions.',
  'XGBoost fits a global model across eligible stores for each category and setting. It uses store identifiers, calendar variables, sales lags of one, two and four weeks, and the mean of the preceding four weeks. Depth, learning rate and boosting rounds are selected using an absolute-error objective and validation MAE. Models remain fixed within each block while history inputs update.',
  'Timestral is a pretrained time-series model applied zero-shot to each category-store series, using the predictive median as its point forecast. The configured model is mistralai/Timestral-209M. A history of 26, 52 or all available weeks is selected per category, shared by settings A and B, using mean validation MAE.'
]
const measures = [
  'Mean absolute error (MAE) is the average absolute difference between forecast and actual sales, in units. It is our primary measure because it expresses a typical error in the same units as sales.',
  'Weighted absolute percentage error (WAPE) relates total absolute error to total actual sales, expressed as a percentage. It helps compare error relative to sales volume and is undefined when total actual sales are zero.',
  'Root mean squared error (RMSE) also measures error in units, but gives greater weight to large errors. It complements MAE by showing how strongly large misses affect performance.',
  'Bias is the average forecast minus actual sales, in units. It indicates the direction of errors: positive values mean overprediction on average, while negative values mean underprediction. Opposite errors can cancel out.'
]
const measureNames=['Mean absolute error','Weighted absolute percentage error','Root mean squared error','Bias']
const abbreviations=['MAE','WAPE','RMSE','Bias']
function Formula({kind}:{kind:number}){
  const error=<mrow><msub><mover accent="true"><mi>y</mi><mo>^</mo></mover><mi>i</mi></msub><mo>−</mo><msub><mi>y</mi><mi>i</mi></msub></mrow>
  const sum=(value:React.ReactNode)=><mrow><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover>{value}</mrow>
  const absolute=sum(<mrow><mo>|</mo>{error}<mo>|</mo></mrow>)
  const expression=kind===1?<mrow><mn>100</mn><mo>×</mo><mfrac>{absolute}{sum(<msub><mi>y</mi><mi>i</mi></msub>)}</mfrac><mo>%</mo></mrow>:
    kind===2?<msqrt><mfrac><mn>1</mn><mi>n</mi></mfrac>{sum(<msup><mrow><mo>(</mo>{error}<mo>)</mo></mrow><mn>2</mn></msup>)}</msqrt>:
    <mrow><mfrac><mn>1</mn><mi>n</mi></mfrac>{kind===0?absolute:sum(<mrow><mo>(</mo>{error}<mo>)</mo></mrow>)}</mrow>
  return <math display="block" aria-label={abbreviations[kind]+' formula'}><mi mathvariant="normal">{abbreviations[kind]}</mi><mo>=</mo>{expression}</math>
}

// End weeks from the three expanding folds and the final fitting period
const ends=[52,78,104,130]
const week=(n:number)=>date(new Date(Date.UTC(2009,0,14+7*(n-1))).toISOString())
const interval=(a:number,b:number)=>week(a)+' – '+week(b)
export default function Study({nested=false}:{nested?:boolean}){
  const Heading = nested ? 'h4' : 'h3'
  const CardHeading = nested ? 'h5' : 'h4'
  const [fold,focus]=useState(3)
  const [openMethods,setOpenMethods]=useState<string[]>([])
  const end=ends[fold]
  return <>
    <Heading>Training, validation and evaluation</Heading>
    <p>The first 130 weeks are used for model selection and final fitting, while the last 26 weeks are reserved for evaluation.</p>
    <div className="scroll"><div className="folds">
      {ends.map((n,i)=><button key={n} aria-pressed={i===fold} onClick={()=>focus(i)}
        onFocus={()=>focus(i)} onMouseEnter={()=>focus(i)}>
        <b>{i===3?'Final fitting':'Fold '+(i+1)}</b><span className="track">
          <span style={{width:n/156*100+'%'}} title={interval(1,n)}>History 1–{n}</span>
          <span className={i===3?'test':'validate'} title={interval(n+1,n+26)}>{i===3?'Test':'Validate'} {n+1}–{n+26}</span>
        </span>
      </button>)}
    </div></div>
    <div className="boundaries" aria-live="polite">
      <span>History · {interval(1,end)}</span>
      <span>{fold===3?'Test':'Validation'} · {interval(end+1,end+26)}</span>
    </div>
    <p>All methods produce <strong>rolling one-week forecasts</strong>. For each forecast, the models use sales observed up to the preceding week. Once the actual sales for that week are available, they can be used to forecast the next one.</p>
    <div className="study-block">
      <Heading>Information settings</Heading>
      <p>For methods that support external inputs, we compare two information settings.</p>
      <div className="setting-grid">
        <div className="setting-card setting-a"><CardHeading>Setting A</CardHeading><p>Setting A uses sales history and calendar information.</p>
          <ul><li>Past sales <b>Included</b></li><li>Calendar <b>Included</b></li><li>Prices and promotions <b>Not included</b></li></ul></div>
        <div className="setting-card setting-b"><CardHeading>Setting B</CardHeading><p>Setting B adds price and promotion summaries for the week being forecast.</p>
          <ul><li>Past sales <b>Included</b></li><li>Calendar <b>Included</b></li><li>Prices and promotions <b>Included</b></li></ul></div>
      </div>
      <p className="study-note">Setting B therefore assumes that these commercial inputs are known when the forecast is made. Naive has no price-and-promotion variant.</p>
    </div>
    <div className="study-block"><Heading>Forecasting methods</Heading>
      <p className="method-instruction">Hover to explore, or click a card to keep it open.</p>
      <div className="method-grid">{methods.map((method,i)=>{
        const open=openMethods.includes(method)
        return <button className="method-card" key={method} type="button" aria-pressed={open}
          aria-label={method} aria-describedby={'method-description-'+i}
          onClick={()=>setOpenMethods(current=>open ? current.filter(item=>item!==method) : [...current,method])}>
          <span className="method-card-inner">
            <span className="method-face method-front" aria-hidden="true">
              <span className="method-index">Forecasting method <span>{String(i+1).padStart(2,'0')}</span></span>
              <span className="method-name">{method}</span>
              <span className="method-prompt">Explore method <span>↗</span></span>
            </span>
            <span className="method-face method-back">
              <span className="method-back-title" aria-hidden="true">{method}</span>
              <span className="method-description" id={'method-description-'+i}>{models[i]}</span>
              <span className="method-back-hint" aria-hidden="true">Click to {open ? 'close' : 'keep open'}</span>
            </span>
          </span>
        </button>
      })}</div>
    </div>
    <div className="study-block"><Heading>Evaluation measures</Heading>
      <p>In the formulas below, y represents actual sales, ŷ represents forecast sales, and n is the number of evaluated observations. The index i identifies each category, store and week.</p>
      <div className="measure-grid">{measureNames.map((name,i)=><article className="measure-card" key={name}>
        <div className="measure-heading"><CardHeading>{abbreviations[i]}</CardHeading><span>{name}</span></div>
        <div className="formula"><Formula kind={i}/></div><p>{measures[i]}</p>
      </article>)}</div>
      <p className="study-note">Lower MAE, WAPE and RMSE indicate more accurate forecasts; bias is interpreted by its sign and distance from zero.</p>
    </div>
  </>
}
