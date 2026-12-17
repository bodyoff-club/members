#!/bin/sh
# CLUB(회원앱) 테스트 채널 배포 폴더 만들기: members 의 preview/ 화면 + 테스트 전용 config.js
# 사용: sh club-test/build.sh   (저장소 맨 위 폴더에서)
set -e
cd "$(dirname "$0")"
R=..
rm -rf public && mkdir -p public/preview public/icons
# 화면: preview/index.html 그대로 (base href="../" 라 맨 위 주소에서 열려도 icons/·preview/ 경로가 맞아요)
cp $R/preview/index.html public/index.html
cp config.js public/preview/config.js
# 서비스워커: 저장 안 하는 검수용 sw (운영 sw.js 는 넣지 않아요)
cp $R/preview/sw.js public/preview/sw.js
cp $R/icons/*.png $R/icons/*.webp public/icons/
printf 'User-agent: *\nDisallow: /\n' > public/robots.txt
grep -q 'AKfycbzuQECN1JVvw7aMY9fReqdgWkcRH0jmTljFcTsWYVOuq2FRAk7fAe8QMtggqS0wfAUr' public/preview/config.js
! grep -rq 'AKfycbz51HeuIP' public || { echo '운영 서버 주소가 들어 있어요. 중단'; exit 1; }
echo "public/ 준비 완료"
