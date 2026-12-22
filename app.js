// 화면 전환과 저장. 주소의 #뒤가 화면: #(홈), #s3(세션), #puzzle
const app = document.getElementById('app');
const KEY = 'watmaew-thai-v1';

function load() {
  const fresh = { done: [], board: Array(9).fill(null), at: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const ok = saved && Array.isArray(saved.done) && Array.isArray(saved.board) && saved.board.length === 9;
    return ok ? { ...fresh, ...saved } : fresh;
  } catch { return fresh; }
}
let state = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 사생활 보호 모드: 이번 방문 동안만 유지 */ }
}

// 태국어 읽어주기. ponytail: 기기 음성에 의존. 품질이 문제면 녹음 파일로 교체.
const synth = window.speechSynthesis;
const thaiVoice = () => synth && synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('th'));
function speak(text, rate = 0.8) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'th-TH';
  u.rate = rate;
  const voice = thaiVoice();
  if (voice) u.voice = voice;
  synth.speak(u);
}

// DOM 만들기
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat().filter((c) => c != null && c !== false));
  return node;
}
const button = (label, onclick, cls = '') => el('button', { type: 'button', class: cls, onclick }, label);
const cat = (name, say) => el('div', { class: 'cat' },
  el('img', { src: `img/${name}`, alt: '고양이 왓메우' }),
  el('p', { class: 'bubble' }, say));

function sound(th) {
  return el('div', { class: 'sound' },
    button('듣기', () => speak(th), 'ghost'),
    button('천천히', () => speak(th, 0.5), 'ghost'),
    !thaiVoice() && el('small', {}, '소리가 안 나면 기기 설정에서 태국어 음성을 추가하세요.'));
}

// 발음과 성조: 음절마다 아래에 성조 이름을 붙인다
function reading(ko, tones) {
  return el('p', { class: 'reading' }, ko.split('-').map((syl, i) =>
    el('span', { class: `syl t${'평낮내높올'.indexOf(tones[i])}` }, syl, el('small', {}, tones[i]))));
}

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// 조각 그림. clipPath id는 쓰는 곳(where)마다 달라야 한다
function svg(tag, attrs, ...kids) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...kids);
  return node;
}
const viewBox = `${-PAD} ${-PAD} ${S + PAD * 2} ${S + PAD * 2}`;
function pieceSvg(id, where) {
  const clip = `clip-${where}-${id}`;
  return svg('svg', { viewBox, 'aria-hidden': 'true' },
    svg('clipPath', { id: clip }, svg('path', { d: piecePath(id) })),
    svg('image', { href: 'art.svg', x: -(id % N) * S, y: -Math.floor(id / N) * S, width: S * N, height: S * N, 'clip-path': `url(#${clip})` }),
    svg('path', { d: piecePath(id), class: 'edge' }));
}

const nextSession = () => LESSONS.findIndex((_, i) => !state.done.includes(i));

function home() {
  const count = state.done.length;
  const next = nextSession();
  return [
    el('h1', {}, '왓메우 태국어'),
    cat('watmaew-greeting.png', count === 0 ? '싸왓디! 퇴근하고 한 세션씩, 나랑 같이 해요.'
      : next < 0 ? '9개 다 모았어요. 퍼즐을 완성해 봐요!' : `조각 ${count}개 모았어요. 이어서 해볼까요?`),
    next >= 0 && el('a', { class: 'primary', href: `#s${next}` }, `${next + 1}. ${LESSONS[next].title} ${state.at[next] ? '이어서 하기' : '시작하기'}`),
    el('a', { class: 'board-link', href: '#puzzle' }, `내 퍼즐 보기 (${count}/9조각)`),
    el('h2', {}, '생기초 코스'),
    el('ol', { class: 'lessons' }, LESSONS.map((lesson, i) => {
      const done = state.done.includes(i);
      const open = done || i === next;
      const inside = [el('strong', {}, `${i + 1}. ${lesson.title}`), el('span', {}, lesson.scene), el('em', {}, done ? '완료' : open ? '' : '잠김')];
      return el('li', {}, open ? el('a', { href: `#s${i}` }, inside) : el('div', { class: 'locked' }, inside));
    })),
    el('h2', {}, '준비 중인 코스'),
    el('p', { class: 'muted' }, '여행 회화 2개월 (60조각), 여행 회화 3개월 (90조각). 코스마다 다른 그림이 열려요.'),
  ];
}

// 세션: 배우기, 골라보기, 상황 연습. 위치는 state.at[i]에 저장
function session(i) {
  const lesson = LESSONS[i];
  const at = state.at[i] || { step: 0, n: 0 };
  const total = [lesson.phrases.length, lesson.phrases.length, lesson.talk.length];
  const go = (step, n) => { state.at[i] = { step, n }; save(); render(); scrollTo(0, 0); };
  const forward = () => {
    if (at.n + 1 < total[at.step]) return go(at.step, at.n + 1);
    if (at.step < 2) return go(at.step + 1, 0);
    if (!state.done.includes(i)) state.done.push(i);
    delete state.at[i];
    save();
    showReward(i);
  };
  const head = el('header', {},
    el('a', { href: '#' }, '나가기'),
    el('h1', {}, `${lesson.title}: ${['배우기', '골라보기', '상황 연습'][at.step]}`),
    el('progress', { max: total[0] + total[1] + total[2], value: total.slice(0, at.step).reduce((a, b) => a + b, 0) + at.n }));

  if (at.step === 0) {
    const [th, ko, tones, mean] = lesson.phrases[at.n];
    return [head,
      cat('watmaew-teaching.png', `${lesson.scene}. 소리 내서 따라 해봐요.`),
      el('p', { class: 'thai', lang: 'th' }, th), reading(ko, tones), el('p', { class: 'mean' }, mean), sound(th),
      el('nav', {}, at.n > 0 && button('이전', () => go(0, at.n - 1), 'ghost'), button('다음', forward, 'primary'))];
  }

  // 골라보기와 상황 연습은 같은 모양: 문제를 보여주고 보기 중 하나를 고른다
  const talk = at.step === 2 ? lesson.talk[at.n] : null;
  const answer = talk ? talk[2] : at.n;
  const amount = Boolean(talk && lesson.ask); // 금액 알아듣기: 보기를 뜻(숫자)으로
  const toThai = !amount && (Boolean(talk) || at.n % 2 === 1);
  const others = shuffle(lesson.phrases.map((_, k) => k).filter((k) => k !== answer)).slice(0, 2);
  const [th, ko, tones, mean] = lesson.phrases[answer];
  const feedback = el('div', { class: 'feedback' });
  const options = el('div', { class: 'options' }, shuffle([answer, ...others]).map((k) => {
    const phrase = lesson.phrases[k];
    const label = toThai ? el('span', { lang: 'th' }, phrase[0], el('small', {}, phrase[1].replaceAll('-', ''))) : phrase[3];
    const b = button(label, () => {
      if (k !== answer) {
        b.disabled = true;
        b.classList.add('wrong');
        feedback.replaceChildren(cat('crying.webp', '아쉬워요. 다시 골라봐요.'));
        return;
      }
      b.classList.add('right');
      for (const other of options.children) other.disabled = true;
      speak(th);
      feedback.replaceChildren(
        cat('giggle.webp', '맞았어요!'), reading(ko, tones), el('p', { class: 'mean' }, mean),
        button('다음', forward, 'primary'));
    }, 'option');
    return b;
  }));

  const question = talk ? [
    cat('watmaew-waiting.png', amount ? lesson.ask : '이 말을 들었어요. 뭐라고 답할까요?'),
    el('p', { class: 'thai', lang: 'th' }, talk[0]), sound(talk[0]),
    el('details', {}, el('summary', {}, '뜻 보기'), talk[1]),
  ] : toThai ? [el('p', { class: 'mean big' }, `"${mean}" 태국어로?`)]
    : [el('p', { class: 'thai', lang: 'th' }, th), sound(th), el('p', { class: 'muted' }, '무슨 뜻일까요?')];

  return [head, ...question, options, feedback];
}

function showReward(i) {
  app.replaceChildren(
    el('h1', {}, '퍼즐 조각을 받았어요'),
    el('div', { class: 'reward' }, pieceSvg(PIECE[i], 'reward')),
    cat('giggle.webp', `"${LESSONS[i].title}" 끝! 이 조각은 어디에 들어갈까요?`),
    el('a', { class: 'primary', href: '#puzzle' }, '퍼즐판에 꽂으러 가기'),
    el('a', { class: 'board-link', href: '#' }, '홈으로'));
  scrollTo(0, 0);
}

let picked = null; // 퍼즐에서 지금 고른 조각
function puzzle() {
  const owned = state.done.map((i) => PIECE[i]).filter((p) => !state.board.includes(p));
  const drop = (slot) => {
    const there = state.board[slot];
    if (picked === null) picked = there;
    else if (picked === there) picked = null;
    else { state.board = place(state.board, picked, slot); picked = null; save(); }
    render();
  };
  const win = solved(state.board);
  const slots = state.board.map((piece, slot) => el('button', {
    type: 'button',
    class: `slot${piece !== null && piece === picked ? ' picked' : ''}${piece !== null ? ' filled' : ''}`,
    style: `--r:${Math.floor(slot / N)};--c:${slot % N}`,
    'aria-label': `${slot + 1}번 자리, ${piece === null ? '비어 있음' : `${LESSONS[PIECE.indexOf(piece)].title} 조각`}`,
    onclick: () => drop(slot),
  }, piece === null ? svg('svg', { viewBox, 'aria-hidden': 'true' }, svg('path', { d: piecePath(slot), class: 'hole' })) : pieceSvg(piece, 'board')));

  return [
    el('header', {}, el('a', { href: '#' }, '홈으로'), el('h1', {}, '내 퍼즐: 왓아룬과 광화문')),
    win ? cat('giggle.webp', '완성! 방콕과 서울이 한 장에 담겼어요.')
      : el('p', { class: 'muted' }, picked !== null ? '꽂을 자리를 누르세요. 틀려도 괜찮아요.' : '조각을 누른 다음 자리를 누르세요. 꽂은 조각도 다시 옮길 수 있어요.'),
    win ? el('img', { class: 'done-art', src: 'art.svg', alt: '왓아룬과 광화문이 강가에 나란히 서 있는 그림' }) : el('div', { class: 'board' }, slots),
    !win && el('div', { class: 'tray' },
      owned.length ? owned.map((p) => el('button', {
        type: 'button', class: p === picked ? 'picked' : '', 'aria-pressed': String(p === picked),
        'aria-label': `${LESSONS[PIECE.indexOf(p)].title} 조각`,
        onclick: () => { picked = picked === p ? null : p; render(); },
      }, pieceSvg(p, 'tray')))
        : el('p', { class: 'muted' }, state.done.length ? '가진 조각을 모두 꽂았어요. 모양이 안 맞는 곳이 있는지 살펴봐요.' : '세션을 하나 마치면 첫 조각이 생겨요.')),
  ];
}

function render() {
  const hash = location.hash.slice(1);
  const n = /^s\d$/.test(hash) ? Number(hash[1]) : -1;
  // 잠긴 세션 주소로 바로 들어오면 홈으로
  const open = n >= 0 && n < LESSONS.length && (state.done.includes(n) || n === nextSession());
  app.replaceChildren(...(open ? session(n) : hash === 'puzzle' ? puzzle() : home()).filter(Boolean));
}

addEventListener('hashchange', () => { picked = null; synth?.cancel(); render(); scrollTo(0, 0); });
synth?.addEventListener?.('voiceschanged', () => { if (!location.hash) render(); });
render();
