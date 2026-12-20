/**
 * Password gate for the whole site. Runs as a Netlify Edge Function, so not
 * even the JavaScript (which contains the seed data) is served before login.
 *
 * One password (env HQ_PASSWORD). A correct password sets a signed, HttpOnly
 * cookie valid for 400 days. Changing the password logs every device out.
 * Plain Web APIs only, so the same code runs in Deno (Netlify) and in Vitest.
 */

export const COOKIE = 'hq_session'
const MAX_AGE_S = 400 * 24 * 3600
const enc = new TextEncoder()

const SECURITY_HEADERS = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'cache-control': 'no-store',
}

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)))
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function makeToken(password: string, now = Date.now()): Promise<string> {
  const exp = Math.floor(now / 1000) + MAX_AGE_S
  return `${exp}.${await hmac(password, `coach-hq:${exp}`)}`
}

export async function checkToken(password: string, token: string | undefined, now = Date.now()): Promise<boolean> {
  if (!token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) * 1000 < now) return false
  return equal(sig, await hmac(password, `coach-hq:${exp}`))
}

export async function checkPassword(password: string, input: string): Promise<boolean> {
  // Compare fixed-length digests so the comparison time says nothing about the password.
  return equal(await hmac('coach-hq-pw', input), await hmac('coach-hq-pw', password))
}

/** Only same-site paths, never "//evil.com" or "/\\evil.com". */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (next.startsWith('/entrar') || next.startsWith('/sair')) return '/'
  return next
}

/** Files a browser fetches without the login cookie (install icons). Nothing private. */
export function isPublic(path: string): boolean {
  return path === '/robots.txt' || path.startsWith('/icons/')
}

function readCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.get('cookie') ?? ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return v.join('=')
  }
  return undefined
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function loginPage(next: string, error = false): string {
  return `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#0b0d10">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><link rel="icon" href="/icons/favicon-64.png">
<title>Coach HQ · Entrar</title>
<style>
*{box-sizing:border-box}html,body{margin:0;background:#0b0d10;color:#fff;font:16px/1.4 system-ui,-apple-system,sans-serif}
main{max-width:420px;margin:0 auto;padding:max(env(safe-area-inset-top),48px) 20px 40px}
h1{font:800 44px/1 'Barlow Condensed','Arial Narrow',sans-serif;text-transform:uppercase;letter-spacing:-.01em;margin:0}
.bar{width:56px;height:5px;background:#1f6feb;border-radius:2px;margin:10px 0 28px}
label{display:block;font-size:14px;color:#8b95a3;margin-bottom:6px}
input{width:100%;min-height:48px;border-radius:12px;border:1px solid #252c36;background:#13171c;color:#fff;font-size:17px;padding:0 14px}
input:focus{outline:2px solid #1f6feb;border-color:transparent}
button{width:100%;min-height:48px;margin-top:14px;border:0;border-radius:12px;background:#1f6feb;color:#fff;font-weight:600;font-size:16px}
button:active{background:#4b8df8}.err{color:#f85149;font-size:14px;margin:10px 0 0}.u{position:absolute;left:-9999px}
</style></head><body><main>
<h1>Coach HQ</h1><div class="bar"></div>
<form method="post" action="/entrar">
<input class="u" type="text" name="username" value="coach-hq" autocomplete="username" tabindex="-1" aria-hidden="true">
<label for="p">Password</label>
<input id="p" name="password" type="password" autocomplete="current-password" required autofocus>
<input type="hidden" name="next" value="${esc(next)}">
${error ? '<p class="err" role="alert">Password errada.</p>' : ''}
<button type="submit">Entrar</button>
</form></main></body></html>`
}

const html = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...SECURITY_HEADERS, ...extra } })

const redirect = (to: string, status = 302, extra: Record<string, string> = {}) =>
  new Response(null, { status, headers: { location: to, ...SECURITY_HEADERS, ...extra } })

const sessionCookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`

/**
 * Returns a Response to send, or undefined to let the request through to the site.
 */
export async function gate(req: Request, password: string | undefined, opts: { failDelayMs?: number } = {}): Promise<Response | undefined> {
  const url = new URL(req.url)
  const path = url.pathname
  if (isPublic(path)) return undefined

  if (!password || password.length < 12) {
    return new Response('Coach HQ: falta configurar a password (HQ_PASSWORD).', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS },
    })
  }

  if (path === '/sair') return redirect('/entrar', 303, { 'set-cookie': sessionCookie('', 0) })

  const loggedIn = await checkToken(password, readCookie(req, COOKIE))

  if (path === '/entrar') {
    if (req.method === 'POST') {
      const form = await req.formData()
      const next = safeNext(String(form.get('next') ?? '/'))
      if (await checkPassword(password, String(form.get('password') ?? ''))) {
        return redirect(next, 303, { 'set-cookie': sessionCookie(await makeToken(password), MAX_AGE_S) })
      }
      await new Promise((r) => setTimeout(r, opts.failDelayMs ?? 800))
      return html(loginPage(next, true), 401)
    }
    const next = safeNext(url.searchParams.get('next'))
    return loggedIn ? redirect(next) : html(loginPage(next))
  }

  if (loggedIn) return undefined

  const wantsPage = req.method === 'GET' && (req.headers.get('accept') ?? '').includes('text/html')
  if (wantsPage) return redirect(`/entrar?next=${encodeURIComponent(path + url.search)}`)
  return new Response('Sessão necessária.', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS } })
}
