/* 공통 도우미 - 모든 계산기 페이지에서 사용 */
var $ = function (id) { return document.getElementById(id); };
function v(id) { var e = $(id); if (!e) return 0; var n = parseFloat(String(e.value).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
function sel(name) { var e = document.querySelector('input[name="' + name + '"]:checked'); return e ? e.value : ''; }
function won(x) { return Math.round(x).toLocaleString('ko-KR') + '원'; }
function nf(x, d) { return Number(x).toLocaleString('ko-KR', { maximumFractionDigits: d == null ? 2 : d }); }
function f10(x) { return Math.floor((x + 1e-6) / 10) * 10; }
function kor(n) {
  n = Math.floor(Math.abs(n)); if (!n) return '';
  var jo = Math.floor(n / 1e12), eok = Math.floor(n % 1e12 / 1e8), man = Math.floor(n % 1e8 / 1e4), r = n % 1e4, s = [];
  if (jo) s.push(jo.toLocaleString() + '조'); if (eok) s.push(eok.toLocaleString() + '억');
  if (man) s.push(man.toLocaleString() + '만'); if (r) s.push(r.toLocaleString());
  return s.join(' ') + '원';
}
function setHTML(id, h) { var e = $(id); if (e) e.innerHTML = h; }
function rows(arr) {
  return arr.map(function (r) { return '<div' + (r[2] ? ' class="tot"' : '') + '><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
}
function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pd(s) { if (!s) return null; var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return isNaN(d) ? null : d; }
function dd(a, b) { return Math.round((b - a) / 86400000); }
function fmtD(d) { var w = '일월화수목금토'[d.getDay()]; return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + w + ')'; }

/* ---- 근로소득 간이세액표 (소득세법 시행령 별표2, 2024.2.29 개정 / 자녀공제 2026.3.1~) ----
   국세청 표의 값과 같도록 표 작성 산식을 그대로 옮김 (월급여 182만~1,000만원 구간 대조 검증) */
function _earnedDed(S) {
  if (S <= 5e6) return S * 0.7; if (S <= 15e6) return 3.5e6 + (S - 5e6) * 0.4;
  if (S <= 45e6) return 7.5e6 + (S - 15e6) * 0.15; if (S <= 1e8) return 12e6 + (S - 45e6) * 0.05;
  return Math.min(14.75e6 + (S - 1e8) * 0.02, 20e6);
}
function _special(S, n) {
  var a, r;
  if (n === 1) { a = 3.1e6; r = [0.04, 0.015, 0.005]; } else if (n === 2) { a = 3.6e6; r = [0.04, 0.02, 0.01]; } else { a = 5e6; r = [0.07, 0.05, 0.03]; }
  var x;
  if (S <= 30e6) x = a + S * r[0]; else if (S <= 45e6) x = a + S * r[0] - (S - 30e6) * 0.05;
  else if (S <= 70e6) x = a + S * r[1]; else x = a + S * r[2];
  if (n >= 3 && S > 40e6) x += (S - 40e6) * 0.04;
  return x;
}
function _prog(b) {
  var T = [[14e6, .06, 0], [50e6, .15, 1.26e6], [88e6, .24, 5.76e6], [150e6, .35, 15.44e6], [300e6, .38, 19.94e6], [500e6, .40, 25.94e6], [1e9, .42, 35.94e6], [1e99, .45, 65.94e6]];
  for (var i = 0; i < T.length; i++) if (b <= T[i][0]) return b * T[i][1] - T[i][2];
}
function _credit(t, S) {
  var c = t <= 5e5 ? t * 0.55 : 275000 + (t - 5e5) * 0.3, lim;
  if (S <= 55e6) lim = 660000; else if (S <= 70e6) lim = Math.max(660000 - (S - 55e6) * 0.5, 630000); else lim = Math.max(630000 - (S - 70e6) * 0.5, 500000);
  return Math.min(c, lim);
}
function _rowTax(mid, n) {
  var S = mid * 12, pen = Math.min(mid, 4490000) * 0.045 * 12;
  var b = Math.max(S - _earnedDed(S) - 1.5e6 * n - pen - _special(S, n), 0);
  var t = _prog(b); t = Math.max(t - _credit(t, S), 0);
  return Math.floor(t / 12 / 10) * 10;
}
/* M: 월 과세급여(비과세 제외), fam: 공제대상가족 수(본인 포함), kids: 8~20세 자녀 수 */
function incomeTax(M, fam, kids) {
  fam = Math.max(1, Math.min(11, Math.round(fam || 1))); kids = Math.max(0, Math.round(kids || 0));
  var t;
  if (M < 770000) t = 0;
  else if (M > 10000000) {
    var T = _rowTax(10000000, fam), x = M;
    if (x <= 14e6) t = T + (x - 10e6) * 0.98 * 0.35 + 25000;
    else if (x <= 28e6) t = T + 1397000 + (x - 14e6) * 0.98 * 0.38;
    else if (x <= 30e6) t = T + 6610600 + (x - 28e6) * 0.98 * 0.40;
    else if (x <= 45e6) t = T + 7394600 + (x - 30e6) * 0.40;
    else if (x <= 87e6) t = T + 13394600 + (x - 45e6) * 0.42;
    else t = T + 31034600 + (x - 87e6) * 0.45;
    t = Math.floor(t / 10) * 10;
  } else if (M === 10000000) t = _rowTax(10000000, fam);
  else { var w = M < 1.5e6 ? 5000 : M < 3e6 ? 10000 : 20000, lo = Math.floor(M / w) * w; t = _rowTax(lo + w / 2, fam); }
  if (kids > 0) { var k = kids === 1 ? 20830 : 45830 + Math.max(0, kids - 2) * 33330; t = Math.max(0, t - k); }
  return t;
}
/* 2026년 4대보험 근로자 부담분 */
var INS = { np: 0.0475, npMin: 410000, npMax: 6590000, hi: 0.03595, lt: 0.1314, ei: 0.009 };
function insurance(M) {
  var np = f10(Math.min(Math.max(M, INS.npMin), INS.npMax) * INS.np);
  if (M <= 0) np = 0;
  var hi = f10(M * INS.hi), lt = f10(hi * INS.lt), ei = f10(M * INS.ei);
  return { np: np, hi: hi, lt: lt, ei: ei, sum: np + hi + lt + ei };
}

/* ---- 입력 UI ---- */
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('input.money').forEach(function (el) {
    var h = document.querySelector('[data-hint="' + el.id + '"]');
    var up = function () { var raw = el.value.replace(/[^0-9]/g, ''); el.value = raw ? Number(raw).toLocaleString('ko-KR') : ''; if (h) h.textContent = raw ? kor(+raw) : ''; };
    el.addEventListener('input', up); up();
  });
  document.querySelectorAll('input.date:not([value])').forEach(function (el) { el.value = today(); });
  document.querySelectorAll('.tabs').forEach(function (t) {
    t.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      t.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      t.dataset.val = b.dataset.v;
      document.querySelectorAll('[data-tab="' + t.id + '"]').forEach(function (p) { p.hidden = p.dataset.show.split(' ').indexOf(b.dataset.v) < 0; });
      if (window.calc) calc();
    });
    var on = t.querySelector('button.on') || t.querySelector('button'); if (on) on.click();
  });
  document.querySelectorAll('.chips').forEach(function (c) {
    c.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var el = $(c.dataset.for); var val = Number(b.dataset.v);
      if (b.dataset.add) { val = v(c.dataset.for) + Number(b.dataset.add); }
      el.value = el.classList.contains('money') ? val.toLocaleString('ko-KR') : val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  document.addEventListener('input', function () { if (window.calc) calc(); });
  document.addEventListener('change', function () { if (window.calc) calc(); });
  if (window.calc) calc();
});
