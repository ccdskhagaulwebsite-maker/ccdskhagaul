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
  function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function signOut() { if (S.token) P.call('auth.logout', {}, S.token).catch(function () {}); keep(''); S.user = null; login(); }

  function login(msg) {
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
      return call('exams.mine', {}).catch(function () { return []; }).then(function (m) { S.classes = m; shell(); });
    }).catch(function (r) { if (r.code === 'must_change') return changePw(true); login(r.code === 'no_session' ? '' : r.error); });
  }
  var TABS = [['today', '🏠', 'Today'], ['att', '✅', 'Attendance'], ['lms', '📚', 'Homework'], ['marks', '📝', 'Marks'], ['me', '👤', 'Me'], ['more', '☰', 'More']];
  function shell() {
    document.body.classList.add('pa'); document.body.classList.remove('more');
    var h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    app.innerHTML = '<div class="top"><div class="row sp"><div class="row"><img class="lg" src="logo.png" alt=""><div><b style="font:800 13px Montserrat,sans-serif">CCDS KHAGAUL</b><div class="sub">Teacher app</div></div></div><span class="sub">' + new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + '</span></div><div class="hi">' + hi + ', ' + esc(String(S.user.name || '').split(' ')[0]) + '</div><div class="sub">' + esc(S.user.role || '') + '</div></div>' +
      '<div class="wrap pull" id="v"></div><nav class="nav">' + TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"><span>' + t[1] + '</span>' + t[2] + '</button>'; }).join('') + '</nav>';
    $$('.nav [data-t]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); S.sub = null; shell(); window.scrollTo(0, 0); }; });
    ({ today: today, att: att, lms: lms, marks: marks, me: me, more: more })[S.tab]($('#v'));
  }

  /* ---------- more: every other school screen this teacher may use (lesson plans, co-scholastic, remarks, question bank,
     online tests, timetable, student life, library, stock …) — the ERP screens in a phone layout, signed in with this app's login. */
  function more() {
    document.body.classList.add('more');
    var f = document.createElement('iframe'); f.className = 'morefr'; f.title = 'All features';
    f.src = '/erp/index.html?embed=teacher#/menu';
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
    v.innerHTML = '<div class="card"><div class="row sp"><h2 style="margin:0">Today’s periods</h2><span class="muted small" id="tot"></span></div><div id="pl" class="muted small">Loading…</div></div>' +
      '<div class="tiles"><button class="tl" data-go="att"><b>✅</b>Attendance</button><button class="tl" data-go="lms"><b>📚</b>Homework</button><button class="tl" data-go="marks"><b>📝</b>Marks</button><button class="tl" data-go="me"><b>🌴</b>Leave</button></div>' +
      '<div class="card"><div class="row sp"><h2 style="margin:0">💻 Online classes</h2><button class="btn small" id="olp">+ Put online</button></div><div id="olf"></div><div id="oll" class="muted small" style="margin-top:6px">Loading…</div></div>' +
      '<div class="card"><h2>To check</h2><div id="tc" class="muted small">Loading…</div></div><div class="card"><div class="row sp"><h2 style="margin:0">Notices</h2></div><div id="nl" class="muted small">Loading…</div></div>';
    $$('[data-go]', v).forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-go'); shell(); }; });
    online(v);
    call('tt.teacher', {}).then(function (t) {
      var now = new Date().getHours() * 60 + new Date().getMinutes(), list = [];
      (t.today || []).forEach(function (x, i) { if (x) list.push({ p: i + 1, text: esc(x.section || x.name || '') + ' · ' + esc(x.subject || ''), cls: '' }); });
      (t.substitutions || []).forEach(function (x) { list.push({ p: x.period, text: '<b>Substitution</b> · ' + esc(x.section) + ' (for ' + esc(x.forName) + ')', cls: 'sub' }); });
      list.sort(function (a, b) { return a.p - b.p; });
      $('#tot').textContent = list.length + ' period' + (list.length === 1 ? '' : 's');
      $('#pl').innerHTML = list.length ? list.map(function (x) { return '<div class="per ' + x.cls + '"><span class="no">' + x.p + '</span><span>' + x.text + (t.cfg && x.p === t.cfg.recessAfter ? '<br><span class="muted small">Recess after this period</span>' : '') + '</span></div>'; }).join('') : 'No periods today, or the timetable is not published yet.';
    }).catch(function () { $('#pl').textContent = 'Timetable not available.'; });
    call('lms.classes', {}).then(function (cl) {
      return Promise.all(cl.reduce(function (a, c) { c.subjects.forEach(function (s) { a.push(call('lms.class', { sectionId: c.sectionId, subjectId: s.id }).then(function (d) { return { c: c, s: s, d: d }; }).catch(function () { return null; })); }); return a; }, []));
    }).then(function (x) {
      var rows = []; (x || []).forEach(function (y) { if (!y) return; var n = y.d.posts.reduce(function (a, p) { return a + (p.toCheck || 0); }, 0), dq = y.d.doubts.filter(function (q) { return q.status !== 'answered'; }).length; if (n || dq) rows.push('<div class="item" style="cursor:pointer" data-cl="' + y.c.sectionId + '|' + y.s.id + '"><span><b>' + esc(y.c.name) + ' · ' + esc(y.s.name) + '</b></span><span class="amt">' + (n ? '<span class="pill y">' + n + ' homework</span> ' : '') + (dq ? '<span class="pill r">' + dq + ' doubt' + (dq > 1 ? 's' : '') + '</span>' : '') + '</span></div>'); });
      $('#tc').innerHTML = rows.join('') || 'Nothing waiting. 👍';
      $$('[data-cl]', v).forEach(function (r) { r.onclick = function () { var k = r.getAttribute('data-cl').split('|'); S.lms = { sectionId: k[0], subjectId: k[1] }; S.tab = 'lms'; shell(); }; });
    }).catch(function () { $('#tc').textContent = ''; });
    call('inbox.list', {}).then(function (l) { $('#nl').innerHTML = l.slice(0, 4).map(function (n) { return '<div class="item"><span><b>' + esc(n.title) + '</b><br><span class="muted small">' + esc(String(n.text || '').slice(0, 90)) + '</span></span><span class="amt muted small">' + P.d(n.at) + '</span></div>'; }).join('') || 'No notices.'; }).catch(function () { $('#nl').textContent = ''; });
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
      var view = S.sub || 'posts';
      v.innerHTML = '<div class="card" style="padding:10px"><select id="cs" style="margin:0">' + opts.map(function (x) { return '<option value="' + x.k + '"' + (x.k === o.k ? ' selected' : '') + '>' + esc(x.t) + '</option>'; }).join('') + '</select><div class="seg" style="margin-top:8px"><button data-s="posts" class="' + (view === 'posts' ? 'on' : '') + '">Posts</button><button data-s="new" class="' + (view === 'new' ? 'on' : '') + '">+ New</button><button data-s="doubts" class="' + (view === 'doubts' ? 'on' : '') + '">Doubts</button></div></div><div id="lb"></div>';
      $('#cs').onchange = function () { var k = this.value.split('|'); S.lms = { sectionId: k[0], subjectId: k[1] }; lms(v); };
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { S.sub = b.getAttribute('data-s'); lms(v); }; });
      var lb = $('#lb');
      if (view === 'new') return newPost(lb);
      call('lms.class', S.lms).then(function (d) {
        if (view === 'doubts') {
          lb.innerHTML = d.doubts.map(function (q) { return '<div class="card"><div class="row sp"><b>' + esc(q.student) + '</b><span class="pill ' + (q.status === 'answered' ? 'g' : 'y') + '">' + (q.status === 'answered' ? 'Answered' : 'Waiting') + '</span></div>' + q.thread.map(function (m) { return '<div class="bub ' + (m.from === 'parent' ? 'them' : 'me') + '">' + esc(m.text) + '<div class="muted small">' + P.d(m.at) + '</div></div>'; }).join('') + '<div class="row"><input data-a="' + q.id + '" placeholder="Answer…" style="flex:1;margin:0"><button class="btn small primary" data-as="' + q.id + '">Send</button></div></div>'; }).join('') || '<div class="card muted">No doubts yet.</div>';
          $$('[data-as]', lb).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-as'), t = $('[data-a="' + id + '"]', lb).value.trim(); if (!t) return; P.busy(b, true); call('lms.answer', { doubtId: id, text: t }).then(function () { toast('Answer sent'); lms(v); }).catch(function (r) { P.busy(b, false); toast(r.error); }); }; });
          return;
        }
        lb.innerHTML = d.posts.map(function (p) { return '<div class="card post ' + ({ homework: 'hw', notes: 'note', video: 'video', link: 'link' }[p.kind] || '') + '"><div class="row sp"><span class="pill">' + esc({ homework: 'Homework', notes: 'Notes', video: 'Video', link: 'Link' }[p.kind] || p.kind) + '</span><span class="muted small">' + P.d(p.at) + '</span></div><h2 style="margin:8px 0 4px">' + esc(p.title) + '</h2>' + (p.dueDate ? '<div class="muted small">Due ' + P.d(p.dueDate) + '</div>' : '') + (p.kind === 'homework' ? '<div class="row sp" style="margin-top:8px"><span class="small">' + p.submitted + ' of ' + p.students + ' sent' + (p.toCheck ? ' · <b style="color:var(--red)">' + p.toCheck + ' to check</b>' : '') + '</span><button class="btn small" data-ck="' + p.id + '">Check</button></div>' : '') + '</div>'; }).join('') || '<div class="card muted">Nothing posted yet. Tap “+ New”.</div>';
        $$('[data-ck]', lb).forEach(function (b) { b.onclick = function () { check(lb, b.getAttribute('data-ck')); }; });
      }).catch(function (r) { fail(lb, r); });
    }).catch(function (r) { fail(v, r); });
  }
  function newPost(lb) {
    var files = [], tomorrow = new Date(Date.now() + 86400000 + 330 * 60000).toISOString().slice(0, 10);
    lb.innerHTML = '<div class="card"><label>What<select id="kd"><option value="homework">Homework</option><option value="notes">Notes (photo / PDF)</option><option value="video">Video (YouTube / Drive)</option><option value="link">Link</option></select></label><label>Title<input id="tt" maxlength="150"></label><label>Details<textarea id="bd" rows="4" maxlength="2000"></textarea></label><div id="hw"><div class="row"><label style="flex:1">Due date<input type="date" id="dd" value="' + tomorrow + '"></label><label style="flex:1">Marks (optional)<input id="mm" inputmode="decimal"></label></div></div><div id="ul"><label>Link<input id="ur" placeholder="https://"></label></div><label>Photos / PDF (up to 5)<input type="file" id="fl" accept="image/*,application/pdf" multiple></label><div class="muted small" id="fc"></div><button class="btn primary block" id="go">Post to the class</button><p class="muted small">Parents get “New homework / notes” in the app.</p></div>';
    var kd = $('#kd'); function sw() { $('#hw').hidden = kd.value !== 'homework'; $('#ul').hidden = ['video', 'link'].indexOf(kd.value) < 0; } kd.onchange = sw; sw();
    $('#fl').onchange = function () { Array.prototype.slice.call(this.files).slice(0, 5 - files.length).forEach(function (f) { shrink(f).then(function (x) { files.push(x); $('#fc').textContent = files.length + ' file(s) ready'; }); }); this.value = ''; };
    $('#go').onclick = function () { var b = this; P.busy(b, true); call('lms.post', Object.assign({ kind: kd.value, title: $('#tt').value, body: $('#bd').value, dueDate: kd.value === 'homework' ? $('#dd').value : '', maxMarks: $('#mm').value, url: $('#ur').value, files: files }, S.lms)).then(function () { toast('Posted'); S.sub = 'posts'; shell(); }).catch(function (r) { P.busy(b, false); toast(r.error); }); };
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
    function tail() { return '<div class="card"><div class="item" style="cursor:pointer" id="cp"><span style="font-size:20px">🔑</span><b>Change password</b><span class="amt muted">›</span></div><a class="item" href="privacy.html" style="color:inherit;text-decoration:none"><span style="font-size:20px">🛡️</span><b>Privacy Policy &amp; duties</b><span class="amt muted">›</span></a><div class="item" style="cursor:pointer" id="so"><span style="font-size:20px">↩</span><b>Sign out</b></div></div>'; }
    function wireTail() { $('#cp').onclick = function () { changePw(false); }; $('#so').onclick = function () { if (confirm('Sign out?')) signOut(); }; }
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
