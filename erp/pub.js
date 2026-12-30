/* CCDS ERP — small helpers shared by the public and parent pages (pay, verify, online, privacy, parent app). */
(function () {
  'use strict';
  var API = (window.ERP_CONFIG || {}).apiUrl;
  var P = window.PUB = {};
  /** Inside the CCDS Khagaul store app: switch on phone notifications for this login.
      call(action, data) must send to the ERP with the signed-in token. Safe to call on every start. */
  P.native = function () { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } };
  P.pushInit = function (call) {
    if (!P.native()) return;
    var PN = P._pn || (window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications) || (window.capacitorExports && window.capacitorExports.registerPlugin ? window.capacitorExports.registerPlugin('PushNotifications') : (window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('PushNotifications') : null)); if (!PN) return; P._pn = PN;
    try {
      [['ccds_bell', 'School notifications (school bell)', 'bell'], ['ccds_chime', 'School notifications (soft chime)', 'chime'], ['ccds_dingdong', 'School notifications (ding-dong)', 'dingdong'], ['ccds_default', 'School notifications', undefined]].forEach(function (c) {
        if (PN.createChannel) PN.createChannel({ id: c[0], name: c[1], description: 'Fees, attendance, homework, marks and notices from CCDS Khagaul', importance: 5, visibility: 1, sound: c[2], vibration: true, lights: true, lightColor: '#B3141B' }).catch(function () {});
      });
      if (!P._pushWired) {
        P._pushWired = true;
        PN.addListener('registration', function (t) { P._pushState = 'token'; try { localStorage.setItem('ccdsPushToken', t.value); } catch (e) {} (P._pushCall || call)('push.register', { token: t.value, platform: (window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || '' }).then(function () { P._pushState = 'saved'; }).catch(function (r) { P._pushState = 'save failed: ' + ((r && r.error) || r); }); });
        PN.addListener('registrationError', function (e) { P._pushState = 'error: ' + ((e && (e.error || e.message)) || JSON.stringify(e)); });
        PN.addListener('pushNotificationActionPerformed', function (a) { var u = a && a.notification && a.notification.data && a.notification.data.url; if (u && u.charAt(0) === '/') location.href = u; });
      }
      P._pushCall = call;
      PN.checkPermissions().then(function (s) { return s.receive === 'granted' ? s : PN.requestPermissions(); }).then(function (s) { P._pushPerm = s.receive; if (s.receive === 'granted') { P._pushState = 'asking'; return PN.register(); } P._pushState = 'notifications not allowed on this phone'; }).catch(function (e) { P._pushState = 'error: ' + ((e && e.message) || e); });
    } catch (e) {}
  };
  /** For ERP ▸ Phone app: what this phone says about notifications. */
  P.pushCheck = function () {
    var cap = window.Capacitor, out = { inApp: P.native(), platform: cap && cap.getPlatform ? cap.getPlatform() : 'web', plugin: !!P._pn, permission: P._pushPerm || '', state: P._pushState || '', token: '' };
    try { out.token = (localStorage.getItem('ccdsPushToken') || '').slice(0, 12); } catch (e) {}
    if (!out.plugin && out.inApp) { try { var x = (cap.Plugins && cap.Plugins.PushNotifications) || (window.capacitorExports && window.capacitorExports.registerPlugin('PushNotifications')); out.plugin = !!x; } catch (e) { out.pluginError = String(e && e.message || e); } }
    out.headers = cap && cap.PluginHeaders ? cap.PluginHeaders.map(function (h) { return h.name; }).join(', ') : '';
    return out;
  };
  /** Before signing out: this phone stops getting this login's notifications. */
  P.pushOff = function (call) { if (!P.native()) return Promise.resolve(); var t = ''; try { t = localStorage.getItem('ccdsPushToken') || ''; } catch (e) {} return t ? call('push.unregister', { token: t }).catch(function () {}) : Promise.resolve(); };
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
