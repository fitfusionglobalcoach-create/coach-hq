// @vitest-environment node
import { checkToken, gate, makeToken, safeNext } from '../netlify/gate/gate'

const PW = 'correct-horse-battery'
const req = (path: string, init: RequestInit & { cookie?: string } = {}) =>
  new Request(`https://hq.example.com${path}`, {
    ...init,
    headers: { accept: 'text/html', ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.headers as object) },
  })

const login = (password: string, next = '/leads') =>
  req('/entrar', {
    method: 'POST',
    body: new URLSearchParams({ password, next }),
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
  })

describe('login gate', () => {
  it('fails closed when no password is configured', async () => {
    expect((await gate(req('/'), undefined))!.status).toBe(503)
    expect((await gate(req('/'), 'short'))!.status).toBe(503)
  })

  it('sends visitors without a session to the login page, keeping where they were going', async () => {
    const res = (await gate(req('/leads?x=1'), PW))!
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('/entrar?next=%2Fleads%3Fx%3D1')
    expect(res.headers.get('x-robots-tag')).toContain('noindex')
  })

  it('refuses scripts and data without a session', async () => {
    const res = (await gate(req('/assets/index.js', { headers: { accept: '*/*' } }), PW))!
    expect(res.status).toBe(401)
  })

  it('serves install icons and robots.txt without a session', async () => {
    expect(await gate(req('/icons/icon-192.png'), PW)).toBeUndefined()
    expect(await gate(req('/robots.txt'), PW)).toBeUndefined()
  })

  it('rejects a wrong password', async () => {
    const res = (await gate(login('nope'), PW, { failDelayMs: 0 }))!
    expect(res.status).toBe(401)
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(await res.text()).toContain('Password errada')
  })

  it('a right password sets a long-lived cookie that lets requests through', async () => {
    const res = (await gate(login(PW), PW))!
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/leads')
    const cookie = res.headers.get('set-cookie')!
    expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/)
    expect(cookie).toContain('Max-Age=34560000')
    const value = cookie.split(';')[0]
    expect(await gate(req('/leads', { cookie: value }), PW)).toBeUndefined()
    expect(await gate(req('/assets/index.js', { cookie: value }), PW)).toBeUndefined()
  })

  it('a session dies when the password changes, when it expires, or when tampered with', async () => {
    const token = await makeToken(PW, Date.UTC(2026, 0, 1))
    expect(await checkToken(PW, token, Date.UTC(2026, 5, 1))).toBe(true)
    expect(await checkToken('another-password-1', token, Date.UTC(2026, 5, 1))).toBe(false)
    expect(await checkToken(PW, token, Date.UTC(2027, 3, 1))).toBe(false)
    const [exp, sig] = token.split('.')
    expect(await checkToken(PW, `${Number(exp) + 9999}.${sig}`, Date.UTC(2026, 5, 1))).toBe(false)
  })

  it('logout clears the cookie', async () => {
    const res = (await gate(req('/sair'), PW))!
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0')
  })

  it('never redirects off-site after login', () => {
    expect(safeNext('//evil.com')).toBe('/')
    expect(safeNext('/\\evil.com')).toBe('/')
    expect(safeNext('https://evil.com')).toBe('/')
    expect(safeNext('/atletas/1')).toBe('/atletas/1')
  })
})
