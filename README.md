# 캘리버과제_김해솔: 왓메우 태국어

과제: 실제 사용자 1명의 문제 해결

## 왜 이 문제를 골랐나
태국에서 직장을 다니는 한국인 지인이 태국어를 배우고 싶지만 맞는 방법이 없다고 불편을 말했습니다. 네 가지 이유로 이 문제를 골랐습니다.

1. **불편을 겪는 사람이 분명합니다.** 상상한 사용자가 아니라 실제로 태국에 사는 한 사람입니다. 가까운 사이라 만든 것을 바로 보여 주고 의견을 들어 고칠 수 있습니다.
2. **지금 있는 방법이 이 사람에게 맞지 않습니다.** 어학당은 직장 때문에 갈 시간이 없습니다. 영어로 설명하는 태국어는 이해하기가 훨씬 어렵습니다. 듀오링고에는 태국어 과정이 없습니다.
3. **작게 만들어도 바로 쓸 수 있습니다.** 택시, 식당, 직장처럼 매일 겪는 상황의 말부터 한국어로 배우면, 하루 10분 안팎으로도 시작할 수 있다고 봤습니다.
4. **다른 언어와 다른 사용자로 넓힐 수 있습니다.** 배울 내용이 퀴즈, 복습, 퍼즐과 따로 나뉘어 있어, 내용을 바꾸면 다른 언어에도 같은 흐름을 쓸 수 있습니다(성조나 글자 읽기처럼 언어마다 다른 부분은 새로 만들어야 합니다). 고양이 마스코트와 퍼즐이 있어 어린아이의 관심을 끌기에도 좋다고 봅니다. 아직 아이에게 써 보게 하지는 않았습니다.

## 1. 배포 링크
https://haesol97.github.io/caliber-assignment_kimhaesol/

휴대폰에서 가입 없이 바로 쓸 수 있습니다. "생활 회화"의 "인사"를 열면 배우기, 퀴즈, 퍼즐까지 한 번에 볼 수 있습니다.

## 2. GitHub 저장소 링크
https://github.com/haesol97/caliber-assignment_kimhaesol

### 커밋 기록
첫 커밋은 2026-12-22이고, 과제 기간 안에 새로 만들었습니다. [전체 커밋 보기](https://github.com/haesol97/caliber-assignment_kimhaesol/commits/main)

| 날짜 | 한 일 | 주요 커밋 |
|---|---|---|
| 12-22 | 설계, 첫 버전, 화면 재설계 | [설계 문서](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/eae51ed322e59031a8bd111f16750ea007b118f1), [세션과 퍼즐](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/3dea14f7416b4ffa40a6f9861868bdf42824ef29), [화면 재설계](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/b2e3da59c3893b8d549480fddae655238982062c) |
| 12-22 | 글자와 성조 코스, 말투, 퀴즈 10문제, 로그인 | [코스와 퀴즈](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/5a3281878035fe76f129bfa656038542bba0f5f1), [로그인](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/cfbf911d79ba9038923954f98cf0fdccc8690b4c) |
| 12-23 | 태국어 내용 검수, AI 음성 59개 | [검수 반영](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/ac6cd2be943f56255be3bb8ad7f14ad3c7ba52ba), [음성 추가](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/6fb44883187a842ee4b15e66e1f59060dbdaea19) |
| 12-24 | 공개 배포(로그인 숨김), 다음 날 복습, 받아쓰기 | [공개 준비](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/984ed55b4f43020291c701765e66491f2605e0dc), [복습과 받아쓰기](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/d8eac87924a4d4d283830584473ca6adfb62b3de) |
| 12-25 | 사용자 의견 반영(퍼즐 36조각), 실제 화면 정리 | [퍼즐 36조각](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/07da8b8cb1435245742729a5e342f09766600bae), [화면 캡처](https://github.com/haesol97/caliber-assignment_kimhaesol/commit/d7c29a640346857a6e28588bc6a0ca2ff4a904ad) |

## 3. 1페이지 요약
핵심만 줄이고 사진을 넣은 A4 한 장: [docs/summary.pdf](docs/summary.pdf)

### 해결한 문제와 대상 사용자
태국에서 직장을 다니는 한국인 지인 1명입니다. 태국어를 배우고 싶지만 어학당에 갈 시간이 없고, 영어로 설명하는 태국어는 이해하기가 훨씬 어렵다고 했습니다. 듀오링고에는 태국어 과정이 없습니다. 그래서 **폰으로, 10분 안팎에, 한국어 설명만으로** 태국 생활에 필요한 말을 익히는 웹앱을 만들었습니다.

### 구현한 것
- **생활 회화 9세션:** 인사, 숫자, 가격, 택시, 식당, 직장, 집, 아플 때, 약속. 급한 상황부터 열 수 있게 순서를 잠그지 않았습니다.
- **생기초 글자 9세션:** 자음, 모음, 받침, 성조, 간판 읽기. 성조는 높낮이 선으로 그려 보여 줍니다.
- **남성/여성 말투:** 태국어는 말하는 사람에 따라 끝말이 달라, 고른 말투로 문장이 바뀝니다.
- **세션마다 퀴즈 10문제와 퍼즐 네 조각:** 마지막 3문제는 직접 씁니다. 36조각이 모이면 태국 명소 사진이 완성됩니다.
- **잊을 때쯤 다시 묻기:** 틀린 문제는 다음 날 홈에 다시 나오고, 이틀에 한 번 받아쓰기 시험(듣고 쓰기 5문제)이 있습니다.

### 의도적으로 제외한 것과 이유
| 제외한 것 | 이유 |
|---|---|
| 2·3개월 여행 회화 코스 | AI로 양은 늘릴 수 있습니다. 하지만 여행 회화 코스는 카테고리와 레벨을 나누고, 사용자의 태국어 실력과 공부할 수 있는 시간에 따라 다르게 만들어야 한다고 봐서 이번에는 제외했습니다. |
| 공개판의 로그인 | 만들었지만 껐습니다. 한 사람이 자기 폰으로 쓰는 데 필요 없고, 가입 횟수 제한이 없어 공개하기에 이릅니다. 진도는 기기에 저장됩니다. |
| 폰 푸시 알림 | 알림을 보낼 서버와 구독 정보 보관이 필요하고, 아이폰은 홈 화면에 추가해야만 받습니다. 대신 다음 날 저녁 8시 일정을 캘린더에 넣어 폰이 울리게 했습니다. |
| 전체 음성 녹음 | 261개 중 59개만 AI 음성으로 만들었습니다(남성 말투 문장 60개 중 47개 포함). 무료 한도 안에서 이 사용자가 직접 말할 문장을 우선했고, 나머지는 기기 음성으로 읽습니다. |

### 처음 생각과 달라진 점
- **대상:** 첫 구상은 한국어를 배우는 태국인용이었습니다. 실제로 불편을 말한 사람은 태국에 사는 한국인 지인이라, 만들기 전에 방향을 뒤집었습니다.
- **분량:** 하루 1시간을 생각했지만, 어학당에 갈 시간도 없는 사람이라 10분 안팎으로 줄였습니다.

### 사용자 반응 및 이후 개선 사항
대상 사용자에게 앱을 보내고 들은 의견입니다.

- **좋았던 점:** 다른 언어 앱보다 세밀하게 배울 수 있다고 했습니다. 자음과 모음에서 그치지 않고, 모음에 성조가 붙으면 읽는 법이 어떻게 달라지는지 쉽게 알 수 있는 것을 장점으로 꼽았습니다.
- **아쉬운 점과 고친 것:** 퍼즐이 더 많고 어려우면 맞추는 재미도 있겠다고 했습니다. 그래서 9조각을 36조각으로 늘리고, 세션마다 서로 맞닿는 4조각을 주어 받자마자 맞춰 볼 수 있게 했습니다. 쓰던 진도는 그대로 이어집니다.
- **아직 모르는 것:** MVP라 실제로 태국어가 느는지, 계속 쓰게 되는지는 알 수 없습니다. 36조각 판의 반응도 아직 받지 못했습니다. 태국어 내용은 AI 검수만 거쳤고, 태국인에게 물어볼 것은 [docs/native-check.md](docs/native-check.md)에 있습니다.

### 앞으로의 방향
과제 범위에서는 여기서 멈췄습니다. 이어서 만든다면 이 순서로 하겠습니다.

1. **실제 상황으로 바꾸기:** 대상 사용자가 최근에 말이 안 통했던 순간을 물어, 회화 주제 하나를 그 상황으로 바꿉니다.
2. **태국인 검수:** 표현이 자연스러운지, 녹음의 성조가 맞는지 확인받습니다. 코스를 늘리기 전에 해야 틀린 내용이 함께 늘지 않습니다.
3. **코스 늘리기:** 장점으로 꼽힌 "모음 + 성조" 읽기부터 늘립니다. 여행 회화는 카테고리와 레벨을 나누고, 사용자의 실력과 공부 시간에 맞춰 다르게 만듭니다.
4. **퍼즐 늘리기:** 코스가 늘면 새 명소 사진을 더하고, 조각 수로 난이도를 고르게 합니다.

### AI가 만든 결과를 고친 사례와 판단 근거
- **받침 규칙:** AI가 쓴 설명대로 읽으면 ปาก(입), มาก(많이)의 성조가 틀렸습니다. 만든 작업과 분리해 따로 실행한 Claude Code 서브에이전트(Claude Opus 5.6)에게 글자와 성조 코스만 검수하게 해서 찾았습니다. 그 뒤 설명을 고쳤고, 성조 규칙을 코드로 옮겨 생기초의 한 음절 예시를 테스트로 대조합니다.
- **답이 여러 개인 문제:** 상황 연습에 맞는 답이 둘 이상인 문제가 있어 고쳤고, 보기 중 정답이 하나인지 테스트로 확인합니다.
- **AI 음성:** 24개를 요청했는데 23개만 돌아온 적이 있습니다. 59개를 모두 음성 인식으로 받아써 내용과 순서를 대조했고, 성조가 의심되는 3개는 태국인에게 물어볼 목록에 넣었습니다.

### 틀렸던 판단과 알게 된 과정
- **글자 학습을 뺐던 것:** 회화만으로 충분하다고 봤습니다. 첫 버전을 보니 생기초인데 글자와 성조를 읽는 순서가 없어 다시 넣었습니다.
- **로그인을 만든 것:** 공개를 앞두고 과제 조건과 보안을 다시 점검하면서, 핵심 문제와 무관하고 공개하기엔 위험하다는 것을 알았습니다. 첫 버전 뒤로 작업이 이틀에 걸쳐 늘어난 이유 중 하나입니다.

## 실제 화면
배포한 사이트를 폰 크기(375x740)로 열고 직접 눌러 가며 캡처했습니다(2026-12-25). 8번, 9번, 10번은 여러 세션이나 날이 지난 모습을 보여 주려고 저장된 진도를 바꿔 찍었습니다.

### 시작하고 배우기
<table>
<tr><th width="33%">1. 초기 화면</th><th width="33%">2. 홈</th><th width="33%">3. 배우기</th></tr>
<tr>
<td align="center"><img src="docs/img/01-start.webp" width="200" alt="남성 말투와 여성 말투를 고르는 첫 화면"></td>
<td align="center"><img src="docs/img/02-home.webp" width="200" alt="빈 퍼즐판과 상황 목록이 있는 홈"></td>
<td align="center"><img src="docs/img/03-learn.webp" width="200" alt="สวัสดีครับ를 성조 선과 한국어 발음으로 보여 주는 화면"></td>
</tr>
<tr><td align="center">가입 없이 말투만 고릅니다.</td><td align="center">지금 필요한 상황을 엽니다.</td><td align="center">소리를 듣고 성조 선을 봅니다.</td></tr>
</table>

### 퀴즈 풀기
<table>
<tr><th width="33%">4. 고르기</th><th width="33%">5. 직접 쓰기</th><th width="33%">6. 결과</th></tr>
<tr>
<td align="center"><img src="docs/img/04-quiz.webp" width="200" alt="정답을 맞힌 고르기 문제"></td>
<td align="center"><img src="docs/img/05-write.webp" width="200" alt="글자 키로 ครับ를 쓰는 화면"></td>
<td align="center"><img src="docs/img/06-result.webp" width="200" alt="10문제 중 9개를 맞히고 퍼즐 조각 4개를 받은 화면"></td>
</tr>
<tr><td align="center">10문제 중 7문제입니다.</td><td align="center">마지막 3문제는 글자를 눌러 씁니다.</td><td align="center">퍼즐 4조각을 받고, 틀린 문제는 다음 날 다시 나옵니다.</td></tr>
</table>

### 퍼즐 맞추기
<table>
<tr><th width="33%">7. 첫 세션 뒤</th><th width="33%">8. 모으는 중</th><th width="33%">9. 완성</th></tr>
<tr>
<td align="center"><img src="docs/img/07-puzzle.webp" width="200" alt="퍼즐판에 3조각을 놓고 네 번째 조각을 고른 화면"></td>
<td align="center"><img src="docs/img/08-puzzle-more.webp" width="200" alt="36조각 중 20조각을 놓은 퍼즐판"></td>
<td align="center"><img src="docs/img/09-puzzle-done.webp" width="200" alt="완성된 방콕 왓프라깨우 황금 탑 사진"></td>
</tr>
<tr><td align="center">조각을 고르고 자리를 누릅니다.</td><td align="center">세션마다 4조각씩 늘어납니다.</td><td align="center">9세션을 마치면 명소 사진이 됩니다.</td></tr>
</table>

### 다시 떠올리기와 글자 읽기
<table>
<tr><th width="33%">10. 다음 날 홈</th><th width="33%">11. 받아쓰기</th><th width="33%">12. 성조 읽기</th></tr>
<tr>
<td align="center"><img src="docs/img/12-nextday.webp" width="200" alt="지난번에 틀린 문제와 받아쓰기 시험이 나온 홈"></td>
<td align="center"><img src="docs/img/10-dictation.webp" width="200" alt="들은 문장을 글자 키로 쓰는 받아쓰기 화면"></td>
<td align="center"><img src="docs/img/11-tone.webp" width="200" alt="성조 부호가 붙은 ป่า를 배우는 화면"></td>
</tr>
<tr><td align="center">틀린 문제와 받아쓰기가 나옵니다.</td><td align="center">듣고 태국어로 씁니다.</td><td align="center">부호가 붙으면 읽는 법이 어떻게 달라지는지 배웁니다.</td></tr>
</table>

---

# 개발 문서

## 실행
Node 24 이상.
```
node serve.js
```
http://localhost:8765 를 엽니다. 빌드 과정과 의존성은 없습니다. 로컬 계정은 `data/local.db`에 저장됩니다.

## 배포
공개판은 GitHub Pages입니다: https://haesol97.github.io/caliber-assignment_kimhaesol/
`public/` 폴더만 `gh-pages` 브랜치로 올립니다. 서버가 없으므로 로그인은 숨기고 진도는 기기에만 저장합니다.
```
git subtree push --prefix public origin gh-pages
```

### 로그인까지 쓰려면 (Cloudflare Workers + D1)
배포해 본 적은 없습니다. 공개하기 전에 가입 횟수 제한을 넣어야 합니다.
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

**녹음 범위 (앱이 읽는 글 261개)**

| 소리 | 개수 | 설명 |
|---|---|---|
| AI 녹음 | 59개 | 대상 사용자가 직접 말할 남성 말투 문장부터 만들었습니다(60개 중 47개 포함). |
| 기기 음성 | 202개 | 폰에 있는 태국어 음성으로 읽습니다. 고른 말투와 성별이 맞는 음성을 먼저 쓰고, 없으면 음높이를 바꿔 읽습니다. |

여기서 멈춘 이유: 무료 한도가 하루 10번 요청이고, 과제 범위에서는 가장 자주 쓸 문장이면 충분하다고 판단했습니다. 여성 말투 학습 문장은 기기 음성이고, 숫자처럼 말투가 드러나지 않는 녹음은 여자 목소리입니다. 태국어 음성이 없는 폰에서는 녹음 59개만 들릴 수 있습니다.

## 테스트
```
node --test
```
AI가 만든 태국어와 코드를 사람이 매번 다 읽어 볼 수 없어서, 틀리면 안 되는 규칙을 자동 테스트 19개로 만들었습니다. 2026-12-25 기준 모두 통과합니다.

| 분야 | 개수 | 확인하는 것 |
|---|---|---|
| 태국어 내용 | 5 | 코스마다 9세션이고 발음의 음절 수와 성조 수가 같다 / 성조 계산이 알려진 단어와 맞는다 / 적어 둔 성조가 규칙과 같다 / 아직 안 배운 자음이 예시에 나오지 않는다 / 여성 말투가 질문은 คะ, 평서문은 ค่ะ로 바뀐다 |
| 퀴즈 | 3 | 10문제 중 뒤 3개는 쓰기이고 정답은 하나뿐이다 / 고르기에서 같은 문장을 두 번 묻지 않는다 / 글자를 넣은 순서만 다른 답은 맞게 본다 |
| 복습 | 3 | 틀린 문제는 다음 날부터 나오고 맞히면 빠진다 / 받아쓰기에 소리가 같아 구분할 수 없는 말이 없고 답을 자판으로 쓸 수 있다 / 알림은 다음 날 저녁 8시이고 월말에도 맞다 |
| 음성 | 2 | 녹음 목록과 파일이 맞는다 / 여러 문장을 한 번에 받은 녹음을 긴 쉼에서만 자른다 |
| 퍼즐 | 4 | 세션마다 다른 조각 4개를 주고 모두 모으면 36개다 / 맞닿는 조각의 모양이 짝이 맞고 36개 모양이 모두 다르다 / 틀린 자리에도 꽂히고 옮길 수 있다 / 9조각이던 때의 진도가 36조각으로 이어진다 |
| 로그인 (공개판에서는 숨김) | 2 | 기기와 계정의 진도를 합쳐도 끝낸 세션이 남는다 / 가입, 저장, 로그아웃이 되고 비밀번호를 5번 틀리면 잠긴다 |

**테스트로 알 수 없는 것:** 태국어 표현이 자연스러운지, 녹음의 성조가 정확한지, 실제 폰에서 소리와 캘린더 알림이 나오는지는 사람이 확인해야 합니다. 소리가 나오는 것은 제작자가 직접 들어 확인했고, 캘린더 알림은 아직 확인하지 못했습니다. 태국인에게 물어볼 것은 [docs/native-check.md](docs/native-check.md)에 있습니다.

## 참고
- 설계: [docs/design.md](docs/design.md), 화면: [docs/ux.md](docs/ux.md)
- 왓메우는 제작자의 기존 캐릭터이며 이번 과제 전에 만든 이미지입니다.

## 사진 출처
퍼즐 그림은 Wikimedia Commons의 Supanut Arunoprayote 사진을 정사각형으로 잘라 크기를 줄인 것입니다. 위의 화면 캡처에도 들어 있습니다. 원본 라이선스는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다.
- `public/img/arun.jpg`: [Phra Prang Wat Arun during day](https://commons.wikimedia.org/wiki/File:Phra_Prang_Wat_Arun_during_day.jpg)
- `public/img/palace.jpg`: [The Three Chedis, Wat Phra Kaew](https://commons.wikimedia.org/wiki/File:The_Three_Chedis,_Wat_Phra_Kaew.jpg)
