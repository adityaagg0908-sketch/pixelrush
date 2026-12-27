const Arena=(()=>{
const modes=[
 ['Turbo Rivals','Racing','Race your friends on the Sunset Coast.','Race 3 km. Steer through the bends, hit the glowing boost strips and dodge the cones. Hold up to accelerate or down to brake.'],
 ['Glow Hockey','Arcade','Defend your goal in a neon air hockey duel.','Move your striker in your half. Knock the puck through the glowing goal. First to five wins.'],
 ['Sunset Volley','Arcade','Jump, block and spike on the beach.','Move left or right and press up to jump. Land the ball on the other side of the net. First to five wins.'],
 ['Orbit Duel','Arcade','Battle for the last shield in the galaxy.','Dodge the other ship’s automatic fire. Cover behind the floating rocks. The last ship standing wins.'],
 ['Paint Dash','Strategy','Race across a grid and steal your rival’s tiles.','Move in four directions. Every tile you touch becomes yours. Own the most tiles after 45 seconds.'],
 ['Hurdle Rush','Reflex','Go head-to-head on the stadium track.','Hold right to sprint. Tap up to clear the barriers, or lose speed. First past the finish line wins.'],
 ['Palm Courier','Arcade','Chase deliveries in a neon city by the sea.','Drive to the gold rings in any order. Be first to collect six. Steer left or right and hold up for gas or down to reverse.'],
 ['Canyon Rally','Racing','Take the dirt road through the canyon.','Follow the numbered gates in order. Corners are faster on the trail. Finish two laps before your rival. Steer left or right and hold up for gas or down to reverse.']
]
modes.forEach(([name,type,tag])=>{games.push(name);types.push(type);desc.push(tag)})
order.unshift(21,22,27,28,23,24,25,26)
const colors=['#44edff','#ff963e','#cf84ff','#baff48','#ff638b','#ffe964','#fff','#70a6ff']
const sprites={}
for(const k of ['rear0','rear1','top0','top1','coast','scene1','scene3','sprite2']){
  const im=sprites[k]=new Image();im.src=k+'.webp'
}
function open(i){
 const race=i===21
 const reservation=race?undefined:globalThis.crypto?.randomUUID?.()
 popup(games[i],'<img class="cover" alt="" src="'+i+'.webp"><p>'+modes[i-21][3]+'</p>'+
 '<div class="choose"><button id="create" class="primary">Create online room</button><button id="local">2 players · Local</button></div>'+
 '<p class="hint">Online · '+(race?'2–8 drivers':'2 players')+' · Send the invite link or code to a friend.</p>'+
 '<form class="join"><input id="code" aria-label="Room code" maxlength="6" placeholder="Room code" autocomplete="off" required><button>Join '+(race?'race':'match')+'</button></form><div class="warn" role="status"></div>'+
 '<p class="touch-guide">Drag a stick or slide on the playfield. For local play, P1 uses the left half and P2 uses the right.</p>'+
 '<p class="hint keyboard-hint">Local · <strong style="color:#44edff">P1 WASD</strong> &nbsp; <strong style="color:#ffad64">P2 Arrow keys</strong><br>On separate devices, both players can use WASD, arrows or touch.</p>')
 $('#local').onclick=()=>start(i)
 $('#create').onclick=()=>Rivals.connect(undefined,i)
 $('.join').onsubmit=e=>{e.preventDefault();return Rivals.connect($('#code').value.trim().toUpperCase(),i,reservation)}
}
// The two players can drag simultaneously. A finger keeps its original seat
// when it crosses the halfway line or leaves the stick.
function thumbsticks(canvas, sticks, paused, change) {
  const busy = new Set()
  function drag(p, e) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    const distance = Math.hypot(dx,dy)
    const scale = Math.min(1, p.radius / (distance || 1))
    const stick = sticks[p.seat]
    stick.style.setProperty('--x', dx * scale + 'px')
    stick.style.setProperty('--y', dy * scale + 'px')
    // A quiet center prevents drift. Diagonal sectors combine two keys.
    const threshold = Math.max(7, distance * .37)
    const x = Math.abs(dx) >= threshold ? Math.sign(dx) : 0
    const y = Math.abs(dy) >= threshold ? Math.sign(dy) : 0
    if (x !== p.dx || y !== p.dy) change(p.seat, x, y)
    p.dx = x
    p.dy = y
  }
  function release(p) {
    busy.delete(p.seat)
    const stick = sticks[p.seat]
    stick.style.setProperty('--x', '0px')
    stick.style.setProperty('--y', '0px')
    stick.classList.remove('active')
    change(p.seat, 0, 0)
  }
  function bind(element, seat) {
    return gamePointers(element, (p, e) => {
      if (paused()) return false
      if (seat == null) {
        const box = canvas.getBoundingClientRect()
        p.seat = sticks.length > 1 && p.x >= box.left + box.width / 2 ? 1 : 0
      } else p.seat = seat
      if (busy.has(p.seat)) return false
      busy.add(p.seat)
      const stick = sticks[p.seat]
      const bounds = stick.getBoundingClientRect()
      p.radius = (bounds.width || 100) * .31
      if (seat != null) {
        p.x = bounds.left + bounds.width / 2
        p.y = bounds.top + bounds.height / 2
      }
      stick.classList.add('active')
      drag(p, e)
    }, drag, release)
  }
  const inputs = sticks.map(bind)
  if (sticks.length) inputs.push(bind(canvas))
  return {
    clear() { for (const input of inputs) input.clear() },
    dispose() { for (const input of inputs) input.dispose() }
  }
}

const touchTips=[
 'Drag up for gas, down to brake and sideways to steer',
 'Drag to move your striker and defend your goal',
 'Drag sideways and flick up to jump · First to 5 wins',
 'Drag to fly · Your ship fires automatically',
 'Drag to paint the floor in your color',
 'Hold right to sprint · Tilt up and right to jump',
 'Drive to 6 rings · Drag up for gas, down to reverse and sideways to turn',
 'Drag up for gas, down to reverse and sideways to turn'
]
function start(i,room=null){
 const online=!!room
 if(!online)popup(games[i],'')
 modal.classList.add('playing')
 const sets=online?1:2
 stage.innerHTML='<div class="matchbar"><span id="p1" style="color:#44edff"></span>'+(online?'':'<button id="halt">Pause</button>')+'<span id="p2" style="color:#ffab5c"></span></div>'+
 '<canvas width="1080" height="600" aria-label="'+games[i]+'"></canvas><div class="pads">'+seq(sets).map(j=>'<div class="padset"><b>'+(j?'P2 · Arrows':online?'WASD or arrows':'P1 · WASD')+'</b><div class="stick" aria-hidden="true"><span>'+(online?'':('P'+(j+1)))+'</span></div>'+['◀','▲','▼','▶'].map((a,k)=>'<button data-key="'+(j*4+k)+'" aria-label="Player '+(online?room.id:j+1)+' '+['left','up','down','right'][k]+'">'+a+'</button>').join('')+'</div>').join('')+'</div><div class="touch-guide">'+touchTips[i-21]+'</div><div class="match-note" role="status"></div>'
 const canvas=$('canvas'),surface=gameSurface(canvas),c=surface.c,abort=new AbortController(),opt={signal:abort.signal},keys=new Map()
 const tapped=new Set()
 const pad=[...stage.querySelectorAll('[data-key]')],codes=['KeyA','KeyW','KeyS','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
 const status=[$('#p1'),$('#p2')],note=$('.match-note')
 if([23,26,27].includes(i))note.classList.add('key-note')
 let dead=false,paused=false,frame,count=online?0:2.8,last=performance.now(),acc=0,playTime=0
 const sticks=thumbsticks(canvas,[...stage.querySelectorAll('.stick')],()=>paused||dead,(seat,x,y)=>{
   for(const [d,active] of [x<0,y<0,y>0,x>0].entries()){
     const k=seat*4+d,id='stick'+k
     if(!active)keys.delete(id)
     else if(!keys.has(id)){keys.set(id,k);tapped.add(k)}
   }
   transmit()
 })
 function clear(){keys.clear();tapped.clear();sticks.clear();transmit();pad.forEach(b=>b.classList.remove('pressed'))}
 function set(id,k){
  if(k==null)keys.delete(id)
  else {keys.set(id,online?k%4:k);tapped.add(online?k%4:k)}
  transmit()
  const on=new Set(keys.values())
  pad.forEach((b,k)=>b.classList.toggle('pressed',on.has(k)))
 }
 function toggle(){if(online)return;paused=!paused;clear();$('#halt').textContent=paused?'Resume':'Pause'}
 if(!online)$('#halt').onclick=toggle
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
   if(e.code==='KeyP'&&!e.repeat)return toggle()
   const k=codes.indexOf(e.code)
   if(k>=0){e.preventDefault();if(!e.repeat)set(e.code,k)}
 },opt)
 document.addEventListener('keyup',e=>set(e.code,null),opt)
 function blur(){if(!online&&!paused)toggle();else clear()}
 window.addEventListener('blur',blur,opt)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()},opt)
 pad.forEach((b,k)=>{
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(e.pointerId,k)}
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>set(e.pointerId,null)
   b.oncontextmenu=e=>e.preventDefault()
 })
 stop=()=>{dead=true;abort.abort();sticks.dispose();surface.dispose();cancelAnimationFrame(frame);room?.close();modal.classList.remove('playing');stop=()=>{}}
 function result(w,details){
   if(dead)return
   const won=networked?w===room.id-1:w===0
   if(won||(!online&&w===1)){
    const who=won?data.name:(data.name==='Player 2'?'Player 1':'Player 2')
    const old=data.scores.find(r=>r.i===i&&r.n===who)
    if(old)old.s++;else data.scores.push({n:who,i,s:1})
    save();filter()
   }
   const title=w===-1?'Draw':online?(won?'You win!':networked?'Your friend wins!':'Race result'):'Player '+(w+1)+' wins!'
   popup(games[i],'<div class="win">'+title+'</div><p id="summary"></p><div class="choose"><button class="primary" id="again">'+(online?(i===21?'New race':'New match'):'Rematch')+'</button><button id="pick">Choose a game</button></div>')
   $('#summary').textContent=details
   $('#again').onclick=()=>online?open(i):start(i)
   $('#pick').onclick=()=>{modal.close();faves=false;category='Multiplayer';query.value='';render()}
 }
 const ctx={c,colors,sprites,note,room,result,status,
  get elapsed(){return playTime},
  hud(a,b){if(status[0].textContent!==a)status[0].textContent=a;if(status[1].textContent!==b)status[1].textContent=b}}
 // Draw our own input immediately. Restore the confirmed simulation and
 // replay unacknowledged changes whenever either player changes direction.
 const networked=online&&i!==21
 const game=networked?MatchEngine.make(i,0,ctx):i===21?Rivals.sim(ctx):Duels.sim(ctx,i)
 let lastRevision=-1,controlMask=0,sequence=0
 if(networked){
   const you=status[room.id-1]
   you.classList.add('my-seat')
   const tag=$('.padset b')
   tag.textContent='You · P'+room.id
   $('.padset').style.color=colors[room.id-1]
   const seat=document.createElement('div')
   seat.className='seat-tag'
   seat.style.color=colors[room.id-1]
   seat.textContent='You are P'+room.id+' · '+(room.id===1?'Cyan':'Orange')
   stage.insertBefore(seat,canvas)
 }
 function transmit(){
   if(!networked||dead)return
   let mask=0
   for(const k of keys.values())mask|=1<<k
   if(mask===controlMask)return
   controlMask=mask
   const t=MatchEngine.frameAt(room.now()-room.start)
   room.pending.push([++sequence,t,mask])
   room.sendSoon()
 }
 function onlineFrame(){
   const tick=MatchEngine.frameAt(room.now()-room.start)
   const snapshot=room.state
   if(snapshot.end){
     const {w,text}=snapshot.end
     result(w,text)
     return
   }
   if(lastRevision!==room.revision){
     game.restore(snapshot)
     lastRevision=room.revision
   }
   game.apply(room.id-1,room.pending,tick)
   game.advance(tick)
   playTime=game.frame/120
   const message=room.error||(room.lag>5000?'Waiting for your friend to reconnect…':game.end?'Confirming result…':'')
   const tag=$('.seat-tag')
   const label='You are P'+room.id+' · '+(room.id===1?'Cyan':'Orange')+(message?' · '+message:'')
   if(tag.textContent!==label)tag.textContent=label
 }
 let previous=[false,false]
 function loop(now){
   if(dead)return
   const dt=Math.min(.12,(now-last)/1000);last=now
   if(networked){
     count=(room.start-room.now())/1000
     onlineFrame()
   }else if(!paused){
     count=online?(room.start-room.now())/1000:count-dt
     if(count<=0)acc+=Math.max(0,Math.min(dt,-count));else tapped.clear()
     let held=new Set(keys.values())
     while(!dead&&acc>=1/120){
       const inputs=[0,4].map((k,j)=>{
         const u=held.has(k+1)||tapped.has(k+1),press=u&&!previous[j];previous[j]=u
         return {x:+held.has(k+3)-held.has(k),y:+held.has(k+2)-u,press}
       })
       tapped.clear();playTime+=1/120;game.step(inputs,1/120);acc-=1/120
     }
   }
   if(dead)return
   surface.prepare()
   game.draw()
   if(dead)return
   if(paused||count>0){
    c.fillStyle='#08072066';c.fillRect(0,0,1080,600);c.fillStyle='#fff'
    c.font='italic 900 '+(paused?68:112)+'px Arial';c.textAlign='center';c.fillText(paused?'PAUSED':Math.ceil(count),540,330)
   }
   frame=requestAnimationFrame(loop)
 }
 frame=requestAnimationFrame(loop)
}
return {open,start}
})()
