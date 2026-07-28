/* 프로젝트 상세 페이지 공통 스크립트
   메인 페이지와 같은 저장소 키('theme')를 써서,
   메인에서 고른 테마가 상세 페이지로 넘어와도 그대로 유지됩니다. */

// ── 1. 테마 전환 ────────────────────────────────
(function () {
  var root = document.documentElement;
  var saved = localStorage.getItem('theme');
  if (saved) {
    root.dataset.theme = saved;
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    root.dataset.theme = 'light';
  }

  var btn = document.getElementById('themeBtn');
  if (btn) {
    btn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem('theme', next);
    });
  }
})();

// ── 2. 스크롤하면 서서히 나타나기 ────────────────
(function () {
  var targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('on');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  targets.forEach(function (el) { io.observe(el); });
})();
