// 로그인과 진도 저장 API. Cloudflare Workers + D1. 로컬에서는 serve.js가 같은 코드를 돌린다
import sync from './public/sync.js';

const { isState } = sync;
const DAY = 86400_000;
const SESSION_DAYS = 90;
const ITERATIONS = 100_000; // Workers의 PBKDF2에서 흔히 쓰는 값

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const utf8 = (text) => new TextEncoder().encode(text);
const sha256 = async (text) => hex(await crypto.subtle.digest('SHA-256', utf8(text)));
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', utf8(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8(salt), iterations: ITERATIONS }, key, 256));
}

const reply = (status, body, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
const fail = (status, error) => reply(status, { error });
const cookie = (url, token, maxAge) => `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${url.protocol === 'https:' ? '; Secure' : ''}`;
const tokenOf = (request) => /(?:^|;\s*)session=([0-9a-f]{64})/.exec(request.headers.get('cookie') || '')?.[1];

async function startSession(db, url, name) {
  const token = random();
  await db.prepare('INSERT INTO sessions (token, name, expires) VALUES (?, ?, ?)')
    .bind(await sha256(token), name, Date.now() + SESSION_DAYS * DAY).run();
  return { 'set-cookie': cookie(url, token, SESSION_DAYS * 86400) };
}

async function api(request, env) {
  const url = new URL(request.url);
  const db = env.DB;
  const route = `${request.method} ${url.pathname}`;
  let body = {};
  if (request.method !== 'GET') {
    // 다른 사이트에서 보낸 요청은 받지 않는다
    if (request.headers.get('origin') !== url.origin) return fail(403, '허용되지 않은 요청이에요.');
    const text = await request.text();
    if (text.length > 20_000) return fail(413, '보낸 내용이 너무 커요.');
    try { body = JSON.parse(text || '{}') || {}; } catch { return fail(400, '요청을 읽지 못했어요.'); }
  }

  if (route === 'POST /api/signup' || route === 'POST /api/login') {
    const name = typeof body.name === 'string' ? body.name.trim().normalize('NFC') : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[가-힣A-Za-z0-9_]{2,20}$/.test(name)) return fail(400, '아이디는 한글, 영문, 숫자, _ 로 2~20자예요.');
    if (password.length < 8 || password.length > 64) return fail(400, '비밀번호는 8~64자예요.');
    const user = await db.prepare('SELECT * FROM users WHERE name = ?').bind(name).first();

    if (route === 'POST /api/signup') {
      // ponytail: 가입 횟수 제한 없음. 공개 서비스로 키우면 Cloudflare rate limiting 추가
      if (user) return fail(409, '이미 쓰는 아이디예요. 다른 아이디를 골라 주세요.');
      const salt = random();
      await db.prepare('INSERT INTO users (name, salt, hash) VALUES (?, ?, ?)').bind(name, salt, await hashPassword(password, salt)).run();
      return reply(200, { name, state: null }, await startSession(db, url, name));
    }

    if (user && user.locked_until > Date.now()) return fail(429, '여러 번 틀렸어요. 5분 뒤에 다시 해 주세요.');
    const hash = await hashPassword(password, user ? user.salt : 'no-user'); // 없는 아이디도 같은 시간이 걸리게
    if (!user || hash !== user.hash) {
      if (user) {
        const fails = user.fails + 1;
        await db.prepare('UPDATE users SET fails = ?, locked_until = ? WHERE name = ?')
          .bind(fails % 5, fails >= 5 ? Date.now() + 5 * 60_000 : 0, name).run();
      }
      return fail(401, '아이디나 비밀번호가 맞지 않아요.');
    }
    await db.prepare('UPDATE users SET fails = 0, locked_until = 0 WHERE name = ?').bind(name).run();
    await db.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
    return reply(200, { name, state: user.state ? JSON.parse(user.state) : null }, await startSession(db, url, name));
  }

  const token = tokenOf(request);
  const hashed = token && await sha256(token);
  if (route === 'POST /api/logout') {
    if (hashed) await db.prepare('DELETE FROM sessions WHERE token = ?').bind(hashed).run();
    return reply(200, {}, { 'set-cookie': cookie(url, '', 0) });
  }

  const me = hashed && await db.prepare('SELECT u.name, u.state FROM sessions s JOIN users u ON u.name = s.name WHERE s.token = ? AND s.expires > ?')
    .bind(hashed, Date.now()).first();
  if (!me) return fail(401, '다시 로그인해 주세요.');
  const saved = me.state ? JSON.parse(me.state) : null;

  if (route === 'GET /api/progress') return reply(200, { name: me.name, state: saved });
  if (route === 'PUT /api/progress') {
    // 다른 사람으로 바뀐 쿠키로 이전 사람의 진도를 덮어쓰지 않게
    if (body.name !== me.name) return fail(401, '다시 로그인해 주세요.');
    const next = body.state;
    if (!isState(next)) return fail(400, '진도 형식이 맞지 않아요.');
    // 끝낸 세션은 지우지 않는다. ponytail: 보드와 하던 위치는 나중에 저장한 기기가 이긴다
    if (saved) for (const id of ['basic', 'talk']) next[id].done = [...new Set([...saved[id].done, ...next[id].done])];
    await db.prepare('UPDATE users SET state = ? WHERE name = ?').bind(JSON.stringify(next), me.name).run();
    return reply(200, {});
  }
  return fail(404, '없는 주소예요.');
}

export default {
  fetch(request, env) {
    return new URL(request.url).pathname.startsWith('/api/') ? api(request, env) : env.ASSETS.fetch(request);
  },
};
