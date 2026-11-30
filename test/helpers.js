// Test helpers: start the app on a free port, local stubs for Wispr Flow and Anthropic, WAV builder.
import http from 'node:http';
import { createServer } from '../server/index.js';
import { readConfig } from '../server/config.js';

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
}

function closer(server) {
  return () => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });
}

export async function startApp(env = {}, overrides = {}) {
  const logs = [];
  const server = createServer({ ...readConfig(env), ...overrides }, (line) => logs.push(line));
  await listen(server);
  return { base: `http://127.0.0.1:${server.address().port}`, logs, close: closer(server) };
}

// handler(reqInfo) -> { status, body } (body is an object sent as JSON) or a Promise of it.
export async function startStub(handler) {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const info = { method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(chunks).toString('utf8'), raw: Buffer.concat(chunks) };
    requests.push(info);
    const out = await handler(info);
    res.writeHead(out.status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(out.body));
  });
  await listen(server);
  return { url: `http://127.0.0.1:${server.address().port}`, requests, close: closer(server) };
}

// A port with nothing listening on it.
export async function closedPort() {
  const server = http.createServer();
  await listen(server);
  const { port } = server.address();
  await new Promise((r) => server.close(r));
  return port;
}

export function makeWav({ rate = 16000, channels = 1, bits = 16, samples = 1600 } = {}) {
  const dataLen = samples * channels * (bits / 8);
  const b = Buffer.alloc(44 + dataLen);
  b.write('RIFF', 0, 'ascii');
  b.writeUInt32LE(36 + dataLen, 4);
  b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii');
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * channels * (bits / 8), 28);
  b.writeUInt16LE(channels * (bits / 8), 32);
  b.writeUInt16LE(bits, 34);
  b.write('data', 36, 'ascii');
  b.writeUInt32LE(dataLen, 40);
  return b;
}

// The same call the browser makes (public/app.js callLlm), without the browser.
export function llmAdapter(base) {
  return async (task, transcript, context) => {
    const r = await fetch(`${base}/api/llm`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task, transcript, context }),
    });
    if (!r.ok) throw new Error('llm_failed');
    return r.json();
  };
}

// Extracts the transcript the server put in the Claude user message.
export function transcriptOf(anthropicRequestBody) {
  const msg = JSON.parse(anthropicRequestBody).messages[0].content;
  return msg.split('<transcript>\n')[1].split('\n</transcript>')[0];
}

export const toolUse = (name, input) => ({ status: 200, body: { content: [{ type: 'tool_use', id: 'tu_1', name, input }] } });
