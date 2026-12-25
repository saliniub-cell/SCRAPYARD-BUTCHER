import express from 'express';import http from 'http';import {WebSocketServer} from 'ws';
const app=express(),server=http.createServer(app),rooms=new Map();
app.use(express.static('public'));
app.get('/gif',async(q,r)=>{const k=process.env.GIPHY_KEY;if(!k)return r.json([]);
 try{const d=await(await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${k}&limit=12&rating=pg-13&q=${encodeURIComponent(q.query.q||'fight')}`)).json();
 r.json(d.data.map(g=>g.images.fixed_height_small.url))}catch{r.json([])}});
const wss=new WebSocketServer({server,maxPayload:65536});
const send=(w,m)=>w&&w.readyState===1&&w.send(JSON.stringify(m));
wss.on('connection',ws=>{
 const leave=()=>{const R=rooms.get(ws.code);if(!R)return;rooms.delete(ws.code);R.forEach(p=>{if(p!==ws){p.code=null;send(p,{t:'left'})}});ws.code=null};
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;
  if(m.t==='create'){leave();let c;do c=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');while(rooms.has(c));
   ws.code=c;rooms.set(c,[ws]);send(ws,{t:'room',code:c,host:true})}
  else if(m.t==='join'){const c=String(m.code).toUpperCase(),R=rooms.get(c);
   if(!R||R.length>1||R[0]===ws)return send(ws,{t:'err',text:'Room not found or full'});
   leave();ws.code=c;R.push(ws);send(ws,{t:'room',code:c,host:false});send(R[0],{t:'joined'})}
  else (rooms.get(ws.code)||[]).forEach(p=>p!==ws&&send(p,m))});
 ws.on('close',leave);ws.on('error',()=>{})});
server.listen(process.env.PORT||3000);
