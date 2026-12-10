// Shared SMTP relay for Vercel serverless functions. Credentials come ONLY from environment variables:
// SMTP_HOST (smtp-relay.brevo.com), SMTP_PORT (587), SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO (paras@loglensai.com)
const nodemailer = require('nodemailer');

const hits = new Map(); // best-effort per-instance rate limit
function rateLimited(ip, limit = 5, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(ip, arr);
  return arr.length > limit;
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => String(s ?? '').slice(0, n);

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 20000) throw new Error('too large'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function send({ subject, rows, replyTo }) {
  const t = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: false, requireTLS: true, // STARTTLS on 587
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = '<table cellpadding="6" style="font-family:monospace;font-size:14px">' + rows.map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('') + '</table>';
  await t.sendMail({ from: process.env.MAIL_FROM || 'LogLens AI <no-reply@loglensai.com>', to: process.env.MAIL_TO || 'paras@loglensai.com', replyTo, subject, text, html });
}

function guard(req, res, body) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return false; }
  if (body.website) { res.status(200).json({ ok: true }); return false; } // honeypot: pretend success
  if (Number(body.elapsedMs) < 3000) { res.status(200).json({ ok: true }); return false; } // too fast to be human
  if (rateLimited(clientIp(req))) { res.status(429).json({ error: 'rate' }); return false; }
  return true;
}

const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || ''));

module.exports = { send, guard, readJson, clip, validEmail };
