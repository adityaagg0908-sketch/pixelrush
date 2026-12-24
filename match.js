// Shared by the Worker and renderer. Only the server can confirm a result.
// Input changes are numbered per seat, so retries cannot trigger a second jump.
const MatchEngine=(()=>{
 const hz=120,maxTicks=hz*300
 const frameAt=ms=>Math.max(0,Math.min(maxTicks,Math.floor(ms*hz/1000)))
 function make(id,seed,view={}){
  let frame=0,end=null,masks=[0,0],jumps=[false,false],ack=[0,0]
  const game=Duels.sim({
    ...view,seed,colors:view.colors||['#44edff','#ff963e'],note:view.note||{},
    get elapsed(){return frame/hz},
    result(w,text){end={w,text}}
  },id)
  function restore(s){
   frame=s.frame;end=s.end;masks=s.masks.slice();jumps=s.jumps.slice();ack=s.ack.slice()
   game.restore(s.game)
  }
  function snapshot(){return {frame,end,masks:masks.slice(),jumps:jumps.slice(),ack:ack.slice(),game:game.snapshot()}}
  function advance(target){
   const cap=Math.min(target,maxTicks)
   while(frame<cap&&!end){
    frame++
    const controls=masks.map((m,i)=>({x:((m>>3)&1)-(m&1),y:((m>>2)&1)-((m>>1)&1),press:jumps[i]}))
    game.step(controls,1/hz)
    jumps[0]=jumps[1]=false
   }
   if(frame>=maxTicks&&!end)end={w:-1,text:'Five minutes played · Time limit reached'}
  }
  function apply(player,changes,until){
   for(const [n,at,mask] of changes){
    if(n<=ack[player])continue
    if(n!==ack[player]+1)throw Error('Missing control change')
    advance(Math.min(until,at))
    if((mask&2)&&!(masks[player]&2))jumps[player]=true
    masks[player]=mask;ack[player]=n
   }
  }
  return {restore,snapshot,apply,advance,draw:game.draw,get frame(){return frame},get end(){return end}}
 }
 return {make,frameAt}
})()
