import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const data = ['summary','bag_snacks','cold_cereal','frozen_pizza','oral_hygiene_products']
const copies = [
  ...data.map(name=>['local-data/'+name+'.json','deploy-assets/data/'+name+'.json'])
]
const missing = copies.map(([source])=>source).filter(source=>!existsSync(source))
if (missing.length) throw Error('Missing source files: '+missing.join(', '))
for (const [source,destination] of copies) {
  mkdirSync(dirname(destination),{recursive:true})
  copyFileSync(source,destination)
  console.log(join(destination))
}
