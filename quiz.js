// 말투, 성조 계산, 퀴즈 구성. 화면과 무관한 순수 함수만 둔다.
// 문장 형식: [태국어, 한글 발음, 성조, 뜻, 읽어 줄 글(없으면 태국어)]

// 여성 말투: 끝의 ครับ을 평서문은 ค่ะ(내), 질문은 คะ(높)로. 질문인지는 뜻의 물음표로 안다.
function learner(phrase, gender) {
  const [th, ko, tones, mean, ...rest] = phrase;
  if (gender !== 'f' || !th.endsWith('ครับ')) return phrase;
  const ask = mean.endsWith('?');
  return [th.slice(0, -4) + (ask ? 'คะ' : 'ค่ะ'), ko.replace(/크랍$/, '카'), tones.slice(0, -1) + (ask ? '높' : '내'), mean, ...rest];
}

// 한 음절의 성조. 이 앱의 예시 범위만 다룬다(선행 자음 อ, 불규칙어는 제외).
const MID = 'กจฎฏดตบปอ';
const HIGH = 'ขฃฉฐถผฝศษสห';
const STOP = 'กขคฆจฉชซฌฎฏฐฑฒดตถทธบปผฝพฟภศษส';
function toneOf(word) {
  const mark = (word.match(/[่-๋]/) || [''])[0];
  const chars = word.replace(/[่-๋]/g, '');
  let body = chars.replace(/^[เแโไใ]/, '');
  let cls = MID.includes(body[0]) ? 'mid' : HIGH.includes(body[0]) ? 'high' : 'low';
  if (body[0] === 'ห' && 'งญนมยรลว'.includes(body[1] || ' ')) body = body.slice(1); // ห นำ: 고자음 취급
  const rest = body.slice(1);
  const last = rest.slice(-1);
  const glide = /^[ไใ]/.test(chars) || rest.includes('ำ') || (chars[0] === 'เ' && rest.endsWith('า'));
  const final = /[ก-ฮ]/.test(last) && last !== 'อ' ? last : '';
  const short = /[ะัิึุ็]/.test(rest) || (final && !/[าีืูอ]/.test(rest) && !/^[เแโ]/.test(chars));
  const dead = !glide && (final ? STOP.includes(final) : /[ะิึุ]$/.test(rest));
  if (mark === '๊') return '높';
  if (mark === '๋') return '올';
  if (mark === '่') return cls === 'low' ? '내' : '낮';
  if (mark === '้') return cls === 'low' ? '높' : '내';
  if (!dead) return cls === 'high' ? '올' : '평';
  if (cls !== 'low') return '낮';
  return short ? '높' : '내';
}

// 손으로 친 답 비교: 공백, เ 두 번, 성조 부호를 모음보다 먼저 친 경우를 맞춘다
const normalize = (text) => text.replace(/\s/g, '').replace(/เเ/g, 'แ').replace(/ํา/g, 'ำ')
  .replace(/([่-๋])([ัิ-ู็])/g, '$2$1').replace(/ำ([่-๋])/g, '$1ำ');

// 헷갈리는 보기부터: 낱글자는 낱글자끼리, 같거나 모양과 소리가 비슷한 글자가 많은 순
const TWINS = ['กคขถภ', 'ดตคท', 'บปษ', 'ผพฝฟภ', 'ถทธ', 'จฉช', 'สซศษ', 'รลว', 'งนมณ', 'ยญ', 'หฮ', 'าะำ', 'ีิึื', 'ุู', 'เแ', 'โไใ', 'อฮ'];
const near = (x, y) => TWINS.some((t) => t.includes(x) && t.includes(y));
const likeness = (a, b) => ((a.length === 1) === (b.length === 1) ? 10 : 0)
  + [...new Set(a)].reduce((n, ch) => n + (b.includes(ch) ? 2 : [...b].some((y) => near(ch, y)) ? 1 : 0), 0);

// k번 문장의 보기 4개. 소리, 뜻, 글자가 같은 것은 빼서 정답이 하나만 남는다
function choices(phrases, k, count = 4) {
  const [th, ko, tones, mean] = phrases[k];
  const others = phrases.map((_, j) => j).filter((j) => {
    const p = phrases[j];
    return j !== k && p[0] !== th && p[3].split(' (')[0] !== mean.split(' (')[0] && !(p[1] === ko && p[2] === tones);
  }).sort((a, b) => likeness(th, phrases[b][0]) - likeness(th, phrases[a][0]) || a - b);
  return [k, ...others.slice(0, count - 1)];
}

// 세션이 끝나면 10문제. 앞 7개는 고르기, 뒤 3개는 직접 쓰기. 문제 순서는 항상 같다
function buildQuiz(lesson) {
  const len = lesson.phrases.length;
  // 상황 문제의 정답으로 나올 문장은 뒤로 미뤄 같은 문장이 두 번 나오지 않게 한다
  const spread = (lesson.order || [0, 2, 4, 6, 1, 3, 5, 7, 8, 9]).filter((i) => i < len);
  const asked = (lesson.talk || []).map((t) => t[2]);
  const plain = spread.filter((i) => !lesson.tone?.includes(i));
  const pick = [...plain.filter((i) => !asked.includes(i)), ...plain.filter((i) => asked.includes(i))];
  const types = lesson.talk ? ['say', 'hear', 'talk', 'say', 'talk', 'hear', 'talk']
    : lesson.tone ? ['tone', 'hear', 'read', 'tone', 'hear', 'read', 'tone']
      : ['read', 'hear', 'say', 'read', 'hear', 'say', 'read'];
  let talked = 0, used = 0, toned = 0;
  const choose = types.map((type) => {
    if (type === 'talk') {
      const [, , answer, cue] = lesson.talk[talked];
      const n = talked++;
      if (lesson.amounts) {
        return { type: 'amount', talk: n, answer, options: [answer, ...lesson.amounts.filter((a) => a !== answer).slice(0, 3)] };
      }
      return { type, talk: n, answer, cue, options: choices(lesson.phrases, answer) };
    }
    if (type === 'tone') {
      const k = lesson.tone[toned++]; // 성조 문제로 낼 문장 번호
      return { type, k, answer: lesson.phrases[k][2], options: [...'평낮내높올'] };
    }
    const k = pick[used++];
    return { type, k, answer: k, options: choices(lesson.phrases, k) };
  });
  return [...choose, ...lesson.write.map(([text, prompt, ko]) => ({ type: 'write', answer: text, prompt, ko }))];
}

// 쓰기 자판: 답에 든 글자와 헷갈릴 글자 5개
function keysFor(lesson, answer) {
  const need = [...new Set(answer.replace(/\s/g, ''))];
  const extra = [...new Set([...lesson.phrases.map((p) => p[0]).join(''), ...'กคดตนมาีะ่้'])]
    .filter((ch) => ch.trim() && !need.includes(ch)).slice(0, 5);
  return [...need, ...extra].sort();
}

if (typeof module !== 'undefined') module.exports = { learner, toneOf, normalize, choices, buildQuiz, keysFor };
