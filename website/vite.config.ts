import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'

const files = ['summary','bag_snacks','cold_cereal','frozen_pizza','oral_hygiene_products']
const dataDir = 'deploy-assets/data'

export default defineConfig(({ command }) => {
  const missing = files.map(name=>dataDir+'/'+name+'.json').filter(path=>!existsSync(path))
  if (missing.length) throw Error('Missing website assets: '+missing.join(', ')+'. See website/README.md.')
  return {
    base: './',
    publicDir: command === 'serve' ? dataDir : false,
    build: { outDir:'dist' },
    plugins: [{
      name: 'website-assets',
      generateBundle() {
        this.emitFile({ type:'asset', fileName:'octicons-LICENSE.txt', source:readFileSync('src/octicons-LICENSE.txt') })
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
