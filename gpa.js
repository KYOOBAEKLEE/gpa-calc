// 학점(평점평균) 계산 — 등급 평점은 학칙 예시(서울대 4.3 별표1, 명지대 4.5) 기준, 확인일 2026-12-07
var SCALES = {
  '4.5': { max: 4.5, grades: [['A+', 4.5], ['A0', 4.0], ['B+', 3.5], ['B0', 3.0], ['C+', 2.5], ['C0', 2.0], ['D+', 1.5], ['D0', 1.0], ['F', 0]] },
  '4.3': { max: 4.3, grades: [['A+', 4.3], ['A0', 4.0], ['A-', 3.7], ['B+', 3.3], ['B0', 3.0], ['B-', 2.7], ['C+', 2.3], ['C0', 2.0], ['C-', 1.7], ['D+', 1.3], ['D0', 1.0], ['D-', 0.7], ['F', 0]] }
};
var round2 = function (v) { return Math.round((v + 1e-9) * 100) / 100; };

// courses: [{credit, grade}] grade는 등급 문자 또는 'P'/'NP'. P/NP는 평점에서 빼고 P만 취득학점에 넣는다. F는 평점에 0으로 들어가고 취득학점에서 빠진다.
function gpa(courses, scale) {
  var map = {}; SCALES[scale].grades.forEach(function (g) { map[g[0]] = g[1]; });
  var pts = 0, gpaCredits = 0, earned = 0;
  courses.forEach(function (c) {
    var cr = +c.credit;
    if (!(cr > 0) || !c.grade) return;
    if (c.grade === 'P') { earned += cr; return; }
    if (c.grade === 'NP') return;
    pts += cr * map[c.grade]; gpaCredits += cr;
    if (c.grade !== 'F') earned += cr;
  });
  return { points: pts, gpaCredits: gpaCredits, earned: earned, gpa: gpaCredits ? pts / gpaCredits : 0 };
}
// 이전 누적과 합치기
function cumulative(prevGpa, prevCredits, cur) {
  var c = prevCredits + cur.gpaCredits;
  return c ? (prevGpa * prevCredits + cur.points) / c : 0;
}
// 단순 비례 환산 (학교 공식 환산표와 다를 수 있음)
function convert(v, from, to) { return v / from * to; }
// 다음 학기 c학점에서 받아야 할 평점
function needNext(curGpa, curCredits, target, nextCredits) {
  return (target * (curCredits + nextCredits) - curGpa * curCredits) / nextCredits;
}

if (typeof module !== 'undefined') {
  var assert = require('assert');
  // 3학점 A+, 3학점 B0, 2학점 C+ (4.5) → (13.5+9+5)/8 = 3.4375 → 3.44
  var r = gpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'B0' }, { credit: 2, grade: 'C+' }], '4.5');
  assert.strictEqual(r.points, 27.5); assert.strictEqual(round2(r.gpa), 3.44);
  // F는 분모에 들어가고 취득학점에서 빠진다, P는 취득학점만
  r = gpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'F' }, { credit: 1, grade: 'P' }, { credit: 2, grade: 'NP' }], '4.5');
  assert.strictEqual(r.gpa, 2.25); assert.strictEqual(r.gpaCredits, 6); assert.strictEqual(r.earned, 4);
  // 4.3: A- 3학점, B+ 3학점, A0 2학점 → (11.1+9.9+8)/8 = 3.625 → 3.63
  r = gpa([{ credit: 3, grade: 'A-' }, { credit: 3, grade: 'B+' }, { credit: 2, grade: 'A0' }], '4.3');
  assert.strictEqual(round2(r.gpa), 3.63);
  // 페이지 기본 예시 (4.5): 3 A+, 3 A0, 3 B+, 3 B0, 2 A+, 1 P → (13.5+12+10.5+9+9)/14 = 54/14 = 3.857 → 3.86
  r = gpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'A0' }, { credit: 3, grade: 'B+' }, { credit: 3, grade: 'B0' }, { credit: 2, grade: 'A+' }, { credit: 1, grade: 'P' }], '4.5');
  assert.strictEqual(round2(r.gpa), 3.86); assert.strictEqual(r.earned, 15);
  // 누적: 이전 3.5·60학점 + 이번 54점/14학점 → (210+54)/74 = 3.5676 → 3.57
  assert.strictEqual(round2(cumulative(3.5, 60, r)), 3.57);
  // 환산: 3.8/4.5 → 4.3 = 3.6311 → 3.63, 100점 84.44
  assert.strictEqual(round2(convert(3.8, 4.5, 4.3)), 3.63); assert.strictEqual(round2(convert(3.8, 4.5, 100)), 84.44);
  // 목표: 3.2·90학점, 다음 18학점으로 3.3 → (3.3×108 − 288)/18 = 3.8
  assert.strictEqual(round2(needNext(3.2, 90, 3.3, 18)), 3.8);
  // 빈 입력
  assert.strictEqual(gpa([{ credit: '', grade: 'A+' }], '4.5').gpa, 0);
  console.log('gpa.js assert ok');
}
