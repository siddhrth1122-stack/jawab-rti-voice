// Jawab HTTP server: static files plus four stateless API routes (architecture §9). No storage (D-10).

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readConfig } from './config.js';
import { transcribe } from './wispr.js';
import { sarvamTranscribe, sarvamSpeak, sttConfigured } from './sarvam.js';
import { handleLlm } from './llm.js';
import { buildIcs } from './ics.js';
import { rowById } from '../public/engine/authorities.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};
const JSON_TYPE = 'application/json; charset=utf-8';
const TRANSCRIBE_LIMIT = 4 * 1024 * 1024;
const LLM_LIMIT = 16 * 1024;
const API_METHODS = {
  '/api/config': 'GET',
  '/api/transcribe': 'POST',
  '/api/llm': 'POST',
  '/api/speak': 'POST',
  '/api/reminder.ics': 'GET',
};

// Only these names are served, and only from public/ (no traversal).
function staticName(pathname) {
  if (pathname === '/') return 'index.html';
  if (pathname === '/styles.css' || pathname === '/app.js') return pathname.slice(1);
  if (/^\/engine\/[a-z]+\.js$/.test(pathname)) return pathname.slice(1);
  return null;
}

function readBody(req, limit) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    let tooLarge = Number(req.headers['content-length']) > limit;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) tooLarge = true;
      if (!tooLarge) chunks.push(c);
    });
    req.on('end', () => resolve({ tooLarge, buf: tooLarge ? null : Buffer.concat(chunks) }));
    req.on('error', () => resolve({ tooLarge: false, buf: null }));
  });
}

function send(res, status, body, type, headers = {}) {
  res.writeHead(status, { 'content-type': type, ...headers });
  res.end(body);
}

const sendJson = (res, status, obj) => send(res, status, JSON.stringify(obj), JSON_TYPE);

async function route(req, res, config, apiPath) {
  let pathname;
  try {
    pathname = apiPath || new URL(req.url, 'http://localhost').pathname;
  } catch {
    pathname = '';
  }
  res.locals = { pathname, extra: '' };

  if (API_METHODS[pathname]) {
    if (req.method !== API_METHODS[pathname]) return sendJson(res, 405, { error: 'method_not_allowed' });
    if (pathname === '/api/config') {
      const stt = sttConfigured(config);
      return sendJson(res, 200, { wispr: Boolean(config.wisprKey), llm: Boolean(config.anthropicKey), stt, tts: stt });
    }
    if (pathname === '/api/reminder.ics') {
      const q = new URL(req.url, 'http://localhost').searchParams;
      const dep = q.get('department');
      const row = q.get('case') === 'info' // D-67 Q-12: "RTI: {department as said}"
        ? (dep && dep.trim() && [...dep].length <= 100 ? { public_authority: dep, ministry_department: '' } : null)
        : rowById(q.get('case'));
      if (!row) return sendJson(res, 400, { error: 'unknown_case' });
      return send(res, 200, buildIcs(row), 'text/calendar; charset=utf-8', {
        'content-disposition': 'attachment; filename="jawab-rti-reminder.ics"',
      });
    }
    if (pathname === '/api/transcribe') {
      const { tooLarge, buf } = await readBody(req, TRANSCRIBE_LIMIT);
      if (tooLarge) return sendJson(res, 413, { error: 'too_large' });
      const r = sttConfigured(config) // D-64: Sarvam when configured, else Wispr Flow
        ? await sarvamTranscribe(buf || Buffer.alloc(0), new URL(req.url, 'http://localhost').searchParams.get('lang'), config)
        : await transcribe(buf || Buffer.alloc(0), config);
      res.locals.extra = r.log;
      return sendJson(res, r.status, r.body);
    }
    const { tooLarge, buf } = await readBody(req, LLM_LIMIT);
    if (tooLarge) return sendJson(res, 413, { error: 'too_large' });
    let body;
    try {
      body = JSON.parse(buf.toString('utf8'));
    } catch {
      body = undefined;
    }
    if (pathname === '/api/speak') { // D-66
      const r = await sarvamSpeak(body, config);
      res.locals.extra = r.log;
      if (Buffer.isBuffer(r.body)) return send(res, r.status, r.body, r.type, { 'cache-control': 'no-store' });
      return sendJson(res, r.status, r.body);
    }
    const r = await handleLlm(body, config);
    res.locals.extra = r.log;
    return sendJson(res, r.status, r.body);
  }

  const name = staticName(pathname);
  if (!name) return sendJson(res, 404, { error: 'not_found' });
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'method_not_allowed' });
  const file = path.join(PUBLIC_DIR, name);
  if (!file.startsWith(PUBLIC_DIR)) return sendJson(res, 404, { error: 'not_found' });
  try {
    const data = await readFile(file);
    return send(res, 200, data, TYPES[path.extname(file)]);
  } catch {
    return sendJson(res, 404, { error: 'not_found' });
  }
}

// log receives one line per request: method, path (no query), status, duration, outcome. Never bodies.
// The one request handler, used by createServer and by the Vercel functions in api/ (architecture §19.10).
// apiPath, when given, is used instead of the pathname of req.url, so a rewrite cannot change the routing.
export function handleRequest(req, res, config, log = console.log, apiPath = null) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number((process.hrtime.bigint() - start) / 1000000n);
    const { pathname = '', extra = '' } = res.locals || {};
    log(`${req.method} ${pathname} ${res.statusCode} ${ms}ms${extra ? ` ${extra}` : ''}`);
  });
  return route(req, res, config, apiPath).catch((err) => {
    res.locals.extra = `err=${err && err.name ? err.name : 'Error'}`;
    if (!res.headersSent) sendJson(res, 500, { error: 'internal' });
    else res.end();
  });
}

export function createServer(config = readConfig(), log = console.log) {
  return http.createServer((req, res) => { handleRequest(req, res, config, log); });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = readConfig();
  const server = createServer(config);
  server.listen(config.port, '0.0.0.0', () => console.log(`Jawab listening on port ${config.port}`));
  const stop = () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
