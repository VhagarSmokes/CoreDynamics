// Orthographic, depth-buffered model. X runs along the web, Y is up, Z spans the roll.
function paperLine(){
 const c=$('scene'),ctx=c.getContext('2d')
 let phase=0,running=false,cutaway=false,lastTick=0
 let isolated=false,view=0,yaw=-.47,tilt=.38,zoom=1,spread=0,drag,ids,frame
 const steel=0xb3c4d1,dark=0x354757,white=0xfff7df,base=0x496277,orange=0xff962f
 function draw(){
  if(!c.clientWidth)return
  const ratio=drag||moving||running?1:Math.min(2,1900/c.clientWidth)
  const w=c.width=Math.round(c.clientWidth*ratio),h=c.height=Math.round(c.clientHeight*ratio)
  const pixels=ctx.createImageData(w,h),rgba=new Uint32Array(pixels.data.buffer)
  const depth=new Float32Array(w*h).fill(-Infinity)
  ids=new Int8Array(w*h).fill(-1)
  const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
  const scale=zoom*Math.min(w/(isolated?6.8:13.4+spread*3),h/(3.35+st*(4+Math.abs(sy)*(isolated?4:10))))
  let stage=0
  function project([x,y,z]){
   x+=isolated?-[ -4.325,-1.715,1.44,4.83 ][selected]:(stage-1.5)*spread
   const v=x*sy+z*cy
   return [w/2+(x*cy-z*sy)*scale,h/2-(y*ct-v*st)*scale,v*ct+y*st]
  }
  function triangle(a,b,d,col){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-a[0],ey=d[1]-a[1],det=dx*ey-dy*ex
   if(Math.abs(det)<.001)return
   const left=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0]))),right=Math.min(w-1,Math.max(a[0],b[0],d[0]))
   const top=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1]))),bottom=Math.min(h-1,Math.max(a[1],b[1],d[1]))
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const u=((x-a[0])*ey-(y-a[1])*ex)/det,v=((y-a[1])*dx-(x-a[0])*dy)/det
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const z=a[2]+u*(b[2]-a[2])+v*(d[2]-a[2]),i=y*w+x
    if(z>depth[i]){depth[i]=z;rgba[i]=col;ids[i]=stage}
   }
  }
  function shade(rgb,k){
   const channel=n=>Math.min(255,Math.round((rgb>>n&255)*k))
   return 0xff000000|channel(16)|channel(8)<<8|channel(0)<<16
  }
  function quad(a,b,d,e,color,f){
   const col=shade(color,f)
   triangle(a,b,d,col);triangle(a,d,e,col)
  }
  function box(x,y,z,l,t,s,color){
   const p=Array.from({length:8},(_,i)=>project([x+(i&1?l:-l)/2,y+(i&2?t:-t)/2,z+(i&4?s:-s)/2]))
   for(const [a,b,d,e,f] of [[4,5,7,6,.89],[0,1,3,2,.7],[0,4,6,2,.65],[1,5,7,3,.6],[2,3,7,6,1.19],[0,1,5,4,.42]])quad(p[a],p[b],p[d],p[e],color,f)
  }
  function cylinder(x,y,z,r,l,color){
   const n=r>.34?64:16
   const ring=(a,side)=>project([x+r*Math.cos(a),y+r*Math.sin(a),z+side*l/2])
   const side=cy>0?1:-1,center=project([x,y,z+side*l/2])
   let a=ring(0,-1),b=ring(0,1)
   for(let i=1;i<=n;i++){
    const t=i*Math.PI*2/n,d=ring(t,-1),e=ring(t,1),light=Math.sin(t-.05)
    quad(a,b,e,d,color,.64+.4*light+.55*Math.pow(Math.max(0,Math.sin(t+.65)),18))
    triangle(center,side>0?b:a,side>0?e:d,shade(color,.91))
    a=d;b=e
   }
  }
  const modules=[[-6,-2.65],[-2.65,-.78],[-.78,3.66],[3.66,6]]
  modules.forEach(([lo,hi],i)=>{
   if(isolated&&i!==selected)return
   stage=i
   const mid=(lo+hi)/2,len=hi-lo,paint=stage===selected?orange:0x258c91
   // Base channels, access platform and service handrail
   box(mid,-1.53,0,len-.04,.06,4.28,dark)
   for(const sign of [-1,1]){
     if(cutaway&&sign===1)continue
    box(mid,-1.25,sign*1.99,len-.04,.09,.52,0x617784)
    for(let j=0;j<len-.12;j+=.16)box(lo+.08+j,-1.19,sign*1.99,.045,.03,.49,steel)
    for(const height of [-.7,-.42])box(mid,height,-2.18,len-.02,.045,.045,orange)
    for(let j=0;j<=4;j++)box(lo+.07+j*(len-.14)/4,-.82,-2.18,.04,.82,.04,orange)
   }
   box(mid,-1.32,0,len-.03,.2,3.86,base)
   for(const side of [-1,1]){
    box(mid,-1.12,side*1.48,len-.06,.23,.34,dark)
    box(mid,-1.04,side*1.67,len-.08,.09,.06,paint)
    for(const x of [lo+.25,hi-.25])box(x,-1.48,side*1.45,.34,.18,.42,steel)
   }
   function drum(x,y,r,body=steel){
    cylinder(x,y,0,r,2.52,body)
    for(const sign of [-1,1]){
     if(cutaway&&sign===1)continue
     cylinder(x,y,sign*1.28,r*.96,.06,body===white?white:base)
     cylinder(x,y,sign*1.34,r*.36,.24,dark)
     box(x,(y-1)/2,sign*1.49,.19,y+1,.2,base)
     box(x,y,sign*1.49,.36,.34,.26,paint)
     cylinder(x,y,sign*1.65,.137,.14,dark)
     cylinder(x,y,sign*1.74,.087,.06,steel)
     cylinder(x,y,sign*1.78,.046,.03,0x223447)
     if(r>.3)for(let n=0;n<6;n++){
      const angle=Math.PI*n/3+phase*(y>.14?1:-1)/r
      cylinder(x+.114*Math.cos(angle),y+.114*Math.sin(angle),sign*1.728,.016,.025,steel)
     }
    }
   }
   if(i===0){
    for(let j=0;j<10;j++)box(-5.78,.64,-1.2+j*.265,.23,.1,.14,dark)
    for(const z of [-1.16,1.16])box(-4.1,.22,z,2.8,.065,.055,steel)
    for(let j=0;j<6;j++)drum(-5.35+j*.48,-.13,.21)
    box(-5.74,.14,0,.45,.76,2.8,paint)
    box(-5.74,.56,0,.48,.09,2.87,steel)
    box(-4.08,.1,0,2.96,.06,2.51,0x75c0bd)
    for(const s of [-1,1])box(mid,-.44,s*1.5,len,.17,.16,paint)
   }
   if(i===1){
    for(const x of [-2.16,-1.26])for(const z of [-1.49,1.49]){
     box(x,1.18,z,.16,.39,.16,steel)
     box(x,1.33,z,.32,.12,.32,paint)
    }
    for(const x of [-2.16,-1.26])for(const y of [-.28,.56])drum(x,y,.41,y>0?dark:steel)
    for(const s of [-1,1]){
     box(mid,.99,s*1.49,1.7,.16,.23,paint)
     for(const x of [-2.16,-1.26])cylinder(x,.83,s*1.5,.11,.28,steel)
    }
   }
   if(i===2){
    // Open-sided steam hood, inspection ribs and return header
    box(mid,1.4,-.93,4.3,.15,1.16,base)
    for(let j=0;j<8;j++){
     const x=lo+.19+j*.57
     box(x,1.51,-.94,.09,.08,1.15,steel)
     box(x,1.32,1.43,.11,.2,.28,dark)
    }
    for(const z of [-.57,-1.24])box(mid,1.56,z,4.1,.09,.11,0xd68951)
    for(let j=0;j<4;j++)box(lo+.55+j*1.12,.98,-1.23,.11,1.2,.11,0xd68951)
    for(let j=0;j<7;j++)drum(-.24+.56*j,j%2?.66:-.38,.51)
    for(const s of [-1,1]){
     box(mid,1.36,s*1.43,4.3,.12,.2,paint)
     for(const x of [lo+.13,hi-.13])box(x,.19,s*1.43,.12,2.32,.17,steel)
     box(mid,-.76,s*1.86,4.3,.1,.09,orange)
     for(let j=0;j<4;j++)box(lo+.55+j*1.12,-.97,s*1.86,.05,.45,.06,orange)
    }
   }
   if(i===3){
    for(const sign of [-1,1]){
     if(cutaway&&sign===1)continue
     box(4.93,-.49,sign*1.52,.55,.98,.27,base)
     box(4.93,-.02,sign*1.52,1.78,.13,.29,paint)
     box(4.93,-.12,sign*1.52,1.81,.06,.34,steel)
    }
    drum(4.9,.14,.96,white)
    drum(3.94,-.56,.21)
    for(const s of [-1,1])for(let j=0;j<5;j++)cylinder(4.9,.14,s*(1.32+.009*j),.91-j*.109,.01,j%2?white:0xe7dec4)
   }
   if(i<3)box(mid,.14,0,len,.018,2.34,white)
   if(i<3)for(let k=0;k<6;k++)box(lo+(phase+k*len/6)%len,.155,0,.025,.01,2.3,0x87baba)
   if(cutaway)return
   const x=hi-.45
   box(x,-.94,1.96,.53,.12,.8,steel)
   cylinder(x,-.64,1.98,.25,.7,paint)
   for(let j=0;j<6;j++)cylinder(x,-.64,1.79+j*.08,.265,.027,dark)
   cylinder(x,-.64,2.35,.19,.06,base)
   cylinder(x,-.64,2.39,.09,.04,steel)
   for(let k=0;k<4;k++){
    const angle=k*Math.PI/2+phase*6
    cylinder(x+.137*Math.cos(angle),-.64+.137*Math.sin(angle),2.397,.035,.02,dark)
   }
  })
  ctx.putImageData(pixels,0,0)
 }
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 c.onpointerdown=e=>{finish();drag=[e.clientX,e.clientY,yaw,tilt];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.009;tilt=Math.min(1.25,Math.max(.02,drag[3]+(e.clientY-drag[1])*.008));queue()}}
 c.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const k=ids[Math.floor(e.offsetY*c.height/c.clientHeight)*c.width+Math.floor(e.offsetX*c.width/c.clientWidth)]
   if(k>=0)inspect(k)
  }
  drag=null;queue()
 }
 c.onpointercancel=()=>{drag=null;queue()}
 c.onkeydown=e=>{if(e.key.startsWith('Arrow')){finish();e.preventDefault();yaw+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0;tilt=Math.min(1.25,Math.max(.02,tilt+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));queue()}}
 function isolate(on){
  isolated=on;zoom=1;$('zoom').textContent='Zoom +'
  $('focus').textContent=on?'Full line':'Isolate'
  spread=0;$('split').textContent='Explode'
 }
 $('focus').onclick=()=>{finish();isolate(!isolated);draw()}
 function camera(n){
  view=n
  ;[yaw,tilt]=[[-.47,.38],[0,0],[0,Math.PI/2],[-1.57,.16]][n]
  $('camera').textContent=['Side view','Top view','End view','Orbit view'][n]
 }
 let moving=0,goal
 function finish(){
  if(!moving)return
  cancelAnimationFrame(moving)
  moving=0
  ;[yaw,tilt,spread,zoom]=goal
 }
 function transition(change){
  finish()
  const start=[yaw,tilt,spread,zoom]
  change()
  yaw=start[0]+Math.atan2(Math.sin(yaw-start[0]),Math.cos(yaw-start[0]))
  goal=[yaw,tilt,spread,zoom]
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||$('flow').classList.contains('paused'))return draw()
  const time=performance.now()
  function step(now){
   const t=Math.min(1,Math.max(0,(now-time)/540)),ease=t*t*(3-2*t)
   ;[yaw,tilt,spread,zoom]=start.map((v,i)=>v+(goal[i]-v)*ease)
   moving=t<1?requestAnimationFrame(step):0
   draw()
  }
  moving=requestAnimationFrame(step)
 }
 $('camera').onclick=()=>transition(()=>camera((view+1)%4))
 $('split').onclick=()=>transition(()=>{
  if(isolated)isolate(false)
  spread=spread?0:1;$('split').textContent=spread?'Assemble':'Explode'
 })
 $('zoom').onclick=()=>transition(()=>{
  zoom=zoom===1?1.35:1;$('zoom').textContent=zoom===1?'Zoom +':'Zoom −'
 })
 window.addEventListener('resize',queue)
 function tick(t){
  if(!running)return
  if(!c.clientWidth||document.hidden||$('flow').classList.contains('paused')){stopDrive();return}
  if(t-lastTick>65&&!moving&&!drag){
   phase+=Math.min(.1,(t-lastTick)/1000)*(Number($('rpm')?.value)||1200)/1200
   lastTick=t;draw()
  }
  requestAnimationFrame(tick)
 }
 function stopDrive(){running=false;$('drive').textContent='Run line';draw()}
 $('drive').onclick=()=>{
  if(running)return stopDrive()
  if($('flow').classList.contains('paused'))$('motion').click()
  running=true;$('drive').textContent='Stop line';requestAnimationFrame(tick)
 }
 $('cutaway').onclick=()=>{cutaway=!cutaway;$('cutaway').textContent=cutaway?'Restore':'Cutaway';draw()}
 return {draw,reset(){transition(()=>{isolate(false);camera(0)})}}
}
