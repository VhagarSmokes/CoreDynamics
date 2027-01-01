(()=>{
 const paths=[
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 'M3 6h5m4 0h9M3 18h10m4 0h4M8 4h4v4H8zM13 16h4v4h-4z',
 'M2 5h8l2 3h10v12H2z',
 'M5 2h10l4 4v16H5zM9 10h6m-6 4h6m-6 4h4',
 'M3 4h18v16H3zM9 4v16',
 'M3 6h18M3 12h18M3 18h18',
 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12l1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6'
 ]
 const icon=i=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
 const buttons=[...document.querySelectorAll('#rail button')]
 const actions=buttons.map((b,i)=>{
  const name=b.textContent
  b.title=name;b.setAttribute('aria-label',name)
  b.innerHTML=icon([0,1,2,3,4,8,10,7,5][i])+'<span>'+name+'</span><kbd>'+(i+1)+'</kbd>'
  return [name,()=>b.click()]
 })
 const root=document.documentElement
 function preference(key,v){try{if(v===undefined)return localStorage.getItem(key);localStorage.setItem(key,v)}catch{}}
 function theme(light){
  root.classList.toggle('day',light)
  $('theme').innerHTML=icon(light?9:8)
  $('theme').setAttribute('aria-label',$('theme').title=light?'Use dark theme':'Use light theme')
  preference('cd-theme',light?'day':'night')
 }
 theme(preference('cd-theme')==='day')
 $('theme').onclick=()=>theme(!root.classList.contains('day'))
 for(const [i,key] of ['fold','menu','expand'].entries())$(key).innerHTML=icon(5+i)
 $('commands').insertAdjacentHTML('afterbegin',icon(10))
 function fold(on){
  root.classList.toggle('compact',on)
  $('fold').setAttribute('aria-expanded',!on)
  $('fold').setAttribute('aria-label',$('fold').title=on?'Expand sidebar':'Collapse sidebar')
  preference('cd-compact',String(on));window.dispatchEvent(new Event('resize'))
 }
 $('fold').onclick=()=>fold(!root.classList.contains('compact'))
 fold(preference('cd-compact')==='true')
 function menu(on){root.classList.toggle('open',on);$('menu').setAttribute('aria-expanded',on)}
 $('menu').onclick=()=>menu(!root.classList.contains('open'))
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('header,#menu'))menu(false)})
 window.showView=i=>{
  window.refreshLabs?.(i)
  menu(false)
  for(const b of buttons){
   if(+b.dataset.tab===i){$('current').textContent=b.title;b.setAttribute('aria-current','page')}
   else b.removeAttribute('aria-current')
  }
 }
 showView(3)
 $('expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}
  catch{root.classList.toggle('wide');window.dispatchEvent(new Event('resize'))}
 }
 document.onfullscreenchange=()=>$('expand').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
 actions.push(['Toggle theme',()=>$('theme').click()],['Full screen',()=>$('expand').click()],['Export cases CSV',()=>$('export').click()],['Gemini copilot',()=>$('copilot').click()],['Production history',()=>{tab(3);$('source').scrollIntoView({block:'center'})}])
 function filter(){
  $('matches').replaceChildren()
  for(const [label,run] of actions)if(label.toLowerCase().includes($('filter').value.toLowerCase().trim())){
   const b=document.createElement('button');b.textContent=label
   b.onclick=()=>{$('palette').close();run()};$('matches').append(b)
  }
  if(!$('matches').childElementCount)$('matches').textContent='No matching actions'
 }
 $('commands').onclick=()=>{$('filter').value='';filter();$('palette').showModal();$('filter').focus()}
 $('dismiss').onclick=()=>$('palette').close()
 $('filter').oninput=filter
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){menu(false);root.classList.remove('wide')}
  if($('palette').open){
   if(e.key==='Enter'&&e.target===$('filter'))$('matches').firstElementChild?.click()
   if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    const items=[$('filter'),...$('matches').children]
    items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
   }
   return
  }
  if(document.querySelector('dialog[open]'))return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('commands').click();return}
  if(e.target.closest('input,select,textarea,[contenteditable]')||e.altKey||e.ctrlKey||e.metaKey)return
  if(/^[1-9]$/.test(e.key))buttons[+e.key-1].click()
 })
 window.diagram=i=>{
  const rolls=[[[28,28,10],[70,28,10],[112,28,10],[154,28,10]],[[58,17,14],[58,47,14],[120,17,14],[120,47,14]],[[24,43,17],[56,21,17],[88,43,17],[120,21,17],[152,43,17]],[[48,45,12],[109,31,27]]][i]
  const web=['M5 17H176','M5 32H176','M4 31L24 25 56 39 88 25 120 39 152 25 176 31','M4 31H49L91 9'][i]
  $('profile').innerHTML='<svg viewBox="0 0 180 64" fill="none"><path d="M0 32H180" stroke="#628298" stroke-dasharray="2 5"/>'+rolls.map(([x,y,r])=>'<g transform="translate('+x+' '+y+')" stroke="currentColor"><circle r="'+r+'"/><circle r="'+r*.67+'" opacity=".4"/><circle r="3"/><path class="spoke" d="M3 0H'+(r-1)+'"/></g>').join('')+'<path d="'+web+'" stroke="#ffa548" stroke-width="2"/></svg>'
 }
 diagram(selected)
 const pause=$('motion')
 const updateMotion=()=>{
  const paused=$('flow').classList.contains('paused')
  root.classList.toggle('still',paused)
  pause.textContent=paused?'Resume motion':'Pause motion'
 }
 pause.addEventListener('click',updateMotion)
 updateMotion()
 const plot=$('plot'),tip=document.createElement('output')
 plot.after(tip);plot.tabIndex=0;plot.setAttribute('aria-label','Daily output. Use left and right arrows to inspect points.')
 let cursor=34
 function inspectPoint(i){
  cursor=Math.min(41,Math.max(0,i))
  const [date,v]=window.plotData[cursor]
  tip.textContent=date+'   ·   '+num(v,2)+' t   ·   '+(cursor<35?'History':'Forecast')
  plot.querySelectorAll('circle').forEach((p,k)=>p.classList.toggle('point',k===cursor))
 }
 plot.onpointermove=e=>{const box=plot.querySelector('svg').getBoundingClientRect();inspectPoint(Math.round(((e.clientX-box.left)*690/box.width-85)/14))}
 plot.onfocus=()=>inspectPoint(cursor)
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspectPoint(cursor+(e.key==='ArrowLeft'?-1:1))}}
 new MutationObserver(()=>inspectPoint(34)).observe(plot,{childList:true})
 inspectPoint(34)
})();

// The backdrop is decorative and has its own frame budget, separate from the 3D renderer.
;(()=>{
 const canvas=$('weather'),ctx=canvas.getContext('2d')
 const effect=$('effect'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let frame=0,visible=true,last=0,elapsed=0
 const particles=Array.from({length:84},(_,i)=>[Math.random(),Math.random(),.3+(i%7)/8])
 function draw(time){
  frame=requestAnimationFrame(draw)
  if(time-last<33)return
  elapsed+=Math.min(60,time-last)*.001;last=time
  const w=canvas.width,h=canvas.height
  ctx.clearRect(0,0,w,h)
  if(effect.value==='snow'){
   for(const [u,v,s] of particles){
    ctx.fillStyle='rgba(190,229,255,'+(.18+s*.38)+')'
    ctx.beginPath();ctx.arc(u*w+14*Math.sin(elapsed*.8+v*8),(v*h+elapsed*27*s)%h,1.65*s,0,2*Math.PI);ctx.fill()
   }
   return
  }
  const wave=(u,i)=>h*(.79+.046*Math.sin(u*8-elapsed+i*.09)+.023*Math.sin(u*17+elapsed*.7+i*.12)+i*.009)
  for(let i=0;i<23;i++){
   ctx.beginPath()
   for(let x=0;x<=w+5;x+=5)ctx.lineTo(x,wave(x/w,i))
   ctx.strokeStyle='rgba(53,195,234,'+(.07+.18*(1-i/23))+')';ctx.stroke()
  }
  for(const [x,v,s] of particles){
   const u=(x+elapsed*.09*s)%1
   ctx.fillStyle='#80efffa1';ctx.fillRect(u*w,wave(u,v*20),2*s,1.2)
  }
 }
 function restart(){
  cancelAnimationFrame(frame)
  canvas.width=Math.min(1250,canvas.clientWidth);canvas.height=canvas.clientHeight
  const paused=$('flow').classList.contains('paused')
  $('pauseFX').textContent=paused?'Resume':'Pause'
  if(!visible||document.hidden||!canvas.width||effect.value==='off'||paused||reduced.matches)return
  last=performance.now();frame=requestAnimationFrame(draw)
 }
 function accessibility(){
  effect.disabled=reduced.matches
  $('pauseFX').hidden=reduced.matches
  if(reduced.matches)effect.value='off'
  restart()
 }
 try{effect.value=localStorage.getItem('cd-effect')||'water'}catch{}
 effect.onchange=()=>{try{localStorage.setItem('cd-effect',effect.value)}catch{}restart()}
 $('pauseFX').onclick=()=>$('motion').click()
 $('motion').addEventListener('click',restart)
 new ResizeObserver(restart).observe(canvas)
 new IntersectionObserver(([item])=>{visible=item.isIntersecting;restart()}).observe(canvas)
 document.addEventListener('visibilitychange',restart)
 reduced.addEventListener('change',accessibility)
 accessibility()
})();
