import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {runJsonProcess} from '../../server/runJsonProcess.js';
const script=fileURLToPath(new URL('./read_memory.py',import.meta.url));let cache=null,pending=null;
async function read(){if(cache&&Date.now()-cache.at<60000)return cache.value;if(pending)return pending;pending=runJsonProcess(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),[script],{timeoutMs:20000,maxBytes:128*1024}).then(value=>{cache={value,at:Date.now()};return value}).finally(()=>{pending=null});return pending}
const app=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;if(origin&&!['http://127.0.0.1:8789','http://127.0.0.1:5173','http://localhost:5173'].includes(origin)){res.writeHead(403);res.end();return}
 if(origin)res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.writeHead(405);res.end(JSON.stringify({error:'Solo lectura'}));return}
 if(req.url==='/api/health'){res.end(JSON.stringify({status:'PASS',access:'READ_ONLY',sourceWrites:0}));return}
 if(req.url!=='/api/memory'){res.writeHead(404);res.end('{}');return}
 try{res.end(JSON.stringify(await read()))}catch{res.writeHead(503);res.end(JSON.stringify({available:false,access:'READ_ONLY',error:'Memoria de C: temporalmente no disponible',sourceWrites:0}))}
});app.listen(8790,'127.0.0.1',()=>console.log('Ojo de Águila / memoria consolidada C: / solo lectura / 8790'));