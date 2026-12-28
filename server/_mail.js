// Mail relay for Vercel serverless functions. Review mail can use BREVO_API_KEY over HTTPS.
// SMTP remains the default for legacy review deployments and the audit form. Credentials come ONLY from environment variables:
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

// Parse a single configured sender/reply-to, without supporting address lists.
function mailbox(value) {
  const raw = String(value || '').trim();
  const match = /^([^<>]+)<([^<>]+)>$/.exec(raw);
  const email = (match ? match[2] : raw).trim();
  if (!validEmail(email)) throw Object.assign(new Error('Invalid mail configuration'), { code: 'MAIL_CONFIG' });
  const name = match ? match[1].trim() : '';
  return name ? { email, name } : { email };
}

function reviewMailReady() {
  return Boolean(process.env.BREVO_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS));
}

// Restrict diagnostics to known machine codes and numeric statuses. Never log provider messages,
// response bodies, addresses, user input, credentials, URLs, or verification tokens.
function mailFailure(error) {
  const allowed = new Set(['MAIL_CONFIG','EAUTH','ECONNECTION','ETIMEDOUT','ESOCKET','ETLS','EENVELOPE','EMESSAGE','EDNS','ECONNREFUSED','ECONNRESET','ENOTFOUND','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET','ABORT_ERR','BREVO_HTTP','BREVO_NETWORK']);
  const out = {};
  if (allowed.has(error?.code)) out.code = error.code;
  if (allowed.has(error?.cause?.code)) out.causeCode = error.cause.code;
  if (Number.isInteger(error?.status) && error.status >= 100 && error.status <= 599) out.status = error.status;
  if (Number.isInteger(error?.responseCode) && error.responseCode >= 100 && error.responseCode <= 599) out.smtpStatus = error.responseCode;
  if (['TimeoutError','AbortError'].includes(error?.name)) out.type = error.name;
  return out;
}

async function sendBrevo({ to, subject, text, html }) {
  const payload = { sender: mailbox(FROM()), to: [mailbox(to)], replyTo: mailbox(TO()), subject, textContent: text };
  if (html) payload.htmlContent = html;
  let response;
  try {
    response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    throw Object.assign(new Error('Brevo network error', { cause: error }), { code: 'BREVO_NETWORK' });
  }
  if (!response.ok) throw Object.assign(new Error('Brevo rejected request'), { code: 'BREVO_HTTP', status: response.status });
}

// To a visitor. Only fixed texts of ours, never words that somebody typed in, so that nobody can use it to send spam.
async function sendTo({ to, subject, text, html }) {
  // Deliberately no cross-transport retry: a timeout can occur after the provider accepted mail.
  if (process.env.BREVO_API_KEY) return sendBrevo({ to, subject, text, html });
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

module.exports = { send, sendTo, guard, rateLimited, clientIp, readJson, clip, esc, validEmail, reviewMailReady, mailFailure };
