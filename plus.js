const order=[5,6,1,8,7,0,9,10,11,12,2,13,14,15,3,16,17,18,19,20,4]
const library=[
['Star Patrol','Arcade','Drag or use A/D or ←/→ to aim. Your ship fires automatically. Survive the waves with three shields.'],
['Fox Leap','Arcade','Drag or use A/D or ←/→ to move. Tap or press W, ↑ or Space to jump. Jump again in the air for a double jump.'],
['Prism Break','Arcade','Move the paddle with A/D, ←/→ or drag. Clear all three walls with three lives.'],
['Hoop Fever','Arcade','Tap or press W, ↑ or Space to bounce. Drag or use A/D or ←/→ to steer. Drop through the moving hoop from above. You have 45 seconds.'],
['Tic Tac Toe','Strategy','Play X against the computer. Line up three marks before O does.'],
['Four in Line','Strategy','Drop a red disc into a column. Connect four in any direction before the computer.'],
['Twin Stars','Puzzle','Flip two tiles at a time. Match all the pairs in as few turns as possible.'],
['Maze Quest','Puzzle','Swipe or use WASD or the arrows to reach the gold star in three different mazes. Fewer steps earn more points.'],
['Slide Nine','Puzzle','Slide a tile into the empty space. Arrange 1 to 8 in reading order with the gap last.'],
['Mine Scout','Puzzle','Reveal every safe tile. Numbers count nearby mines. Switch to Flag to mark suspected mines. Your first reveal is safe.'],
['Echo Pads','Reflex','Watch the pads flash, then repeat the sequence. Each round adds a beat.'],
['Flash Test','Reflex','Wait until the panel turns green, then tap. Three rounds. Early taps score zero.'],
['Target Pop','Reflex','Tap the moving bullseye as many times as possible in 20 seconds. Misses cost two points.'],
['Math Sprint','Trivia','Choose the correct result. Solve as many as you can in 30 seconds. Wrong answers cost five points.'],
['Word Twist','Trivia','Unscramble five English words. Type each word or skip to reveal the answer.'],
['Light Shift','Puzzle','Switch off all the lights. Tapping a tile also flips its four adjacent neighbors.']]
library.forEach(([n,t,d])=>{games.push(n);types.push(t);desc.push(d)})
function best(i){let x=data.scores.find(x=>x.i===i&&x.n===data.name);return x?' · '+x.s+((i===1||i>=21)?' wins':' pts'):''}
function difficulty(){return '<select id=difficulty aria-label="Difficulty"><option value=".76">Easy</option><option selected value="1">Normal</option><option value="1.3">Hard</option></select>'}
function level(){return Number($('#difficulty')?.value||1)}
const rand=n=>Math.floor(Math.random()*n),seq=n=>Array.from({length:n},(_,j)=>j)
$('#random').onclick=()=>{let options=faves?data.fav:order;launch(options.length?options[rand(options.length)]:rand(games.length))}
function intro(i){popup(games[i],'<img class=art style="border-radius:12px;aspect-ratio:2.6" src="'+i+'.webp" alt=""><p>'+desc[i]+'</p>'+([5,6,7,8,9,10,11,12,14,15,17,18,20].includes(i)?difficulty():'')+'<button class=primary id=go>Start Game</button>');$('#go').onclick=()=>play(i,level())}
function play(i,m){
popup(games[i],'<div id=hud></div><div id=area></div><div id=tools></div>')
let hud=$('#hud'),area=$('#area'),tools=$('#tools'),score=0,locked=false,dead=false,timers=[],frame
function later(fn,t){timers.push(setTimeout(()=>{if(!dead)fn()},t))}
showKeys(stage,i)
let controls,gestures,surface
stop=()=>{dead=true;timers.forEach(clearTimeout);cancelAnimationFrame(frame);controls?.dispose();gestures?.dispose();surface?.dispose();stop=()=>{}}
function end(msg='Round complete'){if(!dead)finish(i,score,msg)}
function grid(w,n,fn,style=''){area.innerHTML='<div class="tiles '+style+'" style="grid-template-columns:repeat('+w+',minmax(0,1fr))">'+seq(n).map(j=>'<button aria-label="Tile '+(j+1)+'"></button>').join('')+'</div>';let a=[...area.querySelectorAll('button')];a.forEach((b,j)=>b.onclick=()=>{if(!locked)fn(j)});return a}
function action(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;tools.append(b);return b}
function clock(t){let until=Date.now()+t*1000;function update(){let left=Math.ceil((until-Date.now())/1000);if(left<=0)return end('Time up');hud.textContent='Score '+score+' · '+left+'s';later(update,100)}update()}
function around(j,w){return [j,j-w,j+w,j%w?j-1:-1,j%w<w-1?j+1:-1].filter(k=>k>=0&&k<w*w)}
if(i===9||i===10){
let w=i===9?3:7,h=w===3?3:6,n=w*h,a=Array(n).fill(0),turns=0,buttons=grid(w,n,j=>put(j,1),i===10?'dots4':'')
hud.textContent='Your move · '+(w===3?'X':'Red')
function slot(j){if(w===3)return a[j]?-1:j;for(let k=j%w+w*(h-1);k>=0;k-=w)if(!a[k])return k;return -1}
function wins(j,p){return [[1,0],[0,1],[1,1],[1,-1]].some(([dx,dy])=>{let count=1;for(let d of [1,-1]){let x=j%w+d*dx,y=Math.floor(j/w)+d*dy;while(x>=0&&x<w&&y>=0&&y<h&&a[x+y*w]===p){count++;x+=d*dx;y+=d*dy}}return count>=(w===3?3:4)})}
function choices(){return seq(w===3?9:7).map(slot).filter(j=>j>=0)}
function search(p,depth,alpha,beta){let top=-1e4,L=choices();if(!L.length||!depth)return 0
for(let j of L){a[j]=p;let v=wins(j,p)?100+depth:-search(3-p,depth-1,-beta,-alpha);a[j]=0;top=Math.max(top,v);alpha=Math.max(alpha,v);if(alpha>=beta)break}return top}
function put(k,p){let j=slot(k);if(j<0)return;a[j]=p;turns++;beep(300+p*120);buttons[j].textContent=w===3?(p===1?'X':'O'):'';buttons[j].style.background=p===1?'#e53d63':'#f5af23'
if(wins(j,p)||turns===n){let won=wins(j,p);score=won?(p===1?Math.round(m*200)-turns:0):30;locked=true;hud.textContent=won?p===1?'You win!':'Computer wins':'Draw';later(()=>end(hud.textContent),900);return}
locked=p===1;hud.textContent=locked?'Computer thinking…':'Your move'
if(locked)later(()=>{let pick=shuffle(choices()).map(j=>{a[j]=2;let v=wins(j,2)?500:-search(1,m<1?0:m===1?1:w===3?8:4,-999,999);a[j]=0;return [j,v]}).sort((a,b)=>b[1]-a[1])[0];put(pick[0],2)},380)}
}
if(i===11){
let n=m<1?6:m===1?8:10,deck=shuffle([...seq(n),...seq(n)]),first=-1,pairs=0,turns=0
let buttons=grid(n===10?5:4,n*2,j=>{let b=buttons[j];if(b.textContent!=='?')return;b.textContent=Array.from('★♥☀♞◆☂✿♫⚡☘')[deck[j]];b.className='lit';if(first<0){first=j;return}turns++;let prev=first;first=-1;if(deck[j]===deck[prev]){beep();pairs++;if(pairs===n){score=Math.max(10,n*40-turns*5);later(()=>end('All pairs found!'),450)}}else{locked=true;later(()=>{for(let k of [prev,j]){buttons[k].className='';buttons[k].textContent='?'}locked=false},650)}hud.textContent=pairs+' / '+n+' pairs · '+turns+' turns'},'memory');buttons.forEach(b=>b.textContent='?');hud.textContent='Find '+n+' pairs'}
if(i===12){
let w=m<1?9:m===1?13:17,n=w*w,pos,round=0,steps=0,path,buttons
function maze(){pos=0;round++;path=new Set([0]);let stack=[0];while(stack.length){let j=stack.at(-1),ns=around(j,w).filter(k=>k!==j&&!path.has(k)&&!path.has(2*k-j)&&around(k,w).includes(2*k-j));if(!ns.length)stack.pop();else{let k=ns[rand(ns.length)];path.add(k);path.add(2*k-j);stack.push(2*k-j)}}
buttons=grid(w,n,j=>move(j-pos),'mini');$('.tiles').style.gap='0';buttons.forEach((b,j)=>{b.style.background=path.has(j)?'#272e47':'#0a0a13';b.style.borderRadius=0;b.style.fontSize='min(4vw,18px)'});buttons[n-1].textContent='⭐';move(0)}
function move(d){if(!around(pos,w).includes(pos+d)||!path.has(pos+d))return;buttons[pos].textContent='';pos+=d;buttons[pos].textContent='🟢';if(d)steps++;hud.textContent='Maze '+round+' / 3 · '+steps+' steps';if(pos===n-1){beep();if(round===3){score=Math.max(20,w*90-steps);end('Escaped!')}else maze()}}
maze();tools.className='pad';['←','↑','→','↓'].forEach((l,j)=>{let b=action(l,()=>move([-1,-w,1,w][j]));if(j===3)b.style.gridColumn='2'});
const offsets={left:-1,right:1,up:-w,down:w}
controls=stepKeys(Object.keys(offsets),action=>move(offsets[action]))
gestures=swipeGame(area,{
  move:k=>move([-1,-w,w,1][k]),
  repeat:true,
  tap:e=>{
    const tile=document.elementFromPoint(e.clientX,e.clientY)
    if(buttons.includes(tile))tile.click()
  }
})
}
if(i===13||i===20){
let slide=i===13,w=slide?3:m<1?3:m===1?4:5,n=w*w,goal=slide?[1,2,3,4,5,6,7,8,0]:Array(n).fill(0),a=goal.slice(),turns=0
function flip(j){if(slide){let k=a.indexOf(0);if(!a[j]||!around(k,w).includes(j))return false;[a[k],a[j]]=[a[j],a[k]]}else around(j,w).forEach(k=>a[k]^=1);return true}
do{for(let j=0;j<(slide?150:n);j++)flip(rand(n))}while(String(a)===String(goal))
let b=grid(w,n,j=>{if(!flip(j))return;turns++;draw();if(String(a)===String(goal)){locked=true;score=Math.max(10,n*45-turns*3);later(()=>end('Solved!'),450)}})
function draw(){hud.textContent=(slide?'Order 1–8':'Lights out')+' · '+turns+' moves';b.forEach((el,j)=>{el.className=a[j]?'lit':'off';el.textContent=slide?a[j]||'':a[j]?'☀':''})}draw()}
if(i===14){
let w=m<1?6:m===1?8:10,n=w*w,total=Math.floor(n*m*.16),mines,open=new Set(),flags=new Set(),mark=false
function neighbors(j){return seq(n).filter(k=>Math.abs(j%w-k%w)<=1&&Math.abs(Math.floor(j/w)-Math.floor(k/w))<=1)}
function reveal(j){if(open.has(j)||flags.has(j))return;open.add(j);let near=neighbors(j),count=near.filter(k=>mines.has(k)).length;buttons[j].className='off';buttons[j].textContent=count||'';if(!count)near.forEach(reveal)}
let buttons=grid(w,n,j=>{if(open.has(j))return;if(mark){if(flags.has(j))flags.delete(j);else flags.add(j);buttons[j].textContent=flags.has(j)?'⚑':'';return}if(flags.has(j))return
if(!mines)mines=new Set(shuffle(seq(n).filter(k=>!neighbors(j).includes(k))).slice(0,total))
if(mines.has(j)){locked=true;mines.forEach(k=>{buttons[k].className='red';buttons[k].textContent='✹'});later(()=>end('Mine hit'),900);return}
reveal(j);score=open.size*5;hud.textContent=total+' mines · '+open.size+' safe';if(open.size===n-total){score+=100;end('Field cleared!')}},'mini')
hud.textContent=total+' mines · Reveal mode';let mode=action('⚑ Flag',()=>{mark=!mark;mode.textContent=mark?'Switch to Reveal':'⚑ Flag';hud.textContent=total+' mines · '+(mark?'Flag':'Reveal')+' mode'})}
if(i===15){
let keys=[],k=0,d=650/m
function flash(j){a[j].className='lit';beep(300+j*120);later(()=>a[j].className='',d*.58)}
let a=grid(2,4,j=>{flash(j);if(keys[k++]!==j){locked=true;later(()=>end('Sequence broken'),380);return}if(k===keys.length){score+=10;locked=true;later(show,700)}},'colors');a.forEach((b,j)=>{b.style.background=['#a43354','#3b659e','#806318','#187449'][j];b.textContent=j+1})
function show(){locked=true;k=0;keys.push(rand(4));hud.textContent='Watch · Round '+keys.length;keys.forEach((j,l)=>later(()=>flash(j),400+l*d));later(()=>{locked=false;hud.textContent='Your turn · '+score+' pts'},400+keys.length*d)}show()}
if(i===16){
let n=0,time,ready=false,b=grid(1,1,()=>{locked=true;let ms=Math.round(performance.now()-time);if(ready)score+=Math.max(1,1000-ms);b.textContent=ready?ms+' ms':'Too soon!';ready=false;later(()=>n===3?end('Three rounds complete'):reset(),800)})[0]
function reset(){locked=false;n++;b.className='red';b.textContent='Wait…';hud.textContent='Round '+n+' / 3';let turn=n;later(()=>{if(turn!==n||locked)return;time=performance.now();ready=true;b.className='lit';b.textContent='TAP!'},1100+rand(2700))}reset()}
if(i===17){clock(20);let k=0,b=grid(m>1?5:4,m>1?25:16,j=>{if(j===k){score+=10;beep();shift()}else score=Math.max(0,score-2)})
function shift(){b[k].textContent='';let prev=k;while(prev===k)k=rand(b.length);b[k].textContent='🎯'}function hop(){shift();later(hop,1050/m)}hop()}
if(i===18){clock(30);function ask(){let op=rand(m<1?2:3),x=rand(op===2?12:m>1?100:25)+1,y=rand(op===2?12:m>1?80:15)+1,res=[x+y,x-y,x*y][op],values=shuffle([res,res+1+rand(4),res-1-rand(5),res+6+rand(5)]);let b=grid(2,4,j=>{let ok=values[j]===res;score=Math.max(0,score+(ok?10:-5));beep(ok?700:230);ask()},'colors');b.forEach((el,j)=>el.textContent=values[j]);let q=document.createElement('h2');q.textContent=x+[' + ',' − ',' × '][op]+y+' = ?';area.prepend(q)}ask()}
if(i===19){let words=shuffle('planet rocket castle garden forest puzzle knight robot ocean sunset pencil camera cloud silver mirror window laptop rainbow tiger jungle school fruit beach winter'.split(' ')),k=0
function ask(){if(k===5)return end('Five words complete');let answer=words[k++],mix=answer;while(mix===answer)mix=shuffle([...answer]).join('');hud.textContent='Word '+k+' / 5 · '+score+' pts';area.innerHTML='<h2>'+mix.toUpperCase().split('').join(' ')+'</h2><form><p><input placeholder="Your answer" autocomplete=off maxlength=16 aria-label="Answer"></p><button class=primary>Check</button><button type=button>Skip</button></form><p id=result></p>';let input=$('#area input');input.focus();$('#area form').onsubmit=e=>{e.preventDefault();if(locked)return;if(input.value.trim().toLowerCase()===answer){score+=20;beep();ask()}else $('#result').textContent='Try again'};$('#area button[type=button]').onclick=()=>{if(locked)return;locked=true;$('#result').textContent=answer.toUpperCase();later(()=>{locked=false;ask()},1300)}}ask()}
if(i>=5&&i<=8){
area.innerHTML='<canvas width=420 height=420></canvas>';let cv=$('canvas');surface=gameSurface(cv);let c=surface.c,fx=visuals(c),x=210,y=335,v=0,dx=3,dy=-4,touchDir=0,time=0,life=3,paused=false,wave=1,items=[],bullets=[],jump=0,wait=0,hoop=210,last=0,acc=0
function rect(a,b,w,h,col,r=4){c.fillStyle=col;c.beginPath();c.roundRect(a,b,w,h,r);c.fill()}
function ball(a,b,r,col){c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,7);c.fill()}
function label(t,a,b,size){c.font=size+'px Arial';c.textAlign='center';c.fillStyle='white';c.fillText(t,a,b)}
function wall(){items=seq(40).map(k=>[11+k%8*50,45+Math.floor(k/8)*24]);x=210;y=330;dx=3;dy=-4}if(i===7)wall()
function tap(){if(paused)return;if(i===6&&jump<2){v=-10;jump++;beep(610)}if(i===8)v=-7.8}
let paddle=210,foxX=70,manual=false,pending=0
function aim(e){
  const box=cv.getBoundingClientRect()
  const target=(e.clientX-box.left)*420/box.width
  if(i===5)x=Math.max(20,Math.min(400,target))
  if(i===7)paddle=Math.max(43,Math.min(377,target))
}
const aiming=i===5||i===7
gestures=gamePointers(cv,(p,e,count)=>{
  if(paused)return false
  if(count){
    if(!aiming)tap() // A second finger can jump without stopping a drag.
    return false
  }
  if(aiming)aim(e)
  else if(e.pointerType==='mouse'){tap();p.jumped=true}
},(p,e)=>{
  if(aiming)return aim(e)
  const dx=e.clientX-p.x
  if(Math.abs(dx)>=10){
    p.moved=true
    if(i===8)manual=true
    touchDir=pending=Math.sign(dx)
    p.x=e.clientX
  }
  if(!p.jumped&&p.y-e.clientY>=24){
    tap()
    p.jumped=true
    p.y=e.clientY
  }
  p.y=Math.max(p.y,e.clientY)
},(p,e)=>{
  touchDir=0
  if(!e)pending=0
  else if(!aiming&&!p.moved&&!p.jumped)tap()
})
if(i===5||i===7)for(let k of [-1,1]){let el=action(k<0?'◀':'▶',()=>{});el.style.touchAction='none';el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);touchDir=k};el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>touchDir=0}
else{let el=action(i===6?'Jump':'Bounce',tap);el.className='primary'}
const pause=action('Pause',()=>{
  paused=!paused
  pending=touchDir=0
  controls.clear()
  gestures.clear()
  pause.textContent=paused?'Resume':'Pause'
})
const actions=['left','right','pause']
if(i===6||i===8)actions.push('up','jump')
controls=gameKeys(actions,action=>{
  if(action==='pause')return pause.click()
  if(paused)return
  if(action==='up'||action==='jump')return tap()
  if(i===8)manual=true
  // Keep even a press and release between two frames.
  pending=action==='left'?-1:1
})
function update(){
surface.prepare()
const dir=controls.horizontal()||touchDir||pending
pending=0
time++;let g=c.createLinearGradient(0,0,0,420);g.addColorStop(0,['#0d1435','#3c95ce','#101426','#43244d'][i-5]);g.addColorStop(1,['#45267c','#b8f1eb','#291952','#e57742'][i-5]);c.fillStyle=g;c.fillRect(0,0,420,420)
if(i!==7)fx.scene(i===5?1:i===6?2:3,time)
else for(let j=0;j<55;j++)ball(j*73%420,(j*41+time*.55)%420,1,'#ffffff77')
if(i===5){
x=Math.min(400,Math.max(20,x+dir*6));wave=1+Math.floor(score/150)
if(time%11===1)bullets.push({x,y:365})
if(time%Math.max(18,50-wave*3)===1)items.push({x:21+rand(378),y:-20})
for(let b of bullets){b.y-=8;rect(b.x-2,b.y,4,15,'#70ffff')}
for(let o of items){o.y+=Math.min(5,1.6+wave*.28);fx.glow(o.x,o.y,24,'#ed40c89f');fx.sprite(4,o.x,o.y,42,44);let hit=bullets.find(b=>b.y>0&&Math.abs(b.y-o.y)<18&&Math.abs(b.x-o.x)<20);if(hit){fx.burst(o.x,o.y,'#ffb254');score+=10;o.dead=true;hit.y=-30;beep(660)}else if(o.y>410||Math.hypot(o.x-x,o.y-375)<29){o.dead=true;life--;beep(150)}}
items=items.filter(o=>!o.dead);bullets=bullets.filter(b=>b.y>0);fx.jet(x,377,48,time);if(life<=0)return end('Shields down')}
if(i===6){if(!art.scene2.naturalWidth)rect(0,350,420,70,'#20594a');
for(let j=0;j<24;j++)rect(420-(j*97+time*4)%440,354+j*47%63,9,2,'#edff8a8a')
y+=v;v+=.48;if(y>=335){y=335;v=0;jump=0}if(--wait<=0){items.push({x:450,h:30+rand(25)});wait=70+rand(50)}
foxX=Math.max(30,Math.min(390,foxX+dir*4));fx.sprite(5,foxX,y-2,57,52,jump?v*.028:Math.sin(time*.32)*.085);for(let o of items){o.x-=Math.min(7,3.7+score/160);fx.sprite(3,o.x+13,350-o.h/2,33,o.h*1.22);if(o.x<foxX+14&&o.x+26>foxX-11&&y+12>350-o.h)return end('Run complete');if(o.x+26<foxX-11&&!o.passed){score+=10;o.passed=true;beep()}}items=items.filter(o=>o.x>-35)}
if(i===7){paddle=Math.max(43,Math.min(377,paddle+dir*7));x+=dx;y+=dy;if(x<8||x>412){dx=-dx;x=Math.max(8,Math.min(412,x))}if(y<8)dy=Math.abs(dy)
for(let o of items){rect(o[0],o[1],46,19,['#ff6291','#ffd357','#b1fc53','#52eaff','#a191ff'][Math.round((o[1]-45)/24)]);rect(o[0]+2,o[1]+1,42,4,'#ffffff70');rect(o[0]+2,o[1]+14,42,4,'#00000035');if(!o.dead&&x>o[0]-6&&x<o[0]+52&&y>o[1]-7&&y<o[1]+26){fx.burst(x,y,'#ffec82');o.dead=true;dy=-dy;score+=10;beep()}}
items=items.filter(o=>!o.dead);if(!items.length){if(++wave>3)return end('All walls cleared!');wall()}
if(y>=366&&y<=378&&dy>0&&Math.abs(x-paddle)<50){dx=(x-paddle)*.105;dy=-4-wave*.5;beep(300)}
if(y>425){if(--life===0)return end('Out of lives');x=paddle;y=325;dy=-4}fx.trace(x,y,'#9d82ff',9);fx.glow(x,y,24,'#44c2ffcc');ball(x,y,8,'#fff');rect(paddle-43,374,86,12,'#66ffe6')}
if(i===8){x=manual?Math.max(16,Math.min(404,x+dir*5)):210+153*Math.sin(time*.025*m);y+=v;v+=.29;if(y<15){v=1;y=15}if(y>398){y=398;v=-5}if(y>=215&&y-v<215&&Math.abs(x-hoop)<36){fx.burst(hoop,215,'#fff1a5');score+=10;beep(780);hoop=hoop<210?280+rand(70):70+rand(70)}
fx.hoop(x,y,hoop,time);if(time>=2700)return end('Time up')}
fx.sparks();hud.textContent='Score '+score+(i===8?' · '+Math.ceil((2700-time)/60)+'s':i===6?' · Double jump':' · Wave '+wave+' · ♥ '+life)}
function loop(now){if(!paused){acc+=Math.min(75,now-last)*(i===8?1:m);while(acc>=16.667&&!dead){update();acc-=16.667}}last=now;if(!dead)frame=requestAnimationFrame(loop)}frame=requestAnimationFrame(loop)
}}
