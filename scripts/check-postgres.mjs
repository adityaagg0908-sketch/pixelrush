// Run the production Postgres migration locally. Never contact real player rooms.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {handler} from '../server/rooms.js'

const pg = new PGlite()
await pg.exec('create role anon; create role authenticated')
for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())
  await pg.exec(readFileSync('supabase/migrations/'+file,'utf8'))
await pg.exec('set role anon')
await assert.rejects(pg.query("insert into public.pixelrush_rooms(room_hash,game,snapshot) values (sha256('test'::bytea),22,'{}')"), /row-level security/)
await assert.rejects(pg.query("select public.pixelrush_room_v1('ABCDEF',22)"),/Invalid PixelRush room/)
const env={NEXT_PUBLIC_SUPABASE_URL:'https://test.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'example'}
const rpc = async (url,options)=>{
  assert.equal(url,'https://test.supabase.co/rest/v1/rpc/pixelrush_room_v1')
  assert.equal(options.headers.apikey,'example')
  const {p_key,p_game,p_revision,p_snapshot}=JSON.parse(options.body)
  const result=await pg.query('select public.pixelrush_room_v1($1,$2,$3,$4) as answer',
    [p_key,p_game,p_revision,p_snapshot===null?null:JSON.stringify(p_snapshot)])
  return Response.json(result.rows[0].answer)
}
const request=(game,body)=>new Request('https://test.local/api/'+(game===21?'race':'duel'),{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,game})})
let t=Date.now()
const clock=Date.now
Date.now=()=>t
const online=async(game,payload,status=200)=>{
  const route=game===21?'/api/race':'/api/duel'
  const res=await handler(route,env,rpc)(request(game,payload))
  const value=await res.json()
  assert.equal(res.status,status,JSON.stringify(value))
  if(status===200)assert.equal(value.backend,'supabase')
  return value
}
for(let game=21;game<=28;game++){
  const host=await online(game,{op:'create'})
  const {code}=host
  const play=(op,ticket,extra={},status=200)=>online(game,{op,code,ticket,backend:'supabase',...extra},status)
  const guest=await play('join')
  assert.equal(guest.id,2)
  assert(!JSON.stringify(guest).includes(host.ticket))
  await play('sync',crypto.randomUUID(),{},game===21?404:410)
  if(game>21){
    await play('join',undefined,{},404)
    await play('start',guest.ticket,{},403)
  }else{
    for(let i=3;i<=8;i++)assert.equal((await play('join')).id,i)
    await play('join',undefined,{},404)
  }
  const start=await play('start',host.ticket)
  assert(start.start>t)
  t=start.start+1000
  if(game===21){
    await play('sync',guest.ticket,{d:65,x:.4,v:65})
    assert.equal((await play('sync',host.ticket)).players[1].d,65)
  }else{
    await Promise.all([play('sync',host.ticket,{changes:[[1,4,8]]}),play('sync',guest.ticket,{changes:[[1,4,1]]})])
    const result=await play('sync',host.ticket)
    assert.deepEqual(result.state.ack,[1,1])
    assert.deepEqual(result.state.masks,[8,1])
    if(game===25){
      for(let i=0;i<5;i++){t+=9500;await play('sync',host.ticket);await play('sync',guest.ticket)}
      const [left,right]=await Promise.all([play('sync',host.ticket),play('sync',guest.ticket)])
      assert(left.state.end)
      assert.deepEqual(left.state.end,right.state.end)
    }else{
      await play('leave',guest.ticket)
      await play('sync',host.ticket,{},410)
    }
  }
  console.log('PostgreSQL match passed for game',game)
}
Date.now=clock
assert.equal((await pg.query('select * from public.pixelrush_rooms')).rows.length,0)
assert.equal((await pg.query('delete from public.pixelrush_rooms')).affectedRows,0)
assert.equal((await pg.query("select public.pixelrush_room_v1(repeat('a',64),22) as result")).rows[0].result.missing,true)
await pg.exec('set role authenticated')
await assert.rejects(pg.query('select * from public.pixelrush_rooms'),/permission denied/)
await pg.exec('set role anon')
const fallback=async (url,opts)=>{
 if(url instanceof Request){
   assert.equal(url.url,'https://gameverse-neon-84.biggersmile64.chatgpt.site/api/race')
   assert(!url.headers.has('apikey'))
   return Response.json({id:1})
 }
 return Response.json({code:'PGRST202'},{status:404})
}
for(const config of [{},env]){
 const original=await handler('/api/race',config,fallback)(request(21,{op:'create'}))
 assert.equal((await original.json()).backend,'d1')
}
await pg.exec('reset role')
assert.equal((await pg.query('select count(*)::int as n from public.pixelrush_rooms')).rows[0].n,2)
await pg.exec("update public.pixelrush_rooms set created_at=now()-interval '30 minutes'")
await online(21,{op:'create'})
assert.equal((await pg.query('select count(*)::int as n from public.pixelrush_rooms')).rows[0].n,1)
await pg.close()
console.log('Direct access denied, expiry, concurrency, both fallback paths and match results verified')
