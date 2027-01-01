function download(name,data){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}))
 link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
const csvOf=rows=>[schema,...rows.map(r=>r.join(','))].join('\n')
function dashboard(series,sample){
 const {scores,best,future,flags}=forecast(series)
 window.learn(series,sample,scores,future)
 const recent=series.slice(-35),y=recent.concat(future).map(r=>r[1])
 window.plotData=recent.concat(future)
 $('source').textContent=(sample?'Synthetic sample':'Local CSV')+' · '+series.length+' days · '+series[0][0]+' — '+series.at(-1)[0]+' · Independent of simulation'
 const last=mean(y.slice(28,35)),prev=mean(y.slice(21,28))
 $('kpis').innerHTML=[['Latest output',num(y[34],1)+' t'],['7-day average',num(last,1)+' t'],['Week on week',prev?(last>=prev?'+':'')+num(100*(last-prev)/prev,1)+'%':'—'],['Next 7 days',num(mean(y.slice(35))*7,1)+' t']].map(([l,v])=>'<div class="panel">'+l+'<b>'+v+'</b></div>').join('')
 const names=['Ridge regression','Weekly baseline']
 $('winner').textContent=names[best]
 $('scores').innerHTML='<p>One-day mean absolute error · last 14 days</p>'+names.map((n,i)=>'<p class="line">'+n+'<b>'+num(scores[i],2)+' t</b></p>').join('')
 const low=Math.max(0,Math.min(...y)-2),high=Math.max(...y)+2
 const xy=i=>[85+i*14,185-155*(y[i]-low)/(high-low)]
 const path=(i,j)=>y.slice(i,j).map((_,k)=>xy(i+k).join(',')).join(' ')
 $('plot').innerHTML='<svg viewBox="0 0 690 230" role="img" aria-label="Saleable tonnes and seven day forecast"><rect x="561" width="110" height="198" fill="#fff4e2"/>'+
 [0,.5,1].map(f=>'<path d="M85 '+(185-f*155)+'h575" stroke="#dce4de"/><text x="0" y="'+(190-f*155)+'">'+num(low+f*(high-low))+'</text>').join('')+
 '<polyline points="'+path(0,35)+'" fill="none" stroke="#56dfcd" stroke-width="4"/><polyline points="'+path(34,42)+'" fill="none" stroke="#ffb469" stroke-width="4" stroke-dasharray="7 4"/>'+
 recent.concat(future).map(([date,v],i)=>{let [x,t]=xy(i);return '<circle cx="'+x+'" cy="'+t+'" r="'+(i<35&&flags.at(i-35)?6:3)+'" fill="'+(i>=35||flags.at(i-35)?'#ffb469':'#56dfcd')+'"><title>'+date+' · '+v+' t</title></circle>'+([0,14,28,41].includes(i)?'<text x="'+(x-24)+'" y="220">'+date.slice(5)+'</text>':'')}).join('')+'</svg>'
 $('outlier').textContent=flags.slice(-35).filter(Boolean).length+' unusual days shown'
 $('forecastCSV').onclick=()=>download('forecast.csv',csvOf(future))
}
$('sample').onclick=()=>dashboard(sampleSeries(),true)
$('template').onclick=()=>download('production.csv',csvOf(sampleSeries()))
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{if(file.size>250000)throw Error('CSV limit is 250 KB');dashboard(parseSeries(await file.text()),false)}
 catch(err){notify(err.message)}finally{e.target.value=''}
}
const photo=document.createElement('dialog')
photo.id='photo';document.body.append(photo)
;[['Flo','Pulp preparation · 1947','Florida_Pulp_and_Paper_Company_mill,_Cantonment,_Florida.jpg'],['Gra','Granite press roll · 2014','Granite_Press_Roll.JPG'],['Pap','Paper machine · c. 1950','Papermaking_machine_at_a_paper_mill_near_Pensacola.jpg']].forEach(([file,label,url])=>{
 const b=document.createElement('button')
 b.innerHTML='<img loading="lazy" src="'+file+'.jpg" alt=""><span>'+label+' →</span>'
 b.onclick=()=>{
  photo.innerHTML='<button onclick="this.parentNode.close()">Close ×</button><h2>'+label+'</h2><img src="'+file+'.jpg" alt="'+label+'"><p>'+(file==='Gra'?'Z22 · resized · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>':'Florida Memory · State Archives of Florida')+' · <a href="https://commons.wikimedia.org/wiki/File:'+url+'">Original on Wikimedia Commons</a></p>'
  photo.showModal()
 }
 $('photos').append(b)
})
dashboard(sampleSeries(),true)
tab(3)
