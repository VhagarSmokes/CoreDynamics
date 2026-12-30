if(typeof module!=="undefined")var calc=require("./model").calc
function simulateProfit(input,variation){
 let seed=7719
 const perturb=(value,range,min,max)=>{
  seed=seed*16807%2147483647
  return Math.max(min,Math.min(max,value+range*(2*seed/2147483647-1)))
 }
 const values=Array.from({length:10000},()=>calc({...input,
  stop:perturb(input.stop,60,0,1440),
  reject:perturb(input.reject,2,0,100),
  price:perturb(input.price,input.price*variation/100,10000,120000)
 }).profit/100000).sort((a,b)=>a-b)
 const min=values[0],step=(values.at(-1)-min)/40||1
 const bins=Array(40).fill(0)
 for(const v of values)bins[Math.min(39,Math.floor((v-min)/step))]++
 return {bins,min,step,low:values[500],high:values[9499],median:values[5000],loss:values.filter(x=>x<0).length/100}
}
if(typeof module!=='undefined')module.exports={simulateProfit}
else{
 let timerId
 window.stress=()=>{
  clearTimeout(timerId)
  timerId=setTimeout(()=>{
   const r=simulateProfit(a,+$('shock').value)
   $('distribution').innerHTML=r.bins.map((v,i)=>'<i class="'+(r.min+(i+.5)*r.step<0?'loss':'')+'" style="height:'+100*v/Math.max(...r.bins)+'%" title="₹'+num(r.min+i*r.step,2)+' to '+num(r.min+(i+1)*r.step,2)+' lakh · '+v+' days"></i>').join('')
   $('range').textContent='Median ₹'+num(r.median,2)+' lakh · '+num(r.loss,2)+'% of trials lost money'
   $('range').insertAdjacentHTML('beforeend','<p>Central 90% · ₹'+num(r.low,2)+' to ₹'+num(r.high,2)+' lakh</p>')
  },90)
 }
 $('shock').onchange=window.stress
 window.stress()
 window.renderFlow=()=>{
  const r=calc(a),max=a.rate*24
  const rows=[['Scheduled',max,'rate'],['Lost to stops',max-r.gross,'stop'],['Rejected',r.gross-r.sale,'reject'],['Saleable',r.sale,'price']]
  $('pipeline').replaceChildren()
  rows.forEach(([label,v,id],i)=>{
   const b=document.createElement('button')
   const color=i===1||i===2?'#ffb469':'#56dfcd'
   b.innerHTML='<span>'+label+'</span><b>'+num(v,2)+' t</b><svg viewBox="0 0 200 32" aria-hidden="true"><rect x="0" y="12" width="200" height="8" rx="4" fill="#24303b"/><rect y="12" width="'+200*v/max+'" height="8" rx="4" fill="'+color+'"/><path d="M0 16H'+200*v/max+'" stroke="#fff" opacity=".6" stroke-width="2"/></svg><span>'+num(v/max*100,1)+'% of scheduled</span>'
   b.onclick=()=>{tab(0);$(id).closest('details')?.setAttribute('open','');$(id).focus();$(id).scrollIntoView({block:'center'})}
   $('pipeline').append(b)
  })
 }
 $('motion').onclick=()=>{$('motion').textContent=$('flow').classList.toggle('paused')?'Resume flow':'Pause flow'}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('motion').hidden=true
 window.renderFlow()
 window.compareCases=()=>{
  const items=[{name:'Baseline',a:base},{name:'Current',a},...cases]
  const selectors=[$('leftCase'),$('rightCase')]
  function refresh(){
   const pair=selectors.map(el=>items[el.selectedIndex].a)
   const [l,r]=pair.map(calc)
   const rows=[['Output',...pair.map(x=>num(calc(x).sale,2)+' t')],['Downtime',...pair.map(x=>num(x.stop)+' min')],['Electricity',...pair.map(x=>num(calc(x).energy/1000,1)+' MWh')],['Costs',money(l.cost),money(r.cost)],['Profit',money(l.profit),money(r.profit)]]
   $('comparison').innerHTML=rows.map(([name,x,y])=>'<div class="line"><span>'+name+'</span><b>'+x+'</b><b>'+y+'</b></div>').join('')+'<p>Second case minus first · '+money(r.profit-l.profit)+' daily profit</p>'
  }
  selectors.forEach((el,i)=>{el.replaceChildren();items.forEach(item=>el.add(new Option(item.name)));el.selectedIndex=i;el.onchange=refresh})
  refresh()
 }
}
