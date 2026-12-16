import { createHash, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'

// Revisión privada: contiene material con NDA. Solo se entrega con contraseña.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const FILE = path.join(process.cwd(), 'app', 'baruffa', 'Revision privada.html')

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}

const hash = (value: string) => createHash('sha256').update(value).digest()

function authorized(request: Request, password: string) {
  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ')
  if (scheme !== 'Basic' || !encoded) return false
  const decoded = Buffer.from(encoded, 'base64').toString('utf8')
  const given = decoded.slice(decoded.indexOf(':') + 1)
  return timingSafeEqual(hash(given), hash(password))
}

export async function GET(request: Request) {
  const password = process.env.BARUFFA_PASSWORD
  if (!password) {
    return new Response('Falta configurar BARUFFA_PASSWORD.', {
      status: 503,
      headers: PRIVATE_HEADERS,
    })
  }
  if (!authorized(request, password)) {
    return new Response('Acceso restringido.', {
      status: 401,
      headers: {
        ...PRIVATE_HEADERS,
        'WWW-Authenticate': 'Basic realm="Revision privada", charset="UTF-8"',
      },
    })
  }
  // En streaming porque el archivo supera el límite de respuesta común de Vercel.
  const body = Readable.toWeb(createReadStream(FILE)) as ReadableStream
  return new Response(body, {
    headers: { ...PRIVATE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
  })
}
