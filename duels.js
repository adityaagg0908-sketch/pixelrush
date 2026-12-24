const Duels=(()=>{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),tau=Math.PI*2
function sim(g,id){
 const {c,colors,sprites:s}=g,W=1080,H=600
 const P=[0,1].map(i=>({i,x:i?860:220,y:300,vx:0,vy:0,points:0,color:colors[i],health:5,flash:0}))
 const [a,b]=P
 // Serve direction and delivery spawns must replay identically on both clients.
 let seed=g.seed??Math.floor(Math.random()*4294967296)
 function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function shuffle(items){
   for(let j=items.length-1;j>0;j--){let k=rand(j+1);[items[k],items[j]]=[items[j],items[k]]}
   return items
 }
 function game(step,draw,save=()=>null,load=()=>{}){
   return {step,draw,
    snapshot:()=>({seed,players:P.map(p=>({...p})),extra:save()}),
    restore(state){
      seed=state.seed
      P.forEach((p,j)=>Object.assign(p,state.players[j]))
      load(state.extra)
    }
   }
 }
 function rect(x,y,w,h,fill,r=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function circle(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function line(x,y,X,Y,col,width=3){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function text(str,x,y,size=26,col='#fff'){c.font='900 '+size+'px Arial';c.fillStyle=col;c.textAlign='center';c.fillText(str,x,y)}
 function sky(A,B){let grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,A);grad.addColorStop(1,B);rect(0,0,W,H,grad)}
 function glow(x,y,r,col){let f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,col+'88');f.addColorStop(1,col+'00');circle(x,y,r,f)}
 function bg(im){if(im.naturalWidth)c.drawImage(im,0,0,W,H)}
 function winner(details){g.result(a.points===b.points?-1:a.points>b.points?0:1,details)}
 function hud(){g.hud('P1 · '+a.points,'P2 · '+b.points)}
 function note(v){if(g.note.textContent!==v)g.note.textContent=v}
 function player(p,ctrl,speed,left,right,top,bottom){
  p.vx=ctrl.x*speed;p.vy=ctrl.y*speed
  p.x=clamp(p.x+p.vx/120,left,right);p.y=clamp(p.y+p.vy/120,top,bottom)
 }
 if(id===22||id===23){
  const volley=id===23
  const ball={x:540,y:300,r:volley?23:18,vx:0,vy:0}
  let delay=0
  function serve(k){
   ball.x=volley?k?810:270:540;ball.y=volley?155:300;ball.vx=volley?k?-120:120:k?-350:350;ball.vy=volley?-150:125;delay=.6
   P.forEach(p=>{p.x=p.i?860:220;p.y=volley?496:300;p.vx=p.vy=0})
  }
  serve(rand(2))
  note(volley?'First to 5 · Jump with W or ↑ and head the ball over the net.':'First to 5 · Hit the puck through the gap in the side rail.')
  function point(k){P[k].points++;if(P[k].points>=5)return winner(a.points+' – '+b.points);serve(k)}
  function step(keys,dt){
   if(delay>0){delay-=dt;return}
   for(const p of P){
    let key=keys[p.i]
    if(volley){
      p.vx=key.x*410;p.x=clamp(p.x+dt*p.vx,p.i?586:45,p.i?1035:494)
      if(key.press&&p.y>=496)p.vy=-780
      p.vy+=1850*dt;p.y=Math.min(496,p.y+p.vy*dt)
      if(p.y===496)p.vy=0
    }else player(p,key,510,p.i?584:48,p.i?1032:496,48,552)
   }
   const o=ball
   if(volley)o.vy+=1040*dt
   o.x+=o.vx*dt;o.y+=o.vy*dt
   if(o.y<o.r){o.y=o.r;o.vy=Math.abs(o.vy)}
   if(volley&&o.y>511)return point(o.x<540?1:0)
   if(!volley&&o.y>582){o.y=582;o.vy=-Math.abs(o.vy)}
   if(!volley&&o.y>193&&o.y<407&&(o.x<8||o.x>1072))return point(o.x<540?1:0)
   if(volley||o.y<=193||o.y>=407){
    if(o.x<o.r){o.vx=Math.abs(o.vx);o.x=o.r}
    if(o.x>W-o.r){o.vx=-Math.abs(o.vx);o.x=W-o.r}
   }
   if(volley&&Math.abs(o.x-540)<28&&o.y>301){
     if(o.y<314&&o.vy>0){o.vy=-500;o.y=301}
     else{o.x=o.x<540?512:568;o.vx=(o.x<540?-1:1)*Math.max(115,Math.abs(o.vx))}
   }
   for(const p of P){
    const d=dist(p,o),r=volley?67:58
    if(d>=r)continue
    const nx=(o.x-p.x)/(d||1),ny=(o.y-p.y)/(d||1)
    o.x=p.x+r*nx;o.y=p.y+r*ny
    if(volley){
      if(ny>.25)continue
      o.vy=-Math.min(915,705+Math.max(0,-p.vy)*.32)
      o.vx=clamp(nx*352+p.vx*.43+(p.i?-172:172),-565,565)
    }else{
      let imp=(o.vx-p.vx)*nx+(o.vy-p.vy)*ny
      if(imp<0){o.vx-=imp*1.92*nx;o.vy-=imp*1.92*ny}
      const speed=Math.hypot(o.vx,o.vy)||1,f=clamp(speed,285,950)/speed;o.vx*=f;o.vy*=f
    }
   }
  }
  function draw(){
   hud()
   if(volley){
    sky('#388fcd','#ffeac5');bg(s.scene3);rect(0,407,W,130,'#47ddeb');rect(0,441,W,94,'#27b7d4');rect(0,500,W,100,'#ffd397')
    for(let j=0;j<25;j++)line(j*47,465+Math.sin(j+g.elapsed)*7,j*47+20,465+Math.sin(j+g.elapsed)*7,'#ffffff88',4)
    rect(534,322,12,212,'#fff',5);rect(520,320,40,12,'#ff568c',4)
    for(const p of P){
     circle(p.x,534,27,'#b4764555');circle(p.x,p.y,45,'#1e1940');circle(p.x,p.y,40,p.color)
     for(let sign of [-1,1])circle(p.x+sign*12,p.y-6,6,'#18142a')
     text('P'+(p.i+1),p.x,p.y+23,17,'#131126')
    }
   }else{
    sky('#172342','#0c0e25')
    for(let x=30;x<1080;x+=40)for(let y=20;y<600;y+=40)circle(x,y,1.5,'#ffffff33')
    line(540,0,540,H,'#514693',3);circle(540,300,110,'#564282');circle(540,300,106,'#1d2243')
    for(const p of P){
      const x=p.i?1071:9
      line(x,0,x,193,p.color,14);line(x,407,x,H,p.color,14)
      line(x,6,540,6,p.color,11);line(x,H-6,540,H-6,p.color,11)
      glow(x,300,138,p.color);glow(p.x,p.y,88,p.color);circle(p.x,p.y,41,p.color);circle(p.x,p.y,33,'#15142b');circle(p.x,p.y,24,p.color);circle(p.x,p.y,19,'#1f2042')
    }
   }
   const {x,y,r}=ball;glow(x,y,55,'#ffffff');circle(x,y,r,'#fff')
   if(volley){c.save();c.translate(x,y);c.rotate(g.elapsed*3);line(-18,0,18,0,'#ffad12',13);line(-13,13,13,13,'#2755b2',7);c.restore()}
  }
  return game(step,draw,()=>({ball:{...ball},delay}),v=>{Object.assign(ball,v.ball);delay=v.delay})
 }
 if(id===24){
   let shots=[],timer=0
   note('Move in four directions · Auto-fire · Hide behind the asteroids.')
   const rocks=[{x:540,y:157},{x:540,y:443}]
   function step(keys,dt){
    timer-=dt
    for(const p of P){
      player(p,keys[p.i],345,p.i?630:32,p.i?1048:450,38,562);p.flash-=dt
      if(timer<=0)shots.push({x:p.x,y:p.y,k:p.i})
    }
    if(timer<=0)timer=.37
    for(const o of shots){
      o.x+=dt*(o.k?-615:615)
      const p=P[1-o.k]
      if(rocks.some(r=>dist(r,o)<53))o.gone=true
      if(dist(o,p)<33&&!o.gone){o.gone=true;if(p.flash<=0){p.health--;p.flash=.45;P[o.k].points++}}
    }
    shots=shots.filter(o=>!o.gone&&o.x>0&&o.x<W)
    if(P.some(p=>!p.health))winner(a.points+' – '+b.points+' hits')
   }
   function draw(){
     g.hud('P1 · '+a.health+' shields','P2 · '+b.health+' shields');sky('#140d37','#262267');bg(s.scene1)
     for(let r of rocks){circle(r.x,r.y,52,'#776588');circle(r.x+6,r.y+7,46,'#453754');for(let j=1;j<7;j++)circle(r.x+Math.cos(j)*31,r.y+Math.sin(j)*26,8,'#302942')}
     for(const o of shots){glow(o.x,o.y,22,colors[o.k]);rect(o.x-12,o.y-3,24,6,colors[o.k],3)}
     for(const p of P){
      glow(p.x,p.y,p.flash>0?100:65,p.flash>0?'#ff355e':p.color);c.save();c.translate(p.x,p.y);c.rotate(p.i?-Math.PI/2:Math.PI/2)
      if(s.sprite2.naturalWidth)c.drawImage(s.sprite2,-35,-36,70,72)
      rect(-14,-7,28,12,p.color,6);c.restore()
     }
   }
   return game(step,draw,()=>({shots:shots.map(o=>({...o})),timer}),v=>{shots=v.shots.map(o=>({...o}));timer=v.timer})
 }
 if(id===25){
   const w=18,h=10,tiles=Array(w*h).fill(-1)
   P.forEach(p=>{p.x=p.i?990:90;p.y=p.i?510:90})
   note('Paint as many squares as possible. You can repaint your opponent’s squares.')
   function step(keys){
     for(const p of P)player(p,keys[p.i],330,24,1056,24,576)
     const at=P.map(p=>Math.floor(p.y/60)*w+Math.floor(p.x/60))
     if(at[0]!==at[1])at.forEach((pos,j)=>tiles[pos]=j)
     if(at[0]!==at[1]){a.points=0;b.points=0;for(const n of tiles)if(n!==-1)P[n].points++}
     if(g.elapsed>=45)winner(a.points+' – '+b.points+' tiles')
   }
   function draw(){
     hud();rect(0,0,W,H,'#11112b')
     tiles.forEach((v,j)=>{rect(j%w*60+2,Math.floor(j/w)*60+2,56,56,v===-1?'#282949':colors[v]+'bb',9)})
     for(const p of P){circle(p.x,p.y,26,'#0e1122');circle(p.x,p.y,21,p.color);rect(p.x-17,p.y-10,34,17,'#121434',8);for(let sign of [-1,1])circle(p.x+sign*7,p.y-2,4,'white')}
     rect(484,7,112,42,'#16152b',10);text(Math.ceil(45-g.elapsed)+'s',540,37)
   }
   return game(step,draw,()=>tiles.slice(),v=>{tiles.splice(0,tiles.length,...v)})
 }
 if(id===26){
   P.forEach(p=>{p.d=0;p.y=0;p.next=0;p.speed=0})
   const hurdles=Array.from({length:12},(_,j)=>710+j*655+Math.sin(j*15)*74)
   note('Hold D or → to run · Tap W or ↑ to jump · 100 m sprint')
   function step(keys,dt){
    for(const p of P){
      const key=keys[p.i]
      if(p.y===0&&key.press)p.vy=510
      p.vy-=1300*dt;p.y=Math.max(0,p.y+p.vy*dt);p.flash-=dt
      p.speed=clamp(p.speed+dt*(key.x>0?210:-180),0,392)
      p.d+=p.speed*dt
      if(p.d>=hurdles[p.next]){p.next++;if(p.y<54){p.speed=55;p.flash=.45}}
      p.points=Math.floor(p.d/85)
    }
    if(P.some(p=>p.d>=8500))winner('100 metres in '+g.elapsed.toFixed(2)+' seconds')
   }
   function draw(){
     g.hud('P1 · '+a.points+' m','P2 · '+b.points+' m');sky('#4b3798','#684195')
     for(const p of P){
      c.save();c.translate(0,300*p.i);rect(0,0,W,300,'#241d4a');rect(0,200,W,96,p.i?'#743c36':'#203c69')
      for(let j=0;j<22;j++){let x=j*55-(p.d*.2)%55;line(x,0,x,200,'#372d6a',8);line(x,40,x+31,40,'#ffffff33',8)}
      for(let j=0;j<13;j++)line(j*100-p.d%100,228,j*100+40-p.d%100,228,'#ffffff99',5)
      for(const h of hurdles){let x=h-p.d+175;if(x<-30||x>W+50)continue;rect(x-5,149,10,70,'#fff');rect(x-14,146,28,12,'#ff324e')}
      const x=175,y=217-p.y,phase=p.y>0?.8:Math.sin(p.d/23),col=p.flash>0?'#ff487d':p.color
      for(let k of [-1,1]){line(x,y-36,x+phase*k*29,y-4,col,11);line(x+5,y-55,x-k*phase*31,y-36,col,10)}
      line(x,y-32,x+8,y-67,col,17);circle(x+13,y-86,15,col)
      let finish=8500-p.d+x
      if(finish<W)for(let j=0;j<6;j++)rect(finish,200+j*16,18,16,j%2?'#fff':'#16122b')
      c.restore()
     }
   }
   return game(step,draw)
 }
 const city=id===27
 const blocks=[]
 for(let j=0;j<2;j++)for(let k=0;k<5;k++)blocks.push({x:88+k*196,y:87+j*243,w:120,h:154})
 const drops=[[50,48],[245,48],[440,48],[638,48],[835,48],[1032,48],[50,291],[245,291],[835,291],[1032,291],[50,540],[245,540],[440,540],[638,540],[835,540],[1032,540]]
 const goals=shuffle(drops.slice()).slice(0,4)
 const route=[[117,293],[192,112],[426,91],[544,192],[779,97],[948,177],[970,387],[820,492],[607,418],[359,500],[133,452]]
 const rocks=[[339,231,40],[709,309,62],[480,326,38],[801,228,21],[267,376,27]]
 P.forEach(p=>{p.x=city?p.i?634:442:p.i?133:98;p.y=city?292:307;p.angle=city?p.i?Math.PI/2:-Math.PI/2:.25;p.speed=0;p.target=1})
 function onRoad(p){
  return route.some(([x,y],i)=>{
   const [X,Y]=route[(i+1)%route.length],dx=X-x,dy=Y-y
   const u=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy),0,1)
   return Math.hypot(p.x-x-u*dx,p.y-y-u*dy)<65
  })
 }
 note(city?'Collect 6 gold rings · ↑ gas · ↓ reverse · ← → steer':'Pass gates 1–11 twice · Follow your colored arrow · Drive faster on the dirt trail')
 function step(keys,dt){
  for(const p of P){
    const ctrl=keys[p.i]
    let limit=city?231:onRoad(p)?268:96
    p.speed+=clamp(-ctrl.y*limit-p.speed,-490*dt,310*dt)
    p.angle+=ctrl.x*dt*(2.8+Math.abs(p.speed)*.003)*(p.speed<-4?-1:1)
    const x=p.x+Math.sin(p.angle)*p.speed*dt,y=p.y-Math.cos(p.angle)*p.speed*dt
    if(x<19||x>W-19||y<19||y>H-19||
      (city?blocks.some(o=>x>o.x-13&&x<o.x+o.w+13&&y>o.y-13&&y<o.y+o.h+13):rocks.some(([X,Y,r])=>Math.hypot(x-X,y-Y)<r+15))){
       p.speed*=-.25
    }else{p.x=x;p.y=y}
    if(city){
     const j=goals.findIndex(([X,Y])=>Math.hypot(X-x,Y-y)<34)
     if(j>=0){p.points++;const free=drops.filter(o=>!goals.includes(o)&&P.every(k=>Math.hypot(o[0]-k.x,o[1]-k.y)>100));goals[j]=free[rand(free.length)]}
    }else{
     const [X,Y]=route[p.target]
     if(Math.hypot(x-X,y-Y)<65){p.points++;p.target=(p.target+1)%route.length}
    }
  }
  if(P.some(p=>p.points>=(city?6:22)))winner(city?a.points+' – '+b.points+' deliveries':'Two laps in '+g.elapsed.toFixed(1)+' s')
 }
 function draw(){
  if(city){
   hud();rect(0,0,W,H,'#2d2b4e')
   for(const y of [46,286,540])for(let x=0;x<W;x+=46)rect(x,y,25,3,'#b58881')
   for(const x of [46,244,440,636,832,1028])for(let y=0;y<H;y+=46)rect(x,y,3,23,'#b58881')
   blocks.forEach(({x,y,w,h},j)=>{
     const col=['#fc63b9','#70d6ee','#dd87ff','#b6f193','#ffb171'][j%5]
     rect(x-3,y-3,w+6,h+6,'#817091',13);rect(x,y,w,h,'#1d1839',9)
     rect(x+6,y+3,w-12,h-15,col,9);rect(x+11,y+8,w-22,h-25,'#41385b',7)
     for(let k=0;k<4;k++)rect(x+25+k*20,y+28,10,39,col+'99',3)
     rect(x+25,y+86,70,34,'#216994',8);rect(x+27,y+85,65,28,'#45bedd',6)
     for(let k=0;k<4;k++){
       const X=x+(k%2?w-3:4),Y=y+(k>1?h-7:4)
       for(let m=0;m<7;m++)line(X,Y,X+Math.cos(m*6.28/7)*16,Y+Math.sin(m*6.28/7)*16,'#34b18a',6)
       circle(X,Y,5,'#bfee6d')
     }
   })
   for(let [x,y] of goals){glow(x,y,42,'#ffce38');circle(x,y,18+Math.sin(g.elapsed*5)*3,'#ffea69');circle(x,y,11,'#624022')}
  }else{
    g.hud('P1 · '+a.points+' / 22','P2 · '+b.points+' / 22')
    sky('#dc8646','#f2b45c')
    for(let j=0;j<150;j++)circle(j*151%W,j*71%H,2+j%3,'#bf6f3d99')
    c.save();c.lineJoin='round'
    for(const [w,col] of [[145,'#b65934'],[129,'#f3c67d'],[103,'#e6a362']]){
     c.beginPath();for(const [x,y] of route)c.lineTo(x,y);c.closePath();c.lineWidth=w;c.strokeStyle=col;c.stroke()
    }
    c.restore()
    for(let [x,y,r] of rocks){circle(x,y+8,r,'#8e4934');circle(x,y,r,'#ba5a36');circle(x-4,y-5,r*.7,'#da7743')}
    route.forEach(([x,y],i)=>{
      const target=P.filter(p=>p.target===i)
      circle(x,y,target.length?26:19,'#442435bb')
      for(const p of target)circle(x+(p.i?18:-18),y-18,8,p.color)
      text(i||11,x,y+7,20,target.length?'#fff991':'#ffdcc1')
    })
  }
  for(let p of P){
    glow(p.x,p.y,43,p.color);c.save();c.translate(p.x,p.y);c.rotate(p.angle)
    if(s['top'+p.i].naturalWidth)c.drawImage(s['top'+p.i],-17,-25,34,50)
    else rect(-13,-23,26,46,p.color,5)
    rect(-11,-28,22,4,p.color,2);c.restore()
    if(!city){
      const [x,y]=route[p.target],angle=Math.atan2(y-p.y,x-p.x)
      c.save();c.translate(p.x,p.y);c.rotate(angle);line(32,0,53,0,p.color,6);line(42,-9,53,0,p.color,5);line(42,9,53,0,p.color,5);c.restore()
    }
  }
 }
 return game(step,draw,()=>goals.map(o=>drops.indexOf(o)),v=>{goals.splice(0,goals.length,...v.map(k=>drops[k]))})
}
return {sim}
})()
