const $=id=>document.getElementById(id),num=(x,n=0)=>x.toLocaleString('en-IN',{maximumFractionDigits:n}),money=x=>x===null?'—':(x<0?'−':'')+'₹'+num(Math.abs(x))
let a={...initial},base={...a},cases=[],timer
try{cases=JSON.parse(localStorage.getItem('mill-v1')||'[]').filter(c=>typeof c.name==='string'&&calc(c.a))}catch{}
function notify(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2800)}
function persist(){try{localStorage.setItem('mill-v1',JSON.stringify(cases));return true}catch{notify('Local storage unavailable. Export CSV instead.');return false}}
function tab(i){window.showView?.(i);document.querySelectorAll('main>section').forEach((s,k)=>s.hidden=k!==i);document.querySelectorAll('nav button').forEach((b,k)=>b.classList.toggle('active',i===+b.dataset.tab));if(i===1){list();window.compareCases?.()};if(i===3){stageTrial();window.renderFlow?.()};window.scrollTo(0,0);window.dispatchEvent(new Event("resize"))}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>tab(+b.dataset.tab))
fields.forEach(([k,label,unit,min,max,step],i)=>{
 const box=document.createElement('div');box.className='field'
 box.innerHTML='<label for="'+k+'">'+label+'</label><div class="line"><input type="number" id="'+k+'" min="'+min+'" max="'+max+'" step="any"><span>'+unit+'</span></div><input type="range" aria-label="'+label+' slider" id="r'+k+'" min="'+min+'" max="'+max+'" step="'+step+'">'
 $(i<5?'inputs':'more').append(box)
 $(k).oninput=()=>{if($(k).value!==''&&$(k).validity.valid){a[k]=+$(k).value;$('r'+k).value=a[k];render()}}
 $(k).onchange=$(k).onblur=()=>{if($(k).value===''||!$(k).validity.valid){$(k).value=a[k];notify('Enter '+min+' to '+max+' '+unit)}}
 $('r'+k).oninput=e=>{a[k]=+e.target.value;$(k).value=a[k];render()}
 if(i<6)$('axis').add(new Option(label,k))
})
$('axis').value='stop';$('axis').onchange=render
function sync(){fields.forEach(([k])=>$(k).value=$('r'+k).value=a[k]);render()}
function chart(r){
 const [k,,unit,min,max]=fields.find(f=>f[0]===$('axis').value),mobile=innerWidth<760,w=mobile?350:740,h=mobile?176:176
 const limit={stop:360,reject:20,rate:25,price:90000}[k]||max,hi=Math.min(max,Math.max(limit,a[k]*1.25))
 const f=x=>calc({...a,[k]:x}).profit/1e5,l=f(min),u=f(hi),v=f(a[k]),pad=Math.max(.5,Math.abs(l-u)*.15),bottom=Math.min(l,u)-pad,top=Math.max(l,u)+pad
 const X=x=>46+(w-76)*(x-min)/(hi-min),Y=y=>12+((top-y)/(top-bottom))*(h-46)
 let s='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Profit in lakh rupees by '+k+'"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#65be90" stop-opacity=".32"/><stop offset="1" stop-color="#65be90" stop-opacity=".03"/></linearGradient></defs>'
 for(let i=0;i<=4;i++){let val=bottom+(top-bottom)*i/4,y=Y(val),x=min+(hi-min)*i/4;s+='<path d="M46 '+y+'H'+X(hi)+'" stroke="#e1e8e3"/><text x="39" y="'+(y+4)+'" text-anchor="end" font-size="11" fill="#61766e">'+num(val,1)+'</text><text x="'+X(x)+'" y="'+(h-12)+'" font-size="11" text-anchor="middle" fill="#61766e">'+num(x,1)+'</text>'}
 const path='M46 '+Y(l)+'L'+X(hi)+' '+Y(u)
 s+='<path d="'+path+'V'+Y(bottom)+'H46Z" fill="url(#fade)"/><path d="'+path+'" stroke="#56dfcd" stroke-width="3" fill="none"/>'
 if(bottom<0&&top>0)s+='<path d="M46 '+Y(0)+'H'+X(hi)+'" stroke="#b75f41" stroke-dasharray="5 5"/>'
 $('chart').innerHTML=s+'<path d="M'+X(a[k])+' 10V'+Y(bottom)+'" stroke="#67998a" stroke-dasharray="4 4"/><circle cx="'+X(a[k])+'" cy="'+Y(v)+'" r="6" fill="#56dfcd" stroke="white" stroke-width="2"/></svg>'
 document.querySelector('.legend span').textContent='● '+num(a[k],2)+' '+unit
 $('threshold').textContent='Break-even price: '+money(r.unit)+(r.unit?'/t':'')
}
function render(){
 let r=calc(a),b=calc(base),d=r.profit-b.profit
 $('profit').textContent=money(r.profit)
 $('diff').textContent=(d>0?'+':'')+money(d)+' vs baseline / day'
 $('tag').textContent=fields.every(([k])=>a[k]===initial[k])?'Sample data':'Custom inputs'
 $('baseNote').textContent='Baseline: '+money(b.profit)+' per day'
 $('metrics').innerHTML=[['Saleable output',num(r.sale,2)+' t',num(r.gross-r.sale,2)+' t rejected'],['Profit per tonne',money(r.margin),'Per saleable tonne'],['Electricity',num(r.energy/1000,1)+' MWh',money(r.costs[1])+' per day']].map(([k,x,l])=>'<div class="panel"><p>'+k+'</p><b>'+x+'</b><span>'+l+'</span></div>').join('')
 chart(r);window.stress?.()
 $('choices').replaceChildren()
 for(let o of options(a)){let e=document.createElement('button');e.innerHTML='<span>'+o.label.replace(/[0-9.]+/,num(o.amount,2))+'</span><b>'+(o.gain>0?'+':'')+money(o.gain)+' ↗</b>';e.onclick=()=>{a=o.x;sync();notify('Scenario applied')};$('choices').append(e)}
 if(!$('choices').children.length)$('choices').textContent='All four inputs are at their minimum.'
 let colors=['#246756','#85b692','#d7af67','#849ba2']
 $('costs').innerHTML='<div class="bar">'+r.costs.map((x,i)=>'<span style="background:'+colors[i]+';width:'+(r.cost?100*x/r.cost:0)+'%"></span>').join('')+'</div>'+r.costs.map((x,i)=>'<div class="cost"><span><i style="background:'+colors[i]+'"></i>'+['Fibre & chemicals','Electricity','Steam','Fixed & added'][i]+'</span><b>'+money(x)+'</b></div>').join('')
}
$('base').onclick=()=>{base={...a};render();notify('Baseline updated')}
$('reset').onclick=()=>{a={...base};sync()}
$('factory').onclick=()=>{base={...initial};a={...base};sync();tab(0)}
$('save').onclick=()=>{$('name').value='';document.querySelector('dialog').showModal()}
$('cancel').onclick=()=>document.querySelector('dialog').close()
$('form').onsubmit=e=>{e.preventDefault();if(!$('name').value.trim())return;cases.push({name:$('name').value.trim(),a:{...a}});document.querySelector('dialog').close();if(persist())notify('Saved in this browser')}
function list(){
 $('cases').textContent=cases.length?'':'No cases yet. Save a scenario from the simulator.'
 cases.forEach((c,i)=>{let el=document.createElement('div');el.className='case panel';el.innerHTML='<strong></strong><span></span><button>Load</button><button>Delete</button>';el.children[0].textContent=c.name;el.children[1].textContent=money(calc(c.a).profit)+' per day';el.children[2].onclick=()=>{a={...c.a};tab(0);sync()};el.children[3].onclick=()=>{if(confirm('Delete this saved case?')){cases.splice(i,1);persist();list();window.compareCases()}};$('cases').append(el)})
}
$('export').onclick=()=>{
 const rows=[['Case',...fields.map(([,l,u])=>l+' ('+u+')'),'Saleable t','Revenue INR','Cost INR','Profit INR','Profit per tonne INR'],...[{name:'Baseline',a:base},{name:'Current',a},...cases].map(c=>{let r=calc(c.a);return [c.name.replace(/^[=+@-]/,"'$&"),...fields.map(([k])=>c.a[k]),r.sale,r.revenue,r.cost,r.profit,r.margin]})]
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}));link.download='mill-cases.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
window.onresize=()=>chart(calc(a));sync()
