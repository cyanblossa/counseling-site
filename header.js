const toggle = document.querySelector('.toggle');
const label = toggle.querySelector('.toggle-label');
const menu = document.querySelector('#mobile-nav');

function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  label.textContent = open ? 'CLOSE' : 'MENU';
}

toggle.addEventListener('click', () => setMenu(menu.hidden));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});

menu.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  setMenu(false);
  if (!link.getAttribute('href').startsWith('#')) return;
  const target = document.getElementById(link.hash.slice(1));
  if (target && target.id !== 'top') {
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  } else {
    toggle.focus({ preventScroll: true });
  }
});

window.matchMedia('(min-width: 76rem)').addEventListener('change', event => {
  if (event.matches) {
    const returnFocus = menu.contains(document.activeElement) || document.activeElement === toggle;
    setMenu(false);
    if (returnFocus) document.querySelector('.desktop-nav a').focus();
  }
});
