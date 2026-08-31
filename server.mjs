import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const port = Number(process.env.PORT || 4173)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' }

createServer(async (request, response) => {
  try {
    const pathname = request.url === '/' ? '/index.html' : request.url.split('?')[0]
    const safePath = normalize(pathname).replace(/^[/\\]+/, '').replace(/^(\.\.(\/|\\|$))+/, '')
    const content = await readFile(join(process.cwd(), 'dist', safePath))
    response.writeHead(200, { 'Content-Type': types[extname(safePath)] || 'application/octet-stream' })
    response.end(content)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('No encontrado')
  }
}).listen(port, '127.0.0.1', () => console.log(`CheckOut disponible en http://127.0.0.1:${port}`))
