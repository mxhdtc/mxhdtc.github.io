(() => {
  const nav = document.querySelector('#navigation');
  const menu = document.querySelector('.menu');
  const extra = document.querySelector('#more');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('span').textContent = open ? '×' : '☰';
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.site-header')) setMenu(false);
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => setMenu(false));
  document.querySelectorAll('[data-more]').forEach(button => {
    button.onclick = () => {
      if (nav.classList.contains('open')) menu.focus();
      extra.showModal();
      extra.scrollTop = button.dataset.more ? document.getElementById('earlier').offsetTop - 75 : 0;
    };
  });
  extra.querySelector('button').onclick = () => extra.close();
  extra.addEventListener('click', event => {
    if (event.target !== extra) return;
    const r = extra.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) extra.close();
  });
  const fromFigma = () => {
    if (location.hash === '#compare') {
      document.getElementById('research').scrollIntoView({behavior:'instant'});
      document.querySelector('[data-compare]').click();
    }
  };
  window.addEventListener('hashchange', fromFigma);
  window.addEventListener('DOMContentLoaded', fromFigma);
})();
