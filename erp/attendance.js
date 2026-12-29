/* CCDS ERP — attendance (same screen for office and teachers) and school calendar holidays. */
(function () {
  'use strict';
  var E = window.ERP;
  if (!E) return;
  var S = E.S, api = E.api, esc = E.esc, $ = E.$, $$ = E.$$, can = E.can, toast = E.toast, busy = E.busy, VIEWS = E.VIEWS;
  function L() { return S.boot.lookups; }
  function opt(list, cur, blank) { return (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function sections(classId) { return L().sections.filter(function (x) { return x.classId === classId; }).map(function (x) { return [x.id, x.name]; }); }
  function clsName(id) { var c = L().classes.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function secName(id) { var c = L().sections.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  var BTN = [['P', 'P', '#2d6a33', 'present'], ['T', 'Lt', '#b07d00', 'came late'], ['A', 'A', '#B3141B', 'absent'], ['L', 'L', '#1d4f91', 'on leave']];

  VIEWS.attendance = function (v) {
    if (!can('attendance')) { v.innerHTML = '<div class="card">You do not have access to attendance.</div>'; return; }
    var A = S.attQ || { date: E.today() };
    S.attQ = A;
    var edit = can('attendance', 'edit');
    var sheet = null, marks = {}, saved = false;
    function top() {
      return '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">Attendance</div><h1>Mark attendance</h1><p class="muted small" style="margin:4px 0 0">Everyone starts as Present. Tap <b>A</b> for absent, <b>Lt</b> for came late (still present), <b>L</b> for on leave.</p></div></section>' +
        '<section class="card grid g4" style="gap:10px"><label>Date<input type="date" id="ad" value="' + esc(A.date) + '" max="' + esc(E.today()) + '"></label><label>Class<select id="ac">' + opt(L().classes.map(function (c) { return [c.id, c.name]; }), A.classId, 'Choose class') + '</select></label><label>Section<select id="as">' + opt(sections(A.classId), A.sectionId, sections(A.classId).length ? 'Choose' : '—') + '</select></label><div class="row" style="align-items:flex-end"><button class="btn dark" id="open">Open list</button></div></section>';
    }
    function draw() {
      var body = '';
      if (!sheet) body = '<div class="muted" id="ab">' + (A.classId ? 'Loading…' : 'Choose the class and section.') + '</div>';
      else if (sheet.sunday || sheet.holiday) body = '<section class="card note">' + (sheet.sunday ? 'Sunday — not a working day.' : 'Holiday for this class: <b>' + esc(sheet.holiday.title) + '</b>. No attendance is taken.') + '</section>';
      else {
        var c = { P: 0, T: 0, A: 0, L: 0 };
        sheet.students.forEach(function (s) { c[marks[s.id] || 'P']++; });
        var card = function (n, l, bg, fg) { return '<div style="padding:8px 14px;border-radius:12px;min-width:90px;background:' + bg + ';color:' + fg + '"><b style="font-size:22px;display:block">' + n + '</b><span class="small">' + l + '</span></div>'; };
        body = '<section class="card" style="padding:0"><div class="row" style="padding:14px 16px;border-bottom:1px solid var(--line)">' + card(sheet.students.length, 'Students', 'var(--ground)', 'var(--ink)') + card(c.P + c.T, 'Present', '#EEF7EE', '#2d6a33') + card(c.T, 'Late (present)', '#FFF4CC', '#7a5a00') + card(c.A, 'Absent', '#FDE7E8', '#B3141B') + card(c.L, 'On leave', '#EEF4FF', '#1d4f91') +
          '<div style="flex:1"></div><div class="small muted" style="text-align:right">' + (sheet.saved ? 'Saved by ' + esc(sheet.markedBy) + (sheet.updatedBy ? ', changed by ' + esc(sheet.updatedBy) : '') : 'Not saved yet') + '</div></div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px;padding:14px 16px">' + sheet.students.map(function (s) {
            var m = marks[s.id] || 'P';
            var bg = m === 'A' ? '#FDE7E8' : m === 'L' ? '#EEF4FF' : m === 'T' ? '#FFF4CC' : '#fff';
            return '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:' + bg + '"><span class="small muted" style="width:26px;font-weight:700">' + esc(s.rollNo || '') + '</span><span style="flex:1;min-width:0"><b style="font-size:13.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(s.name) + '</b><span class="small muted">' + (s.leave ? 'Leave: ' + esc(s.leave.reason) : { P: 'Present', T: 'Present · came late', A: 'Absent', L: 'On leave' }[m]) + '</span></span><span style="display:flex;gap:3px">' +
              BTN.map(function (b) { var on = m === b[0]; return '<button data-s="' + esc(s.id) + '" data-m="' + b[0] + '" aria-label="' + esc(s.name + ' ' + b[3]) + '"' + (edit ? '' : ' disabled') + ' style="width:32px;height:32px;border-radius:8px;font:800 12px Inter,sans-serif;cursor:pointer;padding:0;' + (on ? 'border:0;color:#fff;background:' + b[2] : 'border:1px solid var(--line);background:#fff;color:var(--mute)') + '">' + b[1] + '</button>'; }).join('') + '</span></div>';
          }).join('') + '</div>' +
          (edit ? '<div class="row" style="padding:14px 16px;border-top:1px solid var(--line)"><button class="btn primary" id="save">' + (sheet.saved ? 'Save changes' : 'Save attendance') + '</button><button class="btn" id="allp">Reset all to Present</button><span class="err" id="e"></span></div>' : '') + '</section>';
        if (saved) {
          var absent = sheet.students.filter(function (s) { return marks[s.id] === 'A'; });
          body += absent.length ? '<section class="card"><h2>Tell parents of absent students</h2><p class="small muted" style="margin:0 0 8px">One tap opens WhatsApp with the message ready.</p><div class="row">' + absent.map(function (s) { return s.mobile ? '<a class="btn small" target="_blank" rel="noopener" href="https://wa.me/91' + esc(s.mobile) + '?text=' + encodeURIComponent('Dear Parent, ' + s.name + ' (' + clsName(A.classId) + (A.sectionId ? '-' + secName(A.sectionId) : '') + ') is absent from school today, ' + new Date(A.date).toLocaleDateString('en-IN') + '. Kindly inform the class teacher. — CCDS Khagaul') + '">' + esc(s.name) + '</a>' : '<span class="pill">' + esc(s.name) + ' — no mobile</span>'; }).join('') + '</div></section>' : '';
        }
      }
      v.innerHTML = top() + '<div class="row" style="align-items:flex-start;gap:16px"><div style="flex:3 1 560px;min-width:0" class="grid">' + body + '</div><aside class="grid" style="flex:1 1 300px" id="side"></aside></div>';
      wire();
      side();
    }
    function wire() {
      $('#ac', v).onchange = function () { A.classId = this.value; A.sectionId = ''; $('#as', v).innerHTML = opt(sections(A.classId), '', sections(A.classId).length ? 'Choose' : '—'); };
      $('#open', v).onclick = function () { A.date = $('#ad', v).value || E.today(); A.classId = $('#ac', v).value; A.sectionId = $('#as', v).value; if (!A.classId) { toast('Choose the class'); return; } if (sections(A.classId).length && !A.sectionId) { toast('Choose the section'); return; } load(); };
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-s'), m = b.getAttribute('data-m'); if (m === 'P') delete marks[id]; else marks[id] = m; saved = false; draw(); }; });
      var ap = $('#allp', v); if (ap) ap.onclick = function () { marks = {}; sheet.students.forEach(function (s) { if (s.leave) marks[s.id] = 'L'; }); saved = false; draw(); };
      var sv = $('#save', v);
      if (sv) sv.onclick = function () {
        busy(sv, true, 'Saving…');
        api('attendance.save', { date: A.date, classId: A.classId, sectionId: A.sectionId, marks: marks }).then(function (r) {
          busy(sv, false);
          if (!r.ok) { $('#e', v).textContent = r.error; return; }
          toast('Saved — ' + r.data.present + ' present, ' + r.data.absent + ' absent, ' + r.data.leave + ' on leave');
          saved = true; sheet.saved = true; sheet.markedBy = sheet.markedBy || S.user.username; draw();
        });
      };
    }
    function side() {
      var box = $('#side', v); if (!box) return;
      var html = '<section class="card"><h2 style="margin:0 0 4px">Leave applications</h2><p class="small muted" style="margin:0 0 10px">Enter a student’s application once — every day in it shows On leave.</p><div id="lv" class="small muted">' + (A.classId ? 'Loading…' : 'Choose a class.') + '</div>' + (edit && A.classId ? '<button class="btn small" id="addl" style="margin-top:8px">+ Add leave application</button>' : '') + '</section>' +
        '<section class="card"><h2 style="margin:0 0 8px">Today across the school</h2><div id="tod" class="small muted">Loading…</div><a class="small" href="#/calendar">Holidays &amp; calendar →</a></section>';
      box.innerHTML = html;
      if (A.classId) api('attendance.leaves', { classId: A.classId, sectionId: A.sectionId, date: A.date }).then(function (r) {
        var lv = $('#lv', v); if (!lv) return;
        if (!r.ok) { lv.textContent = r.error; return; }
        lv.className = 'grid'; lv.style.gap = '6px';
        lv.innerHTML = r.data.length ? r.data.map(function (l) { return '<div class="note" style="background:#EEF4FF"><b>' + esc(l.name) + '</b><div class="small">' + esc(l.from) + (l.to !== l.from ? ' → ' + esc(l.to) : '') + ' · ' + esc(l.reason) + '</div>' + (edit ? '<button class="btn small" data-rl="' + esc(l.id) + '" style="margin-top:4px">Remove</button>' : '') + '</div>'; }).join('') : '<span class="muted">No leave applications.</span>';
        $$('[data-rl]', v).forEach(function (b) { b.onclick = function () { api('attendance.removeLeave', { id: b.getAttribute('data-rl') }).then(function (x) { toast(x.ok ? 'Removed' : x.error); load(); }); }; });
      });
      var addl = $('#addl', v);
      if (addl) addl.onclick = function () {
        var list = (sheet && sheet.students) || [];
        E.askBox('Leave application', 'Student: type roll no. or part of the name.', [['who', 'Student', 'text', ''], ['from', 'From', 'date', A.date], ['to', 'To', 'date', A.date], ['reason', 'Reason', 'text', '']], 'Save').then(function (z) {
          if (!z) return;
          var q = z.who.toLowerCase();
          var hit = list.filter(function (s) { return String(s.rollNo) === z.who || s.name.toLowerCase().indexOf(q) >= 0; });
          if (hit.length !== 1) { toast(hit.length ? 'More than one student matches — type more of the name.' : 'No student in this list matches.'); return; }
          api('attendance.addLeave', { studentId: hit[0].id, from: z.from, to: z.to, reason: z.reason }).then(function (r) { toast(r.ok ? 'Leave saved for ' + hit[0].name : r.error); load(); });
        });
      };
      api('attendance.status', { date: A.date }).then(function (r) {
        var t = $('#tod', v); if (!t || !r.ok) return;
        var d = r.data;
        t.className = 'small';
        t.innerHTML = '<div class="row" style="justify-content:space-between"><span>Present</span><b>' + d.percent + '%</b></div><div class="row" style="justify-content:space-between"><span>Absent</span><b style="color:var(--red-d)">' + d.totals.absent + '</b></div><div class="row" style="justify-content:space-between"><span>On leave</span><b>' + d.totals.leave + '</b></div><div class="row" style="justify-content:space-between"><span>Sections marked</span><b>' + (d.sections.length - d.notMarked.length) + ' of ' + d.sections.length + '</b></div>' + (d.notMarked.length ? '<div style="color:var(--red-d);margin-top:6px">Not marked: ' + esc(d.notMarked.join(', ')) + '</div>' : '');
      });
    }
    function load() {
      sheet = null; marks = {}; saved = false; draw();
      api('attendance.sheet', { date: A.date, classId: A.classId, sectionId: A.sectionId }).then(function (r) {
        if (!r.ok) { var ab = $('#ab', v); if (ab) ab.textContent = r.error; return; }
        sheet = r.data; marks = {};
        sheet.students.forEach(function (s) { if (s.status !== 'P') marks[s.id] = s.status; });
        draw();
      });
    }
    if (A.classId) load(); else draw();
  };

  VIEWS.calendar = function (v) {
    var edit = can('messages', 'edit');
    function load() {
      api('calendar.holidays', {}).then(function (r) {
        if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
        v.innerHTML = '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">School</div><h1>Holidays &amp; calendar</h1><p class="muted small" style="margin:4px 0 0">School is open Monday to Saturday. Declare a holiday or class suspension here — for the whole school or only some classes. Attendance skips those days.</p></div>' + (edit ? '<button class="btn primary" id="add">+ Declare a holiday</button>' : '') + '</section>' +
          '<section class="card tablebox"><table><thead><tr><th>Date</th><th>What</th><th>For</th><th>Declared by</th><th></th></tr></thead><tbody>' +
          (r.data.length ? r.data.map(function (h) { return '<tr><td><b>' + esc(new Date(h.from).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })) + '</b>' + (h.to !== h.from ? ' → ' + esc(new Date(h.to).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) : '') + '</td><td>' + esc(h.title) + '</td><td>' + (h.classes.length ? esc(h.classes.join(', ')) : '<span class="pill y">Whole school</span>') + '</td><td class="small">' + esc(h.by) + '</td><td>' + (edit ? '<button class="btn small" data-rm="' + esc(h.id) + '">Remove</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">No holidays declared yet.</td></tr>') + '</tbody></table></section>';
        $$('[data-rm]', v).forEach(function (b) { b.onclick = function () { E.confirmBox('Remove this holiday? Attendance will be expected on that day again.', 'Remove').then(function (y) { if (y) api('calendar.saveHoliday', { id: b.getAttribute('data-rm'), remove: true }).then(function (x) { toast(x.ok ? 'Removed' : x.error); load(); }); }); }; });
        var add = $('#add', v); if (add) add.onclick = addForm;
      });
    }
    function addForm() {
      var m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<form class="card grid" style="gap:12px;max-width:560px" role="dialog" aria-modal="true"><h2 style="margin:0">Declare a holiday</h2><div class="grid g2"><label>From<input type="date" name="from" required value="' + esc(E.today()) + '"></label><label>To <span class="muted">(same day if one day)</span><input type="date" name="to"></label></div><label>What is it?<input name="title" required placeholder="e.g. Saturday holiday, Chhath Puja, classes suspended (cold wave)"></label>' +
        '<div><div class="small" style="font-weight:700;margin-bottom:6px">For</div><label class="row" style="gap:8px;color:var(--ink)"><input type="radio" name="scope" value="all" checked style="width:auto"> Whole school</label><label class="row" style="gap:8px;color:var(--ink)"><input type="radio" name="scope" value="some" style="width:auto"> Only these classes:</label><div class="row" style="gap:6px;margin-top:6px">' + L().classes.map(function (c) { return '<label class="chip" style="cursor:pointer;color:var(--ink)"><input type="checkbox" name="cls" value="' + esc(c.id) + '" style="width:auto"> ' + esc(c.name) + '</label>'; }).join('') + '</div></div>' +
        '<div class="err" data-e></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="no">Cancel</button><button class="btn primary">Declare</button></div></form>';
      document.body.appendChild(m);
      var f = $('form', m);
      $('[data-a=no]', m).onclick = function () { m.remove(); };
      $$('input[name=cls]', f).forEach(function (c) { c.onchange = function () { f.scope.value = 'some'; }; });
      f.onsubmit = function (e) {
        e.preventDefault();
        var ids = f.scope.value === 'some' ? $$('input[name=cls]', f).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }) : [];
        if (f.scope.value === 'some' && !ids.length) { $('[data-e]', m).textContent = 'Tick the classes, or choose Whole school.'; return; }
        api('calendar.saveHoliday', { from: f.from.value, to: f.to.value || f.from.value, title: f.title.value.trim(), classIds: ids }).then(function (r) { if (!r.ok) { $('[data-e]', m).textContent = r.error; return; } m.remove(); toast('Holiday declared'); load(); });
      };
    }
    load();
  };
})();
