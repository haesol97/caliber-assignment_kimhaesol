// 진도의 모양, 검사, 합치기. 브라우저(app.js)와 서버(worker.mjs)가 같이 쓴다
const emptyCourse = () => ({ done: [], board: Array(9).fill(null), at: {} });
const emptyState = () => ({ gender: null, course: 'basic', toneSeen: false, basic: emptyCourse(), talk: emptyCourse() });

const isIndex = (n) => Number.isInteger(n) && n >= 0 && n < 9;
const unique = (list) => new Set(list).size === list.length;
// 퀴즈에서 틀린 문제(again)와 다시 풀어 맞힌 문제(fixed)의 번호. 예전 저장에는 없다
const isAsked = (list) => list === undefined || (Array.isArray(list) && list.length <= 10 && unique(list) && list.every((n) => Number.isInteger(n) && n >= 0 && n < 10));
const isAt = (a) => a && (a.step === 0 || a.step === 1) && Number.isInteger(a.n) && a.n >= 0 && a.n < 100
  && (a.step === 0 || (Number.isInteger(a.score) && isAsked(a.again) && isAsked(a.fixed)));
const isCourse = (c) => c && Array.isArray(c.done) && c.done.every(isIndex) && unique(c.done)
  && Array.isArray(c.board) && c.board.length === 9 && c.board.every((p) => p === null || isIndex(p))
  && unique(c.board.filter((p) => p !== null))
  && c.at && typeof c.at === 'object' && Object.entries(c.at).every(([i, a]) => isIndex(Number(i)) && isAt(a));
const isState = (s) => Boolean(s && [null, 'm', 'f'].includes(s.gender) && ['basic', 'talk'].includes(s.course)
  && typeof s.toneSeen === 'boolean' && isCourse(s.basic) && isCourse(s.talk));

// 이 기기(local)와 계정(remote)을 합친다. 끝낸 세션은 하나도 잃지 않는다
function mergeCourse(local, remote) {
  const done = [...new Set([...remote.done, ...local.done])];
  const placed = (c) => c.board.filter((p) => p !== null).length;
  const at = { ...remote.at, ...local.at };
  for (const i of done) delete at[i];
  return { done, board: (placed(local) > placed(remote) ? local : remote).board, at };
}
const mergeState = (local, remote) => ({
  gender: remote.gender || local.gender,
  course: local.course,
  toneSeen: local.toneSeen || remote.toneSeen,
  basic: mergeCourse(local.basic, remote.basic),
  talk: mergeCourse(local.talk, remote.talk),
});

if (typeof module !== 'undefined') module.exports = { emptyState, isState, mergeState };
