render()
{
 const params=new URLSearchParams(location.search)
 const id=params.has('race')?21:Number(params.get('game'))
 const code=params.get(id===21?'race':'room')
 if(code&&Number.isInteger(id)&&id>=21&&id<=28){
  history.replaceState(null,'',location.pathname)
  Arena.open(id)
  $('#code').value=code.slice(0,6).toUpperCase()
  $('.join button').focus()
 }
}
