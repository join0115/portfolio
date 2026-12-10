// 첫 화면 로봇팔 계산(assets/arm.js) 테스트
// 실행: 포폴 폴더에서  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const { L, forward, solveIK, reachable } = require('../assets/arm.js');

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const POINTS = [
  [0.4, 0.2, -Math.PI / 2],
  [0.3, -0.1, -Math.PI / 2],
  [0.2, 0.35, 0],
  [-0.3, 0.2, Math.PI],
  [0.5, 0.1, -0.3],
];

test('링크 길이는 Arm Factory와 같은 0.30 / 0.25 / 0.10', () => {
  assert.deepEqual(L, [0.30, 0.25, 0.10]);
});

for (const [x, y, phi] of POINTS) {
  for (const elbowUp of [true, false]) {
    test(`역기구학 → 순기구학 되돌리면 같은 점 (${x}, ${y}, ${phi.toFixed(2)}, elbowUp=${elbowUp})`, () => {
      const q = solveIK(x, y, phi, elbowUp);
      assert.ok(q, '풀려야 함');
      const p = forward(q.q1, q.q2, q.q3);
      assert.ok(near(p.x, x) && near(p.y, y), `위치 ${p.x},${p.y}`);
      assert.ok(Math.abs(angDiff(p.phi, phi)) < 1e-9, `방향 ${p.phi}`);
    });
  }
}

test('팔꿈치 위/아래는 q2 부호가 서로 다름', () => {
  const up = solveIK(0.4, 0.2, -Math.PI / 2, true);
  const down = solveIK(0.4, 0.2, -Math.PI / 2, false);
  assert.ok(Math.sign(up.q2) !== Math.sign(down.q2));
});

test('너무 먼 점과 기둥 바로 안쪽 점은 null', () => {
  assert.equal(solveIK(0.9, 0.3, 0), null);          // 최대 0.65m 밖
  assert.equal(solveIK(0.1, 0.0, 0), null);           // 손목점이 원점(최소 반경 0.05 안)
});

test('reachable은 어떤 점이든 풀리는 점으로 바꿈 (NaN 없음)', () => {
  const cases = [
    [5, 5, -Math.PI / 2], [0.1, 0, Math.PI], [0, 0, 0], [-3, -1, 0.5],
    [0.4, 0.2, -Math.PI / 2], [0.1, 0.0, -Math.PI / 2],
  ];
  for (const [x, y, phi] of cases) {
    const t = reachable(x, y, phi);
    assert.ok(Number.isFinite(t.x) && Number.isFinite(t.y), `${x},${y}`);
    const q = solveIK(t.x, t.y, phi);
    assert.ok(q && Number.isFinite(q.q1) && Number.isFinite(q.q2) && Number.isFinite(q.q3), `${x},${y} → 안 풀림`);
  }
});

test('reachable은 이미 닿는 점을 바꾸지 않음', () => {
  const t = reachable(0.4, 0.2, -Math.PI / 2);
  assert.ok(near(t.x, 0.4) && near(t.y, 0.2));
});
