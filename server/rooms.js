import {createHmac} from 'node:crypto'
import gameServer, {schema, deploymentKey} from '../dist/server/rooms.mjs'
import {roomDB} from './room-db.js'

const legacy = 'https://gameverse-neon-84.biggersmile64.chatgpt.site'
const noStore = {'cache-control':'no-store'}
const json = (value,status=200)=>Response.json(value,{status,headers:noStore})
const missing = Symbol('not configured')

export function handler(path, env=process.env, send=fetch) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/,'')
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url||'') && !!key
  const secret = env.PIXELRUSH_ROOM_SECRET || deploymentKey
  const isRace = path === '/api/race'
  const capability = (game,code)=>createHmac('sha256',secret).update(game+':'+code).digest('hex')
  async function store(game,code,revision=null,snapshot=null) {
    const response = await send(url+'/rest/v1/rpc/pixelrush_room_v1',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(14000),
      headers:{apikey:key,'content-type':'application/json'},
      body:JSON.stringify({p_key:capability(game,code),p_game:game,p_revision:revision,p_snapshot:snapshot})
    })
    const data = await response.json()
    if(response.status===404 && data?.code==='PGRST202')return missing
    if(!response.ok || !data || typeof data!=='object')throw Error('Database request failed')
    return data
  }
  return async function handle(req) {
    if(req.method!=='POST')return json({error:'POST required.'},405)
    if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))
      return json({error:'Invalid request.'},400)
    const limit=isRace?1200:1800
    if(Number(req.headers.get('content-length'))>limit)return json({error:'Request too large.'},413)
    const text = await req.text()
    if(Buffer.byteLength(text)>limit)return json({error:'Request too large.'},413)
    let input
    try{input=JSON.parse(text)}catch{return json({error:'Invalid message.'},400)}
    if(!input || !['create','join','start','sync','leave'].includes(input.op))return json({error:'Invalid action.'},400)
    const create=input.op==='create', game=isRace?21:input.game
    if(!isRace&&(!Number.isInteger(game)||game<22||game>28))return json({error:'Invalid game.'},400)
    if(!create&&!/^[A-Z2-9]{6}$/.test(typeof input.code==='string'?input.code:''))return json({error:'Invalid room code.'},400)
    const request=()=>new Request(legacy+path,{method:'POST',headers:{'content-type':'application/json'},body:text})
    // Before the SQL migration or env setup the original multiplayer server stays available.
    async function original(){
      const r=await send(request(),{redirect:'error',signal:AbortSignal.timeout(5500)})
      return json({...await r.json(),backend:'d1'},r.status)
    }
    try {
      if(!configured || (!create&&input.backend==='d1'))return await original()
      for(let attempt=0;attempt<6;attempt++){
        const record=create?null:await store(game,input.code)
        if(record===missing)return await original()
        if(record?.missing){
          if(!input.backend)return await original()
          return json({error:'Room expired or unavailable.'},input.op==='join'||isRace?404:410)
        }
        const db=roomDB(schema,game,input.code,record?.snapshot)
        let result,body,snapshot,changed
        try {
          result=await gameServer.fetch(request(),{DB:db.DB})
          body=await result.json()
          changed=db.changed()
          if(changed)snapshot=db.snapshot()
        }finally{db.close()}
        if(!result.ok)return json(body,result.status)
        if(changed){
          const save=await store(game,create?body.code:input.code,record?.revision??0,snapshot)
          if(save===missing&&create)return await original()
          if(save===missing)throw Error('Database unavailable')
          if(!save.saved)continue
        }
        return json({...body,backend:'supabase',...(body.now?{now:Date.now()}:{})})
      }
      return json({error:'Busy room. Please retry.'},503)
    }catch{
      return json({error:'Room connection interrupted. Please retry.'},503)
    }
  }
}
