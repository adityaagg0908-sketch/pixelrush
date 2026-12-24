async function duel(req,db){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return deny('Invalid request.',405)
 if(req.headers.get('sec-fetch-site')==='cross-site'||Number(req.headers.get('content-length'))>1800)return deny('Invalid request.')
 let body
 try{body=await req.json()}catch{return deny('Invalid message.')}
 if(!body||typeof body!=='object')return deny('Invalid message.')
 let {op,game,code,ticket,changes=[]}=body
 if(!Number.isInteger(game)||game<22||game>28)return deny('Choose a two-player game.')
 if(!['create','join','start','sync','leave'].includes(op))return deny('Unknown operation.')
 if(!Array.isArray(changes)||changes.length>32||changes.some(e=>!Array.isArray(e)||e.length!==3||!e.every(Number.isSafeInteger)||e[0]<1||e[1]<0||e[2]<0||e[2]>15))return deny('Invalid controls.')
 const sql=(q,...a)=>db.prepare(q).bind(...a),now=Date.now()
 const fresh=op==='create'||op==='join'
 if(fresh)ticket=crypto.randomUUID()
 // A guest with a lost join response can reclaim its reservation. Until
 // its first sync, a negative timestamp holds the slot without enabling Start.
 const reserve=op==='join'&&typeof body.reservation==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.reservation)
 if(reserve)ticket=body.reservation
 if(op==='create'){
   code=codeGen()
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   const state=JSON.stringify(MatchEngine.make(game,seed).snapshot())
   await db.batch([
    sql('DELETE FROM duel_rooms WHERE created<?',now-ttl),
    sql('INSERT INTO duel_rooms(code,game,created,host,seen1,state) VALUES(?,?,?,?,?,?)',code,game,now,ticket,now,state)
   ])
 }
 if(typeof code!=='string'||!/^[A-Z2-9]{6}$/.test(code)||typeof ticket!=='string'||ticket.length!==36)return deny('Check the room code.')
 if(op==='join'){
   const taken=await sql(`UPDATE duel_rooms SET guest=?,seen2=?,revision=revision+1
     WHERE code=? AND game=? AND start=0 AND created>? AND seen1>? AND host<>? AND (guest IS NULL OR abs(seen2)<? OR guest=?)
     RETURNING revision`,ticket,reserve?-now:now,code,game,now-ttl+320000,now-50000,ticket,now-25000,ticket).first()
   if(!taken)return deny('Room full, unavailable or for a different game. Check the code.',404)
 }
 // A revision check serializes nearly simultaneous requests without losing either player's move.
 for(let attempt=0;attempt<5;attempt++){
   const r=await sql('SELECT * FROM duel_rooms WHERE code=? AND game=? AND created>? AND (host=? OR guest=?)',code,game,now-ttl,ticket,ticket).first()
   if(!r)return deny('Room closed or expired.',410)
   const seat=r.host===ticket?0:1,seen=seat?'seen2':'seen1',other=seat?r.seen1:r.seen2
   let state=JSON.parse(r.state)
   if(op==='leave'){
     if(!state.end){
      const q=!r.start&&seat===1?'UPDATE duel_rooms SET guest=NULL,seen2=0,revision=revision+1':'DELETE FROM duel_rooms'
      const gone=await sql(q+' WHERE code=? AND revision=? RETURNING code',code,r.revision).first()
      if(!gone)continue
     }
     return reply({ok:true})
   }
   const guestHere=r.guest&&r.seen2>=now-15000
   if(!r.start&&r.created<=now-ttl+320000)return deny('Room timed out. Create a new one.',410)
   if(!r.start&&seat===1&&r.seen1<now-50000)return deny('Host disconnected.',410)
   let write=false
   if(!r.start&&op==='start'){
     if(seat!==0)return deny('Only the host can start.',403)
     if(!guestHere)return deny('Wait for a friend to join.',409)
     r.start=now+4500;write=true
   }
   if(r.start&&!state.end){
     if(other<now-15000)return deny('Player disconnected.',410)
     const target=MatchEngine.frameAt(now-r.start)
     const atLimit=now-r.start>=300000
     if(target-state.frame>1800)return deny('Match timed out.',410)
     // Checkpoint regularly and immediately on direction changes.
     if(atLimit||target-state.frame>=52||changes.some(e=>e[0]>state.ack[seat])){
       const sim=MatchEngine.make(game,0)
       sim.restore(state)
       try{sim.apply(seat,changes.map(([n,t,m])=>[n,Math.max(t,target-48),m]),target)}
       catch{return deny('Missing controls. Reconnect.',409)}
       sim.advance(atLimit?target:target-14)
       state=sim.snapshot()
       write=true
     }
   }
   if(write||(!state.end&&op!=='join'&&now-r[seen]>=2200)){
     const updated=await sql(`UPDATE duel_rooms SET ${seen}=max(${seen},?),start=?,state=?,revision=revision+1 WHERE code=? AND revision=? RETURNING revision`,now,r.start,JSON.stringify(state),code,r.revision).first()
     if(!updated)continue
     r.revision=updated.revision
   }
   const players=seat===1||guestHere||r.start?[{id:1},{id:2}]:[{id:1}]
   return reply({code,game,id:seat+1,players,start:r.start,now:Date.now(),revision:r.revision,
     ...(fresh?{ticket}:{}),...(r.start?{state,lag:now-other}:{})})
 }
 return deny('Busy room. Retrying…',503)
}
