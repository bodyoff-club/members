@echo off
rem CLUB 테스트 채널에만 배포해요. 운영(라이브) bodyoff-club.web.app 은 바뀌지 않아요.
rem 절대 firebase deploy 를 쓰지 마세요 (운영 회원앱을 덮어써요).
cd /d "%~dp0"
firebase hosting:channel:deploy test --project bodyoff-club --expires 30d
pause
