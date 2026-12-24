// 학습 음성 만들기: node voice.mjs (ffmpeg 필요. Gemini API 키는 물어보거나 GEMINI_API_KEY에서 읽는다). 앱은 이 파일 없이 돌아간다
// 이미 만든 음성은 건너뛰므로, 한도에 걸리면 나중에 그대로 다시 실행하면 된다.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import content from './public/lessons.js';
import SCRIPT from './public/script.js';
import quiz from './public/quiz.js';

const MODEL = 'gemini-3.8-flash-tts';
const STYLE = 'native Bangkok Thai speaker, clear and friendly, unhurried, precise tones, like a language teacher';
const OUT = fileURLToPath(new URL('./public/audio/', import.meta.url));
const KEEP = fileURLToPath(new URL('./voice-raw/', import.meta.url)); // 받은 원본. git에 넣지 않는다
const GROUP = 24; // 한 번에 읽힐 글 수

// 앱이 소리 내는 글 전부
export function texts() {
  const all = new Set();
  for (const lesson of [...content.LESSONS, ...SCRIPT]) {
    for (const gender of ['m', 'f']) for (const phrase of lesson.phrases) {
      const [th, , , , say] = quiz.learner(phrase, gender);
      all.add(say || th);
    }
    for (const [th] of lesson.talk || []) all.add(th);
    for (const [th] of lesson.write) all.add(lesson.phrases.find((p) => p[0] === th)?.[4] || th);
  }
  all.add('ค่ะ'); // 여성 말투에서 ครับ 쓰기 문제를 대신한다
  // 말투가 드러나지 않는 글은 남자 목소리('m|글')로도 만든다
  const neutral = [...all].filter((text) => !/ครับ|ค่ะ|คะ/.test(text)).map((text) => `m|${text}`);
  return [...all, ...neutral];
}
const plain = (key) => key.replace(/^m\|/, '');
// ครับ과 'm|글'은 남자 목소리, 나머지는 여자 목소리
const voiceOf = (key) => (key.startsWith('m|') || key.includes('ครับ') ? 'Iapetus' : 'Erinome');
export const fileOf = (key) => createHash('sha1').update([MODEL, STYLE, voiceOf(key), plain(key)].join('|')).digest('hex').slice(0, 12);

// 키는 화면에도 파일에도 남기지 않는다. 그냥 Enter를 누르면 복사해 둔 키를 읽는다 (Windows)
const isKey = (text) => /^(AQ\.|AIza)[\w.-]{20,}$/.test(text);
const copied = () => (spawnSync('powershell', ['-NoProfile', '-Command', 'Get-Clipboard -Raw'], { encoding: 'utf8' }).stdout || '').trim();
const askOnce = () => new Promise((done) => {
  process.stdout.write('Gemini API 키를 복사한 다음, 여기를 클릭하고 Enter만 누르세요: ');
  const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_, __, next) => next() }), terminal: true });
  rl.on('SIGINT', () => process.exit(1));
  rl.question('', (key) => { rl.close(); console.log(); done(key.trim() || copied()); });
});
async function askKey() {
  for (;;) {
    const key = await askOnce();
    if (isKey(key)) { console.log('키를 받았어요. 음성을 만들기 시작해요.'); return key; }
    console.log('복사된 내용이 키가 아니에요. 키 페이지에서 복사 버튼을 다시 눌러 주세요.');
  }
}

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
// 무료 한도는 요청 수로 세므로 여러 글을 긴 쉼으로 띄워 한 번에 읽힌다. 마지막 글을 빠뜨릴 때가 있어 버릴 글을 끝에 하나 붙인다. 받은 소리(base64 WAV)들을 돌려준다
async function speech(group) {
  for (let tries = 0; ; tries++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        model: MODEL,
        input: [{ type: 'user_input', content: [...group, group[0]].map(plain).map((text) => ({ type: 'text', text: `${text} <long pause>`, annotations: [{ type: 'speech_metadata', style: STYLE }] })) }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: voiceOf(group[0]) }] },
      }),
    });
    let detail = '';
    if (res.ok) {
      const { steps = [] } = await res.json();
      const audio = steps.filter((s) => s.type === 'model_output').flatMap((s) => s.content).filter((c) => c.type === 'audio' && c.data);
      if (audio.length) return audio.map((c) => c.data);
    } else {
      detail = await res.text();
      if (res.status !== 429 && res.status < 500) throw new Error(`${res.status} ${detail}`);
    }
    if (tries === (res.status === 429 ? 10 : 3)) throw new Error(`${res.status === 429 ? '무료 한도에 걸렸어요. 나중에 다시 실행하면 이어서 만들어요.' : `음성을 받지 못했어요 (${res.status}).`}\n${detail}`);
    if (res.status === 429 && !tries) console.log(`한도에 걸려 1분씩 기다려요. 그대로 두세요. ${detail.match(/"quotaId": *"([^"]+)/)?.[1] || detail.slice(0, 300)}`);
    await wait(res.status === 429 ? 60 : 20 * (tries + 1));
  }
}

function ffmpeg(args, input) {
  const run = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 2 ** 28 });
  if (run.status !== 0) throw new Error(`ffmpeg: ${run.error?.message || run.stderr}`);
  return run.stdout;
}
const RATE = 24000;
const RAW = ['-f', 's16le', '-ar', String(RATE), '-ac', '1'];
const decode = (wav) => { const b = ffmpeg(['-i', 'pipe:0', ...RAW, 'pipe:1'], wav); return new Int16Array(new Uint8Array(b).buffer, 0, b.length >> 1); };

// 가장 긴 쉼 count-1곳에서 자른다. 글 사이 쉼과 글 안의 쉼이 뚜렷이 다르지 않으면 짐작하지 않고 멈춘다
export function split(pcm, count) {
  const size = RATE / 100; // 10ms
  const level = Array.from({ length: Math.floor(pcm.length / size) }, (_, i) => Math.sqrt(pcm.subarray(i * size, (i + 1) * size).reduce((sum, v) => sum + v * v, 0) / size));
  const floor = level.reduce((a, b) => Math.max(a, b), 0) * 0.02;
  const runs = [];
  level.forEach((v, i) => { if (v <= floor) return; if (runs.at(-1)?.[1] === i) runs.at(-1)[1]++; else runs.push([i, i + 1]); });
  const loud = runs.filter(([a, b]) => b - a >= 5); // 50ms보다 짧은 잡음은 뺀다
  const gaps = loud.slice(1).map(([start], i) => [loud[i][1], start]).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  const [least, next] = [gaps[count - 2], gaps[count - 1]].map((g) => (g ? g[1] - g[0] : 0));
  if (!loud.length || (count > 1 && (least < 40 || least < next * 1.3))) throw new Error(`${count}개로 자를 수 없어요 (쉼 ${least * 10}ms, 그다음 ${next * 10}ms).`);
  const cuts = gaps.slice(0, count - 1).map(([a, b]) => Math.round((a + b) / 2) * size).sort((a, b) => a - b);
  return [0, ...cuts].map((at, i) => pcm.subarray(at, cuts[i] ?? pcm.length));
}

// 앞뒤 무음을 자르고 크기를 맞춰 mp3로
function saveMp3(pcm, file) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05';
  const filter = `${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2,apad=pad_dur=0.15`;
  ffmpeg([...RAW, '-i', 'pipe:0', '-af', filter, '-ar', '24000', '-ac', '1', '-b:a', '64k', file], Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength));
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(KEEP, { recursive: true });
  const all = texts();
  const path = (text) => `${OUT}${fileOf(text)}.mp3`;
  const has = (text) => existsSync(path(text));
  let problem;
  // 받아 둔 원본 하나를 잘라 저장한다. 모두 잘린 뒤에만 파일을 쓴다
  const save = ({ group, audio }) => {
    const sounds = audio.map((data) => decode(Buffer.from(data, 'base64')));
    let parts = sounds;
    if (sounds.length === 1) try { parts = split(sounds[0], group.length + 1); } catch { parts = split(sounds[0], group.length); }
    if (parts.length < group.length) throw new Error(`글 ${group.length}개에 소리 ${parts.length}개가 왔어요.`);
    group.forEach((text, i) => { saveMp3(parts[i], path(text)); console.log(text); });
  };
  // 자르지 못한 원본은 남겨 두고 다음 묶음으로 간다
  const trySave = (kept) => { try { save(kept); } catch (error) { console.log(error.message); } };
  try {
    for (const name of readdirSync(KEEP)) {
      const kept = JSON.parse(readFileSync(KEEP + name));
      if (kept.group.some((text) => all.includes(text) && !has(text))) trySave(kept);
    }
    const todo = all.filter((text) => !has(text));
    const groups = ['Iapetus', 'Erinome'].flatMap((voice) => {
      const own = todo.filter((text) => voiceOf(text) === voice);
      return Array.from({ length: Math.ceil(own.length / GROUP) }, (_, i) => own.slice(i * GROUP, (i + 1) * GROUP));
    });
    if (groups.length && !process.env.GEMINI_API_KEY && process.stdin.isTTY) process.env.GEMINI_API_KEY = await askKey();
    if (groups.length && !process.env.GEMINI_API_KEY) throw new Error('Gemini API 키가 없어요.');
    for (const group of groups) {
      const kept = { group, audio: await speech(group) };
      writeFileSync(`${KEEP}${fileOf(group.join('|'))}.json`, JSON.stringify(kept));
      trySave(kept);
    }
    if (!all.every(has)) throw new Error('못 만든 음성이 있어요. 다시 실행하면 그것만 만들어요.');
  } catch (error) { problem = error; }
  const made = Object.fromEntries(all.filter(has).map((text) => [text, fileOf(text)]));
  // 더 쓰지 않는 음성은 다 만든 뒤에만 지운다
  if (!problem) for (const name of readdirSync(OUT)) if (!Object.values(made).includes(name.replace('.mp3', ''))) rmSync(OUT + name);
  writeFileSync(new URL('./public/voice.js', import.meta.url),
    `// voice.mjs가 만든 파일. 글: audio/ 안의 mp3 이름\nconst VOICE = ${JSON.stringify(made, null, 1)};\nif (typeof module !== 'undefined') module.exports = VOICE;\n`);
  console.log(`음성 ${Object.keys(made).length}/${all.length}개`);
  if (problem) throw problem;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
