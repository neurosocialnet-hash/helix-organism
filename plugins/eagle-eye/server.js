import {EagleResources} from './resources.js';
import {readCompletedDevResearch} from './dev-research.js';

import expressModule from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {EagleSession} from './session-core.js';
import {EagleMarket} from './market-provider.js';
import {TelegramConnector} from './telegram.js';
const require=expressModule.createRequire(new URL('../../server/package.json',import.meta.url)),express=require('express');
const root=path.dirname(fileURLToPath(import.meta.url)),app=express(),port=Number(process.env.EAGLEEYE_PORT||8789);
let credentials={};
const imported=spawnSync(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),[path.join(root,'read_credentials.py')],{encoding:'utf8',windowsHide:true,timeout:15000});
if(imported.status===0){try{credentials=JSON.parse(imported.stdout)}catch{}}
const service=new EagleSession({market:new EagleMarket(),connector:new TelegramConnector(),resources:new EagleResources(),getCompletedResearch:readCompletedDevResearch,getCredentials:()=>credentials});
if(process.env.EAGLE_SESSION_TRANSFER==='STDIN'){let data='';for await(const chunk of process.stdin)data+=chunk;if(data)service.restoreTransfer(JSON.parse(data));}
app.disable('x-powered-by');app.use(express.json({limit:'32kb'}));
app.use((req,res,next)=>{
 const origin=req.get('Origin');
 if(origin&&!['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:'+port].includes(origin))return res.status(403).json({error:'Origen no autorizado'});
 if(origin)res.set('Access-Control-Allow-Origin',origin);
 res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');
 if(req.method==='OPTIONS'){res.set('Access-Control-Allow-Methods','GET,POST,PUT');res.set('Access-Control-Allow-Headers','Content-Type');return res.sendStatus(204)}
 if(['POST','PUT'].includes(req.method)&&!req.is('application/json'))return res.status(415).json({error:'Se requiere JSON'});
 next();
});
const wrap=fn=>async(req,res)=>{try{res.json(await fn(req))}catch(e){res.status(400).json({error:String(e.message).slice(0,240)})}};
app.get('/api/state',wrap(()=>{service.refreshPaperMarks();return service.state()}));
app.get('/api/health',(_req,res)=>res.json({status:'PASS',plugin:'eagle-eye',persistentMemory:false,isolated:true,realOrders:false}));
app.put('/api/config',wrap(req=>service.configure(req.body)));
app.post('/api/scan',wrap(()=>{service.startScan();return service.state()}));
app.post('/api/paper/order',wrap(req=>service.tradePaper(req.body)));
app.put('/api/telegram',wrap(req=>{
 const c=req.body;
 if(typeof c.botToken!=='string'||! /^\d+:[A-Za-z0-9_-]{20,}$/.test(c.botToken)||typeof c.chatId!=='string'||! /^(-?\d+|@[A-Za-z0-9_]{5,})$/.test(c.chatId))throw Error('Token o destino Telegram no validos');
 credentials={botToken:c.botToken,chatId:c.chatId};service.channel={connected:false};return service.state();
}));
app.post('/api/telegram/test',wrap(()=>service.testChannel()));
app.post('/api/signals/:id/send',wrap(req=>service.sendSignal(req.params.id)));
app.use(express.static(path.join(root,'ui'),{etag:false,maxAge:0}));
app.use((error,_req,res,_next)=>res.status(400).json({error:'Solicitud no valida'}));
const listener=app.listen(port,'127.0.0.1',()=>{service.schedule();console.log('OJO DE AGUILA independiente: http://127.0.0.1:'+port+' / RAM / PAPER')});
process.on('SIGTERM',()=>{service.close();listener.close()});
