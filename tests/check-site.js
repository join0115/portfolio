// 사이트 검사: 링크가 살아 있는지, 꼭 있어야 할 사실이 있는지, 없어야 할 문구가 없는지
// 실행: 포폴 폴더에서
//   node tests/check-site.js            (내 컴퓨터 파일만 검사)
//   node tests/check-site.js --online   (밖으로 나가는 링크도 열어 봄)
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const textOf = (html) =>
  stripComments(html)
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

const PAGES = [
  'index.html',
  'portfolio-doc.html',
  'projects/arm-factory.html',
  'projects/cook-vision.html',
  'projects/smart-crosswalk.html',
];

// ── 꼭 있어야 할 것 / 없어야 할 것 ─────────────────────
const INDEX_REQUIRED = [
  '원근', '큰 그림은 멀리, 디테일은 가까이.',
  '조원근', 'Jo Won Geun', '로봇 소프트웨어 엔지니어', '구직 중',
  '대진대학교', '휴먼로봇융합전공', '3.87', '삼성 AXI 부트캠프',
  'join0115@naver.com', 'github.com/join0115',
  'AI 코딩 도구 활용',
];
const INDEX_FORBIDDEN = ['일하는 태도', '遠', '近'];
const PHONE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/;
const PROJECT_ORDER = ['arm-factory', 'cook-vision', 'patrol-robot', 'smart-crosswalk'];
const SKILLS_MAIN = ['Python', 'C', 'Java', 'FastAPI', 'WebSocket', 'MySQL', 'Ubuntu', 'Git',
  'VirtualBox', 'Visual Studio Code', 'CATIA', 'Fusion 360'];
const SKILLS_USED = ['ROS2', 'YOLO', 'TypeScript', 'Next.js', 'Three.js', 'Supabase', 'Vitest',
  'GitHub Actions', 'pytest'];

const DETAIL_RULES = {
  'projects/arm-factory.html': {
    required: ['547', 'arm-factory.vercel.app', 'github.com/join0115/Arm-Factory', 'AI 코딩 도구'],
    forbidden: [],
  },
  'projects/cook-vision.html': {
    required: ['95', 'github.com/join0115/Cook-Vision'],
    forbidden: [],
  },
  'portfolio-doc.html': {
    required: ['Arm Factory', '547', '95', '62', '큰 그림은 멀리, 디테일은 가까이.', 'AI 코딩 도구 활용',
      'github.com/join0115/Smart_Crosswalk', '컴퓨터활용능력 2급'],
    forbidden: ['아직 비어', '직접 모아 라벨링', '일하는 태도', '보드 간 통신 구조'],
  },
  'projects/smart-crosswalk.html': {
    required: ['62', 'github.com/join0115/Smart_Crosswalk'],
    forbidden: ['아직 비어 있습니다', '신호등 상태가 아직 반영되지 않습니다'],
  },
};

// ── 검사 함수 (각각 오류 문장 배열을 돌려줌) ─────────────
function checkText(name, html, required, forbidden) {
  const errors = [];
  const text = textOf(html);
  const raw = stripComments(html);
  for (const s of required) if (!text.includes(s) && !raw.includes(s)) errors.push(`${name}: "${s}" 없음`);
  for (const s of forbidden) if (text.includes(s)) errors.push(`${name}: 금지 문구 "${s}" 있음`);
  if (PHONE.test(text)) errors.push(`${name}: 전화번호처럼 보이는 글자 있음`);
  return errors;
}

function checkProjectOrder(html) {
  const pos = PROJECT_ORDER.map((p) => html.indexOf(`data-project="${p}"`));
  if (pos.some((i) => i < 0)) return [`index.html: 프로젝트 표시(data-project) 누락 ${PROJECT_ORDER.filter((_, k) => pos[k] < 0)}`];
  for (let k = 1; k < pos.length; k++) if (pos[k] < pos[k - 1]) return ['index.html: 프로젝트 순서가 다름'];
  return [];
}

function skillGroup(html, name) {
  const m = stripComments(html).match(new RegExp(`data-skill-group="${name}"[^>]*>([\\s\\S]*?)<\\/(?:ul|div|section)>`));
  return m ? textOf(m[1]) : null;
}

function checkSkills(html) {
  const errors = [];
  const main = skillGroup(html, 'main');
  const used = skillGroup(html, 'used');
  if (main === null) return ['index.html: 주력 기술 묶음(data-skill-group="main") 없음'];
  if (used === null) return ['index.html: 써 본 기술 묶음(data-skill-group="used") 없음'];
  for (const s of SKILLS_MAIN) if (!main.includes(s)) errors.push(`주력에 ${s} 없음`);
  for (const s of ['ROS2', 'YOLO', 'TypeScript', 'Three.js']) if (main.includes(s)) errors.push(`주력에 ${s}가 있음 (써 본 것이어야 함)`);
  for (const s of SKILLS_USED) if (!used.includes(s)) errors.push(`써 본 것에 ${s} 없음`);
  return errors;
}

function localLinks(file, html) {
  const out = [];
  const re = /\b(?:href|src)="([^"]+)"/g;
  let m;
  const clean = stripComments(html);
  while ((m = re.exec(clean))) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:|#)/.test(u)) continue;
    const p = decodeURIComponent(u.split(/[?#]/)[0]);
    if (!p) continue;
    out.push(path.normalize(path.join(path.dirname(path.join(ROOT, file)), p)));
  }
  return out;
}

function checkLocalLinks() {
  const errors = [];
  for (const f of PAGES) {
    if (!fs.existsSync(path.join(ROOT, f))) { errors.push(`${f}: 파일 없음`); continue; }
    for (const target of localLinks(f, read(f))) {
      if (!fs.existsSync(target)) errors.push(`${f}: 링크 대상 없음 → ${path.relative(ROOT, target)}`);
    }
  }
  return errors;
}

function checkAll() {
  const errors = [...checkLocalLinks()];
  if (fs.existsSync(path.join(ROOT, 'index.html'))) {
    const idx = read('index.html');
    errors.push(...checkText('index.html', idx, [...INDEX_REQUIRED], INDEX_FORBIDDEN));
    if (!/href="[^"]*조원근_포트폴리오_문서\.pdf"/.test(stripComments(idx))) errors.push('index.html: PDF 내려받기 링크 없음');
    errors.push(...checkProjectOrder(idx), ...checkSkills(idx));
  }
  for (const [f, rule] of Object.entries(DETAIL_RULES)) {
    if (fs.existsSync(path.join(ROOT, f))) errors.push(...checkText(f, read(f), rule.required, rule.forbidden));
  }
  return errors;
}

async function checkOnline() {
  const urls = new Set();
  for (const f of PAGES) {
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    for (const m of stripComments(read(f)).matchAll(/\bhref="(https?:[^"]+)"/g)) urls.add(m[1]);
  }
  const errors = [];
  for (const u of urls) {
    try {
      const r = await fetch(u, { redirect: 'follow' });
      console.log(`${r.status}  ${u}`);
      if (r.status !== 200) errors.push(`${u} → ${r.status}`);
    } catch (e) { errors.push(`${u} → ${e.message}`); }
  }
  return errors;
}

module.exports = { checkAll, checkText, checkProjectOrder, checkSkills, textOf, PHONE };

if (require.main === module) {
  (async () => {
    const errors = checkAll();
    if (process.argv.includes('--online')) errors.push(...(await checkOnline()));
    if (errors.length) {
      console.log(`문제 ${errors.length}개`);
      for (const e of errors) console.log(' - ' + e);
      process.exit(1);
    }
    console.log('문제 없음');
  })();
}
