# 서버 파일 버전 (Calc.gs · MemberApp.gs)

회원앱(CLUB, Firebase bodyoff-club.web.app)과 강사앱(TEAM)은 **같은 Apps Script 프로젝트의 같은 Calc.gs · MemberApp.gs** 를 써요.
이 폴더(main 브랜치)가 유일한 최종본이에요. 다른 작업 폴더의 사본으로 덮어쓰지 말고, 바꿀 때는 여기서 고친 뒤 버전을 올려요.
Apps Script 편집기에서 함수 `serverFileVersions` 를 실행하면 들어 있는 버전이 로그에 나와요.

| 버전 | 내용 | 기준 |
| --- | --- | --- |
| Calc.gs `calc-2026-12-16.1` | CALC 블록 = coach index.html `9818093`(심폐 점수 30대 기준)과 같음. 끝줄에 `RUN_LV` 내보내기 추가 | 계산식·평가 기준 변경 없음 |
| MemberApp.gs `memberapp-2026-12-16.1` | PR 11(기능검사 발행 apub 분리) + PR 10(임시 기준 영역 제외, 공개 심폐 비교 문구 최신 계산) | 시트 쓰기 동작 변경 없음 |
| MemberApp.gs `memberapp-2026-12-16.2` | 컨디션(cond)에 수면 시간 sleepH(0~24, 0.5 단위)·식단 diet(o/p/x)·식단 메모 dietMemo(300자) 함께 저장, view 의 dailyMore 로 오늘 값 미리 채우기 | checkins 에 3칸 추가(선택). 차감·급여 무관 |
| (버전 표시 없음) | 2026-12-14 운영본 = PR 9 Calc + PR 11 MemberApp | 운영 Apps Script `2026-12-14 기능검사·리포트 발행 분리`, TEAM 테스트도 같은 사본 |

## 맞춰야 하는 규칙
- Calc.gs 의 `// ==CALC==` ~ `// ==/CALC==` 는 coach index.html 의 같은 부분과 글자까지 같아야 해요.
- MemberApp.gs 의 `MA_TMP_GENERAL_` · `MA_TMP_ATHLETE_` 는 coach index.html 의 `isTempAx`(WLAX·ATAX 4번째 값, `JUDGED_TMP`)와 같아야 해요.
- TEAM 의 TeamApp.gs·TeamSeed.gs 는 이 두 파일을 고치지 않아요. TEAM 에 필요한 계산이 생기면 여기서 고치고 버전을 올려요.
