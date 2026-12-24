// Exercise the real page scripts, timers and Worker with two separate clients.
// Only DOM/canvas and the network transport/clock are replaced.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {testDB} from './test-db.mjs'
import worker from '../dist/server/index.js'
const {mem,DB}=testDB()
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script src=([^>]+)>/g)]
  .map(([,name])=>new vm.Script(fs.readFileSync(name,'utf8'),{filename:name}))
let now=5000000
Date.now=()=>now
const origin='https://pixel.test'
function client(search='',dropJoin=false){
 const elements={},timers=new Map(),evt={},pads=[]
 let id=0,frame,invite
 const draw=new Proxy({},{get:()=>()=>({addColorStop(){}})})
 const el=s=>elements[s]??={textContent:'',value:'',style:{setProperty(){}},getContext:()=>draw,querySelectorAll:key=>key==='[data-key]'?pads:[],
   classList:{add(){},remove(){},toggle(){}},showModal(){},append(){},prepend(){},focus(){},setPointerCapture(){},insertBefore(){}}
 for(let k=0;k<4;k++)pads.push(el('pad'+k))
 const env=vm.createContext({
   Image:class{},document:{querySelector:el,createElement:()=>el('.seat-tag'),addEventListener:(type,fn)=>evt[type]=fn},
   window:{addEventListener(){}},navigator:{clipboard:{writeText:v=>{invite=v}}},history:{replaceState(){}},localStorage:{},console,
   requestAnimationFrame:f=>frame=f,cancelAnimationFrame(){frame=null},setTimeout:(f,t)=>{timers.set(++id,[f,t+now]);return id},clearTimeout:i=>timers.delete(i),
   crypto,URLSearchParams,location:{origin,search,pathname:'/'},AbortController,AbortSignal,performance:{now:()=>now},
   fetch:async(path,init)=>{
     const response=await worker.fetch(new Request(origin+path,init),{DB})
     if(dropJoin&&JSON.parse(init.body).op==='join'){
       dropJoin=false
       throw new DOMException('Lost join response','TimeoutError')
     }
     return response
   }
 })
 const run=code=>vm.runInContext(code,env)
 for(const s of scripts)s.runInContext(env)
 return {run,el,
  async invite(){await el('#copy').onclick({currentTarget:el('#copy')});return new URL(invite)},
  async tick(){
   for(const [k,[f,t]] of [...timers])if(now>=t){timers.delete(k);await f()}
   if(frame)frame(now)
  },
  key(code,down=true){evt[down?'keydown':'keyup']({code,preventDefault(){}})},
  tap(k,down=true){pads[k][down?'onpointerdown':'onpointerup']({pointerId:k,preventDefault(){}})}
 }
}
const query=mem.prepare('SELECT state FROM duel_rooms WHERE code=?')
const state=code=>JSON.parse(query.get(code).state)
async function api(payload,status=200){
 const r=await worker.fetch(new Request(origin+'/api/duel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),{DB})
 const data=await r.json()
 assert.equal(r.status,status,data.error)
 return data
}
for(let game=22;game<=28;game++){
 const local=client()
 local.run('launch('+game+')')
 local.el('#local').onclick()
 await local.tick()
 local.run('stop()')
 const a=client()
 a.run('category="Multiplayer";filter()')
 assert.equal(a.el('.grid').innerHTML.split('2P Online').length-1,7)
 a.run('launch('+game+')')
 await a.el('#create').onclick()
 const url=await a.invite(),code=url.searchParams.get('room')
 assert.match(code,/^[A-Z2-9]{6}$/)
 assert.equal(+url.searchParams.get('game'),game)
 assert.equal(a.el('#start').disabled,true)
 const b=client(url.search,game===22)
 assert.equal(b.el('#code').value,code)
 assert.equal(b.el('#title').textContent,a.el('#title').textContent)
 await b.el('.join').onsubmit({preventDefault(){}})
 const tick=async(milliseconds=50)=>{now+=milliseconds;await Promise.all([a.tick(),b.tick()])}
 await tick(10)
 await tick(1050)
 assert.equal(a.el('#start').disabled,false)
 await a.el('#start').onclick()
 await tick(1050)
 assert.match(a.el('.seat-tag').textContent,/P1/)
 assert.match(b.el('.seat-tag').textContent,/P2/)
 for(let i=0;i<145;i++){
   if(i===70){a.key('KeyW');b.tap(3)}
   if(i===82){a.key('KeyW',false);b.tap(3,false)}
   if(i===85){a.key('ArrowLeft');b.key('KeyD')}
   await tick()
 }
 const snap=state(code)
 assert.deepEqual(snap.ack,[3,3])
 assert.deepEqual(snap.masks,[1,8])
 assert(snap.frame>380)
 for(const p of snap.game.players)assert(Object.values(p).every(v=>v!==null))
 // Play out two different wins and make sure both sides share the outcome.
 if(game===25||game===26){
    if(game===25){b.key('KeyD',false);a.key('ArrowLeft',false);a.tap(3)}
    for(let i=0;i<450;i++){
      await tick(150)
      if(a.el('#summary').textContent&&b.el('#summary').textContent)break
    }
    const end=state(code).end
    assert.equal(end.w,game===25?0:1)
    for(const [seat,c] of [a,b].entries()){
      assert.equal(c.el('#summary').textContent,end.text)
      assert.equal(c.run('data.scores.length'),seat===end.w?1:0)
      assert(c.el('#stage').innerHTML.includes(seat===end.w?'You win!':'Your friend wins!'))
    }
 }else{
   a.run('stop()')
   await tick(1100)
   assert.equal(b.el('#title').textContent,'Room closed')
 }
 console.log(game,local.el('#title').textContent,'local, invite, start and both controls passed')
}
// Room ownership, wrong game, capacity, retries, removal, expiry and time limit.
const game=28,host=await api({op:'create',game}),code=host.code
const act=(op,ticket,extra={},status)=>api({op,game,code,ticket,...extra},status)
await act('start',host.ticket,{},409)
await act('join',undefined,{game:27},404)
const guest=await act('join')
assert(!JSON.stringify(guest).includes(host.ticket))
await act('join',undefined,{},404)
await act('start',guest.ticket,{},403)
await act('leave',guest.ticket)
const reservation=crypto.randomUUID()
const lost=await act('join',undefined,{reservation})
await act('start',host.ticket,{},409)
await act('join',undefined,{reservation:crypto.randomUUID()},404)
const partner=await act('join',undefined,{reservation})
assert.equal(lost.ticket,partner.ticket)
await act('sync',partner.ticket)
await act('sync',guest.ticket,{},410)
const start=await act('start',host.ticket)
now=start.start+150
const move={changes:[[1,4,2]]}
await act('sync',partner.ticket,move)
let next=await act('sync',partner.ticket,move)
assert.deepEqual(next.state.ack,[0,1])
await act('sync',partner.ticket,{changes:[[2,6,32]]},400)
await act('sync',host.ticket,{changes:[[2,10,2]]},409)
for(let k=0;k<30;k++){
 now+=10000
 next=await act('sync',host.ticket)
 await act('sync',partner.ticket)
}
assert.equal(next.state.end.w,-1)
assert.deepEqual(next.state.end,state(code).end)
now+=1200000
await act('sync',host.ticket,{},410)
console.log('Results, ownership, capacity, simultaneous moves, disconnects, retries and expiry passed')
