// Euler–Bernoulli beam. Units mm, N. DOFs at each node: transverse displacement and slope.
function solveRoll([face,od,journal,ext],load,gravity=true){
 const xs=[0],elements=[]
 for(const [span,d,n,pressure] of [[ext,journal,4,0],[face,od,40,load],[ext,journal,4,0]]){
  const L=span/n
  for(let i=0;i<n;i++){
   xs.push(xs.at(-1)+L)
   elements.push({L,d,q:pressure+(gravity?Math.PI*d*d/4*7.85e-6*9.81:0)})
  }
 }
 const N=xs.length*2,K=Array.from({length:N},()=>new Float64Array(N)),F=new Float64Array(N)
 let total=0
 elements.forEach(({L,d,q},i)=>{
  const factor=200000*Math.PI*d**4/(64*L**3)
  const matrix=[[12,6*L,-12,6*L],[6*L,4*L*L,-6*L,2*L*L],[-12,-6*L,12,-6*L],[6*L,2*L*L,-6*L,4*L*L]]
  total+=q*L
  for(let r=0;r<4;r++){
   F[2*i+r]+=q*L*[.5,L/12,.5,-L/12][r]
   for(let k=0;k<4;k++)K[2*i+r][2*i+k]+=matrix[r][k]*factor
  }
 })
 // Pin both end translations. Eliminate within the three-diagonal half-band.
 for(const i of [0,N-2]){
  for(let j=0;j<N;j++)K[i][j]=K[j][i]=0
  K[i][i]=1;F[i]=0
 }
 for(let i=0;i<N;i++){
  for(let j=i+1;j<Math.min(N,i+4);j++){
   const f=K[j][i]/K[i][i]
   for(let k=i;k<Math.min(N,i+4);k++)K[j][k]-=f*K[i][k]
   F[j]-=f*F[i]
  }
 }
 for(let i=N-1;i>=0;i--){
  for(let k=i+1;k<Math.min(N,i+4);k++)F[i]-=K[i][k]*F[k]
  F[i]/=K[i][i]
 }
 const u=xs.map((_,i)=>F[2*i])
 return {xs,u,peak:Math.max(...u),reaction:total/2}
}
function rollMesh([l,d,j,e]){
 const points=[[-e,0],[-e,j/2],[0,j/2],[0,d/2],[l,d/2],[l,j/2],[l+e,j/2],[l+e,0]]
 const n=96,triangles=[]
 const at=(i,k)=>{const [x,r]=points[i],t=(k%n)*2*Math.PI/n;return [x,r*Math.cos(t),r*Math.sin(t)]}
 for(let i=0;i<points.length-1;i++)for(let k=0;k<n;k++){
  const a=at(i,k),b=at(i,k+1),c=at(i+1,k+1),d=at(i+1,k)
  if(i>0)triangles.push([a,b,c])
  if(i<points.length-2)triangles.push([a,c,d])
 }
 const data=new DataView(new ArrayBuffer(84+50*triangles.length))
 data.setUint32(80,triangles.length,true)
 triangles.forEach(([a,b,c],i)=>{
  const u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k])
  const normal=[0,1,2].map(k=>u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3])
  const row=[...normal.map(v=>v/Math.hypot(...normal)),...a,...b,...c]
  row.forEach((v,j)=>data.setFloat32(84+50*i+4*j,v,true))
 })
 return data.buffer
}
if(typeof module!=='undefined')module.exports={solveRoll,rollMesh}
else{
 window.updateBeam=()=>{
  const load=+$('lineLoad').value,r=solveRoll(values(),load)
  $('loadValue').textContent=load+' kN/m'
  const points=r.xs.map((x,i)=>[30+540*x/r.xs.at(-1),46+85*r.u[i]/r.peak].join(',')).join(' ')
  $('bend').innerHTML='<svg viewBox="0 0 600 164" aria-label="Exaggerated vertical deflection profile"><path d="M30 46H570" stroke="#9bafc1" stroke-dasharray="6 5"/><path d="M30 46l-11 16h22Z M570 46l-11 16h22Z" fill="#ffb469"/><polyline points="'+points+'" fill="none" stroke="#56dfcd" stroke-width="3"/><text x="300" text-anchor="middle" y="157" fill="#b6c6d9">Midspan · '+r.peak.toFixed(4)+' mm</text></svg>'
  $('beamText').textContent='Deflection '+r.peak.toFixed(4)+' mm  ·  Reaction per support '+num(r.reaction/1000,2)+' kN'
  $('nodes').onclick=()=>download('roller-deflection.csv',['position_mm,downward_mm',...r.xs.map((x,i)=>x+','+r.u[i])].join('\n'))
 }
 $('lineLoad').oninput=window.updateBeam
 $('stl').onclick=()=>download('CoreRoll-mm.stl',rollMesh(values()))
 window.updateBeam()
}

if(typeof window!=='undefined'){
 const drawBeam=window.updateBeam
 let pending,requestId=0
 window.updateBeam=()=>{
  drawBeam()
  const id=++requestId
  clearTimeout(pending)
  const out=$('independent')
  out.textContent=''
  if(location.protocol==='file:')return
  pending=setTimeout(async()=>{
   const dimensions=values(),load=+$('lineLoad').value
   try{
    const res=await fetch('/api/beam?v='+[...dimensions,load].join(','))
    const data=await res.json()
    if(id!==requestId)return
    if(!Number.isFinite(data.mm))throw Error()
    const error=Math.abs(data.mm-solveRoll(dimensions,load).peak)
    out.textContent=data.solver+' virtual work · '+data.mm.toFixed(5)+' mm · '+(error<1e-5?'matches FEM within 0.00001 mm':'check discrepancy')
   }catch{if(id===requestId)out.textContent='Independent check unavailable. Browser FEM still active.'}
  },160)
 }
 $('lineLoad').oninput=window.updateBeam
 window.updateBeam()
}
