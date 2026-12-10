// 검사 스크립트 자체가 제대로 잡아내는지 + 실제 사이트 전체 검사
const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('./check-site.js');

test('금지 문구와 빠진 문구를 잡아냄', () => {
  const errs = c.checkText('x', '<p>일하는 태도</p>', ['원근'], ['일하는 태도']);
  assert.equal(errs.length, 2);
});

test('주석 안의 글은 금지 문구로 보지 않음', () => {
  assert.equal(c.checkText('x', '<!-- 일하는 태도 --><p>원근</p>', ['원근'], ['일하는 태도']).length, 0);
});

test('전화번호 모양을 잡아냄', () => {
  assert.ok(c.PHONE.test('010-1234-5678'));
  assert.ok(!c.PHONE.test('GPA 3.87 / 4.5, 2019 — 2025.02'));
});

test('프로젝트 순서가 바뀌면 잡아냄', () => {
  const ok = 'data-project="arm-factory" data-project="patrol-robot" data-project="cook-vision" data-project="smart-crosswalk"';
  const bad = 'data-project="patrol-robot" data-project="arm-factory" data-project="cook-vision" data-project="smart-crosswalk"';
  assert.equal(c.checkProjectOrder(ok).length, 0);
  assert.equal(c.checkProjectOrder(bad).length, 1);
});

test('주력 줄에 ROS2가 있으면 잡아냄', () => {
  const main = 'Python C Java FastAPI WebSocket MySQL Ubuntu Git VirtualBox Visual Studio Code CATIA Fusion 360';
  const used = 'ROS2 YOLO TypeScript Next.js Three.js Supabase Vitest GitHub Actions pytest';
  const html = (m) => `<ul data-skill-group="main">${m}</ul><ul data-skill-group="used">${used}</ul>`;
  assert.equal(c.checkSkills(html(main)).length, 0);
  assert.equal(c.checkSkills(html(main + ' ROS2')).length, 1);
});

test('실제 사이트 전체: 문제 0개', () => {
  const errors = c.checkAll();
  assert.deepEqual(errors, []);
});
