// 화면 전환과 저장. 주소의 #뒤가 화면: #(홈), #s3(세션), #puzzle
const app = document.getElementById('app');
const KEY = 'watmaew-thai-v1';

function load() {
  const fresh = { done: [], board: Array(9).fill(null), at: {}, toneSeen: false };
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
function svg(tag, attrs, ...kids) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...kids);
  return node;
}
const button = (label, onclick, cls = '') => el('button', { type: 'button', class: cls, onclick }, label);
const cat = (name, say) => el('div', { class: 'cat' },
  el('img', { src: `img/${name}`, alt: '고양이 왓메우' }),
  el('p', { class: 'bubble' }, say));
const title = (text) => el('h1', { tabindex: '-1' }, text);
// 화면 아래에 고정되는 다음 행동
const dock = (...kids) => el('div', { class: 'dock' }, ...kids);

function sound(th) {
  return el('div', { class: 'sound' },
    button('🔊 듣기', () => speak(th), 'listen'),
    button('천천히', () => speak(th, 0.5), 'slow'),
    !thaiVoice() && el('small', { class: 'voice-hint' }, '소리가 안 나면 기기 설정에서 태국어 음성을 추가하세요.'));
}

// 성조를 높낮이 선으로. 상자 24x16 안에서 위가 높은 소리
const CONTOUR = {
  평: 'M2 8H22',
  낮: 'M2 11L22 14',
  내: 'M2 6Q11 0 22 14',
  높: 'M2 9Q14 8 22 2',
  올: 'M2 9Q10 18 22 2',
};
const contour = (tone) => svg('svg', { viewBox: '0 0 24 16', class: 'contour', 'aria-hidden': 'true' }, svg('path', { d: CONTOUR[tone] }));

// 발음과 성조: 음절마다 높낮이 선과 성조 이름을 붙인다
function reading(ko, tones) {
  return el('p', { class: 'reading' }, ko.split('-').map((syl, i) =>
    el('span', { class: 'syl' }, contour(tones[i]), syl, el('small', {}, tones[i]))));
}

function toneGuide() {
  const rows = [['평', '평평하게'], ['낮', '낮게 깔아서'], ['내', '올렸다가 뚝 떨어뜨려서'], ['높', '높게 살짝 올려서'], ['올', '내렸다가 올려서, 되묻듯이']];
  const box = el('details', { class: 'guide', open: !state.toneSeen },
    el('summary', {}, '성조 선 읽는 법'),
    el('p', {}, '태국어는 높낮이가 다르면 다른 말이 돼요.'),
    el('ul', {}, rows.map(([t, how]) => el('li', {}, contour(t), el('b', {}, t), ` ${how}`))));
  box.addEventListener('toggle', () => { if (!box.open) { state.toneSeen = true; save(); } });
  return box;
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
const viewBox = `${-PAD} ${-PAD} ${S + PAD * 2} ${S + PAD * 2}`;
function pieceSvg(id, where) {
  const clip = `clip-${where}-${id}`;
  return svg('svg', { viewBox, 'aria-hidden': 'true' },
    svg('clipPath', { id: clip }, svg('path', { d: piecePath(id) })),
    svg('image', { href: 'art.svg', x: -(id % N) * S, y: -Math.floor(id / N) * S, width: S * N, height: S * N, 'clip-path': `url(#${clip})` }),
    svg('path', { d: piecePath(id), class: 'edge' }));
}
const holeSvg = (slot) => svg('svg', { viewBox, 'aria-hidden': 'true' }, svg('path', { d: piecePath(slot), class: 'hole' }));
const slotStyle = (slot) => `--r:${Math.floor(slot / N)};--c:${slot % N}`;
const doneArt = () => el('img', { class: 'done-art', src: 'art.svg', alt: '왓아룬과 광화문이 강가에 나란히 서 있는 그림' });

function home() {
  const count = state.done.length;
  // 하던 세션이 있으면 그것부터
  const resume = LESSONS.findIndex((_, i) => state.at[i]);
  const next = resume >= 0 ? resume : LESSONS.findIndex((_, i) => !state.done.includes(i));
  const win = solved(state.board);
  const hero = el('a', { class: 'hero', href: '#puzzle', 'aria-label': `내 퍼즐, 조각 ${count}개 모음. 퍼즐판 열기` },
    win ? doneArt() : el('div', { class: 'board mini' }, state.board.map((piece, slot) =>
      el('div', { class: `slot${piece !== null ? ' filled' : ''}`, style: slotStyle(slot) },
        piece === null ? holeSvg(slot) : pieceSvg(piece, 'home')))),
    el('span', {}, win ? '퍼즐 완성' : `조각 ${count} / 9`));
  const say = win ? '방콕과 서울을 다 맞췄어요!'
    : next < 0 ? '조각을 다 모았어요. 퍼즐을 눌러 맞춰 봐요.'
      : count === 0 ? '싸왓디! 한 상황씩 모으면 그림이 완성돼요.' : '이어서 한 조각 더 모아 볼까요?';
  return [
    title('왓메우 태국어'),
    hero,
    cat('watmaew-greeting.png', say),
    el('h2', {}, '지금 필요한 상황'),
    el('ul', { class: 'situations' }, LESSONS.map((lesson, i) => {
      const done = state.done.includes(i);
      const status = done ? '✓ 완료' : state.at[i] ? '하던 중' : '';
      return el('li', {}, el('a', { href: `#s${i}`, class: done ? 'done' : '' },
        el('strong', {}, lesson.title), el('span', {}, lesson.scene), status && el('em', {}, status)));
    })),
    el('p', { class: 'muted' }, '여행 회화 2개월(60조각), 3개월(90조각) 코스는 준비 중이에요.'),
    next >= 0 && dock(el('a', { class: 'primary', href: `#s${next}` },
      `${LESSONS[next].title} ${state.at[next] ? '이어서 하기' : '시작하기'}`)),
    next < 0 && !win && dock(el('a', { class: 'primary', href: '#puzzle' }, '퍼즐 맞추기')),
  ];
}

// 세션: 배우기, 골라보기, 상황 연습. 위치는 state.at[i]에 저장
let showSound = false; // '발음 보기'를 눌렀는지
function session(i) {
  const lesson = LESSONS[i];
  const at = state.at[i] || { step: 0, n: 0 };
  const total = [lesson.phrases.length, lesson.phrases.length, lesson.talk.length];
  const go = (step, n) => {
    state.at[i] = { step, n };
    save();
    showSound = false;
    show();
    app.querySelector('[data-say]')?.click(); // 버튼을 누른 흐름 안이라 자동 재생이 된다
  };
  const forward = () => {
    state.toneSeen = true; // 첫 카드에서만 펼쳐 둔다
    if (at.n + 1 < total[at.step]) return go(at.step, at.n + 1);
    if (at.step < 2) return go(at.step + 1, 0);
    const first = !state.done.includes(i);
    if (first) state.done.push(i);
    delete state.at[i];
    save();
    showReward(i, first);
  };
  const passed = total.slice(0, at.step).reduce((a, b) => a + b, 0) + at.n;
  const head = el('header', { class: 'bar' },
    el('a', { href: '#', 'aria-label': '닫고 홈으로' }, '✕'),
    el('progress', { max: total[0] + total[1] + total[2], value: passed, 'aria-label': '세션 진행' }));
  const heading = title(`${lesson.title} · ${['배우기', '골라보기', '상황 연습'][at.step]}`);
  const listen = (th) => {
    const box = sound(th);
    box.querySelector('.listen').dataset.say = '';
    return box;
  };

  if (at.step === 0) {
    const [th, ko, tones, mean] = lesson.phrases[at.n];
    return [head, heading,
      cat('watmaew-teaching.png', `${lesson.scene}. 소리 내서 따라 해 봐요.`),
      el('p', { class: 'thai', lang: 'th' }, th), reading(ko, tones), el('p', { class: 'mean' }, mean), listen(th),
      el('p', { class: 'note' }, el('b', {}, '말 만드는 법 '), lesson.note),
      toneGuide(),
      dock(at.n > 0 && button('이전', () => go(0, at.n - 1), 'back'), button('다음', forward, 'primary'))];
  }

  // 골라보기와 상황 연습은 같은 모양: 문제를 보여주고 보기 중 하나를 고른다
  const talk = at.step === 2 ? lesson.talk[at.n] : null;
  const amount = Boolean(talk && lesson.amounts); // 금액 알아듣기: 보기가 금액
  const answer = talk ? talk[2] : at.n;
  const toThai = !amount && (Boolean(talk) || at.n % 2 === 1);
  const pool = amount ? lesson.amounts : lesson.phrases.map((_, k) => k);
  const others = shuffle(pool.filter((k) => k !== answer)).slice(0, 2);
  const [th, ko, tones, mean] = amount ? [] : lesson.phrases[answer];
  const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
  const options = el('div', { class: 'options' }, shuffle([answer, ...others]).map((k) => {
    const phrase = amount ? null : lesson.phrases[k];
    const label = amount ? k : toThai
      ? [el('b', {}, phrase[1].replaceAll('-', '')), el('span', { lang: 'th' }, phrase[0])]
      : phrase[3];
    const b = button(label, () => {
      if (k !== answer) {
        b.disabled = true;
        b.classList.add('wrong');
        feedback.replaceChildren(el('div', { class: 'sheet no' }, el('p', {}, '아쉬워요. 다시 골라 봐요.')));
        feedback.scrollIntoView({ block: 'nearest' });
        return;
      }
      b.classList.add('right');
      for (const other of options.children) other.disabled = true;
      speak(amount ? talk[0] : th);
      feedback.replaceChildren(el('div', { class: 'sheet yes' },
        el('p', {}, el('b', {}, '맞았어요! '), amount ? `${k}이에요.` : mean),
        !amount && reading(ko, tones),
        button('다음', forward, 'primary')));
      feedback.querySelector('.primary').focus({ preventScroll: true });
      b.scrollIntoView({ block: 'nearest' });
    }, 'option');
    return b;
  }));

  // 상대의 말: 글자를 못 읽어도 되게 소리와 발음 보기를 함께 둔다
  const heard = (text, ko2, meaning) => [
    el('p', { class: 'thai', lang: 'th' }, text),
    showSound && el('p', { class: 'heard' }, ko2),
    listen(text),
    el('div', { class: 'peek' },
      !showSound && button('발음 보기', (e) => {
        showSound = true;
        e.target.replaceWith(el('p', { class: 'heard' }, ko2));
      }, 'link'),
      meaning && el('details', {}, el('summary', {}, '뜻 보기'), meaning)),
  ];

  const question = talk ? [
    cat('watmaew-waiting.png', amount ? lesson.ask : `${talk[3]}.`),
    heard(talk[0], TALK_READ[talk[0]], amount ? null : talk[1]),
  ] : toThai ? [el('p', { class: 'mean big' }, `"${mean}"`), el('p', { class: 'muted' }, '태국어로 뭐라고 할까요?')]
    : [heard(th, ko.replaceAll('-', ''), null), el('p', { class: 'muted' }, '무슨 뜻일까요?')];

  return [head, heading, ...question.flat(), options, feedback];
}

function showReward(i, first) {
  app.replaceChildren(
    title(first ? '퍼즐 조각을 받았어요' : '복습을 마쳤어요'),
    el('div', { class: 'reward' }, pieceSvg(PIECE[i], 'reward')),
    cat('giggle.webp', first ? `"${LESSONS[i].title}" 끝! 이 조각은 어디에 들어갈까요?` : '이 상황의 조각은 이미 가지고 있어요.'),
    dock(el('a', { class: 'back', href: '#' }, '홈으로'), el('a', { class: 'primary', href: '#puzzle' }, '퍼즐 맞추기')));
  scrollTo(0, 0);
  app.querySelector('h1').focus();
}

let picked = null; // 퍼즐에서 지금 고른 조각
function puzzle() {
  const owned = state.done.map((i) => PIECE[i]).filter((p) => !state.board.includes(p));
  const name = (piece) => LESSONS[PIECE.indexOf(piece)].title;
  // 다시 그려도 키보드 위치가 유지되게 같은 data-key에 포커스를 돌려준다
  const redraw = (key) => { render(); app.querySelector(`[data-key="${key}"]`)?.focus(); };
  const drop = (slot) => {
    const there = state.board[slot];
    if (picked === null) picked = there;
    else if (picked === there) picked = null;
    else { state.board = place(state.board, picked, slot); picked = null; save(); }
    redraw(`slot-${slot}`);
  };
  const back = el('header', { class: 'bar' }, el('a', { href: '#' }, '← 홈으로'));
  if (solved(state.board)) {
    return [back, title('완성!'), doneArt(), cat('giggle.webp', '방콕의 왓아룬과 서울의 광화문이 한 장에 담겼어요.')];
  }
  const board = el('div', { class: 'board' }, state.board.map((piece, slot) => el('button', {
    type: 'button', 'data-key': `slot-${slot}`,
    class: `slot${piece !== null && piece === picked ? ' picked' : ''}${piece !== null ? ' filled' : ''}`,
    style: slotStyle(slot),
    'aria-label': `${slot + 1}번 자리, ${piece === null ? '비어 있음' : `${name(piece)} 조각`}`,
    onclick: () => drop(slot),
  }, piece === null ? holeSvg(slot) : pieceSvg(piece, 'board'))));
  const hint = !state.done.length ? '상황 하나를 마치면 첫 조각이 생겨요.'
    : picked !== null ? '꽂을 자리를 누르세요. 틀려도 괜찮아요.'
      : owned.length ? '조각을 누른 다음 자리를 누르세요.' : '모양이 안 맞는 곳을 눌러 옮겨 보세요.';
  return [
    back, title('내 퍼즐'),
    el('p', { class: 'muted', 'aria-live': 'polite' }, hint),
    board,
    el('div', { class: 'tray' }, owned.map((p) => el('button', {
      type: 'button', 'data-key': `tray-${p}`, class: p === picked ? 'picked' : '',
      'aria-pressed': String(p === picked), 'aria-label': `${name(p)} 조각`,
      onclick: () => { picked = picked === p ? null : p; redraw(`tray-${p}`); },
    }, pieceSvg(p, 'tray')))),
  ];
}

function render() {
  const hash = location.hash.slice(1);
  const n = /^s\d$/.test(hash) ? Number(hash[1]) : -1;
  const open = n >= 0 && n < LESSONS.length;
  app.replaceChildren(...(open ? session(n) : hash === 'puzzle' ? puzzle() : home()).filter(Boolean));
}
const show = () => { render(); scrollTo(0, 0); app.querySelector('h1')?.focus({ preventScroll: true }); };

addEventListener('hashchange', () => {
  picked = null;
  showSound = false;
  synth?.cancel();
  show();
  app.querySelector('[data-say]')?.click();
});
synth?.addEventListener?.('voiceschanged', () => { if (thaiVoice()) document.querySelectorAll('.voice-hint').forEach((h) => h.remove()); });
synth?.getVoices(); // 목록을 미리 불러온다
render();
