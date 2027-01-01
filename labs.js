;(()=>{
const val=id=>Number($(id).value)
const row=(title,value)=>'<div class="row"><span>'+title+'</span><b>'+value+'</b></div>'
function controls(parent,items,update){
 items.forEach(([id,text,lo,hi,step,v])=>{
  const label=document.createElement('label')
  label.innerHTML='<span class="line">'+text+'<output id="'+id+'Out"></output></span><input type="range" id="'+id+'" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+v+'">'
  $(parent).append(label)
  const refresh=()=>$(id+'Out').textContent=$(id).value
  $(id).oninput=()=>{refresh();update()}
  refresh()
 })
}
const svg=(data,h=144)=>'<svg viewBox="0 0 580 '+h+'">'+data+'</svg>'
function fft(x){
 if(x.length===1)return [[x[0],0]]
 const even=fft(x.filter((_,i)=>i%2===0)),odd=fft(x.filter((_,i)=>i%2))
 return x.map((_,i)=>{
  const j=i%even.length,t=-2*Math.PI*i/x.length,[r,s]=odd[j]
  return [even[j][0]+r*Math.cos(t)-s*Math.sin(t),even[j][1]+r*Math.sin(t)+s*Math.cos(t)]
 })
}
function signal(){
 const f=val('rpm')/60,w=val('wear')/100,k=$('fault').selectedIndex
 const temp=42+f*.32+w*(k===3?54:k===2?22:5)
 const x=Array.from({length:512},(_,i)=>{
  const t=i/512*Math.PI*2
  return (.8+(k===1?5*w:0))*Math.sin(f*t)+.2*Math.sin(2*f*t)+(k===2?4*w:.06)*Math.sin(4*f*t)+.12*Math.cos(173*t)
 })
 const y=fft(x).slice(0,256).map(z=>Math.hypot(...z)/256)
 const peak=y.indexOf(Math.max(...y))
 $('waveform').innerHTML=svg('<path d="M0 72H580" stroke="#637a91"/><polyline stroke="#29bfae" fill="none" stroke-width="1.6" points="'+x.map((v,i)=>[i*579/511,72-v*10]).join(' ')+'"/>')
 $('fft').innerHTML=svg(y.map((v,i)=>'<path d="M'+(i*2.25+2)+' 124v-'+v*20+'" stroke="#f59944" stroke-width="2"/>').join('')+'<text y="142" fill="currentColor">0 Hz</text><text x="520" y="142" fill="currentColor">255 Hz</text>')
 $('peakHz').textContent='Peak '+peak+' Hz · '+num(Math.max(...y),2)+' mm/s amplitude'
 $('faultTitle').textContent=num(temp,1)+' °C · '+num(Math.sqrt(mean(x.map(v=>v*v))),2)+' mm/s RMS'
 $('heatStrip').innerHTML=svg([0,1,2,3].map((i)=>{
  const value=[32+f*.14,temp,90+f*.42,36+f*.18][i]
  return '<rect x="'+(i*145+2)+'" y="8" width="139" height="76" rx="7" fill="hsl('+Math.max(5,213-1.9*value)+' 62% 36%)"/><text x="'+(i*145+70)+'" y="35" text-anchor="middle" fill="white">'+stages[i][0]+'</text><text x="'+(i*145+70)+'" y="66" font-size="20" text-anchor="middle" fill="white">'+value.toFixed(1)+' °C</text>'
 }).join(''),90)
 $('signalNote').textContent=['Nominal synthetic shaft rotation.','Imbalance raises the once-per-revolution component.','The example injects a fourth harmonic. It is not a bearing diagnosis.','Heat rises independently of vibration in this example.'][k]+' Speed also sets the overview animation rate.'
 $('trace').onclick=()=>download('simulated-signal.csv',['seconds,velocity_mm_s,temperature_C',...x.map((v,i)=>[i/512,v,temp].join(','))].join('\n'))
}
controls('signalInputs',[['rpm','Shaft speed · rpm',600,3000,60,1200],['wear','Scenario severity · %',0,100,1,65]],signal)
$('fault').onchange=signal
let replay
$('replay').onclick=()=>{
 if(replay){clearInterval(replay);replay=null;$('replay').textContent='Replay wear';return}
 $('fault').selectedIndex=2;$('wear').value=0;$('replay').textContent='Stop replay'
 replay=setInterval(()=>{
  if($('health').hidden||val('wear')>=100)return $('replay').click()
  $('wear').value=val('wear')+1;$('wear').oninput()
 },120)
}
function heat(){$('heatResult').textContent='Ideal water heating duty · '+num(val('water')*4.186*val('rise'),2)+' kW at constant specific heat, excluding losses and phase changes.'}
controls('heatInput',[['water','Flow · kg/s',1,50,1,8],['rise','Temperature rise · K',1,60,1,15]],heat)
heat();signal()
let jobs=[]
try{const stored=JSON.parse(localStorage.getItem('cd-jobs'));if(Array.isArray(stored))jobs=stored.filter(r=>typeof r?.task==='string'&&typeof r.date==='string')}catch{}
function listJobs(){
 $('jobs').replaceChildren()
 jobs.sort((a,b)=>a.date.localeCompare(b.date)).forEach((job,i)=>{
  const el=document.createElement('div'),done=document.createElement('button')
  el.className='row';el.textContent=job.date+' · '+job.task;done.textContent=job.done?'Reopen':'Complete'
  done.onclick=()=>{jobs[i].done=!job.done;listJobs()};el.append(done);$('jobs').append(el)
 })
 try{localStorage.setItem('cd-jobs',JSON.stringify(jobs))}catch{notify('Tasks retained for this session only')}
}
$('logForm').onsubmit=e=>{e.preventDefault();if(!$('job').value.trim())return;jobs.push({date:$('due').value,task:$('job').value});$('job').value='';listJobs()}
listJobs()

// Exact enumeration of the 32 coalitions over a fixed empirical background.
const names=['Air · K','Process · K','Speed · rpm','Torque · Nm','Tool wear · min']
function predict(x){
 let logit=benchmark.bias
 for(let t of benchmark.trees){
  while(Array.isArray(t))t=t[Math.fround(x[t[0]])<=t[1]?2:3]
  logit+=t
 }
 return 1/(1+Math.exp(-logit))
}
function classify(){
 const x=names.map((_,i)=>val('ml'+i))
 const score=Array.from({length:32},(_,mask)=>mean(benchmark.reference.map(r=>predict(r.map((v,i)=>mask&(1<<i)?x[i]:v)))))
 const attribution=names.map((name,i)=>{
  let sum=0
  for(let mask=0;mask<32;mask++)if(!(mask&(1<<i))){
   const count=mask.toString(2).split('1').length-1
   sum+=(score[mask|(1<<i)]-score[mask])/[5,20,30,20,5][count]
  }
  return [name,sum]
 })
 $('riskScore').textContent=num(score[31]*100,2)+'%'
 $('attrib').innerHTML=attribution.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([name,v])=>row(name,(v>0?'+':'')+num(100*v,2)+' pp')).join('')
 $('shapNote').textContent='Interventional SHAP · percentage-point changes from '+num(100*score[0],2)+'% using 16 training examples. Associations only.'
}
controls('classInputs',[[295,305,.1,300],[305,315,.1,310],[1100,2900,1,1500],[0,80,.1,40],[0,260,1,70]].map((args,i)=>['ml'+i,names[i],...args]),classify)
$('example').onclick=()=>{benchmark.example.forEach((v,i)=>{$('ml'+i).value=v;$('ml'+i+'Out').textContent=$('ml'+i).value});classify()}
$('benchTable').innerHTML=benchmark.scores.map((s,i)=>row(i?'Gradient boosting':'Random forest','AP '+s[0]+' · precision '+s[1]+' · recall '+s[2])).join('')
function engine(){
 const ix=val('engine')-1,[p,t]=benchmark.engines[ix]
 $('rulValue').textContent=num(p,1)+' predicted · '+t+' actual cycles'
 $('rulSummary').textContent='Absolute error '+num(Math.abs(p-t),1)+' cycles. Test MAE '+benchmark.mae+' versus '+benchmark.baseline+' for a constant training median. Model uses cycle number and up to 15 trailing cycles of sensor data.'
 const max=Math.max(...benchmark.engines.flat())
 $('rulPlot').innerHTML=svg(benchmark.engines.map(([a,b],i)=>'<g transform="translate('+(i*5.7+6)+' 0)"><path d="M0 170V'+(170-a*150/max)+'" stroke="#ffa85b" stroke-width="2"/><circle cy="'+(170-b*150/max)+'" r="2" fill="#56dfcd"/>'+(i===ix?'<rect x="-3" y="2" width="6" height="171" stroke="white" fill="none"/>':'')+'</g>').join(''),180)
}
controls('enginePick',[['engine','Test engine',1,100,1,1]],engine)
$('rulCSV').onclick=()=>download('FD001.csv',['unit,prediction,actual,absolute_error',...benchmark.engines.map(([a,b],i)=>[i+1,a,b,Math.abs(a-b).toFixed(2)].join(','))].join('\n'))
classify();engine()
let pinned
function stressMap(){
 const [l,d,j,e]=values(),length=l+2*e,rho=[7850,2700,4430][$('material').selectedIndex]
 const weight=D=>Math.PI*D*D/4*rho*9.81e-9
 const q=weight(j),delta=weight(d)+val('lineLoad')-q
 const reaction=(q*length+delta*l)/2
 const torque=val('torque')*1000
 function vm(x,D){
  const z=Math.min(x,length-x)
  const moment=reaction*z-q*z*z/2-delta*Math.max(0,z-e)**2/2
  return Math.hypot(32*moment,Math.sqrt(3)*16*torque)/(Math.PI*D**3)
 }
 const max=Math.max(vm(e,j),vm(length/2,d))
 const mass=Math.PI/4*(l*d*d+2*e*j*j)*rho*1e-9
 $('sizeLabel').textContent=l+' × Ø'+d+' mm face · Ø'+j+' mm journals · '+num(mass,1)+' kg'
 $('stressMap').innerHTML=svg(Array.from({length:280},(_,i)=>{
  const x=(i+.5)*length/280,D=Math.min(x,length-x)<e?j:d,v=vm(x,D)
  return '<rect x="'+(10+i*2)+'" y="'+(75-55*D/d)+'" width="2.25" height="'+110*D/d+'" fill="hsl('+(194-185*v/max)+' 79% 54%)"><title>'+num(x)+' mm · '+num(v,2)+' MPa</title></rect>'
 }).join(''))
 $('maxStress').textContent='Peak '+num(max,2)+' MPa'
 $('stressNote').textContent='Nominal von Mises surface stress from bending and torque. Includes self-weight and CAD face load of '+val('lineLoad')+' kN/m. Relative colour scale per design. Excludes stress concentrations and fatigue. Material changes density here only.'
 const life=(val('capacity')/val('bearingLoad'))**3*1e6/(60*val('shaftRpm'))
 $('bearingHours').textContent=num(life)+' hours · '+num(life/24)+' days'
 $('compareDesign').textContent=pinned?'Versus '+pinned.name+' · '+num(mass-pinned.mass,2)+' kg and '+num(max-pinned.max,2)+' MPa change.':'Pin a reference, then change material or edit dimensions.'
 $('pinDesign').onclick=()=>{pinned={mass,max,name:$('material').value+' Ø'+d+' / Ø'+j};stressMap()}
}
controls('shaftInputs',[['torque','Applied torque · Nm',0,30000,100,5000]],stressMap)
controls('bearingInputs',[['capacity','Dynamic rating · kN',1,300,1,100],['bearingLoad','Equivalent load · kN',1,150,1,25],['shaftRpm','Speed · rpm',60,3000,60,1200]],stressMap)
$('material').onchange=stressMap;stressMap()
const sheet=$('sheet'),ctx=sheet.getContext('2d',{willReadFrequently:true})
let original,demo=true
function scan(){
 const w=sheet.width,h=sheet.height,pixels=original.data,im=ctx.createImageData(w,h)
 im.data.set(pixels)
 const gray=i=>(pixels[i*4]+pixels[i*4+1]+pixels[i*4+2])/3
 let n=0
 for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){
  const i=y*w+x
  if(Math.abs(gray(i)-(gray(i-4)+gray(i+4)+gray(i-4*w)+gray(i+4*w))/4)>val('contrast')){
   im.data.set([255,62,38,255],4*i);n++
  }
 }
 ctx.putImageData(im,0,0)
 $('flagged').textContent=(demo?'Synthetic sheet':'Local image')+' · '+n+' highlighted pixels · '+num(n*100/(w*h),2)+'% of frame'
}
controls('sensitivity',[['contrast','Contrast threshold',5,140,1,30]],scan)
$('demoSheet').onclick=()=>{
 demo=true;sheet.width=480;sheet.height=240
 ctx.fillStyle='#e7dcca';ctx.fillRect(0,0,480,240)
 ctx.fillStyle='#826a4a';ctx.fillRect(72,44,3,123);ctx.beginPath();ctx.arc(317,80,6,0,7);ctx.fill()
 original=ctx.getImageData(0,0,480,240);scan()
}
$('imageInput').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>8000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error()
  const img=await createImageBitmap(f),s=Math.min(1,720/img.width,540/img.height)
  if(Math.min(img.width,img.height)*s<12){img.close();throw Error()}
  sheet.width=img.width*s;sheet.height=img.height*s;ctx.drawImage(img,0,0,sheet.width,sheet.height);img.close()
  original=ctx.getImageData(0,0,sheet.width,sheet.height);demo=false;scan()
 }catch{notify('Choose a valid PNG, JPEG or WebP under 8 MB.')}finally{e.target.value=''}
}
$('demoSheet').click()

let candidates=[]
function finance(){
 const c=candidates[$('candidate').selectedIndex]
 if(!c)return
 const base=calc(a),days=val('days'),capital=val('capex')*1e5
 const cash=(c.profit-base.profit)*days-val('opex')*1e5
 const npv=r=>Array.from({length:5},(_,i)=>cash/(1+r)**(i+1)).reduce((s,v)=>s+v,-capital)
 let lo=-.99999,hi=1
 while(npv(hi)>0)hi*=2
 for(let i=0;i<75;i++){const mid=(lo+hi)/2;if(npv(mid)>0)lo=mid;else hi=mid}
 $('pick').textContent='Profit '+money(c.profit)+' · '+num(c.energy/1000,2)+' MWh · '+num(c.sale,2)+' saleable t per day'
 $('finance').innerHTML=[['Annual net benefit',money(cash)],['Annual simple ROI',num(100*cash/capital,1)+'%'],['Simple payback',cash>0?num(capital/cash,2)+' years':'No payback'],['Five-year NPV',money(npv(val('discount')/100))],['IRR',cash>0?num(lo*100,2)+'%':'Undefined'],['Annual electricity emissions change',num((c.energy-base.energy)*days*val('carbon')/1000,2)+' t CO₂e']].map(r=>row(...r)).join('')
 $('adopt').onclick=()=>{a={...c.input};sync();tab(0)}
}
controls('cashInputs',[['capex','Capital · ₹ lakh',1,500,1,100],['opex','Annual extra costs · ₹ lakh',0,500,1,20],['days','Days per year',1,365,1,300],['discount','Discount rate · %',0,35,1,12],['carbon','Illustrative kg CO₂e / kWh',0,2,.01,.7]],finance)
function optimize(){
 candidates=[]
 const choices=options(a)
 for(let mask=0;mask<2**choices.length;mask++){
  const input={...a},labels=[]
  choices.forEach((item,k)=>{
   if(mask&(1<<k)){
    for(const key in item.x)if(item.x[key]!==a[key])input[key]=item.x[key]
    labels.push(item.label.replace(/[0-9.]+/,num(item.amount,2)))
   }
  })
  candidates.push({...calc(input),input,label:labels.join(' + ')||'Current day'})
 }
 candidates.sort((a,b)=>b.profit-a.profit)
 const domain=k=>{const x=candidates.map(c=>c[k]),min=Math.min(...x);return v=>(v-min)/(Math.max(...x)-min||1)}
 const x=domain('energy'),y=domain('profit')
 $('candidate').replaceChildren()
 $('pareto').innerHTML=svg(candidates.map((c,i)=>{
  const frontier=!candidates.some(o=>o.profit>=c.profit&&o.energy<=c.energy&&(o.profit>c.profit||o.energy<c.energy))
  $('candidate').add(new Option((frontier?'★ ':'')+c.label,i))
  return '<circle data-choice="'+i+'" cx="'+(30+x(c.energy)*520)+'" cy="'+(200-y(c.profit)*170)+'" r="7" fill="'+(frontier?'#ff9f42':'#39beb1')+'"><title>'+c.label+'</title></circle>'
 }).join('')+'<text x="12" y="14" fill="currentColor">Higher profit ↑</text><text x="381" y="233" fill="currentColor">More electricity →</text>',240)
 $('pareto').onclick=e=>{if(e.target.dataset.choice!==undefined){$('candidate').selectedIndex=+e.target.dataset.choice;finance()}}
 $('candidate').onchange=finance
 $('planCSV').onclick=()=>download('plans.csv',['downtime_min,reject_pct,power_kWh_t,steam_t_t,profit_INR,energy_kWh,output_t',...candidates.map(c=>[c.input.stop,c.input.reject,c.input.power,c.input.steam,c.profit,c.energy,c.sale].join(','))].join('\n'))
 finance()
}
window.refreshLabs=i=>{if(i===7)stressMap();if(i===8)optimize()}
})()
