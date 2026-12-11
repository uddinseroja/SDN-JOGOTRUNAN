// Bagikan ke WhatsApp — dipakai halaman pemain Duel Kuis (Game 1) dan Kartu Cerita (Game 2).
// Tombol berupa tautan https://wa.me/?text=… sehingga langsung membuka WhatsApp (aplikasi di HP,
// WhatsApp Web di laptop) dengan pesan ajakan yang sudah terisi; pemain tinggal memilih teman/grup.
export const WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.7 12.7-12.6C29.1 8.6 23 3 16 3zm0 23.2c-1.9 0-3.7-.5-5.3-1.4l-.4-.2-4.3 1.1 1.2-4.2-.3-.4c-1-1.6-1.5-3.5-1.5-5.4C5.4 9.8 10.1 5.2 16 5.2s10.6 4.6 10.6 10.4S21.8 26.2 16 26.2zm5.8-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.6-1.9-1.7-2.2-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

// Alamat dasar situs, mis. https://go-pintar.web.app/ (dari /main atau /cerita).
export const siteRoot = () => location.origin + location.pathname.replace(/[^/]*$/, '');
export const waUrl = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

// Tombol hijau WhatsApp. `text` = isi pesan lengkap (sudah berisi tautan).
export const waBtn = (text, label = 'Ajak Teman via WhatsApp', cls = '') =>
  `<a class="btn wa${cls ? ' ' + cls : ''}" href="${waUrl(text)}" target="_blank" rel="noopener">${WA_ICON}<span>${label}</span></a>`;

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* abaikan */ }
    ta.remove();
    return ok;
  }
}
