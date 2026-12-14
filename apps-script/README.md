# 회원 앱 새 화면 — Apps Script 연결 안내

회원 앱 새 화면(블랙 앤 옐로우)이 쓰는 서버 코드예요. 운영 Code.gs(비밀번호 포함)는 이 저장소에 두지 않아요.

| 파일 | 넣는 곳 | 하는 일 |
| --- | --- | --- |
| `Calc.gs` | 테스트·운영 모두 | 코치 앱의 기능평가·심폐 계산(`// ==CALC==` 부분)을 서버에서 똑같이 계산 |
| `MemberApp.gs` | 테스트·운영 모두 | 회원 유형·기능평가(발행한 리포트만)·심폐 기록(공개한 결과까지)·컨디션 한 번에 저장(`op:'cond'`) |
| `TestSeed.gs` | **테스트만** | 가상 테스트 회원 2명과 기록 만들기. 시트 이름이 `[테스트]`로 시작할 때만 동작 |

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
+    if (req.op === 'cond') return condSave_(c, req, today);   // 회원 앱 새 화면: 컨디션·메모·통증 한 번에 (MemberApp.gs)
     throw new Error('BAD_OP');
```

## 테스트 환경 만들기 (한 번)

1. 구글 드라이브에서 새 스프레드시트를 만들고 이름을 `[테스트] 바디오프짐 회원앱 검수 데이터` 로 바꿔요.
2. 확장 프로그램 → Apps Script. `Code.gs` 내용을 지우고 테스트용 Code.gs(프로젝트 파일 `coach/member-app-test/Code.test.gs`) 전체를 붙여넣어요.
3. 파일 ＋ → 스크립트로 `Calc`, `MemberApp`, `TestSeed` 를 만들고 이 폴더의 같은 이름 파일 내용을 붙여넣은 뒤 저장해요.
4. 함수 선택 `setup` → 실행 → 권한 승인. 이어서 `seedTest` 실행 → 실행 로그에 테스트 회원번호·비밀번호가 나와요.
5. 배포 → 새 배포 → 유형 웹 앱 → 실행: 나 / 액세스: 모든 사용자 → 배포 → 웹 앱 URL(…/exec)을 `preview/config.js` 에 넣어요. 검수 주소: https://bodyoff-club.github.io/members/preview/ (운영 화면·로그인 정보와 분리, 전용 서비스워커)

미제출 알림을 다시 보고 싶으면 `resetTestToday` 를 실행해요(테스트 회원의 오늘 컨디션만 지워요).

## 운영 반영 (검수 승인 뒤)

1. 운영 Apps Script 프로젝트에 `Calc.gs`, `MemberApp.gs` 추가 + Code.gs 위 2곳 수정 → 저장
2. 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (주소는 그대로)
3. 주소 뒤 `?ping=1` 로 서버 정상 확인
4. GitHub PR 병합 (루트 index.html · sw.js 교체). 검수가 끝나면 `preview/` 폴더는 지워요

## 되돌리기

- 화면: GitHub에서 이번 병합 커밋만 Revert → GitHub Pages 가 이전 화면으로 돌아가요 (sw.js 버전도 함께 돌아가 폰에 이전 화면이 다시 떠요)
- 서버: 배포 관리 → 연필 → 버전을 작업 전 번호로 바꿔 배포. 서버 변경은 이전 화면과도 맞아서 그대로 둬도 돼요
- 운영 시트·회원번호·비밀번호는 이 작업에서 바꾸지 않아요 (새 요청은 기존 checkins·msgs·selfpain 탭에 같은 형식으로 저장해요)
