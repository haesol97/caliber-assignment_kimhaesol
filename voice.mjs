// 학습 음성 만들기: node voice.mjs (ffmpeg 필요. Gemini API 키는 물어보거나 GEMINI_API_KEY에서 읽는다). 앱은 이 파일 없이 돌아간다
// 이미 만든 음성은 건너뛰므로, 한도에 걸리면 나중에 그대로 다시 실행하면 된다.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import content from './public/lessons.js';
import SCRIPT from './public/script.js';
import quiz from './public/quiz.js';

const MODEL = 'gemini-3.8-flash-tts';
const STYLE = 'native Bangkok Thai speaker, clear and friendly, unhurried, precise tones, like a language teacher';
const OUT = fileURLToPath(new URL('./public/audio/', import.meta.url));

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
  return [...all];
}
// ครับ은 남자 목소리, 나머지는 여자 목소리
const voiceOf = (text) => (text.includes('ครับ') ? 'Iapetus' : 'Erinome');
export const fileOf = (text) => createHash('sha1').update([MODEL, STYLE, voiceOf(text), text].join('|')).digest('hex').slice(0, 12);

// 키는 화면에도 파일에도 남기지 않는다
const askKey = () => new Promise((done) => {
  process.stdout.write('Gemini API 키를 붙여 넣고 Enter (화면에는 안 보여요): ');
  const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_, __, next) => next() }), terminal: true });
  rl.question('', (key) => { rl.close(); console.log(); done(key.trim()); });
});

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
async function speech(text) {
  for (let tries = 0; ; tries++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        model: MODEL,
        input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: STYLE }] }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: voiceOf(text) }] },
      }),
    });
    if (res.ok) {
      const { steps = [] } = await res.json();
      const audio = steps.filter((s) => s.type === 'model_output').flatMap((s) => s.content).find((c) => c.type === 'audio');
      if (audio?.data) return Buffer.from(audio.data, 'base64');
    } else if (res.status !== 429 && res.status < 500) throw new Error(`${res.status} ${await res.text()}`);
    if (tries === 3) throw new Error(res.status === 429 ? '무료 한도에 걸렸어요. 나중에 다시 실행하면 이어서 만들어요.' : `음성을 받지 못했어요 (${res.status}).`);
    await wait(20 * (tries + 1));
  }
}

// 앞뒤 무음을 자르고 크기를 맞춰 mp3로
function saveMp3(wav, file) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05';
  const filter = `${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2,apad=pad_dur=0.15`;
  const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', 'pipe:0', '-af', filter, '-ar', '24000', '-ac', '1', '-b:a', '64k', file], { input: wav });
  if (run.status !== 0) throw new Error(`ffmpeg: ${run.error?.message || run.stderr}`);
}

async function main() {
  if (!process.env.GEMINI_API_KEY && process.stdin.isTTY) process.env.GEMINI_API_KEY = await askKey();
  if (!process.env.GEMINI_API_KEY) throw new Error('Gemini API 키가 없어요.');
  mkdirSync(OUT, { recursive: true });
  const all = texts();
  const has = (text) => existsSync(`${OUT}${fileOf(text)}.mp3`);
  const todo = all.filter((text) => !has(text));
  let problem;
  // 4개씩 동시에. 하나라도 실패하면 새 요청은 멈춘다
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (todo.length && !problem) {
      const text = todo.shift();
      const file = `${OUT}${fileOf(text)}.mp3`;
      try { saveMp3(await speech(text), file); console.log(text); } catch (error) { problem = error; rmSync(file, { force: true }); }
    }
  }));
  const made = Object.fromEntries(all.filter(has).map((text) => [text, fileOf(text)]));
  // 더 쓰지 않는 음성은 다 만든 뒤에만 지운다
  if (!problem) for (const name of readdirSync(OUT)) if (!Object.values(made).includes(name.replace('.mp3', ''))) rmSync(OUT + name);
  writeFileSync(new URL('./public/voice.js', import.meta.url),
    `// voice.mjs가 만든 파일. 글: audio/ 안의 mp3 이름\nconst VOICE = ${JSON.stringify(made, null, 1)};\nif (typeof module !== 'undefined') module.exports = VOICE;\n`);
  console.log(`음성 ${Object.keys(made).length}/${all.length}개`);
  if (problem) throw problem;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
