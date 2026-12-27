const $=q=>document.querySelector(q),modal=$('dialog'),stage=$('#stage'),query=$('#query'),games=['Neon Rush','Chess Classic','Pixel Snake','Quiz Blitz','Space Dodge'],types=['Racing','Strategy','Arcade','Trivia','Arcade'],desc=['Dodge traffic and chase your high score.','Challenge a friend on the same device.','Collect apples without hitting your tail or the walls.','Test your knowledge in five quick questions.','Fly through the asteroid field.']
const paths=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M6 3H18V9Q18 15 12 15Q6 15 6 9ZM6 5H2Q2 12 6 11M18 5H22Q22 12 18 11M12 15V21M8 21H16','M12 21L3 12C-3 4 7 0 12 7C17 0 27 4 21 12Z','M6 3V21L21 12Z','M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19','M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15','M13 2L3 14H11L10 22L21 9H12Z']
const icon=i=>'<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>'
let data=JSON.parse(localStorage.gv2||'{"name":"Player 1","fav":[],"scores":[],"sound":true}'),featured=21,faves=false,category='All Games',audio,stop=()=>{}
function save(){localStorage.gv2=JSON.stringify(data);$('#sound').innerHTML=icon(data.sound?4:5);$('#profile').textContent=data.name.slice(0,2).toUpperCase()}
function beep(freq=450){if(!data.sound||!window.AudioContext)return;audio??=new AudioContext();let o=audio.createOscillator(),v=audio.createGain();o.frequency.value=freq;v.gain.value=.055;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+.16)}
function popup(label,html){stop();$('#title').textContent=label;stage.innerHTML=html;modal.showModal()}
modal.onclose=()=>stop()
$('#sound').onclick=()=>{data.sound=!data.sound;save();beep()}
$('#profile').onclick=()=>{popup('Player profile','<form><p>Choose a name for your local scores.</p><input maxlength=16 required aria-label="Player name"><button class=primary>Save</button></form>');let n=$('form input');n.value=data.name;n.select();$('form').onsubmit=e=>{e.preventDefault();if(n.value.trim()){data.name=n.value.trim();save();modal.close()}}}
function heart(i){return '<button aria-label="Favorite '+games[i]+'" aria-pressed="'+data.fav.includes(i)+'" class="heart '+(data.fav.includes(i)?'active':'')+'" onclick="favorite('+i+')">'+icon(2)+'</button>'}
function favorite(i){data.fav=data.fav.includes(i)?data.fav.filter(n=>n!==i):[...data.fav,i];save();render()}
function home(f=false){faves=f;category='All Games';query.value='';featured=21;render()}
function render(){
$('nav').innerHTML=['Home','Leaderboard','Favorites'].map((s,i)=>'<button class="'+(i===(faves?2:0)?'on':'')+'" onclick="'+['home()','leaders()','home(true)'][i]+'">'+icon(i)+s+'</button>').join('')
let h=$('.hero'),i=featured;h.style.display=faves?'none':'';h.style.setProperty('--pic','url('+(i===21?'duel':i)+'.webp)');h.style.marginBottom='36px';h.innerHTML='<div class=tag>'+icon(6)+(i===21?' ONLINE · 2–8 PLAYERS':i>=22?' ONLINE · 2 PLAYERS':' FEATURED GAME')+'</div><h1>'+games[i].toUpperCase().replace(' ',' <em>')+'</em></h1><p>'+desc[i]+'</p><div class=row><button class=primary onclick="launch('+i+')">'+icon(3)+' Play Now</button>'+heart(i)+'</div><div class=dots>'+[21,22,27,0,1].map(j=>'<button aria-label="Feature '+games[j]+'" class="'+(i===j?'on':'')+'" onclick="featured='+j+';render()"></button>').join('')+'</div>'
$('#heading').textContent=faves?'Favorites':'Explore Games';$('#heading').style.marginTop=faves?'28px':'';filter()
}
function filter(){
$('.filters').innerHTML=['All Games','Multiplayer','New','Arcade','Strategy','Puzzle','Reflex','Trivia','Racing'].map(t=>'<button class="chip '+(category===t?'on':'')+'" onclick="category=this.textContent;filter()">'+t+'</button>').join('')
$('.grid').innerHTML=order.filter(i=>(!faves||data.fav.includes(i))&&(category==='All Games'||category==='New'&&i>=21||category==='Multiplayer'&&(i>=21||i===1)||types[i]===category)&&(games[i]+' '+types[i]+(i>=21?' multiplayer online'+(i>21?' 2p':''):'')).toLowerCase().includes(query.value.trim().toLowerCase())).map(i=>'<article><button class=card onclick="launch('+i+')"><img class=art loading=lazy alt="" src="'+i+'.webp"><div class=head><div>'+games[i]+'<small>'+types[i]+(i===21?' · Online':i>=22?' · 2P Online':'')+best(i)+'</small></div><span class=play>'+icon(3)+'</span></div></button>'+heart(i)+'</article>').join('')||'<p>'+(faves&&!data.fav.length?'Tap a heart to save a game here.':'No games match your search.')+'</p>'
}
query.oninput=filter;save()
function leaders(i=0){popup('Leaderboard','<select aria-label="Game" onchange="leaders(+this.value)">'+games.map((g,j)=>'<option value='+j+' '+(j===i?'selected':'')+'>'+g+'</option>').join('')+'</select><p>Top scores on this browser</p><table><tr><th>Rank</th><th>Player</th><th>'+((i===1||i>=21)?'Wins':'Score')+'</th></tr></table>');let rows=data.scores.filter(x=>x.i===i).sort((a,b)=>b.s-a.s).slice(0,10);if(!rows.length)stage.insertAdjacentHTML('beforeend','<p>No scores yet. Play the first round!</p>');rows.forEach((x,k)=>{let r=$('table').insertRow();[k+1,x.n,x.s].forEach(v=>r.insertCell().textContent=v)});stage.insertAdjacentHTML('beforeend','<button class=primary onclick="launch('+i+')">Play Now</button>')}
function finish(i,s,msg='Game over',n=data.name){stop();beep(240);if(n){let x=data.scores.find(x=>x.i===i&&x.n===n);if(x)x.s=i===1?x.s+1:Math.max(x.s,s);else data.scores.push({n,i,s});save();filter()}popup(games[i],'<h2>'+msg+'</h2><p>'+(i===1?(n?'Win recorded':'Draw'):'Score <em>'+s+'</em>')+'</p><button class=primary onclick="launch('+i+')">Play Again</button><button onclick="leaders('+i+')">Leaderboard</button>')}
const drivingTips = {
  0: 'Change lanes with A/D or ←/→. Hold W or ↑ to speed up, S or ↓ to brake. On touchscreens, swipe sideways to steer, up for boost or down to brake.',
  2: 'Use WASD, arrow keys or swipe to turn.',
  4: 'Use A/D, ←/→ or swipe left or right to dodge.'
}
function launch(i){beep();if(i>=21)return Arena.open(i);if(i>=5)return intro(i);if(i===3)return quiz();if(i===1)return chess();popup(games[i],'<p>'+desc[i]+'</p><p>'+drivingTips[i]+'</p>'+difficulty()+'<button class=primary onclick="run('+i+')">Start Game</button>')}
function run(i){let pace=level();
let snake=i===2,space=i===4,score=0,paused=false,x=1,items=[],frame=0,timer,body=[105,104,103],dir=1,turns=[],apple=109
stage.innerHTML='<div class=head><b id=score>Score 0</b><button id=pause>Pause</button></div><canvas width=420 height=420></canvas>'+ (snake?['←','↑','↓','→']:['←','→']).map(c=>'<button class=control>'+c+'</button>').join('')
showKeys(stage,i)
let canvas=$('canvas'),surface=gameSurface(canvas),c=surface.c,fx=visuals(c)
function move(k){
  if(paused)return
  const d=[-1,-14,14,1][k]
  if(snake){
    const last=turns.at(-1)??dir
    if(turns.length<2 && d!==last && d!==-last)turns.push(d)
  }else x=Math.max(0,Math.min(2,x+Math.sign(d)))
}
document.querySelectorAll('.control').forEach(b=>b.onpointerdown=()=>move('←↑↓→'.indexOf(b.textContent)))
let touchGas=0
const gestures=swipeGame(canvas,{
  paused:()=>paused,
  move:k=>{if(snake||k===0||k===3)move(k)},
  tap:e=>{if(!snake)move(e.clientX<canvas.getBoundingClientRect().left+canvas.clientWidth/2?0:3)},
  throttle:i===0?value=>{touchGas=value}:null
})
let lastTime,roadTime=0
const pause=()=>$('#pause').click()
const directions=['left','up','down','right']
const controls=snake
  ? gameKeys([...directions,'pause'],action=>action==='pause'?pause():move(directions.indexOf(action)))
  : stepKeys(['left','right','pause'],action=>move(directions.indexOf(action)),pause)
const gas=i===0?gameKeys(['up','down'],()=>{}):null
$('#pause').onclick=()=>{
  paused=!paused
  controls.clear()
  gas?.clear()
  gestures.clear()
  lastTime=undefined
  $('#pause').textContent=paused?'Resume':'Pause'
}
stop=()=>{
  if(snake)clearTimeout(timer)
  else cancelAnimationFrame(timer)
  controls.dispose()
  gas?.dispose()
  gestures.dispose()
  surface.dispose()
  stop=()=>{}
}
function box(x,y,w,h,col,r=5){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function tick(now){
if(!paused){
surface.prepare()
box(0,0,420,420,snake?'#092632':'#110d25')
if(snake){
if(frame++){dir=turns.shift()??dir;let h=body[0]+dir;if(h<0||h>=196||Math.abs(h%14-body[0]%14)>1&&Math.abs(dir)==1||body.slice(0,-1).includes(h))return finish(i,score)
body.unshift(h);if(h!==apple)body.pop();else{score+=10;beep();if(body.length===196)return finish(i,score,'Perfect!');while(body.includes(apple))apple=Math.floor(Math.random()*196)}}
for(let a=0;a<196;a++)box(a%14*30,Math.floor(a/14)*30,29,29,(a+Math.floor(a/14))%2?'#102e35':'#13363c');fx.glow(apple%14*30+15,Math.floor(apple/14)*30+15,28,'#ff354aaf');[...body,apple].forEach((a,j)=>box(a%14*30+1,Math.floor(a/14)*30+1,28,28,a===apple?'#ff526d':j?'#39d994':'#bdff48',10))
for(let a of [...body,apple])box(a%14*30+6,Math.floor(a/14)*30+4,16,4,'#ffffff5c',2)
let head=body[0];for(let d of [-1,1])box(head%14*30+12+(Math.abs(dir)===1?dir*5:d*6),Math.floor(head/14)*30+12+(Math.abs(dir)===1?d*6:Math.sign(dir)*5),5,6,'#102323',3)
box(apple%14*30+16,Math.floor(apple/14)*30,10,6,'#c3ff58',3)
}else{
// Use elapsed time for travel, but draw steering on the next display frame.
const elapsed=lastTime===undefined?0:Math.max(0,Math.min(50,now-lastTime))
lastTime=now
const throttle=gas?.throttle()||touchGas
const factor=throttle>0 ? 1.55 : throttle<0 ? 0.55 : 1
const delta=elapsed*pace*factor/24
roadTime+=delta
frame=roadTime
let speed=Math.min(10,4+score/100)*delta
fx.scene(space?1:0,frame);if(!space) for(let k of [140,280])for(let a=-60;a<420;a+=60)box(k,a+frame*6%60,3,28,'#eedbffad')
if(!items.length||items.at(-1).y>145){let lane=Math.floor(Math.random()*3);items.push({k:lane,y:-80});if(space&&Math.random()<.55)items.push({k:(lane+1)%3,y:-80})}
for(let o of items){o.y+=speed;if(space){fx.sprite(3,o.k*140+70,o.y+33,77,77,frame*.025+o.k)}else fx.car(o.k,o.y,false,frame)
if(o.k===x&&o.y+(space?66:78)>328&&o.y<404)return finish(i,score)}
while(items[0]?.y>420){items.shift();score+=10;beep(620)}
if(space)fx.jet(x*140+70,366,80,frame);else fx.car(x,326,true,frame)

}
const gear=gas?.throttle()||touchGas
const scoreText='Score '+score+(gear>0?' · Boost':gear<0?' · Brake':'')
if($('#score').textContent!==scoreText)$('#score').textContent=scoreText
}
timer=snake?setTimeout(tick,Math.max(90,200-score/3)/pace):requestAnimationFrame(tick)
}
if(snake)tick()
else timer=requestAnimationFrame(tick)
}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function quiz(){
let list=shuffle(['Which planet has the shortest day?|Jupiter|Venus|Earth|Mars','Which chess piece moves in an L shape?|Knight|Bishop|Queen|Rook','What is 15 squared?|225|125|250|215','How many bits make a byte?|8|16|4|32','Which is the largest ocean?|Pacific|Arctic|Indian|Atlantic','What is the capital of Japan?|Tokyo|Kyoto|Osaka|Seoul','Which element has the symbol Fe?|Iron|Fluorine|Gold|Silver','Which number is prime?|31|33|35|39','How many squares are on a standard chessboard in one row?|8|6|9|10','Which gas do plants absorb for photosynthesis?|Carbon dioxide|Oxygen|Hydrogen|Helium','Which moon orbits Earth?|The Moon|Titan|Europa|Phobos','Which is the smallest continent by area?|Australia|Europe|Asia|Africa','Which organ pumps blood?|Heart|Liver|Kidney|Lungs','What does CPU stand for?|Central Processing Unit|Computer Power Unit|Core Program Utility|Control Panel Unit','Which animal is a mammal?|Dolphin|Shark|Tuna|Octopus']),s=0,k=0
function ask(){if(k===5)return finish(3,s,s/10+' out of 5 correct');let [q,...a]=list[k++].split('|'),right=a[0];popup('Quiz Blitz','<p>Question '+k+' / 5 · Score '+s+'</p><h3>'+q+'</h3>'+shuffle(a).map(t=>'<button class=option>'+t+'</button>').join('')+'<div id=feedback></div>')
let options=document.querySelectorAll('.option');options.forEach(b=>b.onclick=()=>{let ok=b.textContent===right;if(ok)s+=10;beep(ok?720:215);options.forEach(o=>{o.disabled=true;if(o.textContent===right)o.style.background='#167249'});$('#feedback').innerHTML='<p>'+(ok?'Correct!':'Answer — '+right)+'</p><button class=primary>Continue</button>';$('#feedback button').onclick=ask})}ask()}
function chess(){
popup('Chess Classic','<p>Play White against the computer</p>'+difficulty()+'<button class=primary id=cpu>Play Computer</button><p>Or pass and play</p><form>White <input readonly aria-label=White><p>Black <input maxlength=16 required value="Player 2" aria-label=Black></p><button class=primary>Start Match</button></form>')
$('#cpu').onclick=()=>match([data.name,'Computer'],level())
let [a,b]=$('form').querySelectorAll('input');a.value=data.name;if(a.value===b.value)b.value='Player 1'
$('form').onsubmit=e=>{e.preventDefault();if(!b.value.trim()||b.value.trim()===a.value){b.value='';b.placeholder='Use a different name';return}match([a.value,b.value.trim()])}}
function match(names,bot=0){
let board=[...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'],side=0,ep=-1,moved=new Set(),selected=-1,choices=[],half=0,seen=new Map()
const color=p=>p==='.'?-1:+(p===p.toLowerCase()),row=i=>Math.floor(i/8)
function moves(B,i,attack=false){
let piece=B[i],s=color(piece),p=piece.toLowerCase(),x=i%8,y=row(i),d=s?1:-1,out=[]
function step(a,b,repeat=false){for(let u=x+a,v=y+b;u>=0&&u<8&&v>=0&&v<8;u+=a,v+=b){let j=u+8*v;if(color(B[j])!==s)out.push(j);if(!repeat||B[j]!=='.')break}}
if(p==='p'){let f=i+d*8;if(!attack&&B[f]==='.'){out.push(f);if(y===(s?1:6)&&B[f+8*d]==='.')out.push(f+8*d)}
for(let a of [-1,1])if(x+a>=0&&x+a<8&&(attack||color(B[f+a])===1-s||f+a===ep))out.push(f+a)}
else if(p==='n'){for(let a of [-1,1])for(let b of [-2,2]){step(a,b);step(b,a)}}
else{for(let a of [-1,0,1])for(let b of [-1,0,1])if((a||b)&&!(p==='b'&&a*b===0)&&!(p==='r'&&a*b!==0))step(a,b,p!=='k')
if(p==='k'&&!attack&&!moved.has(i)&&!check(B,s))for(let t of [-1,1]){let r=i+(t===1?3:-4);if(!moved.has(r)&&B[r]===(s?'r':'R')&&B[i+t]==='.'&&B[i+2*t]==='.'&&(t===1||B[i-3]==='.')&&!check(apply(B,i,i+t),s))out.push(i+2*t)}}
return attack?out:out.filter(j=>!check(apply(B,i,j),s))}
function check(B,s){let king=B.indexOf(s?'k':'K');return B.some((p,i)=>color(p)===1-s&&moves(B,i,true).includes(king))}
function apply(B,i,j){let C=B.slice(),p=C[i].toLowerCase();if(p==='p'&&j===ep)C[row(i)*8+j%8]='.';if(p==='k'&&Math.abs(i-j)===2){let r=i<j?i+3:i-4;C[(i+j)/2]=C[r];C[r]='.'}C[j]=C[i];C[i]='.';return C}
popup('Chess Classic','<p id=turn></p><div class=board></div><p id=hint>Tap a piece, then a highlighted square.</p><div id=promo></div>')
function draw(){$('.board').inert=false;let checked=check(board,side);$('#turn').textContent=names[side]+' · '+(side?'Black':'White')+(checked?' · Check!':'')
$('.board').innerHTML=board.map((p,i)=>'<button aria-label="'+('abcdefgh'[i%8])+(8-row(i))+'" class="'+(color(p)===0?'white':'')+'" style="background:'+(i===selected?'#ffbf56':choices.includes(i)?'#a1ef64':(i+row(i))%2?'#8980b7':'#eeeafa')+'">'+(p==='.'?'': '♚♛♜♝♞♟'['kqrbnp'.indexOf(p.toLowerCase())])+'</button>').join('')
document.querySelectorAll('.board button').forEach((b,j)=>b.onclick=()=>{if(choices.includes(j)){
let i=selected,p=board[i].toLowerCase();half=p==='p'||board[j]!=='.'?0:half+1;board=apply(board,i,j);moved.add(i);moved.add(j);ep=p==='p'&&Math.abs(i-j)===16?(i+j)/2:-1;selected=-1;choices=[]
if(p==='p'&&(row(j)===0||row(j)===7)){draw();$('.board').inert=true;$('#promo').innerHTML='Promote to '+['Queen','Rook','Bishop','Knight'].map(t=>'<button>'+t+'</button>').join('');document.querySelectorAll('#promo button').forEach((el,k)=>el.onclick=()=>{board[j]=(side?'qrbn':'QRBN')[k];$('.board').inert=false;$('#promo').innerHTML='';advance()});return}advance()
}else{selected=color(board[j])===side?j:-1;choices=selected<0?[]:moves(board,j);draw()}})}
function advance(){side=1-side;beep();if(!board.some((p,i)=>color(p)===side&&moves(board,i).length))return check(board,side)?finish(1,1,'Checkmate · '+(side?'White':'Black')+' wins',names[1-side]):finish(1,0,'Stalemate',null)
let key=board.join('')+side+','+ep+[0,4,7,56,60,63].map(i=>+moved.has(i)).join(''),count=(seen.get(key)||0)+1;seen.set(key,count)
if(half>=100||count>=3||/^([bn])?$/i.test(board.join('').replace(/[.k]/gi,'')))return finish(1,0,'Match drawn',null);draw()
if(bot&&side){
$('.board').inert=true
let timer=setTimeout(()=>{
let list=[],val=p=>({p:1,b:3,n:3,r:5,q:9,k:100}[p.toLowerCase()]||0)
board.forEach((p,i)=>{if(color(p)===1)for(let j of moves(board,i)){
let B=apply(board,i,j),rank=Math.random()*(bot<1?12:bot===1?1.3:.3)
if(bot>=1)rank+=val(board[j])+(check(B,0)?.55:0)+(p==='p'&&j>=56?8:0)+.08*(7-Math.abs(3.5-j%8)-Math.abs(3.5-row(j)))
if(bot>1){let risk=-1;B.forEach((q,k)=>{if(color(q)===0)for(let z of moves(B,k))risk=Math.max(risk,val(B[z]))});rank+=risk<0?(check(B,0)?500:-2):-risk*.93}
list.push({i,j,rank})
}})
let {i,j}=list.sort((a,b)=>b.rank-a.rank)[0]
$('.board').inert=false;let buttons=document.querySelectorAll('.board button');buttons[i].click();document.querySelectorAll('.board button')[j].click();$('#promo button')?.click()
},420);stop=()=>{clearTimeout(timer);stop=()=>{}}
}}
draw()}
