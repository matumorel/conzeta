import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextRequest, NextResponse } from 'next/server'
import files from './archivos.json'

const PREFIX = '/baruffa'
const COOKIE = 'baruffa_session'
const TTL = 8 * 60 * 60
const allowed = new Set(files)
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

const policy = "default-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': policy + "; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'",
  'Vary': 'Cookie',
}

function error(status: number, message: string) {
  return new Response(message, { status, headers })
}

function login(invalid = false) {
  const nonce = randomBytes(16).toString('base64')
  return new Response(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Acceso privado</title>
<link rel="icon" href="data:,">
<style nonce="${nonce}">
*{box-sizing:border-box}
body{margin:0;background:#f6f7f5;color:#171c21;font:16px/1.5 system-ui,sans-serif}
main{min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:20px}
form{width:min(100%,410px);background:white;padding:clamp(24px,6vw,40px);border:1px solid #d9dddc;border-radius:16px}
span{display:flex;align-items:center;gap:10px;font-size:12px;letter-spacing:.12em;font-weight:650;text-transform:uppercase}
span:before{content:"";width:24px;height:3px;background:#fa531b}
h1{font-size:30px;letter-spacing:-.04em;line-height:1.2;margin:24px 0 28px}
label{font-size:14px;font-weight:550}
input,button{font:inherit;padding:12px 15px;width:100%;border:1px solid #b7bdc0;border-radius:8px;margin-top:6px}
button{margin-top:22px;border:0;background:#171c21;color:white;font-weight:600;cursor:pointer}
button:hover{background:#30383e}
:focus-visible{outline:2px solid #e44914;outline-offset:3px}
p{color:#a12e0a;font-size:14px;margin:10px 0 0}
</style>
</head>
<body>
<main>
<form method="post">
  <span>Acceso privado</span>
  <h1>Portfolio de ingeniería</h1>
  <label for="clave">Clave de acceso</label>
  <input type="password" name="clave" id="clave" autocomplete="current-password" required autofocus>
  ${invalid ? '<p role="alert">La clave ingresada es incorrecta.</p>' : ''}
  <button type="submit">Ingresar</button>
</form>
</main>
</body>
</html>`, {
    status: 401,
    headers: {
      ...headers,
      'Content-Type': types['.html'],
      'Content-Security-Policy': policy + `; style-src 'nonce-${nonce}'; img-src data:`,
    },
  })
}

function equal(a: string, b: string) {
  const hash = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(hash(a), hash(b))
}

function session(expires: number, password: string) {
  const signature = createHmac('sha256', password).update('baruffa:' + expires).digest('base64url')
  return expires + '.' + signature
}

function validSession(request: NextRequest, password: string) {
  const token = request.cookies.get(COOKIE)?.value ?? ''
  const expires = Number(token.split('.')[0])
  return Number.isSafeInteger(expires) && expires > Date.now() && equal(token, session(expires, password))
}

function filename(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === PREFIX) return 'index.html'
  const name = pathname.slice(PREFIX.length + 1)
  return pathname.startsWith(PREFIX + '/') && allowed.has(name) ? name : null
}

export async function signIn(request: NextRequest) {
  const password = process.env.BARUFFA_PASSWORD
  if (!password) return error(503, 'Acceso temporalmente no disponible.')
  if (!filename(request)?.endsWith('.html')) return error(404, 'Página no disponible.')
  const origin = request.headers.get('sec-fetch-site')
  if (origin && origin !== 'same-origin') return error(403, 'Acceso restringido.')
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return error(415, 'Formato no válido.')
  }
  if (Number(request.headers.get('content-length')) > 8192) return error(413, 'Solicitud demasiado grande.')
  const supplied = new URLSearchParams(await request.text()).get('clave') ?? ''
  if (!equal(supplied, password)) return login(true)

  const { pathname, search } = request.nextUrl
  const response = new NextResponse(null, { status: 303, headers: { ...headers, Location: pathname + search } })
  response.cookies.set(COOKIE, session(Date.now() + TTL * 1000, password), {
    path: PREFIX, maxAge: TTL, httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || request.nextUrl.protocol === 'https:',
  })
  return response
}

export async function serve(request: NextRequest) {
  const password = process.env.BARUFFA_PASSWORD
  if (!password) return error(503, 'Acceso temporalmente no disponible.')
  const file = filename(request)
  if (!file) return error(404, 'Página no disponible.')
  if (!validSession(request, password)) {
    return file.endsWith('.html') ? login() : error(401, 'Acceso restringido.')
  }
  // La lista contiene únicamente los archivos del portfolio aprobado, fuera de public/.
  const data = await readFile(path.join(process.cwd(), 'app', 'baruffa', '_sitio', file))
  return new Response(new Uint8Array(data), {
    headers: { ...headers, 'Content-Type': types[path.extname(file)] },
  })
}
