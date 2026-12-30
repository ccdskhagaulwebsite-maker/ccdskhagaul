/* CCDS ERP — small helpers shared by the public and parent pages (pay, verify, online, privacy, parent app). */
(function () {
  'use strict';
  var API = (window.ERP_CONFIG || {}).apiUrl;
  var P = window.PUB = {};
  /** Inside the CCDS Khagaul store app: switch on phone notifications for this login.
      call(action, data) must send to the ERP with the signed-in token. Safe to call on every start. */
  P.native = function () { return !!window.CCDSNative; };
  /** Inside the CCDS Khagaul store app: send this phone's notification code to the ERP for this login.
      call(action, data) must send to the ERP with the signed-in token. Safe to call on every start. */
  P.pushInit = function (call) {
    var N = window.CCDSNative; if (!N) return;
    P._pushCall = call; P._pushState = 'waiting for the phone code';
    var tries = 0;
    (function poll() {
      var t = ''; try { t = N.token(); } catch (e) {}
      if (t) {
        try { localStorage.setItem('ccdsPushToken', t); } catch (e) {}
        P._pushState = 'sending to the ERP';
        call('push.register', { token: t, platform: N.platform ? N.platform() : 'android' }).then(function () { P._pushState = 'saved'; }).catch(function (r) { P._pushState = 'save failed: ' + ((r && r.error) || r); });
        return;
      }
      var er = ''; try { er = N.tokenError(); } catch (e) {}
      if (er) { P._pushState = 'error: ' + er; return; }
      if (++tries < 40) setTimeout(poll, 500); else P._pushState = 'no phone code from Google after 20 seconds';
    })();
  };
  /* ---------- pop-ups without the store app: iPhone (from the Home Screen) and computer browsers ---------- */
  var FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  P.isIOS = function () { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); };
  P.standalone = function () { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; };
  /** 'native' (store app) · 'needHome' (iPhone, open from Safari: add to Home Screen first) · 'unsupported' · 'on' · 'blocked' · 'off' */
  P.webPushState = function () {
    if (P.native()) return 'native';
    if (P.isIOS() && !P.standalone()) return 'needHome';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    var t = ''; try { t = localStorage.getItem('ccdsWebPush') || ''; } catch (e) {}
    return Notification.permission === 'granted' && t ? 'on' : 'off';
  };
  P._webCfg = null;
  P.webPushConfig = function () { return P._webCfg ? Promise.resolve(P._webCfg) : P.call('push.webConfig', {}).then(function (c) { P._webCfg = c; return c; }); };
  function webToken(c) {
    return navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).then(function (reg) {
      return Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-messaging.js')]).then(function (m) {
        var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(c.config);
        return m[1].getToken(m[1].getMessaging(app), { vapidKey: c.vapidKey, serviceWorkerRegistration: reg });
      });
    });
  }
  /** Tap "Turn on" (must come from a tap): asks the phone / browser, then tells the ERP. */
  P.webPushOn = function (call) {
    return P.webPushConfig().then(function (c) {
      if (!c || !c.on) throw { error: 'The school has not switched on pop-up notifications yet.' };
      return Notification.requestPermission().then(function (p) {
        if (p !== 'granted') throw { error: p === 'denied' ? 'Notifications are blocked for this site. Allow them in the browser or phone settings, then try again.' : 'Notifications were not allowed.' };
        return webToken(c);
      }).then(function (t) {
        if (!t) throw { error: 'Could not get a notification code. Please try again.' };
        try { localStorage.setItem('ccdsWebPush', t); localStorage.setItem('ccdsPushToken', t); } catch (e) {}
        return call('push.register', { token: t, platform: 'web' });
      });
    });
  };
  /** On every start: if pop-ups were already allowed here, refresh the code quietly (no question shown). */
  P.webPushAuto = function (call) {
    if (P.webPushState() !== 'on') return;
    P.webPushConfig().then(function (c) { if (c && c.on) return webToken(c).then(function (t) { if (t) { try { localStorage.setItem('ccdsWebPush', t); localStorage.setItem('ccdsPushToken', t); } catch (e) {} return call('push.register', { token: t, platform: 'web' }); } }); }).catch(function () {});
  };
  /** A card for the app's menu: shows how to get pop-ups on this phone / computer. */
  P.webPushCard = function (call, box) {
    var st = P.webPushState(); if (st === 'native' || !box) return;
    var msg = { needHome: 'To get school notifications on this iPhone, first add the app to the Home Screen: tap <b>Share</b> ▸ <b>Add to Home Screen</b>, then open it from the Home Screen and come back here. (Needs iOS 16.4 or newer.)', unsupported: 'This browser cannot show notifications. Use Chrome, Edge or Safari, or the CCDS Khagaul app.', blocked: 'Notifications are blocked for this site. Allow them in the browser or phone settings.', on: '✓ Pop-up notifications are on for this ' + (P.isIOS() ? 'iPhone' : 'device') + '.', off: 'Get a pop-up when the school sends a notice, a fee receipt, homework or marks.' }[st];
    P.webPushConfig().then(function (c) {
      if (!c || !c.on) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="card"><b>🔔 Notifications</b><p class="muted small" style="margin:6px 0 0">' + msg + '</p>' + (st === 'off' ? '<button class="btn primary" id="wpon" style="margin-top:10px">Turn on notifications</button>' : '') + '<div id="wpr" class="small" style="margin-top:6px"></div></div>';
      var b = box.querySelector('#wpon');
      if (b) b.onclick = function () { b.disabled = true; b.textContent = 'Please wait…'; P.webPushOn(call).then(function () { P.webPushCard(call, box); }).catch(function (r) { b.disabled = false; b.textContent = 'Turn on notifications'; box.querySelector('#wpr').textContent = (r && r.error) || 'Could not turn on notifications.'; }); };
    }).catch(function () { box.innerHTML = ''; });
  };
  /** For ERP ▸ Phone app: what this phone says about notifications. */
  P.pushCheck = function () {
    var N = window.CCDSNative, out = { inApp: !!N, platform: 'web', plugin: !!N, permission: '', state: P._pushState || '', token: '' };
    if (N) { try { out.platform = N.platform(); out.permission = N.permission(); out.token = (N.token() || '').slice(0, 12); if (!out.state && N.tokenError()) out.state = 'error: ' + N.tokenError(); } catch (e) { out.pluginError = String(e && e.message || e); } }
    out.headers = 'native';
    return out;
  };
  /** Before signing out: this phone stops getting this login's notifications. */
  P.pushOff = function (call) { var t = ''; try { t = localStorage.getItem('ccdsPushToken') || ''; } catch (e) {} try { localStorage.removeItem('ccdsWebPush'); } catch (e) {} return t ? call('push.unregister', { token: t }).catch(function () {}) : Promise.resolve(); };
  P.openNotifSettings = function () { try { window.CCDSNative.openSettings(); } catch (e) {} };
  /** Line icons for the phone apps (24×24, stroke = currentColor). */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20"/><path d="M8 7h8M8 11h6"/>',
    test: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 2.5 2.5L16 9"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    check: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="m9 15 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    table: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 10h18M9 10v11M15 10v11"/>',
    bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 21v-4M16 21v-4"/><circle cx="8" cy="14" r=".8"/><circle cx="16" cy="14" r=".8"/>',
    photo: '<rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="10.5" r="1.8"/><path d="m21 16-5-5-9 9"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    rupee: '<path d="M7 4h10M7 8.5h10M7 13l7 7M7 13h2.5a4.5 4.5 0 0 0 0-9"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    video: '<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',
    lib: '<path d="M5 3h4v18H5zM10 3h4v18h-4z"/><path d="m15 4 3.8-1 2.6 17.6-3.8 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="M8 13h2M14 13h2M8 17h2"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
    chart: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="7" width="3" height="11" rx="1"/><rect x="16" y="3" width="3" height="15" rx="1"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1.5"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8S10.5 3 7.8 3.6C5.5 4 6.5 8 12 8zM12 8s1.5-5 4.2-4.4C18.5 4 17.5 8 12 8z"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
  };
  P.ic = function (n, size) { return '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.grid) + '</svg>'; };
  /** Simple formatting typed by teachers: **bold**, *italic*, __underline__, lines starting "- " or "1. " become lists. */
  P.md = function (t) {
    var e = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var inl = function (x) { return x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/(^|[^*])\*([^*\n]+?)\*/g, '$1<i>$2</i>'); };
    var out = [], list = null;
    e(t || '').split('\n').forEach(function (ln) {
      var b = ln.match(/^\s*[-•]\s+(.*)$/), n = ln.match(/^\s*\d+[.)]\s+(.*)$/), k = b ? 'ul' : n ? 'ol' : null;
      if (k !== list) { if (list) out.push('</' + list + '>'); if (k) out.push('<' + k + ' style="margin:4px 0;padding-left:22px">'); list = k; }
      if (k) out.push('<li>' + inl((b || n)[1]) + '</li>'); else out.push(inl(ln) + '<br>');
    });
    if (list) out.push('</' + list + '>');
    return out.join('').replace(/(<br>)+$/, '');
  };
  P.$ = function (s, r) { return (r || document).querySelector(s); };
  P.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  P.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  P.rs = function (n) { var v = Math.round(Number(n) || 0); return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN'); };
  P.d = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : iso; };
  P.today = function () { var d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 10); };
  P.q = function (k) { return new URLSearchParams(location.search).get(k) || ''; };
  P.logo = function () { return new URL('logo.png', location.href).href; };
  P.signinHelp = function (root) {
    /* Sign-in pages (30 Dec 2026): an eye to show / hide the password, and the Sign in button stays off until the
       Privacy Policy / DPDP box is ticked. */
    root = root || document;
    Array.prototype.slice.call(root.querySelectorAll('input[type=password]')).forEach(function (inp) {
      if (inp.getAttribute('data-eye')) return; inp.setAttribute('data-eye', '1');
      var box = document.createElement('span'); box.className = 'pwbox'; inp.parentNode.insertBefore(box, inp); box.appendChild(inp);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pweye'; b.setAttribute('aria-label', 'Show password'); b.title = 'Show password';
      var eye = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
      var shut = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.9 17.9A10.1 10.1 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M1 1l22 22"/></svg>';
      b.innerHTML = eye;
      b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = show ? shut : eye; b.title = show ? 'Hide password' : 'Show password'; b.setAttribute('aria-label', b.title); inp.focus(); };
      box.appendChild(b);
    });
    var ag = root.querySelector('input[name=agree], #ag'), go = root.querySelector('#go');
    if (ag && go && !ag.getAttribute('data-gate')) {
      ag.setAttribute('data-gate', '1');
      var set = function () { go.disabled = !ag.checked; go.classList.toggle('gated', !ag.checked); go.title = ag.checked ? '' : 'Tick the box above to sign in'; };
      ag.addEventListener('change', set); set();
    }
  };
  P.qr = function (text, cell) { if (!window.qrcode) return ''; var q = window.qrcode(0, 'M'); q.addData(String(text)); q.make(); return q.createSvgTag({ cellSize: cell || 3, margin: 0, scalable: true }); };
  P.token = function (t) { try { if (t === undefined) return localStorage.getItem('ccdsParentToken') || ''; if (t) localStorage.setItem('ccdsParentToken', t); else localStorage.removeItem('ccdsParentToken'); } catch (e) { P._t = t; } return t || P._t || ''; };
  /** Calls the ERP. Resolves with data; rejects with { error, code }. */
  P.call = function (action, data, token) {
    if (!API) return Promise.reject({ error: 'The school server address is not set yet.', code: 'no_api' });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: token || '', data: data || {} }) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Cannot reach the school. Check the internet and try again.', code: 'network' }; })
      .then(function (r) { if (!r.ok) throw r; return r.data; });
  };
  P.head = function (title, sub) {
    return '<header class="ph"><img src="logo.png" alt=""><div><div class="pn">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</div><div class="pa">Hospital Road, Khagaul, Patna – 801105 · CBSE Aff. No. 330894</div></div></header>' + (title ? '<div class="pt"><h1>' + P.esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' : '');
  };
  P.foot = function () { return '<footer class="pf">www.ccdskhagaul.com · khagaul.ccds@gmail.com · +91 6115 232029 · +91 94734 66902<br><a href="privacy.html">Privacy Policy</a></footer>'; };
  P.msg = function (el, text, kind) { el.innerHTML = '<div class="pmsg ' + (kind || '') + '">' + text + '</div>'; };
  P.busy = function (btn, on) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.t = btn.textContent; btn.textContent = 'Please wait…'; } else if (btn.dataset.t) btn.textContent = btn.dataset.t; };
})();
