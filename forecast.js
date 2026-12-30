const schema='date,saleable_t'
const day=86400000,iso=t=>new Date(t).toISOString().slice(0,10)
function sampleSeries(){
 let seed=49
 return Array.from({length:98},(_,i)=>{
  seed=seed*16807%2147483647
  return [iso(Date.UTC(2026,0,1)+i*day),+(215+.36*i+12*Math.sin(i*2*Math.PI/7)+14*seed/2147483647-(i===81?42:0)).toFixed(2)]
 })
}
function parseSeries(csv){
 const [header,...rows]=csv.trim().split(/\r?\n/)
 if(header!==schema||rows.length<42||rows.length>5000)throw Error('Use date,saleable_t with 42–5000 consecutive days. Download the template for an example.')
 let last
 return rows.map((row,i)=>{
  const [date,val,...extra]=row.split(','),t=Date.parse(date)
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(t)||iso(t)!==date||i&&t-last!==day||extra.length||!/^\d+(\.\d+)?$/.test(val)||+val>1e6)throw Error('Check row '+(i+2)+'. Use consecutive YYYY-MM-DD dates and 0–1000000 tonnes.')
  last=t
  return [date,+val]
 })
}
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
function fit(y){
 const features=(a,i)=>[a[i-1],a[i-7],mean(a.slice(i-7,i))]
 const rows=y.slice(7).map((_,i)=>features(y,i+7)),offset=mean(y.slice(7))
 const cols=[0,1,2].map(k=>mean(rows.map(r=>r[k])))
 const scale=cols.map((v,k)=>Math.sqrt(mean(rows.map(r=>(r[k]-v)**2)))||1)
 const normalize=row=>row.map((v,k)=>(v-cols[k])/scale[k])
 const X=rows.map(normalize)
 // Solve the three ridge normal equations with unit regularization.
 const A=cols.map((_,i)=>[0,1,2,3].map(j=>X.reduce((s,r,k)=>s+r[i]*(j===3?y[k+7]-offset:r[j]),+(i===j))))
 for(let i=0;i<3;i++){
  const pivot=A[i][i]
  A[i]=A[i].map(x=>x/pivot)
  for(let j=0;j<3;j++)if(j!==i)A[j]=A[j].map((v,k)=>v-A[j][i]*A[i][k])
 }
 return a=>Math.min(1e6,Math.max(0,normalize(features(a,a.length)).reduce((s,x,i)=>s+x*A[i][3],offset)))
}
function forecast(series){
 const y=series.map(r=>r[1]),training=y.slice(0,-14),model=fit(training)
 const naive=a=>a.at(-7)
 const scores=[model,naive].map(f=>mean(y.slice(-14).map((v,i)=>Math.abs(v-f(y.slice(0,i-14))))))
 const best=scores[0]<scores[1]?0:1,predict=best?naive:fit(y),history=y.slice()
 const future=Array.from({length:7},(_,i)=>{
  history.push(predict(history))
  return [iso(Date.parse(series.at(-1)[0])+(i+1)*day),+history.at(-1).toFixed(2)]
 })
 const avg=mean(y),sd=Math.sqrt(mean(y.map(v=>(v-avg)**2)))
 return {scores,best,future,flags:y.map(v=>Math.abs(v-avg)>2*sd)}
}
if(typeof module!=='undefined')module.exports={forecast,sampleSeries,parseSeries}
