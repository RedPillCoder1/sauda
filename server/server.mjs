// Serves the built app and, when GROQ_API_KEY is set, the two live-mode endpoints.
// Without a key it is a plain static server and the app runs in demo mode.
// No dependencies: Node 22's http and fetch are enough.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brokerSystemPrompt, clean, rewriteSystemPrompt, sameNumbers } from './prompts.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const ROOT = fileURLToPath(new URL('../dist/', import.meta.url));
const API_KEY = process.env.GROQ_API_KEY?.trim() ?? '';
const MODEL = process.env.SAUDA_LIVE_MODEL?.trim() || 'openai/gpt-oss-120b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_TEXT_CHARS = 400;
const REQUESTS_PER_MINUTE = 60;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

// A small per-address limit, so an exposed server can't be used to run up the key's bill.
const recent = new Map();
function allowed(address) {
  const now = Date.now();
  if (recent.size > 5000) {
    for (const [key, times] of recent) if (times.every((t) => now - t >= 60000)) recent.delete(key);
  }
  const times = (recent.get(address) ?? []).filter((t) => now - t < 60000);
  if (times.length >= REQUESTS_PER_MINUTE) return false;
  times.push(now);
  recent.set(address, times);
  return true;
}

// Sent with every response. The microphone is allowed for this page only.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
};

class TooLarge extends Error {}

function send(res, status, body) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new TooLarge('too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** One structured-output call to Groq. Returns the parsed JSON object, or throws. */
async function complete(system, user, schemaName, schema) {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      // Low effort measured best for this job: faster, and more accurate on Marathi numbers than medium.
      reasoning_effort: 'low',
      include_reasoning: false,
      response_format: { type: 'json_schema', json_schema: { name: schemaName, strict: true, schema } },
    }),
  });
  if (!response.ok) throw new Error(`upstream ${response.status}`);
  const data = await response.json();
  return JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
}

const REWRITE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['line'],
  properties: { line: { type: 'string' } },
};

const BROKER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['lines'],
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'speak', 'show', 'en'],
        properties: {
          id: { type: 'string' },
          speak: { type: 'string' },
          show: { type: 'string' },
          en: { type: 'string' },
        },
      },
    },
  },
};

/** POST /api/live/rewrite { text } -> { line }: the owner's words in parser-friendly Hinglish. */
async function rewrite(body) {
  const text = String(body.text ?? '').slice(0, MAX_TEXT_CHARS);
  if (!text.trim()) return { line: '' };
  const result = await complete(rewriteSystemPrompt(), text, 'rewrite', REWRITE_SCHEMA);
  return { line: clean(result.line ?? '').slice(0, MAX_TEXT_CHARS) };
}

/**
 * POST /api/live/broker-lines { lines: [{ id, style, show, en }] } -> { lines: [{ id, speak, show, en }] }
 * Only lines that keep every number of the original come back; the app keeps the script for the rest.
 */
async function brokerLines(body) {
  const asked = (Array.isArray(body.lines) ? body.lines : []).slice(0, 40).map((l) => ({
    id: String(l.id ?? ''),
    style: String(l.style ?? ''),
    show: String(l.show ?? '').slice(0, MAX_TEXT_CHARS),
    en: String(l.en ?? '').slice(0, MAX_TEXT_CHARS),
  }));
  if (asked.length === 0) return { lines: [] };
  const result = await complete(brokerSystemPrompt(), JSON.stringify(asked), 'broker_lines', BROKER_SCHEMA);
  const byId = new Map(asked.map((l) => [l.id, l]));
  const lines = (result.lines ?? [])
    .map((l) => ({ id: String(l.id), speak: clean(l.speak), show: clean(l.show), en: clean(l.en) }))
    .filter((l) => {
      const original = byId.get(l.id);
      return original && l.show && l.en && l.speak && sameNumbers(original.show, l.show);
    });
  return { lines };
}

const routes = { '/api/live/rewrite': rewrite, '/api/live/broker-lines': brokerLines };

async function handleApi(req, res, path) {
  if (path === '/api/live' && req.method === 'GET') {
    send(res, 200, { available: API_KEY !== '' });
    return;
  }
  const handler = routes[path];
  if (!handler || req.method !== 'POST') return send(res, 404, { error: 'not found' });
  if (!API_KEY) return send(res, 503, { error: 'key not set' });
  if (!allowed(req.socket.remoteAddress ?? '')) return send(res, 429, { error: 'too many requests' });
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    return send(res, error instanceof TooLarge ? 413 : 400, { error: error instanceof TooLarge ? 'too large' : 'bad request' });
  }
  try {
    send(res, 200, await handler(body));
  } catch (error) {
    // The app falls back to demo behaviour on any failure, so a short reason is enough.
    send(res, 502, { error: error instanceof Error ? error.message : 'failed' });
  }
}

/** Maps a URL path to a file inside dist, or null if it would leave dist or can't be decoded. */
function resolveInRoot(path) {
  try {
    const file = normalize(join(ROOT, decodeURIComponent(path)));
    return file.startsWith(ROOT) || file === ROOT.slice(0, -1) ? file : null;
  } catch {
    return null;
  }
}

async function serveFile(res, path) {
  let file = resolveInRoot(path) ?? join(ROOT, 'index.html');
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
  } catch {
    file = join(ROOT, 'index.html'); // unknown paths load the app
  }
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  const cache = file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': type, 'Cache-Control': cache });
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res);
}

createServer((req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path.startsWith('/api/')) void handleApi(req, res, path);
  else void serveFile(res, path);
}).listen(PORT, () => {
  console.log(`Sauda on http://localhost:${PORT} (${API_KEY ? `live mode available, ${MODEL}` : 'demo mode, no key set'})`);
});
