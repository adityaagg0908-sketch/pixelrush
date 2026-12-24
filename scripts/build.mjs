import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {assets} from './assets.mjs'
const mime={js:'text/javascript',txt:'text/plain',html:'text/html',css:'text/css',webp:'image/webp',svg:'image/svg+xml',xml:'application/xml'}
const images={}
for(const f of assets){
  const type=mime[f.split('.').pop()]
  if(!type)throw Error(f)
  images['/'+f]=[type,readFileSync(f).toString('base64')]
}
mkdirSync('dist/server',{recursive:true})
const runtime=['duels.js','match.js','worker/duel.js','worker/index.js'].map(p=>readFileSync(p,'utf8')).join('\n')
writeFileSync('dist/server/index.js',runtime+'\nconst assets='+JSON.stringify(images)+';\n')
