import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'

const documents = ['latex/technical-report.pdf','presentation/presentation.pdf','latex/ai-use-and-error-analysis.pdf']
const files = ['summary', 'bag_snacks', 'cold_cereal', 'frozen_pizza', 'oral_hygiene_products']

export default defineConfig(({ mode, command }) => {
  const local = mode === 'private'
  if (local && files.some(name => !existsSync('local-data/'+name+'.json')))
    throw Error('Run scripts/export.py before using private mode')
  return {
    base: './',
    publicDir: local && command === 'serve' ? 'local-data' : false,
    define: { __PRIVATE__: JSON.stringify(local) },
    build: { outDir: local ? 'private-build' : 'dist' },
    plugins: [{
      name: 'block-data-publication',
      configureServer(server) {
        if (local) for (const doc of documents) {
          server.middlewares.use('/'+doc, (_,res)=>{
            res.setHeader('Content-Type','application/pdf')
            res.end(readFileSync('../'+doc))
          })
        }
      },
      generateBundle() {
        this.emitFile({ type:'asset', fileName:'octicons-LICENSE.txt', source:readFileSync('src/octicons-LICENSE.txt') })
        if (local) for (const doc of documents) {
          this.emitFile({ type:'asset', fileName:doc, source:readFileSync('../'+doc) })
        }
        if (local) for (const name of files) {
          this.emitFile({ type:'asset', fileName:name+'.json',
            source: readFileSync('local-data/'+name+'.json') })
        }
        for (const font of ['inter', 'space-grotesk']) {
          this.emitFile({ type:'asset', fileName:font+'-LICENSE.txt',
            source: readFileSync('node_modules/@fontsource-variable/'+font+'/LICENSE') })
        }
      },
      configResolved(config) {
        if (local && (config.build.outDir !== 'private-build' || process.env.CF_PAGES || process.env.GITHUB_ACTIONS))
          throw Error('Private builds are local only. Redistribution rights are unresolved.')
        if (config.publicDir && (!local || command === 'build')) throw Error('Public asset copying is disabled')
      }
    }]
  }
})
