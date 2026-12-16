// Servidor de prueba solo en esta computadora. Nunca sirve las fuentes ni otros archivos.
import http from 'node:http'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
const link = '/'+randomBytes(16).toString('hex')
const server=http.createServer((req,res)=>{
  if(req.method!=='GET'||![link,link+'/movil'].includes(req.url)||req.headers.host!=='127.0.0.1:'+server.address().port){
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'})
  if(req.url.endsWith('/movil'))res.end('<style>body{margin:0;background:#ccc} iframe{width:390px;height:844px;border:none;background:white}</style><iframe src="'+link+'"></iframe>')
  else fs.createReadStream('Revision privada.html').pipe(res)
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+link))
setTimeout(()=>server.close(),30*60*1000).unref()

