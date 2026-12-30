import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {GET,POST} from './api/copilot.mjs'
const url='http://127.0.0.1:8080'
const types={css:'text/css',js:'text/javascript',html:'text/html',jpg:'image/jpeg',svg:'image/svg+xml',step:'application/step'}
const assets=new Set('index.html app.js model.js forecast.js line.js studio.js dashboard.js experiments.js mechanics.js insights.js night.css style.css roll.svg Roller.step Gra.jpg Pap.jpg Flo.jpg'.split(' '))
createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,url).pathname.slice(1)||'index.html'
  if(path==='api/copilot'){
   if(req.headers.host!=='127.0.0.1:8080'||req.headers.origin&&req.headers.origin!==url)return res.writeHead(403).end()
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>10000)return res.writeHead(413).end()}
   const result=req.method==='GET'?GET():req.method==='POST'?await POST(new Request(url+'/api/copilot',{method:'POST',headers:{'content-type':req.headers['content-type']||''},body})):new Response(null,{status:405})
   res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(await result.text())
  }
  if(!assets.has(path))return res.writeHead(404).end()
  const bytes=await readFile(new URL(path,import.meta.url))
  res.writeHead(200,{'Content-Type':types[path.split('.').pop()]});res.end(bytes)
 }catch{res.writeHead(500).end()}
}).listen(8080,'127.0.0.1',()=>console.log('CoreDynamics · '+url))
