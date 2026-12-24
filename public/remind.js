// 다음 날 복습, 받아쓰기 시험 날짜, 캘린더 알림. 화면과 무관한 순수 함수만 둔다.
// 기록: missed는 { '코스-세션-문제번호': 틀린 날 }, exam은 마지막 시험 날. 날은 이 기기의 날짜를 센 정수
const EXAM_EVERY = 2;
const dayOf = (date = new Date()) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
const emptyMemo = () => ({ missed: {}, exam: null });
const isMemo = (m) => Boolean(m && m.missed && typeof m.missed === 'object' && (m.exam === null || Number.isInteger(m.exam))
  && Object.entries(m.missed).every(([key, day]) => /^(basic|talk)-[0-8]-[0-9]$/.test(key) && Number.isInteger(day)));

// 맞히면 지우고, 틀리면 오늘 날짜로 적어 다음 날 다시 묻는다
function mark(memo, key, right, today) {
  const missed = { ...memo.missed };
  if (right) delete missed[key];
  else missed[key] = today;
  return { ...memo, missed };
}
// 어제나 그 전에 틀린 문제, 오래된 것부터
const dueMissed = (memo, today) => Object.keys(memo.missed).filter((key) => memo.missed[key] < today).sort((a, b) => memo.missed[a] - memo.missed[b]);
// 시험까지 남은 날. 0이면 오늘이 시험 날
const examIn = (memo, today) => (memo.exam === null ? 0 : Math.max(0, memo.exam + EXAM_EVERY - today));

// 받아쓰기에 낼 말: 소리가 같은 다른 말이 있으면 들어서는 구분할 수 없으니 뺀다
const dictatable = (cards) => cards.filter(([th, ko, tones], i) => th.length <= 18
  && !cards.some((other, j) => j !== i && other[0] !== th && other[1].replaceAll('-', '') === ko.replaceAll('-', '') && other[2] === tones));

// 다음 날 저녁 8시에 울리는 캘린더 일정(.ics). 시간대를 적지 않아 폰의 현지 시각으로 울린다
function reminder(url, now = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const day = `${next.getFullYear()}${two(next.getMonth() + 1)}${two(next.getDate())}`;
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//watmaew-thai//KO', 'BEGIN:VEVENT', `UID:${day}@watmaew-thai`, `DTSTAMP:${stamp}`,
    `DTSTART:${day}T200000`, `DTEND:${day}T201000`, 'SUMMARY:왓메우: 틀린 문제 다시 풀기', `URL:${url}`, `DESCRIPTION:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:왓메우', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { dayOf, emptyMemo, isMemo, mark, dueMissed, examIn, dictatable, reminder };
