'use strict';

/**
 * lib/mail/passwordResetMailer.js
 * Entrega real de links de recuperação de senha via API transacional (Resend/Webhook)
 * ou cliente SMTP nativo (TCP/TLS + STARTTLS + AUTH LOGIN) sem dependências externas.
 */

const net = require('net');
const tls = require('tls');

function hasConfiguredMailTransport(env = process.env) {
  const provider = String(env.MAIL_PROVIDER || '').toLowerCase().trim();
  const hasSmtp = Boolean(env.SMTP_HOST && env.MAIL_FROM);
  const hasResend = Boolean(provider === 'resend' && env.MAIL_API_KEY && env.MAIL_FROM);
  const hasWebhook = Boolean(env.MAIL_WEBHOOK_URL);
  return hasSmtp || hasResend || hasWebhook;
}

function _lerRespostaSmtp(socket, timeoutMs) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Timeout aguardando resposta do servidor SMTP.'));
    }, timeoutMs);

    function onData(chunk) {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1] || '';
      if (/^\d{3} /.test(last)) {
        cleanup();
        resolve({ code: parseInt(last.slice(0, 3), 10), text: buffer.trim() });
      }
    }
    function onError(err) { cleanup(); reject(err); }
    function cleanup() {
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('error', onError);
    }
    socket.on('data', onData);
    socket.on('error', onError);
  });
}

async function _smtpCmd(socket, cmd, expectedCodes, timeoutMs) {
  if (cmd !== null) socket.write(cmd + '\r\n');
  const res = await _lerRespostaSmtp(socket, timeoutMs);
  if (!expectedCodes.includes(res.code)) {
    throw new Error(`SMTP erro inesperado (${res.code}): ${res.text}`);
  }
  return res;
}

async function enviarViaSmtpNativo({ host, port = 587, secure = false, user = '', pass = '', from, to, subject, text, timeoutMs = 10000 }) {
  if (!host || !from || !to) throw new Error('Parâmetros SMTP obrigatórios: host, from, to.');

  const numPort = Number(port) || 587;
  let socket = await new Promise((resolve, reject) => {
    const conn = secure
      ? tls.connect({ host, port: numPort, rejectUnauthorized: true }, () => resolve(conn))
      : net.createConnection({ host, port: numPort }, () => resolve(conn));
    conn.setTimeout(timeoutMs);
    conn.once('error', reject);
    conn.once('timeout', () => reject(new Error('Timeout na conexão TCP SMTP.')));
  });

  try {
    await _smtpCmd(socket, null, [220], timeoutMs);
    const ehlo = await _smtpCmd(socket, `EHLO ${host}`, [250], timeoutMs);

    if (!secure && /STARTTLS/i.test(ehlo.text) && numPort !== 25) {
      await _smtpCmd(socket, 'STARTTLS', [220], timeoutMs);
      socket = await new Promise((resolve, reject) => {
        const tlsSock = tls.connect({ socket, host, rejectUnauthorized: true }, () => resolve(tlsSock));
        tlsSock.once('error', reject);
      });
      await _smtpCmd(socket, `EHLO ${host}`, [250], timeoutMs);
    }

    if (user && pass) {
      await _smtpCmd(socket, 'AUTH LOGIN', [334], timeoutMs);
      await _smtpCmd(socket, Buffer.from(String(user), 'utf8').toString('base64'), [334], timeoutMs);
      await _smtpCmd(socket, Buffer.from(String(pass), 'utf8').toString('base64'), [235], timeoutMs);
    }

    const fromClean = String(from).replace(/[\r\n<>]/g, '');
    const toClean = String(to).replace(/[\r\n<>]/g, '');
    await _smtpCmd(socket, `MAIL FROM:<${fromClean}>`, [250], timeoutMs);
    await _smtpCmd(socket, `RCPT TO:<${toClean}>`, [250, 251], timeoutMs);
    await _smtpCmd(socket, 'DATA', [354], timeoutMs);

    const subjClean = String(subject || '').replace(/[\r\n]+/g, ' ');
    const bodySafe = String(text || '').replace(/^\./gm, '..');
    const msg = [
      `From: ${fromClean}`,
      `To: ${toClean}`,
      `Subject: ${subjClean}`,
      'Content-Type: text/plain; charset=UTF-8',
      'MIME-Version: 1.0',
      '',
      bodySafe,
      '.'
    ].join('\r\n');

    await _smtpCmd(socket, msg, [250], timeoutMs);
    await _smtpCmd(socket, 'QUIT', [221, 250], timeoutMs).catch(() => {});
    return { ok: true, transport: 'smtp_nativo' };
  } finally {
    try { socket.end(); socket.destroy(); } catch (_) {}
  }
}

function createPasswordResetMailer({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return {
    async sendResetLink({ identifier, token, expiresAt }) {
      const baseUrl = String(env.APP_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
      const resetUrl = `${baseUrl}/?resetToken=${encodeURIComponent(token)}`;
      const subject = 'Recuperação de acesso — Pátio CRM';
      const text = [
        'Você solicitou a redefinição de senha no Pátio CRM.',
        '',
        `Link de recuperação: ${resetUrl}`,
        `Validade: ${expiresAt || '15 minutos'}`,
        '',
        'Se não foi você, ignore este e-mail.'
      ].join('\n');

      const provider = String(env.MAIL_PROVIDER || '').toLowerCase().trim();
      if (provider === 'resend' && env.MAIL_API_KEY) {
        const resp = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.MAIL_API_KEY}` },
          body: JSON.stringify({ from: env.MAIL_FROM, to: [identifier], subject, text }),
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
        });
        if (!resp.ok) throw new Error(`Resend HTTP ${resp.status}`);
        return { ok: true, transport: 'resend' };
      }

      if (env.MAIL_WEBHOOK_URL) {
        const resp = await fetchImpl(env.MAIL_WEBHOOK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(env.MAIL_API_KEY ? { Authorization: `Bearer ${env.MAIL_API_KEY}` } : {})
          },
          body: JSON.stringify({ from: env.MAIL_FROM || 'no-reply@patiocrm.local', to: identifier, subject, text, resetUrl, expiresAt }),
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
        });
        if (!resp.ok) throw new Error(`Mail webhook HTTP ${resp.status}`);
        return { ok: true, transport: 'mail_webhook' };
      }

      return enviarViaSmtpNativo({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT) || 587,
        secure: env.SMTP_SECURE === 'true' || Number(env.SMTP_PORT) === 465,
        user: env.SMTP_USER || '',
        pass: env.SMTP_PASS || '',
        from: env.MAIL_FROM,
        to: identifier,
        subject,
        text
      });
    }
  };
}

module.exports = {
  hasConfiguredMailTransport,
  enviarViaSmtpNativo,
  createPasswordResetMailer
};
