import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {assets} from './assets.mjs'
const mime={js:'text/javascript',txt:'text/plain',html:'text/html',css:'text/css',webp:'image/webp',svg:'image/svg+xml',xml:'application/xml'}
const images={}
// Vercel serves these files directly. Keep the Worker bundle outside public/.
mkdirSync('public',{recursive:true})
for(const f of assets){
  const type=mime[f.split('.').pop()]
  if(!type)throw Error(f)
  const bytes=readFileSync(f)
  writeFileSync('public/'+f,bytes)
  images['/'+f]=[type,bytes.toString('base64')]
}
mkdirSync('dist/server',{recursive:true})
const runtime=['duels.js','match.js','worker/duel.js','worker/index.js'].map(p=>readFileSync(p,'utf8')).join('\n')
writeFileSync('dist/server/index.js',runtime+'\nconst assets='+JSON.stringify(images)+';\n')

// Vercel and Cloudflare execute exactly the same multiplayer rules.
// Deployment-specific key material never goes in public/ or the Git tree.
import {randomBytes} from 'node:crypto'
const schema=['0000_racing.sql','0001_duel_rooms.sql'].map(name=>readFileSync('drizzle/'+name,'utf8')).join('\n')
writeFileSync('dist/server/rooms.mjs',runtime+'\nconst assets={};\n'+
  'export const schema='+JSON.stringify(schema)+';\n'+
  'export const deploymentKey='+JSON.stringify(randomBytes(32).toString('hex'))+';\n',{mode:0o600})
