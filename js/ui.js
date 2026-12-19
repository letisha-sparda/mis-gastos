// Utilidades de interfaz: escapar texto, avisos y hojas (ventanas).
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

const sheet = () => document.getElementById('sheet');
export function openSheet(html) {
  document.getElementById('sheet-body').innerHTML = html;
  const d = sheet();
  if (!d.open) d.showModal();
  const first = d.querySelector('[autofocus]');
  if (first && window.matchMedia('(min-width: 861px)').matches) first.focus();
}
export function closeSheet() { const d = sheet(); if (d.open) d.close(); }

export function sheetHeader(title) {
  return `<div class="sheet-h"><h2>${esc(title)}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Cerrar"><i class="ti ti-x"></i></button></div>`;
}

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ICONOS = ['ti-home', 'ti-gas-station', 'ti-cat', 'ti-paw', 'ti-coffee', 'ti-shopping-cart', 'ti-bulb', 'ti-first-aid-kit', 'ti-shirt', 'ti-confetti', 'ti-stethoscope', 'ti-alert-triangle', 'ti-dots', 'ti-car', 'ti-bus', 'ti-device-mobile', 'ti-wifi', 'ti-tools-kitchen-2', 'ti-gift', 'ti-plane', 'ti-book', 'ti-barbell', 'ti-heart', 'ti-sparkles', 'ti-scissors', 'ti-movie', 'ti-music', 'ti-school', 'ti-baby-carriage', 'ti-receipt'];
