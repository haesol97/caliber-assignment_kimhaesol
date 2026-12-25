// 6x6 직소 조각의 모양과 배치 상태. 화면과 무관한 순수 함수만 둔다.
const N = 6;
const S = 300; // 칸 하나의 크기. 그림은 1800x1800
const PAD = 70; // 볼록 튀어나온 부분의 여유

// 안쪽 경계의 볼록 방향. H[r][c]: r행과 r+1행 사이, V[r][c]: c열과 c+1열 사이
// 36조각의 모양이 모두 다르게 나오는 조합을 찾아 넣었다. 그래서 하늘처럼 그림이 비슷한 조각도 모양으로 구분된다
const signs = (rows) => rows.split(' ').map((row) => [...row].map((s) => (s === '+' ? 1 : -1)));
const H = signs('-+---- +++-++ -+++-- --+--+ +--+-+');
const V = signs('-++-+ -+--- ++-++ +---+ +-+++ +---+');

// 세션 i를 마치면 받는 조각 4개. 서로 맞닿는 2x2 묶음이라 받자마자 맞춰 볼 수 있다.
// 순서대로 주면 자리를 생각할 필요가 없어서 묶음의 위치도, 묶음 안의 순서도 섞는다
const PIECES = [4, 0, 8, 2, 6, 3, 1, 7, 5].map((block) => {
  const corner = Math.floor(block / 3) * 2 * N + (block % 3) * 2;
  return [N + 1, 1, N, 0].map((step) => corner + step);
});

// 시계 방향 [위, 오른쪽, 아래, 왼쪽]. 1 볼록, -1 오목, 0 평평
function edges(id) {
  const r = Math.floor(id / N), c = id % N;
  return [
    r === 0 ? 0 : -H[r - 1][c],
    c === N - 1 ? 0 : V[r][c],
    r === N - 1 ? 0 : H[r][c],
    c === 0 ? 0 : -V[r][c - 1],
  ];
}

// (0,0)-(S,S) 기준의 SVG path
function piecePath(id) {
  const corners = [[0, 0], [S, 0], [S, S], [0, S]];
  let d = 'M0 0';
  edges(id).forEach((sign, i) => {
    const [x1, y1] = corners[i], [x2, y2] = corners[(i + 1) % 4];
    if (!sign) { d += `L${x2} ${y2}`; return; }
    const ux = (x2 - x1) / S, uy = (y2 - y1) / S;
    const nx = uy * sign, ny = -ux * sign; // 바깥쪽 법선 * 방향
    const p = (t, h) => `${x1 + ux * t * S + nx * h * S} ${y1 + uy * t * S + ny * h * S}`;
    d += `L${p(0.38, 0)}C${p(0.44, 0.02)} ${p(0.31, 0.2)} ${p(0.5, 0.2)}`
      + `C${p(0.69, 0.2)} ${p(0.56, 0.02)} ${p(0.62, 0)}L${x2} ${y2}`;
  });
  return d + 'Z';
}

// board[slot] = 조각 번호 또는 null. 조각을 slot에 꽂고 새 배열을 돌려준다.
// 원래 있던 조각은 옮겨온 조각의 이전 자리로 가거나, 보관함으로 돌아간다.
function place(board, piece, slot) {
  const next = board.slice();
  const from = next.indexOf(piece);
  if (from >= 0) next[from] = next[slot];
  next[slot] = piece;
  return next;
}

const solved = (board) => board.every((piece, slot) => piece === slot);

if (typeof module !== 'undefined') module.exports = { N, S, PAD, PIECES, edges, piecePath, place, solved };
