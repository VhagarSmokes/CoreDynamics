const stages=[
 ['Forming','Water drains through a moving fabric as the fibres form a continuous sheet. Uneven formation can lead to rejected paper.'],
 ['Press','Nip rolls squeeze water from the wet sheet. More water leaving here means less evaporation in the dryer.'],
 ['Drying','Heated cylinders evaporate residual moisture. Explore how steam use changes cost in the simulator.'],
 ['Reel','The finished sheet winds onto a spool. Breaks and reel changes reduce the time available for production.']
]
let selected=1
function inspect(i){
 selected=i;window.diagram?.(i)
 $('stageNo').textContent='STAGE 0'+(i+1)+' / 04'
 $('stageName').textContent=stages[i][0]
 $('desc').textContent=stages[i][1]
 Array.from($('stages').children).forEach((b,k)=>b.classList.toggle('chosen',i===k))
 stageTrial()
 lineView.draw()
}
// Orthographic projection. Generate a closed cylinder mesh for each roll.
function viewport(id,parts){
 const c=$(id),ctx=c.getContext('2d')
 let yaw=.43,pitch=.34,drag,faces=[]
 function draw(){
  const w=c.clientWidth,h=c.clientHeight
  if(!w)return
  const ratio=Math.min(2,devicePixelRatio)
  c.width=w*ratio;c.height=h*ratio;ctx.scale(ratio,ratio)
  const scale=Math.min(w/12,h/(4.6+7*Math.abs(Math.sin(yaw)*Math.sin(pitch))))
  function point([x,y,z]){
   const u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw)
   return [w/2+u*scale,h/2-(y*Math.cos(pitch)+v*Math.sin(pitch))*scale,v*Math.cos(pitch)-y*Math.sin(pitch)]
  }
  faces=[]
  function polygon(vertices,color,stage){
   const points=vertices.map(point),path=new Path2D()
   points.forEach(([x,y])=>path.lineTo(x,y));path.closePath()
   faces.push({path,color,stage,depth:Math.round(points.reduce((s,p)=>s+p[2],0)/points.length*1e6)})
  }
  for(let i=-9;i<=9;i++)for(let k of [0,1]){
   ctx.beginPath()
   for(let j of [-10,10])ctx.lineTo(...point(k?[i,-1.52,j]:[j,-1.52,i]).slice(0,2))
   ctx.strokeStyle='#d4fff51a';ctx.stroke()
  }
  for(const [x,y,z,r,len,stage] of parts()){
   const hue=stage===selected?82:171,sat=stage===selected?72:10
   const color=l=>'hsl('+hue+','+sat+'%,'+l+'%)'
   const ring=(side,f=1)=>Array.from({length:48},(_,i)=>{
    let a=i*Math.PI/24,u=r*f*Math.cos(a),v=r*f*Math.sin(a)
    return id==='scene'?[x+u,y+v,z+side*len/2]:[x+side*len/2,y+v,z+u]
   })
   let left=ring(-1),right=ring(1)
   left.forEach((p,i)=>{
    const j=(i+1)%48,t=(i+.5)*Math.PI/24
    const light=Math.sin(t)*.8-Math.cos(t)*.55
    polygon([p,left[j],right[j],right[i]],color(52+28*light+16*Math.pow(Math.max(0,light),16)),stage)
   })
   const end=id==='scene'?Math.sign(-Math.cos(yaw)):Math.sign(-Math.sin(yaw))
   if(end)for(const [f,l] of [[1,87],[.94,54],[.79,69],[.25,36],[.15,83]])polygon(ring(end,f),color(l),stage)
  }
  faces.sort((a,b)=>b.depth-a.depth)
  for(const {path,color} of faces){ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.fill(path);ctx.stroke(path)}
 }
 c.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.012;pitch=Math.max(-.85,Math.min(.85,drag[3]+(e.clientY-drag[1])*.01));draw()}}
 c.onpointerup=e=>{
  if(drag&&id==='scene'&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
   const hit=faces.reverse().find(f=>ctx.isPointInPath(f.path,e.offsetX*c.width/c.clientWidth,e.offsetY*c.height/c.clientHeight))
   if(hit)inspect(hit.stage)
  }
  drag=null
 }
 c.onpointercancel=()=>drag=null
 c.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0;pitch+=e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0;draw()}}
 window.addEventListener('resize',draw)
 return {draw,reset:(y,p)=>{yaw=y;pitch=p;draw()}}
}
const lineView=paperLine()
$('home').onclick=()=>lineView.reset(.43,.34)
stages.forEach(([name],i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+' '+name;b.onclick=()=>inspect(i);$('stages').append(b)})
inspect(1)
const dimensions=[['Face length',1200,4000,2400],['Roll diameter',300,900,500],['Journal diameter',60,240,120],['Journal extension',100,400,200]]
const values=()=>dimensions.map((_,i)=>+$('dim'+i).value)
const roller=viewport('roll',()=>{
 const [l,d,j,e]=values(),s=10/(l+2*e)
 return [[0,0,0,d*s/2,l*s,-1],...[-1,1].map(k=>[k*(l+e)*s/2,0,0,j*s/2,e*s,-1])]
})
function updateRoll(){
 const [l,d,j,e]=values()
 dimensions.forEach((_,i)=>$('val'+i).textContent=values()[i]+' mm')
 const mass=Math.PI/4*(d*d*l+j*j*2*e)*7.85e-6
 $('mass').textContent=num(mass,1)+' kg   ·   '+num(l+2*e)+' mm overall'
 const s=480/(l+2*e),x=e*s,y=d*s/2,r=j*s/2
 $('drawing').innerHTML='<svg viewBox="-85 '+(-y-50)+' 650 '+(2*y+100)+'"><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#85b0a2"/></pattern></defs><g stroke="#164a43" fill="url(#hatch)"><path d="M0 '+(-r)+'H'+x+'V'+(-y)+'h'+l*s+'V'+(-r)+'H480V'+r+'H'+(480-x)+'V'+y+'H'+x+'V'+r+'H0Z"/><path stroke-dasharray="12 4 2 4" d="M-12 0H492"/></g><g font-size="20" text-anchor="middle"><text x="240" y="'+(-y-15)+'">Face '+l+' · Ø'+d+'</text><text x="-45" y="6">Ø'+j+'</text><text x="240" y="'+(y+30)+'">'+e+' + '+l+' + '+e+' = '+(l+2*e)+'</text></g></svg>'
 roller.draw();window.updateBeam?.()
}
dimensions.forEach(([label,min,max,v],i)=>{
 $('dims').insertAdjacentHTML('beforeend','<label>'+label+' · <b id="val'+i+'"></b><input id="dim'+i+'" type="range" min="'+min+'" max="'+max+'" step="10" value="'+v+'"></label>')
 $('dim'+i).oninput=updateRoll
})
$('defaultRoll').onclick=()=>{dimensions.forEach((d,i)=>$('dim'+i).value=d[3]);roller.reset(.43,.34);updateRoll()}
$('straight').onclick=()=>roller.reset(0,0)
$('step').onclick=()=>{let link=document.createElement('a');link.href='Roller.step';link.download='Roller.step';link.click()}
updateRoll()
$('fusion').onclick=()=>download('CoreRoll.py',`"""CoreDynamics | millimetre inputs. Run inside Autodesk Fusion."""
import adsk.core
import adsk.fusion
import traceback

FACE, OD, JOURNAL, EXTENSION = ${values().join(', ')}

def run(context):
    app = adsk.core.Application.get()
    try:
        app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        design = adsk.fusion.Design.cast(app.activeProduct)
        root = design.rootComponent
        value = adsk.core.ValueInput.createByString
        for key, mm in [('rollFace', FACE), ('rollOD', OD), ('journalOD', JOURNAL), ('stubLength', EXTENSION)]:
            design.userParameters.add(key, value(f'{mm} mm'), 'mm', 'CoreDynamics')
        ops = adsk.fusion.FeatureOperations
        for name, diameter, length, operation in [
            ('Journal stock', 'journalOD', 'rollFace + 2 * stubLength', ops.NewBodyFeatureOperation),
            ('Roll face', 'rollOD', 'rollFace', ops.JoinFeatureOperation)
        ]:
            sketch = root.sketches.add(root.yZConstructionPlane)
            circle = sketch.sketchCurves.sketchCircles.addByCenterRadius(
                sketch.originPoint, design.userParameters.itemByName(diameter).value / 2)
            dim = sketch.sketchDimensions.addDiameterDimension(circle, adsk.core.Point3D.create(40, 40, 0))
            dim.parameter.expression = diameter
            extrudes = root.features.extrudeFeatures
            feature = extrudes.createInput(sketch.profiles.item(0), operation)
            feature.setSymmetricExtent(value(length), True)
            extrudes.add(feature).name = name
        app.activeViewport.fit()
    except Exception:
        app.userInterface.messageBox(traceback.format_exc())
`)

// A preview never changes the simulator until explicitly applied.
function stageTrial(){
 const [index,change]=[[2,1],[4,.1],[3,50],[1,30]][selected]
 const [key,label,unit,min,max,step]=fields[index]
 const slider=$('trialRange')
 Object.assign(slider,{min,max,step,value:Math.max(min,a[key]-change)})
 $('variable').textContent=label
 slider.oninput=()=>{
  const trial={...a,[key]:+slider.value}
  const gain=calc(trial).profit-calc(a).profit
  $('impact').textContent=(gain>0?'+':'')+money(gain)
  $('setting').textContent=num(a[key],2)+' → '+num(trial[key],2)+' '+unit
 }
 slider.oninput()
 $('applyTrial').onclick=()=>{a[key]=+slider.value;sync();tab(0)}
}
