(function initTgSubscriptionGate() {
  const scriptEl = document.currentScript;
  const slug = (scriptEl && scriptEl.getAttribute('data-slug')) || 'hub';
  const params = new URLSearchParams(window.location.search);
  const utmSrc = params.get('utm_source') || '';
  const utmCmp = params.get('utm_campaign') || '';
  const access = params.get('access') || '';

  try {
    if (utmSrc) sessionStorage.setItem('kai_utm_source', utmSrc);
    if (utmCmp) sessionStorage.setItem('kai_utm_campaign', utmCmp);
  } catch (e) {}

  function initTelegramMiniApp() {
    function bind(tg) {
      if (!tg) return;
      try {
        tg.ready();
        tg.expand();
        if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#060911');
        if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#060911');
      } catch (e) {}
      if (!window.__kaiTgLinksBound) {
        window.__kaiTgLinksBound = true;
        document.addEventListener('click', function (ev) {
          const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
          if (!a) return;
          const href = a.getAttribute('href') || '';
          if (href.startsWith('https://t.me/') && typeof tg.openTelegramLink === 'function') {
            ev.preventDefault();
            tg.openTelegramLink(href);
          }
        });
      }
    }
    if (window.Telegram && window.Telegram.WebApp) {
      bind(window.Telegram.WebApp);
      return;
    }
    // Load official Telegram WebApp SDK only over HTTPS (skip local file:// renders)
    if (window.location && window.location.protocol === 'https:') {
      const s = document.createElement('script');
      s.src = 'https://telegram.org/js/telegram-web-app.js';
      s.async = true;
      s.onload = function () {
        if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) {
          bind(window.Telegram.WebApp);
        }
      };
      (document.head || document.documentElement).appendChild(s);
    }
  }

  initTelegramMiniApp();

  const verifiedNow = access === 'sub1' || utmSrc === 'tg_bot';
  function propagateInternalLinks() {
    let src = utmSrc;
    let cmp = utmCmp;
    try {
      if (!src) src = sessionStorage.getItem('kai_utm_source') || 'tg_bot';
      if (!cmp) cmp = sessionStorage.getItem('kai_utm_campaign') || '';
    } catch (e) {
      if (!src) src = 'tg_bot';
    }
    document.querySelectorAll('a[href]').forEach(a => {
      const raw = a.getAttribute('href') || '';
      if (!raw || raw.startsWith('http') || raw.startsWith('#') || raw.startsWith('mailto:') || a.hasAttribute('download')) return;
      if (!/\.html(\?|$)/.test(raw)) return;
      const [base, qs] = raw.split('?');
      const sp = new URLSearchParams(qs || '');
      sp.set('access', 'sub1');
      if (src && !sp.get('utm_source')) sp.set('utm_source', src);
      if (cmp && !sp.get('utm_campaign')) sp.set('utm_campaign', cmp);
      a.setAttribute('href', base + '?' + sp.toString());
    });
  }

  if (verifiedNow) {
    try {
      localStorage.setItem('kai_tg_sub_ok', '1');
      localStorage.setItem('kai_tg_sub_ts', String(Date.now()));
    } catch (e) {}
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', propagateInternalLinks);
    else propagateInternalLinks();
    return;
  }

  let hasPass = false;
  try {
    const ok = localStorage.getItem('kai_tg_sub_ok') === '1';
    const ts = Number(localStorage.getItem('kai_tg_sub_ts') || '0');
    // Valid for 30 days after confirmed bot check
    hasPass = ok && ts > 0 && (Date.now() - ts) < 30 * 24 * 60 * 60 * 1000;
  } catch (e) {}

  if (hasPass) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', propagateInternalLinks);
    else propagateInternalLinks();
    return;
  }

  function mountGate() {
    const wrap = document.querySelector('.wrap');
    if (wrap) {
      wrap.style.filter = 'blur(8px)';
      wrap.style.pointerEvents = 'none';
      wrap.style.userSelect = 'none';
      wrap.setAttribute('aria-hidden', 'true');
    }

    const overlay = document.createElement('div');
    overlay.id = 'kaiTgGate';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:9999',
      'background:rgba(6,9,17,0.86)', 'backdrop-filter:blur(6px)',
      'display:flex', 'align-items:center', 'justify-content:center', 'padding:18px'
    ].join(';');

    const botUrl = 'https://t.me/kontur_ai_tools_bot?start=m_' + encodeURIComponent(slug) + '__web_gate';

    overlay.innerHTML = [
      '<div style="max-width:460px;width:100%;background:#0f1726;border:1px solid rgba(163,230,53,0.42);border-radius:18px;padding:26px 22px;color:#f3f7ff;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;line-height:1.55;">',
      '  <div style="display:inline-block;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#a3e635;background:rgba(163,230,53,0.12);border:1px solid rgba(163,230,53,0.35);padding:5px 11px;border-radius:999px;margin-bottom:14px;">Доступ для подписчиков</div>',
      '  <h2 style="font-size:22px;line-height:1.22;margin:0 0 10px;font-weight:800;">Инструмент бесплатный после подписки на канал @artem_grigoryan_ai</h2>',
      '  <p style="font-size:14.5px;color:#98a7c4;margin:0 0 18px;">Нажми кнопку ниже: бот за 5 секунд проверит подписку на канал и сразу откроет тебе доступ ко всем 12 рабочим инструментам без PDF-воды.</p>',
      '  <div style="display:grid;gap:10px;">',
      '    <a href="' + botUrl + '" style="display:block;text-align:center;padding:14px 16px;border-radius:11px;background:#a3e635;color:#060911;text-decoration:none;font-weight:800;font-size:15px;">Подтвердить подписку в @kontur_ai_tools_bot</a>',
      '    <a href="https://t.me/artem_grigoryan_ai" target="_blank" style="display:block;text-align:center;padding:11px 14px;border-radius:11px;border:1px solid rgba(255,255,255,0.14);color:#dbe6fa;text-decoration:none;font-weight:600;font-size:14px;">Сначала посмотреть канал @artem_grigoryan_ai</a>',
      '  </div>',
      '</div>'
    ].join('');

    document.body.appendChild(overlay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountGate);
  } else {
    mountGate();
  }
})();
