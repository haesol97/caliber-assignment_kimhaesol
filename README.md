# 왓메우 태국어

태국에서 일하는 한국인 1명을 위한 태국어 학습 웹앱입니다. 어학당에 갈 시간이 없고 영어로 설명하는
태국어가 어려운 사람이, 한국어 설명으로 태국 글자와 생활 태국어를 배웁니다. 남성/여성 말투를 고를 수 있고, 세션 끝의 10문제를 풀면 퍼즐 조각 하나를 받습니다.

## 실행
```
python -m http.server 8765
```
http://localhost:8765 를 엽니다. 빌드 과정과 의존성은 없습니다.

## 테스트
```
node --test
```

## 참고
- 설계: [docs/design.md](docs/design.md)
- 왓메우는 제작자의 기존 캐릭터이며 이번 과제 전에 만든 이미지입니다.
- 태국어 내용은 AI가 만든 초안으로, 태국인 검수 전입니다.

## 사진 출처
퍼즐 그림은 Wikimedia Commons의 Diego Delso 사진을 정사각형으로 잘라 크기를 줄인 것이며, 같은 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)을 따릅니다.
- `img/arun.jpg`: [Templo Wat Arun, DD 30](https://commons.wikimedia.org/wiki/File:Templo_Wat_Arun,_Bangkok,_Tailandia,_2013-08-22,_DD_30.jpg)
- `img/palace.jpg`: [Gran Palacio, DD 40](https://commons.wikimedia.org/wiki/File:Gran_Palacio,_Bangkok,_Tailandia,_2013-08-22,_DD_40.jpg)
