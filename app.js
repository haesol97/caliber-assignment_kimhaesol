// 화면 전환과 저장. 주소의 #뒤가 화면: #(홈), #basic-3(세션), #puzzle
const app = document.getElementById('app');
const KEY = 'watmaew-thai-v2';
const COURSES = {
  basic: {
    name: '생기초 글자', lessons: SCRIPT, art: 'img/arun.jpg', artName: '왓아룬', done: '방콕의 새벽 사원 왓아룬이 완성됐어요.',
    file: 'Phra_Prang_Wat_Arun_during_day.jpg',
  },
  talk: {
    name: '생활 회화', lessons: LESSONS, art: 'img/palace.jpg', artName: '왓프라깨우 황금 탑', done: '방콕 왓프라깨우의 황금 탑이 완성됐어요.',
    file: 'The_Three_Chedis,_Wat_Phra_Kaew.jpg',
  },
};

// 진도는 먼저 이 기기에 두고, 로그인했으면 계정에도 저장한다
const ACCOUNT = 'watmaew-account';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 사생활 보호 모드: 이번 방문 동안만 유지 */ }
}
function load() {
  const saved = read(KEY);
  const whole = saved && { ...emptyState(), ...saved };
  return isState(whole) ? whole : emptyState();
}
let state = load();
// name: 이 기기 진도의 주인. dirty: 계정에 아직 못 올린 변경이 있음
let account = read(ACCOUNT) || { name: null, loggedIn: false, dirty: false };
let syncText = '';
let changes = 0;

function setSync(text) {
  syncText = text;
  document.querySelectorAll('.sync').forEach((node) => { node.textContent = text; });
}
async function api(method, path, body) {
  try {
    const res = await fetch(path, { method, headers: body && { 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    return { status: res.status, data: await res.json() };
  } catch { return { status: 0, data: null }; }
}
function expired() {
  account.loggedIn = false;
  write(ACCOUNT, account);
  setSync('로그인이 풀렸어요');
  // 홈에 남은 로그아웃 버튼만 바꾼다. 세션이나 점수 화면은 건드리지 않는다
  if (location.hash === '' || location.hash === '#') render();
}
async function send() {
  if (!account.loggedIn || !account.dirty) return true;
  const version = changes;
  setSync('저장 중…');
  const { status } = await api('PUT', '/api/progress', { name: account.name, state });
  if (status === 200) {
    if (version === changes) account.dirty = false;
    write(ACCOUNT, account);
    setSync('저장됨');
    return true;
  }
  if (status === 401) expired();
  else setSync('서버에 연결되면 저장할게요');
  return false;
}
let sending = Promise.resolve(true); // 저장 요청은 한 번에 하나씩
const push = () => (sending = sending.then(send));
function save() {
  write(KEY, state);
  if (!account.loggedIn) return;
  account.dirty = true;
  changes += 1;
  write(ACCOUNT, account);
  push();
}
// 첫 화면 전에 계정의 진도를 가져온다. 늦으면 이 기기 것으로 시작
async function pull() {
  if (!account.loggedIn) return;
  const reply = await Promise.race([api('GET', '/api/progress'), new Promise((done) => setTimeout(done, 2500))]);
  if (reply?.status === 401 || (reply?.status === 200 && reply.data.name !== account.name)) return expired();
  if (reply?.status !== 200) return setSync('서버에 연결되면 저장할게요');
  const remote = reply.data.state;
  if (isState(remote)) state = account.dirty ? mergeState(state, remote) : { ...remote, course: state.course };
  write(KEY, state);
  setSync('저장됨');
  push();
}
function signedIn({ name, state: remote }) {
  // 다른 사람이 쓰던 기기라면 그 사람 진도는 섞지 않는다
  const local = account.name && account.name !== name ? emptyState() : state;
  state = isState(remote) ? mergeState(local, remote) : local;
  account = { name, loggedIn: true, dirty: false };
  save();
}
async function logout() {
  await push();
  if (account.dirty && !confirm('계정에 저장 못 한 진도가 있어요. 로그아웃하면 이 기기에서 지워져요. 그래도 할까요?')) return;
  await api('POST', '/api/logout', {});
  state = emptyState();
  account = { name: null, loggedIn: false, dirty: false };
  write(KEY, state);
  write(ACCOUNT, account);
  setSync('');
  show();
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
const closeBar = (value, max) => el('header', { class: 'bar' },
  el('a', { href: '#', 'aria-label': '닫고 홈으로' }, '✕'),
  el('progress', { max, value, 'aria-label': '진행' }));

function sound(say) {
  return el('div', { class: 'sound' },
    button('🔊 듣기', () => speak(say), 'listen'),
    button('천천히', () => speak(say, 0.5), 'slow'),
    !thaiVoice() && el('small', { class: 'voice-hint' }, '소리가 안 나면 기기 설정에서 태국어 음성을 추가하세요.'));
}

// 성조를 높낮이 선으로. 상자 24x16 안에서 위가 높은 소리
const CONTOUR = { 평: 'M2 8H22', 낮: 'M2 11L22 14', 내: 'M2 6Q11 0 22 14', 높: 'M2 9Q14 8 22 2', 올: 'M2 9Q10 18 22 2' };
const contour = (tone) => svg('svg', { viewBox: '0 0 24 16', class: 'contour', 'aria-hidden': 'true' }, svg('path', { d: CONTOUR[tone] }));

// 발음과 성조: 음절마다 높낮이 선과 성조 이름을 붙인다
function reading(ko, tones) {
  return el('p', { class: 'reading' }, ko.split('-').map((syl, i) =>
    el('span', { class: 'syl' }, contour(tones[i]), syl, el('small', {}, tones[i]))));
}

function toneGuide() {
  const rows = [['평', '평평하게'], ['낮', '낮게 깔아서'], ['내', '올렸다가 뚝 떨어뜨려서'], ['높', '높게 살짝 올려서'], ['올', '내렸다가 올려서, 되묻듯이']];
  return el('details', { class: 'guide', open: !state.toneSeen },
    el('summary', {}, '성조 선 읽는 법'),
    el('p', {}, '태국어는 높낮이가 다르면 다른 말이 돼요.'),
    el('ul', {}, rows.map(([t, how]) => el('li', {}, contour(t), el('b', {}, t), ` ${how}`))));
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
function pieceSvg(course, id, where) {
  const clip = `clip-${where}-${id}`;
  return svg('svg', { viewBox, 'aria-hidden': 'true' },
    svg('clipPath', { id: clip }, svg('path', { d: piecePath(id) })),
    svg('image', { href: COURSES[course].art, x: -(id % N) * S, y: -Math.floor(id / N) * S, width: S * N, height: S * N, 'clip-path': `url(#${clip})` }),
    svg('path', { d: piecePath(id), class: 'edge' }));
}
const holeSvg = (slot) => svg('svg', { viewBox, 'aria-hidden': 'true' }, svg('path', { d: piecePath(slot), class: 'hole' }));
const slotStyle = (slot) => `--r:${Math.floor(slot / N)};--c:${slot % N}`;
const doneArt = (course) => el('img', { class: 'done-art', src: COURSES[course].art, alt: `${COURSES[course].artName} 그림` });

const credit = (course) => el('p', { class: 'credit' }, '사진 ',
  el('a', { href: `https://commons.wikimedia.org/wiki/File:${COURSES[course].file}`, target: '_blank', rel: 'noopener' }, 'Supanut Arunoprayote'), ', ',
  el('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener' }, 'CC BY 4.0'), ', 정사각형으로 자름');

let joining = false; // 로그인 화면이 '계정 만들기' 상태인지
function loginView() {
  const label = joining ? '계정 만들기' : '로그인';
  const name = el('input', { name: 'username', autocomplete: 'username', autocapitalize: 'none', required: true, minlength: 2, maxlength: 20 });
  const password = el('input', { name: 'password', type: 'password', autocomplete: joining ? 'new-password' : 'current-password', required: true, minlength: 8, maxlength: 64 });
  const error = el('p', { class: 'error', role: 'alert' });
  const submit = el('button', { type: 'submit', class: 'primary' }, label);
  const onsubmit = async (e) => {
    e.preventDefault();
    error.textContent = '';
    submit.disabled = true;
    const { status, data } = await api('POST', joining ? '/api/signup' : '/api/login', { name: name.value, password: password.value });
    submit.disabled = false;
    if (status !== 200) {
      error.textContent = data?.error || '서버에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.';
      return;
    }
    signedIn(data);
    location.hash = '';
  };
  return [
    el('header', { class: 'bar' }, el('a', { href: '#' }, '← 돌아가기')),
    title(label),
    cat('watmaew-waiting.png', joining ? '별명으로 만들어요. 실명은 쓰지 마세요.' : '어서 와요. 모은 조각을 가져올게요.'),
    el('form', { class: 'login', onsubmit },
      el('label', {}, '아이디', name),
      el('label', {}, '비밀번호', password),
      el('small', {}, joining ? '아이디는 2~20자, 비밀번호는 8자 이상. 비밀번호를 잊으면 찾을 수 없어요.' : '이 기기에서 모은 조각은 계정에 합쳐져요.'),
      error, submit),
    button(joining ? '계정이 있어요. 로그인' : '처음이에요. 계정 만들기', () => { joining = !joining; show(); }, 'link'),
  ];
}

function chooser() {
  const pick = (gender) => { state.gender = gender; save(); show(); };
  return [
    title('어떤 말투로 배울까요?'),
    cat('watmaew-greeting.png', '태국어는 말하는 사람에 따라 끝말이 달라요.'),
    el('div', { class: 'options' },
      button([el('b', {}, '남성 말투'), el('span', { lang: 'th' }, 'ครับ 크랍')], () => pick('m'), 'option'),
      button([el('b', {}, '여성 말투'), el('span', { lang: 'th' }, 'ค่ะ / คะ 카')], () => pick('f'), 'option')),
    el('p', { class: 'muted' }, '홈에서 언제든 바꿀 수 있어요.'),
    el('a', { class: 'link', href: '#login' }, '계정이 있어요. 로그인'),
  ];
}

function home() {
  const id = state.course;
  const course = COURSES[id];
  const mine = state[id];
  const count = mine.done.length;
  // 하던 세션이 있으면 그것부터
  const resume = course.lessons.findIndex((_, i) => mine.at[i]);
  const next = resume >= 0 ? resume : course.lessons.findIndex((_, i) => !mine.done.includes(i));
  const win = solved(mine.board);
  const hero = el('a', { class: 'hero', href: '#puzzle', 'aria-label': `내 퍼즐, 조각 ${count}개 모음. 퍼즐판 열기` },
    win ? doneArt(id) : el('div', { class: 'board mini' }, mine.board.map((piece, slot) =>
      el('div', { class: `slot${piece !== null ? ' filled' : ''}`, style: slotStyle(slot) },
        piece === null ? holeSvg(slot) : pieceSvg(id, piece, 'home')))),
    el('span', {}, win ? '퍼즐 완성' : `조각 ${count} / 9`));
  return [
    title('왓메우 태국어'),
    el('div', { class: 'tabs', role: 'group', 'aria-label': '코스' }, Object.entries(COURSES).map(([key, c]) =>
      el('button', { type: 'button', 'aria-pressed': String(key === id), onclick: () => { state.course = key; save(); render(); } }, c.name))),
    hero,
    el('p', { class: 'account' }, account.loggedIn
      ? [el('b', {}, account.name), el('span', { class: 'sync', role: 'status' }, syncText), button('로그아웃', logout, 'link')]
      : [el('a', { class: 'link', href: '#login' }, account.name ? '다시 로그인해서 진도 저장' : '로그인해서 진도 저장')]),
    button(`말투: ${state.gender === 'f' ? '여성 (ค่ะ)' : '남성 (ครับ)'} · 바꾸기`, () => { state.gender = state.gender === 'f' ? 'm' : 'f'; save(); render(); }, 'link'),
    cat('watmaew-greeting.png', win ? '퍼즐을 다 맞췄어요!' : count === 0 ? '싸왓디! 한 조각씩 모아 봐요.' : '이어서 한 조각 더 모아 볼까요?'),
    el('h2', {}, id === 'basic' ? '순서대로 배우기' : '지금 필요한 상황'),
    el('ul', { class: 'situations' }, course.lessons.map((lesson, i) => {
      const done = mine.done.includes(i);
      const status = done ? '✓ 완료' : mine.at[i] ? '하던 중' : '';
      return el('li', {}, el('a', { href: `#${id}-${i}`, class: done ? 'done' : '' },
        el('strong', {}, `${id === 'basic' ? `${i + 1}. ` : ''}${lesson.title}`), el('span', {}, lesson.scene), status && el('em', {}, status)));
    })),
    el('p', { class: 'muted' }, '여행 회화 2개월(60조각), 3개월(90조각) 코스는 준비 중이에요.'),
    next >= 0 && dock(el('a', { class: 'primary', href: `#${id}-${next}` },
      `${course.lessons[next].title} ${mine.at[next] ? '이어서 하기' : '시작하기'}`)),
    next < 0 && !win && dock(el('a', { class: 'primary', href: '#puzzle' }, '퍼즐 맞추기')),
  ];
}

let showSound = false; // '발음 보기'를 눌렀는지
let typed = '';        // 쓰기 문제에 친 글자
let tries = 0;         // 쓰기 문제에서 틀린 횟수
function resetQuestion() {
  showSound = false;
  typed = '';
  tries = 0;
}

// 세션: 배우기(step 0) 다음 10문제 퀴즈(step 1). 위치와 점수는 at[i]에 저장
function session(id, i) {
  const lesson = COURSES[id].lessons[i];
  const mine = state[id];
  const at = mine.at[i] || { step: 0, n: 0 };
  const go = (next) => {
    mine.at[i] = next;
    save();
    resetQuestion();
    show();
    app.querySelector('[data-say]')?.click(); // 버튼을 누른 흐름 안이라 자동 재생이 된다
  };
  const listen = (say) => {
    const box = sound(say);
    box.querySelector('.listen').dataset.say = '';
    return box;
  };
  const mineOf = (k) => learner(lesson.phrases[k], state.gender);

  if (at.step === 0) {
    const [th, ko, tones, mean, say] = mineOf(at.n);
    const last = at.n + 1 === lesson.phrases.length;
    const forward = () => {
      state.toneSeen = true; // 첫 카드에서만 펼쳐 둔다
      go(last ? { step: 1, n: 0, score: 0, missed: [] } : { step: 0, n: at.n + 1 });
    };
    const note = state.gender === 'f' && lesson.title === '인사'
      ? '카는 여자가 문장 끝에 붙이는 공손한 말이에요. 평서문은 ค่ะ(내림), 질문은 คะ(높임). 남자는 크랍(ครับ)이에요.'
      : lesson.note;
    return [closeBar(at.n, lesson.phrases.length + 10), title(`${lesson.title} · 배우기`),
      cat('watmaew-teaching.png', `${lesson.scene}. 소리 내서 따라 해 봐요.`),
      el('p', { class: th.length <= 3 ? 'thai letter' : 'thai', lang: 'th' }, th), reading(ko, tones), el('p', { class: 'mean' }, mean), listen(say || th),
      el('p', { class: 'note' }, el('b', {}, id === 'basic' ? '읽는 법 ' : '말 만드는 법 '), note),
      toneGuide(),
      dock(at.n > 0 && button('이전', () => go({ step: 0, n: at.n - 1 }), 'back'),
        button(last ? '퀴즈 10문제 풀기' : '다음', forward, 'primary'))];
  }

  const quiz = buildQuiz(lesson);
  const q = quiz[at.n];
  const head = [closeBar(lesson.phrases.length + at.n, lesson.phrases.length + 10), title(`퀴즈 ${at.n + 1} / 10`)];
  const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });

  const finish = (right, label, detail, scored = right) => {
    const score = at.score + (scored ? 1 : 0);
    const missed = scored ? at.missed : [...at.missed, label];
    const forward = () => {
      if (at.n + 1 < quiz.length) return go({ step: 1, n: at.n + 1, score, missed });
      const first = !mine.done.includes(i);
      if (first) mine.done.push(i);
      delete mine.at[i];
      save();
      resetQuestion();
      showReward(id, i, first, score, missed);
    };
    feedback.replaceChildren(el('div', { class: `sheet ${right ? 'yes' : 'told'}` },
      el('p', {}, el('b', {}, right ? '맞았어요! ' : '정답을 알려 줄게요. ')), detail,
      button(at.n + 1 < quiz.length ? '다음 문제' : '결과 보기', forward, 'primary')));
    feedback.querySelector('.primary').focus({ preventScroll: true });
  };
  const answerView = (th, ko, tones, mean) => [el('p', {}, el('span', { lang: 'th', class: 'answer' }, th), ` ${mean}`), reading(ko, tones)];

  // 글자를 못 읽어도 되게: 발음 보기. 음성이 없으면 처음부터 보여 준다
  const peek = (text) => {
    const shown = () => (typeof text === 'string' ? el('p', { class: 'heard' }, text) : text);
    return showSound || !thaiVoice() ? shown() : button('발음 보기', (e) => { showSound = true; e.target.replaceWith(shown()); }, 'link');
  };
  const thaiBig = (th) => el('p', { class: 'thai', lang: 'th' }, th);

  if (q.type === 'write') {
    const answer = q.answer === 'ครับ' && state.gender === 'f' ? 'ค่ะ' : q.answer;
    const input = el('input', { class: 'write', lang: 'th', inputmode: 'none', autocomplete: 'off', 'aria-label': '태국어 답 쓰기', oninput: (e) => { typed = e.target.value; } });
    input.value = typed;
    const set = (value) => { input.value = typed = value; };
    const keys = el('div', { class: 'keys' }, keysFor(lesson, answer).map((ch) =>
      el('button', { type: 'button', lang: 'th', onclick: () => set(typed + ch) }, /[ัิ-ฺ็-๎]/.test(ch) ? `◌${ch}` : ch)),
      button('⌫ 지우기', () => set(typed.slice(0, -1)), 'erase'));
    const check = button('확인', () => {
      if (!typed) return;
      const right = normalize(typed) === normalize(answer);
      if (!right && ++tries < 2) {
        feedback.replaceChildren(el('div', { class: 'sheet no' }, el('p', {}, '아쉬워요. 한 번 더 써 봐요.')));
        feedback.scrollIntoView({ block: 'nearest' });
        return;
      }
      keys.remove();
      check.remove();
      input.readOnly = true;
      speak(answer);
      // 한 번에 맞혀야 점수
      finish(right, `${answer} ${q.prompt}`, el('p', {}, el('span', { lang: 'th', class: 'answer' }, answer), ` ${q.prompt}`), right && tries === 0);
    }, 'primary check');
    return [...head,
      el('p', { class: 'mean big' }, q.prompt),
      q.ko && el('p', { class: 'heard' }, answer === 'ค่ะ' ? '카' : q.ko),
      listen(lesson.phrases.find((p) => p[0] === answer)?.[4] || answer),
      el('p', { class: 'muted' }, '아래 글자를 눌러 태국어로 쓰세요. 보이는 대로 왼쪽부터, 위아래 글자는 자음 다음에.'),
      input, keys, check, feedback];
  }

  // 고르기 문제
  const PROMPT = { say: '태국어로 뭐라고 할까요?', hear: '무슨 소리일까요?', read: '읽어 보세요. 무슨 뜻일까요?', tone: '이 말의 성조는?' };
  let question, label, explain, say, missed;
  if (q.type === 'talk' || q.type === 'amount') {
    const [th, meaning] = lesson.talk[q.talk];
    say = th;
    question = [cat('watmaew-waiting.png', q.type === 'amount' ? lesson.ask : `${q.cue}.`),
      thaiBig(th), listen(th), peek(TALK_READ[th]),
      q.type === 'talk' && el('details', {}, el('summary', {}, '뜻 보기'), meaning)];
  }
  if (q.type === 'amount') {
    label = (o) => o;
    explain = () => el('p', {}, `${q.answer}이에요.`);
    missed = `금액 ${q.answer}`;
  } else {
    const [th, ko, tones, mean, spoken] = mineOf(q.type === 'tone' ? q.k : q.answer);
    say = say || spoken || th;
    explain = () => answerView(th, ko, tones, mean);
    missed = `${th} ${mean}`;
    if (q.type === 'tone') question = [el('p', { class: 'muted' }, PROMPT.tone), thaiBig(th), el('p', { class: 'heard' }, `${ko} (${mean})`), listen(say)];
    if (q.type === 'say') question = [el('p', { class: 'muted' }, PROMPT.say), el('p', { class: 'mean big' }, `"${mean}"`)];
    if (q.type === 'hear') question = [el('p', { class: 'muted' }, PROMPT.hear), listen(say), peek(lesson.tone ? reading(ko, tones) : ko.replaceAll('-', ' '))];
    if (q.type === 'read') question = [el('p', { class: 'muted' }, PROMPT.read), thaiBig(th)];
    label = q.type === 'tone' ? (o) => [contour(o), ` ${o}`]
      : q.type === 'say' && id === 'basic' ? (o) => el('span', { lang: 'th', class: 'solo' }, mineOf(o)[0])
      : q.type === 'say' ? (o) => [el('b', {}, mineOf(o)[1].replaceAll('-', '')), el('span', { lang: 'th' }, mineOf(o)[0])]
        : (o) => mineOf(o)[3];
  }
  const options = el('div', { class: 'options' }, shuffle(q.options).map((o) => {
    const b = button(label(o), () => {
      const right = o === q.answer;
      for (const other of options.children) other.disabled = true;
      b.classList.add(right ? 'right' : 'wrong');
      options.querySelector(`[data-o="${q.answer}"]`).classList.add('right');
      speak(say);
      finish(right, missed, explain());
      b.scrollIntoView({ block: 'nearest' });
    }, 'option');
    b.dataset.o = o;
    return b;
  }));
  return [...head, ...question, options, feedback];
}

function showReward(id, i, first, score, missed) {
  const lesson = COURSES[id].lessons[i];
  app.replaceChildren(...[
    title(`10문제 중 ${score}개 맞았어요`),
    el('div', { class: 'reward' }, pieceSvg(id, PIECE[i], 'reward')),
    cat('giggle.webp', first ? `"${lesson.title}" 끝! 퍼즐 조각 하나를 받았어요.` : '복습 끝! 이 조각은 이미 가지고 있어요.'),
    missed.length && el('h2', {}, '다시 볼 것'),
    missed.length && el('ul', {}, missed.map((m) => el('li', {}, m))),
    dock(el('a', { class: 'back', href: '#' }, '홈으로'), el('a', { class: 'primary', href: '#puzzle' }, '퍼즐 맞추기')),
  ].filter(Boolean));
  scrollTo(0, 0);
  app.querySelector('h1').focus();
}

let picked = null; // 퍼즐에서 지금 고른 조각
function puzzle() {
  const id = state.course;
  const course = COURSES[id];
  const mine = state[id];
  const owned = mine.done.map((i) => PIECE[i]).filter((p) => !mine.board.includes(p));
  const name = (piece) => course.lessons[PIECE.indexOf(piece)].title;
  // 다시 그려도 키보드 위치가 유지되게 같은 data-key에 포커스를 돌려준다
  const redraw = (key) => { render(); app.querySelector(`[data-key="${key}"]`)?.focus(); };
  const drop = (slot) => {
    const there = mine.board[slot];
    if (picked === null) picked = there;
    else if (picked === there) picked = null;
    else { mine.board = place(mine.board, picked, slot); picked = null; save(); }
    redraw(`slot-${slot}`);
  };
  const back = el('header', { class: 'bar' }, el('a', { href: '#' }, '← 홈으로'));
  if (solved(mine.board)) {
    return [back, title('완성!'), doneArt(id), cat('giggle.webp', course.done), credit(id)];
  }
  const board = el('div', { class: 'board' }, mine.board.map((piece, slot) => el('button', {
    type: 'button', 'data-key': `slot-${slot}`,
    class: `slot${piece !== null && piece === picked ? ' picked' : ''}${piece !== null ? ' filled' : ''}`,
    style: slotStyle(slot),
    'aria-label': `${slot + 1}번 자리, ${piece === null ? '비어 있음' : `${name(piece)} 조각`}`,
    onclick: () => drop(slot),
  }, piece === null ? holeSvg(slot) : pieceSvg(id, piece, 'board'))));
  const hint = !mine.done.length ? '세션 하나를 마치면 첫 조각이 생겨요.'
    : picked !== null ? '꽂을 자리를 누르세요. 틀려도 괜찮아요.'
      : owned.length ? '조각을 누른 다음 자리를 누르세요.' : '모양이 안 맞는 곳을 눌러 옮겨 보세요.';
  return [
    back, title(`${course.name} 퍼즐`),
    el('p', { class: 'muted', 'aria-live': 'polite' }, hint),
    board,
    el('div', { class: 'tray' }, owned.map((p) => el('button', {
      type: 'button', 'data-key': `tray-${p}`, class: p === picked ? 'picked' : '',
      'aria-pressed': String(p === picked), 'aria-label': `${name(p)} 조각`,
      onclick: () => { picked = picked === p ? null : p; redraw(`tray-${p}`); },
    }, pieceSvg(id, p, 'tray')))),
    credit(id),
  ];
}

function render() {
  const m = location.hash.match(/^#(basic|talk)-([0-8])$/);
  if (m) state.course = m[1];
  if (location.hash === '#login' && account.loggedIn) history.replaceState(null, '', '#');
  const view = location.hash === '#login' ? loginView() : !state.gender ? chooser() : m ? session(m[1], Number(m[2])) : location.hash === '#puzzle' ? puzzle() : home();
  app.replaceChildren(...view.filter(Boolean));
}
const show = () => { render(); scrollTo(0, 0); app.querySelector('h1')?.focus({ preventScroll: true }); };

addEventListener('hashchange', () => {
  picked = null;
  resetQuestion();
  synth?.cancel();
  show();
  app.querySelector('[data-say]')?.click();
});
synth?.addEventListener?.('voiceschanged', () => { if (thaiVoice()) document.querySelectorAll('.voice-hint').forEach((h) => h.remove()); });
synth?.getVoices(); // 목록을 미리 불러온다
addEventListener('online', push);
pull().finally(render);
