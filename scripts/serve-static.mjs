import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url)),port=4177;
const allowed=new Set();
function walk(dir,prefix=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.isSymbolicLink())throw new Error('No symlinks');const p=path.posix.join(prefix,e.name);if(e.isDirectory())walk(path.join(dir,e.name),p);else allowed.add('/'+p);}}walk(root);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.gz':'application/octet-stream','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('Cache-Control','no-cache');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
 let url;try{url=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);}catch{res.writeHead(400);res.end();return;}
 if(url==='/'||url==='/explorer.html'||url==='/miniapp/anatomy/')url='/index.html';
 const exists=allowed.has(url)&&!['/_headers','/_redirects'].includes(url),file=exists?url:'/404.html';
 const filePath=path.join(root,file.slice(1)),stat=fs.statSync(filePath);res.setHeader('Content-Type',mime[path.extname(file)]??'application/octet-stream');res.setHeader('Content-Length',stat.size);res.writeHead(exists?200:404);
 if(req.method==='HEAD')res.end();else fs.createReadStream(filePath).pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('Ostazi Human Atlas static preview: http://127.0.0.1:'+port+'/'));
