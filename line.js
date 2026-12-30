// Orthographic, depth-buffered model. X runs along the web, Y is up, Z spans the roll.
function paperLine(){
 const c=$('scene'),ctx=c.getContext('2d')
 let yaw=-.47,tilt=.38,zoom=1,spread=0,drag,ids,frame
 const steel=0xb3c4d1,dark=0x354757,white=0xfff7df,base=0x496277,orange=0xff962f
 function draw(){
  if(!c.clientWidth)return
  const ratio=drag?1:Math.min(2,1900/c.clientWidth)
  const w=c.width=Math.round(c.clientWidth*ratio),h=c.height=Math.round(c.clientHeight*ratio)
  const pixels=ctx.createImageData(w,h),rgba=new Uint32Array(pixels.data.buffer)
  const depth=new Float32Array(w*h).fill(-Infinity)
  ids=new Int8Array(w*h).fill(-1)
  const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
  const scale=zoom*Math.min(w/(14+spread*3),h/(3.35+st*(4+Math.abs(sy)*10)))
  let stage=0
  function project([x,y,z]){
   x+=(stage-1.5)*spread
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
    quad(a,b,e,d,color,.68+.35*light+.38*Math.pow(Math.max(0,Math.sin(t+.65)),18))
    triangle(center,side>0?b:a,side>0?e:d,shade(color,.91))
    a=d;b=e
   }
  }
  const modules=[[-6,-2.65],[-2.65,-.78],[-.78,3.66],[3.66,6]]
  modules.forEach(([lo,hi],i)=>{
   stage=i
   const mid=(lo+hi)/2,len=hi-lo,paint=stage===selected?orange:0x258c91
   box(mid,-1.32,0,len-.03,.2,3.86,base)
   for(const side of [-1,1]){
    box(mid,-1.12,side*1.48,len-.06,.23,.34,dark)
    box(mid,-1.04,side*1.67,len-.08,.09,.06,paint)
    for(const x of [lo+.25,hi-.25])box(x,-1.48,side*1.45,.34,.18,.42,steel)
   }
   function drum(x,y,r,body=steel){
    cylinder(x,y,0,r,2.52,body)
    for(const sign of [-1,1]){
     cylinder(x,y,sign*1.28,r*.96,.06,body===white?white:base)
     cylinder(x,y,sign*1.34,r*.36,.24,dark)
     box(x,(y-1)/2,sign*1.49,.19,y+1,.2,base)
     box(x,y,sign*1.49,.36,.34,.26,paint)
     cylinder(x,y,sign*1.65,.137,.14,dark)
     cylinder(x,y,sign*1.74,.087,.06,steel)
    }
   }
   if(i===0){
    for(let j=0;j<6;j++)drum(-5.35+j*.48,-.13,.21)
    box(-5.74,.14,0,.45,.76,2.8,paint)
    box(-5.74,.56,0,.48,.09,2.87,steel)
    box(-4.08,.1,0,2.96,.06,2.51,0x75c0bd)
    for(const s of [-1,1])box(mid,-.44,s*1.5,len,.17,.16,paint)
   }
   if(i===1){
    for(const x of [-2.16,-1.26])for(const y of [-.28,.56])drum(x,y,.41,y>0?dark:steel)
    for(const s of [-1,1]){
     box(mid,.99,s*1.49,1.7,.16,.23,paint)
     for(const x of [-2.16,-1.26])cylinder(x,.83,s*1.5,.11,.28,steel)
    }
   }
   if(i===2){
    for(let j=0;j<7;j++)drum(-.24+.56*j,j%2?.66:-.38,.51)
    for(const s of [-1,1]){
     box(mid,1.36,s*1.43,4.3,.12,.2,paint)
     for(const x of [lo+.13,hi-.13])box(x,.19,s*1.43,.12,2.32,.17,steel)
     box(mid,-.76,s*1.86,4.3,.1,.09,orange)
     for(let j=0;j<4;j++)box(lo+.55+j*1.12,-.97,s*1.86,.05,.45,.06,orange)
    }
   }
   if(i===3){
    drum(4.9,.14,.96,white)
    drum(3.94,-.56,.21)
    for(const s of [-1,1])for(let j=0;j<5;j++)cylinder(4.9,.14,s*(1.32+.009*j),.91-j*.109,.01,j%2?white:0xe7dec4)
   }
   if(i<3)box(mid,.14,0,len,.018,2.34,white)
   const x=hi-.45
   box(x,-.94,1.96,.53,.12,.8,steel)
   cylinder(x,-.64,1.98,.25,.7,paint)
   for(let j=0;j<6;j++)cylinder(x,-.64,1.79+j*.08,.265,.027,dark)
   cylinder(x,-.64,2.35,.19,.06,base)
   cylinder(x,-.64,2.39,.09,.04,steel)
  })
  ctx.putImageData(pixels,0,0)
 }
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 c.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,tilt];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.009;tilt=Math.min(1.25,Math.max(.02,drag[3]+(e.clientY-drag[1])*.008));queue()}}
 c.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const k=ids[Math.floor(e.offsetY*c.height/c.clientHeight)*c.width+Math.floor(e.offsetX*c.width/c.clientWidth)]
   if(k>=0)inspect(k)
  }
  drag=null;queue()
 }
 c.onpointercancel=()=>{drag=null;queue()}
 c.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0;tilt=Math.min(1.25,Math.max(.02,tilt+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));queue()}}
 $('split').onclick=()=>{spread=spread?0:1;$('split').textContent=spread?'Assemble':'Explode';draw()}
 $('zoom').onclick=()=>{zoom=zoom===1?1.35:1;$('zoom').textContent=zoom===1?'Zoom +':'Zoom −';draw()}
 window.addEventListener('resize',queue)
 return {draw,reset(){yaw=-.47;tilt=.38;zoom=1;spread=0;$('split').textContent='Explode';$('zoom').textContent='Zoom +';draw()}}
}
