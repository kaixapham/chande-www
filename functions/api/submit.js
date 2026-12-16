// Cloudflare Pages Function: /api/submit — dùng lại nguyên code Vercel ở api/submit.js
import handler from '../../api/submit.js'
import { adapt } from '../../scripts/cf-adapter.js'

export const onRequest = adapt(handler)
