# 회원 앱 새 화면 — Apps Script 연결 안내

> Calc.gs · MemberApp.gs 버전과 TEAM 공동 사용 규칙: [VERSIONS.md](VERSIONS.md)

회원 앱 새 화면(블랙 앤 옐로우)이 쓰는 서버 코드예요. 운영 Code.gs(비밀번호 포함)는 이 저장소에 두지 않아요.

| 파일 | 넣는 곳 | 하는 일 |
| --- | --- | --- |
| `Calc.gs` | 테스트·운영 모두 | 코치 앱의 기능평가·심폐 계산(`// ==CALC==` 부분)을 서버에서 똑같이 계산 |
| `MemberApp.gs` | 테스트·운영 모두 | 회원 유형·기능검사(코치가 기능검사로 발행한 것만, 리포트와 별개)·심폐 기록(공개한 결과까지)·컨디션 한 번에 저장(`op:'cond'`)·메모와 코치님 답장 목록·답장별 읽음(`op:'mread'`)·오늘 행운쪽지 본 날(`op:'mfortune'`) |
| `TestSeed.gs` | **테스트만** | 가상 테스트 회원 2명과 기록 만들기. 시트 이름이 `[테스트]`로 시작할 때만 동작 |

**새 시트 탭 `memberstate`** (처음 쓸 때 저절로 생겨요): 회원 한 줄(id = 회원 ID)에 `{ fortune: 행운쪽지 팝업을 자동으로 띄운 날, opened: 쿠키를 열어 쪽지를 본 날, reads: { 메모 날짜: 읽은 답장 표시 } }`. 코치 화면은 이 탭을 읽거나 쓰지 않고, 기존 탭은 그대로예요. 답장 표시는 답장 내용+보낸 시각으로 만들어서 코치가 답장을 고치면 다시 '새 답장'이 돼요. 최근 30일 안의 답장만 새 답장 알림 대상이에요.

## 기능검사 발행과 결과 리포트 발행 분리 (2026-12-14)

- **새 시트 탭 `기능검사발행`** (코드 이름 `apub`, 처음 쓸 때 저절로 생겨요): 검사 한 줄(id = 검사 id)에 `{ clientId, date, snap: 발행한 순간의 검사 입력값 사본(코치 의견 제외), at: 발행 시각 }`. 줄이 있으면 발행, 없으면 미발행.
- 결과 리포트는 예전처럼 `reports` 탭(id = 검사 id, 발행한 리포트 본문 html + at). 두 탭은 서로 읽지 않아요.
- 회원 응답(`op:'view'`)의 `assess` 는 `apub` 발행본만으로 계산하고, `reports` 는 발행일(at) 포함 최신 발행순이에요.
- 업데이트 호환: 처음 한 번(코치 화면이나 회원 앱이 처음 열릴 때) 리포트가 발행돼 있던 검사만 `apub` 로 옮겨요. 완료 표시는 스크립트 속성 `APUB_MIG_V1`. 직접 확인하려면 함수 `migrateAssessPublish` 실행.
- Code.gs 변경: `COLS` 에 `'apub'`, `SHEET_TITLES` 에 `apub: '기능검사발행'`, 코치 `all` 요청 때 `apubMigrateOnce_()`, `reportsOf_` 발행일·최신 발행순·100건, `resultOf_` 에 `fitAgeSub`. 전체 파일은 프로젝트 파일 `coach/publish-split/` 에 있어요.

## 운영 Code.gs 에 고칠 곳 (2곳, 3줄)

기존 화면(지금 회원 앱, 고객 링크 Customer.html)은 이 변경 뒤에도 그대로 동작해요. 응답에 항목이 늘고 새 요청 하나가 생길 뿐이에요.

```diff
@@ capi() 안 op === 'view'
-      return {
+      return Object.assign({
         ok: true, name: c.name || '', today: today, back: CUSTOMER_BACKFILL,
@@
         notes: notesOf_(c._id, addDays_(today, -NOTE_DAYS))
-      };
+      }, memberExtra_(c, today));   // 회원 앱 새 화면용 (MemberApp.gs)
     }
@@ capi() 맨 끝 throw new Error('BAD_OP') 바로 위
+    if (typeof MA_OPS_ !== 'undefined' && MA_OPS_[req.op]) return memberOp_(c, req, today);   // 회원 앱 새 화면: 컨디션 저장·답장 읽음·행운쪽지 (MemberApp.gs)
     throw new Error('BAD_OP');
```

## 테스트 환경 만들기 (한 번)

1. 구글 드라이브에서 새 스프레드시트를 만들고 이름을 `[테스트] 바디오프짐 회원앱 검수 데이터` 로 바꿔요.
2. 확장 프로그램 → Apps Script. `Code.gs` 내용을 지우고 테스트용 Code.gs(프로젝트 파일 `coach/member-app-test/Code.test.gs`) 전체를 붙여넣어요.
3. 파일 ＋ → 스크립트로 `Calc`, `MemberApp`, `TestSeed` 를 만들고 이 폴더의 같은 이름 파일 내용을 붙여넣은 뒤 저장해요.
4. 함수 선택 `setup` → 실행 → 권한 승인. 이어서 `seedTest` 실행 → 실행 로그에 테스트 회원번호·비밀번호가 나와요.
5. 배포 → 새 배포 → 유형 웹 앱 → 실행: 나 / 액세스: 모든 사용자 → 배포 → 웹 앱 URL(…/exec)을 `preview/config.js` 에 넣어요. 검수 주소: https://bodyoff-club.github.io/members/preview/ (운영 화면·로그인 정보와 분리, 전용 서비스워커)

테스트용 함수 (Apps Script 편집기에서 함수 고르고 실행):
- `resetTestToday`: 테스트 회원의 오늘 컨디션·통증·메모만 지워요 (미제출 알림 다시 보기)
- `testReply`: T9001 의 가장 최근 메모에 코치 답장을 쓰거나 고쳐요 (새 답장 알림 다시 보기)
- `resetTestState`: 테스트 회원의 답장 읽음·행운쪽지(팝업·개봉) 기록을 지워요 (첫 접속 팝업과 쿠키 아이콘 다시 보기)

### 테스트 서버 고치기 (이미 만든 테스트 프로젝트를 새 코드로)
1. `MemberApp`, `TestSeed` 파일 내용을 이 폴더의 새 내용으로 모두 바꿔 붙여넣고 저장
2. `Code.gs` 에서 `if (req.op === 'cond') return condSave_(c, req, today);` 줄을 위 diff 의 `MA_OPS_` 줄로 바꾸고 저장
3. `seedTest` 실행 (테스트 회원·메모·답장을 새로 만들어요. 비밀번호도 새로 나와요)
4. 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (주소는 그대로)

## 운영 반영 (검수 승인 뒤)

순서가 중요해요: **서버(Apps Script)를 먼저** 새 버전으로 배포하고, 그다음 GitHub 화면을 바꿔요. (새 화면은 새 서버가 있어야 컨디션을 저장할 수 있어요. 새 서버는 지금 화면·고객 링크와도 그대로 맞아요)

1. 운영 Apps Script 프로젝트에 `Calc`, `MemberApp` 스크립트 추가 (`TestSeed` 는 넣지 않아요) + Code.gs 위 2곳 수정 + `BUILD_` 를 `'2026-12-14 회원앱 새 화면'` 으로 → 저장
2. 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (주소는 그대로)
3. 주소 뒤 `?ping=1` 로 새 코드 버전이 보이는지 확인
4. GitHub 화면 PR 병합 (루트 index.html · sw.js v4 · manifest 아이보리). `preview/` 는 개발용 테스트 웹앱으로 계속 둬요
5. 회원 폰: 앱을 처음 열 때는 예전 화면, 한 번 더 열면 새 화면 (서비스워커가 뒤에서 바꿔요). 로그인은 그대로 유지
6. 아이폰에서 예전에 홈 화면에 추가한 아이콘은 상단 색을 추가할 때 저장해요. 상단이 어두우면 아이콘을 지우고 다시 추가해요 (로그인은 다시 해야 해요)

## 되돌리기

- 화면: GitHub에서 이번 병합 커밋만 Revert → GitHub Pages 가 이전 화면으로 돌아가요 (sw.js 가 v3 으로 돌아가면서 폰의 새 화면 저장본도 지워져요. 로그인 정보 bog_s 는 그대로)
- 서버: 배포 관리 → 연필 → 버전을 작업 전 번호로 바꿔 배포. 서버 변경은 이전 화면과도 맞아서 그대로 둬도 돼요
- 운영 시트·회원번호·비밀번호는 이 작업에서 바꾸지 않아요 (컨디션은 기존 checkins·msgs·selfpain 탭에 같은 형식으로, 읽음·행운쪽지는 새 memberstate 탭에만 저장해요. memberstate 탭을 지워도 회원 기록은 그대로예요)
