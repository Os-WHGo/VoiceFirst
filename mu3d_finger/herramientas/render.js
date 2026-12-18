const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
const root=process.argv[2];const sceneRel=process.argv[3];const views=JSON.parse(fs.readFileSync(process.argv[4]));const outdir=process.argv[5];
const srv=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=p.startsWith('/node_modules')?path.join(__dirname,p):p.startsWith('/web')?path.join(__dirname,p):path.join(root,p);
 fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});s.end(d);});}).listen(0,async()=>{
 const port=srv.address().port;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();pg.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});
 await pg.goto(`http://127.0.0.1:${port}/web/index.html?scene=/${sceneRel}`);await pg.waitForFunction('window.READY===true',{timeout:600000});
 for(const v of views){const d=await pg.evaluate((v)=>window.renderView(v),v);fs.writeFileSync(path.join(outdir,v.name+'.png'),Buffer.from(d.split(',')[1],'base64'));}
 await b.close();srv.close();});
