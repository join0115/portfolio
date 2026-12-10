# 조원근 포트폴리오

로봇 소프트웨어 엔지니어 조원근의 포트폴리오 웹사이트입니다.

**🔗 https://join0115.github.io/portfolio/**

---

## 내용을 고치고 싶다면

👉 **[수정하는-방법.md](수정하는-방법.md)** 를 먼저 읽어주세요.

GitHub 사이트에서 바로 고칠 수 있고, 저장하면 1~2분 뒤 실제 웹사이트에 반영됩니다.

---

## 파일 구성

```
├── index.html                  첫 화면 (이름·로봇팔 · 프로젝트 · 기술 · 인적사항 · 연락)
├── projects/
│   ├── arm-factory.html        Arm Factory — 상세
│   ├── cook-vision.html        시각장애인용 요리 보조 안경 — 상세
│   ├── smart-crosswalk.html    횡단보도 위험도 판단 — 상세
│   ├── detail.css              상세 페이지 공통 디자인
│   └── detail.js               밝은/어두운 화면 전환
├── assets/
│   ├── arm.js                  첫 화면 로봇팔 계산 (역기구학)
│   └── arm-factory/            Arm Factory 스크린샷·데모 GIF
├── portfolio-doc.html          PDF 문서판 원본 → 조원근_포트폴리오_문서.pdf
├── print.css                   인쇄할 때만 쓰는 디자인
├── build-pdf.ps1               PDF 만들기 (크롬 사용)
├── tests/                      로봇팔 계산 · 사이트 사실·링크 검사
└── 수정하는-방법.md              편집 안내서
```

순수 HTML · CSS · JavaScript로만 만들었습니다. 별도 설치나 빌드 과정이 없습니다.

## 실린 프로젝트 (최근 순)

| 프로젝트 | 내용 |
|---|---|
| Arm Factory | 로봇팔 · 공장 라인 3D 시뮬레이터. 역기구학, 비전 검사, OEE, PLC 래더 섀도 운전, 테스트 547개 |
| 자율 순찰 로봇 | ROS2 + Nav2 경유지 순찰, 순수 로직 분리 + 테스트 40개, ROS2 컨테이너 CI |
| 시각장애인용 요리 보조 안경 | YOLOv5 재료 인식 + 손 기준 시계 방향 음성 안내. 졸업작품 · 특허 출원, 테스트 95개 |
| 횡단보도 위험도 판단 | 보행자 대기·차량 접근·신호등 상태로 위험도 0~4단계, 테스트 62개 |

## 검사 (선택)

Node가 설치된 컴퓨터에서 이 폴더를 열고:

```bash
node --test tests/*.test.js        # 로봇팔 계산 + 사이트 전체 검사
node tests/check-site.js --online  # 밖으로 나가는 링크까지 확인
```
