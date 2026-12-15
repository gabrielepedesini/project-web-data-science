import { useState, useEffect } from 'react'

export type Value = number | null
export type Scores = { n: number, values: [number, Value, number, number][] }
export interface Category {
  name: string
  slug: string
  candidates: number
  scores: Scores
  stores: Record<string, Scores>
  changes: Value[]
}
type Phase = { elapsed_seconds: number, recorded_utc: string }
export interface Summary {
  locations: Record<string,{name:string,city:string,state:string}>
  product_counts: Record<string,number>
  promotion_counts: Record<string,[number,number,number]>
  price_comparison: Record<string,[number,number,number,number]>
  categories: Category[]
  variants: string[]
  pooled: Scores
  equal: number[]
  times: { device: string, validation: Phase, test: Phase }[]
}
export interface Coverage {
  STORE_NUM: string
  observed_weeks: number
  missing_weeks: number
  eligible: boolean
  weeks_below_store_max: number
  max_recorded_products: number
  min_recorded_products: number
  calendar_weeks: number
}
export type Observation = [Value, Value, Value, Value, Value, Value, Value, Value, boolean|null, boolean|null]
export type Forecast = [date:string, origin:string, common:boolean, actual:Value, ...variants:(Value|boolean|string)[]]
export interface Detail {
  calendar: [string, number, number, string][]
  fields: string[]
  coverage: Coverage[]
  history: Record<string, Observation[]>
  forecasts: Record<string, Forecast[]>
}

type Resource = Summary | Detail
const cache = new Map<string,Promise<Resource>>()

function read(name:string) {
  if(!cache.has(name)) cache.set(name,fetch(import.meta.env.BASE_URL+name+'.json')
    .then(async response=>{
      if(!response.ok) throw Error(response.statusText)
      const data = await response.json()
      const valid = name==='summary'
        ? data.locations && data.product_counts && data.promotion_counts && data.price_comparison && data.variants?.length===7 && data.times?.length===7 && data.equal?.length===7 &&
          data.pooled?.values?.length===7 && data.categories?.length===4 &&
          data.categories.every((c:Category)=>c.scores.values.length===7 && Object.keys(c.stores).length)
        : data.calendar?.length===156 && data.coverage?.length &&
          Object.keys(data.history).every(id=>data.history[id].length===156 &&
            data.forecasts[id]?.every((r:Forecast)=>r.length===25))
      if(!valid) throw Error('Invalid export')
      return data
    }).catch(error=>{cache.delete(name);throw error}))
  return cache.get(name)!
}
export function useFile<T extends Resource>(name:string) {
  const [file,setFile] = useState<{name:string,data?:T,error?:string}>()
  useEffect(()=>{
    let current=true
    read(name).then(data=>{if(current)setFile({name,data:data as T})})
      .catch(()=>{if(current)setFile({name,error:'Missing or invalid '+name+'.json. Rebuild the local export and reload.'})})
    return ()=>{current=false}
  },[name])
  return file?.name===name ? file : undefined
}

export const metrics = ['MAE', 'WAPE', 'RMSE', 'Bias']
export const format = (n:Value, i = 0) => n == null ? '—' :
  (i === 3 && n > 0 ? '+' : '') + n.toFixed(2) + (i === 1 ? '%' : '')
export const methods = ['Naive','SARIMAX','XGBoost','Timestral']
const stateNames:Record<string,string>={IN:'Indiana',KY:'Kentucky',OH:'Ohio',TX:'Texas'}
export const stateName=(code:string)=>stateNames[code]??code
export const storeLabel=(id:string,data:Summary)=>{
  const place=data.locations[id]
  const title=(s:string)=>s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
  return place ? id+' · '+title(place.name)+' · '+title(place.city)+', '+stateName(place.state) : id
}
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
export const date=(iso:string)=>formatter.format(Date.parse(iso))
