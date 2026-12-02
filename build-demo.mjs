import fs from 'node:fs';
import path from 'node:path';
const dir = fs.existsSync('dist/index.html') ? 'dist' : '.';
const files = ['index.html','demo.js','style.css','hero.jpg','youtube.js','app.js','atlas.js','catalog.js',...fs.readdirSync(path.join(dir,'atlas-audio')).map(f=>'atlas-audio/'+f)];
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
const assets = Object.fromEntries(files.map(file=>['/'+file,[types[path.extname(file)],fs.readFileSync(path.join(dir,file)).toString('base64')]]));
const handler = `function serveAsset(request) {
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  const path=new URL(request.url).pathname;
  const item=assets[path==='/'?'/index.html':path];
  if(!Array.isArray(item))return new Response(null,{status:404});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(item[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':item[0]}});
}`;
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+handler+'\n'+fs.readFileSync('worker.mjs','utf8'));
