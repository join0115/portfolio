/* ─────────────────────────────────────────────
   첫 화면 로봇팔 계산 (평면 3관절 팔)
   - 링크 길이 비율은 Arm Factory와 같습니다 (0.30 / 0.25 / 0.10 m)
   - 역기구학도 Arm Factory와 같은 해석적 방법입니다
     ① 손목점 = 끝점 − L3·(cosφ, sinφ)
     ② 코사인 법칙으로 q2 → q1
     ③ q3 = φ − q1 − q2
   - 화면에 그리는 코드는 index.html 아래쪽에 있습니다.
   ───────────────────────────────────────────── */
(function (root) {
  'use strict';

  var L = [0.30, 0.25, 0.10];
  var R_MIN = Math.abs(L[0] - L[1]);   // 손목점이 닿는 가장 가까운 거리
  var R_MAX = L[0] + L[1];             // 손목점이 닿는 가장 먼 거리
  var EPS = 1e-6;

  // 관절 각도 → 끝점 위치·방향
  function forward(q1, q2, q3) {
    var a = q1, b = q1 + q2, c = q1 + q2 + q3;
    return {
      x: L[0] * Math.cos(a) + L[1] * Math.cos(b) + L[2] * Math.cos(c),
      y: L[0] * Math.sin(a) + L[1] * Math.sin(b) + L[2] * Math.sin(c),
      phi: c
    };
  }

  // 끝점 위치·방향 → 관절 각도. 닿지 않으면 null
  // elbowUp: 팔꿈치가 위로 꺾인 자세(기본)
  function solveIK(x, y, phi, elbowUp) {
    if (elbowUp === undefined) elbowUp = true;
    var wx = x - L[2] * Math.cos(phi);
    var wy = y - L[2] * Math.sin(phi);
    var c2 = (wx * wx + wy * wy - L[0] * L[0] - L[1] * L[1]) / (2 * L[0] * L[1]);
    if (c2 > 1 + 1e-12 || c2 < -1 - 1e-12) return null;
    c2 = Math.max(-1, Math.min(1, c2));
    var q2 = (elbowUp ? -1 : 1) * Math.acos(c2);
    var q1 = Math.atan2(wy, wx) - Math.atan2(L[1] * Math.sin(q2), L[0] + L[1] * Math.cos(q2));
    return { q1: q1, q2: q2, q3: phi - q1 - q2 };
  }

  // 닿지 않는 목표 → 같은 방향으로 닿는 데까지만 옮긴 목표
  function reachable(x, y, phi) {
    var ox = L[2] * Math.cos(phi), oy = L[2] * Math.sin(phi);
    var wx = x - ox, wy = y - oy;
    var d = Math.sqrt(wx * wx + wy * wy);
    var lo = R_MIN + EPS, hi = R_MAX - EPS;
    if (d >= lo && d <= hi) return { x: x, y: y };
    var ux = d > 1e-12 ? wx / d : 1, uy = d > 1e-12 ? wy / d : 0;
    var r = d < lo ? lo : hi;
    return { x: ux * r + ox, y: uy * r + oy };
  }

  var api = { L: L, forward: forward, solveIK: solveIK, reachable: reachable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ArmIK = api;
})(typeof window !== 'undefined' ? window : this);
