const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.gif':'image/gif','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const filename = path.resolve(root, '.' + (url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if (!filename.startsWith(root + path.sep) || !fs.statSync(filename).isFile()) throw Error();
    res.setHeader('Content-Type',mime[path.extname(filename)] || 'application/octet-stream');
    fs.createReadStream(filename).pipe(res);
  } catch { res.writeHead(404).end(); }
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));

