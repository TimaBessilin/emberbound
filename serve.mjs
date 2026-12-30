import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'

const mime = {
  '.mp3': 'audio/mpeg',
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
const port = Number(process.argv[2] || 43977)
createServer(async (req, res) => {
  let path = req.url.split('?')[0]
  if (path === '/') path = '/index.html'
  if (path === '/audio.json') {
    const names = await readdir(new URL('./assets/audio/', import.meta.url)).catch(() => [])
    const tracks = names
      .filter((s) => /^(music(?:-whisperwood|-caverns|-ruins|-abyss)?|fire|forge|hit|win|ui)\.mp3$/.test(s))
      .map((s) => s.slice(0, -4))
    res
      .writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(tracks))
    return
  }
  if (!/^\/(?:(?:index|credits)\.html|(?:src|assets)\/[\w/-]+\.(?:js|css|png|svg|mp3))$/.test(path)) {
    res.writeHead(404).end()
    return
  }
  try {
    const content = await readFile(new URL('.' + path, import.meta.url))
    res.writeHead(200, {
      'Content-Type': mime[extname(path)],
      'Cache-Control': 'no-cache',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'",
    })
    res.end(content)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('Emberbound is running at http://127.0.0.1:' + port + '/'))
