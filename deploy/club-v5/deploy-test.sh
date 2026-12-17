#!/bin/sh
# CLUB 테스트 채널에만 배포해요. 운영(라이브) 주소 bodyoff-club.web.app 은 바뀌지 않아요.
# 절대 'firebase deploy' 를 쓰지 마세요 (그건 운영 회원앱을 덮어써요).
cd "$(dirname "$0")"
firebase hosting:channel:deploy test --project bodyoff-club --expires 30d
