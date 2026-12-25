// 진도의 모양, 검사, 합치기. 브라우저(app.js)와 서버(worker.mjs)가 같이 쓴다
const emptyCourse = () => ({ done: [], board: Array(36).fill(null), at: {} });
const emptyState = () => ({ gender: null, course: 'basic', toneSeen: false, basic: emptyCourse(), talk: emptyCourse() });

const isIndex = (n) => Number.isInteger(n) && n >= 0 && n < 9;
const isPiece = (n) => Number.isInteger(n) && n >= 0 && n < 36;
const unique = (list) => new Set(list).size === list.length;
// 퀴즈에서 틀린 문제(again)와 다시 풀어 맞힌 문제(fixed)의 번호. 예전 저장에는 없다
const isAsked = (list) => list === undefined || (Array.isArray(list) && list.length <= 10 && unique(list) && list.every((n) => Number.isInteger(n) && n >= 0 && n < 10));
const isAt = (a) => a && (a.step === 0 || a.step === 1) && Number.isInteger(a.n) && a.n >= 0 && a.n < 100
  && (a.step === 0 || (Number.isInteger(a.score) && isAsked(a.again) && isAsked(a.fixed)));
const isCourse = (c) => c && Array.isArray(c.done) && c.done.every(isIndex) && unique(c.done)
  && Array.isArray(c.board) && c.board.length === 36 && c.board.every((p) => p === null || isPiece(p))
  && unique(c.board.filter((p) => p !== null))
  && c.at && typeof c.at === 'object' && Object.entries(c.at).every(([i, a]) => isIndex(Number(i)) && isAt(a));
const isState = (s) => Boolean(s && [null, 'm', 'f'].includes(s.gender) && ['basic', 'talk'].includes(s.course)
  && typeof s.toneSeen === 'boolean' && isCourse(s.basic) && isCourse(s.talk));

// 9조각이던 때의 저장을 36조각으로 바꾼다. 예전 조각 하나는 새 조각 2x2가 된다
function upgradeBoard(board) {
  if (!Array.isArray(board) || board.length !== 9) return board;
  return Array.from({ length: 36 }, (_, slot) => {
    const r = Math.floor(slot / 6), c = slot % 6;
    const old = board[Math.floor(r / 2) * 3 + Math.floor(c / 2)];
    return Number.isInteger(old) ? (Math.floor(old / 3) * 2 + (r % 2)) * 6 + (old % 3) * 2 + (c % 2) : null;
  });
}
const upgrade = (s) => (s && s.basic && s.talk
  ? { ...s, basic: { ...s.basic, board: upgradeBoard(s.basic.board) }, talk: { ...s.talk, board: upgradeBoard(s.talk.board) } } : s);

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

if (typeof module !== 'undefined') module.exports = { emptyState, isState, mergeState, upgrade };
