const art={}
for(let key of ['scene0','scene1','scene2','scene3','sprite0','sprite1','sprite2','sprite3','sprite4','sprite5']){
 let image=new Image();image.src=key+'.webp';art[key]=image
}
function visuals(c){
 let particles=[],trail=[]
 function paint(k,x,y,w,h){let img=art[k];if(!img.naturalWidth)return false;c.drawImage(img,x,y,w,h);return true}
 function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 function sprite(id,x,y,w,h,angle=0){c.save();c.translate(x,y);c.rotate(angle);if(!paint('sprite'+id,-w/2,-h/2,w,h)){c.fillStyle=['#baff40','#ff3974','#43efff','#f97234','#fa40cd','#ff9532'][id];c.beginPath();c.roundRect(-w*.25,-h*.4,w*.5,h*.8,10);c.fill()}c.restore()}
 function scene(n,t){
 if(n===2){paint('scene2',0,0,420,438);return}
 paint('scene'+n,0,0,420,420)
 if(n===0){for(let j=0;j<28;j++){let x=j%2?17+j%13:405-j%19;c.fillStyle='#e799ff99';c.fillRect(x,(j*79+t*10)%480-55,1.3,15+j)}}
 if(n===1){for(let j=0;j<75;j++){c.fillStyle='#e5eeffac';c.fillRect(j*73%420,(j*31+t*(1+j%3))%420,1+j%2,1+j%5)}}
 }
 function boost(x,y,w,h,col){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#fff');g.addColorStop(.24,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x,y+h);c.fill();glow(x,y,w*4,col+'a0')}
 function car(k,y,player,t){let x=k*140+70,col=player?'#aaff22':'#ff2266';glow(x,y+47,62,col+'74');for(let off of [-16,16])boost(x+off,y+74,4,player?24+5*Math.sin(t):12,col);sprite(player?0:1,x,y+39,105,85)}
 function jet(x,y,r,t){glow(x,y+12,r*.8,'#14aaffaa');for(let a of [-1,1])boost(x+a*r*.073,y+r*.354,r*.044,r*(.4+.09*Math.sin(t)), '#18ebff');sprite(2,x,y,r,r)}
 function burst(x,y,col){for(let k=0;k<14;k++){let ang=Math.random()*6.28,s=1+Math.random()*4;particles.push({x,y,dx:s*Math.cos(ang),dy:s*Math.sin(ang),life:18,col})}}
 function sparks(){c.save();for(let p of particles){c.globalAlpha=p.life/18;p.x+=p.dx;p.y+=p.dy;p.dy+=.1;c.fillStyle=p.col;c.fillRect(p.x,p.y,3,3);p.life--}particles=particles.filter(p=>p.life);c.restore()}
 function trace(x,y,col,r){trail.unshift({x,y});if(trail.length>10)trail.pop();c.save();trail.forEach((p,j)=>{c.globalAlpha=.45-j*.042;c.fillStyle=col;c.beginPath();c.arc(p.x,p.y,r*(10-j)/10,0,7);c.fill()});c.restore()}
 function hoop(x,y,h,t){
 c.save();c.translate(h,215);c.strokeStyle='#ffffffe0';c.lineWidth=2
 for(let j=-4;j<=4;j++){c.beginPath();c.moveTo(j*11,0);c.lineTo(j*7+5,39);c.stroke()}
 for(let j=1;j<=3;j++){c.beginPath();c.ellipse(j,12*j,44-4*j,5,0,0,Math.PI*2);c.stroke()}
 c.lineWidth=6;c.strokeStyle='#fb4430';c.beginPath();c.ellipse(0,0,45,6,0,0,7);c.stroke();c.restore()
 trace(x,y,'#ffdd7c',14);c.save();c.translate(x,y);c.rotate(t*.09)
 let g=c.createRadialGradient(-5,-6,0,0,0,16);g.addColorStop(0,'#ffd085');g.addColorStop(.6,'#ff7921');g.addColorStop(1,'#a83508');c.fillStyle=g;c.beginPath();c.arc(0,0,15,0,7);c.fill();c.lineWidth=1.6;c.strokeStyle='#311124';c.stroke();c.clip();c.beginPath();c.moveTo(0,-15);c.lineTo(0,15);c.moveTo(-15,0);c.lineTo(15,0);c.stroke();for(let j of [-1,1]){c.beginPath();c.arc(j*21,0,14,0,7);c.stroke()}c.restore()
 }
 return {sprite,scene,glow,boost,car,jet,burst,sparks,trace,hoop}
}

// Keep the simulation in its original coordinates. Reallocate only just before
// drawing so rotating a paused game never clears the visible frame.
function gameSurface(canvas) {
  const c = canvas.getContext('2d')
  const w = canvas.width, h = canvas.height
  let dirty = true, ratio
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { dirty = true }) : null
  observer?.observe(canvas)
  function prepare() {
    const dpr = window.devicePixelRatio || 1
    if (observer && !dirty && dpr === ratio) return
    dirty = false
    ratio = dpr
    const cssWidth = canvas.clientWidth
    if (!cssWidth) return
    // Retain the original resolution as a floor. Bound GPU work on tablets.
    const min = w === h ? 2 : 1
    const scale = Math.min(Math.sqrt(2304000 / (w * h)), Math.max(min, cssWidth * dpr / w))
    const width = Math.round(w * scale), height = Math.round(h * scale)
    if (canvas.width === width && canvas.height === height) return
    canvas.width = width
    canvas.height = height
    c.setTransform(width / w, 0, 0, height / h, 0, 0)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
  }
  return {c, prepare, dispose: () => observer?.disconnect()}
}
