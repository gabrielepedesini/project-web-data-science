import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const data = ['summary','bag_snacks','cold_cereal','frozen_pizza','oral_hygiene_products']
const documents = ['latex/technical-report.pdf','presentation/presentation.pdf','latex/ai-use-and-error-analysis.pdf']
const copies = [
  ...data.map(name=>['local-data/'+name+'.json','deploy-assets/data/'+name+'.json']),
  ...documents.map(path=>['../'+path,'deploy-assets/'+path])
]
const missing = copies.map(([source])=>source).filter(source=>!existsSync(source))
if (missing.length) throw Error('Missing source files: '+missing.join(', '))
for (const [source,destination] of copies) {
  mkdirSync(dirname(destination),{recursive:true})
  copyFileSync(source,destination)
  console.log(join(destination))
}
