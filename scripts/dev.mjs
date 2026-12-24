import {createServer} from 'node:http'
import {testDB} from './test-db.mjs'
import worker from '../dist/server/index.js'
const {DB}=testDB()
const value=(key,fallback)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:fallback
const service=createServer(async(req,res)=>{
 try{
   const chunks=[]
   for await(const chunk of req){
     chunks.push(chunk)
     if(chunks.length>16||chunk.length>8192){res.writeHead(413).end();return}
   }
   const request=new Request('http://localhost'+req.url,{headers:req.headers,method:req.method,body:chunks.length?Buffer.concat(chunks):undefined})
   const result=await worker.fetch(request,{DB})
   res.writeHead(result.status,Object.fromEntries(result.headers))
   res.end(Buffer.from(await result.arrayBuffer()))
 }catch(error){console.error(error);res.writeHead(500).end()}
})
service.listen(Number(value('--port',process.env.PORT||5173)),value('--host','0.0.0.0'))
