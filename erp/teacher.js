/* CCDS Teacher App (approved design "Teacher app home"): Today · Attendance · Homework & LMS · Marks · Me.
   Same school logins as the ERP; teachers see only their own classes and subjects and no fee information. */
(function () {
  'use strict';
  var P = window.PUB, $ = P.$, $$ = P.$$, esc = P.esc, app = $('#app');
  var S = { token: '', user: null, tab: 'today', classes: [] };
  try { S.token = localStorage.getItem('ccdsTeacherToken') || ''; } catch (e) {}
  function keep(t) { S.token = t || ''; try { if (t) localStorage.setItem('ccdsTeacherToken', t); else localStorage.removeItem('ccdsTeacherToken'); } catch (e) {} }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2600); }
  function call(a, d) { return P.call(a, d, S.token).catch(function (r) { if (r.code === 'no_session') signOut(); throw r; }); }
  function fail(el, r) { el.innerHTML = '<div class="pmsg bad">' + esc(r.error || 'Something went wrong.') + '</div>'; }
  function md(t) { return P.md(t); }
  function signOut() { var t = S.token; if (t) P.pushOff(function (a, d) { return P.call(a, d, t); }).then(function () { P.call('auth.logout', {}, t).catch(function () {}); }); keep(''); S.user = null; login(); }

  function login(msg) {
    var inApp = false; try { inApp = localStorage.getItem('ccdsApp') === '1'; } catch (e) {}
    if (inApp) { location.replace('/app/' + (msg ? '?m=' + encodeURIComponent(msg) : '')); return; }
    document.body.classList.remove('pa');
    app.innerHTML = '<div class="wrap">' + P.head('Teacher app', 'Attendance, homework, marks and your timetable — on your phone.') +
      '<div class="card"><label>Username<input id="u" autocomplete="username"></label><label>Password<input id="p" type="password" autocomplete="current-password"></label><label class="row" style="display:flex;flex-wrap:nowrap;cursor:pointer;color:var(--ink);gap:10px;align-items:flex-start"><input type="checkbox" id="ag" style="width:22px;height:22px;margin:2px 0 0;flex:none"><span style="font-size:13px">I have read, understood and agree to the <a href="privacy.html" style="color:var(--red)">Privacy Policy</a> and compliance towards the DPDP Act, including the <a href="privacy.html#duties" style="color:var(--red)">duties of every ERP user</a>.</span></label><button class="btn primary block" id="go">Sign in</button><div id="m">' + (msg ? '<div class="pmsg">' + esc(msg) + '</div>' : '') + '</div></div>' + P.foot() + '</div>';
    var go = function () {
      var btn = $('#go'); P.busy(btn, true);
      P.call('auth.login', { username: $('#u').value.trim(), password: $('#p').value, agree: $('#ag').checked, client: 'teacher' }).then(function (r) {
        if (r.user.kind === 'pa') { P.call('auth.logout', {}, r.token).catch(function () {}); P.busy(btn, false); $('#m').innerHTML = '<div class="pmsg warn">This app is for staff. Parents please use the parent app.</div>'; return; }
        keep(r.token); S.user = r.user; start();
      }).catch(function (r) { P.busy(btn, false); fail($('#m'), r); });
    };
    $('#go').onclick = go; $('#p').onkeydown = function (e) { if (e.key === 'Enter' && !$('#go').disabled) go(); };
    P.signinHelp(app);
  }
  function changePw(forced) {
    document.body.classList.remove('pa');
    app.innerHTML = '<div class="wrap">' + P.head(forced ? 'Choose your own password' : 'Change password') + '<div class="card"><label>Present password<input id="o" type="password"></label><label>New password (at least 8 characters)<input id="n" type="password"></label><label>New password again<input id="n2" type="password"></label><button class="btn primary block" id="go">Save password</button><div id="m"></div>' + (forced ? '' : '<button class="btn block" id="bk">Back</button>') + '</div></div>';
    P.signinHelp(app);
    $('#go').onclick = function () { if ($('#n').value !== $('#n2').value) { $('#m').innerHTML = '<div class="pmsg bad">The two new passwords are not the same.</div>'; return; } var b = this; P.busy(b, true); P.call('auth.changePassword', { oldPassword: $('#o').value, newPassword: $('#n').value }, S.token).then(function () { toast('Password changed'); start(); }).catch(function (r) { P.busy(b, false); fail($('#m'), r); }); };
    if ($('#bk')) $('#bk').onclick = function () { shell(); };
  }
  function start() {
    if (!S.token) return login();
    call('auth.me', {}).then(function (u) {
      S.user = u; if (u.kind === 'pa') return signOut();
      if (u.mustChange) return changePw(true);
      return Promise.all([call('exams.mine', {}).catch(function () { return []; }), call('app.me', {}).catch(function () { return {}; })]).then(function (x) { S.classes = x[0]; S.F = x[1].features || {}; S.wishes = x[1].wishes || []; P.pushInit(call); P.webPushAuto(call); shell(); });
    }).catch(function (r) { if (r.code === 'must_change') return changePw(true); login(r.code === 'no_session' ? '' : r.error); });
  }
  var TABS = [['today', 'home', 'Today', ''], ['att', 'check', 'Attendance', 'attendance'], ['lms', 'book', 'Homework', 'study'], ['marks', 'pen', 'Marks', 'marks'], ['me', 'user', 'Me', '']];
  function on(f) { if (f === 'study') return on('homework') || on('syllabus'); return !S.F || S.F[f] !== false; }
  function shell() {
    document.body.classList.add('pa', 'v2'); document.body.classList.remove('more');
    var h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    var tabs = TABS.filter(function (t) { return !t[3] || on(t[3]); }); if (S.tab !== 'more' && !tabs.some(function (t) { return t[0] === S.tab; })) S.tab = 'today';
    var nm = String(S.user.name || '').trim();
    app.innerHTML = '<header class="top"><div class="row sp"><div class="row brand"><img class="lg" src="logo.png" alt=""><div><b>CCDS KHAGAUL</b><div class="sub">' + new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div></div></div><button class="bellb" id="allf" aria-label="All features">' + P.ic('grid', 21) + '</button></div>' +
      '<div class="who"><i class="av">' + esc(nm.split(/\s+/).map(function (x) { return x[0] || ''; }).join('').slice(0, 2).toUpperCase()) + '</i><div><div class="sub">' + hi + ',</div><div class="hi">' + esc(nm.split(' ')[0] || 'Teacher') + '</div><div class="sub">' + esc(S.user.role || '') + '</div></div></div></header>' +
      '<div class="wrap pull" id="v"></div><nav class="nav" style="--n:' + tabs.length + '">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + P.ic(t[1], 22) + '<span>' + t[2] + '</span></button>'; }).join('') + '</nav>';
    $$('.nav [data-t]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); S.sub = null; shell(); window.scrollTo(0, 0); }; });
    $('#allf').onclick = function () { S.tab = 'more'; shell(); };
    ({ today: today, att: att, lms: lms, marks: marks, me: me, more: more })[S.tab]($('#v'));
  }

  /* ---------- more: every other school screen this teacher may use (lesson plans, co-scholastic, remarks, question bank,
     online tests, timetable, student life, library, stock …) — the ERP screens in a phone layout, signed in with this app's login. */
  function more() {
    document.body.classList.add('more');
    var f = document.createElement('iframe'); f.className = 'morefr'; f.title = 'All features';
    f.src = '/erp/index.html?embed=teacher#/' + (S.moreRoute || 'menu'); S.moreRoute = null;
    app.appendChild(f);
  }
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.ccds === 'signin') signOut(); });

  /* ---------- today ---------- */
  /* Online classes (Google Meet / Zoom): put my period online, open it, mark who joined. */
  function online(v) {
    var d = P.today();
    call('online.list', { date: d }).then(function (o) {
      var el = $('#oll', v); if (!el) return; el.className = '';
      el.innerHTML = o.classes.map(function (c) { return '<div style="padding:10px 0;border-bottom:1px solid #f1e9e3"><b>' + esc(c.start) + (c.end ? '–' + esc(c.end) : '') + ' · ' + esc(c.section.replace('STD. ', '')) + ' · ' + esc(c.subject) + '</b><div class="muted small">' + esc(c.platform) + ' · ' + c.joined + ' joined' + (c.status === 'held' ? ' · held ✓' : '') + '</div><div class="row" style="gap:8px;margin-top:6px"><a class="btn small" target="_blank" rel="noopener" href="' + esc(c.url) + '">Open</a><button class="btn small" data-oa="' + c.id + '">Who joined</button></div></div>'; }).join('') || '<p class="muted small">No online class today.</p>';
      $$('[data-oa]', v).forEach(function (b) { b.onclick = function () { olAtt(v, b.getAttribute('data-oa')); }; });
      $('#olp', v).onclick = function () {
        call('exams.mine', {}).then(function (cl) {
          var opts = []; cl.forEach(function (c) { c.subjects.forEach(function (s) { opts.push('<option value="' + c.sectionId + '|' + s.id + '">' + esc(c.name + ' · ' + s.name) + '</option>'); }); });
          $('#olf', v).innerHTML = '<div style="margin-top:10px"><label>Class & subject<select id="ocs">' + opts.join('') + '</select></label><div class="row" style="gap:8px"><label style="flex:1">Starts<input type="time" id="ost" value="10:00"></label><label style="flex:1">Ends<input type="time" id="oen" value="10:40"></label></div><label>Meet / Zoom link <span class="muted small">(only the first time — it is kept)</span><input id="olk" placeholder="https://meet.google.com/…"></label><button class="btn primary block" id="ogo">Put online & tell parents</button></div>';
          $('#ogo', v).onclick = function () { var b = this, k = $('#ocs', v).value.split('|'), url = $('#olk', v).value.trim(); P.busy(b, true);
            (url ? call('online.link', { sectionId: k[0], subjectId: k[1], url: url }) : Promise.resolve()).then(function () { return call('online.put', { date: d, sectionId: k[0], subjectId: k[1], start: $('#ost', v).value, end: $('#oen', v).value }); })
              .then(function () { toast('Put online — parents will see Join'); $('#olf', v).innerHTML = ''; online(v); }).catch(function (r) { P.busy(b, false); toast(r.code === 'no_link' ? 'Paste the Meet or Zoom link once.' : r.error); }); };
        });
      };
    }).catch(function () { var el = $('#oll', v); if (el) el.textContent = 'Not available.'; });
  }
  function olAtt(v, id) {
    call('online.attendance', { id: id }).then(function (a) {
      $('#olf', v).innerHTML = '<div style="margin-top:10px"><b>' + esc(a.class.section + ' · ' + a.class.subject) + '</b><div class="muted small">Ticked = joined from the parent app.</div>' + a.rows.map(function (r) { return '<label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" data-op="' + r.studentId + '" style="width:auto"' + (r.present ? ' checked' : '') + '>' + esc(r.rollNo + '. ' + r.name) + (r.joinedAt ? ' <span class="muted small">' + esc(String(r.joinedAt).slice(11, 16)) + '</span>' : '') + '</label>'; }).join('') + '<label>Recording link (optional)<input id="orc" value="' + esc(a.class.recording || '') + '"></label><button class="btn primary block" id="osv">Save</button></div>';
      $('#osv', v).onclick = function () { var b = this; P.busy(b, true); call('online.attendance', { id: id, save: true, present: $$('[data-op]', v).map(function (c) { return { studentId: c.getAttribute('data-op'), present: c.checked }; }), recording: $('#orc', v).value.trim() }).then(function () { toast('Saved'); $('#olf', v).innerHTML = ''; online(v); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
    });
  }
  function today(v) {
    var wish = (S.wishes || []).map(function (w) { return '<div class="wish' + (/nniversary/.test(w.kind) ? ' ann' : '') + '"><div class="conf" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="wem">' + ({ staff: '🎉', staffAnniversary: '💐', work: '🌟' }[w.kind] || '🎉') + '</div><div><div class="wt">' + ({ staff: 'Happy Birthday!', staffAnniversary: 'Happy Anniversary!', work: 'Congratulations!' }[w.kind] || 'Best wishes!') + '</div><div class="wx">' + esc(w.text) + '</div></div></div>'; }).join('');
    var QT = [['att', 'check', 'Attendance', 'attendance', 'g'], ['lms', 'book', 'Homework', 'homework', 'r'], ['x:plans', 'cal', 'Lesson plan', 'homework', 'p'], ['x:qbank', 'test', 'Question bank', 'homework', 't'], ['marks', 'pen', 'Marks', 'marks', 'b'], ['lms:syl', 'chart', 'Syllabus', 'syllabus', 'o'], ['me', 'leaf', 'Leave', 'leave', 'y'], ['x:tests', 'trophy', 'Online tests', 'homework', 'k']].filter(function (q) { return on(q[3]); });
    v.innerHTML = wish + (on('counters') ? '<div class="ctr" id="ctr"><div class="c1"><span>Attendance saved</span><b>…</b></div><div class="c2"><span>Homework posted</span><b>…</b></div><div class="c3"><span>Online classes</span><b>…</b></div><div class="c4"><span>New notices</span><b>…</b></div></div>' : '') +
      '<div class="card"><div class="row sp"><h2 class="h">' + P.ic('clock', 18) + ' Today’s periods</h2><span class="muted small" id="tot"></span></div><div id="pl" class="muted small">Loading…</div></div>' +
      (QT.length ? '<div class="qgrid">' + QT.map(function (q) { return '<button class="q ' + q[4] + '" data-go="' + q[0] + '"><span class="qi">' + P.ic(q[1], 24) + '</span>' + q[2] + '</button>'; }).join('') + '</div>' : '') +
      (on('online') ? '<div class="card"><div class="row sp"><h2 class="h">' + P.ic('video', 18) + ' Online classes</h2><button class="btn small" id="olp">+ Put online</button></div><div id="olf"></div><div id="oll" class="muted small" style="margin-top:6px">Loading…</div></div>' : '') +
      (on('homework') ? '<div class="card"><h2 class="h">' + P.ic('test', 18) + ' To check</h2><div id="tc" class="muted small">Loading…</div></div>' : '') + (on('notices') ? '<div class="card"><h2 class="h">' + P.ic('bell', 18) + ' Notices</h2><div id="nl" class="muted small">Loading…</div></div>' : '');
    $$('[data-go]', v).forEach(function (b) { b.onclick = function () { var g = b.getAttribute('data-go').split(':'); if (g[0] === 'x') { S.moreRoute = g[1]; S.backTab = 'today'; S.tab = 'more'; } else { S.tab = g[0]; S.sub = g[1] || null; } shell(); }; });
    if ($('#ctr', v)) call('teacher.today', {}).then(function (c) { var el = $('#ctr', v); if (!el) return; el.innerHTML = '<div class="c1" data-g="att"><span class="ci">' + P.ic('check', 20) + '</span><span>Attendance saved</span><b>' + (c.attendance.of ? c.attendance.saved + '<small>/' + c.attendance.of + '</small>' : '—') + '</b></div><div class="c2" data-g="lms"><span class="ci">' + P.ic('book', 20) + '</span><span>Homework posted</span><b>' + c.homework + '</b>' + (c.scheduled ? '<em>' + c.scheduled + ' scheduled</em>' : '') + '</div><div class="c3" data-g="online"><span class="ci">' + P.ic('video', 20) + '</span><span>Online classes</span><b>' + c.online + '</b></div><div class="c4" data-g="notices"><span class="ci">' + P.ic('bell', 20) + '</span><span>New notices</span><b>' + c.notices + '</b></div>';
      $$('[data-g]', el).forEach(function (b) { b.onclick = function () { var g = b.getAttribute('data-g'); if (g === 'online') { var o = $('#olf', v); if (o) o.scrollIntoView({ behavior: 'smooth' }); return; } if (g === 'notices') { var n = $('#nl', v); if (n) n.scrollIntoView({ behavior: 'smooth' }); return; } S.tab = g; shell(); }; }); }).catch(function () { var el = $('#ctr', v); if (el) el.remove(); });
    if (on('online')) online(v);
    call('tt.teacher', {}).then(function (t) {
      var now = new Date().getHours() * 60 + new Date().getMinutes(), list = [];
      (t.today || []).forEach(function (x, i) { if (x) list.push({ p: i + 1, text: esc(x.section || x.name || '') + ' · ' + esc(x.subject || ''), cls: '' }); });
      (t.substitutions || []).forEach(function (x) { list.push({ p: x.period, text: '<b>Substitution</b> · ' + esc(x.section) + ' (for ' + esc(x.forName) + ')', cls: 'sub' }); });
      list.sort(function (a, b) { return a.p - b.p; });
      $('#tot').textContent = list.length + ' period' + (list.length === 1 ? '' : 's');
      $('#pl').innerHTML = list.length ? list.map(function (x) { return '<div class="per ' + x.cls + '"><span class="no">' + x.p + '</span><span>' + x.text + (t.cfg && x.p === t.cfg.recessAfter ? '<br><span class="muted small">Recess after this period</span>' : '') + '</span></div>'; }).join('') : 'No periods today, or the timetable is not published yet.';
    }).catch(function () { $('#pl').textContent = 'Timetable not available.'; });
    if ($('#tc', v)) call('lms.classes', {}).then(function (cl) {
      return Promise.all(cl.reduce(function (a, c) { c.subjects.forEach(function (s) { a.push(call('lms.class', { sectionId: c.sectionId, subjectId: s.id }).then(function (d) { return { c: c, s: s, d: d }; }).catch(function () { return null; })); }); return a; }, []));
    }).then(function (x) {
      var rows = []; (x || []).forEach(function (y) { if (!y) return; var n = y.d.posts.reduce(function (a, p) { return a + (p.toCheck || 0); }, 0), dq = y.d.doubts.filter(function (q) { return q.status !== 'answered'; }).length; if (n || dq) rows.push('<div class="item" style="cursor:pointer" data-cl="' + y.c.sectionId + '|' + y.s.id + '"><span><b>' + esc(y.c.name) + ' · ' + esc(y.s.name) + '</b></span><span class="amt">' + (n ? '<span class="pill y">' + n + ' homework</span> ' : '') + (dq ? '<span class="pill r">' + dq + ' doubt' + (dq > 1 ? 's' : '') + '</span>' : '') + '</span></div>'); });
      $('#tc').innerHTML = rows.join('') || 'Nothing waiting. 👍';
      $$('[data-cl]', v).forEach(function (r) { r.onclick = function () { var k = r.getAttribute('data-cl').split('|'); S.lms = { sectionId: k[0], subjectId: k[1] }; S.tab = 'lms'; shell(); }; });
    }).catch(function () { $('#tc').textContent = ''; });
    if ($('#nl', v)) call('inbox.list', {}).then(function (l) { $('#nl').innerHTML = l.slice(0, 4).map(function (n) { return '<div class="item"><span><b>' + esc(n.title) + '</b><br><span class="muted small">' + esc(String(n.text || '').slice(0, 90)) + '</span></span><span class="amt muted small">' + P.d(n.at) + '</span></div>'; }).join('') || 'No notices.'; }).catch(function () { $('#nl').textContent = ''; });
  }

  /* ---------- attendance ---------- */
  function att(v) {
    var mine = S.classes.filter(function (c) { return c.classTeacher; });
    if (!mine.length) { v.innerHTML = '<div class="card muted">You are not a class teacher, so there is no attendance to mark. The office marks it for other classes.</div>'; return; }
    var cur = S.attSec || mine[0].sectionId, sec = mine.filter(function (c) { return c.sectionId === cur; })[0] || mine[0], date = S.attDate || P.today(), marks = {};
    v.innerHTML = '<div class="card"><div class="row"><select id="sc" style="flex:2">' + mine.map(function (c) { return '<option value="' + c.sectionId + '"' + (c.sectionId === sec.sectionId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select><input type="date" id="dt" value="' + date + '" max="' + P.today() + '" style="flex:1.3"></div><div id="ab" class="muted small" style="margin-top:8px">Loading…</div></div>';
    $('#sc').onchange = function () { S.attSec = this.value; att(v); }; $('#dt').onchange = function () { S.attDate = this.value; att(v); };
    call('attendance.sheet', { date: date, classId: sec.classId, sectionId: sec.sectionId }).then(function (d) {
      var ab = $('#ab'); ab.className = '';
      if (d.sunday || d.holiday) { ab.innerHTML = '<div class="pmsg">' + (d.sunday ? 'Sunday — no attendance.' : 'Holiday: ' + esc(d.holiday.title)) + '</div>'; return; }
      d.students.forEach(function (s) { if (s.status && s.status !== 'P') marks[s.id] = s.status; else if (s.leave) marks[s.id] = 'L'; });
      function draw() {
        var c = { P: 0, A: 0, L: 0, T: 0 }; d.students.forEach(function (s) { c[marks[s.id] || 'P']++; });
        ab.innerHTML = (d.saved ? '<div class="pmsg ok">Saved' + (d.markedBy ? ' by ' + esc(d.markedBy) : '') + '. You can change it today.</div>' : '<div class="pmsg">Everyone starts as present — tap only the absent, late or on-leave children.</div>') +
          '<div class="tiles" style="grid-template-columns:repeat(4,1fr)"><div class="tl"><b style="color:var(--green)">' + (c.P + c.T) + '</b>Present</div><div class="tl"><b style="color:var(--red)">' + c.A + '</b>Absent</div><div class="tl"><b style="color:var(--blue)">' + c.L + '</b>Leave</div><div class="tl"><b>' + c.T + '</b>Late</div></div>' +
          d.students.map(function (s) { var m = marks[s.id] || 'P'; return '<div class="stu"><span class="no" style="width:26px;color:#7a6e6b;font-weight:800">' + esc(s.rollNo) + '</span><span class="nm"><b>' + esc(s.name) + '</b>' + (s.leave ? '<small>Leave: ' + esc(s.leave.reason) + '</small>' : '') + '</span><span class="mk">' + ['P', 'A', 'L', 'T'].map(function (k) { return '<button class="' + k + (m === k ? ' on' : '') + '" data-s="' + s.id + '" data-m="' + k + '">' + (k === 'T' ? 'Lt' : k) + '</button>'; }).join('') + '</span></div>'; }).join('') +
          '<button class="btn primary block" id="sv">Save attendance</button>';
        $$('[data-s]', ab).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-s'), k = b.getAttribute('data-m'); if (k === 'P') delete marks[id]; else marks[id] = k; draw(); }; });
        $('#sv').onclick = function () { var b = this; P.busy(b, true); call('attendance.save', { date: date, classId: sec.classId, sectionId: sec.sectionId, marks: marks }).then(function (r) { toast('Saved — ' + r.present + ' present, ' + r.absent + ' absent'); d.saved = true; d.markedBy = S.user.name; draw(); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      }
      draw();
    }).catch(function (r) { fail($('#ab'), r); });
  }

  /* ---------- homework & LMS ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = rej; fr.onload = function () {
        if (!/^image\//.test(file.type)) { res({ name: file.name, mime: file.type, data: String(fr.result).split(',')[1] }); return; }
        var img = new Image(); img.onload = function () { var r = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res({ name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] }); }; img.onerror = rej; img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function openData(mime, b64) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); window.open(URL.createObjectURL(new Blob([a], { type: mime })), '_blank'); }
  function lms(v) {
    v.innerHTML = '<div class="card muted">Loading…</div>';
    call('lms.classes', {}).then(function (cl) {
      var opts = []; cl.forEach(function (c) { c.subjects.forEach(function (s) { opts.push({ k: c.sectionId + '|' + s.id, t: c.name + ' · ' + s.name, sectionId: c.sectionId, subjectId: s.id }); }); });
      if (!opts.length) { v.innerHTML = '<div class="card muted">No class or subject is given to you yet (Who teaches what).</div>'; return; }
      var cur = S.lms ? S.lms.sectionId + '|' + S.lms.subjectId : opts[0].k, o = opts.filter(function (x) { return x.k === cur; })[0] || opts[0]; S.lms = { sectionId: o.sectionId, subjectId: o.subjectId };
      var view = S.sub || (on('homework') ? 'posts' : 'syl');
      v.innerHTML = '<div class="card" style="padding:10px"><select id="cs" style="margin:0">' + opts.map(function (x) { return '<option value="' + x.k + '"' + (x.k === o.k ? ' selected' : '') + '>' + esc(x.t) + '</option>'; }).join('') + '</select><div class="seg" style="margin-top:8px"><button data-s="posts" class="' + (view === 'posts' ? 'on' : '') + '">Posts</button><button data-s="new" class="' + (view === 'new' ? 'on' : '') + '">+ New</button><button data-s="doubts" class="' + (view === 'doubts' ? 'on' : '') + '">Doubts</button>' + (on('homework') ? '<button data-x="plans">Lesson plan</button><button data-x="qbank">Questions</button>' : '') + (on('syllabus') ? '<button data-s="syl" class="' + (view === 'syl' ? 'on' : '') + '">Syllabus</button>' : '') + '</div></div><div id="lb"></div>';
      $('#cs').onchange = function () { var k = this.value.split('|'); S.lms = { sectionId: k[0], subjectId: k[1] }; lms(v); };
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { S.sub = b.getAttribute('data-s'); lms(v); }; });
      $$('[data-x]', v).forEach(function (b) { b.onclick = function () { S.moreRoute = b.getAttribute('data-x'); S.backTab = 'lms'; S.tab = 'more'; shell(); }; });
      var lb = $('#lb');
      if (view === 'new') return newPost(lb);
      if (view === 'syl') return tSyllabus(lb);
      call('lms.class', S.lms).then(function (d) {
        if (view === 'doubts') {
          lb.innerHTML = d.doubts.map(function (q) { return '<div class="card"><div class="row sp"><b>' + esc(q.student) + '</b><span class="pill ' + (q.status === 'answered' ? 'g' : 'y') + '">' + (q.status === 'answered' ? 'Answered' : 'Waiting') + '</span></div>' + q.thread.map(function (m) { return '<div class="bub ' + (m.from === 'parent' ? 'them' : 'me') + '">' + esc(m.text) + '<div class="muted small">' + P.d(m.at) + '</div></div>'; }).join('') + '<div class="row"><input data-a="' + q.id + '" placeholder="Answer…" style="flex:1;margin:0"><button class="btn small primary" data-as="' + q.id + '">Send</button></div></div>'; }).join('') || '<div class="card muted">No doubts yet.</div>';
          $$('[data-as]', lb).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-as'), t = $('[data-a="' + id + '"]', lb).value.trim(); if (!t) return; P.busy(b, true); call('lms.answer', { doubtId: id, text: t }).then(function () { toast('Answer sent'); lms(v); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; });
          return;
        }
        lb.innerHTML = d.posts.map(function (p) { return '<div class="card post ' + ({ homework: 'hw', notes: 'note', video: 'video', link: 'link' }[p.kind] || '') + '"><div class="row sp"><span class="pill">' + esc({ homework: 'Homework', notes: 'Notes', video: 'Video', link: 'Link' }[p.kind] || p.kind) + '</span><span class="muted small">' + (p.scheduled ? '<span class="pill y">⏰ ' + esc(new Date(p.postAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</span>' : P.d(p.at)) + '</span></div><h2 style="margin:8px 0 4px">' + esc(p.title) + '</h2>' + (p.studentIds && p.studentIds.length ? '<div class="muted small">For ' + p.studentIds.length + ' selected student' + (p.studentIds.length === 1 ? '' : 's') + '</div>' : '') + (p.dueDate ? '<div class="muted small">Due ' + P.d(p.dueDate) + '</div>' : '') + (p.kind === 'homework' ? '<div class="row sp" style="margin-top:8px"><span class="small">' + p.submitted + ' of ' + p.students + ' sent' + (p.toCheck ? ' · <b style="color:var(--red)">' + p.toCheck + ' to check</b>' : '') + '</span><button class="btn small" data-ck="' + p.id + '">Check</button></div>' : '') + '</div>'; }).join('') || '<div class="card muted">Nothing posted yet. Tap “+ New”.</div>';
        $$('[data-ck]', lb).forEach(function (b) { b.onclick = function () { check(lb, b.getAttribute('data-ck')); }; });
      }).catch(function (r) { fail(lb, r); });
    }).catch(function (r) { fail(v, r); });
  }
  /** Syllabus completion: tick each chapter Started / Done for this class and subject. */
  function tSyllabus(lb) {
    var sec = (S.classes || []).filter(function (c) { return c.sectionId === S.lms.sectionId; })[0] || {};
    lb.innerHTML = '<div class="card muted">Loading…</div>';
    call('lessons.syllabus', { classId: sec.classId, subjectId: S.lms.subjectId, sectionId: S.lms.sectionId }).then(function (d) {
      var pct = (d.sections[0] || {}).pct || 0;
      if (!d.chapters.length) {
        lb.innerHTML = '<div class="card"><h2 class="h">' + P.ic('chart', 18) + ' Syllabus</h2><p class="muted small">No chapters added for this class and subject yet. Type one chapter per line (you can add “| 8 T1” after a name for 8 periods in Term 1).</p><textarea id="stx" rows="8" placeholder="1. Nouns\n2. Pronouns | 6 T1\n3. Verbs"></textarea><button class="btn primary block" id="ssv" style="margin-top:10px">Save chapters</button></div>';
        $('#ssv', lb).onclick = function () { var b = this; if (!$('#stx', lb).value.trim()) return; P.busy(b, true); call('lessons.saveSyllabus', { classId: sec.classId, subjectId: S.lms.subjectId, text: $('#stx', lb).value }).then(function () { toast('Chapters saved'); tSyllabus(lb); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
        return;
      }
      var done = d.chapters.filter(function (c) { return c.status[S.lms.sectionId] === 'done'; }).length;
      lb.innerHTML = '<div class="card"><div class="row sp"><h2 class="h" style="margin:0">' + P.ic('chart', 18) + ' Syllabus</h2><b style="font:900 22px Montserrat,sans-serif;color:#1d8a4a" id="spc">' + pct + '%</b></div><div class="bar" style="height:9px"><i id="sbar" style="width:' + pct + '%;background:linear-gradient(90deg,#1d8a4a,#38b26a)"></i></div><div class="muted small" style="margin-top:6px" id="sdn">' + done + ' of ' + d.chapters.length + ' chapters done · parents see this in their app</div></div>' +
        '<div class="card">' + d.chapters.map(function (c) { var st = c.status[S.lms.sectionId] || ''; return '<div class="tch"><span class="chn" style="flex:none;width:30px;height:30px;border-radius:9px;background:#f4eee9;display:flex;align-items:center;justify-content:center;font:800 12px Montserrat">' + c.no + '</span><b style="flex:1;font-size:14px">' + esc(c.name) + (c.term ? ' <span class="muted small">' + esc(c.term) + '</span>' : '') + '</b><span class="tb" data-ch="' + c.id + '"><button class="s' + (st === 'started' ? ' on' : '') + '" data-v="started">Started</button><button class="d' + (st === 'done' ? ' on' : '') + '" data-v="done">Done</button></span></div>'; }).join('') + '</div>';
      $$('[data-ch]', lb).forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () {
        var v2 = b.classList.contains('on') ? '' : b.getAttribute('data-v');
        call('lessons.setChapter', { sectionId: S.lms.sectionId, chapterId: g.getAttribute('data-ch'), status: v2 }).then(function (r) {
          $$('button', g).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === v2); });
          $('#spc', lb).textContent = r.pct + '%'; $('#sbar', lb).style.width = r.pct + '%';
          var dn = $$('.tch .d.on', lb).length; $('#sdn', lb).textContent = dn + ' of ' + d.chapters.length + ' chapters done · parents see this in their app';
          toast(v2 === 'done' ? 'Marked done ✓' : v2 === 'started' ? 'Marked started' : 'Cleared');
        }).catch(function (r) { toast(r.error); });
      }; }); });
    }).catch(function (r) { fail(lb, r); });
  }
  function newPost(lb) {
    var files = [], tomorrow = new Date(Date.now() + 86400000 + 330 * 60000).toISOString().slice(0, 10);
    var now = new Date(Date.now() + 330 * 60000), later = new Date(now.getTime() + 3600000).toISOString().slice(0, 13) + ':00';
    lb.innerHTML = '<div class="card"><label>What<select id="kd"><option value="homework">Homework</option><option value="notes">Notes (photo / PDF)</option><option value="video">Video (YouTube / Drive)</option><option value="link">Link</option></select></label><label>Title<input id="tt" maxlength="150"></label>' +
      '<label>Details</label><div class="rt"><div class="rtb"><button type="button" data-w="**" title="Bold"><b>B</b></button><button type="button" data-w="*" title="Italic"><i>I</i></button><button type="button" data-w="__" title="Underline"><u>U</u></button><button type="button" data-l="- " title="Bullet list">• List</button><button type="button" data-l="1. " title="Numbered list">1. List</button><button type="button" id="pv" style="margin-left:auto">Preview</button></div><textarea id="bd" rows="5" maxlength="4000" placeholder="Write the details…"></textarea><div id="pvb" class="pmsg" hidden></div></div>' +
      '<div id="hw"><div class="row"><label style="flex:1">Due date<input type="date" id="dd" value="' + tomorrow + '"></label><label style="flex:1">Marks (optional)<input id="mm" inputmode="decimal"></label></div></div><div id="ul"><label>Link<input id="ur" placeholder="https://"></label></div><label>Photos / PDF (up to 5)<input type="file" id="fl" accept="image/*,application/pdf" multiple></label><div class="muted small" id="fc"></div>' +
      (on('selected') ? '<label>For</label><div class="seg"><button type="button" data-for="all" class="on">All students</button><button type="button" data-for="sel">Selected students</button></div><div id="sel" hidden><div class="row sp small" style="margin:8px 0 4px"><span id="seln">0 picked</span><span><a href="#" id="sall">All</a> · <a href="#" id="snone">None</a></span></div><div id="sl" class="selst muted small">Loading…</div></div>' : '') +
      (on('schedule') ? '<label>When</label><div class="seg"><button type="button" data-when="now" class="on">Post now</button><button type="button" data-when="later">Schedule</button></div><div id="whn" hidden><label>Post on<input type="datetime-local" id="pa" value="' + later + '" min="' + now.toISOString().slice(0, 16) + '"></label></div>' : '') +
      '<button class="btn primary block" id="go" style="margin-top:12px">Post to the class</button><p class="muted small">Parents get “New homework / notes” in the app (at the scheduled time, if scheduled).</p></div>';
    var kd = $('#kd'); function sw() { $('#hw').hidden = kd.value !== 'homework'; $('#ul').hidden = ['video', 'link'].indexOf(kd.value) < 0; } kd.onchange = sw; sw();
    var bd = $('#bd');
    $$('[data-w]', lb).forEach(function (b) { b.onclick = function () { var w = b.getAttribute('data-w'), s0 = bd.selectionStart, e0 = bd.selectionEnd, t = bd.value, mid = t.slice(s0, e0) || 'text'; bd.value = t.slice(0, s0) + w + mid + w + t.slice(e0); bd.focus(); bd.setSelectionRange(s0 + w.length, s0 + w.length + mid.length); }; });
    $$('[data-l]', lb).forEach(function (b) { b.onclick = function () { var pre = b.getAttribute('data-l'), s0 = bd.selectionStart, e0 = bd.selectionEnd, t = bd.value, ls = t.lastIndexOf('\n', s0 - 1) + 1, chunk = t.slice(ls, e0) || ''; var n = 0, rep = chunk.split('\n').map(function (x) { n++; return (pre === '1. ' ? n + '. ' : '- ') + x.replace(/^\s*([-•]|\d+[.)])\s+/, ''); }).join('\n'); bd.value = t.slice(0, ls) + rep + t.slice(e0); bd.focus(); }; });
    $('#pv').onclick = function () { var pb = $('#pvb'); pb.hidden = !pb.hidden; pb.innerHTML = P.md(bd.value) || '<span class="muted">Nothing typed yet.</span>'; };
    var forSel = false, when = 'now', picked = {};
    function cnt() { $('#seln').textContent = Object.keys(picked).length + ' picked'; }
    $$('[data-for]', lb).forEach(function (b) { b.onclick = function () { forSel = b.getAttribute('data-for') === 'sel'; $$('[data-for]', lb).forEach(function (x) { x.className = x === b ? 'on' : ''; }); $('#sel').hidden = !forSel; }; });
    $$('[data-when]', lb).forEach(function (b) { b.onclick = function () { when = b.getAttribute('data-when'); $$('[data-when]', lb).forEach(function (x) { x.className = x === b ? 'on' : ''; }); $('#whn').hidden = when !== 'later'; $('#go').textContent = when === 'later' ? 'Schedule post' : 'Post to the class'; }; });
    (on('selected') ? call('lms.class', S.lms) : Promise.reject()).then(function (d) { var sl = $('#sl'); if (!sl) return; sl.className = 'selst'; sl.innerHTML = (d.students || []).map(function (s) { return '<label class="sk"><input type="checkbox" value="' + s.id + '"><span>' + (s.rollNo ? '<b>' + esc(s.rollNo) + '</b> ' : '') + esc(s.name) + '</span></label>'; }).join('') || '<span class="muted">No students in this section.</span>';
      $$('input[type=checkbox]', sl).forEach(function (c) { c.onchange = function () { if (c.checked) picked[c.value] = 1; else delete picked[c.value]; cnt(); }; });
      $('#sall').onclick = function (e) { e.preventDefault(); $$('input[type=checkbox]', sl).forEach(function (c) { c.checked = true; picked[c.value] = 1; }); cnt(); };
      $('#snone').onclick = function (e) { e.preventDefault(); $$('input[type=checkbox]', sl).forEach(function (c) { c.checked = false; }); picked = {}; cnt(); };
    }).catch(function () {});
    $('#fl').onchange = function () { Array.prototype.slice.call(this.files).slice(0, 5 - files.length).forEach(function (f) { shrink(f).then(function (x) { files.push(x); $('#fc').textContent = files.length + ' file(s) ready'; }); }); this.value = ''; };
    $('#go').onclick = function () {
      var b = this, ids = Object.keys(picked);
      if (forSel && !ids.length) { toast('Pick at least one student'); return; }
      if (when === 'later' && !$('#pa').value) { toast('Pick the date and time'); return; }
      P.busy(b, true);
      call('lms.post', Object.assign({ kind: kd.value, title: $('#tt').value, body: bd.value, dueDate: kd.value === 'homework' ? $('#dd').value : '', maxMarks: $('#mm').value, url: $('#ur').value, files: files, studentIds: forSel ? ids : [], postAt: when === 'later' ? $('#pa').value : '' }, S.lms)).then(function () { toast(when === 'later' ? 'Scheduled' : 'Posted'); S.sub = 'posts'; shell(); }).catch(function (r) { P.busy(b, false); toast(r.error); });
    };
  }
  function check(lb, postId) {
    lb.innerHTML = '<div class="card muted">Loading…</div>';
    call('lms.submissions', { postId: postId }).then(function (d) {
      var p = d.post;
      lb.innerHTML = '<div class="card"><button class="btn small" id="bk">← Posts</button><h2 style="margin-top:10px">' + esc(p.title) + '</h2><div class="muted small">' + (p.maxMarks ? 'Out of ' + esc(p.maxMarks) + ' · ' : '') + 'Due ' + P.d(p.dueDate) + '</div></div>' +
        d.rows.map(function (r) { var x = r.submission; return '<div class="card"><div class="row sp"><b>' + esc(r.rollNo) + '. ' + esc(r.name) + '</b>' + (!x ? '<span class="pill">Not sent</span>' : '<span class="pill ' + (x.status === 'checked' ? 'g' : x.status === 'redo' ? 'r' : 'y') + '">' + esc({ submitted: 'To check', checked: 'Checked', redo: 'Redo' }[x.status] || x.status) + (x.late ? ' · late' : '') + '</span>') + '</div>' +
          (x ? (x.text ? '<div class="pmsg">' + md(x.text) + '</div>' : '') + (x.files.length ? '<div class="row" style="margin-top:6px">' + x.files.map(function (f) { return '<button class="btn small" data-f="' + esc(f.id) + '">📷 ' + esc(f.name || 'photo') + '</button>'; }).join('') + '</div>' : '') +
            '<div class="row" style="margin-top:8px"><input data-m="' + x.id + '" value="' + esc(x.marks == null ? '' : x.marks) + '" placeholder="Marks" inputmode="decimal" style="width:80px;margin:0"><input data-r="' + x.id + '" value="' + esc(x.remark || '') + '" placeholder="Remark" style="flex:1;margin:0"></div><div class="row" style="margin-top:6px"><button class="btn small green" data-ok="' + x.id + '">✓ Checked</button><button class="btn small" data-redo="' + x.id + '">Redo</button></div>' : '') + '</div>'; }).join('');
      $('#bk').onclick = function () { lms($('#v')); };
      $$('[data-f]', lb).forEach(function (b) { b.onclick = function () { P.busy(b, true); call('lms.file', { fileId: b.getAttribute('data-f') }).then(function (f) { P.busy(b, false); openData(f.mime, f.data); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; });
      function mark(id, st, b) { P.busy(b, true); call('lms.check', { submissionId: id, status: st, marks: $('[data-m="' + id + '"]', lb).value, remark: $('[data-r="' + id + '"]', lb).value }).then(function () { toast(st === 'redo' ? 'Sent back to redo' : 'Checked'); check(lb, postId); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }
      $$('[data-ok]', lb).forEach(function (b) { b.onclick = function () { mark(b.getAttribute('data-ok'), 'checked', b); }; });
      $$('[data-redo]', lb).forEach(function (b) { b.onclick = function () { mark(b.getAttribute('data-redo'), 'redo', b); }; });
    }).catch(function (r) { fail(lb, r); });
  }

  /* ---------- marks (one subject, the whole term, on the phone) ---------- */
  function marks(v) {
    var mode = S.mkMode || 'tests';
    var sw = '<div class="seg" style="margin-bottom:10px"><button data-mm="tests" class="' + (mode === 'tests' ? 'on' : '') + '">Class tests</button><button data-mm="exam" class="' + (mode === 'exam' ? 'on' : '') + '">Term marks</button></div>';
    var wire = function () { $$('[data-mm]', v).forEach(function (b) { b.onclick = function () { S.mkMode = b.getAttribute('data-mm'); S.ct = null; marks(v); }; }); };
    if (mode === 'tests') { v.innerHTML = sw + '<div id="ctb"></div>'; wire(); return ctests($('#ctb', v)); }
    setTimeout(function () { var c = v.firstElementChild; if (c && !v.querySelector('[data-mm]')) { var d = document.createElement('div'); d.innerHTML = sw; v.insertBefore(d.firstChild, c); wire(); } }, 0);
    var opts = []; S.classes.forEach(function (c) { c.subjects.forEach(function (s) { opts.push({ k: c.sectionId + '|' + s.id, t: c.name + ' · ' + s.name, sectionId: c.sectionId, subjectId: s.id }); }); });
    if (!opts.length) { v.innerHTML = '<div class="card muted">No subject is given to you yet.</div>'; return; }
    var M = S.mk = S.mk || { k: opts[0].k, term: 'T1' }, o = opts.filter(function (x) { return x.k === M.k; })[0] || opts[0];
    v.innerHTML = '<div class="card" style="padding:10px"><select id="cs" style="margin:0">' + opts.map(function (x) { return '<option value="' + x.k + '"' + (x.k === o.k ? ' selected' : '') + '>' + esc(x.t) + '</option>'; }).join('') + '</select><div class="seg" style="margin-top:8px"><button data-tm="T1" class="' + (M.term === 'T1' ? 'on' : '') + '">Term 1</button><button data-tm="T2" class="' + (M.term === 'T2' ? 'on' : '') + '">Term 2</button></div></div><div class="card" id="mb"><span class="muted">Loading…</span></div>';
    $('#cs').onchange = function () { M.k = this.value; marks(v); };
    $$('[data-tm]', v).forEach(function (b) { b.onclick = function () { M.term = b.getAttribute('data-tm'); marks(v); }; });
    call('exams.marks', { sectionId: o.sectionId, subjectId: o.subjectId, term: M.term }).then(function (d) {
      var lock = d.locked && !d.canUnlock, pend = {}, tm, mb = $('#mb');
      mb.innerHTML = '<div class="row sp"><b>' + esc(d.subject || '') + ' · ' + esc(d.termName || '') + '</b>' + (d.locked ? '<span class="pill">Locked</span>' : '<span class="muted small" id="sv">' + d.filled + ' of ' + d.cells + ' filled</span>') + '</div><p class="muted small">A = absent · M = medical · X = not applicable · half marks allowed. Saves by itself.</p>' +
        '<div style="overflow-x:auto"><div class="mrow" style="--n:' + d.items.length + '"><span></span>' + d.items.map(function (i) { return '<span class="mhead">' + esc(i.name.replace('Notebook / Project', 'NB').replace('Subject Enrichment', 'SE')) + '<br>/' + i.max + '</span>'; }).join('') + '</div>' +
        d.rows.map(function (r) { return '<div class="mrow" style="--n:' + d.items.length + '" data-s="' + r.studentId + '"><span><b>' + esc(r.rollNo) + '.</b> ' + esc(r.name) + '</span>' + d.items.map(function (i) { return '<input data-k="' + i.key + '" data-max="' + i.max + '" value="' + esc(r.values[i.key]) + '" inputmode="decimal"' + (lock ? ' disabled' : '') + '>'; }).join('') + '</div>'; }).join('') + '</div>';
      function flush() { var cells = Object.keys(pend).map(function (k) { return pend[k]; }); pend = {}; if (!cells.length) return; $('#sv') && ($('#sv').textContent = 'Saving…'); call('exams.saveMarks', { sectionId: o.sectionId, subjectId: o.subjectId, term: M.term, cells: cells }).then(function () { $('#sv') && ($('#sv').textContent = 'Saved ✓'); }).catch(function (r) { toast(r.error); }); }
      $$('input[data-k]', mb).forEach(function (inp) {
        inp.oninput = function () { var val = inp.value.trim().toUpperCase(), n = Number(val), max = Number(inp.getAttribute('data-max')), bad = val !== '' && ['A', 'M', 'X'].indexOf(val) < 0 && (isNaN(n) || n < 0 || n > max || n * 2 !== Math.round(n * 2));
          inp.classList.toggle('bad', bad); inp.classList.toggle('low', !bad && val !== '' && !isNaN(n) && n < max * 0.33); if (bad) { toast('Marks above ' + max + ' are not allowed'); return; }
          pend[inp.closest('[data-s]').getAttribute('data-s') + inp.getAttribute('data-k')] = { studentId: inp.closest('[data-s]').getAttribute('data-s'), key: inp.getAttribute('data-k'), value: val }; clearTimeout(tm); tm = setTimeout(flush, 700); };
        inp.onblur = function () { clearTimeout(tm); flush(); };
      });
    }).catch(function (r) { fail($('#mb'), r); });
  }

  /* ---------- me: leave, payslips, password ---------- */
  /* ---------- class tests: create, enter marks, publish ---------- */
  function ctests(el) {
    if (S.ct) return ctOpen(el, S.ct);
    var opts = []; S.classes.forEach(function (c) { c.subjects.forEach(function (s) { opts.push({ k: c.sectionId + '|' + s.id, t: c.name + ' · ' + s.name }); }); });
    el.innerHTML = '<div class="card muted">Loading…</div>';
    call('ctests.list', {}).then(function (l) {
      el.innerHTML = '<button class="btn primary block" id="ctn">+ New test</button>' + (l.map(function (t) { return '<div class="card ctc" data-ct="' + t.id + '"><div class="row sp"><span class="pill">' + esc(t.kind) + '</span>' + (t.status === 'published' ? '<span class="pill g">Published</span>' : '<span class="pill y">Draft</span>') + '</div><h2 style="margin:8px 0 2px">' + esc(t.title) + '</h2><div class="muted small">' + esc(t.section) + ' · ' + esc(t.subject) + ' · ' + P.d(t.date) + ' · out of ' + t.maxMarks + '</div><div class="small" style="margin-top:6px">' + t.entered + ' marks entered' + (t.highest != null ? ' · highest ' + t.highest + ' · average ' + t.average : '') + '</div></div>'; }).join('') || '<div class="card muted">No test yet. Tap “+ New test” after you take a test in class.</div>');
      $('#ctn', el).onclick = function () { ctForm(el, null, opts); };
      $$('[data-ct]', el).forEach(function (c) { c.onclick = function () { S.ct = c.getAttribute('data-ct'); ctests(el); }; });
    }).catch(function (r) { fail(el, r); });
  }
  function ctForm(el, t, opts) {
    var KINDS = ['Class test', 'Unit test', 'Surprise test', 'Weekly test', 'Board practice test', 'Pre-board', 'Oral / viva', 'Practical', 'Other'];
    el.innerHTML = '<div class="card"><button class="backb" id="bk">‹ Tests</button><h2 style="margin:10px 0 4px">' + (t ? 'Edit test' : 'New test') + '</h2>' + (t ? '' : '<label>Class · subject<select id="cs">' + opts.map(function (o) { return '<option value="' + o.k + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>') +
      '<label>Name of the test<input id="ttl" maxlength="120" placeholder="e.g. Chapter 3 test" value="' + esc(t ? t.title : '') + '"></label><div class="row"><label style="flex:1">Kind<select id="kd">' + KINDS.map(function (k) { return '<option' + (t && t.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label><label style="flex:1">Out of<input id="mx" inputmode="decimal" value="' + (t ? t.maxMarks : 20) + '"></label></div>' +
      '<label>Date<input type="date" id="dt" value="' + (t ? t.date : P.today()) + '"></label><button class="btn primary block" id="sv" style="margin-top:12px">' + (t ? 'Save' : 'Create and enter marks') + '</button></div>';
    $('#bk', el).onclick = function () { ctests(el); };
    $('#sv', el).onclick = function () { var b = this, k = t ? [t.sectionId, t.subjectId] : $('#cs', el).value.split('|'); P.busy(b, true);
      call('ctests.save', { id: t ? t.id : '', sectionId: k[0], subjectId: k[1], title: $('#ttl', el).value, kind: $('#kd', el).value, maxMarks: $('#mx', el).value, date: $('#dt', el).value }).then(function (r) { S.ct = r.test.id; ctests(el); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
  }
  function ctOpen(el, id) {
    el.innerHTML = '<div class="card muted">Loading…</div>';
    call('ctests.get', { id: id }).then(function (d) {
      var t = d.test, pend = {};
      el.innerHTML = '<div class="card"><div class="row sp"><button class="backb" id="bk">‹ Tests</button><button class="btn small" id="ed">Edit</button></div><h2 style="margin:10px 0 2px">' + esc(t.title) + '</h2><div class="muted small">' + esc(t.kind) + ' · ' + esc(t.section) + ' · ' + esc(t.subject) + ' · ' + P.d(t.date) + '</div>' +
        '<div class="row sp" style="margin-top:8px"><span class="small">Out of <b>' + t.maxMarks + '</b> · type AB for absent</span>' + (t.status === 'published' ? '<span class="pill g">Published</span>' : '<span class="pill y">Draft — parents cannot see yet</span>') + '</div>' + (t.editedAfter ? '<div class="pmsg warn small">Marks changed after publishing — parents see the new marks.</div>' : '') + '</div>' +
        '<div class="card" style="padding:8px 14px">' + d.rows.map(function (r) { return '<div class="ctr2"><span class="rn">' + esc(r.rollNo || '') + '</span><b>' + esc(r.name) + '</b><input data-sid="' + r.studentId + '" value="' + esc(r.marks) + '" inputmode="decimal" maxlength="5" placeholder="—"></div>'; }).join('') + '</div>' +
        '<div class="row" style="gap:8px"><button class="btn block" id="sm" style="flex:1">Save marks</button>' + (t.status === 'published' ? '<button class="btn block" id="up" style="flex:1">Unpublish</button>' : '<button class="btn primary block" id="pb" style="flex:1">Publish to parents</button>') + '</div><button class="btn block danger" id="del" style="margin-top:8px;background:none;color:#b3141b;border-color:#f3c6c8">Delete test</button>';
      $$('[data-sid]', el).forEach(function (i) { i.oninput = function () { pend[i.getAttribute('data-sid')] = i.value; }; });
      var save = function () { return Object.keys(pend).length ? call('ctests.marks', { id: id, marks: pend }).then(function () { pend = {}; }) : Promise.resolve(); };
      $('#bk', el).onclick = function () { save().then(function () { S.ct = null; ctests(el); }).catch(function (r) { toast(r.error); }); };
      $('#ed', el).onclick = function () { ctForm(el, t, []); };
      $('#sm', el).onclick = function () { var b = this; P.busy(b, true); save().then(function () { toast('Marks saved'); ctOpen(el, id); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      if ($('#pb', el)) $('#pb', el).onclick = function () { var b = this; if (!confirm('Publish the marks? Parents get a notification and see the marks in the app.')) return; P.busy(b, true); save().then(function () { return call('ctests.publish', { id: id }); }).then(function (r) { toast('Published — ' + r.notified + ' parent(s) told'); ctOpen(el, id); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      if ($('#up', el)) $('#up', el).onclick = function () { var b = this; P.busy(b, true); call('ctests.publish', { id: id, unpublish: true }).then(function () { toast('Hidden from parents'); ctOpen(el, id); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      $('#del', el).onclick = function () { if (!confirm('Delete this test? Parents will no longer see it.')) return; call('ctests.delete', { id: id }).then(function () { S.ct = null; toast('Deleted'); ctests(el); }).catch(function (r) { toast(r.error); }); };
    }).catch(function (r) { fail(el, r); });
  }
  function me(v) {
    v.innerHTML = '<div class="card muted">Loading…</div>';
    call('me.staff', {}).then(function (d) {
      if (!d.linked) { v.innerHTML = '<div class="card"><p class="muted">Your login is not linked to a staff record yet. Please ask the office.</p></div>' + tail(); wireTail(); return; }
      v.innerHTML = '<div class="card"><div class="row sp"><div><b style="font-size:17px">' + esc(d.name) + '</b><div class="muted small">' + esc(d.empId) + '</div></div><div style="text-align:center"><div class="big" style="font-size:24px">' + d.leaves.left + '</div><div class="muted small">leaves left of ' + d.leaves.perYear + '</div></div></div></div>' +
        '<div class="card"><h2>Ask the VP / Principal</h2><label>For<select id="rk"><option value="leave">Leave</option><option value="forgot">Forgot to scan</option><option value="late">Came late</option></select></label><div class="row"><label style="flex:1">From<input type="date" id="rf" value="' + P.today() + '"></label><label style="flex:1" id="rtw">To<input type="date" id="rt" value="' + P.today() + '"></label></div><label class="row" style="color:var(--ink);gap:8px" id="rhw"><input type="checkbox" id="rh" style="width:20px;height:20px;margin:0">Half day</label><label>Reason<input id="rr" maxlength="200"></label><button class="btn primary block" id="rg">Send request</button></div>' +
        '<div class="card"><h2>My requests</h2>' + (d.requests.slice(0, 8).map(function (r) { return '<div class="item"><span><b>' + esc({ leave: 'Leave', forgot: 'Forgot to scan', late: 'Came late' }[r.kind] || r.kind) + '</b> · ' + P.d(r.from) + (r.to && r.to !== r.from ? '–' + P.d(r.to) : '') + '<br><span class="muted small">' + esc(r.reason || '') + '</span></span><span class="amt"><span class="pill ' + (r.status === 'approved' ? 'g' : r.status === 'rejected' ? 'r' : 'y') + '">' + esc(r.status) + '</span></span></div>'; }).join('') || '<p class="muted small">None yet.</p>') + '</div>' +
        '<div class="card"><h2>Payslips</h2>' + (d.payslips.map(function (m) { return '<div class="item" style="cursor:pointer" data-ps="' + m + '"><b>' + new Date(m + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + '</b><span class="amt muted">›</span></div>'; }).join('') || '<p class="muted small">No payslip yet.</p>') + '</div>' + tail();
      var rk = $('#rk'); rk.onchange = function () { $('#rtw').hidden = rk.value !== 'leave'; $('#rhw').hidden = rk.value !== 'leave'; };
      $('#rg').onclick = function () { var b = this; P.busy(b, true); call('staff.request', { kind: rk.value, from: $('#rf').value, to: rk.value === 'leave' ? $('#rt').value : '', half: $('#rh').checked, reason: $('#rr').value }).then(function () { toast('Sent to the VP / Principal'); me(v); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
      $$('[data-ps]', v).forEach(function (r) { r.onclick = function () { slip(r.getAttribute('data-ps')); }; });
      wireTail();
    }).catch(function (r) { fail(v, r); });
    function tail() { return '<div id="wpbox"></div><div class="card"><div class="item" style="cursor:pointer" id="cp"><span style="font-size:20px">🔑</span><b>Change password</b><span class="amt muted">›</span></div><a class="item" href="privacy.html" style="color:inherit;text-decoration:none"><span style="font-size:20px">🛡️</span><b>Privacy Policy &amp; duties</b><span class="amt muted">›</span></a><div class="item" style="cursor:pointer" id="so"><span style="font-size:20px">↩</span><b>Sign out</b></div></div>'; }
    function wireTail() { P.webPushCard(call, $('#wpbox')); $('#cp').onclick = function () { changePw(false); }; $('#so').onclick = function () { if (confirm('Sign out?')) signOut(); }; }
  }
  function slip(month) {
    var v = $('#v'); v.innerHTML = '<div class="card muted">Loading…</div>';
    call('payroll.payslip', { month: month }).then(function (s) {
      var x = s.line, f = function (n) { n = Number(n) || 0; return n ? n.toLocaleString('en-IN') : '—'; };
      var rows = [['Basic', x.earn.basic, 'PF', x.pf], ['DA', x.earn.da, 'ESI', x.esi], ['HRA', x.earn.hra, 'TDS', x.tds], ['Transport', x.earn.ta, 'Advance', x.advance], ['Other', x.earn.other, 'Ward fee', x.wardFee], ['Arrears', x.arrears, 'Other', x.otherDed]];
      v.innerHTML = '<div class="card"><button class="btn small" id="bk">← Me</button><h2 style="margin-top:10px">Payslip — ' + new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + '</h2><div class="muted small">' + esc(s.staff.name) + ' · ' + esc(s.staff.empId) + ' · ' + x.workDays + ' of ' + x.days + ' days paid</div><table class="t" style="margin-top:8px"><tr><th>Earnings</th><th>₹</th><th>Deductions</th><th>₹</th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + f(r[1]) + '</td><td>' + r[2] + '</td><td>' + f(r[3]) + '</td></tr>'; }).join('') + '<tr><th>Gross</th><th>' + f(x.gross) + '</th><th>Total</th><th>' + f(x.gross - x.pay) + '</th></tr></table><div class="total"><span>NET PAY</span><b>' + P.rs(x.pay) + '</b></div></div>';
      $('#bk').onclick = function () { shell(); };
    }).catch(function (r) { fail(v, r); });
  }

  start();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && location.pathname.indexOf('/teacher/') === 0) { try { navigator.serviceWorker.register('/teacher/sw.js', { scope: '/teacher/' }); } catch (e) {} }
})();
