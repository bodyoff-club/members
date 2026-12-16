// [검수용] 테스트 Apps Script 웹앱 주소 (…/exec). 운영 config.js 와 다른 주소예요. 운영 서버는 여기서 쓰지 않아요.
// 기본 = 회원앱 검수용 테스트 서버. 주소 뒤 ?server=team 으로 열면 TEAM 테스트 서버(수업 확인 시험용), ?server=member 로 다시 기본.
// 서버를 바꾸면 이 폰의 검수용 로그인(bogp_)만 지워요 (서버마다 회원·로그인이 달라요). 운영 앱 로그인(bog_)은 건드리지 않아요.
(function () {
  var MEMBER = 'https://script.google.com/macros/s/AKfycbzJQ9BC_5sDLkRKR9HjMb4IiO_aqnSWH2fcIeOETGTYigBaoSIIntJAra9ObnneOCCnYg/exec';
  var TEAM = 'https://script.google.com/macros/s/AKfycbzuQECN1JVvw7aMY9fReqdgWkcRH0jmTljFcTsWYVOuq2FRAk7fAe8QMtggqS0wfAUr/exec';
  var srv = 'member';
  try {
    var ls = self.localStorage, q = self.location ? new URLSearchParams(self.location.search).get('server') : null;
    if (ls) {
      if (q === 'team' || q === 'member') {
        if ((ls.getItem('bogp_srv') || 'member') !== q) ['bogp_s', 'bogp_v', 'bogp_no'].forEach(function (k) { ls.removeItem(k); });
        ls.setItem('bogp_srv', q);
      }
      srv = ls.getItem('bogp_srv') === 'team' ? 'team' : 'member';
    }
  } catch (e) { srv = 'member'; }
  self.BOG_API = srv === 'team' ? TEAM : MEMBER;
  self.BOG_PREVIEW_SERVER = srv;
})();
self.BOG_PREVIEW = true;
