const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const deny=(error,status=400)=>reply({error},status)
const digits='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeGen=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>digits[v%32]).join('')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0))
const ttl=1200000
async function race(req,db){
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return deny('Use a game client.',405)
  if(req.headers.get('sec-fetch-site')==='cross-site'||Number(req.headers.get('content-length'))>1200)return deny('Invalid request.')
  let body
  try{body=await req.json()}catch{return deny('Invalid message.')}
  if(!body||typeof body!=='object')return deny('Invalid message.')
  const now=Date.now(),sql=(q,...args)=>db.prepare(q).bind(...args)
  let {op,code,ticket}=body
  const newUser=op==='create'||op==='join'
  if(newUser)ticket=crypto.randomUUID()
  if(op==='create'){
    code=codeGen()
    await db.batch([
      sql('DELETE FROM races WHERE created < ?',now-ttl),
      sql('INSERT INTO races(code,created) VALUES (?,?)',code,now),
      sql('INSERT INTO drivers(code,seat,ticket,seen) VALUES (?,1,?,?)',code,ticket,now)
    ])
  }
  if(typeof code!=='string'||!/^[A-Z2-9]{6}$/.test(code)||typeof ticket!=='string'||ticket.length!==36)return deny('Check the six-character code.')
  if(op==='join'){
    await db.batch([
      sql('DELETE FROM drivers WHERE code=? AND seat>1 AND seen<? AND EXISTS(SELECT 1 FROM races WHERE code=? AND start=0)',code,now-25000,code),
      sql(`INSERT INTO drivers(code,seat,ticket,seen)
        SELECT ?,n,?,? FROM (SELECT 2 AS n UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8)
        WHERE n NOT IN (SELECT seat FROM drivers WHERE code=?)
        AND EXISTS (SELECT 1 FROM races WHERE code=? AND start=0 AND created>? AND EXISTS(SELECT 1 FROM drivers WHERE code=? AND seat=1 AND seen>?))
        ORDER BY n LIMIT 1`,code,ticket,now,code,code,now-ttl+150000,code,now-25000)
    ])
  }
  const me=await sql('SELECT seat,start,created,dist,finish,seen FROM races JOIN drivers USING(code) WHERE code=? AND ticket=? AND created>?',code,ticket,now-ttl).first()
  if(!me)return deny(newUser?'Room unavailable. Check the code, or ask the host for a new room.':'This room has closed.',404)
  if(op==='leave'){
    if(!me.start)await (me.seat===1?sql('DELETE FROM races WHERE code=? AND start=0',code):sql('DELETE FROM drivers WHERE code=? AND ticket=? AND EXISTS(SELECT 1 FROM races WHERE code=? AND start=0)',code,ticket,code)).run()
    return reply({ok:true})
  }
  if(op==='start'&&me.seat===1&&!me.start){
    if(me.created<now-ttl+150000)return deny('Room timed out. Create a new one.')
    await db.batch([
      sql('DELETE FROM drivers WHERE code=? AND seat>1 AND seen<?',code,now-20000),
      sql('UPDATE races SET start=? WHERE code=? AND start=0 AND (SELECT count(*) FROM drivers WHERE code=?)>=2',now+5000,code,code)
    ])
  }
  const batch=[]
  if(me.start&&now>=me.start&&!me.finish&&op==='sync'){
    const elapsed=Math.min(now-me.start,120000)
    const d=clamp(body.d,me.dist,Math.min(3000,elapsed*.098+2,me.dist+Math.max(0,now-me.seen)*.098+100))
    const finish=d>=3000?Math.round(clamp(body.finish,Math.max(30500,elapsed-2000),elapsed)):0
    batch.push(sql('UPDATE drivers SET seen=?,dist=?,lane=?,speed=?,finish=? WHERE code=? AND ticket=? AND finish=0 AND dist<=?',now,d,clamp(body.x,-1.2,1.2),clamp(body.v,0,97),finish,code,ticket,d))
  }else if(!me.start&&!newUser){
    batch.push(sql('UPDATE drivers SET seen=? WHERE code=? AND ticket=?',now,code,ticket))
  }
  batch.push(sql('SELECT seat AS id,dist AS d,lane AS x,speed AS v,finish,seen,start FROM drivers JOIN races USING(code) WHERE code=? ORDER BY seat',code))
  const rows=(await db.batch(batch)).at(-1).results
  const start=rows[0]?.start||0
  if(!rows.length||(!start&&rows[0].seen<now-25000))return deny('Host disconnected. Start a new room.',410)
  const players=rows.filter(p=>start||p.seen>=now-20000).map(({start:_,...p})=>p)
  return reply({code,id:me.seat,now:Date.now(),start,players,...(newUser?{ticket}:{})})
}
export default {
  async fetch(req,env){
    const path=new URL(req.url).pathname
    if(path==='/api/duel'){
      try{return await duel(req,env.DB)}catch{return deny('Connection interrupted. Please retry.',503)}
    }
    if(path==='/api/race'){
      try{return await race(req,env.DB)}catch{return deny('Connection interrupted. Please retry.',503)}
    }
    const item=assets[path==='/'?'/index.html':path]
    if(!item)return new Response('Not found',{status:404})
    return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(item[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':item[0]+(item[0].startsWith('text/')?'; charset=utf-8':''),'Cache-Control':path.endsWith('.webp')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'}})
  }
}
