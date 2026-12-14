/**
 * 바디오프짐 회원 앱(블랙 앤 옐로우 화면)용 서버 코드
 * Code.gs 의 capi() 가 두 곳에서 불러요.
 *   ① op:'view' 응답에 memberExtra_() 결과를 더해요 (회원 유형 · 기능평가 · 심폐지구력 기록 · 통증 앞/뒤 부위)
 *   ② op:'cond' (컨디션·메모·통증을 한 번에 저장) → condSave_()
 * 회원 본인 것만 읽고 써요. 회원은 로그인 정보(token)로만 확인되고, 다른 회원의 아이디를 보낼 방법이 없어요.
 * Calc.gs(bogCalc_)가 같은 프로젝트에 있어야 해요.
 */

// 코치 앱의 영역 이름·순서와 같아요 (coach index.html 의 WLAX · ATAX)
const MA_AX_GENERAL_ = ['하체 가동성', '발목 가동성', '한발 지지력', '좌우 균형', '반사적 코어', '몸통 안정성', '상체 근력', '어깨 가동성', '한 발 균형', '체간 지구력', '심폐지구력'];
const MA_AX_ATHLETE_ = ['발목 가동성', '고관절 가동성', '어깨 가동성', '스쿼트·정렬', '착지 조절', '동적 균형', '코어 지구력', '코어 파워', '종아리 지구력', '점프력', '한 발 순발력', '측방 민첩성', '상체 순발력', '악력', '상체 안정성', '심폐지구력', '좌우 균형'];
const MA_ISO_ = /^\d{4}-\d{2}-\d{2}$/;

// 코치가 회원 정보에서 고른 구분: 웰니스러버(예전 값 '일반' 포함) = 일반인, 그 밖 = 선수 (코치 앱 isWLType 과 같아요)
function memberType_(c) { return (c && (c.type === '웰니스러버' || c.type === '일반')) ? 'general' : 'athlete'; }

function memberExtra_(c, today) {
  const out = { type: memberType_(c), assess: null, cardio: null, painDetail: {} };
  try { out.assess = assessOf_(c, today); } catch (e) { out.assess = null; }
  try { out.cardio = cardioOf_(c); } catch (e) { out.cardio = null; }
  try {
    const p = rowById_('selfpain', c._id + '_' + today);
    (p && p.items || []).forEach(function (x) { if (x && x.d) out.painDetail[String(x.r)] = String(x.d); });
  } catch (e) { /* 앞/뒤 표시만 빠져요 */ }
  return out;
}

// 같은 날 검사가 여러 개면 마지막에 고친 것 하나만 써요 (검사일 기준으로 중복 없이)
function maByDate_(rows) {
  const m = {};
  rows.forEach(function (r) { const d = String(r.date); if (!m[d] || String(r.updatedAt || '') >= String(m[d].updatedAt || '')) m[d] = r; });
  return Object.keys(m).sort().map(function (d) { return m[d]; });
}

/* 기능평가: 코치가 회원 앱에 리포트로 발행한 검사만 보여줘요 (발행 취소하면 바로 빠져요).
   1회 = 첫 검사, 2회 = 첫 검사·최신, 3회 이상 = 첫 검사·직전·최신 */
function assessOf_(c, today) {
  const pub = {};
  crow_('reports').forEach(function (r) { if (r.clientId === c._id) pub[r._id] = true; });
  const rows = maByDate_(crow_('assessments').filter(function (a) { return a.clientId === c._id && pub[a._id] && MA_ISO_.test(String(a.date || '')) && a.date <= today; }));
  const type = memberType_(c), axes = type === 'general' ? MA_AX_GENERAL_ : MA_AX_ATHLETE_, C = bogCalc_();
  const scored = [];
  rows.forEach(function (r) {
    var k; try { k = C.calc(r, C.P); } catch (e) { return; }
    const src = (type === 'general' ? k.wl : k.at) || {}, s = {};
    var any = false;
    axes.forEach(function (a) { const v = src[a]; if (v !== null && v !== undefined && isFinite(v)) { s[a] = Math.round(Math.max(0, Math.min(1, v)) * 100); any = true; } });
    if (any) scored.push({ date: String(r.date), s: s });
  });
  const n = scored.length;
  if (!n) return { type: type, n: 0, axes: [], recs: [] };
  const pick = n === 1 ? [[0, 'latest']] : n === 2 ? [[0, 'first'], [1, 'latest']] : [[0, 'first'], [n - 2, 'previous'], [n - 1, 'latest']];
  const recs = pick.map(function (p) { return { no: p[0] + 1, kind: p[1], date: scored[p[0]].date, s: scored[p[0]].s }; });
  const latest = recs[recs.length - 1].s;
  return { type: type, n: n, axes: axes.filter(function (a) { return latest[a] !== undefined; }), recs: recs };
}

/* 심폐지구력 기록: 코치가 결과를 회원 앱에 공개했을 때만, 공개한 검사 날짜까지의 기록을 보여줘요.
   5분·12분은 달린 거리(m), 2.4km는 완주 시간(초) */
function cardioOf_(c) {
  const res = crow_('results').filter(function (x) { return x._id === c._id; })[0];
  if (!res || !res.snap || !MA_ISO_.test(String(res.snap.date || ''))) return null;
  const until = String(res.snap.date), C = bogCalc_(), out = [];
  const rows = maByDate_(crow_('assessments').filter(function (a) { return a.clientId === c._id && a.runTest && C.RUN_TESTS[a.runTest] && MA_ISO_.test(String(a.date || '')) && a.date <= until; }));
  rows.forEach(function (r) {
    var k; try { k = C.calc(r, C.P); } catch (e) { return; }
    const T = C.RUN_TESTS[r.runTest], v = T.mode === 'time' ? k.runTimeSec : k.runDist;
    if (v === null || v === undefined || !isFinite(v) || k.runVo2 === null || k.runVo2 === undefined) return;   // 범위를 벗어난 입력은 코치 화면처럼 빼요
    out.push({ date: String(r.date), t: String(r.runTest), v: Math.round(v) });
  });
  return out;
}

/* 컨디션(수면·피로·스트레스) + 코치님께 전할 말 + 오늘 통증을 한 번에 저장해요.
   한 번의 잠금 안에서 함께 저장되므로, 저장이 끝나야만 "제출 완료"가 돼요. 같은 내용을 다시 보내도 결과는 같아요. */
// d: 몸 그림에서 고른 부위(앞/뒤·좌우)와 부위별 강도. 예) 'knee-front-right:6,knee-back-right:4'
const MA_PAIN_D_ = /^[a-z]+(?:-[a-z]+){0,2}(?::(?:10|[1-9]))?(?:,[a-z]+(?:-[a-z]+){0,2}(?::(?:10|[1-9]))?){0,3}$/;
function condSave_(c, req, today) {
  const date = String(req.date || '');
  if (!MA_ISO_.test(date)) throw new Error('BAD_DATE');
  if (date > today || date < addDays_(today, -CUSTOMER_BACKFILL)) throw new Error('DATE_RANGE');
  const id = c._id + '_' + date, ops = [], now = new Date().toISOString();
  const v = ['sleep', 'fatigue', 'stress'].map(function (k) { const x = Number(req[k]); if (req[k] == null || !(x >= 1 && x <= 10) || Math.floor(x) !== x) throw new Error('BAD_VALUE'); return x; });
  ops.push({ op: 'put', col: 'checkins', id: id, data: { clientId: c._id, date: date, sleep: v[0], fatigue: v[1], stress: v[2], by: 'client', updatedAt: now } });
  const text = String(req.memo == null ? '' : req.memo).replace(/\r/g, '').trim();
  if (text.length > 500) throw new Error('TOO_LONG');
  const prev = rowById_('msgs', id), hasReply = !!(prev && prev.reply);
  if (text || hasReply) {
    if (!prev || text !== String(prev.text || '')) {   // 메모가 그대로면 코치의 '읽음' 표시를 건드리지 않아요
      const d = { clientId: c._id, date: date, text: text, at: now, read: !text };
      if (hasReply) { d.reply = prev.reply; d.replyAt = prev.replyAt || ''; }
      ops.push({ op: 'put', col: 'msgs', id: id, data: d });
    }
  } else if (prev) ops.push({ op: 'del', col: 'msgs', id: id });
  var items = [];
  if (req.none !== true) {
    if (!Array.isArray(req.items) || req.items.length < 1 || req.items.length > 12) throw new Error('BAD_VALUE');
    const seen = {};
    items = req.items.map(function (x) {
      const r = String(x && x.r), pv = Number(x && x.v), d = String((x && x.d) || '');
      if (PAIN_IDS.indexOf(r) < 0 || seen[r] || !(pv >= 1 && pv <= 10) || Math.floor(pv) !== pv) throw new Error('BAD_VALUE');
      if (d && (d.length > 120 || !MA_PAIN_D_.test(d))) throw new Error('BAD_VALUE');
      seen[r] = true; return d ? { r: r, v: pv, d: d } : { r: r, v: pv };
    });
  }
  ops.push({ op: 'put', col: 'selfpain', id: id, data: { clientId: c._id, date: date, none: req.none === true, items: items, seen: false, by: 'client', at: now } });
  return batch_(ops);
}
