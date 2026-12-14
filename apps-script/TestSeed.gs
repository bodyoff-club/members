/**
 * ★ 테스트 프로젝트 전용 ★ 운영 Apps Script 에는 넣지 마세요.
 * 가상의 테스트 회원 2명과 과제·운동기록·검사 기록을 테스트 시트에 만들어요.
 *  - seedTest       : 테스트 데이터 만들기 (다시 실행하면 테스트 회원 데이터를 지우고 새로 만들어요). 실행 기록에 회원번호·비밀번호가 나와요.
 *  - resetTestToday : 테스트 회원들의 "오늘 컨디션·통증·메모"만 지워요 (미제출 알림을 다시 확인할 때)
 *  - testReply      : T9001 의 가장 최근 메모에 코치 답장을 쓰거나 고쳐요 (코치 화면의 '답변 보내기'와 같은 칸). 새 답장 알림을 다시 볼 때
 *  - resetTestState : 테스트 회원들의 답장 읽음 기록과 '오늘 행운쪽지 봤음' 기록을 지워요 (첫 접속 팝업을 다시 볼 때)
 *  - testLegacy     : 업데이트 전 상태(리포트만 발행, 기능검사 발행 기록 없음)로 되돌려요. 회원 앱을 열면 예전 공개 기록이 기능검사 발행으로 옮겨지는지 확인할 때
 * 기능검사 발행 분리 확인용 (seedTest 직후 상태)
 *  - T9001(일반): 검사 4회 중 1·2·4번째만 기능검사 발행, 3번째는 미발행. 리포트는 2·3·4번째만 발행 (3번째 = 리포트만 발행, 1번째 = 기능검사만 발행)
 *  - T9002(선수): 검사 3회 모두 기능검사 발행, 리포트는 하나도 발행하지 않음 (리포트 탭 빈 화면)
 * 시트 이름이 [테스트] 로 시작할 때만 동작해요. 운영 시트에서는 아무것도 하지 않고 멈춰요.
 */
const TEST_SHEET_PREFIX_ = '[테스트]';
const TEST_MEMBERS_ = [
  { id: 'TESTA', no: 'T9001', name: '테스트 일반회원', type: '웰니스러버', sex: '여', dob: '1990-04-12', h: 164, w: 57 },
  { id: 'TESTB', no: 'T9002', name: '테스트 선수회원', type: '선수', sex: '남', dob: '2012-03-02', h: 158, w: 46 }
];
function testGuard_() {
  const name = ss_().getName();
  if (name.indexOf(TEST_SHEET_PREFIX_) !== 0) throw new Error('테스트 시트가 아니에요(' + name + '). 운영 데이터 보호를 위해 멈췄어요.');
}
function testWipe_() {
  const ids = {}; TEST_MEMBERS_.forEach(function (m) { ids[m.id] = true; });
  ['tasks', 'tlogs', 'training', 'assessments', 'results', 'reports', 'apub', 'checkins', 'msgs', 'selfpain', 'notes', 'creds', 'clients', 'memberstate'].forEach(function (col) {
    const ops = rows_(col).filter(function (r) { return ids[r.clientId] || ((col === 'clients' || col === 'creds' || col === 'results' || col === 'memberstate') && ids[r._id]); }).map(function (r) { return { op: 'del', id: r._id }; });
    if (ops.length) applyOps_(col, ops);
  });
}
function seedTest() {
  testGuard_();
  if (!passOk_()) throw new Error('먼저 Code.gs 맨 위 SLOTS 의 admin 비밀번호를 4자 이상으로 정해 주세요.');
  COLS.forEach(function (c) { sheet_(c); });
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  const today = today_(), out = [];
  try {
    testWipe_();
    const C = bogCalc_(), put = function (col, id, data) { applyOps_(col, [{ op: 'put', id: id, data: data }]); };
    TEST_MEMBERS_.forEach(function (m) {
      put('clients', m.id, { name: m.name, type: m.type, sex: m.sex, age: null, note: '테스트용 가상 회원', createdAt: today, owner: 'admin' });
      // 코치 화면의 "회원번호·비밀번호 발급"과 같은 방식(암호화 저장, 1회 표시)
      const pin = genPin_(), salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      put('creds', m.id, { memberNo: m.no, s: salt, h: hashPw_(salt, m.no, pin), v: 1, at: new Date().toISOString(), last: '' });
      out.push(m.name + ' · 회원번호 ' + m.no + ' · 비밀번호 ' + pin);
    });
    // 과제 (A: 3개 = 7세트, B: 2개)
    const T = [
      ['TESTA', 'ta1', '글루트 브릿지', 2, '10회 · 2초 멈춤', '누워서 무릎을 세워요 / 엉덩이를 들어 2초 멈춰요 / 천천히 내려와요', '엉덩이 뒤쪽에 힘이 들어가요', '허리가 아프면 멈추세요', 'https://www.youtube.com/watch?v=wPM8icPu6H8'],
      ['TESTA', 'ta2', '네발 자세 플랭크', 2, '30–40초', '', '', '', ''],
      ['TESTA', 'ta3', '사이드 라잉 힙 어브덕션', 3, '좌우 각 10회', '옆으로 누워요 / 위쪽 다리를 천천히 들어요', '', '', ''],
      ['TESTB', 'tb1', '한 발 카프레이즈', 3, '좌우 각 15회', '', '', '', ''],
      ['TESTB', 'tb2', '데드버그', 2, '10회', '', '', '', '']
    ];
    T.forEach(function (t, i) { put('tasks', t[1], { clientId: t[0], name: t[2], sets: t[3], dose: t[4], how: t[5], feel: t[6], stop: t[7], video: t[8], days: [0, 1, 2, 3, 4, 5, 6], start: addDays_(today, -21), end: addDays_(today, 21), order: i }); });
    // 지난 기록 일부 (A: 3일 전·2일 전 전부, 어제 일부)
    [[-3, 'ta1', 2], [-3, 'ta2', 2], [-3, 'ta3', 3], [-2, 'ta1', 2], [-2, 'ta2', 2], [-2, 'ta3', 3], [-1, 'ta1', 1]].forEach(function (x) {
      const d = addDays_(today, x[0]); put('tlogs', x[1] + '_' + d, { clientId: 'TESTA', taskId: x[1], date: d, setsDone: x[2], done: x[2] >= (x[1] === 'ta3' ? 3 : 2), by: 'coach', at: new Date().toISOString() });
    });
    // 운동기록 (코치 기록, 회원은 보기만)
    const TR = [[-40, '코어·하체 운동', '글루트 브릿지, 데드버그 각 3세트', 50, 5, null, '', '움직임을 천천히 이어가며 몸통을 안정적으로 잡았어요.'],
      [-33, '전신 움직임', '스쿼트 3세트 × 10회 · 밴드 로우 3세트 × 12회', 45, 6, 2, '', '스쿼트는 편안한 범위에서 진행해요.'],
      [-26, '상체·코어 운동', '밴드 로우, 데드버그 각 3세트', 50, 5, 0, '', ''],
      [-19, '하체 안정성', '스텝업 3세트 × 좌우 8회', 50, 6, 3, '오른쪽 무릎 주변', '스텝 높이를 낮춰 편안한 범위에서 진행했어요.'],
      [-12, '코어·하체 운동', '글루트 브릿지 2세트 × 10회', 40, null, 1, '', ''],
      [-8, '전신 움직임', '케틀벨 데드리프트 3세트 × 8회', 55, 7, 2, '', '힙 힌지가 좋아졌어요.'],
      [-5, '하체 안정성', '런지 3세트 × 좌우 8회', 50, 6, null, '', ''],
      [-2, '코어·하체 운동', '글루트 브릿지 2세트 × 10회 · 네발 자세 플랭크 2세트 × 30초', 50, 7, 1, '', '지난번보다 자세가 안정적이었어요.']];
    TR.forEach(function (r) { const d = addDays_(today, r[0]); put('training', 'TESTA_' + d, { clientId: 'TESTA', name: '테스트 일반회원', date: d, ex: r[1], sets: r[2], mins: r[3], rpe: r[4], vas: r[5], painNote: r[6], coachMemo: r[7] }); });
    [[-9, '점프 착지 연습', '드롭 랜딩 3세트 × 6회', 40, 6, 0], [-3, '민첩성', '사이드스텝 5세트', 45, 8, 2]].forEach(function (r) { const d = addDays_(today, r[0]); put('training', 'TESTB_' + d, { clientId: 'TESTB', name: '테스트 선수회원', date: d, ex: r[1], sets: r[2], mins: r[3], rpe: r[4], vas: r[5], painNote: '', coachMemo: '' }); });
    mirrorTraining_();
    // 검사 기록 A: 5분 달리기 10회(월 1회) + 12분 2회 + 2.4km 2회. 최근 4회에는 기능평가도 있고 리포트로 발행됨
    const A = TEST_MEMBERS_[0], dist5 = [700, 730, 750, 775, 785, 800, 820, 885, 935, 980];
    const fun = [
      { fmsSq: 1, fmsPu: 1, fmsAsL: 2, fmsAsR: 1, fmsHsL: 1, fmsHsR: 1, fmsLuL: 2, fmsLuR: 1, fmsShL: 2, fmsShR: 1, fmsRsL: 1, fmsRsR: 1, ankL: 6, ankR: 5, olsL: 14, olsR: 18, spL: 22, spR: 28, prone: 40 },
      { fmsSq: 2, fmsPu: 1, fmsAsL: 2, fmsAsR: 2, fmsHsL: 2, fmsHsR: 1, fmsLuL: 2, fmsLuR: 2, fmsShL: 2, fmsShR: 1, fmsRsL: 1, fmsRsR: 2, ankL: 7, ankR: 6, olsL: 18, olsR: 22, spL: 26, spR: 31, prone: 50 },
      { fmsSq: 2, fmsPu: 2, fmsAsL: 2, fmsAsR: 2, fmsHsL: 2, fmsHsR: 2, fmsLuL: 2, fmsLuR: 2, fmsShL: 2, fmsShR: 2, fmsRsL: 2, fmsRsR: 2, ankL: 8, ankR: 8, olsL: 24, olsR: 26, spL: 33, spR: 36, prone: 62 },
      { fmsSq: 3, fmsPu: 2, fmsAsL: 3, fmsAsR: 2, fmsHsL: 2, fmsHsR: 2, fmsLuL: 3, fmsLuR: 2, fmsShL: 3, fmsShR: 2, fmsRsL: 2, fmsRsR: 2, ankL: 10, ankR: 9, olsL: 30, olsR: 32, spL: 40, spR: 42, prone: 75 }
    ];
    var latest = null;
    const pubA = { 6: true, 7: true, 9: true }, repA = { 7: true, 8: true, 9: true };   // 기능검사 발행: 1·2·4번째 / 리포트 발행: 2·3·4번째
    dist5.forEach(function (v, i) {
      const d = addDays_(today, -2 - 30 * (9 - i)), id = 'TA_AS' + (i + 1);
      const r = Object.assign({ clientId: A.id, date: d, sex: A.sex, dob: A.dob, height: A.h, weight: A.w, runTest: '5분', runDist: v, updatedAt: new Date().toISOString() }, i >= 6 ? fun[i - 6] : {});
      put('assessments', id, r);
      if (pubA[i]) put('apub', id, { clientId: A.id, date: d, snap: apubSnap_(r), at: d + 'T09:00:00.000Z' });
      if (repA[i]) put('reports', id, { clientId: A.id, date: d, title: d + ' 움직임 체크 결과', html: '<p style="font:16px sans-serif;padding:16px">테스트용 리포트예요 (' + d + ').</p>', at: d + 'T10:00:00.000Z' });
      if (i === 9) latest = r;
    });
    [[-45, '12분', 1840, ''], [-15, '12분', 1980, ''], [-50, '2.4km', null, '15:40'], [-20, '2.4km', null, '14:55']].forEach(function (x, i) {
      put('assessments', 'TA_RUN' + (i + 1), { clientId: A.id, date: addDays_(today, x[0]), sex: A.sex, dob: A.dob, height: A.h, weight: A.w, runTest: x[1], runDist: x[2], runTime: x[3], updatedAt: new Date().toISOString() });
    });
    put('results', A.id, { clientId: A.id, snap: testSnap_(C, latest, dist5[8]), pubAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    // 검사 기록 B: 선수 항목 3회, 모두 기능검사 발행 · 리포트는 발행하지 않음. 심폐 결과도 공개하지 않음(회원 화면에 안 보여야 해요)
    const B = TEST_MEMBERS_[1];
    [[-70, 0], [-40, 1], [-6, 2]].forEach(function (x) {
      const d = addDays_(today, x[0]), j = x[1], id = 'TB_AS' + (j + 1);
      const rb = { clientId: B.id, date: d, sex: B.sex, dob: B.dob, height: B.h, weight: B.w, ankL: 9 + j, ankR: 8 + j, ohs: 1 + Math.min(j, 1), slsL: 1 + Math.min(j, 1), slsR: 1, spL: 30 + 6 * j, spR: 34 + 6 * j, prone: 55 + 8 * j, crL: 14 + 3 * j, crR: 15 + 3 * j, jlj: 165 + 8 * j, hdL: 125 + 8 * j, hdR: 118 + 8 * j, kot: 3 + 0.5 * j, mbt: 3.5 + 0.4 * j, ckN: 17 + 2 * j, ssc: 20 + 2 * j, gpL: 19 + j, gpR: 21 + j, runTest: '5분', runDist: 980 + 40 * j, updatedAt: new Date().toISOString() };
      put('assessments', id, rb);
      put('apub', id, { clientId: B.id, date: d, snap: apubSnap_(rb), at: d + 'T09:00:00.000Z' });
    });
    // 컨디션과 함께 보낸 메모 + 코치 답장 (A: 답장 2개·대기 1개, B: 답장 1개)
    const memo = function (m, dd, text, reply, replyDaysAgo) {
      const d = addDays_(today, dd), data = { clientId: m.id, date: d, text: text, at: d + 'T12:00:00.000Z', read: true };
      if (reply) { data.reply = reply; data.replyAt = addDays_(today, -replyDaysAgo) + 'T09:30:00.000Z'; }
      put('msgs', m.id + '_' + d, data);
    };
    memo(A, -1, '글루트 브릿지를 할 때 위에서 얼마나 멈추면 좋을까요?', '이번 주는 글루트 브릿지 멈춤 시간을 2초로 지켜 주세요. 다음 수업에서 같이 확인해 봐요.', 0);
    memo(A, -4, '이번 주는 아침에 운동하니까 꾸준히 할 수 있었어요.', '아침 시간이 잘 맞으셨군요! 다음 주 과제도 아침에 하기 좋게 짧게 나눠 드릴게요.', 3);
    memo(A, -6, '오른쪽 무릎이 계단 내려갈 때 조금 불편했어요.', '', 0);
    memo(B, -2, '점프 착지할 때 발목이 살짝 흔들려요.', '착지할 때 무릎을 발끝 방향으로 보내고 2초 멈춰 보세요. 다음 시간에 영상으로 같이 볼게요.', 1);
    put('notes', 'TESTA_note1', { clientId: A.id, date: addDays_(today, -2), cat: '운동', shareText: '이번 주는 글루트 브릿지 멈춤 시간을 2초로 지켜 주세요.' });
    bumpCols_(COLS);
    PropertiesService.getScriptProperties().setProperty('APUB_MIG_V1', 'seedTest ' + new Date().toISOString());   // 테스트 데이터는 이미 분리된 상태로 만들어요 (옮기기 건너뜀)
  } finally { lock.releaseLock(); }
  Logger.log('테스트 데이터를 만들었어요. 아래 회원번호·비밀번호는 이 실행 기록에서만 보여요 (다시 실행하면 새 비밀번호로 바뀌어요).\n' + out.join('\n'));
  return out;
}
// 코치 앱 runSnap 과 같은 항목으로 공개 결과를 만들어요 (테스트용)
function testSnap_(C, r, prevDist) {
  const k = C.calc(r, C.P), T = C.RUN_TESTS[r.runTest], f = C.runFmtTime, r1 = function (v) { return Math.round(v * 10) / 10; };
  const rt = C.runRate(k.runPct), LV = [0, 0.10, 0.25, 0.50, 0.75, 0.90], idx = rt ? rt.i : -1;
  const hi = idx >= 0 && idx < 5 ? LV[idx + 1] : 1, pos = idx < 0 ? 0 : Math.max(2, Math.min(98, (idx + (Math.min(k.runPct, hi) - LV[idx]) / (hi - LV[idx])) / 6 * 100));
  const pace = function (a, b) { return b.mode !== 'run' ? '걷기' : a.mode !== 'run' ? '걷기 ~ ' + f(3600 / b.kmh) + ' /km' : f(3600 / a.kmh) + '–' + f(3600 / b.kmh) + ' /km'; };
  const d = k.runDist - prevDist, rel = d / prevDist, lvl = Math.abs(rel) < 0.02 ? 0 : Math.abs(rel) < 0.04 ? 1 : 2;
  return { date: r.date, test: T.name.replace(' (Cooper)', ''), short: T.short, recTxt: Math.round(k.runDist) + ' m', paceTxt: f(3600 / k.runSpeed) + ' /km', kmh: r1(k.runSpeed), vo2: r1(k.runVo2), mets: r1(k.runMets),
    kind: 'adult', cmp: true, lvIdx: idx, lvTxt: rt ? rt.t : '', pos: Math.round(pos * 10) / 10, pctTxt: k.runPctTxt || '', group: k.runGroupTxt || '', med: null, diff: null, fitAge: k.runFageTxt || '', fitAgeSub: k.runFageSub || '', hfzTxt: '',
    change: { txt: lvl === 0 ? '변화 없음 (측정 오차 범위)' : rel > 0 ? (lvl === 2 ? '뚜렷한 향상' : '향상 중') : (lvl === 2 ? '뚜렷한 감소' : '소폭 감소'), dTxt: (d >= 0 ? '+' : '−') + Math.abs(Math.round(d)) + ' m', cls: lvl === 0 ? 'none' : rel > 0 ? 'ok' : 'warn', prevDate: addDays_(r.date, -30) },
    goalTxt: Math.ceil(k.runDist * 1.04 / 10) * 10 + ' m', goalNote: '지금 기록보다 4% 더 멀리', retest: addDays_(r.date, 56).slice(5).replace('-', '/') + ' ~ ' + addDays_(r.date, 84).slice(5).replace('-', '/'),
    zones: (k.runZones || []).slice(0, 3).map(function (z) { return { name: z.name, pace: pace(z.speed[0], z.speed[1]), hr: z.hr ? z.hr[0] + '–' + z.hr[1] : '', rpe: String(z.rpe) }; }) };
}
function testReply() {
  testGuard_();
  const A = TEST_MEMBERS_[0], today = today_(), lock = LockService.getScriptLock(); lock.waitLock(25000);
  var msg = '';
  try {
    const m = rows_('msgs').filter(function (x) { return x.clientId === A.id && String(x.text || '').trim(); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0];
    if (!m) throw new Error('T9001 이 보낸 메모가 없어요. 회원 앱에서 메모를 써서 컨디션을 먼저 보내 주세요.');
    const now = new Date(), hm = Utilities.formatDate(now, 'Asia/Seoul', 'HH:mm');
    applyOps_('msgs', [{ op: 'patch', id: m._id, data: { reply: '테스트 답장이에요 (' + hm + '). 메모 잘 읽었어요. 오늘도 무리하지 말고 내 페이스로 해 봐요!', replyAt: now.toISOString(), read: true } }]);
    bumpCols_(['msgs']);
    msg = m.date + ' 메모에 테스트 답장을 ' + (m.reply ? '고쳐' : '새로') + ' 썼어요. 회원 앱을 다시 열면 새 답장 알림이 떠요.';
  } finally { lock.releaseLock(); }
  Logger.log(msg);
}
function resetTestState() {
  testGuard_();
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { applyOps_('memberstate', TEST_MEMBERS_.map(function (m) { return { op: 'del', id: m.id }; })); }
  finally { lock.releaseLock(); }
  Logger.log('테스트 회원의 답장 읽음 기록과 오늘 행운쪽지 기록을 지웠어요. 다시 열면 행운쪽지 팝업과 새 답장 알림이 다시 떠요.');
}
function resetTestToday() {
  testGuard_();
  const today = today_(), lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { ['checkins', 'selfpain', 'msgs'].forEach(function (col) { applyOps_(col, TEST_MEMBERS_.map(function (m) { return { op: 'del', id: m.id + '_' + today }; })); }); bumpCols_(['checkins', 'selfpain', 'msgs']); }
  finally { lock.releaseLock(); }
  Logger.log('테스트 회원의 오늘(' + today + ') 컨디션·통증·메모를 지웠어요.');
}

// 업데이트 전 상태 흉내: 테스트 회원의 기능검사 발행 기록을 지우고 '옮기기 완료' 표시도 지워요.
// 그다음 회원 앱(또는 코치 화면)을 열면, 리포트가 발행된 검사(T9001 2·3·4번째)만 기능검사 발행으로 옮겨져요. 리포트가 없는 1번째는 옮겨지지 않아요.
function testLegacy() {
  testGuard_();
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const ids = {}; TEST_MEMBERS_.forEach(function (m) { ids[m.id] = true; });
    const ops = rows_('apub').filter(function (r) { return ids[r.clientId]; }).map(function (r) { return { op: 'del', id: r._id }; });
    if (ops.length) applyOps_('apub', ops);
    PropertiesService.getScriptProperties().deleteProperty('APUB_MIG_V1');
    bumpCols_(['apub']);
  } finally { lock.releaseLock(); }
  Logger.log('기능검사 발행 기록을 지우고 옮기기 표시를 지웠어요. 회원 앱을 열면 리포트가 발행된 검사만 다시 발행 상태가 돼요.');
}
