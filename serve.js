// 로컬 실행: node serve.js [포트]. worker.mjs를 Node에서 돌리고 D1 자리에 SQLite를 끼운다
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

// worker.mjs가 쓰는 만큼의 D1
function d1(file) {
  const db = new DatabaseSync(file);
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  return {
    prepare: (sql) => ({
      bind: (...args) => ({
        first: async () => db.prepare(sql).get(...args) ?? null,
        run: async () => db.prepare(sql).run(...args),
      }),
    }),
  };
}

const assets = {
  async fetch(request) {
    const name = decodeURIComponent(new URL(request.url).pathname);
    const file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
    if (!file.startsWith(PUBLIC + path.sep) || !TYPES[path.extname(file)]) return new Response('Not found', { status: 404 });
    try {
      return new Response(await fs.promises.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)], 'cache-control': 'no-cache' } });
    } catch { return new Response('Not found', { status: 404 }); }
  },
};

async function start(port = 8765, file = path.join(__dirname, 'data', 'local.db')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const worker = (await import('./worker.mjs')).default;
  const env = { DB: d1(file), ASSETS: assets };
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        if ((size += chunk.length) > 100_000) return res.writeHead(413).end();
        chunks.push(chunk);
      }
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: hasBody ? Buffer.concat(chunks) : undefined });
      const response = await worker.fetch(request, env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      res.writeHead(500).end();
    }
  });
  await new Promise((done) => server.listen(port, '127.0.0.1', done));
  return server;
}

module.exports = { start };
if (require.main === module) start(Number(process.argv[2]) || 8765).then(() => console.log('http://localhost:' + (process.argv[2] || 8765)));
