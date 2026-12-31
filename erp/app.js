/* CCDS Khagaul School ERP — front end (talks to the Apps Script backend). */
(function () {
  'use strict';

  var API = (window.ERP_CONFIG || {}).apiUrl;
  var S = { token: null, user: null, boot: null, route: 'home' };
  var MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  var app = document.getElementById('app');

  /* ---------- helpers ---------- */
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function rs(n) { var v = Math.round(Number(n) || 0); return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN'); }
  function today() { var d = new Date(Date.now() + 5.5 * 3600000); return d.toISOString().slice(0, 10); }
  /* Inside the teacher app (ccdskhagaul.com/teacher → More) the ERP screens open in a phone layout with the app's own sign-in. */
  var EMBED = /[?&]embed=teacher\b/.test(location.search);
  if (EMBED) document.documentElement.classList.add('embed');
  function store(k, v) { if (EMBED && k === 'erp_token') k = 'ccdsTeacherToken'; try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function can(screen, level) { var p = (S.user && S.user.perms[screen]) || 'none'; return level === 'edit' ? p === 'edit' : p !== 'none'; }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 3200); }
  function icon(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    fee: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM8 7h8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-5"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M16 7l3 3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',
    student: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    check: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 13l3 3 5-6"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/>'
  };

  function api(action, data) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: S.token, data: data || {} }) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Cannot reach the ERP. Check the internet connection and try again.', code: 'network' }; })
      .then(function (res) {
        if (!res.ok && (res.code === 'no_session')) { signOut(true); }
        if (!res.ok && res.code === 'must_change' && S.user) { S.user.mustChange = true; render(); }
        return res;
      });
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn._label = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || 'Please wait…'; }
    else { btn.disabled = false; if (btn._label) btn.innerHTML = btn._label; }
  }

  function confirmBox(message, okLabel) {
    return new Promise(function (resolve) {
      var m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<div class="card" role="dialog" aria-modal="true"><p style="margin:0 0 16px">' + esc(message) + '</p><div class="row" style="justify-content:flex-end"><button class="btn" data-a="no">Go back</button><button class="btn primary" data-a="yes">' + esc(okLabel || 'Continue') + '</button></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        var a = e.target.getAttribute('data-a');
        if (a) { m.remove(); resolve(a === 'yes'); }
      });
      $('[data-a=yes]', m).focus();
    });
  }

  function infoBox(title, html) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="card" role="dialog" aria-modal="true"><h2>' + esc(title) + '</h2>' + html + '<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn primary" data-a="ok">Done</button></div></div>';
    document.body.appendChild(m);
    $('[data-a=ok]', m).onclick = function () { m.remove(); };
  }

  /* ---------- sign in ---------- */
  function renderLogin(msg) {
    if (!EMBED) { var inApp = false; try { inApp = localStorage.getItem('ccdsApp') === '1'; } catch (e) {}  if (inApp) { location.replace('/app/' + (msg ? '?m=' + encodeURIComponent(msg) : '')); return; } }
    if (EMBED) { app.innerHTML = '<div class="boot">' + esc(msg || 'Please sign in to the CCDS Teacher app again.') + '</div>'; try { parent.postMessage({ ccds: 'signin' }, location.origin); } catch (e) {} return; }
    app.innerHTML = '<div class="login"><form class="card" id="f" autocomplete="on">' +
      '<div class="brand" style="margin-bottom:22px"><img src="logo.png" alt="School crest" width="64" height="64" style="flex:none;object-fit:contain"><b>CHRIST CHURCH DIOCESAN SCHOOL,<br>KHAGAUL</b></div>' +
      '<h1 style="font-size:24px">School ERP</h1><p class="muted" style="margin:4px 0 20px">Sign in with your staff username.</p>' +
      '<div class="grid" style="gap:12px"><label>Username<input name="u" autocomplete="username" required autofocus></label>' +
      '<label>Password<input name="p" type="password" autocomplete="current-password" required></label></div>' +
      '<label class="row" style="gap:10px;margin-top:14px;align-items:flex-start;color:var(--ink);flex-wrap:nowrap;cursor:pointer"><input type="checkbox" name="agree" style="width:18px;height:18px;flex:none;margin-top:2px"><span class="small">I have read, understood and agree to the <a href="privacy.html" target="_blank">Privacy Policy</a> and <a href="privacy.html#duties" target="_blank">compliance towards the DPDP Act</a>.</span></label>' +
      '<div class="err" id="e">' + esc(msg || '') + '</div>' +
      '<button class="btn primary" style="width:100%;margin-top:16px" id="go">Sign in</button>' +
      '<p class="muted small" style="margin:14px 0 0">Forgot your password? Ask the Principal or Vice Principal to reset it.</p></form></div>';
    setTimeout(function () { if (window.ERP && window.ERP.signinHelp) window.ERP.signinHelp($('#f')); }, 0);
    $('#f').onsubmit = function (e) {
      e.preventDefault();
      if (!e.target.agree.checked) { $('#e').textContent = 'Please tick the box to agree to the Privacy Policy first.'; return; }
      var b = $('#go'); busy(b, true, 'Signing in…');
      api('auth.login', { username: e.target.u.value, password: e.target.p.value, agree: e.target.agree.checked }).then(function (r) {
        busy(b, false);
        if (!r.ok) { if (r.code === 'use_teacher_app' || r.code === 'use_parent_app') { var to = r.code === 'use_teacher_app' ? '/teacher/' : '/parent/'; $('#e').innerHTML = esc(r.error) + ' <a href="' + to + '" style="color:var(--red);font-weight:700">Open it →</a>'; } else $('#e').textContent = r.error; return; }
        S.token = r.data.token; S.user = r.data.user; store('erp_token', S.token);
        start();
      });
    };
  }

  function renderChangePassword() {
    app.innerHTML = '<div class="login"><form class="card" id="f">' +
      '<div class="brand" style="margin-bottom:18px"><img src="logo.png" alt="School crest" width="56" height="56" style="flex:none;object-fit:contain"><b>Welcome, ' + esc(S.user.name) + '</b></div>' +
      '<h1 style="font-size:22px">Choose your own password</h1><p class="muted" style="margin:4px 0 18px">You signed in with a temporary password. Set a new one to continue — at least 8 characters with letters and numbers.</p>' +
      '<div class="grid" style="gap:12px"><label>Temporary / current password<input name="o" type="password" autocomplete="current-password" required></label>' +
      '<label>New password<input name="n" type="password" autocomplete="new-password" required minlength="8"></label>' +
      '<label>Type the new password again<input name="n2" type="password" autocomplete="new-password" required></label></div>' +
      '<div class="err" id="e"></div><button class="btn primary" style="width:100%;margin-top:16px" id="go">Save password</button>' +
      '<button type="button" class="btn" style="width:100%;margin-top:8px" id="out">Sign out</button></form></div>';
    $('#out').onclick = function () { signOut(); };
    setTimeout(function () { if (window.ERP && window.ERP.signinHelp) window.ERP.signinHelp($('#f')); }, 0);
    $('#f').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      if (f.n.value !== f.n2.value) { $('#e').textContent = 'The two new passwords do not match.'; return; }
      var b = $('#go'); busy(b, true);
      api('auth.changePassword', { oldPassword: f.o.value, newPassword: f.n.value }).then(function (r) {
        busy(b, false);
        if (!r.ok) { $('#e').textContent = r.error; return; }
        S.user.mustChange = false; toast('Password saved'); start();
      });
    };
  }

  function signOut(expired) {
    if (S.token && !expired) { if (window.PUB && window.PUB.native && window.PUB.native()) window.PUB.pushOff(function (a, d) { return api(a, d); }).then(function () { api('auth.logout', {}); }); else api('auth.logout', {}); }
    S.token = null; S.user = null; S.boot = null; store('erp_token', null);
    renderLogin(expired ? 'Your session ended. Please sign in again.' : '');
  }

  function start() {
    if (S.user && S.user.mustChange) { renderChangePassword(); return; }
    app.innerHTML = '<div class="boot">Opening your ERP…</div>';
    api('app.bootstrap', {}).then(function (r) {
      if (!r.ok) { if (r.code === 'must_change') return; renderLogin(r.error); return; }
      S.boot = r.data; S.user = r.data.user;
      if (!EMBED && window.PUB && window.PUB.pushInit) window.PUB.pushInit(function (a, d) { return api(a, d).then(function (x) { if (!x.ok) throw x; return x.data; }); });
      if (!location.hash) location.hash = EMBED ? '#/menu' : '#/home';
      render();
    });
  }

  /* ---------- shell ---------- */
  var NAV = [
    ['home', 'Home', IC.home, null],
    ['sec', 'Fees & receipts'],
    ['collect', 'Collect & record', IC.fee, 'fees.collect'],
    ['daybook', 'Day book', IC.book, 'fees.registers'],
    ['dues', 'Defaulters', IC.list, 'fees.registers'],
    ['demand', 'Demand register', IC.grid, 'fees.registers'],
    ['registers', 'Receipt registers', IC.list, 'fees.registers'],
    ['feestructure', 'Fee structure', IC.fee, 'fees.structure'],
    ['sec', 'School'],
    ['students', 'Students', IC.student, 'students'],
    ['attendance', 'Attendance', IC.check, 'attendance'],
    ['calendar', 'Holidays & calendar', IC.cal, null],
    ['masters', 'Masters', IC.grid, 'masters'],
    ['sec', 'Setup'],
    ['users', 'Users & access', IC.key, 'setup.users'],
    ['settings', 'School settings', IC.gear, 'setup.settings'],
    ['activity', 'Activity log', IC.clock, 'activity']
  ];

  function allowedNav() {
    var nav = NAV.filter(function (n) { return n[0] === 'sec' || !n[3] || (typeof n[3] === 'function' ? n[3]() : can(n[3])) || (n[0] === 'masters' && can('masters.fees')); });
    return nav.filter(function (n, i) { return n[0] !== 'sec' || (nav[i + 1] && nav[i + 1][0] !== 'sec'); });
  }
  function shell(content) {
    if (EMBED) { var cur = NAV.filter(function (n) { return n[0] === S.route; })[0];
      return '<div class="ebar">' + (S.route === 'menu' ? '<b>All features</b>' : '<a href="#/menu">‹ All features</a><b>' + esc(cur ? cur[1] : '') + '</b>') + '</div><main class="main"><div id="view">' + content + '</div></main>'; }
    var nav = NAV.filter(function (n) { return n[0] === 'sec' || !n[3] || (typeof n[3] === 'function' ? n[3]() : can(n[3])) || (n[0] === 'masters' && can('masters.fees')); });
    nav = nav.filter(function (n, i) { return n[0] !== 'sec' || (nav[i + 1] && nav[i + 1][0] !== 'sec'); });
    var u = S.user;
    /* Menu as drop-downs: HOME, then one heading per section; only one section open at a time. */
    var top = [], groups = [], g = null;
    nav.forEach(function (n) { if (n[0] === 'sec') { g = { name: n[1], items: [] }; groups.push(g); } else if (g) g.items.push(n); else top.push(n); });
    var item = function (n) { return '<a href="#/' + n[0] + '" class="' + (S.route === n[0] ? 'on' : '') + '">' + icon(n[2]) + esc(n[1]) + '</a>'; };
    var here = -1; groups.forEach(function (x, i) { if (x.items.some(function (n) { return n[0] === S.route; })) here = i; });
    if (S.navOpen === undefined || (here >= 0 && S.navFor !== S.route)) { S.navOpen = here; S.navFor = S.route; }
    return '<div class="shell"><nav class="side" aria-label="ERP menu"><div class="brand"><img src="logo.png" alt="" width="46" height="46"><b>CCDS KHAGAUL<span>SCHOOL ERP</span></b></div>' +
      top.map(item).join('') +
      groups.map(function (x, i) { var open = i === S.navOpen, has = i === here;
        return '<div class="grp' + (open ? ' open' : '') + (has ? ' has' : '') + '"><button type="button" class="gh" data-g="' + i + '" aria-expanded="' + open + '"><span>' + esc(x.name.toUpperCase()) + '</span><i aria-hidden="true">›</i></button><div class="gb"><div>' + x.items.map(item).join('') + '</div></div></div>'; }).join('') +
      '<div style="flex:1"></div><a href="#" id="signout">' + icon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>') + 'Sign out</a></nav>' +
      '<div class="scrim" id="scrim"></div><main class="main"><header class="top"><button type="button" class="hamb" id="hamb" aria-label="Open the menu">☰</button>' +
      '<div class="search">' + icon(IC.search) + '<input id="q" placeholder="Search a student — admission no., name or mobile" aria-label="Search students" autocomplete="off"><div class="results" id="qr" hidden></div></div>' +
      sessionPicker() +
      '<div class="who"><span class="avatar">' + esc(initials(u.name)) + '</span><span><b>' + esc(u.name) + '</b><br><span class="muted">' + esc(u.role) + '</span></span></div>' +
      '</header>' + sessionBanner() + '<div id="view">' + content + '</div></main></div>';
  }

  function initials(n) { return String(n || '?').split(/\s+/).map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase(); }

  /* Session picker in the top bar. Current session by default; the next one once it is opened; earlier ones read-only. */
  function curSes() { return S.boot.settings.currentSession || ''; }
  function nextSes() { var y = Number(String(curSes()).slice(0, 4)); return y ? (y + 1) + '-' + String(y + 2).slice(2) : ''; }
  var viewSession = function () {
    var v = S.viewSession;
    if (v && (v === curSes() || (v > curSes() && (v !== nextSes() || String(S.boot.settings.nextSessionOpen) !== 'true')))) { S.viewSession = ''; try { sessionStorage.removeItem('ccdsViewSession'); } catch (e) {} v = ''; }
    return v || curSes();
  };
  var viewState = function () { var v = viewSession(); return v === curSes() ? 'running' : v > curSes() ? 'next' : 'past'; };
  try { S.viewSession = sessionStorage.getItem('ccdsViewSession') || ''; } catch (e) {}
  function sesList() {
    var c = curSes(), n = nextSes(), out = [];
    if (String(S.boot.settings.nextSessionOpen) === 'true') out.push([n, 'Admissions & advance fees']);
    out.push([c, 'Running now']);
    (S.pastSessions || []).forEach(function (p) { out.push([p, 'Earlier — read only']); });
    return out;
  }
  function sessionPicker() {
    var v = viewSession();
    if (S.viewSession && !sesList().some(function (x) { return x[0] === S.viewSession; }) && !(S.pastSessions || []).length) { /* list not loaded yet */ }
    return '<div class="sespick"><button type="button" class="chip" id="sesb" aria-haspopup="true">Session <b>' + esc(v) + '</b> ▾</button><div class="sesmenu" id="sesm" hidden></div></div>';
  }
  function sessionBanner() {
    var st = viewState(), v = viewSession();
    if (st === 'running') return '';
    return '<div class="sesban ' + st + '"><span>' + (st === 'next' ? 'You are looking at <b>' + esc(v) + '</b> — the next session. New admissions and fees taken here go to the ' + esc(v) + ' books.' : 'You are looking at <b>' + esc(v) + '</b> — an earlier session, read only. Students and classes are shown as they were that year.') + '</span><button class="btn small" id="sesback">Back to ' + esc(curSes()) + '</button></div>';
  }
  function setViewSession(ses) {
    S.viewSession = ses === curSes() ? '' : ses;
    try { if (S.viewSession) sessionStorage.setItem('ccdsViewSession', S.viewSession); else sessionStorage.removeItem('ccdsViewSession'); } catch (e) {}
    S.stuQ = null; S.fsQ = null; S.duQ = null; S.drQ = null; route();
  }
  function wireSessionPicker() {
    var b = $('#sesb'), m = $('#sesm'); if (!b) return;
    b.onclick = function (e) {
      e.stopPropagation();
      var draw = function () { var v = viewSession(); m.innerHTML = sesList().map(function (x) { return '<button data-ses="' + esc(x[0]) + '" class="' + (x[0] === v ? 'on' : '') + '"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></button>'; }).join('') + (can('setup.settings') || S.user.superAdmin || ['pr', 'ad', 'of', 'fi'].indexOf(S.user.kind) >= 0 ? '<a href="#/sessions">Manage sessions…</a>' : '');
        $$('[data-ses]', m).forEach(function (x) { x.onclick = function () { m.hidden = true; setViewSession(x.getAttribute('data-ses')); }; }); };
      m.hidden = !m.hidden; if (m.hidden) return; draw();
      if (!S.pastLoaded) api('students.sessions', {}).then(function (r) { if (r.ok) { S.pastSessions = r.data.past || []; S.pastLoaded = true; if (r.data.next) S.boot.settings.nextSessionOpen = 'true'; draw(); } });
    };
    document.addEventListener('click', function () { if (m) m.hidden = true; }, { once: true });
    var bk = $('#sesback'); if (bk) bk.onclick = function () { setViewSession(curSes()); };
  }
  function wireShell() {
    wireSessionPicker();
    if (EMBED) return;
    $('#signout').onclick = function (e) { e.preventDefault(); signOut(); };
    document.body.classList.remove('navopen');
    var hb = $('#hamb'), sc = $('#scrim');
    if (hb) hb.onclick = function () { document.body.classList.add('navopen'); };
    if (sc) sc.onclick = function () { document.body.classList.remove('navopen'); };
    $$('.side a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('navopen'); }); });
    $$('.side .gh').forEach(function (b) { b.onclick = function () {
      var i = +b.getAttribute('data-g'), grp = b.parentNode, was = grp.classList.contains('open');
      $$('.side .grp.open').forEach(function (x) { x.classList.remove('open'); x.querySelector('.gh').setAttribute('aria-expanded', 'false'); });
      if (!was) { grp.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      S.navOpen = was ? -1 : i; S.navFor = S.route;
    }; });
    var q = $('#q'), qr = $('#qr'), t;
    if (!can('students')) { q.disabled = true; q.placeholder = 'Student search is not part of your role'; return; }
    q.oninput = function () {
      clearTimeout(t);
      var v = q.value.trim();
      if (v.length < 2) { qr.hidden = true; return; }
      t = setTimeout(function () {
        api('students.search', { q: v }).then(function (r) {
          if (!r.ok) return;
          qr.hidden = false;
          qr.innerHTML = r.data.length ? r.data.map(function (s) {
            var tag = s.status === 'upcoming' ? ' <span class="pill b">Admitted for ' + esc(s.joinSession) + '</span>' : (s.status && s.status !== 'active') ? ' <span class="pill r">Left' + (s.leftOn ? ' ' + esc(E.d ? E.d(s.leftOn) : s.leftOn) : '') + '</span>' : '';
            return '<button data-id="' + esc(s.id) + '"><b>' + esc(s.admissionNo) + '</b><span>' + esc(s.name) + tag + '<br><span class="muted small">' + (s.status && s.status !== 'active' && s.status !== 'upcoming' ? 'Last class ' : '') + esc(s.className + (s.section ? '-' + s.section : '')) + ' · ' + esc(s.fatherName || '') + ' · ' + esc(s.mobile || '') + '</span></span></button>';
          }).join('') : '<div style="padding:12px 14px" class="muted">No student found.</div>';
          $$('button', qr).forEach(function (b) {
            b.onclick = function () {
              var s = r.data.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
              qr.hidden = true; q.value = '';
              if (can('fees.collect') && S.route === 'collect') { S.pickStudent = s; route(); }
              else if (VIEWS.student) location.hash = '#/student?id=' + encodeURIComponent(s.id);
              else if (can('fees.collect')) { S.pickStudent = s; location.hash = '#/collect'; }
              else toast(s.name + ' — ' + s.className);
            };
          });
        });
      }, 250);
    };
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); }
      if (e.key === 'Escape') qr.hidden = true;
    });
  }

  /* ---------- router ---------- */
  var VIEWS = {};
  function render() {
    if (!S.user) { renderLogin(); return; }
    if (S.user.mustChange) { renderChangePassword(); return; }
    route();
  }
  /* A refused server call that a screen did not catch is already shown as a message — do not let it surface as a script error. */
  window.addEventListener('unhandledrejection', function (e) { var x = e.reason; if (x && typeof x === 'object' && (x.error || x.code || x.ok === false)) e.preventDefault(); });
  function route() {
    var h = location.hash.replace(/^#\/?/, '') || (EMBED ? 'menu' : 'home');
    var r = h.split('?')[0];
    S.query = {}; (h.split('?')[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); S.query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); } });
    if (!VIEWS[r]) r = EMBED ? 'menu' : 'home';
    S.route = r;
    app.innerHTML = shell('<div class="muted">Loading…</div>');
    wireShell();
    /* Route guard: a screen that is in the menu but not allowed for this login shows a polite note instead of failing. */
    var item = NAV.filter(function (n) { return n[0] === r && n[0] !== 'sec'; })[0];
    if (item && item[3] && !(typeof item[3] === 'function' ? item[3]() : can(item[3])) && !(r === 'masters' && can('masters.fees'))) { $('#view').innerHTML = '<div class="card" style="max-width:520px"><h2>Not available for your login</h2><p class="muted">This screen is not part of your work in the ERP. If you need it, please ask the Principal or the Administrator.</p><a class="btn" href="#/home">Go to Home</a></div>'; return; }
    VIEWS[r]($('#view'));
  }
  window.addEventListener('hashchange', function () { if (S.boot) route(); });

  function heads(series) { return S.boot.lookups.feeHeads.filter(function (h) { return h.series === series; }); }
  function headBy(name, series) { return heads(series).filter(function (h) { return h.name === name; })[0]; }
  function className(id) { var c = S.boot.lookups.classes.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function refreshBoot() { return api('app.bootstrap', {}).then(function (r) { if (r.ok) S.boot = r.data; }); }

  /* ---------- Teacher app → More: every ERP screen this teacher may use, except those the app already has (Today, attendance, marks, leave & payslips). */
  var IN_APP = { home: 1, attendance: 1, marks: 1, mystaff: 1 };
  VIEWS.menu = function (v) {
    var nav = allowedNav().filter(function (n) { return n[0] === 'sec' || !IN_APP[n[0]]; });
    nav = nav.filter(function (n, i) { return n[0] !== 'sec' || (nav[i + 1] && nav[i + 1][0] !== 'sec'); });
    v.innerHTML = '<div class="emenu">' + nav.map(function (n) { return n[0] === 'sec' ? '<div class="sec">' + esc(n[1]) + '</div>' : '<a href="#/' + n[0] + '">' + icon(n[2]) + '<span>' + esc(n[1]) + '</span><i>›</i></a>'; }).join('') + '</div>';
  };

  /* ---------- Home ---------- */
  VIEWS.home = function (v) {
    var hr = new Date().getHours();
    var greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var st = S.boot.settings;
    var checklist = [];
    if (S.user.superAdmin) {
      if (!st.nextAdmissionNo) checklist.push(['Set the next admission number (3002)', '#/settings']);
      S.boot.series.forEach(function (s) { if (!s.lastNo) checklist.push(['Set the first receipt number of the ' + (s.id === 'SCHOOL' ? 'School' : 'Transport') + ' book at session start (now ' + s.nextExpected + ')', '#/registers']); });
      if (!S.boot.lookups.sections.length) checklist.push(['Add sections (A, B, C …) to classes', '#/masters']);
      if (!S.boot.lookups.transportSlabs.length) checklist.push(['Add transport distance slabs', '#/masters']);
    }
    v.innerHTML = '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">' + esc(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div><h1>' + greet + ', ' + esc(S.user.name.split(' ')[0]) + '.</h1></div>' +
      '<div class="row">' + (can('fees.collect', 'edit') ? '<a class="btn primary" href="#/collect">+ Collect fee</a>' : '') + (can('students', 'edit') ? '<a class="btn dark" href="#/students">+ Student</a>' : '') + '</div></section>' +
      (checklist.length ? '<section class="card"><h2>Getting the ERP ready</h2><div class="grid" style="gap:8px">' + checklist.map(function (c) { return '<a class="note" style="text-decoration:none;color:inherit;display:flex;justify-content:space-between" href="' + c[1] + '"><span>' + esc(c[0]) + '</span><b>Open →</b></a>'; }).join('') + '</div></section>' : '') +
      '<div class="grid g2" id="cards"></div>';
    var cards = $('#cards');
    if (can('fees.registers')) {
      api('daybook.get', { date: today() }).then(function (r) {
        if (!r.ok) return;
        var d = r.data;
        var modes = Object.keys(d.byMode).map(function (m) { return esc(m) + ' ' + rs(d.byMode[m]); }).join(' · ') || 'No collections yet';
        cards.insertAdjacentHTML('afterbegin', '<section class="card hero" style="grid-column:1/-1"><div class="row" style="justify-content:space-between"><h2 class="muted" style="margin:0">Collected today</h2>' + (d.verified ? '<span class="pill g">Verified by accountant</span>' : '<span class="pill y">Day book open</span>') + '</div>' +
          '<div class="row" style="gap:28px;margin-top:10px;align-items:flex-end"><div><div class="big">' + rs(d.totals.all) + '</div><div class="muted small">School ' + rs(d.totals.SCHOOL) + ' (' + d.count.SCHOOL + ' receipts) · Transport ' + rs(d.totals.TRANSPORT) + ' (' + d.count.TRANSPORT + ')</div></div></div>' +
          '<div class="muted small" style="margin-top:10px">' + modes + (d.count.cancelled ? ' · ' + d.count.cancelled + ' cancelled' : '') + '</div><div style="margin-top:12px"><a href="#/daybook" style="color:var(--yellow)">Open day book →</a></div></section>');
      });
    }
    if (S.boot.series.length) {
      cards.insertAdjacentHTML('beforeend', S.boot.series.map(function (s) {
        return '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + (s.id === 'SCHOOL' ? 'School receipts' : 'Transport receipts') + '</h2><span class="pill ' + (s.mode === 'printed' ? 'b' : 'y') + '">' + esc(s.mode.toUpperCase()) + '</span></div>' +
          '<div class="big" style="font-size:28px;margin-top:8px">Next no. ' + s.nextExpected + '</div><div class="muted small">' + (s.lastNo ? 'Last entered ' + s.lastNo : 'No receipts yet') + ' · ' + (s.gaps.length ? '<b style="color:var(--red-d)">' + s.gaps.length + ' missing numbers</b>' : 'no gaps') + '</div></section>';
      }).join(''));
    }
    if (can('attendance')) {
      api('attendance.status', { date: today() }).then(function (r) {
        if (!r.ok) return;
        var d = r.data;
        cards.insertAdjacentHTML('afterbegin', '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Attendance today</h2><a class="small" href="#/attendance">Open →</a></div><div class="big" style="font-size:28px;margin-top:8px">' + d.percent + '% present</div><div class="muted small">' + d.totals.absent + ' absent · ' + d.totals.leave + ' on leave · ' + (d.sections.length - d.notMarked.length) + ' of ' + d.sections.length + ' sections marked</div>' + (d.notMarked.length ? '<div class="small" style="color:var(--red-d);margin-top:6px">Not marked: ' + esc(d.notMarked.slice(0, 8).join(', ')) + (d.notMarked.length > 8 ? ' …' : '') + '</div>' : '') + '</section>');
      });
    }
    cards.insertAdjacentHTML('beforeend', '<section class="card"><h2>Coming next</h2><p class="muted small" style="margin:0">Exams, lessons &amp; LMS, timetable, staff &amp; payroll, certificates and accounts will appear here as they are built. The website and admission portal will open from this menu with the same login.</p></section>');
  };

  /* ---------- Collect & record ---------- */
  VIEWS.collect = function (v) {
    if (!can('fees.collect')) { v.innerHTML = '<div class="card">You do not have access to fee collection.</div>'; return; }
    var C = { tab: 'student', student: S.pickStudent || null, months: [], tuition: '', extra: [], sales: [], bus: false, busFee: '', busMonths: [], mode: 'Cash', ref: '', walk: { name: '', mobile: '' }, nums: {} };
    S.pickStudent = null;
    var series = {}; S.boot.series.forEach(function (s) { series[s.id] = s; });
    var schoolHeads = heads('SCHOOL').filter(function (h) { return h.kind !== 'sale'; });

    function draw() {
      var isStu = C.tab === 'student';
      var slab = C.student && C.student.transportSlabId ? S.boot.lookups.transportSlabs.filter(function (x) { return x.id === C.student.transportSlabId; })[0] : null;
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Collect &amp; record</h1></div>' +
        '<div class="seg" role="tablist"><button data-tab="student" class="' + (isStu ? 'on' : '') + '">Student fee</button><button data-tab="walk" class="' + (!isStu ? 'on' : '') + '">Walk-in sale</button></div></section>' +
        '<div class="row" style="align-items:flex-start;gap:20px"><div style="flex:3 1 520px;min-width:0" class="grid">' +
        (isStu ? studentBlock() : walkBlock()) +
        schoolBlock(isStu) + (isStu && C.student ? busBlock(slab) : '') +
        '</div><aside class="card grid" style="flex:2 1 320px;gap:14px">' + payBlock(isStu) + '</aside></div>';
      wire();
    }

    function studentBlock() {
      if (!C.student) return '<section class="card"><h2>Find the student</h2><input id="sq" placeholder="Admission no., name or father’s mobile" autocomplete="off"><div id="sr" style="margin-top:8px"></div></section>';
      var s = C.student;
      return '<section class="card row" style="justify-content:space-between"><div class="row"><div class="avatar" style="background:var(--ground);color:var(--red);width:56px;height:56px;border-radius:16px">' + esc(initials(s.name)) + '</div><div><div style="font-size:19px;font-weight:800">' + esc(s.name) + '</div><div class="muted small">' + esc((s.className || className(s.classId)) + (s.section ? '-' + s.section : '')) + ' · Adm. No. ' + esc(s.admissionNo) + ' · ' + esc(s.fatherName || '') + ' · ' + esc(s.mobile || '') + '</div></div></div><button class="btn small" id="chg">Change student</button></section>';
    }
    function walkBlock() {
      return '<section class="card grid g2"><label>Buyer name<input id="wn" value="' + esc(C.walk.name) + '" placeholder="Parent buying a prospectus"></label><label>Mobile<input id="wm" value="' + esc(C.walk.mobile) + '" inputmode="numeric" maxlength="10" placeholder="10-digit mobile"></label><div class="muted small" style="grid-column:1/-1">Walk-in sales go in the School receipt series.</div></section>';
    }
    function schoolBlock(isStu) {
      var tuition = headBy('Tuition fee', 'SCHOOL');
      var html = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">School receipt</h2><span class="pill y">SCHOOL SERIES · fees + all sales</span></div>';
      if (isStu && C.student) {
        html += '<div style="margin-top:14px"><div class="muted small" style="margin-bottom:6px">Tuition months</div><div class="months">' + MONTHS.map(function (m) { return '<button data-m="' + m + '" class="' + (C.months.indexOf(m) >= 0 ? 'on' : '') + '">' + m + '</button>'; }).join('') + '</div>' +
          (tuition ? '<label style="margin-top:10px;max-width:260px">Tuition fee per month (₹)<input id="tu" type="number" min="0" value="' + esc(C.tuition) + '"></label>' : '') + '</div>' +
          '<p class="muted small" style="margin:8px 0 0">The fee structure (amounts per class, concessions from the student profile, late fine) will fill these in automatically once you send the fee amounts.</p>';
      }
      html += '<div class="tablebox" style="margin-top:12px"><table class="lines"><tbody>' +
        C.extra.map(function (l, i) { return '<tr><td><select data-x="h" data-i="' + i + '">' + schoolHeads.filter(function (h) { return h.name !== 'Tuition fee' && h.name !== 'Sale item'; }).map(function (h) { return '<option value="' + esc(h.id) + '"' + (l.headId === h.id ? ' selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') + '</select></td><td style="width:140px"><input type="number" min="0" data-x="a" data-i="' + i + '" value="' + esc(l.amount) + '" placeholder="₹"></td><td style="width:40px"><button class="btn small" data-x="del" data-i="' + i + '" aria-label="Remove">✕</button></td></tr>'; }).join('') +
        C.sales.map(function (l, i) { return '<tr><td>' + esc(l.name) + ' <span class="muted small">@ ' + rs(l.price) + '</span></td><td style="width:140px"><input type="number" min="1" data-s="q" data-i="' + i + '" value="' + esc(l.qty) + '" aria-label="Quantity"></td><td style="width:40px"><button class="btn small" data-s="del" data-i="' + i + '" aria-label="Remove">✕</button></td></tr>'; }).join('') +
        '</tbody></table></div><div class="row" style="margin-top:10px">' +
        S.boot.lookups.saleItems.map(function (it) { return '<button class="btn small" data-sale="' + esc(it.id) + '">+ ' + esc(it.name) + '</button>'; }).join('') +
        (isStu ? '<button class="btn small" id="addx">+ Other fee / charge</button>' : '') + '</div></section>';
      return html;
    }
    function busBlock(slab) {
      return '<section class="card"><div class="row" style="justify-content:space-between"><div class="row"><h2 style="margin:0">Bus / van fee</h2><span class="pill k">TRANSPORT SERIES</span></div><label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" id="bus" style="width:auto" ' + (C.bus ? 'checked' : '') + '> Collect now</label></div>' +
        (C.bus ? '<div style="margin-top:12px"><div class="muted small" style="margin-bottom:6px">Bus months</div><div class="months" id="bm">' + MONTHS.map(function (m) { return '<button data-bm="' + m + '" class="' + (C.busMonths.indexOf(m) >= 0 ? 'on' : '') + '">' + m + '</button>'; }).join('') + '</div><label style="margin-top:10px;max-width:260px">Monthly bus fee (₹)<input id="bf" type="number" min="0" value="' + esc(C.busFee) + '"></label><div class="muted small" style="margin-top:4px">' + (slab ? 'Slab: ' + esc(slab.name) : 'No distance slab on this student’s profile yet.') + ' · separate receipt</div></div>' : '') + '</section>';
    }
    function totals() {
      var t = { school: 0, bus: 0 };
      t.school += (Number(C.tuition) || 0) * C.months.length;
      C.extra.forEach(function (l) { t.school += Number(l.amount) || 0; });
      C.sales.forEach(function (l) { t.school += (Number(l.price) || 0) * (Number(l.qty) || 0); });
      if (C.bus) t.bus = (Number(C.busFee) || 0) * C.busMonths.length;
      return t;
    }
    function payBlock(isStu) {
      var t = totals();
      var sS = series.SCHOOL, sT = series.TRANSPORT;
      var noField = function (id, s, label) {
        return s.mode === 'printed' ? '<div class="small"><b>' + label + '</b><br>Number given automatically: ' + s.nextExpected + '</div>' :
          '<label>' + label + ' no.<input id="' + id + 'n" type="number" value="' + esc(C.nums[id + 'n'] != null ? C.nums[id + 'n'] : s.nextExpected) + '"></label><label>Book no.<input id="' + id + 'b" value="' + esc(C.nums[id + 'b'] || '') + '"></label>';
      };
      return '<h2 style="margin:0">Payment</h2><div class="modes">' + ['Cash', 'UPI', 'Card', 'Cheque', 'Bank', 'App'].map(function (m) { return '<button data-mode="' + m + '" class="' + (C.mode === m ? 'on' : '') + '">' + (m === 'App' ? 'App proof' : m) + '</button>'; }).join('') + '</div>' +
        (C.mode !== 'Cash' ? '<label>' + (C.mode === 'Cheque' ? 'Cheque no. and bank' : 'Transaction / reference no.') + '<input id="ref" value="' + esc(C.ref) + '"></label>' : '') +
        '<div style="background:#FFF8DB;border-radius:16px;padding:14px" class="grid"><div class="small"><b>Handwritten receipt numbers</b></div><div class="grid" style="grid-template-columns:1.4fr 1fr;gap:8px">' +
        noField('rs', sS, 'School receipt') + (isStu && C.bus ? noField('rt', sT, 'Transport receipt') : '') + '</div><div id="nchk" class="small muted">Pre-filled with the next number in each book. The ERP warns on a gap or a repeat.</div></div>' +
        '<div class="grid" style="gap:6px"><div class="row" style="justify-content:space-between"><span class="muted">School receipt</span><b>' + rs(t.school) + '</b></div>' + (C.bus ? '<div class="row" style="justify-content:space-between"><span class="muted">Transport receipt</span><b>' + rs(t.bus) + '</b></div>' : '') +
        '<div class="row" style="justify-content:space-between;border-top:1px dashed var(--line);padding-top:10px"><span>Total received</span><b style="font-size:28px">' + rs(t.school + t.bus) + '</b></div></div>' +
        '<div class="err" id="perr"></div><button class="btn primary" id="save" style="padding:14px">Save entry</button><div class="muted small">Goes to today’s day book for the accountant to verify.</div>';
    }

    function wire() {
      $$('[data-tab]', v).forEach(function (b) { b.onclick = function () { C.tab = b.getAttribute('data-tab'); draw(); }; });
      var sq = $('#sq', v);
      if (sq) {
        sq.focus();
        var t;
        sq.oninput = function () {
          clearTimeout(t);
          t = setTimeout(function () {
            if (sq.value.trim().length < 2) { $('#sr', v).innerHTML = ''; return; }
            api('students.search', { q: sq.value.trim() }).then(function (r) {
              if (!r.ok) return;
              $('#sr', v).innerHTML = r.data.length ? r.data.map(function (s) { return '<button class="btn" style="width:100%;justify-content:flex-start;margin-top:6px" data-pick="' + esc(s.id) + '"><b>' + esc(s.admissionNo) + '</b> ' + esc(s.name) + ' <span class="muted small">' + esc(s.className + (s.section ? '-' + s.section : '')) + ' · ' + esc(s.mobile || '') + '</span></button>'; }).join('') : '<div class="muted small">No student found.</div>';
              $$('[data-pick]', v).forEach(function (b) { b.onclick = function () { C.student = r.data.filter(function (x) { return x.id === b.getAttribute('data-pick'); })[0]; draw(); }; });
            });
          }, 250);
        };
      }
      var chg = $('#chg', v); if (chg) chg.onclick = function () { C.student = null; C.months = []; C.bus = false; draw(); };
      $$('[data-m]', v).forEach(function (b) { b.onclick = function () { toggle(C.months, b.getAttribute('data-m')); draw(); }; });
      $$('[data-bm]', v).forEach(function (b) { b.onclick = function () { toggle(C.busMonths, b.getAttribute('data-bm')); draw(); }; });
      bind('#tu', function (val) { C.tuition = val; });
      bind('#bf', function (val) { C.busFee = val; });
      bind('#ref', function (val) { C.ref = val; }, true);
      bind('#wn', function (val) { C.walk.name = val; }, true);
      bind('#wm', function (val) { C.walk.mobile = val; }, true);
      var bus = $('#bus', v); if (bus) bus.onchange = function () {
        C.bus = bus.checked;
        if (C.bus && !C.busMonths.length) C.busMonths = C.months.slice();
        if (C.bus && !C.busFee && C.student && C.student.transportSlabId) {
          var sl = S.boot.lookups.transportSlabs.filter(function (x) { return x.id === C.student.transportSlabId; })[0];
          if (sl) C.busFee = String(sl.monthlyFee);
        }
        draw();
      };
      $$('[data-sale]', v).forEach(function (b) { b.onclick = function () { var it = S.boot.lookups.saleItems.filter(function (x) { return x.id === b.getAttribute('data-sale'); })[0]; C.sales.push({ name: it.name, price: Number(it.price) || 0, qty: 1 }); draw(); }; });
      var addx = $('#addx', v); if (addx) addx.onclick = function () { var h = schoolHeads.filter(function (x) { return x.name !== 'Tuition fee'; })[0]; C.extra.push({ headId: h ? h.id : '', amount: '' }); draw(); };
      $$('[data-x]', v).forEach(function (el) {
        var i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-x');
        if (k === 'del') el.onclick = function () { C.extra.splice(i, 1); draw(); };
        else el.onchange = function () { C.extra[i][k === 'h' ? 'headId' : 'amount'] = el.value; draw(); };
      });
      $$('[data-s]', v).forEach(function (el) {
        var i = Number(el.getAttribute('data-i'));
        if (el.getAttribute('data-s') === 'del') el.onclick = function () { C.sales.splice(i, 1); draw(); };
        else el.onchange = function () { C.sales[i].qty = el.value; draw(); };
      });
      $$('[data-mode]', v).forEach(function (b) { b.onclick = function () { C.mode = b.getAttribute('data-mode'); draw(); }; });
      ['rsn', 'rsb', 'rtn', 'rtb'].forEach(function (id) { var el = $('#' + id, v); if (el) el.oninput = function () { C.nums[id] = el.value; }; });
      ['rs', 'rt'].forEach(function (id) {
        var inp = $('#' + id + 'n', v);
        if (inp) inp.onchange = function () {
          api('receipts.checkNo', { series: id === 'rs' ? 'SCHOOL' : 'TRANSPORT', no: inp.value }).then(function (r) {
            var n = $('#nchk', v);
            n.className = 'small note ' + (!r.ok ? 'bad' : r.data.problem === 'gap' ? '' : 'ok');
            n.textContent = !r.ok ? r.error : r.data.problem ? r.data.message : 'Number ' + inp.value + ' is the next in the book.';
          });
        };
      });
      $('#save', v).onclick = save;
    }
    function bind(sel, fn, noRedraw) {
      var el = $(sel, v);
      if (!el) return;
      el.oninput = function () { fn(el.value); };
      if (!noRedraw) el.onchange = function () { fn(el.value); draw(); };
    }
    function toggle(arr, m) { var i = arr.indexOf(m); if (i >= 0) arr.splice(i, 1); else arr.push(m); arr.sort(function (a, b) { return MONTHS.indexOf(a) - MONTHS.indexOf(b); }); }

    function buildPayload(confirmGap) {
      var isStu = C.tab === 'student';
      var p = { payMode: C.mode, payRef: C.ref, source: 'counter', confirmGap: !!confirmGap };
      if (isStu) { if (!C.student) throw new Error('Choose the student first.'); p.studentId = C.student.id; }
      else { p.payerName = C.walk.name.trim(); p.payerMobile = C.walk.mobile.trim(); }
      var lines = [];
      var tu = headBy('Tuition fee', 'SCHOOL');
      if (isStu && C.months.length) {
        if (!(Number(C.tuition) > 0)) throw new Error('Enter the tuition fee per month.');
        lines.push({ headId: tu.id, months: C.months.slice(), amount: Number(C.tuition) * C.months.length });
      }
      C.extra.forEach(function (l) { if (!(Number(l.amount) > 0)) throw new Error('Enter the amount for each extra fee.'); lines.push({ headId: l.headId, amount: Number(l.amount) }); });
      var sale = headBy('Sale item', 'SCHOOL');
      C.sales.forEach(function (l) { if (!(Number(l.qty) > 0)) throw new Error('Quantity must be at least 1.'); lines.push({ headId: sale.id, headName: l.name, qty: Number(l.qty), amount: l.price * Number(l.qty) }); });
      if (lines.length) p.school = { no: val('#rsn'), bookNo: val('#rsb'), lines: lines };
      if (isStu && C.bus) {
        if (!C.busMonths.length) throw new Error('Choose the bus months.');
        if (!(Number(C.busFee) > 0)) throw new Error('Enter the monthly bus fee.');
        var bh = headBy('Bus / van fee', 'TRANSPORT');
        p.transport = { no: val('#rtn'), bookNo: val('#rtb'), lines: [{ headId: bh.id, months: C.busMonths.slice(), amount: Number(C.busFee) * C.busMonths.length }] };
      }
      if (!p.school && !p.transport) throw new Error('Add at least one item: tuition months, a sale item or bus fee.');
      return p;
    }
    function val(sel) { var el = $(sel, v); return el ? el.value : ''; }

    function save(confirmGap) {
      var err = $('#perr', v), btn = $('#save', v);
      err.textContent = '';
      var payload;
      try { payload = buildPayload(confirmGap === true); } catch (e) { err.textContent = e.message; return; }
      busy(btn, true, 'Saving…');
      api('receipts.record', payload).then(function (r) {
        busy(btn, false);
        if (!r.ok && r.code === 'confirm_gap') {
          confirmBox(r.error, 'Save anyway').then(function (yes) { if (yes) save(true); });
          return;
        }
        if (!r.ok) { err.textContent = r.error; return; }
        var who = C.tab === 'student' ? C.student : null;
        refreshBoot().then(function () {
          series = {}; S.boot.series.forEach(function (s) { series[s.id] = s; });
          infoBox('Entry saved', '<div class="grid" style="gap:8px">' + r.data.receipts.map(function (x) { return '<div class="note ok"><b>' + (x.series === 'SCHOOL' ? 'School' : 'Transport') + ' receipt no. ' + x.no + '</b> — ' + rs(x.amount) + (x.note ? '<br><span class="small">' + esc(x.note) + '</span>' : '') + '</div>'; }).join('') + '<div class="row" style="justify-content:space-between"><span>Total</span><b>' + rs(r.data.total) + '</b></div>' +
            (who && who.mobile ? '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/91' + esc(who.mobile) + '?text=' + encodeURIComponent('Dear Parent, we have received ' + rs(r.data.total) + ' for ' + who.name + ' (Adm. No. ' + who.admissionNo + '). Receipt no. ' + r.data.receipts.map(function (x) { return (x.series === 'SCHOOL' ? 'S-' : 'T-') + x.no; }).join(', ') + '. — CCDS Khagaul') + '">Send WhatsApp confirmation</a>' : '') + '</div>');
          C = { tab: C.tab, student: null, months: [], tuition: C.tuition, extra: [], sales: [], bus: false, busFee: '', busMonths: [], mode: 'Cash', ref: '', walk: { name: '', mobile: '' }, nums: {} };
          draw();
        });
      });
    }
    draw();
  };

  /* ---------- Day book ---------- */
  VIEWS.daybook = function (v) {
    var date = today();
    function load() {
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Day book</h1></div><div class="row"><input type="date" id="d" value="' + date + '" style="width:auto"><button class="btn noprint" onclick="window.print()">Print</button></div></section><div id="db" class="muted">Loading…</div>';
      $('#d', v).onchange = function () { date = this.value; load(); };
      api('daybook.get', { date: date }).then(function (r) {
        var box = $('#db', v);
        if (!r.ok) { box.textContent = r.error; return; }
        var d = r.data;
        box.className = 'grid';
        box.innerHTML = '<div class="grid g4">' +
          card('Total', rs(d.totals.all)) + card('School series', rs(d.totals.SCHOOL) + ' · ' + d.count.SCHOOL) + card('Transport series', rs(d.totals.TRANSPORT) + ' · ' + d.count.TRANSPORT) +
          card('By mode', Object.keys(d.byMode).map(function (m) { return esc(m) + ' ' + rs(d.byMode[m]); }).join('<br>') || '—') + '</div>' +
          '<section class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">Receipts</h2>' +
          (d.verified ? '<span class="pill g">Verified</span>' : (can('fees.verify', 'edit') && d.receipts.length ? '<button class="btn dark small noprint" id="ver">Verify this day</button>' : '<span class="pill y">Not verified</span>')) + '</div>' +
          (d.receipts.length ? '<div class="tablebox"><table><thead><tr><th>Series</th><th>No.</th><th>Paid by</th><th>Mode</th><th>Ref</th><th style="text-align:right">Amount</th><th>Entered by</th></tr></thead><tbody>' +
            d.receipts.map(function (x) { return '<tr' + (x.status === 'cancelled' ? ' style="color:var(--mute);text-decoration:line-through"' : '') + '><td>' + (x.series === 'SCHOOL' ? 'School' : 'Transport') + '</td><td><b>' + x.no + '</b></td><td>' + esc(x.payerName || x.studentName || (x.status === 'cancelled' ? (x.reason || 'Spoilt') : '—')) + '</td><td>' + esc(x.status === 'cancelled' ? 'Cancelled' : x.payMode) + '</td><td>' + esc(x.payRef || '') + '</td><td style="text-align:right">' + rs(x.amount) + '</td><td>' + esc(x.createdBy || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">No receipts on this date.</p>') + '</section>';
        var ver = $('#ver', v);
        if (ver) ver.onclick = function () {
          confirmBox('Verify ' + date + '? Check the cash and UPI against these receipts first. After verifying, only the Principal or Vice Principal can cancel a receipt of this day.', 'Verify').then(function (yes) {
            if (!yes) return;
            api('daybook.verify', { date: date }).then(function (x) { if (!x.ok) { toast(x.error); return; } toast(x.data.verifiedReceipts + ' receipts verified'); load(); });
          });
        };
      });
    }
    function card(l, val) { return '<div class="card"><div class="muted small">' + l + '</div><div style="font-size:20px;font-weight:800;margin-top:4px">' + val + '</div></div>'; }
    load();
  };

  /* ---------- Receipt registers ---------- */
  VIEWS.registers = function (v) {
    var ser = 'SCHOOL';
    function load() {
      var s = S.boot.series.filter(function (x) { return x.id === ser; })[0];
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Receipt registers</h1></div><div class="seg"><button data-s="SCHOOL" class="' + (ser === 'SCHOOL' ? 'on' : '') + '">School series</button><button data-s="TRANSPORT" class="' + (ser === 'TRANSPORT' ? 'on' : '') + '">Transport series</button></div></section>' +
        '<div class="grid g3"><div class="card"><div class="muted small">Next number</div><div class="big" style="font-size:28px">' + s.nextExpected + '</div><div class="muted small">Mode: ' + esc(s.mode) + '</div></div>' +
        '<div class="card"><div class="muted small">Missing numbers</div><div class="big" style="font-size:28px;color:' + (s.gaps.length ? 'var(--red-d)' : 'var(--green)') + '">' + s.gaps.length + '</div><div class="muted small">' + (s.gaps.length ? esc(s.gaps.slice(0, 12).join(', ')) + (s.gaps.length > 12 ? '…' : '') : 'Sequence complete') + '</div></div>' +
        (can('fees.cancel', 'edit') ? '<form class="card grid" id="cx" style="gap:8px"><b>Cancel / spoilt receipt</b><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px"><label>Receipt no.<input name="no" type="number" required></label><label>Book no.<input name="book"></label></div><label>Reason<input name="reason" required placeholder="Written wrongly, torn, wrong student…"></label><button class="btn small">Mark cancelled</button></form>' : '') + '</div>' +
        (can('fees.series', 'edit') ? '<section class="card row" style="justify-content:space-between"><div><b>Series settings</b><div class="muted small">' + (s.lastNo ? 'Receipts already entered, so the starting number is fixed.' : 'Set the first number of the receipt book in use when the ERP starts (at the start of session 2027–28).') + '</div></div><div class="row">' +
          (!s.lastNo ? '<input id="st" type="number" placeholder="First receipt no." style="width:170px"><button class="btn small" id="stb">Set start</button>' : '') +
          '<button class="btn small" id="mode">' + (s.mode === 'handwritten' ? 'Switch to printed receipts' : 'Switch back to handwritten') + '</button></div></section>' : '') +
        '<section class="card"><h2>Register</h2><div id="reg" class="muted">Loading…</div></section>';
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { ser = b.getAttribute('data-s'); load(); }; });
      api('receipts.register', { series: ser }).then(function (r) {
        var box = $('#reg', v);
        if (!r.ok) { box.textContent = r.error; return; }
        if (!r.data.rows.length) { box.textContent = 'No receipts entered yet.'; return; }
        box.className = '';
        box.innerHTML = '<div class="nums">' + r.data.rows.map(function (x) {
          var cls = x.status === 'missing' ? 'm' : x.status === 'cancelled' ? 'c' : 'a';
          var tip = x.status === 'missing' ? 'Missing' : x.status === 'cancelled' ? 'Cancelled: ' + (x.reason || '') : x.date + ' · ' + rs(x.amount) + ' · ' + (x.payMode || '');
          return '<span class="' + cls + '" title="' + esc(tip) + '">' + x.no + '</span>';
        }).join('') + '</div><p class="muted small">Green = entered · grey = cancelled · red = missing (enter it, or mark it cancelled). Hover a number for details.</p>';
      });
      var cx = $('#cx', v);
      if (cx) cx.onsubmit = function (e) {
        e.preventDefault();
        var f = e.target;
        var send = function (confirmGap) {
          api('receipts.cancel', { series: ser, no: f.no.value, bookNo: f.book.value, reason: f.reason.value, confirmGap: confirmGap }).then(function (r) {
            if (!r.ok && r.code === 'confirm_gap') { confirmBox(r.error, 'Mark cancelled anyway').then(function (y) { if (y) send(true); }); return; }
            if (!r.ok) { toast(r.error); return; }
            toast('Receipt ' + r.data.no + ' marked cancelled'); refreshBoot().then(load);
          });
        };
        send(false);
      };
      var stb = $('#stb', v);
      if (stb) stb.onclick = function () {
        api('receipts.setStart', { series: ser, startNo: $('#st', v).value }).then(function (r) { if (!r.ok) { toast(r.error); return; } toast('Next ' + (ser === 'SCHOOL' ? 'School' : 'Transport') + ' receipt will be no. ' + r.data.startNo); refreshBoot().then(load); });
      };
      var md = $('#mode', v);
      if (md) md.onclick = function () {
        var to = s.mode === 'handwritten' ? 'printed' : 'handwritten';
        var send = function (confirmGaps) {
          api('receipts.switchMode', { series: ser, mode: to, confirmGaps: confirmGaps }).then(function (r) {
            if (!r.ok && r.code === 'confirm_gap') { confirmBox(r.error, 'Switch anyway').then(function (y) { if (y) send(true); }); return; }
            if (!r.ok) { toast(r.error); return; }
            toast('Now ' + to + ' — next number ' + r.data.nextNo); refreshBoot().then(load);
          });
        };
        confirmBox('Switch the ' + (ser === 'SCHOOL' ? 'School' : 'Transport') + ' series to ' + to + ' receipts? Numbering continues from ' + s.nextExpected + '.', 'Switch').then(function (y) { if (y) send(false); });
      };
    }
    load();
  };

  /* ---------- Students ---------- */
  VIEWS.students = function (v) {
    var L = S.boot.lookups;
    var opts = function (list, sel, blank) { return (blank ? '<option value="">' + blank + '</option>' : '') + list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === sel ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join(''); };
    v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">School</div><h1>Students</h1></div><span class="chip" id="nx">Next admission no. …</span></section>' +
      '<section class="card"><h2>Find a student</h2><input id="s" placeholder="Admission no., name or mobile"><div id="sr" style="margin-top:10px"></div></section>' +
      (can('students', 'edit') ? '<form class="card grid" id="add" style="gap:12px"><h2 style="margin:0">Add a student</h2><p class="muted small" style="margin:0">Basic details for now — the full admission form will match your current ERP’s fields once you send its screenshot.</p><div class="grid g3">' +
        '<label>Student name<input name="name" required></label><label>Class<select name="classId" id="cl" required>' + opts(L.classes, '', 'Choose…') + '</select></label><label>Section<select name="sectionId" id="se"><option value="">—</option></select></label>' +
        '<label>Father’s name<input name="fatherName"></label><label>Mother’s name<input name="motherName"></label><label>Mobile<input name="mobile" inputmode="numeric" maxlength="10"></label>' +
        '<label>Date of birth<input name="dob" type="date"></label><label>Gender<select name="gender"><option value="">—</option><option>Male</option><option>Female</option><option>Other</option></select></label><label>House<select name="houseId">' + opts(L.houses, '', '—') + '</select></label>' +
        '<label>Transport slab<select name="transportSlabId">' + opts(L.transportSlabs, '', 'No bus') + '</select></label><label>Admission no. (leave blank for next)<input name="admissionNo" type="number"></label></div>' +
        '<div class="err" id="e"></div><div><button class="btn primary" id="go">Add student</button></div></form>' : '');
    api('students.nextAdmissionNo', {}).then(function (r) { if (r.ok) $('#nx', v).textContent = 'Next admission no. ' + r.data.next; });
    var t;
    $('#s', v).oninput = function () {
      var q = this.value.trim(); clearTimeout(t);
      t = setTimeout(function () {
        if (q.length < 2) { $('#sr', v).innerHTML = ''; return; }
        api('students.search', { q: q }).then(function (r) {
          if (!r.ok) return;
          $('#sr', v).innerHTML = r.data.length ? '<div class="tablebox"><table><thead><tr><th>Adm. no.</th><th>Name</th><th>Class</th><th>Father</th><th>Mobile</th><th></th></tr></thead><tbody>' + r.data.map(function (s) { return '<tr><td><b>' + esc(s.admissionNo) + '</b></td><td>' + esc(s.name) + '</td><td>' + esc(s.className + (s.section ? '-' + s.section : '')) + '</td><td>' + esc(s.fatherName || '') + '</td><td>' + esc(s.mobile || '') + '</td><td>' + (can('fees.collect') ? '<button class="btn small" data-fee="' + esc(s.id) + '">Collect fee</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">No student found.</p>';
          $$('[data-fee]', v).forEach(function (b) { b.onclick = function () { S.pickStudent = r.data.filter(function (x) { return x.id === b.getAttribute('data-fee'); })[0]; if (location.hash === '#/collect') route(); else location.hash = '#/collect'; }; });
        });
      }, 250);
    };
    var cl = $('#cl', v);
    if (cl) cl.onchange = function () { $('#se', v).innerHTML = '<option value="">—</option>' + L.sections.filter(function (s) { return s.classId === cl.value; }).map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join(''); };
    var add = $('#add', v);
    if (add) add.onsubmit = function (e) {
      e.preventDefault();
      var d = {}; $$('input,select', add).forEach(function (el) { if (el.name && el.value !== '') d[el.name] = el.value; });
      var b = $('#go', v); busy(b, true);
      api('students.add', d).then(function (r) {
        busy(b, false);
        if (!r.ok) { $('#e', v).textContent = r.error; return; }
        toast(r.data.name + ' added — Adm. No. ' + r.data.admissionNo); add.reset(); VIEWS.students(v);
      });
    };
  };

  /* ---------- Masters ---------- */
  var MASTER_DEFS = {
    Classes: { label: 'Classes', screen: 'masters', fields: [['name', 'Class name'], ['wingId', 'Wing', 'wings'], ['stream', 'Streams'], ['order', 'Order', 'number']] },
    Sections: { label: 'Sections', screen: 'masters', fields: [['classId', 'Class', 'classes'], ['name', 'Section (A, B …)'], ['room', 'Room']] },
    Wings: { label: 'Wings', screen: 'masters', fields: [['name', 'Wing name'], ['order', 'Order', 'number']] },
    Departments: { label: 'Departments (HODs)', screen: 'masters', fields: [['name', 'Department'], ['order', 'Order', 'number']] },
    Subjects: { label: 'Subjects', screen: 'masters', fields: [['name', 'Subject'], ['code', 'Code'], ['category', 'Category']] },
    Houses: { label: 'Houses', screen: 'masters', fields: [['name', 'House'], ['colour', 'Colour']] },
    FeeHeads: { label: 'Fee heads', screen: 'masters.fees', fields: [['name', 'Fee head'], ['series', 'Receipt series', ['SCHOOL', 'TRANSPORT']], ['kind', 'Kind', ['fee', 'fine', 'misc', 'arrear', 'sale']], ['order', 'Order', 'number']] },
    SaleItems: { label: 'Sale items (prospectus, diary …)', screen: 'masters.fees', fields: [['name', 'Item'], ['price', 'Price (₹)', 'number']] },
    TransportSlabs: { label: 'Transport distance slabs', screen: 'masters.fees', fields: [['name', 'Slab name'], ['fromKm', 'From km', 'number'], ['toKm', 'To km', 'number'], ['monthlyFee', 'Monthly fee (₹)', 'number']] },
    ConcessionTypes: { label: 'Concession reasons', screen: 'masters.fees', fields: [['name', 'Reason'], ['basis', 'Basis', ['amount', 'percent']], ['value', 'Usual value', 'number']] },
    FeeGroups: { label: 'Fee groups (OLD / NEW STUDENT …)', screen: 'masters.fees', fields: [['name', 'Fee group'], ['description', 'Description']] },
    BankAccounts: { label: 'Bank accounts', screen: 'masters.fees', fields: [['name', 'Name'], ['bank', 'Bank'], ['last4', 'Last 4 digits of A/C'], ['purpose', 'Used for'], ['isDefault', 'Default for UPI / bank', ['false', 'true']]] },
    Designations: { label: 'Staff designations', screen: 'masters', fields: [['name', 'Designation'], ['kind', 'Teacher (T) / Staff (S)', ['T', 'S']], ['withSubject', 'Shows subject', ['false', 'true']], ['order', 'Order', 'number']] },
    DocumentTypes: { label: 'Document types', screen: 'masters', fields: [['name', 'Document'], ['required', 'Required', ['false', 'true']]] },
    StudentFields: { label: 'Student form — extra fields', screen: 'masters', fields: [['name', 'Field name (e.g. Samagra ID)'], ['type', 'Type', ['text', 'number', 'date', 'mobile', 'choice']], ['options', 'Choices (for "choice", with commas)'], ['required', 'Required', ['false', 'true']], ['onAdd', 'Show on "Add a student"', ['false', 'true']], ['order', 'Order', 'number']] }
  };
  VIEWS.masters = function (v) {
    var tables = Object.keys(MASTER_DEFS).filter(function (t) { return can(MASTER_DEFS[t].screen); });
    var cur = S.masterTable && tables.indexOf(S.masterTable) >= 0 ? S.masterTable : tables[0];
    var L = S.boot.lookups;
    var lookupList = { wings: L.wings, classes: L.classes };
    function load() {
      S.masterTable = cur;
      var def = MASTER_DEFS[cur];
      var edit = can(def.screen, 'edit');
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">School</div><h1>Masters</h1></div><select id="t" style="width:auto">' + tables.map(function (t) { return '<option value="' + t + '"' + (t === cur ? ' selected' : '') + '>' + esc(MASTER_DEFS[t].label) + '</option>'; }).join('') + '</select></section>' +
        (edit ? '<form class="card grid" id="f" style="gap:12px"><h2 style="margin:0" id="ft">Add to ' + esc(def.label) + '</h2><input type="hidden" name="id"><div class="grid g4">' + def.fields.map(field).join('') + '</div><div class="err" id="e"></div><div class="row"><button class="btn primary">Save</button><button type="button" class="btn" id="clr">Clear</button></div></form>' : '') +
        '<section class="card"><div id="tb" class="muted">Loading…</div></section>';
      $('#t', v).onchange = function () { cur = this.value; load(); };
      api('masters.list', { table: cur }).then(function (r) {
        var tb = $('#tb', v);
        if (!r.ok) { tb.textContent = r.error; return; }
        tb.className = 'tablebox';
        tb.innerHTML = r.data.length ? '<table><thead><tr>' + def.fields.map(function (f) { return '<th>' + esc(f[1]) + '</th>'; }).join('') + '<th>Status</th><th></th></tr></thead><tbody>' + r.data.map(function (row) {
          var off = row.active === false || row.active === 'FALSE' || row.active === 'false';
          return '<tr' + (off ? ' style="color:var(--mute)"' : '') + '>' + def.fields.map(function (f) { return '<td>' + esc(display(f, row[f[0]])) + '</td>'; }).join('') + '<td>' + (row.active === undefined ? '' : off ? 'Off' : 'On') + '</td><td style="white-space:nowrap">' + (edit ? '<button class="btn small" data-ed="' + esc(row.id) + '">Edit</button> ' + (row.active === undefined ? '' : '<button class="btn small" data-on="' + esc(row.id) + '" data-v="' + (off ? '1' : '0') + '">' + (off ? 'Switch on' : 'Switch off') + '</button>') + ' <button class="btn small ghost" data-del="' + esc(row.id) + '" title="Delete — only if nothing uses it yet" aria-label="Delete ' + esc(row.name || '') + '" style="color:var(--red-d)">Delete</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table>' : '<p class="muted">Nothing added yet.</p>';
        $$('[data-ed]', v).forEach(function (b) { b.onclick = function () { var row = r.data.filter(function (x) { return x.id === b.getAttribute('data-ed'); })[0]; var f = $('#f', v); f.id.value = row.id; def.fields.forEach(function (fd) { if (f[fd[0]]) f[fd[0]].value = row[fd[0]] == null ? '' : String(row[fd[0]]); }); $('#ft', v).textContent = 'Edit ' + (row.name || ''); f.scrollIntoView({ behavior: 'smooth' }); }; });
        $$('[data-del]', v).forEach(function (b) { b.onclick = function () { var row = r.data.filter(function (x) { return x.id === b.getAttribute('data-del'); })[0] || {}; if (!confirm('Delete “' + (row.name || '') + '” from ' + def.label + '?\n\nThis works only if nothing uses it yet. If it is already used, switch it off instead.')) return; api('masters.delete', { table: cur, id: row.id }).then(function (x) { if (!x.ok) { alert(x.error); return; } toast('Deleted'); refreshBoot().then(function () { L = S.boot.lookups; lookupList = { wings: L.wings, classes: L.classes }; load(); }); }); }; });
        $$('[data-on]', v).forEach(function (b) { b.onclick = function () { api('masters.setActive', { table: cur, id: b.getAttribute('data-on'), active: b.getAttribute('data-v') === '1' }).then(function (x) { if (!x.ok) toast(x.error); else { toast('Saved'); refreshBoot().then(load); } }); }; });
      });
      var f = $('#f', v);
      if (f) {
        $('#clr', v).onclick = function () { f.reset(); f.id.value = ''; $('#ft', v).textContent = 'Add to ' + def.label; };
        f.onsubmit = function (e) {
          e.preventDefault();
          var row = {}; if (f.id.value) row.id = f.id.value;
          def.fields.forEach(function (fd) { var val = f[fd[0]].value; row[fd[0]] = fd[2] === 'number' ? (val === '' ? '' : Number(val)) : val; });
          api('masters.save', { table: cur, row: row }).then(function (x) { if (!x.ok) { $('#e', v).textContent = x.error; return; } toast('Saved'); refreshBoot().then(function () { L = S.boot.lookups; lookupList = { wings: L.wings, classes: L.classes }; load(); }); });
        };
      }
    }
    function field(f) {
      var name = f[0], label = f[1], type = f[2];
      if (Array.isArray(type)) return '<label>' + esc(label) + '<select name="' + name + '">' + type.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></label>';
      if (lookupList[type]) return '<label>' + esc(label) + '<select name="' + name + '"><option value="">—</option>' + lookupList[type].map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>'; }).join('') + '</select></label>';
      return '<label>' + esc(label) + '<input name="' + name + '"' + (type === 'number' ? ' type="number" step="any"' : '') + '></label>';
    }
    function display(f, val) {
      if (lookupList[f[2]]) { var o = lookupList[f[2]].filter(function (x) { return x.id === val; })[0]; return o ? o.name : ''; }
      return val == null ? '' : val;
    }
    if (!tables.length) { v.innerHTML = '<div class="card">You do not have access to masters.</div>'; return; }
    load();
  };

  /* ---------- Users & roles ---------- */
  VIEWS.users = function (v) {
    var edit = can('setup.users', 'edit');
    Promise.all([api('setup.users', {}), api('setup.roles', {})]).then(function (res) {
      if (!res[0].ok) { v.innerHTML = '<div class="card">' + esc(res[0].error) + '</div>'; return; }
      var users = res[0].data, roles = res[1].data;
      var roleOpts = function (sel) { return roles.map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === sel ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join(''); };
      var curRole = roles[2] ? roles[2].id : roles[0].id;
      function draw() {
        v.innerHTML = '<section><div class="muted small">Setup</div><h1>Users &amp; roles</h1></section>' +
          (edit ? '<form class="card grid" id="nu" style="gap:12px"><h2 style="margin:0">Add a staff login</h2><div class="grid g4"><label>Username<input name="username" required placeholder="e.g. office1"></label><label>Full name<input name="name" required></label><label>Role<select name="roleId">' + roleOpts(curRole) + '</select></label><label>Mobile<input name="mobile" inputmode="numeric" maxlength="10"></label></div><div class="err" id="e"></div><div><button class="btn primary">Create login</button></div></form>' : '') +
          '<section class="card"><h2>Staff logins</h2><div class="tablebox"><table><thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>' + users.map(function (u) {
            var active = !(u.active === false || u.active === 'FALSE' || u.active === 'false');
            return '<tr><td><b>' + esc(u.username) + '</b></td><td>' + esc(u.name) + '</td><td>' + (edit && u.id !== S.user.id ? '<select data-role="' + esc(u.id) + '" style="padding:6px 8px">' + roleOpts(u.roleId) + '</select>' : esc(u.roleName)) + '</td><td class="small">' + esc(u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : 'Never') + '</td><td>' + (u.locked ? '<span class="pill r">Locked</span>' : active ? '<span class="pill g">Active</span>' : '<span class="pill">Off</span>') + (u.mustChange === true || u.mustChange === 'TRUE' ? ' <span class="pill y">Temp password</span>' : '') + '</td><td style="white-space:nowrap">' +
              (edit ? '<button class="btn small" data-reset="' + esc(u.id) + '">Reset password</button> ' + (u.id !== S.user.id ? '<button class="btn small" data-act="' + esc(u.id) + '" data-v="' + (active ? '0' : '1') + '">' + (active ? 'Switch off' : 'Switch on') + '</button>' : '') : '') + '</td></tr>';
          }).join('') + '</tbody></table></div></section>' +
          '<section class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">What each role can open</h2><select id="rs" style="width:auto">' + roleOpts(curRole) + '</select></div><div id="grid"></div></section>';
        drawGrid();
        var nu = $('#nu', v);
        if (nu) nu.onsubmit = function (e) {
          e.preventDefault();
          var d = { username: nu.username.value, name: nu.name.value, roleId: nu.roleId.value, mobile: nu.mobile.value };
          api('setup.addUser', d).then(function (r) {
            if (!r.ok) { $('#e', v).textContent = r.error; return; }
            infoBox('Login created', '<p>Give these details to <b>' + esc(r.data.user.name) + '</b>. They will choose their own password at first sign-in.</p><div class="note"><b>Username:</b> ' + esc(r.data.user.username) + '<br><b>Temporary password:</b> <span style="font-family:monospace;font-size:16px">' + esc(r.data.tempPassword) + '</span></div><p class="muted small">This password is shown only once.</p>');
            reload();
          });
        };
        $$('[data-role]', v).forEach(function (s) { s.onchange = function () { api('setup.updateUser', { id: s.getAttribute('data-role'), roleId: s.value }).then(function (r) { toast(r.ok ? 'Role changed — they will sign in again' : r.error); }); }; });
        $$('[data-act]', v).forEach(function (b) { b.onclick = function () { api('setup.updateUser', { id: b.getAttribute('data-act'), active: b.getAttribute('data-v') === '1' }).then(function (r) { toast(r.ok ? 'Saved' : r.error); reload(); }); }; });
        $$('[data-reset]', v).forEach(function (b) {
          b.onclick = function () {
            confirmBox('Reset this password? They will be signed out and must sign in with a new temporary password.', 'Reset').then(function (y) {
              if (!y) return;
              api('setup.resetPassword', { userId: b.getAttribute('data-reset') }).then(function (r) {
                if (!r.ok) { toast(r.error); return; }
                infoBox('Password reset', '<div class="note"><b>Username:</b> ' + esc(r.data.username) + '<br><b>Temporary password:</b> <span style="font-family:monospace;font-size:16px">' + esc(r.data.tempPassword) + '</span></div><p class="muted small">Shown only once.</p>');
                reload();
              });
            });
          };
        });
        $('#rs', v).onchange = function () { curRole = this.value; drawGrid(); };
      }
      function drawGrid() {
        var role = roles.filter(function (r) { return r.id === curRole; })[0];
        var sup = role.superAdmin === true || role.superAdmin === 'TRUE';
        var perms = role.perms || {};
        var groups = [['ERP', ''], ['Website (one login)', 'web.'], ['Admission portal (one login)', 'adm.']];
        $('#grid', v).innerHTML = (sup ? '<div class="note ok">' + esc(role.name) + ' has full access to everything (cannot be reduced).</div>' :
          '<div class="tablebox permgrid"><table><tbody>' + groups.map(function (g) {
            var list = S.boot.screens.filter(function (s) { return g[1] ? s[0].indexOf(g[1]) === 0 : s[0].indexOf('web.') !== 0 && s[0].indexOf('adm.') !== 0; });
            return '<tr><th colspan="2">' + esc(g[0]) + '</th></tr>' + list.map(function (s) { var lv = perms[s[0]] || 'none'; return '<tr><td>' + esc(s[1]) + '</td><td style="width:150px"><select data-p="' + esc(s[0]) + '"' + (edit ? '' : ' disabled') + '><option value="none"' + (lv === 'none' ? ' selected' : '') + '>No access</option><option value="view"' + (lv === 'view' ? ' selected' : '') + '>View</option><option value="edit"' + (lv === 'edit' ? ' selected' : '') + '>View &amp; edit</option></select></td></tr>'; }).join('');
          }).join('') + '</tbody></table></div>' + (edit ? '<div style="margin-top:12px"><button class="btn primary" id="sv">Save ' + esc(role.name) + '</button></div>' : ''));
        var sv = $('#sv', v);
        if (sv) sv.onclick = function () {
          var p = {}; $$('[data-p]', v).forEach(function (s) { p[s.getAttribute('data-p')] = s.value; });
          api('setup.saveRole', { id: role.id, name: role.name, superAdmin: false, perms: p }).then(function (r) { if (!r.ok) { toast(r.error); return; } role.perms = p; toast(role.name + ' saved'); });
        };
      }
      function reload() { Promise.all([api('setup.users', {}), api('setup.roles', {})]).then(function (x) { if (x[0].ok) { users = x[0].data; roles = x[1].data; draw(); } }); }
      draw();
    });
  };

  /* ---------- Settings ---------- */
  VIEWS.settings = function (v) {
    var FIELDS = [['schoolName', 'School name'], ['address', 'Address'], ['cbseAffiliationNo', 'CBSE affiliation no.'], ['cbseSchoolCode', 'CBSE school code'], ['udiseNo', 'UDISE no.'], ['phone', 'Phone numbers'], ['email', 'Email'], ['website', 'Website'], ['currentSession', 'Current session (e.g. 2027-28)'], ['nextAdmissionNo', 'Next admission number'], ['feeDueDay', 'Fee due by (last = last day of month, or a day 1–28)'], ['lateFinePerMonth', 'Late fine per late month (₹)'], ['tcFee', 'TC fee (₹)'], ['conductCertificateFee', 'Conduct certificate fee (₹)']];
    var edit = can('setup.settings', 'edit');
    api('setup.settings', {}).then(function (r) {
      if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
      v.innerHTML = '<section><div class="muted small">Setup</div><h1>School settings</h1></section><form class="card grid" id="f" style="gap:14px"><div class="grid g2">' + FIELDS.map(function (f) { return '<label>' + esc(f[1]) + '<input name="' + f[0] + '" value="' + esc(r.data[f[0]] == null ? '' : r.data[f[0]]) + '"' + (edit ? '' : ' disabled') + '></label>'; }).join('') + '</div>' + (edit ? '<div><button class="btn primary" id="go">Save settings</button></div>' : '') + '</form>' +
        (S.user.superAdmin ? '<section class="card"><h2>Backup</h2><p class="small muted" style="margin:0 0 10px">Download a complete copy of the ERP data (all students, fees, receipts, attendance and settings). Keep it on a pen drive or Google Drive. Passwords are not included.</p><div class="row" style="align-items:center"><button class="btn dark" id="bk">Download full backup</button><span class="small muted">Last downloaded: ' + esc(r.data.lastBackup ? new Date(r.data.lastBackup).toLocaleString('en-IN') : 'never') + '</span></div></section>' : '');
      var f = $('#f', v);
      var bk = $('#bk', v);
      if (bk) bk.onclick = function () {
        busy(bk, true);
        api('system.backup', {}).then(function (x) {
          busy(bk, false);
          if (!x.ok) { toast(x.error); return; }
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(x.data)], { type: 'application/json' }));
          a.download = 'CCDS-ERP-backup-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          toast('Backup downloaded');
        });
      };
      if (edit) f.onsubmit = function (e) {
        e.preventDefault();
        var changed = FIELDS.filter(function (fd) { return String(f[fd[0]].value) !== String(r.data[fd[0]] == null ? '' : r.data[fd[0]]); });
        if (!changed.length) { toast('Nothing changed'); return; }
        var b = $('#go', v); busy(b, true);
        Promise.all(changed.map(function (fd) { return api('setup.saveSetting', { key: fd[0], value: f[fd[0]].value.trim() }); })).then(function (res) {
          busy(b, false);
          var bad = res.filter(function (x) { return !x.ok; });
          toast(bad.length ? bad[0].error : 'Settings saved');
          refreshBoot().then(function () { VIEWS.settings(v); });
        });
      };
    });
  };

  /* ---------- Activity ---------- */
  VIEWS.activity = function (v) {
    api('setup.activity', { limit: 300 }).then(function (r) {
      if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
      v.innerHTML = '<section><div class="muted small">Setup</div><h1>Activity log</h1></section><section class="card tablebox"><table><thead><tr><th>When</th><th>Who</th><th>What</th><th>Item</th><th>Detail</th></tr></thead><tbody>' + r.data.map(function (a) { return '<tr><td class="small" style="white-space:nowrap">' + esc(new Date(a.at).toLocaleString('en-IN')) + '</td><td>' + esc(a.username) + '</td><td>' + esc(a.action) + '</td><td>' + esc(a.target) + '</td><td class="small muted">' + esc(typeof a.detail === 'object' ? JSON.stringify(a.detail) : a.detail) + '</td></tr>'; }).join('') + '</tbody></table></section>';
    });
  };

  /* ---------- shared with the other screen files (fees.js, students.js) ---------- */
  window.ERP = { API: API, viewSession: viewSession, viewState: viewState, setViewSession: setViewSession, S: S, api: api, esc: esc, $: $, $$: $$, rs: rs, today: today, can: can, toast: toast, icon: icon, IC: IC, busy: busy,
    confirmBox: confirmBox, infoBox: infoBox, MONTHS: MONTHS, VIEWS: VIEWS, NAV: NAV, route: route, refreshBoot: refreshBoot,
    className: className, heads: heads, headBy: headBy, initials: initials, MASTER_DEFS: MASTER_DEFS };

  /* ---------- go (after every screen file has loaded) ---------- */
  function go() {
    if (!API) { app.innerHTML = '<div class="boot">The ERP address is not set in config.js.</div>'; return; }
    S.token = store('erp_token');
    if (S.token) {
      api('auth.me', {}).then(function (r) {
        if (r.ok) { S.user = r.data; start(); }
        else if (r.code !== 'no_session') renderLogin(r.error);
      });
    } else renderLogin();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
})();
