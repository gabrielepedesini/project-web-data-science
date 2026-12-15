import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'

const documents = ['latex/technical-report.pdf','presentation/presentation.pdf','latex/ai-use-and-error-analysis.pdf']
const files = ['summary','bag_snacks','cold_cereal','frozen_pizza','oral_hygiene_products']
const dataDir = 'deploy-assets/data'
const documentPath = (doc: string) => 'deploy-assets/'+doc

export default defineConfig(({ command }) => {
  const missing = [...files.map(name=>dataDir+'/'+name+'.json'), ...documents.map(documentPath)].filter(path=>!existsSync(path))
  if (missing.length) throw Error('Missing website assets: '+missing.join(', ')+'. See website/README.md.')
  return {
    base: './',
    publicDir: command === 'serve' ? dataDir : false,
    build: { outDir:'dist' },
    plugins: [{
      name: 'website-assets',
      configureServer(server) {
        for (const doc of documents) {
          server.middlewares.use('/'+doc, (_,res)=>{
            res.setHeader('Content-Type','application/pdf')
            res.end(readFileSync(documentPath(doc)))
          })
        }
      },
      generateBundle() {
        this.emitFile({ type:'asset', fileName:'octicons-LICENSE.txt', source:readFileSync('src/octicons-LICENSE.txt') })
        for (const doc of documents) {
          this.emitFile({ type:'asset', fileName:doc, source:readFileSync(documentPath(doc)) })
        }
        for (const name of files) {
          this.emitFile({ type:'asset', fileName:name+'.json', source:readFileSync(dataDir+'/'+name+'.json') })
        }
        for (const font of ['inter', 'space-grotesk']) {
          this.emitFile({ type:'asset', fileName:font+'-LICENSE.txt', source:readFileSync('node_modules/@fontsource-variable/'+font+'/LICENSE') })
        }
      }
    }]
  }
})
