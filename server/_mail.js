// Shared SMTP relay for Vercel serverless functions. Credentials come ONLY from environment variables:
// SMTP_HOST (smtp-relay.brevo.com), SMTP_PORT (587), SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO (paras@loglensai.com)
const nodemailer = require('nodemailer');

const hits = new Map(); // best-effort per-instance rate limit
function rateLimited(ip, limit = 5, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  // Bound memory and discard expired entries. This is still a best-effort instance-local guard.
  if (!hits.has(ip) && hits.size >= 10000) {
    for (const [key, times] of hits) if (!times.length || now - times[times.length - 1] >= windowMs) hits.delete(key);
    if (hits.size >= 10000) return true;
  }
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return true;
  arr.push(now); hits.set(ip, arr);
  return arr.length > limit;
}

function clientIp(req) {
  return String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => String(s ?? '').slice(0, n);

async function readJson(req) {
  if (req.body && typeof req.body === 'object') {
    if (Array.isArray(req.body) || Buffer.byteLength(JSON.stringify(req.body)) > 20000) throw new Error('invalid body');
    return req.body;
  }
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 20000) throw new Error('too large'); chunks.push(c); }
  const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid body');
  return value;
}

function transport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: false, requireTLS: true, // STARTTLS on 587
    disableFileAccess: true, disableUrlAccess: true, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}
const FROM = () => process.env.MAIL_FROM || 'LogLens AI <no-reply@loglensai.com>';
const TO = () => process.env.MAIL_TO || 'paras@loglensai.com';

// To us: a table of what somebody filled in.
async function send({ subject, rows, replyTo }) {
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = '<table cellpadding="6" style="font-family:monospace;font-size:14px">' + rows.map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('') + '</table>';
  await transport().sendMail({ from: FROM(), to: TO(), replyTo, subject, text, html });
}

// To a visitor. Only fixed texts of ours, never words that somebody typed in, so that nobody can use it to send spam.
async function sendTo({ to, subject, text, html }) {
  await transport().sendMail({ from: FROM(), to, replyTo: TO(), subject, text, html });
}

function guard(req, res, body) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return false; }
  if (body.website) { res.status(200).json({ ok: true }); return false; } // honeypot: pretend success
  if (!Number.isFinite(Number(body.elapsedMs)) || Number(body.elapsedMs) < 3000) { res.status(200).json({ ok: true }); return false; } // too fast to be human
  if (rateLimited(clientIp(req))) { res.status(429).json({ error: 'rate' }); return false; }
  return true;
}

// Accept a single conventional mailbox; prevent address-list/display-name parsing.
function validEmail(e) {
  const value = String(e || '');
  if (value.length > 200 || !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$/.test(value)) return false;
  const [local, domain] = value.split('@');
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  const labels = domain.split('.');
  return labels.length > 1 && labels.every(label => label.length > 0 && label.length <= 63 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label));
}

module.exports = { send, sendTo, guard, rateLimited, clientIp, readJson, clip, esc, validEmail };
