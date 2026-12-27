const Rivals=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
async function post(body,signal){
 const timeout=AbortSignal.timeout(['create','join'].includes(body.op)?30000:12000)
 const r=await fetch(body.game>21?'/api/duel':'/api/race',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal?AbortSignal.any([signal,timeout]):timeout})
 if(!r.headers.get('content-type')?.includes('json'))throw Error('Online rooms need a live connection to PixelRush.')
 const s=await r.json()
 if(!r.ok)throw Object.assign(Error(s.error||'Unable to reach the room.'),{status:r.status})
 return s
}
async function connect(code,game=21,reservation){
 const warning=$('.warn'),buttons=[...stage.querySelectorAll('button')]
 if(code!==undefined&&!/^[A-Z2-9]{6}$/.test(code)){warning.textContent='Enter a six-character room code.';return}
 const controller=new AbortController()
 stop=()=>controller.abort()
 buttons.forEach(b=>b.disabled=true);warning.textContent='Connecting…'
 try{
  const request={op:code?'join':'create',code,game,reservation}
  let state
  try{state=await post(request,controller.signal)}
  catch(error){
   if(!code||!reservation||controller.signal.aborted||error.status&&error.status<500)throw error
   warning.textContent='Connection slow. Retrying your seat…'
   state=await post(request,controller.signal)
  }
  if(!controller.signal.aborted)lobby(state,game)
 }catch(e){
  if(!controller.signal.aborted){warning.textContent=e.name==='TimeoutError'?'Connection timed out. Please try again.':e.message;buttons.forEach(b=>b.disabled=false)}
 }
}
function lobby(initial,game){
 const race=game===21,host=initial.id===1
 const abort=new AbortController(),credentials={code:initial.code,ticket:initial.ticket,game,backend:initial.backend}
 let busy=false,playing=false,closed=false,timer,offset=initial.now-performance.now(),lastSync=performance.now()
 let queued=false,urgent=false
 const room={...initial,now:()=>performance.now()+offset,close,car:null,pending:[],error:'',sendSoon}
 function close(){
  if(closed)return
  closed=true;clearTimeout(timer);abort.abort()
  if(!playing||(!race&&!room.state?.end))post({...credentials,op:'leave'}).catch(()=>{})
 }
 function sendSoon(){
  if(closed)return
  if(busy){urgent=true;return}
  clearTimeout(timer)
  timer=setTimeout(()=>sync(),8)
 }
 const invite=location.origin+(race?'/?race=':'/?game='+game+'&room=')+room.code
 popup(games[game],'<div class="hint">Room code · '+(race?'expires in 20 minutes':'start within 14 minutes')+'</div><strong class="room-code">'+room.code+'</strong><button id="copy">Copy invite link</button><div class="roster"></div><p id="waiting"></p>'+(host?'<button id="start" class="primary" disabled>Start '+(race?'race':'match')+'</button>':'')+'<div class="warn" role="status"></div>')
 stop=close
 $('#copy').onclick=async e=>{
  const b=e.currentTarget
  try{await navigator.clipboard.writeText(invite);b.textContent='Link copied!'}catch{b.textContent='Share the code above'}
 }
 if(host)$('#start').onclick=()=>sync('start')
 function list(){
  $('.roster').innerHTML=room.players.map(p=>'<span class="'+(p.id===room.id?'self':'')+'">'+(race?'Driver ':'Player ')+p.id+(p.id===room.id?' · You':'')+(p.id===1?' · Host':'')+'</span>').join('')+
    (!race&&room.players.length===1?'<span>Waiting for P2…</span>':'')
  $('#waiting').textContent=room.players.length+(race?' / 8 drivers':' / 2 players')+' · '+(host?(room.players.length<2?'Share the link or code.':'Ready to start!'):'Waiting for host to start…')
  if(host)$('#start').disabled=room.players.length<2
 }
 function disconnect(message){
  popup('Room closed','<p id="reason"></p><button id="retry">Back to '+games[game]+'</button>')
  $('#reason').textContent=message
  $('#retry').onclick=()=>Arena.open(game)
 }
 async function sync(op='sync'){
  if(closed)return
  if(busy){if(op==='start')queued=true;return}
  clearTimeout(timer);busy=true
  const before=performance.now(),car=room.car
  try{
    const res=await post({...credentials,op,...(race?(car?{x:car.x,d:car.d,v:car.v,finish:car.finish}:{}):{changes:room.pending.slice(0,32)})},abort.signal)
    if(closed)return
    lastSync=performance.now()
    const sample=res.now-(before+lastSync)/2
    if(!playing)offset=sample
    else if(!race&&lastSync-before<400)offset+=clamp(sample-offset,-3,3)
    room.players=res.players;room.start=res.start
    if(!race&&res.state){
      room.state=res.state
      room.revision=res.revision
      room.pending=room.pending.filter(e=>e[0]>res.state.ack[room.id-1])
      room.lag=res.lag
      if(room.pending.length)urgent=true
    }
    if(playing)room.error=''
    else if(room.start){playing=true;Arena.start(game,room)}
    else{$('.warn').textContent='';list()}
  }catch(e){
    if(closed)return
    if([404,410].includes(e.status)||performance.now()-lastSync>(playing||race?14000:46000)){
      disconnect(e.status===410?e.message:'Could not stay connected to the room.');return
    }
    if(playing)room.error='Reconnecting…'
    else $('.warn').textContent=e.message
  }finally{
    busy=false
    if(!closed){
      const next=queued?'start':'sync'
      timer=setTimeout(()=>sync(next),queued?0:!playing?1000:race?220:room.error?700:urgent?10:105)
      queued=false;urgent=false
    }
  }
 }
 list();timer=setTimeout(()=>sync(),!race&&!host?0:850)
}
const distance=3000
function marker(j){return {d:115+j*96,x:[-.61,.05,.56,-.35,.6,.24,-.5,.18][j%8],boost:j%3!==1}}
function curve(d){return Math.sin(d*.011)*.46+Math.cos(d*.0063)*.32}
function sim(g){
 const {room,c,sprites:s,colors}=g
 const online=!!room, count=online?1:2
 const cars=seq(count).map(k=>({id:online?room.id:k+1,x:online ? (room.players.findIndex(p=>p.id===room.id)/(room.players.length-1)-.5)*1.5 : (k?.38:-.38),v:0,d:0,boost:0,hit:0,marker:0,finish:0,steer:0}))
 if(room)room.car=cars[0]
 const tip='Gold pads boost · Avoid cones · Stay on the road'
 g.note.textContent=tip
 let waitSince=0
 function others(p){
  if(!room)return cars.filter(q=>q!==p)
  return room.players.filter(q=>q.id!==p.id&&room.now()-q.seen<6500).map(q=>({...q,d:Math.min(3000,q.d+q.v*clamp((room.now()-q.seen)/1000,0,.8))}))
 }
 function step(keys,dt){
  for(let k=0;k<count;k++){
    const p=cars[k],ctrl=keys[k]
    if(p.finish)continue
    p.boost=Math.max(0,p.boost-dt);p.hit=Math.max(0,p.hit-dt)
    const target=ctrl.y>0?18:p.boost?96:ctrl.y<0?76:51
    p.v+=clamp(target-p.v,-52*dt,29*dt)
    if(Math.abs(p.x)>.94)p.v=Math.max(14,p.v-58*dt)
    p.steer+=((ctrl.x*1.48)-p.steer)*dt*11
    p.x=clamp(p.x+dt*(p.steer-curve(p.d)*p.v*.0105),-1.15,1.15)
    p.d=Math.min(distance,p.d+p.v*dt)
    const mark=marker(p.marker)
    if(p.d>=mark.d){
      if(Math.abs(mark.x-p.x)<(mark.boost?.32:.21)){
        if(mark.boost){p.boost=1.85;p.v=Math.max(p.v,86)}
        else{p.hit=.48;p.boost=0;p.v*=.36}
      }
      p.marker++
    }
    if(p.d>=distance)p.finish=Math.round(online?room.now()-room.start:g.elapsed*1000)
  }
  if(!room){
    if(cars.some(p=>p.finish))g.result(cars.every(p=>p.finish)?-1:cars[0].finish?0:1,'Sunset Coast · 3 km in '+(g.elapsed).toFixed(2)+' seconds')
  }else{
    const top=room.players.filter(p=>p.finish>0).sort((a,b)=>a.finish-b.finish||a.id-b.id)[0]
    if(top&&!waitSince)waitSince=room.now()
    if(top&&room.now()-waitSince>1700)g.result(top.id===room.id?0:1,'Driver '+top.id+' took first place in '+(top.finish/1000).toFixed(2)+' seconds.')
    else if(room.now()-room.start>120000&&!top)g.result(-1,'Time limit reached.')
    g.note.textContent=room.error||(waitSince||cars[0].finish?'Checking finish times…':tip)
  }
 }
 function line(x1,y1,x2,y2,col,w){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function poly(col,...xy){c.fillStyle=col;c.beginPath();for(let k=0;k<xy.length;k+=2)c.lineTo(xy[k],xy[k+1]);c.closePath();c.fill()}
 function car(x,y,w,id,k,tilt){
   const h=w*.64
   c.save();c.translate(x,y);c.rotate(tilt*.028)
   c.fillStyle='#07081f99';c.beginPath();c.ellipse(0,-h*.04,w*.5,h*.15,0,0,7);c.fill()
   if(s['rear'+k].naturalWidth)c.drawImage(s['rear'+k],-w/2,-h,w,h)
   else{c.fillStyle=colors[k];c.fillRect(-w*.4,-h,w*.8,h)}
   if(id){c.textAlign='center';c.font='bold 16px Arial';c.fillStyle='#0b0a1ead';c.fillRect(-20,-h-25,40,24);c.fillStyle=colors[id-1];c.fillText('P'+id,0,-h-6)}
   c.restore()
 }
 function view(p,k){
  const W=1080/count,H=600,mid=W/2,t=p.d,base=online?500:350,playerX=mid+p.x*base*.54,opp=others(p)
  c.save();c.translate(W*k,0);c.beginPath();c.rect(0,0,W,H);c.clip()
  const sky=s.coast
  c.fillStyle='#e37e7a';c.fillRect(0,0,W,252)
  if(sky.naturalWidth)c.drawImage(sky,mid-W*.69-Math.sin(t*.003)*W*.15,-12,W*1.38,272)
  c.fillStyle='#543447';c.fillRect(0,241,W,360)
  const bend=curve(t)*W*.49
  function project(z,x=0){
    const f=20/(20+z)
    return {y:222+302*f,x:mid+bend*(1-f)*(1-f)+base*(x-.46*p.x)*f,w:base*f}
  }
  const bands=[]
  for(let z=-4;z<360;z+=Math.max(1,(20+z)*.065))bands.push(z)
  for(let j=bands.length-1;j>0;j--){
    const a=project(bands[j]),b=project(bands[j-1]),d=t+bands[j],phase=Math.floor(d/7)%2
    function strip(l,r,col){poly(col,a.x+l*a.w,a.y-1,a.x+r*a.w,a.y-1,b.x+r*b.w,b.y,b.x+l*b.w,b.y)}
    c.fillStyle=phase?'#60364c':'#713b48';c.fillRect(0,a.y-1,W,b.y-a.y+2)
    strip(-1,1,phase?'#302e40':'#333144')
    for(let side of [-1,1]){
     strip(side*.96,side*1.06,phase?'#ff4c59':'#fff4ce')
     strip(.92*side,.935*side,'#dbcece')
     if(!phase)strip(side*.31,side*.325,'#ffefa0')
    }
  }
  for(let j=Math.floor((t+250)/24);j>=Math.ceil(t/24);j--){
   for(let sign of [-1,1]){
    const z=j*24-t,a=project(z,1.13*sign),h=a.w*.62
    if(a.x<-h||a.x>W+h)continue
    line(a.x,a.y,a.x-sign*h*.05,a.y-h*.6,'#21182e',Math.max(2,h*.043))
    if(j%3===0){
     const cx=a.x-sign*h*.05,cy=a.y-h*.6
     for(let q=-3;q<=3;q++)poly('#291e36',cx,cy,cx+h*q*.11,cy+h*(.035*Math.abs(q)-.19),cx+h*q*.16,cy+h*(.094*Math.abs(q)-.12))
    }else line(a.x,a.y-h*.3,a.x,a.y-h*.59,sign>0?'#ff9c5b':'#55efff',Math.max(1,h*.025))
   }
  }
  for(let j=p.marker+3;j>=p.marker;j--){
    const m=marker(j),z=m.d-t
    if(z<0||z>280||m.d>=distance)continue
    const a=project(z,m.x),w=a.w
    if(m.boost){
     c.save();c.translate(a.x,a.y);c.fillStyle='#ff9f14';c.fillRect(-w*.22,-w*.075,w*.44,w*.105)
     for(let h of [0,.045])poly('#fffbd3',-w*.17,-w*h,0,-w*(.04+h),w*.17,-w*h,w*.17,w*(.018-h),0,-w*(.02+h),-w*.17,w*(.018-h));c.restore()
    }else{
     poly('#ff532c',a.x-w*.088,a.y,a.x,a.y-w*.23,a.x+w*.088,a.y)
     line(a.x-w*.055,a.y-w*.08,a.x+w*.055,a.y-w*.08,'#fff',w*.04)
    }
  }
  if(distance-t<320){const a=project(distance-t);for(let j=0;j<24;j++)for(let row=0;row<2;row++){c.fillStyle=(j+row)%2?'#fff':'#141421';c.fillRect(a.x-a.w+j*a.w/12,a.y+row*a.w*.045,a.w/12+1,a.w*.045)}}
  for(const q of opp.sort((a,b)=>b.d-a.d)){
    const diff=q.d-t
    if(diff<-3||diff>250)continue
    const a=project(diff,q.x)
    c.save()
    if(online&&Math.abs(a.x-playerX)<base*.38&&diff<7)c.globalAlpha=.43
    car(a.x,a.y,a.w*(online&&room.players.length>4?.28:.44),q.id,online?1:1-k,0)
    c.restore()
  }
  if(p.boost){for(let j=0;j<9;j++){const x=(j%2?1:-1)*(.28+j*.03)*W;line(mid+x,375,mid+1.4*x,570,'#ffec8b88',3)}}
  car(playerX,524,base*(online&&room.players.length>4?.28:.44),0,k,p.steer)
  if(p.hit){c.fillStyle='rgba(255,56,26,'+p.hit*.5+')';c.fillRect(0,0,W,H)}
  c.fillStyle='#090619ab';c.fillRect(0,543,W,57)
  const compact=c.canvas.clientWidth<760
  c.textAlign='left';c.font=compact?'italic 900 35px Arial':'italic 900 26px Arial';c.fillStyle=colors[k];c.fillText(Math.round(p.v*3.6)+' km/h',16,581)
  c.textAlign='right';c.fillStyle='#fff';c.font=compact?'bold 30px Arial':'bold 21px Arial';c.fillText(p.hit?'HIT!':Math.abs(p.x)>.94?'OFF ROAD':p.boost?'BOOST!':Math.floor(t)+' / 3000 m',W-16,579)
  c.fillStyle='#0b092799';c.fillRect(10,12,W-20,42);line(30,33,W-30,33,'#ffffff66',5)
  for(const q of [...opp,p]){c.fillStyle=q===p?colors[k]:online?'#ff993d':colors[1-k];c.beginPath();c.arc(30+(W-60)*q.d/distance,33,q===p?9:6,0,7);c.fill()}
  c.restore()
 }
 function draw(){
   cars.forEach(view)
   if(!online){line(540,0,540,600,'#120c22',6);g.hud('P1 · '+Math.floor(cars[0].d)+' m','P2 · '+Math.floor(cars[1].d)+' m')}
   else g.hud('Driver '+room.id,'Position '+(1+others(cars[0]).filter(p=>p.d>cars[0].d).length)+' / '+room.players.length)
 }
 return {draw,step}
}
return {connect,sim}
})()
