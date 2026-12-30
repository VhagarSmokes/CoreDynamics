import assert from 'node:assert/strict'
import {GET,POST} from './api/copilot.mjs'
delete process.env.GEMINI_API_KEY
assert.equal((await GET().json()).configured,false)
const request=(question,site='same-origin')=>new Request('http://localhost/api/copilot',{method:'POST',headers:{'content-type':'application/json','sec-fetch-site':site},body:JSON.stringify({question})})
assert.equal((await POST(request('test'))).status,503)
process.env.GEMINI_API_KEY='fixture'
assert.equal((await POST(request('test','cross-site'))).status,403)
assert.equal((await POST(request(''))).status,400)
global.fetch=async(url,init)=>{
 assert.equal(init.headers['x-goog-api-key'],'fixture')
 assert.ok(!init.body.includes('fixture'))
 return Response.json({candidates:[{content:{parts:[{text:'sample answer'}]}}]})
}
assert.equal((await (await POST(request('Show costs'))).json()).answer,'sample answer')
global.fetch=async()=>new Response(null,{status:429})
assert.equal((await POST(request('Show costs'))).status,502)
console.log('Gemini handler checks passed with mocked upstream')
