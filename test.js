const test = require('node:test');
const assert = require('node:assert');
const { LESSONS, TALK_READ } = require('./public/lessons.js');
const SCRIPT = require('./public/script.js');
const { learner, toneOf, normalize, buildQuiz, keysFor } = require('./public/quiz.js');
const { PIECES, edges, place, solved } = require('./public/puzzle.js');

const ALL = [...SCRIPT, ...LESSONS];

test('코스마다 9세션, 발음 음절 수와 성조 수가 일치', () => {
  assert.strictEqual(SCRIPT.length, 9);
  assert.strictEqual(LESSONS.length, 9);
  for (const lesson of ALL) {
    assert.ok(lesson.note && lesson.phrases.length >= 6, lesson.title);
    for (const [th, ko, tones] of lesson.phrases) {
      assert.strictEqual(ko.split('-').length, [...tones].length, `${lesson.title}: ${th}`);
      assert.match(tones, /^[평낮내높올]+$/, th);
    }
  }
  for (const lesson of LESSONS) {
    for (const [th, , answer, cue] of lesson.talk) {
      assert.ok(TALK_READ[th], `발음 없음: ${th}`);
      if (!lesson.amounts) assert.ok(lesson.phrases[answer] && cue, lesson.title);
    }
  }
});

test('성조 계산', () => {
  const known = { กา: '평', ขา: '올', มาก: '내', รัก: '높', ผัก: '낮', น้ำ: '높', ใหม่: '낮', ม้า: '높', หมา: '올', ค่า: '내', เอา: '평', นก: '높' };
  for (const [word, tone] of Object.entries(known)) assert.strictEqual(toneOf(word), tone, word);
});

test('생기초의 한 음절 예시는 적어 둔 성조가 규칙과 같다', () => {
  for (const lesson of SCRIPT) {
    for (const [th, ko, tones, , say] of lesson.phrases) {
      if (th.length === 1) assert.strictEqual(toneOf(th + 'อ'), tones[0], th); // 자음 카드는 이름 앞의 글자 소리만
      else if (!ko.includes('-')) assert.strictEqual(toneOf(say || th), tones, th);
    }
  }
});

test('생기초 예시는 그때까지 배운 자음만 쓴다 (8과부터는 모두 배운 뒤)', () => {
  const seen = new Set();
  for (const lesson of SCRIPT.slice(0, 7)) {
    for (const [th] of lesson.phrases) if (th.length === 1) seen.add(th);
    for (const [th] of lesson.phrases) for (const ch of th.match(/[ก-ฮ]/g) || []) assert.ok(seen.has(ch), `${lesson.title}: ${th}`);
  }
});

test('퀴즈 10문제, 뒤 3개는 쓰기, 정답은 보기 중 하나뿐', () => {
  for (const lesson of ALL) {
    const quiz = buildQuiz(lesson);
    assert.strictEqual(quiz.length, 10, lesson.title);
    assert.deepStrictEqual(quiz.map((q) => q.type === 'write'), [...Array(7).fill(false), true, true, true]);
    for (const q of quiz.slice(0, 7)) {
      assert.strictEqual(q.options.length, q.type === 'tone' ? 5 : 4, `${lesson.title} ${q.type}`);
      assert.strictEqual(new Set(q.options).size, q.options.length);
      assert.strictEqual(q.options.filter((o) => o === q.answer).length, 1);
      if (q.type !== 'tone' && q.type !== 'amount') {
        const [, ko, tones, mean] = lesson.phrases[q.answer];
        for (const o of q.options.filter((x) => x !== q.answer)) {
          const p = lesson.phrases[o];
          assert.ok(p[3] !== mean && !(p[1] === ko && p[2] === tones), `${lesson.title}: ${p[0]}`);
        }
      }
    }
    for (const q of quiz.slice(7)) {
      const keys = keysFor(lesson, q.answer);
      assert.ok([...q.answer].every((ch) => keys.includes(ch)), q.answer);
    }
  }
});

test('퀴즈의 고르기 문제는 같은 문장을 두 번 묻지 않는다', () => {
  for (const lesson of ALL) {
    const asked = buildQuiz(lesson).slice(0, 7).filter((q) => q.k !== undefined).map((q) => q.k);
    assert.strictEqual(new Set(asked).size, asked.length, lesson.title);
  }
});

test('답 비교는 입력 순서 차이를 봐준다', () => {
  assert.strictEqual(normalize('เเพง'), 'แพง');
  assert.strictEqual(normalize(' หน่ึง '), 'หนึ่ง');
  assert.strictEqual(normalize('นำ้'), 'น้ำ');
});

test('여성 말투: 질문은 คะ, 평서문은 ค่ะ', () => {
  for (const phrase of LESSONS.flatMap((l) => l.phrases)) {
    const [th, ko, tones, mean] = learner(phrase, 'f');
    assert.ok(!th.includes('ครับ') && !ko.includes('크랍'), th);
    if (!phrase[0].endsWith('ครับ')) continue;
    assert.ok(th.endsWith(mean.endsWith('?') ? 'คะ' : 'ค่ะ'), th);
    assert.strictEqual(tones.slice(-1), toneOf(mean.endsWith('?') ? 'คะ' : 'ค่ะ'), th);
    assert.ok(ko.endsWith('카'));
    assert.deepStrictEqual(learner(phrase, 'm'), phrase);
  }
});

test('녹음 목록과 파일이 맞는다 (목록에 없는 글은 기기 음성으로 읽는다)', async () => {
  const VOICE = require('./public/voice.js');
  const { texts, fileOf } = await import('./voice.mjs');
  const spoken = new Set(texts());
  for (const [text, file] of Object.entries(VOICE)) {
    assert.ok(spoken.has(text), text);
    assert.strictEqual(file, fileOf(text), text);
    assert.ok(require('node:fs').existsSync(`${__dirname}/public/audio/${file}.mp3`), text);
  }
});

test('세션마다 서로 다른 조각 4개, 모두 모으면 36개', () => {
  assert.ok(PIECES.every((four) => four.length === 4));
  assert.deepStrictEqual(PIECES.flat().sort((a, b) => a - b), [...Array(36).keys()]);
});

test('맞닿는 조각의 경계는 볼록과 오목이 짝, 모양은 36개 모두 다름', () => {
  for (let id = 0; id < 36; id++) {
    if (id % 6 < 5) assert.strictEqual(edges(id)[1], -edges(id + 1)[3]);
    if (id < 30) assert.strictEqual(edges(id)[2], -edges(id + 6)[0]);
  }
  assert.strictEqual(new Set([...Array(36).keys()].map((i) => edges(i).join())).size, 36);
});

test('틀린 자리에도 꽂히고, 옮기면 자리를 바꾼다', () => {
  const empty = Array(9).fill(null);
  const a = place(empty, 0, 4);
  assert.strictEqual(a[4], 0);
  const b = place(place(a, 1, 0), 0, 0);
  assert.deepStrictEqual([b[0], b[4]], [0, 1]);
  assert.strictEqual(place(a, 2, 4)[4], 2);
  assert.ok(!place(a, 2, 4).includes(0));
  assert.ok(solved([...Array(9).keys()]));
  assert.ok(!solved(b));
});
test('음성 자르기: 긴 쉼에서만 자르고, 헷갈리면 멈춘다', async () => {
  const { split } = await import('./voice.mjs');
  // [소리 ms, 쉼 ms, 소리 ms ...]
  const sound = (...ms) => Int16Array.from(ms.flatMap((n, i) => Array.from({ length: n * 24 }, (_, k) => (i % 2 ? 0 : 8000 * Math.sin(k / 10)))));
  const lengths = split(sound(500, 200, 400, 1000, 300, 900, 600), 3).map((part) => Math.round(part.length / 24));
  assert.deepStrictEqual(lengths, [1600, 1250, 1050]);
  assert.throws(() => split(sound(500, 900, 400, 850, 300), 2)); // 쉼 둘이 비슷하다
  assert.throws(() => split(sound(500, 1000, 400), 3)); // 글이 하나 모자란다
  assert.strictEqual(split(sound(500), 1).length, 1);
});

test('틀린 문제는 다음 날부터 나오고, 맞히면 빠지고, 또 틀리면 하루 더 미뤄진다', () => {
  const { dayOf, emptyMemo, isMemo, mark, dueMissed, examIn } = require('./public/remind.js');
  assert.strictEqual(dayOf(new Date(2026, 11, 25, 0, 5)) - dayOf(new Date(2026, 11, 24, 23, 55)), 1);
  let memo = mark(mark(emptyMemo(), 'talk-0-2', false, 10), 'basic-3-9', false, 9);
  assert.ok(isMemo(memo) && !isMemo({ missed: { x: 1 }, exam: null }));
  assert.deepStrictEqual(dueMissed(memo, 10), ['basic-3-9']);
  assert.deepStrictEqual(dueMissed(memo, 11), ['basic-3-9', 'talk-0-2']);
  memo = mark(mark(memo, 'basic-3-9', true, 11), 'talk-0-2', false, 11);
  assert.deepStrictEqual([dueMissed(memo, 11), dueMissed(memo, 12)], [[], ['talk-0-2']]);
  assert.deepStrictEqual([null, 10, 9, 5].map((exam) => examIn({ ...memo, exam }, 11)), [0, 1, 0, 0]);
});

test('받아쓰기: 소리가 같은 말은 빼고, 답을 자판으로 모두 쓸 수 있다', () => {
  const { dictatable } = require('./public/remind.js');
  assert.deepStrictEqual(dictatable([['ข้า', '카아', '내'], ['ค่า', '카아', '내'], ['มา', '마아', '평']]).map((c) => c[0]), ['มา']);
  for (const gender of ['m', 'f']) for (const lesson of ALL) {
    const cards = dictatable(lesson.phrases.map((p) => learner(p, gender)));
    assert.ok(cards.length >= 3, lesson.title);
    for (const [th] of cards) assert.ok([...normalize(th)].every((ch) => keysFor(lesson, th).includes(ch)), th);
  }
});

test('캘린더 알림은 다음 날 저녁 8시, 월말도 넘어간다', () => {
  const { reminder } = require('./public/remind.js');
  const ics = reminder('https://example.com/', new Date(2026, 11, 31, 22, 0));
  assert.match(ics, /DTSTART:20270101T200000\r\n/);
  assert.match(ics, /TRIGGER:PT0M/);
  assert.ok(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
});

test('9조각이던 때의 저장도 36조각으로 이어진다', () => {
  const { emptyState, isState, upgrade } = require('./public/sync.js');
  const old = emptyState();
  old.talk = { done: [0, 1], board: [0, null, null, null, null, 4, null, null, null], at: {} }; // 0은 제자리, 4는 5번 자리
  old.basic.board = [...Array(9).keys()]; // 완성한 판
  const now = upgrade(old);
  assert.ok(isState(now));
  assert.ok(solved(now.basic.board));
  assert.deepStrictEqual(now.talk.done, [0, 1]);
  assert.deepStrictEqual([0, 1, 6, 7].map((slot) => now.talk.board[slot]), [0, 1, 6, 7]);
  assert.deepStrictEqual([16, 17, 22, 23].map((slot) => now.talk.board[slot]), [14, 15, 20, 21]);
  assert.deepStrictEqual(upgrade(now), now);
});
