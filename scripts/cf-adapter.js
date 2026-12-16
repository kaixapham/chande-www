// =============================================================================
// CHANDE — Cầu nối để chạy hàm kiểu Vercel (api/*.js: handler(req, res)) trên Cloudflare Pages Functions.
// Không sửa api/*.js: Vercel vẫn chạy như cũ, Cloudflare gọi cùng một code qua lớp giả req / res này.
//   - Biến môi trường: Cloudflare -> Settings -> Variables and Secrets (RESEND_API_KEY, SHEET_WEBHOOK_URL,
//     FORM_TO, FORM_FROM) được chép vào process.env cho code cũ đọc.
//   - IP người gửi: cf-connecting-ip (thay cho x-forwarded-for của Vercel) — dùng cho giới hạn chống spam.
// =============================================================================

export function adapt(handler) {
  return async ({ request, env }) => {
    const p = (globalThis.process ||= { env: {} })
    p.env ||= {}
    for (const [k, v] of Object.entries(env || {})) if (typeof v === 'string') p.env[k] = v

    const url = new URL(request.url)
    const headers = {}
    request.headers.forEach((v, k) => (headers[k.toLowerCase()] = v))
    if (!headers['x-forwarded-for']) headers['x-forwarded-for'] = headers['cf-connecting-ip'] || ''

    let body
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const raw = await request.text()
      body = raw
      if ((headers['content-type'] || '').includes('application/json')) {
        try {
          body = JSON.parse(raw)
        } catch {}
      }
    }

    const req = { method: request.method, url: url.pathname + url.search, query: Object.fromEntries(url.searchParams), headers, body }

    return new Promise((resolve) => {
      const out = new Headers()
      let code = 200
      let done = false
      const finish = (payload) => {
        if (done) return
        done = true
        resolve(new Response(payload, { status: code, headers: out }))
      }
      const res = {
        setHeader(k, v) {
          out.set(k, String(v))
          return res
        },
        status(c) {
          code = c
          return res
        },
        json(obj) {
          out.set('content-type', 'application/json; charset=utf-8')
          finish(JSON.stringify(obj))
          return res
        },
        send(text) {
          finish(text == null ? null : String(text))
          return res
        },
        end(text) {
          finish(text == null ? null : String(text))
          return res
        },
      }
      Promise.resolve()
        .then(() => handler(req, res))
        .then(() => finish(null))
        .catch((e) => {
          console.error('[adapter]', e?.message || e)
          code = 500
          out.set('content-type', 'application/json; charset=utf-8')
          finish(JSON.stringify({ ok: false, error: 'Server error' }))
        })
    })
  }
}
