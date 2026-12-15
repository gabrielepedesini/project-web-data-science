import { useEffect, useLayoutEffect, type MouseEvent, useRef, useState, lazy, Suspense, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useFile, date, methods, type Summary, type Detail } from './data'
import Study from './Study'
import githubMark from './github.svg'
import logo from '../W&DS_logo.png'
import './style.css'

const Explorer = __PRIVATE__ ? lazy(()=>import('./Explorer')) : ()=>null
const Results = __PRIVATE__ ? lazy(()=>import('./Results')) : ()=>null
const sections = ['Overview','Data Exploration','Experimental Design','Forecast Explorer','Results','Resources']
const ids = ['overview','data-explorer','experimental-design','forecast-explorer','results','resources']
const pages = __PRIVATE__ ? [1,3,4] : [2,5]
const navigation = ['','Data','Study design','Forecasts','Results','Resources']
const repo = 'https://github.com/gabrielepedesini/project-web-data-science'
const base = __PRIVATE__ ? './' : repo+'/blob/main/'
const links = [
  ['Technical report',base+'latex/technical-report.pdf'],
  ['Presentation',base+'presentation/presentation.pdf'],
  ['AI-use and error-analysis document',base+'latex/ai-use-and-error-analysis.pdf'],
]
function Resource({index}:{index:number}) {
  return <a target="_blank" rel="noopener noreferrer" href={links[index][1]}>{links[index][0]} <span aria-hidden="true">↗</span></a>
}

function WeeklyProfile({series}:{series:Detail}){
  const rows=series.forecasts['10019']
  const actual=rows.map(row=>row[3])
  const predicted=rows.map(row=>row[2]?row[22] as number|null:null)
  const max=Math.max(...actual.concat(predicted).filter((v):v is number=>v!=null))
  const [week,choose]=useState(rows.length-1)
  const [progress,setProgress]=useState(100)
  const [interacting,setInteracting]=useState(false)
  useEffect(()=>{
    if(interacting||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    let frame=0
    const start=performance.now()
    const animate=(now:number)=>{
      const position=((now-start)%6240)/6240
      setProgress(position*100)
      choose(Math.min(rows.length-1,Math.floor(position*rows.length)))
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
    return ()=>cancelAnimationFrame(frame)
  },[interacting,rows.length])
  const day=date(rows[week][0])
  const description=day+' · Actual '+(actual[week]??'—')+' · Timestral B '+(predicted[week]?.toFixed(2)??'—')+' units'
  const coordinates=(values:(number|null)[])=>values.map((v,i)=>v===null?null:[i*100/(values.length-1),95-v*90/max] as const)
  const lines=(values:(number|null)[])=>{
    const segments:string[][]=[]
    coordinates(values).forEach(point=>{
      if(!point){segments.push([]);return}
      if(!segments.length)segments.push([])
      segments[segments.length-1].push(point.join(','))
    })
    return segments.filter(s=>s.length).map(s=>s.join(' '))
  }
  return <div className="profile">
    <div><strong>Actual vs. predicted sales</strong> · Cold Cereal · Store 10019</div>
    <div className="profile-legend"><span>Actual sales</span><span>Timestral B</span></div>
    <div className={'barcode'+(interacting?' profile-interacting':'')}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><clipPath id="profile-reveal"><rect x="0" y="0" width={interacting?100:progress} height="100"/></clipPath></defs>
        {[25,50,75].map(y=><path key={y} d={`M0 ${y} H100`} stroke="#e1e5e9" strokeWidth=".4" vectorEffect="non-scaling-stroke"/>)}
        <g clipPath="url(#profile-reveal)">{[actual,predicted].map((values,j)=><g key={j} fill={j?'#C65D26':'#172033'} stroke={j?'#C65D26':'#172033'}>
          {lines(values).map((points,i)=><polyline key={i} points={points} fill="none" strokeWidth={j?1.8:2.4} vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>)}
          {coordinates(values).map((p,i)=>p&&<circle key={i} cx={p[0]} cy={p[1]} r=".65" stroke="none"/>)}
        </g>)}</g>
        <path d={`M${interacting?week*100/(rows.length-1):progress} 0 V100`} stroke="#9CA3AF" strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
      </svg>
      <input type="range" min={0} max={rows.length-1} value={week} aria-label="Actual and predicted sales, Cold Cereal, store 10019" aria-valuetext={description}
        onFocus={()=>setInteracting(true)} onPointerDown={()=>setInteracting(true)} onChange={e=>{setInteracting(true);choose(+e.target.value)}} onPointerMove={e=>{
          if(e.pointerType!=='mouse')return
          setInteracting(true)
          const box=e.currentTarget.getBoundingClientRect()
          choose(Math.min(rows.length-1,Math.max(0,Math.round((e.clientX-box.left)*(rows.length-1)/box.width))))
        }}/>
    </div>
    <div><time>{date(rows[0][0])}</time><span>Weekly units</span><time>{date(rows.at(-1)![0])}</time></div>
    <output className="profile-value"><span>{day}</span><span className="actual-value">Actual {actual[week]??'—'}</span><span className="forecast-value">Timestral B {predicted[week]?.toFixed(2)??'—'}</span><span>units</span></output>
  </div>
}

function Navigation(){
  const [active,set] = useState(0)
  const [open,toggle] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  const frame = useRef(0)
  useLayoutEffect(()=>{
    const bar=nav.current!
    const link=bar.querySelector<HTMLElement>('[aria-current]')
    if(!link)return
    const position=()=>{
      bar.style.setProperty('--offset',link.offsetLeft+'px')
      bar.style.setProperty('--length',link.offsetWidth+'px')
    }
    position()
    const observer=new ResizeObserver(position)
    observer.observe(bar)
    observer.observe(link)
    return ()=>observer.disconnect()
  },[active])

  function navigate(event:MouseEvent<HTMLAnchorElement>,i:number){
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return
    const target=document.getElementById(ids[i])
    if(!target)return
    event.preventDefault()
    cancelAnimationFrame(frame.current)
    frame.current=0
    toggle(false)
    set(i)
    const hash='#'+ids[i]
    if(location.hash!==hash)history.pushState(null,'',hash)
    const start=scrollY
    const top=target.getBoundingClientRect().top+start-nav.current!.closest('header')!.offsetHeight
    const distance=Math.max(0,Math.min(top,document.documentElement.scrollHeight-innerHeight))-start
    const duration=Math.min(540,260+Math.abs(distance)*.09)
    const begin=performance.now()
    const finish=()=>{
      frame.current=0
      target.tabIndex=-1
      target.focus({preventScroll:true})
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(distance)<2){
      window.scrollTo({top:start+distance,behavior:'instant'})
      finish()
      return
    }
    const step=(now:number)=>{
      const t=Math.min(1,Math.max(0,(now-begin)/duration))
      const eased=t*t*(3-2*t)
      window.scrollTo({top:start+distance*eased,behavior:'instant'})
      if(t<1)frame.current=requestAnimationFrame(step)
      else finish()
    }
    frame.current=requestAnimationFrame(step)
  }
  useEffect(()=>{
    const update=()=>{
      if(frame.current)return
      const end=scrollY+innerHeight>=document.documentElement.scrollHeight-3
      set(end ? pages.at(-1)! : pages.filter(i=>document.getElementById(ids[i])!.getBoundingClientRect().top<=112).at(-1)??0)
    }
    const interrupt=()=>{
      if(!frame.current)return
      cancelAnimationFrame(frame.current)
      frame.current=0
      update()
    }
    const inputs=['wheel','touchstart','keydown','pointerdown','popstate']
    inputs.forEach(name=>window.addEventListener(name,interrupt,{passive:true}))
    update()
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    return ()=>{
      cancelAnimationFrame(frame.current)
      inputs.forEach(name=>window.removeEventListener(name,interrupt))
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',update)
    }
  },[])
  return <header onKeyDown={e=>{if(e.key==='Escape'){toggle(false);trigger.current?.focus()}}}>
    <div className="wrap mast">
      <a className="mark" href="#overview" onClick={e=>navigate(e,0)} aria-label="Web and Data Science overview"><img src={logo} alt="W&DS"/></a>
      <button ref={trigger} className="menu" aria-expanded={open} aria-controls="sections" onClick={()=>toggle(!open)}>Menu {open?'−':'+'}</button>
      <nav ref={nav} aria-label="Publication" id="sections" className={open?'open':''}>{pages.map(i=>
        <a key={i} href={'#'+ids[i]} onClick={e=>navigate(e,i)} aria-current={active===i?'location':undefined}>{navigation[i]}</a>)}</nav>
      <a className="repo" href={repo} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository (opens in a new tab)" onClick={()=>toggle(false)}>
        <img src={githubMark} width="19" height="19" alt=""/> GitHub
      </a>
    </div>
  </header>
}

class Boundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed ? <p role="alert">Unable to render this section. Check the export and reload.</p> : this.props.children}
}

function App(){
  const file=useFile<Summary>('summary')
  const data=file?.data
  const weekly=useFile<Detail>('cold_cereal')
  const weeks=weekly?.data?.calendar.filter(w=>w[3]==='test').length
  const pending=<p role="status">{file?.error || 'Loading study data…'}</p>
  useEffect(()=>{
    const id=location.hash.slice(1)
    const target=document.getElementById(id)
    if(!target)return
    if(target instanceof HTMLDetailsElement)target.open=true
    const align=()=>target.scrollIntoView({behavior:'instant'})
    const observer=new ResizeObserver(align)
    observer.observe(document.querySelector('main')!)
    const stop=()=>observer.disconnect()
    const events=['pointerdown','keydown','wheel','touchstart']
    events.forEach(event=>window.addEventListener(event,stop,{once:true}))
    window.addEventListener('hashchange',stop,{once:true})
    const t=setTimeout(stop,4000)
    return ()=>{
      stop();clearTimeout(t)
      events.forEach(event=>window.removeEventListener(event,stop))
      window.removeEventListener('hashchange',stop)
    }
  },[])
  return <>
    <a className="skip" href="#main">Skip navigation</a><Navigation/>
    <main className="wrap" id="main">
      <section id="overview">
        <div className={__PRIVATE__?'intro':'intro public'}>
          <div>
            <h1>Time Series Forecasting <span>of Store-Level Retail Sales</span></h1>
            <div className="authors"><span className="authors-label">Authors</span><span className="author-name">Stefan Calugaru</span><span className="author-divider" aria-hidden="true"></span><span className="author-name">Gabriele Pedesini</span></div>
            <div className="links report-link"><Resource index={0}/><a target="_blank" rel="noopener noreferrer" href={links[2][1]}>AI use &amp; errors <span aria-hidden="true">↗</span></a></div>
          </div>
          {__PRIVATE__&&<div>{weekly?.data?<WeeklyProfile series={weekly.data}/>:<p role="status">{weekly?.error||'Loading weekly sales…'}</p>}</div>}
        </div>
        <div className="question">
          <div className="kicker">Research question</div>
          <p>Which forecasting method <strong>most accurately predicts weekly category sales in individual stores</strong>, and does knowing future prices and promotions <strong>improve forecast accuracy?</strong></p>
        </div>
        {__PRIVATE__ ? <dl>{[[data?.categories.length,'Product categories'],[methods.length,'Forecasting methods'],[weeks,'Test weeks'],[data?.pooled.n.toLocaleString('en-US'),'Common evaluable observations']].map(([n,label])=>
          <div key={label}><dt>{label}</dt><dd>{n??'—'}</dd></div>)}</dl> :
          <p>Data views are disabled pending redistribution approval.</p>}
      </section>
      {pages.filter(i=>i!==5).map(i=><section id={ids[i]} key={i} aria-labelledby={ids[i]+'-title'}>
        <h2 className={__PRIVATE__ ? 'main-section-title' : undefined} id={ids[i]+'-title'}>{sections[i]}</h2>
        <Boundary><Suspense fallback={pending}>
          {i===2 ? <Study/> :
           !data ? pending : i===4 ? <Results data={data}/> : <Explorer data={data} forecast={i===3}/>}
        </Suspense></Boundary>
        {i===1 && <div id="experimental-design" className="protocol" role="region" aria-labelledby="protocol-title">
          <div className="protocol-heading">
            <h3 id="protocol-title">Experimental design &amp; methods</h3>
          </div>
          <Study nested/>
        </div>}
      </section>)}
    </main>
    <footer id="resources" aria-label="Resources" className="site-footer">
      <div className="wrap footer-inner">
        <div className="footer-research">
          <div className="footer-logo"><img src={logo} alt="W&DS"/></div>
          <span className="footer-label">Research question</span>
          <p>Which forecasting method most accurately predicts weekly category sales in individual stores, and does knowing future prices and promotions improve forecast accuracy?</p>
        </div>
        <div className="footer-links">
          <div><span className="footer-label">Project resources</span><div className="footer-link-list">{links.map(([name],j)=><Resource index={j} key={name}/>)}</div></div>
          <div><span className="footer-label">Explore the code</span><a className="footer-repo" href={repo} target="_blank" rel="noopener noreferrer"><img src={githubMark} alt="" width="19" height="19"/>GitHub repository <span aria-hidden="true">↗</span></a></div>
        </div>
        <div className="footer-bottom"><span>Time Series Forecasting of Store-Level Retail Sales</span><span>Stefan Calugaru &amp; Gabriele Pedesini</span></div>
      </div>
    </footer>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
