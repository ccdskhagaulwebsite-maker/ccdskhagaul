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
