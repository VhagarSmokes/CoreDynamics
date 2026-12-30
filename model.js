const fields=[
 ['rate','Paper machine rate','t/h',1,50,.5,12],
 ['stop','Downtime','min/day',0,1440,5,120],
 ['reject','Rejected paper','%',0,100,.1,6],
 ['power','Electricity intensity','kWh/t',100,2500,10,850],
 ['steam','Steam intensity','t/t',0,6,.05,2.2],
 ['price','Selling price','₹/t',10000,120000,500,55000],
 ['fiber','Fibre & chemicals','₹/gross t',5000,80000,500,32500],
 ['tariff','Electricity tariff','₹/kWh',1,20,.1,8],
 ['heat','Steam cost','₹/t',100,6000,50,1800],
 ['fixed','Fixed costs','₹/day',0,2000000,5000,550000],
 ['investment','Added operating cost','₹/day',0,500000,1000,0]
]
const initial=Object.fromEntries(fields.map(([k,,,,,,x])=>[k,x]))
function calc(a){
 for(const [k,,,min,max] of fields)if(!Number.isFinite(a[k])||a[k]<min||a[k]>max)throw Error('Invalid '+k)
 const gross=a.rate*(24-a.stop/60),sale=gross*(1-a.reject/100),energy=gross*a.power,
 costs=[gross*a.fiber,energy*a.tariff,gross*a.steam*a.heat,a.fixed+a.investment],
 cost=costs.reduce((x,y)=>x+y),revenue=sale*a.price,profit=revenue-cost
 return {gross,sale,energy,costs,cost,revenue,profit,unit:sale?cost/sale:null,margin:sale?profit/sale:null}
}
function options(a){
 return [['Downtime −30 min','stop',30],['Rejects −1 pp','reject',1],['Power −50 kWh/t','power',50],['Steam −0.1 t/t','steam',.1]].map(([label,k,d],i)=>{
 const x={...a,[k]:Math.max(fields[i+1][3],a[k]-d)}
 return {label,x,gain:calc(x).profit-calc(a).profit,amount:a[k]-x[k]}
 }).filter(x=>x.amount>1e-8).sort((a,b)=>b.gain-a.gain)
}
if(typeof module!=='undefined')module.exports={calc,initial,options}
