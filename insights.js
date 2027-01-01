// Retrospective isolation forest. No peeking into the forecast holdout during forecasting.
function isolation(series){
 let seed=913
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const rows=series.slice(7).map(([,v],i)=>[v,v-series[i+6][1],v-series[i][1]])
 const size=Math.min(128,rows.length),limit=Math.ceil(Math.log2(size))
 const cost=[0,0]
 for(let i=2;i<=size;i++)cost[i]=cost[i-1]+2/i
 function build(sample,depth){
  if(sample.length<=1||depth>=limit)return ()=>depth+cost[sample.length]
  const start=Math.floor(random()*3)
  for(let i=0;i<3;i++){
   const k=(start+i)%3,x=sample.map(row=>row[k]),min=Math.min(...x),max=Math.max(...x)
   if(max===min)continue
   const split=min+random()*(max-min)
   const left=build(sample.filter(row=>row[k]<split),depth+1),right=build(sample.filter(row=>row[k]>=split),depth+1)
   return row=>row[k]<split?left(row):right(row)
  }
  return ()=>depth+cost[sample.length]
 }
 const total=new Float64Array(rows.length)
 for(let n=0;n<64;n++){
  const sample=rows.slice()
  for(let i=0;i<size;i++){
   const j=i+Math.floor(random()*(sample.length-i))
   ;[sample[i],sample[j]]=[sample[j],sample[i]]
  }
  const tree=build(sample.slice(0,size),0)
  rows.forEach((row,i)=>total[i]+=tree(row))
 }
 return rows.map(([value,delta,weekly],i)=>({date:series[i+7][0],value,delta,weekly,score:2**(-total[i]/64/cost[size])}))
}
if(typeof module!=='undefined')module.exports={isolation}
else{
 let historySummary
 window.learn=(series,sample,scores,future)=>{
  const ranked=isolation(series).sort((a,b)=>b.score-a.score)
  const count=ranked.filter(x=>x.score>=.62).length
  historySummary={synthetic:sample,days:series.length,latestTonnes:series.at(-1)[1],MAE_tonnes:{ridge:scores[0],weekly:scores[1]},forecastTotalTonnes:future.reduce((s,x)=>s+x[1],0),unusualDays:count}
  $('flagSummary').textContent=count+' of '+ranked.length+' scored days above review threshold · top three shown'
  $('anomalies').replaceChildren()
  for(const r of ranked.slice(0,3)){
   const el=document.createElement('details')
   el.innerHTML='<summary>'+r.date+' · '+num(r.value,2)+' t <b>'+r.score.toFixed(3)+'</b></summary><p>Change since prior day '+num(r.delta,2)+' t · versus last week '+num(r.weekly,2)+' t. '+(r.score>=.62?'Check production and maintenance logs for context.':'Below threshold.')+'</p>'
   $('anomalies').append(el)
  }
  $('rankCSV').onclick=()=>download('isolation-scores.csv',['date,tonnes,change_day,change_week,score',...ranked.map(r=>[r.date,r.value,r.delta.toFixed(2),r.weekly.toFixed(2),r.score.toFixed(5)].join(','))].join('\n'))
  $('shareHistory').checked=false
  $('answer').textContent=''
 }
 function snapshot(){
  const r=calc(a)
  return {untrustedManual:$('includeText').checked?$('excerpt').value:undefined,simulation:{inputs:a,profitINR:r.profit,baselineProfitINR:calc(base).profit,gross_t:r.gross,saleable_t:r.sale,electricity_kWh:r.energy,improvements:options(a).map(o=>[o.label,o.gain])},roller:{dimensions_mm:values(),beam:$('beamText').textContent,faceLoad_kN_m:+$('lineLoad').value},history:$('shareHistory').checked?historySummary:'withheld'}
 }
 const status=$('aiStatus'),button=$('askAI')
 async function check(){
  button.disabled=true
  try{
   if(location.protocol==='file:')throw Error()
   const r=await fetch('/api/copilot',{cache:'no-store'}),info=await r.json()
   if(typeof info.configured!=='boolean')throw Error()
   status.textContent=info.configured?'Configured · '+info.model:'Setup needed · add GEMINI_API_KEY on the server and restart or redeploy.'
   button.disabled=!info.configured
  }catch{status.textContent='Server unavailable · launch with start.cmd or use Vercel.'}
 }
 $('copilot').onclick=()=>{$('assistant').showModal();check()}
 $('closeAI').onclick=()=>$('assistant').close()
 $('questionForm').onsubmit=async e=>{
  e.preventDefault()
  if(button.disabled)return
  const asked=$('question').value
  button.disabled=true
  $('answer').textContent='Reviewing the scenario…'
  try{
   const r=await fetch('/api/copilot',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:$('question').value,summary:snapshot()}),signal:AbortSignal.timeout(30000)})
   const data=await r.json()
   if(data.answer){
    const para=document.createElement('p')
    para.textContent=asked+' — '+data.answer
    $('turns').prepend(para)
   }
   $('answer').textContent=data.answer||data.error||'No response.'
  }catch{$('answer').textContent='Connection failed. Try again.'}
  finally{button.disabled=false}
 }
 for(const b of document.querySelectorAll('#prompts button'))b.onclick=()=>{$('question').value=b.textContent;$('question').focus()}
}
