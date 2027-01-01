;(()=>{
const local=location.origin==='http://127.0.0.1:8080'
for(const id of ['desktopTools','pdfTools','mqtt'])$(id).hidden=!local
async function request(action,body={}){
 const response=await fetch('/local/'+action,{method:'POST',headers:{'X-Workspace':'1'},body:body instanceof File?body:JSON.stringify(body)})
 if(!response.ok)throw Error((await response.json()).error)
 return action==='report'?response.arrayBuffer():response.json()
}
function safe(fn){return async()=>{try{await fn()}catch(e){notify(e.message)}}}
function fill({items}){
 $('archives').replaceChildren(...items.map(([id,title])=>new Option('#'+id+' · '+title,id)))
 $('restoreProject').disabled=!items.length
}
if(local){
 safe(async()=>fill(await request('list')))()
 async function telemetry(){
  if(!$('health').hidden&&!document.hidden){
   try{
    const r=await (await fetch('/local/telemetry')).json()
    $('reading').textContent=r.received?new Date(r.received*1000).toLocaleString()+' · '+r.rpm+' rpm · '+r.temperature+' °C · '+r.vibration+' mm/s'+(Date.now()/1000-r.received>30?' · stale':''):'No live sample. Check MQTT settings. The plots above remain simulated.'
   }catch{$('reading').textContent='Bridge unavailable'}
  }
 }
 setInterval(telemetry,3000)
}
$('archive').onclick=safe(async()=>{
 const name=$('projectTitle').value.trim()
 if(!name)throw Error('Enter a project name')
 fill(await request('save',{name,settings:{a,base,dimensions:values(),load:+$('lineLoad').value}}))
 notify('Snapshot saved locally')
})
$('restoreProject').onclick=safe(async()=>{
 const data=await request('load',{id:$('archives').value})
 calc(data.a);calc(data.base)
 data.dimensions.forEach((v,i)=>$('dim'+i).value=v)
 $('lineLoad').value=data.load
 a=data.a;base=data.base;sync();updateRoll();tab(0)
})
$('excel').onclick=safe(async()=>{
 const b=calc(base),r=calc(a)
 const rows=[...fields.map(([k,label])=>[label.replace(/[^a-zA-Z ]/g,' '),base[k],a[k]]),...['sale','energy','revenue','cost','profit'].map(k=>[k,b[k],r[k]])]
 download('comparison.xlsx',await request('report',rows))
})
$('openBook').onclick=()=>$('book').click()
$('book').onchange=safe(async()=>{
 const f=$('book').files[0];if(!f)return
 $('book').value=''
 const data=await request('import',f)
 dashboard(parseSeries(data.csv),false)
 $('source').textContent=$('source').textContent.replace('Local CSV','Local XLSX')
 tab(3);$('source').scrollIntoView({block:'center'})
})
$('manual').onchange=safe(async()=>{
 $('includeText').checked=false;$('excerpt').value=''
 const f=$('manual').files[0]
 if(f)$('excerpt').value=(await request('manual',f)).text
})
$('clearTurns').onclick=()=>{$('turns').replaceChildren();$('answer').textContent=''}
$('instruction').oninput=()=>{$('confirmTrial').hidden=true;$('trialSummary').textContent=''}
$('previewTrial').onclick=()=>{
 const plan={...a}
 $('confirmTrial').hidden=true
 try{
  for(const part of $('instruction').value.toLowerCase().split(',')){
   const match=part.trim().match(/^(downtime|rejects|steam)\s+(\d+(?:\.\d+)?)$/)
   if(!match)throw Error()
   plan[({downtime:'stop',rejects:'reject',steam:'steam'})[match[1]]]=Number(match[2])
  }
  const r=calc(plan)
  $('trialSummary').textContent=plan.stop+' min · '+plan.reject+'% rejected · '+plan.steam+' t/t steam · '+money(r.profit)+' profit per day'
  $('confirmTrial').hidden=false
  $('confirmTrial').onclick=()=>{a=plan;sync();$('assistant').close();tab(0);$('instruction').oninput()}
 }catch{$('trialSummary').textContent='Use the example format and simulator limits.'}
}
let call,seq=0
function end(){
 seq++;const current=call;call=null
 $('voice').textContent='Start call';$('callState').textContent=''
 current?.stop()
}
$('assistant').addEventListener('close',end)
$('voice').onclick=async()=>{
 if(call||$('voice').textContent==='Cancel')return end()
 const key=$('publicKey').value.trim(),id=$('voiceId').value.trim()
 if(!key||!id){$('callState').textContent='Enter both values.';return}
 const token=++seq
 $('voice').textContent='Cancel';$('callState').textContent='Connecting…'
 try{
  const mod=await import('https://esm.sh/@vapi-ai/web@3.1.1')
  if(token!==seq)return
  const Client=mod.default?.default||mod.default
  const active=call=new Client(key)
  active.on('call-start',()=>{if(token===seq){$('voice').textContent='End call';$('callState').textContent='In call'}else active.stop()})
  active.on('call-end',()=>{if(token===seq){call=null;end()}})
  active.on('error',()=>{if(token===seq){end();$('callState').textContent='Voice error. Check Vapi settings and microphone.'}})
  await active.start(id)
  if(token!==seq)active.stop()
 }catch{if(token===seq){end();$('callState').textContent='Could not connect to Vapi.'}}
}
})()
