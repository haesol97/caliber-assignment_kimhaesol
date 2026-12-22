const test = require('node:test');
const assert = require('node:assert');
const { LESSONS, TALK_READ } = require('./lessons.js');
const { PIECE, edges, place, solved } = require('./puzzle.js');

test('세션 9개, 발음 음절 수와 성조 수가 일치', () => {
  assert.strictEqual(LESSONS.length, 9);
  for (const lesson of LESSONS) {
    for (const [th, ko, tones] of lesson.phrases) {
      assert.strictEqual(ko.split('-').length, [...tones].length, `${lesson.title}: ${th}`);
      assert.match(tones, /^[평낮내높올]+$/, th);
    }
    assert.strictEqual(new Set(lesson.phrases.map((p) => p[3])).size, lesson.phrases.length);
    assert.ok(lesson.note, lesson.title);
    for (const [th, , answer, cue] of lesson.talk) {
      assert.ok(TALK_READ[th], `발음 없음: ${th}`);
      if (lesson.amounts) assert.ok(lesson.amounts.includes(answer), answer);
      else assert.ok(lesson.phrases[answer] && cue, lesson.title);
    }
  }
});

test('맞닿는 조각의 경계는 볼록과 오목이 짝, 모양은 9개 모두 다름', () => {
  for (let id = 0; id < 9; id++) {
    if (id % 3 < 2) assert.strictEqual(edges(id)[1], -edges(id + 1)[3]);
    if (id < 6) assert.strictEqual(edges(id)[2], -edges(id + 3)[0]);
  }
  assert.strictEqual(new Set([...Array(9).keys()].map((i) => edges(i).join())).size, 9);
});

test('세션마다 서로 다른 조각 하나', () => {
  assert.deepStrictEqual([...PIECE].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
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
