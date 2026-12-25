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
// 공개판(GitHub Pages)에는 계정 서버가 없어서 로그인을 숨긴다. 진도는 이 기기에만 저장된다
const SERVER = !location.hostname.endsWith('.github.io');
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 사생활 보호 모드: 이번 방문 동안만 유지 */ }
}
function load() {
  const saved = read(KEY);
  const whole = saved && upgrade({ ...emptyState(), ...saved });
  return isState(whole) ? whole : emptyState();
}
let state = load();
// name: 이 기기 진도의 주인. dirty: 계정에 아직 못 올린 변경이 있음
let account = read(ACCOUNT) || { name: null, loggedIn: false, dirty: false };
// 틀린 문제와 받아쓰기 날짜는 이 기기에만 둔다
const MEMO = 'watmaew-memo';
let memo = isMemo(read(MEMO)) ? read(MEMO) : emptyMemo();
const saveMemo = (next) => { memo = next; write(MEMO, memo); };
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
  const remote = upgrade(reply.data.state);
  if (isState(remote)) state = account.dirty ? mergeState(state, remote) : { ...remote, course: state.course };
  write(KEY, state);
  setSync('저장됨');
  push();
}
function signedIn({ name, state: saved }) {
  const remote = upgrade(saved);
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
  saveMemo(emptyMemo());
  account = { name: null, loggedIn: false, dirty: false };
  write(KEY, state);
  write(ACCOUNT, account);
  setSync('');
  show();
}

// 태국어 읽어주기. voice.mjs로 만든 녹음(VOICE)을 틀고, 없는 글만 기기 음성으로 읽는다
const synth = window.speechSynthesis;
const thaiVoices = () => (synth ? synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('th')) : []);
const thaiVoice = () => thaiVoices()[0];
// 말하는 사람: 끝말로 알 수 있으면 그 사람, 아니면 고른 말투
const speaker = (text) => (text.includes('ครับ') ? 'm' : /ค่ะ|คะ/.test(text) ? 'f' : state.gender);
const isMale = (v) => /pattara|niwat|\bmale/i.test(v.name);
// 녹음 파일. 말투가 드러나지 않는 글은 남자 녹음('m|글')이 따로 있으면 그것을 쓴다
const recorded = (text) => (speaker(text) === 'm' && VOICE[`m|${text}`]) || VOICE[text];
const audible = (text) => Boolean(recorded(text) || thaiVoice());
const player = new Audio();
const clips = new Map(); // 통째로 받아 두면 다시 누를 때 바로 나오고, iOS가 요구하는 구간 요청도 필요 없다
function clip(file) {
  if (!clips.has(file)) {
    const loading = fetch(`audio/${file}.mp3`).then((res) => (res.ok ? res.blob() : Promise.reject(new Error(res.status)))).then(URL.createObjectURL);
    loading.catch(() => clips.delete(file)); // 다음에 다시 받게
    clips.set(file, loading);
  }
  return clips.get(file);
}
let turn = 0;
function quiet() {
  turn += 1;
  player.pause();
  synth?.cancel();
}
const soundFailed = (failed) => document.querySelectorAll('.sound-error').forEach((p) => { p.textContent = failed ? '소리를 못 불러왔어요. 다시 눌러 주세요.' : ''; });
async function speak(text, slow = false) {
  quiet();
  const file = recorded(text);
  if (!file) {
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'th-TH';
    u.rate = slow ? 0.5 : 0.8;
    const male = speaker(text) === 'm';
    u.voice = thaiVoices().find((v) => isMale(v) === male) || thaiVoice() || null;
    // ponytail: 기기에 맞는 성별의 음성이 없으면 음높이만 바꿔 흉내 낸다. 녹음이 다 생기면 필요 없다
    if (Boolean(u.voice && isMale(u.voice)) !== male) u.pitch = male ? 0.7 : 1.4;
    synth.speak(u);
    return;
  }
  const mine = turn;
  try {
    const url = await clip(file);
    if (mine !== turn) return;
    player.src = url;
    player.playbackRate = slow ? 0.7 : 1; // 높낮이는 그대로 두고 속도만 늦춘다
    await player.play();
    soundFailed(false);
  } catch (error) {
    // 자동 재생이 막혔거나 다른 소리로 바뀐 것은 고장이 아니다
    if (mine === turn && !['NotAllowedError', 'AbortError'].includes(error.name)) soundFailed(true);
  }
}
for (const [event, on] of [['playing', true], ['pause', false], ['ended', false]]) player.addEventListener(event, () => app.toggleAttribute('data-playing', on));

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
  if (recorded(say)) clip(recorded(say)).catch(() => {}); // 미리 받아 둔다. 실패는 누를 때 알린다
  const icon = svg('svg', { viewBox: '0 0 24 24', class: 'speaker', 'aria-hidden': 'true' },
    svg('path', { d: 'M4 9v6h4l5 4V5L8 9Z', class: 'cone' }), svg('path', { d: 'M16 9q2 3 0 6' }), svg('path', { d: 'M19 6.5q4 5.5 0 11' }));
  return el('div', { class: 'sound' },
    button([icon, '듣기'], () => speak(say), 'listen'),
    button('천천히', () => speak(say, true), 'slow'),
    el('p', { class: 'sound-error', role: 'status' }),
    !audible(say) && el('small', { class: 'voice-hint' }, '소리가 안 나면 기기 설정에서 태국어 음성을 추가하세요.'));
}

// 성조를 높낮이 선으로. 상자 24x16 안에서 위가 높은 소리
const CONTOUR = { 평: 'M2 8H22', 낮: 'M2 11L22 14', 내: 'M2 6Q11 0 22 14', 높: 'M2 9Q14 8 22 2', 올: 'M2 9Q10 18 22 2' };
const contour = (tone) => svg('svg', { viewBox: '0 0 24 16', class: 'contour', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: CONTOUR[tone] }));

// 발음과 성조: 문장의 높낮이를 한 줄로 이어 보여 준다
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
    title('왓메우 태국어'),
    cat('watmaew-greeting.png', '하루 몇 분, 한국어로 배우는 태국어예요. 한 번 끝낼 때마다 퍼즐 네 조각!'),
    el('h2', {}, '어떤 말투로 배울까요?'),
    el('p', { class: 'muted' }, '태국어는 말하는 사람에 따라 끝말이 달라요.'),
    el('div', { class: 'options' },
      button([el('b', {}, '남성 말투'), el('span', { lang: 'th' }, 'ครับ 크랍')], () => pick('m'), 'option'),
      button([el('b', {}, '여성 말투'), el('span', { lang: 'th' }, 'ค่ะ / คะ 카')], () => pick('f'), 'option')),
    el('p', { class: 'muted' }, '홈에서 언제든 바꿀 수 있어요.'),
    SERVER && el('a', { class: 'link', href: '#login' }, '계정이 있어요. 로그인'),
  ];
}

function home() {
  const id = state.course;
  const course = COURSES[id];
  const mine = state[id];
  const count = mine.done.length * 4;
  // 하던 세션이 있으면 그것부터
  const resume = course.lessons.findIndex((_, i) => mine.at[i]);
  const next = resume >= 0 ? resume : course.lessons.findIndex((_, i) => !mine.done.includes(i));
  const win = solved(mine.board);
  const due = dueMissed(memo, dayOf()).length;
  const days = examIn(memo, dayOf());
  const learned = Object.keys(COURSES).some((key) => state[key].done.length);
  const exam = learned && el('a', { class: 'review', href: '#exam' }, el('strong', {}, '받아쓰기 시험'),
    el('span', {}, days ? `다음 시험은 ${days}일 뒤. 미리 봐도 돼요` : '오늘 볼 차례예요. 듣고 쓰기 5문제'));
  const hero = el('a', { class: 'hero', href: '#puzzle', 'aria-label': `내 퍼즐, 조각 ${count}개 모음. 퍼즐판 열기` },
    win ? doneArt(id) : el('div', { class: 'board mini' }, mine.board.map((piece, slot) =>
      el('div', { class: `slot${piece !== null ? ' filled' : ''}`, style: slotStyle(slot) },
        piece === null ? holeSvg(slot) : pieceSvg(id, piece, 'home')))),
    el('span', {}, win ? '퍼즐 완성' : count ? `조각 ${count} / 36, ${36 - count}개 남았어요` : '한 번 끝낼 때마다 네 조각'));
  return [
    title('왓메우 태국어'),
    el('div', { class: 'tabs', role: 'group', 'aria-label': '코스' }, Object.entries(COURSES).map(([key, c]) =>
      el('button', { type: 'button', 'data-key': `tab-${key}`, 'aria-pressed': String(key === id), onclick: () => { state.course = key; save(); render(); } }, c.name))),
    hero,
    (win || count === 0) && cat('watmaew-greeting.png', win ? '퍼즐을 다 맞췄어요!' : '싸왓디! 조각을 모아 봐요.'),
    due > 0 && el('a', { class: 'review', href: '#again' }, el('strong', {}, '지난번에 틀린 문제'), el('span', {}, `${due}문제 다시 풀기`)),
    !days && exam,
    el('h2', {}, id === 'basic' ? '순서대로 배우기' : '지금 필요한 상황'),
    el('ul', { class: 'situations' }, course.lessons.map((lesson, i) => {
      const done = mine.done.includes(i);
      const status = done ? '✓ 완료' : mine.at[i] ? '하던 중' : '';
      return el('li', {}, el('a', { href: `#${id}-${i}`, class: done ? 'done' : '' },
        el('strong', {}, `${id === 'basic' ? `${i + 1}. ` : ''}${lesson.title}`), el('span', {}, lesson.scene), status && el('em', {}, status)));
    })),
    count > 0 && el('a', { class: 'review', href: '#review' }, el('strong', {}, '섞어서 복습하기'), el('span', {}, '끝낸 세션에서 5문제')),
    days > 0 && exam,
    el('p', { class: 'account' }, !SERVER ? '진도는 이 기기에 저장돼요.' : account.loggedIn
      ? [el('b', {}, account.name), el('span', { class: 'sync', role: 'status' }, syncText), button('로그아웃', logout, 'link')]
      : [el('a', { class: 'link', href: '#login' }, account.name ? '다시 로그인해서 진도 저장' : '로그인해서 진도 저장')]),
    el('button', { type: 'button', class: 'link', 'data-key': 'gender', onclick: () => { state.gender = state.gender === 'f' ? 'm' : 'f'; save(); render(); } }, `${state.gender === 'f' ? '여성 말투 (ค่ะ)' : '남성 말투 (ครับ)'}로 배우는 중. 바꾸기`),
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

const mineOf = (lesson, k) => learner(lesson.phrases[k], state.gender);
const writePrompt = (q) => (writeAnswer(q) === 'ค่ะ' ? '여자가 평서문 끝에 붙이는 공손한 말' : q.prompt);
const writeAnswer = (q) => (q.answer === 'ครับ' && state.gender === 'f' ? 'ค่ะ' : q.answer);
// 문제의 정답 문장: [태국어, 발음, 성조, 뜻, 읽어 줄 글]
function answerOf(lesson, q) {
  if (q.card) return q.card;
  if (q.type === 'write') {
    const th = writeAnswer(q);
    const card = lesson.phrases.find((p) => p[0] === th);
    return card || [th, th === 'ค่ะ' ? '카' : q.ko, '', writePrompt(q)];
  }
  if (q.type === 'amount') return [lesson.talk[q.talk][0], TALK_READ[lesson.talk[q.talk][0]], '', lesson.talk[q.talk][1]];
  return mineOf(lesson, q.type === 'tone' ? q.k : q.answer);
}

// 문제 하나를 그린다. next(맞혔는지)는 다음으로 가는 일, label(맞혔는지)은 그 버튼의 글
function question(id, lesson, q, { next, label }) {
  const [th, ko, tones, mean, spoken] = answerOf(lesson, q);
  const answerSound = spoken || th;
  const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
  const listen = (say) => {
    const box = sound(say);
    box.querySelector('.listen').dataset.say = '';
    return box;
  };
  // scored: 처음에 바로 맞혔을 때만 점수
  const finish = (right, chosen, scored = right) => {
    const sheet = el('div', { class: `sheet ${right ? 'yes' : 'told'}` },
      el('p', {}, el('b', {}, right ? '맞았어요!' : '아쉬워요. 정답은 이거예요.')),
      !right && chosen && el('p', { class: 'chosen' }, `고른 것: ${chosen}`),
      el('p', {}, el('span', { lang: 'th', class: 'answer' }, th), ` ${mean}`),
      tones ? reading(ko, tones) : el('p', { class: 'heard' }, ko),
      button(label(scored), () => next(scored), 'primary'));
    feedback.replaceChildren(sheet);
    feedback.style.height = `${sheet.offsetHeight}px`; // 화면 아래 고정된 답 칸에 보기가 가리지 않게
    speak(answerSound);
    sheet.querySelector('.primary').focus({ preventScroll: true });
    return sheet.offsetHeight;
  };
  // 글자를 못 읽어도 되게: 발음 보기. 소리를 낼 수 없으면 처음부터 보여 준다
  const peek = (say, text) => {
    const shown = () => (typeof text === 'string' ? el('p', { class: 'heard' }, text) : text);
    return showSound || !audible(say) ? shown() : button('발음 보기', (e) => { showSound = true; e.target.replaceWith(shown()); }, 'link');
  };
  const thaiBig = (text) => el('p', { class: 'thai', lang: 'th' }, text);

  if (q.type === 'write') {
    const input = el('input', { class: 'write', lang: 'th', inputmode: 'none', autocomplete: 'off', 'aria-label': '태국어 답 쓰기', oninput: (e) => { typed = e.target.value; check.disabled = !typed; } });
    const hint = el('p', { class: 'write-hint', role: 'status' });
    const set = (value) => { input.value = typed = value; check.disabled = !typed; };
    const keys = el('div', { class: 'keys' }, keysFor(lesson, th).map((ch) =>
      el('button', { type: 'button', lang: 'th', onclick: () => set(typed + ch) }, /[ัิ-ฺ็-๎]/.test(ch) ? `◌${ch}` : ch)),
      button('지우기', () => set(typed.slice(0, -1)), 'erase'));
    const check = button('확인', () => {
      const [mine, answer] = [normalize(typed), normalize(th)];
      const right = mine === answer;
      if (!right && ++tries < 2) {
        // 맞은 앞부분은 남기고 그다음부터 다시
        let same = 0;
        while (same < answer.length && mine[same] === answer[same]) same += 1;
        set(answer.slice(0, same));
        hint.textContent = same ? `앞의 ${same}글자는 맞아요. 그다음을 다시 써 봐요.` : '첫 글자부터 다시 볼까요? 소리를 한 번 더 들어 보세요.';
        return;
      }
      keys.remove();
      check.remove();
      hint.remove();
      input.readOnly = true;
      finish(right, typed, right && tries === 0);
    }, 'primary check');
    set(typed);
    return [el('p', { class: 'mean big' }, q.card ? '들은 대로 쓰세요' : writePrompt(q)),
      q.card && button('뜻 보기', (e) => e.target.replaceWith(el('p', { class: 'heard' }, mean)), 'link'), q.ko && el('p', { class: 'heard' }, ko), listen(answerSound),
      el('p', { class: 'muted' }, '글자를 눌러 태국어로 쓰세요. 왼쪽부터, 위아래 글자는 자음 다음에.'), input, hint, keys, check, feedback];
  }

  // 고르기 문제
  let ask;
  if (q.type === 'talk' || q.type === 'amount') {
    const [line, meaning] = lesson.talk[q.talk];
    ask = [el('div', { class: 'cue' }, cat('watmaew-waiting.png', q.type === 'amount' ? lesson.ask : `${q.cue}.`)),
      thaiBig(line), listen(line),
      el('div', { class: 'peek' }, peek(line, TALK_READ[line]), q.type === 'talk' && button('뜻 보기', (e) => e.target.replaceWith(el('p', { class: 'heard' }, meaning)), 'link'))];
  }
  const prompt = (text) => el('p', { class: 'muted' }, text);
  if (q.type === 'tone') ask = [prompt('이 말의 성조는?'), thaiBig(th), el('p', { class: 'heard' }, `${ko} (${mean})`), listen(answerSound)];
  if (q.type === 'say') ask = [prompt('태국어로 뭐라고 할까요?'), el('p', { class: 'mean big' }, `"${mean}"`)];
  if (q.type === 'hear') ask = [prompt('무슨 소리일까요?'), listen(answerSound), peek(answerSound, lesson.tone ? reading(ko, tones) : ko.replaceAll('-', ' '))];
  if (q.type === 'read') ask = [prompt(id === 'basic' ? '읽어 보세요. 무엇일까요?' : '읽어 보세요. 무슨 뜻일까요?'), thaiBig(th)];

  const optionLabel = (o) => {
    if (q.type === 'amount') return o;
    if (q.type === 'tone') return [contour(o), ` ${o}`];
    const [oth, oko, , omean] = mineOf(lesson, o);
    if (q.type === 'say' && id === 'basic') return el('span', { lang: 'th', class: 'solo' }, oth);
    if (q.type === 'say' || q.type === 'talk') return [el('b', {}, oko.replaceAll('-', '')), el('span', { lang: 'th' }, oth)];
    return omean;
  };
  // 성조 보기는 늘 같은 순서, 나머지는 섞는다
  const options = el('div', { class: `options${q.type === 'tone' ? ' tones' : ''}` }, (q.type === 'tone' ? q.options : shuffle(q.options)).map((o) => {
    const b = button(optionLabel(o), () => {
      const right = o === q.answer;
      const answer = options.querySelector(`[data-o="${q.answer}"]`);
      const chosen = b.innerText.trim().split('\n')[0];
      for (const other of options.children) other.disabled = true;
      answer.classList.add('right');
      answer.append(el('em', {}, '✓ 정답'));
      if (!right) {
        b.classList.add('wrong');
        b.append(el('em', {}, '✕ 고른 것'));
      }
      answer.style.scrollMarginBottom = `${finish(right, chosen) + 12}px`;
      answer.scrollIntoView({ block: 'nearest' });
    }, 'option');
    b.dataset.o = o;
    return b;
  }));
  return [...ask, options, feedback];
}

const replay = () => app.querySelector('[data-say]')?.click(); // 버튼을 누른 흐름 안이라 자동 재생이 된다

// 세션: 배우기(step 0), 10문제 퀴즈(step 1), 틀린 것만 한 번 더(n이 10 이상). 위치와 점수는 at[i]에 저장
function session(id, i) {
  const lesson = COURSES[id].lessons[i];
  const mine = state[id];
  const at = mine.at[i] || { step: 0, n: 0 };
  const go = (next) => {
    mine.at[i] = next;
    save();
    resetQuestion();
    show();
    replay();
  };

  if (at.step === 0) {
    const [th, ko, tones, mean, say] = mineOf(lesson, at.n);
    const last = at.n + 1 === lesson.phrases.length;
    const forward = () => {
      state.toneSeen = true; // 첫 카드에서만 펼쳐 둔다
      go(last ? { step: 1, n: 0, score: 0, again: [], fixed: [] } : { step: 0, n: at.n + 1 });
    };
    const note = state.gender === 'f' && lesson.title === '인사'
      ? '카는 여자가 문장 끝에 붙이는 공손한 말이에요. 평서문은 ค่ะ(내림), 질문은 คะ(높임). 남자는 크랍(ครับ)이에요.\n회화에서는 긴 모음도 짧게 적어요.'
      : lesson.note;
    const letter = th.length <= 3;
    const listen = sound(say || th);
    listen.querySelector('.listen').dataset.say = '';
    return [closeBar(at.n, lesson.phrases.length + 10), title(`${lesson.title} 배우기`),
      at.n === 0 && cat('watmaew-teaching.png', `${lesson.scene}. 소리 내서 따라 해 봐요.`),
      el('div', { class: `card${letter ? ' letter' : ''}` },
        el('p', { class: 'thai', lang: 'th' }, th), reading(ko, tones), el('p', { class: 'mean' }, mean)),
      listen,
      el('details', { class: 'note', open: at.n === 0 }, el('summary', {}, id === 'basic' ? '읽는 법' : '말 만드는 법'),
        note.split('\n').map((line) => el('p', {}, line))),
      toneGuide(),
      dock(at.n > 0 && button('이전', () => go({ step: 0, n: at.n - 1 }), 'back'),
        button(last ? '퀴즈 10문제 풀기' : '다음', forward, 'primary'))];
  }

  const quiz = buildQuiz(lesson);
  const { again = [], fixed = [] } = at;
  const retry = at.n >= quiz.length;
  const asked = retry ? again[at.n - quiz.length] : at.n;
  const after = (scored) => (retry ? { ...at, n: at.n + 1, fixed: scored ? [...fixed, asked] : fixed }
    : { ...at, n: at.n + 1, score: at.score + (scored ? 1 : 0), again: scored ? again : [...again, asked] });
  const more = (to) => to.n < quiz.length + (to.again || []).length;
  const next = (scored) => {
    const to = after(scored);
    if (!retry) saveMemo(mark(memo, `${id}-${i}-${asked}`, scored, dayOf()));
    if (more(to)) return go(to);
    const first = !mine.done.includes(i);
    if (first) mine.done.push(i);
    delete mine.at[i];
    save();
    resetQuestion();
    quiet();
    showReward(id, i, first, to, quiz);
  };
  const label = (scored) => {
    const to = after(scored);
    return !more(to) ? '결과 보기' : to.n === quiz.length ? '틀린 것 다시 풀기' : '다음 문제';
  };
  return [closeBar(lesson.phrases.length + at.n, lesson.phrases.length + quiz.length + again.length),
    title(retry ? `틀린 것만 한 번 더 ${at.n - quiz.length + 1} / ${again.length}` : `퀴즈 ${at.n + 1} / ${quiz.length}`),
    ...question(id, lesson, quiz[asked], { next, label })];
}

// 한 문제씩 푸는 모음 셋. 문제는 [코스, 세션, 문제, 기록 열쇠]
const DRILLS = {
  // 섞어서 복습: 끝낸 세션에서 5문제. 기록이 없다
  review: {
    name: '복습', end: '복습 끝!', say: '잊을 만할 때 또 봐요. 그게 제일 오래 남아요.',
    list: () => shuffle(state[state.course].done.flatMap((i) => buildQuiz(COURSES[state.course].lessons[i])
      .filter((q) => ['say', 'hear', 'read', 'tone'].includes(q.type)).map((q) => [state.course, COURSES[state.course].lessons[i], q]))).slice(0, 5),
  },
  // 어제까지 틀린 문제. 맞히면 목록에서 빠지고, 또 틀리면 내일 다시 나온다
  again: {
    name: '틀린 문제', end: '다시 풀기 끝!', say: '맞힌 문제는 뺐어요. 또 틀린 문제는 내일 다시 물어볼게요.',
    list: () => dueMissed(memo, dayOf()).slice(0, 10).map((key) => {
      const [id, i, n] = key.split('-');
      const lesson = COURSES[id].lessons[i];
      return [id, lesson, buildQuiz(lesson)[n], key];
    }),
  },
  // 받아쓰기 시험: 두 코스에서 배운 말을 듣고 쓴다. 소리를 낼 수 있는 말만
  exam: {
    name: '받아쓰기', end: '받아쓰기 끝!', say: '듣고 쓸 수 있으면 진짜 아는 거예요.',
    list: () => {
      const cards = Object.entries(COURSES).flatMap(([id, c]) => state[id].done.flatMap((i) => c.lessons[i].phrases.map((p) => [...learner(p, state.gender).slice(0, 4), p[4], id, i])));
      return shuffle(dictatable(cards).filter(([th, , , , say]) => audible(say || th))).slice(0, 5)
        .map(([th, ko, tones, mean, say, id, i]) => [id, COURSES[id].lessons[i], { type: 'write', answer: th, card: [th, ko, tones, mean, say] }]);
    },
  },
};
let deck = null;
function drill(kind) {
  const { name, end, say, list } = DRILLS[kind];
  deck = deck || { n: 0, right: 0, missed: [], list: list() };
  const total = deck.list.length;
  const next = (scored) => {
    const [, lesson, q, key] = deck.list[deck.n];
    if (scored) deck.right += 1;
    else deck.missed.push([answerOf(lesson, q), false]);
    if (key) saveMemo(mark(memo, key, scored, dayOf()));
    deck.n += 1;
    if (kind === 'exam' && deck.n === total) saveMemo({ ...memo, exam: dayOf() });
    resetQuestion();
    quiet();
    show();
    replay();
  };
  if (deck.n >= total) {
    return [title(total ? end : '지금은 풀 문제가 없어요'),
      total > 0 && el('p', { class: 'mean big' }, `${total}문제 중 ${deck.right}개 맞았어요`),
      cat('giggle.webp', total ? say : kind === 'again' ? '틀린 문제는 다음 날 여기서 다시 물어볼게요.' : '세션 하나를 먼저 끝내 봐요.'),
      ...missedList(deck.missed),
      dock(el('a', { class: total && kind !== 'again' ? 'back' : 'primary', href: '#' }, '홈으로'), total > 0 && kind !== 'again' && button('5문제 더', () => { deck = null; show(); replay(); }, 'primary'))];
  }
  const [id, lesson, q] = deck.list[deck.n];
  return [closeBar(deck.n, total), title(`${name} ${deck.n + 1} / ${total}`),
    ...question(id, lesson, q, { next, label: () => (deck.n + 1 < total ? '다음 문제' : '결과 보기') })];
}

const missedList = (missed) => (missed.length ? [el('h2', {}, '눌러서 다시 듣기'),
  el('ul', { class: 'missed' }, missed.map(([[th, ko, , mean, say], right]) => el('li', {},
    button([el('span', { lang: 'th' }, th), el('b', {}, (ko || '').replaceAll('-', '')), el('span', {}, mean), right && el('em', {}, '✓ 다시 맞힘')], () => speak(say || th)))))] : []);

// 서버 없이 폰을 울리는 방법: 내일 저녁 8시 일정을 캘린더에 넣는다
function addReminder() {
  const file = URL.createObjectURL(new Blob([reminder(location.origin + location.pathname)], { type: 'text/calendar' }));
  el('a', { href: file, download: 'watmaew.ics' }).click();
  setTimeout(() => URL.revokeObjectURL(file), 60000);
}

function showReward(id, i, first, { score, again = [], fixed = [] }, quiz) {
  const lesson = COURSES[id].lessons[i];
  // 같은 글자를 고르기와 쓰기에서 모두 틀렸으면 한 줄로
  const missed = again.map((n) => [answerOf(lesson, quiz[n]), fixed.includes(n)])
    .filter(([card], k, all) => all.findIndex(([other]) => other[0] === card[0]) === k);
  app.replaceChildren(...[
    title(`10문제 중 ${score}개 맞았어요`),
    el('div', { class: 'reward' }, PIECES[i].map((p) => pieceSvg(id, p, 'reward'))),
    cat('giggle.webp', first ? `"${lesson.title}" 끝! 퍼즐 조각 4개를 받았어요.` : '복습 끝! 이 조각들은 이미 가지고 있어요.'),
    ...missedList(missed),
    again.length > 0 && el('p', { class: 'muted' }, `틀린 ${again.length}문제는 내일 홈에서 다시 물어볼게요.`),
    again.length > 0 && button('내일 저녁 8시 알림을 캘린더에 넣기', addReminder, 'remind'),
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
  const owned = mine.done.flatMap((i) => PIECES[i]).filter((p) => !mine.board.includes(p));
  // "인사 2번"처럼 어느 세션의 몇 번째 조각인지
  const name = (piece) => {
    const i = PIECES.findIndex((four) => four.includes(piece));
    return `${course.lessons[i].title} ${PIECES[i].indexOf(piece) + 1}번`;
  };
  const wrong = mine.board.filter((piece, slot) => piece !== null && piece !== slot).length;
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
    const other = Object.keys(COURSES).find((key) => key !== id);
    return [back, title('완성!'), doneArt(id), cat('giggle.webp', course.done), credit(id),
      dock(solved(state[other].board) ? el('a', { class: 'primary', href: '#' }, '홈으로')
        : button(`${COURSES[other].name} 퍼즐 하러 가기`, () => { state.course = other; save(); location.hash = ''; }, 'primary'))];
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
      : owned.length ? '조각을 누른 다음 자리를 누르세요.'
        : !wrong ? '잘 맞았어요. 다음 조각을 모아 봐요.' : `자리가 다른 조각이 ${wrong}개 있어요. 눌러서 옮겨 보세요.`;
  const next = course.lessons.findIndex((_, i) => !mine.done.includes(i));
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
    !owned.length && next >= 0 && dock(el('a', { class: 'back', href: '#' }, '홈으로'), el('a', { class: 'primary', href: `#${id}-${next}` }, `다음: ${course.lessons[next].title}`)),
  ];
}

function render() {
  const m = location.hash.match(/^#(basic|talk)-([0-8])$/);
  if (m) state.course = m[1];
  if (location.hash === '#login' && (account.loggedIn || !SERVER)) history.replaceState(null, '', '#');
  const view = location.hash === '#login' ? loginView() : !state.gender ? chooser() : m ? session(m[1], Number(m[2])) : location.hash === '#puzzle' ? puzzle() : DRILLS[location.hash.slice(1)] ? drill(location.hash.slice(1)) : home();
  const key = document.activeElement?.dataset.key;
  app.replaceChildren(...view.filter(Boolean));
  if (key) app.querySelector(`[data-key="${key}"]`)?.focus();
  document.title = location.hash.length > 1 ? `${app.querySelector('h1').textContent} | 왓메우 태국어` : '왓메우 태국어';
}
const show = () => { render(); scrollTo(0, 0); app.querySelector('h1')?.focus({ preventScroll: true }); };

addEventListener('hashchange', () => {
  picked = null;
  deck = null;
  resetQuestion();
  quiet();
  show();
  app.querySelector('[data-say]')?.click();
});
synth?.addEventListener?.('voiceschanged', () => { if (thaiVoice()) document.querySelectorAll('.voice-hint').forEach((h) => h.remove()); });
synth?.getVoices(); // 목록을 미리 불러온다
addEventListener('online', push);
pull().finally(render);
