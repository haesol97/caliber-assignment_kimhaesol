# 왓메우 태국어

태국에서 일하는 한국인 1명을 위한 태국어 학습 웹앱입니다. 어학당에 갈 시간이 없고 영어로 설명하는
태국어가 어려운 사람이, 한국어 설명으로 태국 글자와 생활 태국어를 배웁니다. 남성/여성 말투를 고를 수 있고, 세션 끝의 10문제를 풀면 퍼즐 조각 하나를 받습니다.

## 실행
Node 24 이상.
```
node serve.js
```
http://localhost:8765 를 엽니다. 빌드 과정과 의존성은 없습니다. 로컬 계정은 `data/local.db`에 저장됩니다.

## 배포 (Cloudflare Workers + D1)
아직 배포하지 않았습니다.
```
npx wrangler d1 create watmaew-thai
npx wrangler d1 execute watmaew-thai --remote --file=schema.sql
npx wrangler deploy
```
첫 명령이 알려 주는 `database_id`를 `wrangler.toml`에 적은 뒤 나머지를 실행합니다.

## 음성
태국어 음성은 `voice.mjs`가 Google Gemini TTS로 만들어 `public/audio/`에 mp3로 둡니다. 남성 말투는 남자 목소리, 나머지는 여자 목소리입니다.
Gemini API 키(실행하면 물어봅니다)와 ffmpeg가 필요하고, 이미 만든 음성은 건너뜁니다. 학습 내용을 고쳤으면 다시 실행합니다. 무료 한도는 요청 수로 세므로 24개씩 묶어 읽히고 긴 쉼에서 자릅니다. 받은 원본은 `voice-raw/`(git 제외)에 남습니다.
```
node voice.mjs
```
2026-12-23 기준으로 261개 중 59개(남성 말투 문장 60개 중 47개 포함)를 만들었습니다. Gemini 무료 한도(하루 10번 요청) 때문이며, 유료로 바꾸지 않았습니다. 음성 파일이 없는 글은 기기의 태국어 음성으로 읽습니다.

## 테스트
```
node --test
```

## 참고
- 설계: [docs/design.md](docs/design.md)
- 왓메우는 제작자의 기존 캐릭터이며 이번 과제 전에 만든 이미지입니다.
- 태국어 내용은 AI가 만들고 별도의 AI 검수를 거쳤습니다. 태국인 확인은 아직이며, 물어볼 것은 [docs/native-check.md](docs/native-check.md)에 있습니다.

## 사진 출처
퍼즐 그림은 Wikimedia Commons의 Supanut Arunoprayote 사진을 정사각형으로 잘라 크기를 줄인 것입니다. 원본 라이선스는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다.
- `public/img/arun.jpg`: [Phra Prang Wat Arun during day](https://commons.wikimedia.org/wiki/File:Phra_Prang_Wat_Arun_during_day.jpg)
- `public/img/palace.jpg`: [The Three Chedis, Wat Phra Kaew](https://commons.wikimedia.org/wiki/File:The_Three_Chedis,_Wat_Phra_Kaew.jpg)
