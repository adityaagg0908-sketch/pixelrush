import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import {assets} from './assets.mjs'
import worker from '../dist/server/index.js'
const mem=new DatabaseSync(':memory:')
mem.exec('PRAGMA foreign_keys=ON')
mem.exec(fs.readFileSync('drizzle/0000_racing.sql','utf8'))
const DB={prepare(q){const stmt=mem.prepare(q);return {bind(...v){return {first:()=>stmt.get(...v),run:()=>stmt.run(...v),results:()=>stmt.all(...v)}}}},batch(seq){return seq.map(s=>({results:s.results()}))}}
let t=Date.now()
Date.now=()=>t
async function api(payload,code=200){
 const r=await worker.fetch(new Request('https://pixel.test/api/race',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),{DB})
 let json=await r.json()
 assert.equal(r.status,code,JSON.stringify(json))
 return json
}
for(let f of assets){
 const r=await worker.fetch(new Request('https://pixel.test/'+(f==='index.html'?'':f)),{DB})
 assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(f))
}
console.log('All deployed assets match source')
const host=await api({op:'create'}),code=host.code
assert.equal(host.id,1);assert.equal(code.length,6)
assert(!(await api({op:'start',code,ticket:host.ticket})).start)
let members=[host]
for(let i=2;i<=8;i++) {
 let m=await api({op:'join',code});assert.equal(m.id,i);members.push(m)
 assert(!JSON.stringify(m.players).includes('ticket'))
}
await api({op:'join',code},404)
const request=(id,op,extra={})=>api({op,code,ticket:members[id-1].ticket,...extra})
assert(!(await request(2,'start')).start)
const start=(await request(1,'start')).start
assert.equal(start,t+5000)
await api({op:'join',code},404)
for(let i=1;i<=8;i++)assert.equal((await request(i,'sync')).start,start)
t=start+1000
await request(3,'sync',{x:.5,v:60,d:60})
let snapshot=await request(4,'sync',{x:-.3,v:40,d:40})
assert.equal(snapshot.players[2].d,60);assert.equal(snapshot.players[3].d,40)
t=start+50000
await request(2,'sync',{x:.1,v:60,d:3000,finish:49900})
assert.equal((await request(1,'sync')).players[1].finish,49900)
t+=1200001;await api({op:'sync',code,ticket:host.ticket},404)
const other=await api({op:'create'})
assert.equal(mem.prepare('select count(*) n from drivers').get().n,1)
await api({op:'leave',code:other.code,ticket:other.ticket})
assert.equal(mem.prepare('select count(*) n from drivers').get().n,0)
console.log('Host, 8 drivers, capacity, shared start, progress, result, expiry and leave passed')
