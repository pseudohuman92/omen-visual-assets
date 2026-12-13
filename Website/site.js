/* OMEN — Shared Site Chrome Helper (Mobile Navigation, Footer Year, Rules Keyword Search) */
(() => {
  if (window.__omenSiteChromeInit) return;
  window.__omenSiteChromeInit = true;

  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const keywordSearch = document.getElementById('keyword-search');
  if (keywordSearch) {
    keywordSearch.addEventListener('input', event => {
      const q = event.target.value.toLowerCase().trim();
      document.querySelectorAll('#keyword-list details').forEach(item => {
        item.hidden = !item.textContent.toLowerCase().includes(q);
      });
    });
  }
})();
