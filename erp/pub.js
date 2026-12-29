/* CCDS ERP — small helpers shared by the public and parent pages (pay, verify, online, privacy, parent app). */
(function () {
  'use strict';
  var API = (window.ERP_CONFIG || {}).apiUrl;
  var P = window.PUB = {};
  P.$ = function (s, r) { return (r || document).querySelector(s); };
  P.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  P.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  P.rs = function (n) { var v = Math.round(Number(n) || 0); return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN'); };
  P.d = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : iso; };
  P.today = function () { var d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 10); };
  P.q = function (k) { return new URLSearchParams(location.search).get(k) || ''; };
  P.logo = function () { return new URL('logo.png', location.href).href; };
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
