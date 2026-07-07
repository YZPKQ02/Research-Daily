import net from 'node:net';
import tls from 'node:tls';

export async function sendEmail({ smtp, from, to, subject, html, text }) {
  const client = new SmtpClient(smtp);
  await client.connect();
  try {
    await client.ehlo();
    if (!smtp.secure && smtp.port !== 465) await client.startTls();
    await client.auth();
    await client.mail(from);
    for (const recipient of to) await client.rcpt(recipient);
    await client.data(buildMessage({ from, to, subject, html, text }));
    await client.quit();
  } finally {
    client.close();
  }
}

function buildMessage({ from, to, subject, html, text }) {
  const boundary = `research-daily-${Date.now()}`;
  return [
    `From: ${from}`,
    `To: ${to.join(', ')}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    text,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    html,
    '',
    `--${boundary}--`,
    ''
  ].join('\r\n');
}

function encodeHeader(value) {
  return `=?UTF-8?B?${Buffer.from(value).toString('base64')}?=`;
}

class SmtpClient {
  constructor(smtp) {
    this.smtp = smtp;
    this.socket = null;
    this.buffer = '';
  }

  async connect() {
    this.socket = this.smtp.secure
      ? tls.connect(this.smtp.port, this.smtp.host, { servername: this.smtp.host })
      : net.connect(this.smtp.port, this.smtp.host);
    this.socket.setEncoding('utf8');
    this.socket.on('data', (chunk) => {
      this.buffer += chunk;
    });
    await once(this.socket, 'connect');
    await this.expect(220);
  }

  async ehlo() {
    await this.command(`EHLO ${this.smtp.localName || 'localhost'}`, 250);
  }

  async startTls() {
    await this.command('STARTTLS', 220);
    this.socket = tls.connect({ socket: this.socket, servername: this.smtp.host });
    this.socket.setEncoding('utf8');
    this.buffer = '';
    this.socket.on('data', (chunk) => {
      this.buffer += chunk;
    });
    await this.ehlo();
  }

  async auth() {
    await this.command('AUTH LOGIN', 334);
    await this.command(Buffer.from(this.smtp.user).toString('base64'), 334);
    await this.command(Buffer.from(this.smtp.pass).toString('base64'), 235);
  }

  async mail(from) {
    await this.command(`MAIL FROM:<${addressOnly(from)}>`, 250);
  }

  async rcpt(to) {
    await this.command(`RCPT TO:<${addressOnly(to)}>`, 250);
  }

  async data(message) {
    await this.command('DATA', 354);
    await this.command(`${message.replace(/\r?\n\./g, '\r\n..')}\r\n.`, 250);
  }

  async quit() {
    await this.command('QUIT', 221);
  }

  close() {
    this.socket?.destroy();
  }

  async command(line, expected) {
    this.socket.write(`${line}\r\n`);
    await this.expect(expected);
  }

  async expect(code) {
    while (!hasCompleteResponse(this.buffer)) {
      await once(this.socket, 'data');
    }
    const response = this.buffer;
    this.buffer = '';
    const actual = Number(response.slice(0, 3));
    if (actual !== code) throw new Error(`SMTP expected ${code}, got: ${response.trim()}`);
    return response;
  }
}

function hasCompleteResponse(response) {
  const lines = response.split(/\r?\n/).filter(Boolean);
  return lines.length > 0 && /^\d{3} /.test(lines.at(-1));
}

function once(emitter, event) {
  return new Promise((resolve, reject) => {
    emitter.once(event, resolve);
    emitter.once('error', reject);
  });
}

function addressOnly(value) {
  return value.match(/<([^>]+)>/)?.[1] || value;
}
