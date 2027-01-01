/* CCDS Parent App — one login per family (admission no.@ccdskhagaul.com), all brothers and sisters inside.
   Home (fees, attendance, notices) · Study (homework, notes, doubts) · Tests · Results · More.
   The same page goes inside the Android / iPhone app later. */
(function () {
  'use strict';
  var P = window.PUB, $ = P.$, $$ = P.$$, esc = P.esc, app = $('#app');
  var S = { token: P.token(), user: null, kids: [], kid: null, tab: 'home', home: null, unread: 0 };
  document.body.classList.add('pa');
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2600); }
  function call(a, d) { return P.call(a, d, S.token).catch(function (r) { if (r.code === 'no_session') { signOut(); } throw r; }); }
  function fail(el, r) { el.innerHTML = '<div class="pmsg bad">' + esc(r.error || 'Something went wrong.') + '</div>'; }
  function ini(n) { return String(n || '').split(/\s+/).map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function signOut() { var t = S.token; if (t) P.pushOff(function (a, d) { return P.call(a, d, t); }).then(function () { P.call('auth.logout', {}, t).catch(function () {}); }); S.token = ''; P.token(null); S.user = null; login(); }

  /* ---------- sign in ---------- */
  function login(msg) {
    var inApp = false; try { inApp = localStorage.getItem('ccdsApp') === '1'; } catch (e) {}
    if (inApp) { location.replace('/app/' + (msg ? '?m=' + encodeURIComponent(msg) : '')); return; }
    document.body.classList.remove('pa');
    app.innerHTML = '<div class="wrap">' + P.head('Parent app', 'Fees, attendance, homework, tests, results and notices — for all your children in one place.') +
      '<div class="card"><label>Login ID<input id="u" autocomplete="username" placeholder="Admission no. of your eldest child"></label><p class="muted small" style="margin:4px 0 0">Example: 3002 or 3002@ccdskhagaul.com</p><label>Password<input id="p" type="password" autocomplete="current-password"></label><label class="row" style="display:flex;flex-wrap:nowrap;cursor:pointer;color:var(--ink);gap:10px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="ag" style="width:22px;height:22px;margin:2px 0 0;flex:none"><span style="font-size:13px">I have read, understood and agree to the <a href="privacy.html" style="color:var(--red)">Privacy Policy</a> and compliance towards the DPDP Act.</span></label><button class="btn primary block" id="go">Sign in</button><div id="m">' + (msg ? '<div class="pmsg">' + esc(msg) + '</div>' : '') + '</div><p class="muted small" style="margin-top:12px">Forgot your password? The school office can reset it in a minute.</p></div>' + P.foot() + '</div>';
    var go = function () {
      var u = $('#u').value.trim(); if (/^\d+$/.test(u)) u += '@ccdskhagaul.com';
      var btn = $('#go'); P.busy(btn, true);
      P.call('auth.login', { username: u, password: $('#p').value, agree: $('#ag').checked, client: 'parent' }).then(function (r) {
        if (r.user.kind !== 'pa') { P.call('auth.logout', {}, r.token).catch(function () {}); P.busy(btn, false); $('#m').innerHTML = '<div class="pmsg warn">This app is for parents. Staff please use the school ERP.</div>'; return; }
        S.token = r.token; P.token(r.token); S.user = r.user; start();
      }).catch(function (r) { P.busy(btn, false); fail($('#m'), r); });
    };
    $('#go').onclick = go; $('#p').onkeydown = function (e) { if (e.key === 'Enter' && !$('#go').disabled) go(); };
    P.signinHelp(app);
  }
  function changePw(forced) {
    document.body.classList.remove('pa');
    app.innerHTML = '<div class="wrap">' + P.head(forced ? 'Choose your own password' : 'Change password', forced ? 'For safety, please set a new password before you continue.' : '') +
      '<div class="card"><label>Present password<input id="o" type="password"></label><label>New password (at least 6 characters)<input id="n" type="password"></label><label>New password again<input id="n2" type="password"></label><button class="btn primary block" id="go">Save password</button><div id="m"></div>' + (forced ? '' : '<button class="btn block" id="bk">Back</button>') + '</div></div>';
    P.signinHelp(app);
    $('#go').onclick = function () {
      if ($('#n').value !== $('#n2').value) { $('#m').innerHTML = '<div class="pmsg bad">The two new passwords are not the same.</div>'; return; }
      var btn = this; P.busy(btn, true);
      P.call('auth.changePassword', { oldPassword: $('#o').value, newPassword: $('#n').value }, S.token).then(function () { toast('Password changed'); S.user.mustChange = false; start(); }).catch(function (r) { P.busy(btn, false); fail($('#m'), r); });
    };
    if ($('#bk')) $('#bk').onclick = function () { shell(); };
  }

  /* ---------- start ---------- */
  function start() {
    if (!S.token) return login();
    call('auth.me', {}).then(function (u) {
      S.user = u; if (u.kind !== 'pa') return signOut();
      if (u.mustChange) return changePw(true);
      return call('app.home', {}).then(function (h) {
        S.home = h; S.kids = h.children || []; S.unread = h.unread || 0; P.pushInit(call); P.webPushAuto(call);
        var go = P.q('go'), kid = P.q('kid'); if (go && !S._went) { S._went = true; var gx = go.split(':'); S.tab = gx[0]; S.sub = gx[1] || null; if (kid) S.kid = (h.children || []).filter(function (c) { return c.id === kid; })[0] || S.kid; try { history.replaceState(null, '', location.pathname); } catch (e) {} }
         S.wts = h.writeToSchool !== false; S.F = h.features || {}; S.wishes = h.wishes || [];
        var keep = S.kid && S.kids.filter(function (k) { return k.id === S.kid.id; })[0];
        S.kid = keep || S.kids[0] || null; shell();
      });
    }).catch(function (r) { if (r.code === 'no_session' || r.code === 'must_change') { if (r.code === 'must_change') { S.user = S.user || {}; return changePw(true); } return login(); } login(r.error); });
  }
  var TABS = [['home', 'home', 'Home', ''], ['study', 'book', 'Study', 'study'], ['tests', 'test', 'Tests', 'tests'], ['results', 'trophy', 'Results', 'results'], ['more', 'grid', 'More', '']];
  function on(f) { if (f === 'study') return on('homework') || on('syllabus'); return !S.F || S.F[f] !== false; }
  function greet() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function shell() {
    document.body.classList.add('pa', 'v2');
    var k = S.kid, tabs = TABS.filter(function (t) { return !t[3] || on(t[3]); });
    if (!tabs.some(function (t) { return t[0] === S.tab; })) S.tab = 'home';
    app.innerHTML = '<header class="top"><div class="row sp"><div class="row brand"><img class="lg" src="logo.png" alt=""><div><b>CCDS KHAGAUL</b><div class="sub">' + greet() + '</div></div></div>' +
      (on('notices') ? '<button class="bellb" id="nt" aria-label="Notices">' + P.ic('bell', 21) + (S.unread ? '<i>' + (S.unread > 99 ? '99+' : S.unread) + '</i>' : '') + '</button>' : '') + '</div>' +
      (S.kids.length > 1 ? '<div class="kids">' + S.kids.map(function (c) { return '<button class="kid' + (k && c.id === k.id ? ' on' : '') + '" data-k="' + c.id + '"><i data-ph="' + (c.hasPhoto ? c.id : '') + '">' + esc(ini(c.name)) + '</i>' + esc(String(c.name).split(' ')[0]) + '</button>'; }).join('') + '</div>' : '') +
      (k ? '<div class="who"><i class="av" data-ph="' + (k.hasPhoto ? k.id : '') + '">' + esc(ini(k.name)) + '</i><div><div class="hi">' + esc(k.name) + '</div><div class="sub">' + esc(k.className) + ' · Roll ' + esc(k.rollNo) + ' · Adm. ' + esc(k.admissionNo) + '</div>' + (k.house ? '<span class="house" style="--hc:' + esc(k.houseColour || '#FFD200') + '">' + esc(k.house) + ' House</span>' : '') + '</div></div>' : '<div class="hi">No child linked</div><div class="sub">Please contact the school office.</div>') + '</header>' +
      '<div class="wrap pull" id="v"></div><nav class="nav" style="--n:' + tabs.length + '">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + P.ic(t[1], 22) + '<span>' + t[2] + '</span></button>'; }).join('') + '</nav>';
    $$('[data-k]').forEach(function (b) { b.onclick = function () { S.kid = S.kids.filter(function (c) { return c.id === b.getAttribute('data-k'); })[0]; shell(); }; });
    $$('.nav [data-t]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); S.sub = null; shell(); window.scrollTo(0, 0); }; });
    if ($('#nt')) $('#nt').onclick = function () { S.tab = 'more'; S.sub = 'notices'; shell(); };
    $$('[data-ph]').forEach(function (i) { var id = i.getAttribute('data-ph'); if (!id) return; photo(id).then(function (u) { if (u) { i.style.backgroundImage = 'url(' + u + ')'; i.textContent = ''; } }); });
    if (!k) return;
    ({ home: home, study: study, tests: tests, results: results, more: more })[S.tab]($('#v'));
  }
  var photos = {};
  function photo(id) { if (photos[id] !== undefined) return Promise.resolve(photos[id]); return call('app.photo', { studentId: id }).then(function (r) { photos[id] = r.dataUrl || ''; return photos[id]; }).catch(function () { photos[id] = ''; return ''; }); }

  /* ---------- home ---------- */
  function home(v) {
    var k = S.kid, d = k.dues || { total: 0 }, due = (d.total || 0) + (d.lateFine || 0);
    var wish = (S.wishes || []).filter(function (w) { return !w.studentId || w.studentId === k.id || w.kind !== 'student'; });
    var Q = [['more:att', 'check', 'Attendance', 'attendance', 'g'], ['study', 'book', 'Homework', 'homework', 'r'], ['more:tt', 'table', 'Timetable', 'timetable', 'b'], ['results', 'trophy', 'Results', 'results', 'y'],
      ['study:syl', 'chart', 'Syllabus', 'syllabus', 'p'], ['more:fees', 'card', 'Fees', 'feeSummary', 'k'], ['more:cal', 'cal', 'Calendar', 'calendar', 't'], ['more:bus', 'bus', 'Bus', 'bus', 'o'], ['more:photos', 'photo', 'Photos', 'photos', 'k'],
      ['more:online', 'video', 'Online class', 'online', 'b'], ['more:lib', 'lib', 'Library', 'library', 'g'], ['more:req', 'mail', 'Write to School', 'writeToSchool', 'r'], ['tests', 'test', 'Tests', 'tests', 'p']].filter(function (q) { return on(q[3]); }).slice(0, 8);
    v.innerHTML = (wish.length ? wish.map(function (w) { return '<div class="wish ' + (w.kind === 'anniversary' ? 'ann' : '') + '"><div class="conf" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="wem">' + ({ student: '🎂', father: '🎂', mother: '🎂', anniversary: '💐' }[w.kind] || '🎉') + '</div><div><div class="wt">' + ({ student: 'Happy Birthday!', father: 'Happy Birthday!', mother: 'Happy Birthday!', anniversary: 'Happy Anniversary!' }[w.kind] || 'Best wishes!') + '</div><div class="wx">' + esc(w.text) + '</div></div></div>'; }).join('') : '') +
      (on('fees') ? '<div class="fee"><div class="row sp"><span class="fl">' + P.ic('rupee', 16) + ' Fee due now</span>' + (d.lateFine ? '<span class="pill r">incl. late fine ' + P.rs(d.lateFine) + '</span>' : (due ? '' : '<span class="pill g">All clear</span>')) + '</div><div class="big">' + P.rs(due) + '</div><div class="fsub">' + (d.total ? 'For ' + esc((d.months || []).join(', ')) : 'Nothing due right now — thank you!') + (d.outstanding > d.total ? '<br>Rest of the session ' + P.rs(d.outstanding - d.total) : '') + '</div>' +
        (d.upi && d.upi.status === 'proof' ? '<div class="pmsg warn small" style="margin:10px 0 0">UPI payment of ' + P.rs(d.upi.amount) + ' sent — the school is checking it.</div>' : d.upi && d.upi.status === 'rejected' ? '<div class="pmsg bad small" style="margin:10px 0 0">UPI payment of ' + P.rs(d.upi.amount) + ' was not accepted: ' + esc(d.upi.reason) + '. Please pay again or contact the office.</div>' : d.upi && d.upi.status === 'paid' && d.upi.receipts ? '<div class="pmsg ok small" style="margin:10px 0 0">UPI payment of ' + P.rs(d.upi.amount) + ' accepted · receipt ' + esc(d.upi.receipts) + '</div>' : '') +
        '<div class="fbtns">' + (on('payOnline') && (d.total || d.outstanding) ? '<button class="btn gold" id="pay">' + (d.total ? 'Pay now' : 'Pay in advance') + '</button>' : '') + (on('feeSummary') ? '<button class="btn ghostw" data-go="more:fees">Fee summary</button>' : '') + '</div></div>' : '') +
      '<div class="qgrid">' + Q.map(function (q) { return '<button class="q ' + q[4] + '" data-go="' + q[0] + '"><span class="qi">' + P.ic(q[1], 24) + '</span>' + q[2] + (q[3] === 'attendance' ? '<b id="atp">…</b>' : '') + '</button>'; }).join('') + '</div>' +
      '<div id="olc"></div>' +
      (on('notices') ? '<div class="card"><div class="row sp"><h2 class="h">' + P.ic('bell', 18) + ' Notices</h2><a href="#" id="alln" class="lnk">See all ›</a></div><div id="nl" class="muted small">Loading…</div></div>' : '') +
      '<div class="card"><h2 class="h">' + P.ic('cal', 18) + ' Coming up</h2><div id="cu" class="muted small">Loading…</div></div>';
    if ($('#pay')) $('#pay').onclick = function () { var b = this; P.busy(b, true); call('app.payLink', { studentId: k.id }).then(function (r) { location.href = 'pay.html?t=' + encodeURIComponent(r.t); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
    (on('online') ? call('app.online', { studentId: k.id }) : Promise.resolve([])).then(function (l) { var t = l.filter(function (o) { return o.date === P.today() && o.status !== 'held'; }).sort(function (a, b) { return a.start.localeCompare(b.start); }); if (!t.length || !$('#olc')) return;
      $('#olc').innerHTML = '<div class="card" style="border:2px solid #1a73e8"><h2>💻 Online class today</h2>' + t.map(onlineRow).join('') + '</div>'; wireJoin($('#olc'), k); }).catch(function () {});
    $$('[data-go]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-go').split(':'); S.tab = x[0]; S.sub = x[1] || null; shell(); }; });
    if ($('#alln')) $('#alln').onclick = function (e) { e.preventDefault(); S.tab = 'more'; S.sub = 'notices'; shell(); };
    if ($('#atp')) call('app.attendance', { studentId: k.id }).then(function (a) { $('#atp').textContent = a.pct == null ? '' : Math.round(a.pct) + '%'; }).catch(function () { $('#atp').textContent = ''; });
    if ($('#nl')) call('inbox.list', {}).then(function (l) { $('#nl').innerHTML = l.slice(0, 3).map(noticeRow).join('') || 'No notices yet.'; wireNotices($('#nl'), l); }).catch(function () { $('#nl').textContent = ''; });
    Promise.all([(on('results') ? call('app.results', { studentId: k.id }) : Promise.resolve({ papers: [] })).catch(function () { return { papers: [] }; }), (on('calendar') ? call('calendar.view', {}) : Promise.resolve({ coming: [] })).catch(function () { return { coming: [] }; })]).then(function (x) {
      var papers = (x[0].papers || []).filter(function (p) { return !p.done; }).slice(0, 4).map(function (p) { return '<div class="item"><span>📝 <b>' + esc(p.subject) + '</b> — ' + esc(p.exam) + (p.tomorrow ? ' <span class="pill y">tomorrow</span>' : '') + '</span><span class="amt muted small">' + P.d(p.date) + '</span></div>'; });
      var ev = (x[1].coming || []).slice(0, 5).map(function (e) { return '<div class="item"><span>' + (e.type === 'Holiday' ? '🔴' : e.type === 'Exam' ? '🟢' : e.type === 'PTM' ? '🟣' : '🔵') + ' ' + esc(e.title) + '</span><span class="amt muted small">' + P.d(e.from) + (e.to && e.to !== e.from ? ' – ' + P.d(e.to) : '') + '</span></div>'; });
      $('#cu').innerHTML = papers.concat(ev).join('') || 'Nothing coming up.';
    });
  }
  function noticeRow(n) { var t = String(n.title || ''), ic = /fee|paid|receipt|pay/i.test(t) ? ['rupee', 'g'] : /homework|notes/i.test(t) ? ['book', 'r'] : /birthday|anniversar|wish/i.test(t) ? ['gift', 'y'] : /absent|late|attendance/i.test(t) ? ['check', 'o'] : /exam|result|report|test/i.test(t) ? ['trophy', 'p'] : ['bell', 'b'];
    return '<div class="nrow' + (n.readAt ? '' : ' unread') + '" data-n="' + n.id + '"><span class="ni ' + ic[1] + '">' + P.ic(ic[0], 18) + '</span><div class="nb"><div class="row sp"><b>' + esc(t) + '</b><span class="muted small">' + P.d(n.at) + '</span></div><div class="muted small nt">' + esc(String(n.text || '').slice(0, 110)) + '</div></div></div>'; }
  function wireNotices(el, list) { $$('[data-n]', el).forEach(function (r) { r.onclick = function () { openNotice(list.filter(function (x) { return x.id === r.getAttribute('data-n'); })[0]); }; }); }
  function md(t) { return P.md(t); }
  function openNotice(n) {
    if (!n.readAt) { call('inbox.read', { id: n.id }).catch(function () {}); n.readAt = 'now'; S.unread = Math.max(0, S.unread - 1); }
    var v = $('#v'), x = n.notice;
    v.innerHTML = '<div class="card"><button class="btn small" id="bk">← Back</button><h2 style="margin-top:10px">' + esc(n.title) + '</h2><div class="muted small">' + P.d(n.at) + (x && x.no ? ' · ' + esc(x.no) : '') + '</div>' +
      (x && x.withdrawn ? '<div class="pmsg warn">This notice was withdrawn by the school.</div>' : '') +
      '<div style="margin-top:10px;font-size:15px;line-height:1.7">' + (x ? (x.addressedTo ? '<p>' + esc(x.addressedTo) + '</p>' : '') + md(x.body || n.text) + (x.signedBy ? '<p style="text-align:right;font-weight:700">' + esc(x.signedBy) + '</p>' : '') : md(n.text)) + '</div>' +
      (x && x.bodyHi ? '<details style="margin-top:10px"><summary>हिंदी में पढ़ें</summary><div style="margin-top:8px;line-height:1.7">' + md(x.bodyHi) + '</div></details>' : '') + (x && x.fileId ? '<button class="btn block" id="nf">Open the attached notice</button>' : '') + '</div>';
    $('#bk').onclick = function () { shell(); };
    if ($('#nf')) $('#nf').onclick = function () { var b = this; P.busy(b, true); call('notices.file', { noticeId: n.noticeId }).then(function (f) { P.busy(b, false); openData(f.mime, f.data); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
  }
  function openData(mime, b64) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); var url = URL.createObjectURL(new Blob([a], { type: mime })); window.open(url, '_blank'); }

  /* ---------- study (homework, notes, doubts) ---------- */
  /** Syllabus: every subject with a progress ring, open one to see its chapters. */
  function syllabus(v) {
    var k = S.kid;
    if (!on('syllabus')) { v.innerHTML = '<div class="card muted">Not available.</div>'; return; }
    call('app.syllabus', { studentId: k.id }).then(function (d) {
      var seg = on('homework') ? '<div class="card" style="padding:10px"><div class="seg"><button data-s="posts">Homework &amp; notes</button><button data-s="doubts">Doubts</button><button data-s="syl" class="on">Syllabus</button></div></div>' : '';
      var ring = function (p, sz) { var r = 15.5, c = 2 * Math.PI * r, q = p == null ? 0 : p; return '<svg viewBox="0 0 36 36" width="' + sz + '" height="' + sz + '"><circle cx="18" cy="18" r="' + r + '" fill="none" stroke="#f1ebe6" stroke-width="4"/><circle cx="18" cy="18" r="' + r + '" fill="none" stroke="' + (q >= 75 ? '#1d8a4a' : q >= 40 ? '#e0901b' : '#C8161E') + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (c * q / 100) + ' ' + c + '" transform="rotate(-90 18 18)"/></svg>'; };
      var open = S.sylOpen;
      var subj = open ? d.subjects.filter(function (x) { return x.id === open; })[0] : null;
      if (subj) {
        v.innerHTML = seg + '<div class="card"><button class="backb" id="sbk">‹ All subjects</button><div class="row" style="gap:12px;margin-top:12px"><div class="rg">' + ring(subj.pct, 64) + '<b>' + (subj.pct == null ? '—' : subj.pct + '%') + '</b></div><div><h2 style="margin:0">' + esc(subj.name) + '</h2><div class="muted small">' + subj.done + ' of ' + subj.total + ' chapters done' + (subj.started ? ' · ' + subj.started + ' going on' : '') + '</div></div></div></div>' +
          '<div class="card">' + (subj.chapters.map(function (c) { var st = c.status === 'done' ? ['g', '✓', 'Done' + (c.at ? ' · ' + P.d(c.at) : '')] : c.status === 'started' ? ['y', '▶', 'Being taught now'] : ['', '', 'Not started']; return '<div class="chr ' + (c.status || 'none') + '"><span class="chn">' + (st[1] || c.no) + '</span><div style="flex:1;min-width:0"><b>' + esc(c.name) + '</b><div class="muted small">' + (c.term ? (c.term === 'T1' ? 'Term 1' : 'Term 2') + ' · ' : '') + st[2] + '</div></div></div>'; }).join('') || '<p class="muted">The school has not put the chapters of this subject yet.</p>') + '</div>';
        $('#sbk', v).onclick = function () { S.sylOpen = null; syllabus(v); };
      } else {
        v.innerHTML = seg + '<div class="card sylh"><div class="rg big">' + ring(d.overall, 92) + '<b>' + (d.overall == null ? '—' : d.overall + '%') + '</b></div><div><h2 style="margin:0">Syllabus covered</h2><div class="muted small">' + esc(k.name.split(' ')[0]) + '’s class, all subjects together. Tap a subject to see its chapters.</div></div></div>' +
          '<div class="sylg">' + d.subjects.map(function (x) { return '<button class="sylc" data-sy="' + x.id + '"><div class="rg">' + ring(x.pct, 52) + '<b>' + (x.pct == null ? '—' : x.pct + '%') + '</b></div><div class="sn">' + esc(x.name) + '</div><div class="muted small">' + (x.total ? x.done + ' / ' + x.total + ' chapters' : 'Not added yet') + '</div></button>'; }).join('') + '</div>' +
          (d.recent.length ? '<div class="card"><h2 class="h">' + P.ic('check', 18) + ' Recently completed</h2>' + d.recent.map(function (r) { return '<div class="item"><span><b>' + esc(r.chapter) + '</b><br><span class="muted small">' + esc(r.subject) + '</span></span><span class="amt muted small">' + P.d(r.at) + '</span></div>'; }).join('') + '</div>' : '');
        $$('[data-sy]', v).forEach(function (b) { b.onclick = function () { S.sylOpen = b.getAttribute('data-sy'); syllabus(v); }; });
      }
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { S.sub = b.getAttribute('data-s'); S.sylOpen = null; study(v); }; });
    }).catch(function (r) { fail(v, r); });
  }
  function study(v) {
    var k = S.kid; v.innerHTML = '<div class="card muted">Loading…</div>';
    if (S.sub === 'syl' || !on('homework')) return syllabus(v);
    call('app.study', { studentId: k.id }).then(function (d) {
      var subj = S.subj || '', view = S.sub || 'posts';
      var posts = d.posts.filter(function (p) { return !subj || p.subjectId === subj; });
      v.innerHTML = '<div class="card" style="padding:10px"><div class="seg"><button data-s="posts" class="' + (view === 'posts' ? 'on' : '') + '">Homework &amp; notes</button><button data-s="doubts" class="' + (view === 'doubts' ? 'on' : '') + '">Doubts</button>' + (on('syllabus') ? '<button data-s="syl">Syllabus</button>' : '') + '</div></div><div class="chips"><button class="chip' + (subj ? '' : ' on') + '" data-j="">All</button>' + d.subjects.map(function (s) { return '<button class="chip' + (subj === s.id ? ' on' : '') + '" data-j="' + s.id + '">' + esc(s.name) + '</button>'; }).join('') + '</div><div id="sb"></div>';
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { S.sub = b.getAttribute('data-s'); study(v); }; });
      $$('[data-j]', v).forEach(function (b) { b.onclick = function () { S.subj = b.getAttribute('data-j'); study(v); }; });
      var sb = $('#sb');
      if (view === 'doubts') return doubts(sb, d, subj);
      var ST = { todo: ['To do', 'y'], overdue: ['Overdue', 'r'], submitted: ['Sent', 'b'], checked: ['Checked', 'g'], redo: ['Redo', 'r'] };
      sb.innerHTML = posts.map(function (p) { var cls = { homework: 'hw', notes: 'note', video: 'video', link: 'link' }[p.kind] || '';
        return '<div class="card post ' + cls + '"><div class="row sp"><span class="pill">' + esc(p.subject || '') + '</span>' + (p.kind === 'homework' ? '<span class="pill ' + (ST[p.state] || ['', ''])[1] + '">' + (ST[p.state] || [p.state])[0] + '</span>' : '<span class="muted small">' + esc({ notes: 'Notes', video: 'Video', link: 'Link' }[p.kind] || '') + '</span>') + '</div><h2 style="margin:8px 0 4px">' + esc(p.title) + '</h2>' + (p.body ? '<div style="font-size:14px">' + md(p.body) + '</div>' : '') +
          (p.dueDate ? '<div class="muted small" style="margin-top:4px">Due ' + P.d(p.dueDate) + '</div>' : '') + (p.files && p.files.length ? '<div class="row" style="margin-top:8px">' + p.files.map(function (f) { return '<button class="btn small" data-f="' + esc(f.id) + '" data-m="' + esc(f.mime) + '">📎 ' + esc(f.name || 'file') + '</button>'; }).join('') + '</div>' : '') + (p.url ? '<a class="btn small" style="margin-top:8px" target="_blank" rel="noopener" href="' + esc(p.url) + '">▶ Open</a>' : '') +
          (p.kind === 'homework' && p.state === 'checked' ? '<div class="pmsg ok">' + (p.marks != null && p.marks !== '' ? '<b>' + esc(p.marks) + (p.maxMarks ? ' / ' + esc(p.maxMarks) : '') + '</b> · ' : '') + esc(p.remark || 'Checked') + '</div>' : '') + (p.kind === 'homework' && p.state === 'redo' ? '<div class="pmsg bad">Teacher asked to do it again: ' + esc(p.remark || '') + '</div>' : '') +
          (p.kind === 'homework' && ['todo', 'overdue', 'redo'].indexOf(p.state) >= 0 ? '<button class="btn primary block" data-hw="' + p.id + '">Send homework</button>' : '') + '<div class="muted small" style="margin-top:6px">' + esc(p.by || '') + ' · ' + P.d(p.at) + '</div></div>'; }).join('') || '<div class="card muted">Nothing posted yet.</div>';
      $$('[data-f]', sb).forEach(function (b) { b.onclick = function () { P.busy(b, true); call('lms.file', { fileId: b.getAttribute('data-f') }).then(function (f) { P.busy(b, false); openData(f.mime, f.data); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; });
      $$('[data-hw]', sb).forEach(function (b) { b.onclick = function () { submitHw(d.posts.filter(function (p) { return p.id === b.getAttribute('data-hw'); })[0]); }; });
    }).catch(function (r) { fail(v, r); });
  }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = rej; fr.onload = function () {
        if (!/^image\//.test(file.type)) { res({ name: file.name, mime: file.type, data: String(fr.result).split(',')[1] }); return; }
        var img = new Image(); img.onload = function () { var m = 1280, w = img.width, h = img.height, r = Math.min(1, m / Math.max(w, h)); var c = document.createElement('canvas'); c.width = Math.round(w * r); c.height = Math.round(h * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res({ name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1], preview: c.toDataURL('image/jpeg', 0.5) }); }; img.onerror = rej; img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function submitHw(p) {
    var v = $('#v'), files = [];
    v.innerHTML = '<div class="card"><button class="btn small" id="bk">← Back</button><h2 style="margin-top:10px">' + esc(p.title) + '</h2><div class="muted small">' + esc(p.subject) + (p.dueDate ? ' · due ' + P.d(p.dueDate) : '') + '</div>' +
      '<label>Photos of the homework (up to 6)<input type="file" id="ph" accept="image/*,application/pdf" capture="environment" multiple></label><div class="thumbs" id="th"></div><label>Or type the answer<textarea id="tx" rows="4" maxlength="2000"></textarea></label><button class="btn primary block" id="go">Send to the teacher</button><div id="m"></div></div>';
    $('#bk').onclick = function () { shell(); };
    $('#ph').onchange = function () { Array.prototype.slice.call(this.files).slice(0, 6 - files.length).forEach(function (f) { shrink(f).then(function (x) { files.push(x); $('#th').innerHTML = files.map(function (y) { return y.preview ? '<img src="' + y.preview + '" alt="">' : '<span class="pill">' + esc(y.name) + '</span>'; }).join(''); }); }); this.value = ''; };
    $('#go').onclick = function () { var b = this; P.busy(b, true); call('app.submit', { studentId: S.kid.id, postId: p.id, files: files.map(function (f) { return { name: f.name, mime: f.mime, data: f.data }; }), text: $('#tx').value }).then(function () { toast('Sent to the teacher'); S.sub = null; shell(); }).catch(function (r) { P.busy(b, false); fail($('#m'), r); }); };
  }
  function doubts(sb, d, subj) {
    var list = d.doubts.filter(function (x) { return !subj || x.subjectId === subj; }).sort(function (a, b) { return String(b.updatedAt || b.at).localeCompare(String(a.updatedAt || a.at)); });
    sb.innerHTML = '<div class="card"><h2>Ask the teacher</h2><label>Subject<select id="ds">' + d.subjects.map(function (s) { return '<option value="' + s.id + '"' + (s.id === subj ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label><label>Your question<textarea id="dt" rows="3" maxlength="1000"></textarea></label><button class="btn primary block" id="ask">Send</button><p class="muted small">Up to 5 questions a day. Only for studies — for anything else please use “Requests” under More.</p></div>' +
      list.map(function (x) { return '<div class="card"><div class="row sp"><span class="pill">' + esc(x.subject || '') + '</span><span class="pill ' + (x.status === 'answered' ? 'g' : 'y') + '">' + (x.status === 'answered' ? 'Answered' : 'Waiting') + '</span></div>' + x.thread.map(function (m) { return '<div class="bub ' + (m.from === 'parent' ? 'me' : 'them') + '">' + esc(m.text) + '<div class="muted small">' + (m.from === 'parent' ? 'You' : esc(m.byName || 'Teacher')) + ' · ' + P.d(m.at) + '</div></div>'; }).join('') + '<div class="row"><input data-rp="' + x.id + '" placeholder="Reply…" style="flex:1;margin:0"><button class="btn small" data-rs="' + x.id + '">Send</button></div></div>'; }).join('');
    $('#ask').onclick = function () { var b = this; if (!$('#dt').value.trim()) return; P.busy(b, true); call('app.doubt', { studentId: S.kid.id, subjectId: $('#ds').value, text: $('#dt').value }).then(function () { toast('Sent'); S.sub = 'doubts'; shell(); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
    $$('[data-rs]', sb).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-rs'), x = d.doubts.filter(function (y) { return y.id === id; })[0], t = $('[data-rp="' + id + '"]', sb).value.trim(); if (!t) return; call('app.doubt', { studentId: S.kid.id, subjectId: x.subjectId, doubtId: id, text: t }).then(function () { S.sub = 'doubts'; shell(); }).catch(function (r) { toast(r.error); }); }; });
  }

  /* ---------- online tests ---------- */
  var TS = { open: ['Open now', 'g'], in_progress: ['Started', 'y'], upcoming: ['Upcoming', 'b'], submitted: ['Submitted', ''], missed: ['Missed', 'r'], closed: ['Closed', ''] };
  function tests(v) {
    var k = S.kid; v.innerHTML = '<div class="card muted">Loading…</div>';
    call('app.tests', { studentId: k.id }).then(function (l) {
      v.innerHTML = l.map(function (t) { var st = TS[t.state] || [t.state, ''];
        return '<div class="card"><div class="row sp"><span class="pill">' + esc(t.subject) + '</span><span class="pill ' + st[1] + '">' + st[0] + '</span></div><h2 style="margin:8px 0 4px">' + esc(t.title) + '</h2><div class="muted small">' + t.questions + ' questions · ' + t.totalMarks + ' marks · ' + t.durationMin + ' min<br>Opens ' + esc(String(t.opensAt).replace('T', ' ').slice(0, 16)) + ' · closes ' + esc(String(t.closesAt).replace('T', ' ').slice(0, 16)) + '</div>' +
          (t.score != null ? '<div class="pmsg ok">Score <b>' + t.score + ' / ' + t.totalMarks + '</b>' + (t.pending ? ' · written answers being checked' : '') + '</div>' : '') +
          (t.state === 'open' || t.state === 'in_progress' ? '<button class="btn primary block" data-st="' + t.id + '">' + (t.state === 'in_progress' ? 'Continue the test' : 'Start the test') + '</button>' : t.state === 'submitted' && t.attemptId ? '<button class="btn block" data-rv="' + t.attemptId + '">See answers</button>' : '') + '</div>'; }).join('') || '<div class="card muted">No online tests for this class yet.</div>';
      $$('[data-st]', v).forEach(function (b) { b.onclick = function () { var t = l.filter(function (x) { return x.id === b.getAttribute('data-st'); })[0]; if (t.state === 'open') rules(t); else take(t.id); }; });
      $$('[data-rv]', v).forEach(function (b) { b.onclick = function () { review(b.getAttribute('data-rv')); }; });
    }).catch(function (r) { fail(v, r); });
  }
  function rules(t) {
    $('#v').innerHTML = '<div class="card"><h2>' + esc(t.title) + '</h2><ul style="font-size:14.5px;line-height:1.7"><li>' + t.questions + ' questions, ' + t.totalMarks + ' marks, <b>' + t.durationMin + ' minutes</b>.</li><li>The clock starts when you tap Start and keeps running even if the app is closed.</li><li>Every answer is saved as soon as you tap it.</li><li>Leaving the app during the test is noted for the teacher.</li><li>When time is over the answers are sent by themselves.</li><li>Only <b>one try</b>.</li></ul><p class="muted small">The child should take the test alone, without books.</p><button class="btn primary block" id="go">Start now</button><button class="btn block" id="bk">Not now</button></div>';
    $('#go').onclick = function () { take(t.id); }; $('#bk').onclick = function () { shell(); };
  }
  function take(testId) {
    var v = $('#v'), A = null, ans = {}, skew = 0, timer, saveT, left = 0;
    v.innerHTML = '<div class="card muted">Opening the test…</div>';
    call('app.startTest', { studentId: S.kid.id, testId: testId }).then(function (r) {
      if (r.timeOver) { toast(r.message); return review(r.attemptId); }
      A = r; ans = r.answers || {}; skew = new Date(r.serverNow).getTime() - Date.now();
      try { var kept = JSON.parse(localStorage.getItem('ccdsTest:' + r.attemptId) || '{}'); Object.keys(kept).forEach(function (q) { if (ans[q] == null) ans[q] = kept[q]; }); } catch (e) {}
      $('.nav').style.display = 'none';
      v.innerHTML = '<div class="timer" id="tm">--:--</div><div class="card"><h2 style="margin:0">' + esc(r.title) + '</h2><div class="muted small">' + esc(r.subject) + ' · ' + r.questions.length + ' questions</div></div>' +
        r.questions.map(function (q) { return '<div class="card q" data-q="' + q.id + '"><div class="row sp"><b>Q' + q.no + '.</b><span class="muted small">' + esc(q.typeName) + ' · ' + q.marks + ' mark' + (q.marks > 1 ? 's' : '') + '</span></div><div style="font-size:15.5px;margin-top:6px">' + md(q.text) + '</div>' + body(q) + '</div>'; }).join('') +
        '<div class="card"><button class="btn primary block" id="sub">Submit the test</button><p class="muted small" id="cnt"></p></div>';
      function body(q) {
        var a = ans[q.id];
        if (q.type === 'mcq') return q.options.map(function (o, i) { return '<label class="opt' + (a === i ? ' on' : '') + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (a === i ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('');
        if (q.type === 'multi') return q.options.map(function (o, i) { var on = (a || []).indexOf(i) >= 0; return '<label class="opt' + (on ? ' on' : '') + '"><input type="checkbox" value="' + i + '"' + (on ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('');
        if (q.type === 'tf') return [['true', 'True'], ['false', 'False']].map(function (o) { var on = a === (o[0] === 'true'); return '<label class="opt' + (on ? ' on' : '') + '"><input type="radio" name="' + q.id + '" value="' + o[0] + '"' + (on ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('');
        if (q.type === 'fill') return '<input data-txt value="' + esc(a || '') + '" placeholder="Your answer">';
        return '<textarea data-txt rows="4" placeholder="Write your answer">' + esc(a || '') + '</textarea>';
      }
      function read(card) {
        var q = r.questions.filter(function (x) { return x.id === card.getAttribute('data-q'); })[0], val;
        if (q.type === 'mcq') { var c = $('input:checked', card); val = c ? Number(c.value) : null; }
        else if (q.type === 'multi') val = $$('input:checked', card).map(function (c) { return Number(c.value); });
        else if (q.type === 'tf') { var t = $('input:checked', card); val = t ? t.value === 'true' : null; }
        else val = $('[data-txt]', card).value;
        $$('.opt', card).forEach(function (o) { o.classList.toggle('on', $('input', o).checked); });
        if (val === null) delete ans[q.id]; else ans[q.id] = val;
        try { localStorage.setItem('ccdsTest:' + r.attemptId, JSON.stringify(ans)); } catch (e) {}
        count(); clearTimeout(saveT); saveT = setTimeout(save, 600);
      }
      function count() { $('#cnt').textContent = Object.keys(ans).length + ' of ' + r.questions.length + ' answered'; }
      function save(extra) { return call('app.saveAnswers', Object.assign({ studentId: S.kid.id, attemptId: r.attemptId, answers: ans }, extra || {})).then(function (x) { if (x.timeOver) finish(true); }).catch(function () {}); }
      $$('[data-q]', v).forEach(function (card) { $$('input,textarea', card).forEach(function (i) { i.addEventListener(i.matches('[data-txt]') ? 'input' : 'change', function () { read(card); }); }); });
      count();
      function tick() { var ms = new Date(r.deadline).getTime() - (Date.now() + skew); if (ms <= 0) { $('#tm').textContent = 'Time over'; finish(true); return; } var s = Math.floor(ms / 1000); $('#tm').textContent = '⏱ ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) + ' left'; if (s < 60) $('#tm').style.background = '#B3141B'; }
      timer = setInterval(tick, 1000); tick();
      function vis() { if (document.hidden) { left++; save({ leftApp: true }); } }
      document.addEventListener('visibilitychange', vis);
      var done = false;
      function finish(auto) { if (done) return; done = true; clearInterval(timer); document.removeEventListener('visibilitychange', vis);
        call('app.submitTest', { studentId: S.kid.id, attemptId: r.attemptId, answers: ans }).catch(function () { return null; }).then(function () { try { localStorage.removeItem('ccdsTest:' + r.attemptId); } catch (e) {} $('.nav').style.display = ''; toast(auto ? 'Time over — answers sent' : 'Test submitted'); review(r.attemptId); }); }
      $('#sub').onclick = function () { var n = r.questions.length - Object.keys(ans).length; if (n && !confirm(n + ' question(s) not answered. Submit anyway?')) return; finish(false); };
    }).catch(function (e) { $('.nav').style.display = ''; fail(v, e); });
  }
  function review(attemptId) {
    var v = $('#v'); v.innerHTML = '<div class="card muted">Loading…</div>';
    call('app.testResult', { studentId: S.kid.id, attemptId: attemptId }).then(function (r) {
      var show = function (q, x) { if (x == null) return '<i class="muted">not answered</i>'; if (q.type === 'mcq') return esc(q.options[x]); if (q.type === 'multi') return (x || []).map(function (i) { return esc(q.options[i]); }).join(', '); if (q.type === 'tf') return x === true || x === 'true' ? 'True' : 'False'; return esc(x); };
      v.innerHTML = '<div class="card" style="text-align:center"><button class="btn small" id="bk" style="float:left">← Tests</button><h2 style="clear:both;padding-top:8px">' + esc(r.title) + '</h2>' + (r.visible ? '<div class="big">' + r.score + ' / ' + r.totalMarks + '</div>' + (r.pending ? '<p class="muted small">Written answers are being checked by the teacher.</p>' : '') : '<p class="muted">' + esc(r.message) + '</p>') + '</div>' +
        (r.review || []).map(function (q) { return '<div class="card"><div class="row sp"><b>Q' + q.no + '</b><span class="pill ' + (q.got == null ? 'y' : q.right ? 'g' : 'r') + '">' + (q.got == null ? 'to be checked' : q.got + ' / ' + q.marks) + '</span></div><div style="margin-top:6px">' + md(q.text) + '</div><div class="small" style="margin-top:6px">Your answer: <b>' + show(q, q.given) + '</b></div>' + (q.type !== 'short' ? '<div class="small">Correct: <b style="color:var(--green)">' + (q.type === 'fill' ? esc(String(q.answer).split('|')[0]) : show(q, q.answer)) + '</b></div>' : '') + (q.explain ? '<div class="pmsg">' + esc(q.explain) + '</div>' : '') + '</div>'; }).join('');
      $('#bk').onclick = function () { S.tab = 'tests'; shell(); };
    }).catch(function (e) { fail(v, e); });
  }

  /* ---------- results ---------- */
  function results(v) {
    var k = S.kid; v.innerHTML = '<div class="card muted">Loading…</div>';
    Promise.all([call('app.results', { studentId: k.id }), call('app.classTests', { studentId: k.id }).catch(function () { return []; })]).then(function (x) { var d = x[0], ct = x[1];
      var up = (d.papers || []).filter(function (p) { return !p.done; }), byExam = {};
      up.forEach(function (p) { (byExam[p.exam] = byExam[p.exam] || []).push(p); });
      var ctH = ct.length ? '<div class="card"><div class="row sp"><h2 class="h">' + P.ic('test', 18) + ' Class tests</h2><span class="muted small">' + ct.length + '</span></div>' + ct.slice(0, S.ctAll ? 200 : 6).map(function (t) { var ab = t.mine === 'AB', cls = ab ? 'ab' : t.pct >= 75 ? 'hi' : t.pct >= 40 ? 'mid' : 'lo'; return '<div class="ctl"><div class="sc ' + cls + '">' + (ab ? 'AB' : esc(t.mine)) + '<small>/ ' + t.maxMarks + '</small></div><div style="flex:1;min-width:0"><b>' + esc(t.subject) + ' — ' + esc(t.title) + '</b><div class="muted small">' + esc(t.kind) + ' · ' + P.d(t.date) + (t.highest != null ? ' · class highest ' + t.highest + ' · average ' + t.average : '') + '</div>' + (ab ? '' : '<div class="bar"><i style="width:' + Math.max(3, t.pct || 0) + '%"></i></div>') + '</div></div>'; }).join('') + (ct.length > 6 && !S.ctAll ? '<button class="btn block" id="cta" style="margin-top:8px">Show all ' + ct.length + '</button>' : '') + '</div>' : '';
      v.innerHTML = ctH + '<div class="card"><h2>Report cards</h2>' + (['T1', 'T2'].map(function (t) { var on = (d.released || []).indexOf(t) >= 0; return '<div class="item"><span><b>' + (t === 'T1' ? 'Term 1' : 'Final (Term 1 + Term 2)') + '</b><br><span class="muted small">' + (on ? 'Ready' : 'Not released yet') + '</span></span>' + (on ? '<button class="btn small primary" data-rc="' + t + '" style="margin-left:auto">Open</button>' : '<span class="amt muted">—</span>') + '</div>'; }).join('')) + '</div>' +
        Object.keys(byExam).map(function (e) { return '<div class="card"><h2>' + esc(e) + '</h2>' + byExam[e].map(function (p) { return '<div class="item"><span><b>' + esc(p.subject) + '</b>' + (p.tomorrow ? ' <span class="pill y">tomorrow</span>' : '') + '</span><span class="amt">' + P.d(p.date) + ' · ' + new Date(p.date).toLocaleDateString('en-IN', { weekday: 'short' }) + '</span></div>'; }).join('') + '</div>'; }).join('');
      $$('[data-rc]', v).forEach(function (b) { b.onclick = function () { card(b.getAttribute('data-rc')); }; });
      if ($('#cta', v)) $('#cta', v).onclick = function () { S.ctAll = true; results(v); };
    }).catch(function (r) { fail(v, r); });
  }
  function card(term) {
    var v = $('#v'); v.innerHTML = '<div class="card muted">Loading…</div>';
    call('app.reportCard', { studentId: S.kid.id, term: term }).then(function (rc) {
      var c = rc.cards[0]; if (!c) { v.innerHTML = '<div class="card muted">Not available.</div>'; return; }
      var r = c.result;
      v.innerHTML = '<div class="card"><button class="btn small" id="bk">← Results</button><h2 style="margin-top:10px">' + (term === 'T1' ? 'Term 1' : 'Final result') + ' · ' + esc(rc.session) + '</h2><div class="tiles" style="grid-template-columns:repeat(3,1fr)"><div class="tl"><b>' + r.pct + '%</b>Percentage</div><div class="tl"><b>' + esc(r.grade) + '</b>Grade</div><div class="tl"><b>' + (typeof r.rank === 'number' ? r.rank : '–') + '</b>Rank</div></div>' +
        '<table class="t" style="margin-top:10px"><tr><th>Subject</th><th>Marks</th><th>Grade</th></tr>' + r.subjects.map(function (s) { return '<tr><td>' + esc(s.name) + '</td><td' + (s.fail ? ' style="color:var(--red);font-weight:800"' : '') + '>' + (s.total == null ? '–' : s.total + ' / ' + s.max) + '</td><td><b>' + esc(s.grade || '') + '</b></td></tr>'; }).join('') + '<tr><th>Total</th><th>' + r.total + ' / ' + r.outOf + '</th><th></th></tr></table>' +
        (c.remark ? '<div class="pmsg ' + (c.remarkLow ? 'bad' : 'ok') + '"><b>Remark:</b> ' + esc(c.remark) + '</div>' : '') +
        '<h2 style="margin-top:14px">Co-scholastic</h2><table class="t">' + rc.coAreas.map(function (a) { var g = c.co.grades[a.key]; return '<tr><td>' + esc(a.name) + '</td><td><b>' + esc(g ? a[g] : '–') + '</b></td></tr>'; }).join('') + '</table>' +
        '<p class="muted small" style="margin-top:10px">Attendance: ' + c.sessionAttendance.present + ' of ' + c.sessionAttendance.working + ' days. The printed report card is given by the class teacher.</p></div>';
      $('#bk').onclick = function () { shell(); };
    }).catch(function (e) { fail(v, e); });
  }

  function onlineRow(o) { var today = o.date === P.today(); return '<div class="item"><span style="font-size:20px">' + (o.platform === 'Zoom' ? '🎥' : '💻') + '</span><div style="flex:1"><b>' + esc(o.subject) + ' · ' + esc(o.start) + (o.end ? '–' + esc(o.end) : '') + '</b><div class="muted small">' + (today ? 'Today' : P.d(o.date)) + ' · ' + esc(o.platform) + ' · ' + esc(o.teacher) + (o.joinedAt ? ' · joined ✓' : '') + '</div></div>' + (today && o.status !== 'held' ? '<button class="btn small primary" data-join="' + o.id + '">Join</button>' : (o.recording ? '<a class="btn small" target="_blank" rel="noopener" href="' + esc(o.recording) + '">Recording</a>' : '')) + '</div>'; }
  function wireJoin(root, k) { $$('[data-join]', root).forEach(function (b) { b.onclick = function () { var w = window.open('', '_blank'); P.busy(b, true); call('app.join', { studentId: k.id, id: b.getAttribute('data-join') }).then(function (r) { P.busy(b, false); if (w) w.location.href = r.url; else location.href = r.url; }).catch(function (r) { P.busy(b, false); if (w) w.close(); toast(r.error); }); }; }); }
  /** One receipt: view, and print / save as PDF. */
  function showReceipt(id) {
    call('app.receipt', { id: id }).then(function (r) {
      var sc = r.school || {}, py = r.payer || {};
      var doc = '<div class="rcpt"><div class="rh"><img src="logo.png" alt=""><div><b>CHRIST CHURCH DIOCESAN SCHOOL,<br>KHAGAUL</b><span>Fee receipt · Session ' + esc(r.session || '') + '</span></div></div>' +
        '<div class="row sp small"><span>Receipt <b>' + esc((r.series === 'TRANSPORT' ? 'T-' : 'S-') + r.no) + '</b></span><span>' + P.d(r.date) + '</span></div>' +
        '<div class="small" style="margin:6px 0"><b>' + esc(py.name || '') + '</b> · Adm. ' + esc(py.admissionNo || '') + ' · ' + esc(py.className || '') + '</div>' +
        '<table class="t"><tr><th>Head</th><th style="text-align:right">Amount</th></tr>' + (r.lines || []).map(function (l) { return '<tr><td>' + esc(l.name) + (l.months && l.months.length ? ' <span class="muted small">(' + esc(l.months.join(', ')) + ')</span>' : '') + '</td><td style="text-align:right">' + P.rs(l.net) + '</td></tr>'; }).join('') + '<tr><th>Total</th><th style="text-align:right">' + P.rs(r.total) + '</th></tr></table>' +
        '<div class="small muted" style="margin-top:6px">' + esc(r.words || '') + '<br>Paid by ' + esc((r.modes || []).map(function (m) { return m.mode; }).join(' + ') || r.payMode || '') + '</div></div>';
      var o = document.createElement('div'); o.className = 'lbox rbox'; o.innerHTML = '<div class="card" style="max-width:420px;width:100%;max-height:90vh;overflow:auto">' + doc + '<div class="row" style="margin-top:10px"><button class="btn primary" id="rp">Print / Save PDF</button><button class="btn" id="rx">Close</button></div></div>';
      document.body.appendChild(o);
      o.querySelector('#rx').onclick = function () { o.remove(); };
      o.querySelector('#rp').onclick = function () { var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print'); return; } w.document.write('<!doctype html><html><head><base href="' + location.origin + '/erp/"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="parent.css"><title>Receipt</title></head><body style="background:#fff;padding:16px">' + doc + '<script>setTimeout(function(){print()},400)<\/script></body></html>'); w.document.close(); };
    }).catch(function (r) { toast(r.error); });
  }
  /* ---------- more ---------- */
  var MORE = [['fees', 'card', 'Fee summary & receipts', 'feeSummary'], ['notices', 'bell', 'Notices', 'notices'], ['att', 'check', 'Attendance', 'attendance'], ['tt', 'table', 'Timetable', 'timetable'], ['cal', 'cal', 'School calendar', 'calendar'], ['online', 'video', 'Online classes', 'online'], ['photos', 'photo', 'Event photos', 'photos'], ['bus', 'bus', 'Bus', 'bus'], ['lib', 'lib', 'Library books', 'library'], ['req', 'mail', 'Write to School', 'writeToSchool'], ['notes', 'shield', 'School notes', 'schoolNotes'], ['wa', 'bell', 'WhatsApp messages', ''], ['pw', 'key', 'Change password', '']];
  function more(v) {
    var sub = S.sub;
    if (!sub) {
      v.innerHTML = '<div id="wpbox"></div><div class="card menu">' + MORE.filter(function (m) { return !m[3] || on(m[3]); }).map(function (m, i) { return '<div class="mi" data-m="' + m[0] + '"><span class="ni ' + 'grbyopktg'.charAt(i % 9) + '">' + P.ic(m[1], 19) + '</span><b>' + m[2] + '</b>' + P.ic('chev', 18) + '</div>'; }).join('') + '</div><div class="card menu"><a class="mi" href="privacy.html"><span class="ni b">' + P.ic('shield', 19) + '</span><b>Privacy Policy</b>' + P.ic('chev', 18) + '</a><div class="mi" id="so"><span class="ni r">' + P.ic('out', 19) + '</span><b>Sign out</b></div></div><p class="muted small" style="text-align:center;margin:14px 0 0">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</p>';
      $$('[data-m]', v).forEach(function (r) { r.onclick = function () { S.sub = r.getAttribute('data-m'); shell(); }; });
      $('#so').onclick = function () { if (confirm('Sign out of the parent app?')) signOut(); };
      P.webPushCard(call, $('#wpbox'));
      return;
    }
    if (sub === 'pw') return changePw(false);
    var back = '<button class="backb" id="bk">‹ More</button>';
    v.innerHTML = '<div class="card">' + back + '<div id="mb" style="margin-top:10px" class="muted">Loading…</div></div>';
    $('#bk').onclick = function () { S.sub = null; shell(); };
    var mb = $('#mb'), k = S.kid;
    if (sub === 'wa') { var drawWa = function (x) {
      mb.className = ''; mb.innerHTML = '<h2>WhatsApp messages</h2><p>May the school send you messages on WhatsApp? Only school matters: attendance, fees, exams and notices. No advertisements.</p>' +
        '<div class="row" style="gap:10px;margin:12px 0"><button class="btn' + (x.value === 'yes' ? ' primary' : '') + '" data-wa="yes">' + (x.value === 'yes' ? '✓ ' : '') + 'Yes, send me</button><button class="btn' + (x.value === 'no' ? ' primary' : '') + '" data-wa="no">' + (x.value === 'no' ? '✓ ' : '') + 'No</button></div>' +
        '<p class="muted small">' + (x.mobile ? 'They will come to the number ending ' + esc(x.mobile.slice(-4)) + '. To change the number, write to the school. ' : '') + 'You can change this any time, or reply STOP to any message.' + (x.on ? '' : ' The school has not started WhatsApp messages yet; your choice will be remembered.') + '</p>';
      $$('[data-wa]', mb).forEach(function (b) { b.onclick = function () { P.busy(b, true); call('parent.whatsapp', { value: b.getAttribute('data-wa') }).then(function (y) { toast('Saved'); drawWa(y); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; }); };
      call('parent.whatsapp', {}).then(drawWa).catch(function (r) { mb.textContent = r.error; }); }
    if (sub === 'notices') call('inbox.list', {}).then(function (l) { mb.className = ''; mb.innerHTML = '<div class="row sp"><h2 style="margin:0">Notices</h2>' + (l.some(function (x) { return !x.readAt; }) ? '<button class="btn small" id="mar">✓ Mark all read</button>' : '') + '</div>' + (l.map(noticeRow).join('') || '<p class="muted">No notices yet.</p>'); wireNotices(mb, l); if ($('#mar')) $('#mar').onclick = function () { var b = this; P.busy(b, true); call('inbox.readAll', {}).then(function () { S.unread = 0; toast('All marked read'); more(v); var bd = $('#nt b'); if (bd) bd.remove(); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; }).catch(function (r) { fail(mb, r); });
    if (sub === 'att') { var month = S.attMonth || P.today().slice(0, 7), at = S.attTab || 'cal'; call('app.attendanceMonth', { studentId: k.id, month: month }).then(function (a) {
      mb.className = ''; var mc = a.monthCount, mname = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      var head = '<h2>Attendance</h2><div class="row sp"><button class="btn small" id="pm">‹</button><b>' + mname + '</b><button class="btn small" id="nm">›</button></div>' +
        '<div class="seg" style="margin:10px 0"><button data-at="cal" class="' + (at === 'cal' ? 'on' : '') + '">Calendar</button><button data-at="graph" class="' + (at === 'graph' ? 'on' : '') + '">Graph</button><button data-at="hol" class="' + (at === 'hol' ? 'on' : '') + '">Holidays</button></div>';
      var body = '';
      if (at === 'cal') {
        var first = new Date(month + '-01T00:00:00'), pad = (first.getDay() + 6) % 7, by = {}, hd = {};
        a.days.forEach(function (x) { by[x.date] = x.mark; });
        a.holidays.forEach(function (h) { for (var x = new Date(h.from + 'T12:00:00'); x <= new Date(h.to + 'T12:00:00'); x.setDate(x.getDate() + 1)) hd[x.toISOString().slice(0, 10)] = 1; });
        var cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x) { return '<div class="h">' + x + '</div>'; }); for (var i = 0; i < pad; i++) cells.push('<div class="h"></div>');
        for (var dd = 1; dd <= a.monthDays; dd++) { var iso = month + '-' + ('0' + dd).slice(-2), m = by[iso]; cells.push('<div class="' + (m || (hd[iso] ? 'H' : '')) + (iso === P.today() ? ' td' : '') + '">' + dd + '</div>'); }
        body = '<div class="cal">' + cells.join('') + '</div><div class="row small muted" style="gap:10px;margin-top:8px;flex-wrap:wrap"><span><i class="lg P"></i>Present</span><span><i class="lg A"></i>Absent</span><span><i class="lg L"></i>Leave</span><span><i class="lg T"></i>Late</span><span><i class="lg H"></i>Holiday</span></div>' +
          '<div class="row sp" style="margin-top:14px"><h2 style="margin:0">This month</h2><span class="pill b">' + (mc.pct == null ? '—' : mc.pct + '%') + '</span></div><div class="atg"><div class="P"><span>Present</span><b>' + mc.present + '</b></div><div class="A"><span>Absent</span><b>' + mc.absent + '</b></div><div class="L"><span>Leave</span><b>' + mc.leave + '</b></div><div class="H"><span>Holiday</span><b>' + mc.holidays + '</b></div></div>' +
          '<p class="muted small">Whole session so far: ' + (a.pct == null ? '—' : a.pct + '%') + ' present · ' + a.session.absent + ' absent · ' + a.session.late + ' late</p>';
      } else if (at === 'graph') {
        var ring = function (pct, col, label, txt) { var r = 40, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0)); return '<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#eee5df" stroke-width="11"/><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="11" stroke-dasharray="' + (c * p / 100) + ' ' + c + '" transform="rotate(-90 50 50)" stroke-linecap="round"/><text x="50" y="55" text-anchor="middle" font-size="16" font-weight="800" fill="#1A1414">' + txt + '</text></svg><b>' + label + '</b></div>'; };
        var tot = mc.marked || 0, pc = function (n) { return tot ? Math.round(n / tot * 1000) / 10 : 0; };
        body = '<div class="rings">' + ring(pc(mc.present), '#1d8a4a', 'Present', pc(mc.present) + '%') + ring(pc(mc.absent), '#d0262d', 'Absent', pc(mc.absent) + '%') + ring(pc(mc.leave), '#e0901b', 'Leave', pc(mc.leave) + '%') + ring(mc.holidays ? 100 * mc.holidays / a.monthDays : 0, '#2f6fd6', 'Holidays', String(mc.holidays)) + '</div><p class="muted small">Out of ' + tot + ' school day' + (tot === 1 ? '' : 's') + ' marked this month.</p>';
      } else {
        body = (a.holidays.map(function (h) { var d0 = new Date(h.from + 'T12:00:00'); return '<div class="item"><div class="hd"><span>' + d0.toLocaleDateString('en-IN', { month: 'short' }) + '</span><b>' + d0.getDate() + '</b></div><div style="flex:1"><b>' + esc(h.weekly ? d0.toLocaleDateString('en-IN', { weekday: 'long' }) : h.title) + '</b><div class="muted small">' + (h.weekly ? 'Weekly off' : (h.to !== h.from ? 'till ' + P.d(h.to) : 'Holiday')) + '</div></div></div>'; }).join('') || '<p class="muted">No holidays this month.</p>');
      }
      mb.innerHTML = head + body;
      $$('[data-at]', mb).forEach(function (b) { b.onclick = function () { S.attTab = b.getAttribute('data-at'); more(v); }; });
      var mv = function (n) { var d0 = new Date(month + '-01T00:00:00'); d0.setMonth(d0.getMonth() + n); S.attMonth = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2); more(v); };
      $('#pm').onclick = function () { mv(-1); }; $('#nm').onclick = function () { mv(1); };
    }).catch(function (r) { fail(mb, r); }); }
    if (sub === 'fees') call('app.feeSummary', { studentId: k.id }).then(function (f) {
      mb.className = ''; var ft = S.feeTab || 'sum', T = f.totals, M = { Apr: 'APRIL', May: 'MAY', Jun: 'JUNE', Jul: 'JULY', Aug: 'AUGUST', Sep: 'SEPTEMBER', Oct: 'OCTOBER', Nov: 'NOVEMBER', Dec: 'DECEMBER', Jan: 'JANUARY', Feb: 'FEBRUARY', Mar: 'MARCH' };
      var eq = function (a, b, c, big) { return '<div class="feq' + (big ? ' big' : '') + '"><div class="d"><span>' + (big ? 'Due' : 'Total') + '</span><b>' + P.rs(a) + '</b></div><i>−</i><div class="p"><span>Paid</span><b>' + P.rs(b) + '</b></div><i>=</i><div class="' + (c > 0 ? 'r' : 'g') + '"><span>Balance</span><b>' + P.rs(c) + '</b></div></div>'; };
      var html = '<h2>Fees · ' + esc(f.session) + '</h2><div class="seg" style="margin-bottom:10px"><button data-ft="sum" class="' + (ft === 'sum' ? 'on' : '') + '">Month-wise</button><button data-ft="rec" class="' + (ft === 'rec' ? 'on' : '') + '">Receipts (' + f.receipts.length + ')</button></div>';
      if (ft === 'sum') html += eq(T.yearly, T.paid, T.balance, true) + (T.lateFine ? '<p class="small" style="color:#8f1016;margin:6px 0 0">Late fine now: ' + P.rs(T.lateFine) + ' (added when you pay)</p>' : '') + f.months.map(function (m) { return '<div class="fmon ' + m.status + '"><div class="row sp fmh"><b>' + (M[m.month] || m.month) + '</b><span class="pill ' + ({ paid: 'g', part: 'y', due: 'r', upcoming: '' }[m.status] || '') + '">' + ({ paid: 'Paid', part: 'Part paid', due: 'Due', upcoming: 'Upcoming' }[m.status] || '') + '</span></div>' + m.heads.map(function (h) { return '<div class="row sp small"><span>' + esc(h.head) + '</span><span>' + P.rs(h.amount) + '</span></div>'; }).join('') + eq(m.due, m.paid, m.balance) + '</div>'; }).join('');
      else html += (f.receipts.map(function (r) { return '<div class="item" style="cursor:pointer" data-rc="' + r.id + '"><div style="flex:1"><b>' + esc(r.label) + '</b><div class="muted small">' + P.d(r.date) + ' · ' + esc(r.mode) + '</div></div><b style="color:#1d6b3a">' + P.rs(r.amount) + '</b><span class="muted">›</span></div>'; }).join('') || '<p class="muted">No receipt yet this session.</p>');
      mb.innerHTML = html;
      $$('[data-ft]', mb).forEach(function (b) { b.onclick = function () { S.feeTab = b.getAttribute('data-ft'); more(v); }; });
      $$('[data-rc]', mb).forEach(function (r) { r.onclick = function () { showReceipt(r.getAttribute('data-rc')); }; });
    }).catch(function (r) { fail(mb, r); });
    if (sub === 'tt') call('app.timetable', { studentId: k.id }).then(function (t) {
      mb.className = ''; if (!t.published) { mb.innerHTML = '<h2>Timetable</h2><p class="muted">The school has not published the timetable yet.</p>'; return; }
      var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], today = (new Date().getDay() + 6) % 7;
      mb.innerHTML = '<h2>Timetable</h2><div style="overflow-x:auto"><table class="tt"><tr><th></th>' + t.grid[0].map(function (x, p) { return '<th>' + (p + 1) + '</th>'; }).join('') + '</tr>' + t.grid.map(function (row, dI) { return '<tr class="' + (dI === today ? 'today' : '') + '"><th>' + (names[dI] || dI + 1) + '</th>' + row.map(function (x) { return '<td>' + (x ? esc(String(x.subject).slice(0, 10)) : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div><p class="muted small">Recess after period ' + (t.cfg ? t.cfg.recessAfter : 3) + '. Today is highlighted.</p>';
    }).catch(function (r) { fail(mb, r); });
    if (sub === 'cal') { var cm = S.calMonth || P.today().slice(0, 7); call('calendar.view', { month: cm }).then(function (c) {
      mb.className = ''; var col = { Holiday: '🔴', Exam: '🟢', PTM: '🟣', Event: '🔵' };
      mb.innerHTML = '<h2>School calendar</h2><div class="row sp"><button class="btn small" id="pm">‹</button><b>' + new Date(cm + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + '</b><button class="btn small" id="nm">›</button></div>' + (c.items.sort(function (a, b) { return a.from.localeCompare(b.from); }).map(function (e) { return '<div class="item"><span>' + (col[e.type] || '🔵') + ' <b>' + esc(e.title) + '</b></span><span class="amt muted small">' + P.d(e.from) + (e.to && e.to !== e.from ? ' – ' + P.d(e.to) : '') + '</span></div>'; }).join('') || '<p class="muted">Nothing this month.</p>');
      var mv = function (n) { var d0 = new Date(cm + '-01T00:00:00'); d0.setMonth(d0.getMonth() + n); S.calMonth = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2); more(v); };
      $('#pm').onclick = function () { mv(-1); }; $('#nm').onclick = function () { mv(1); };
    }).catch(function (r) { fail(mb, r); }); }
    if (sub === 'notes') call('app.notes', { studentId: k.id }).then(function (l) {
      mb.className = ''; mb.innerHTML = '<h2>School notes</h2><p class="muted small" style="margin-top:0">Notes about ' + esc(k.name) + ' that the school has shared with you.</p>' + (l.length ? l.map(function (n) { return '<div class="nrow"><span class="ni ' + (n.good ? 'g' : 'r') + '">' + P.ic(n.good ? 'trophy' : 'shield', 18) + '</span><div><b>' + esc(n.kindName) + '</b> <span class="muted small">' + esc(P.d ? P.d(n.date) : n.date) + '</span><div>' + esc(n.note) + '</div>' + (n.action ? '<div class="muted small">Action: ' + esc(n.action) + '</div>' : '') + '</div></div>'; }).join('') : '<p class="muted">No notes. 🙂</p>');
    }).catch(function (r) { mb.textContent = (r && r.error) || 'Could not load.'; });
    if (sub === 'bus') call('app.transport', { studentId: k.id }).then(function (b) {
      mb.className = ''; mb.innerHTML = '<h2>Bus</h2>' + (b.onBus && b.today && b.today.length ? '<div class="note" style="margin-bottom:10px"><b>Today</b><br>' + b.today.map(function (e) { return '🚌 ' + esc(e.label) + ' · ' + new Date(e.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + (e.note ? ' — ' + esc(e.note) : ''); }).join('<br>') + '</div>' : '') + (!b.onBus ? '<p class="muted">' + esc(k.name) + ' does not use the school bus.</p>' : '<table class="t"><tr><th>Bus</th><td><b>' + esc(b.vehicle) + '</b> ' + esc(b.name || '') + '</td></tr><tr><th>Stop</th><td>' + esc(b.stop) + '</td></tr><tr><th>Pick-up</th><td>' + esc(b.pickup || '—') + '</td></tr><tr><th>Drop</th><td>' + esc(b.drop || '—') + '</td></tr><tr><th>Driver</th><td>' + esc(b.driver || '') + (b.driverMobile ? ' <a class="btn small" href="tel:' + esc(b.driverMobile) + '">Call</a>' : '') + '</td></tr><tr><th>Attendant</th><td>' + esc(b.attendant || '') + (b.attendantMobile ? ' <a class="btn small" href="tel:' + esc(b.attendantMobile) + '">Call</a>' : '') + '</td></tr></table>');
    }).catch(function (r) { fail(mb, r); });
    if (sub === 'photos') call('app.albums', { studentId: k.id }).then(function (l) {
      mb.className = ''; mb.innerHTML = '<h2>Event photos</h2>' + (l.map(function (a) { return '<div style="margin:12px 0"><div class="row sp"><b>' + esc(a.title) + '</b><span class="muted small">' + P.d(a.date) + ' · ' + a.photos.length + (a.photos.length === 1 ? ' photo' : ' photos') + '</span></div><div class="pgal">' + a.photos.map(function (id) { return '<img alt="" data-ph="' + id + '">'; }).join('') + '</div></div>'; }).join('') || '<p class="muted">No photos shared yet.</p>') + '<p class="muted small">Tap a photo to see it big and save it. Photos stay for this session.</p>';
      var q = $$('[data-ph]', mb), load = function (i) { if (i >= q.length) return; var img = q[i]; call('albums.photo', { photoId: img.getAttribute('data-ph') }).then(function (f) { img.src = 'data:' + f.mime + ';base64,' + f.data; img.onclick = function () { var o = document.createElement('div'); o.className = 'lbox'; o.innerHTML = '<img src="' + img.src + '"><a class="btn" download="ccds-photo.jpg" href="' + img.src + '">Save photo</a><button class="btn">Close</button>'; document.body.appendChild(o); o.querySelector('button').onclick = function () { o.remove(); }; }; load(i + 1); }).catch(function () { load(i + 1); }); };
      load(0);
    }).catch(function (r) { fail(mb, r); });
    if (sub === 'online') call('app.online', { studentId: k.id }).then(function (l) { mb.className = ''; mb.innerHTML = '<h2>Online classes</h2>' + (l.map(onlineRow).join('') || '<p class="muted">No online class in the last few days.</p>') + '<p class="muted small">Tap “Join” at class time — it opens Google Meet or Zoom and marks your child present.</p>'; wireJoin(mb, k); }).catch(function (r) { fail(mb, r); });
    if (sub === 'lib') call('app.library', { studentId: k.id }).then(function (l) {
      mb.className = ''; mb.innerHTML = '<h2>Library books</h2>' + (l.books.map(function (b) { return '<div class="item"><span><b>' + esc(b.title) + '</b><br><span class="muted small">Acc. ' + esc(b.accNo) + ' · taken ' + P.d(b.issuedOn) + '</span></span><span class="amt">' + (b.overdue ? '<span class="pill r">return now</span>' : 'by ' + P.d(b.dueOn)) + '</span></div>'; }).join('') || '<p class="muted">No library book at home.</p>');
    }).catch(function (r) { fail(mb, r); });
    if (sub === 'req') call('app.requests', { studentId: k.id }).then(function (l) {
      mb.className = '';
      mb.innerHTML = '<h2>Write to School</h2><p class="muted small">Fees, bus, certificates, studies or anything else. It goes straight to the right person; if not answered in 2 days it goes to the VP / Principal.</p><label>About<select id="rk"><option>Fees</option><option>Transport</option><option>Academics</option><option>Certificate</option><option>Admission</option><option>Other</option></select></label><label>Short title<input id="rsj" maxlength="100"></label><label>Message<textarea id="rm" rows="4" maxlength="1500"></textarea></label><button class="btn primary block" id="rg">Send to the school</button>' +
        l.map(function (r) { return '<div class="card" style="box-shadow:none;border:1px solid #eee5df"><div class="row sp"><b>' + esc(r.no) + ' · ' + esc(r.subject) + '</b><span class="pill ' + (r.status === 'closed' ? 'g' : r.status === 'answered' ? 'b' : 'y') + '">' + esc({ open: 'Waiting', answered: 'Answered', closed: 'Closed' }[r.status] || r.status) + '</span></div><div class="muted small">' + esc(r.kind) + ' · with ' + esc(r.with || '') + '</div>' + (r.messages || []).map(function (m) { return '<div class="bub ' + (m.from === 'parent' ? 'me' : 'them') + '">' + esc(m.text) + '<div class="muted small">' + (m.from === 'parent' ? 'You' : esc(m.byName || 'School')) + ' · ' + P.d(m.at) + '</div></div>'; }).join('') +
          (r.status === 'closed' && !r.rating ? '<div class="row">How was the reply? ' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="btn small" data-rate="' + r.id + '" data-v="' + n + '">' + n + '★</button>'; }).join('') + '</div>' : r.rating ? '<div class="small">You rated ' + r.rating + '★</div>' : '') + '</div>'; }).join('');
      $('#rg').onclick = function () { var b = this; if (!$('#rm').value.trim()) return; P.busy(b, true); call('requests.raise', { studentId: k.id, kind: $('#rk').value, subject: $('#rsj').value || $('#rk').value, message: $('#rm').value }).then(function () { toast('Sent to the school'); more(v); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      $$('[data-rate]', mb).forEach(function (b) { b.onclick = function () { call('requests.rate', { id: b.getAttribute('data-rate'), rating: Number(b.getAttribute('data-v')) }).then(function () { toast('Thank you'); more(v); }).catch(function (r) { toast(r.error); }); }; });
    }).catch(function (r) { fail(mb, r); });
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('/parent/sw.js', { scope: '/parent/' }); } catch (e) {} }
  start();
})();
