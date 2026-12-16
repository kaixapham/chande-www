// Cloudflare Pages Function: /api/messages — dùng lại nguyên code Vercel ở api/messages.js
import handler from '../../api/messages.js'
import { adapt } from '../../scripts/cf-adapter.js'

export const onRequest = adapt(handler)
