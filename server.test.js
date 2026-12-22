const test = require('node:test');
const assert = require('node:assert');
const { emptyState, isState, mergeState } = require('./public/sync.js');
const { start } = require('./serve.js');

test('합치기: 끝낸 세션은 모두 남고, 더 많이 끼운 보드를 쓴다', () => {
  const local = emptyState();
  const remote = emptyState();
  local.basic.done = [0, 1];
  local.basic.at = { 2: { step: 0, n: 1 } };
  remote.gender = 'f';
  remote.basic.done = [2];
  remote.basic.board[4] = 2;
  const merged = mergeState(local, remote);
  assert.deepStrictEqual(merged.basic.done.sort(), [0, 1, 2]);
  assert.strictEqual(merged.basic.board[4], 2);
  assert.deepStrictEqual(merged.basic.at, {});
  assert.strictEqual(merged.gender, 'f');
  assert.ok(isState(merged));
  assert.ok(!isState({ ...merged, gender: 'x' }));
});

test('가입, 저장, 다른 기기 로그인, 로그아웃', async (t) => {
  const server = await start(0, ':memory:');
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body, cookie = '', origin = base) => {
    const res = await fetch(base + path, { method, headers: { origin, cookie }, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    return { status: res.status, data: res.headers.get('content-type')?.includes('json') ? await res.json() : null, cookie: set?.split(';')[0], set };
  };
  const me = { name: '연습계정', password: 'test-pass-1234' };

  assert.strictEqual((await call('POST', '/api/signup', me, '', 'http://evil.test')).status, 403);
  assert.strictEqual((await call('POST', '/api/signup', { name: '가', password: '1' })).status, 400);
  const signed = await call('POST', '/api/signup', me);
  assert.strictEqual(signed.status, 200);
  assert.match(signed.set, /HttpOnly; SameSite=Lax/);
  assert.strictEqual((await call('POST', '/api/signup', me)).status, 409);

  const state = emptyState();
  state.basic.done = [0];
  assert.strictEqual((await call('PUT', '/api/progress', { name: me.name, state }, signed.cookie)).status, 200);
  assert.strictEqual((await call('PUT', '/api/progress', { name: '남', state }, signed.cookie)).status, 401);
  assert.strictEqual((await call('PUT', '/api/progress', { name: me.name, state: {} }, signed.cookie)).status, 400);
  // 오래된 화면이 빈 진도를 보내도 끝낸 세션은 남는다
  await call('PUT', '/api/progress', { name: me.name, state: emptyState() }, signed.cookie);

  const phone = await call('POST', '/api/login', me);
  assert.deepStrictEqual(phone.data.state.basic.done, [0]);
  await call('POST', '/api/logout', {}, phone.cookie);
  assert.strictEqual((await call('GET', '/api/progress', null, phone.cookie)).status, 401);
  assert.strictEqual((await call('GET', '/api/progress', null, signed.cookie)).status, 200);

  for (let i = 0; i < 5; i++) assert.strictEqual((await call('POST', '/api/login', { ...me, password: 'wrong-pass' })).status, 401);
  assert.strictEqual((await call('POST', '/api/login', me)).status, 429);

  for (const path of ['/worker.mjs', '/schema.sql', '/..%2Fworker.mjs', '/..%2F.git%2Fconfig']) {
    assert.strictEqual((await fetch(base + path)).status, 404, path);
  }
});
