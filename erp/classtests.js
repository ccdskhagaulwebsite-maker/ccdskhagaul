/* CCDS ERP — Class tests (30 Dec 2026): tests taken in class; marks; publish to parents. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS;
  var KINDS = ['Class test', 'Unit test', 'Surprise test', 'Weekly test', 'Board practice test', 'Pre-board', 'Oral / viva', 'Practical', 'Other'];
  function secOpts(sel) { var L = (S.boot.lookups && S.boot.lookups.sections) || [], C = {}; ((S.boot.lookups && S.boot.lookups.classes) || []).forEach(function (c) { C[c.id] = c; });
    return L.slice().sort(function (a, b) { return ((C[a.classId] || {}).order || 0) - ((C[b.classId] || {}).order || 0) || String(a.name).localeCompare(b.name); }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(((C[s.classId] || {}).name || '') + ' – ' + s.name) + '</option>'; }).join(''); }
  function subjOpts(sel) { return ((S.boot.lookups && S.boot.lookups.subjects) || []).map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join(''); }
  VIEWS.classtests = function (v) {
    if (S.ctOpen) return open(v, S.ctOpen);
    var F = S.ctF = S.ctF || { sectionId: '', status: '' };
    v.innerHTML = E.page('Exams', 'Class tests', '<button class="btn primary" id="new">+ New test</button>', 'Any test taken in class — class test, unit test, surprise test, board practice, oral. Enter the marks and publish: parents get a notification and see the marks (with the class highest and average) in the app. Teachers can do the same from the teacher app.') +
      '<section class="card row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><label>Class<select id="fs"><option value="">All classes</option>' + secOpts(F.sectionId) + '</select></label><label>Status<select id="fst"><option value="">All</option><option value="draft"' + (F.status === 'draft' ? ' selected' : '') + '>Draft</option><option value="published"' + (F.status === 'published' ? ' selected' : '') + '>Published</option></select></label></section><div id="lb"><div class="card muted">Loading…</div></div>';
    $('#fs', v).onchange = function () { F.sectionId = this.value; VIEWS.classtests(v); };
    $('#fst', v).onchange = function () { F.status = this.value; VIEWS.classtests(v); };
    $('#new', v).onclick = function () { form(v, null); };
    E.call('ctests.list', F).then(function (l) {
      $('#lb', v).innerHTML = '<section class="card">' + E.table(['Date', 'Class', 'Subject', 'Test', 'Out of', 'Entered', 'Highest / avg', 'Status', 'By'], l.map(function (t) {
        return { attrs: 'style="cursor:pointer" data-o="' + t.id + '"', cells: [E.d(t.date), esc(t.section), esc(t.subject), '<b>' + esc(t.title) + '</b><div class="muted small">' + esc(t.kind) + '</div>', t.maxMarks, t.entered, t.highest != null ? t.highest + ' / ' + t.average : '—', t.status === 'published' ? E.pill('Published', 'g') + (t.editedAfter ? ' ' + E.pill('changed after', 'y') : '') : E.pill('Draft', 'y'), esc(t.by || '')] };
      }), { empty: 'No class test yet.' }) + '</section>';
      $$('[data-o]', v).forEach(function (r) { r.onclick = function () { S.ctOpen = r.getAttribute('data-o'); VIEWS.classtests(v); }; });
    }).catch(function (r) { E.fail($('#lb', v), r); });
  };
  function form(v, t) {
    E.ask(t ? 'Edit test' : 'New class test', (t ? '' : E.fld('Class', '<select name="sectionId">' + secOpts(S.ctF.sectionId) + '</select>') + E.fld('Subject', '<select name="subjectId">' + subjOpts() + '</select>')) +
      E.fld('Name of the test', E.inp('title', t ? t.title : '', 'maxlength="120" placeholder="e.g. Chapter 3 test"'), true) + E.fld('Kind', '<select name="kind">' + KINDS.map(function (k) { return '<option' + (t && t.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>') +
      E.fld('Out of', E.inp('maxMarks', t ? t.maxMarks : 20, 'inputmode="decimal"')) + E.fld('Date', E.inp('date', t ? t.date : new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), 'type="date"')), t ? 'Save' : 'Create').then(function (f) {
      if (!f) return; if (t) { f.id = t.id; f.sectionId = t.sectionId; f.subjectId = t.subjectId; }
      E.call('ctests.save', f, null, 'Saved').then(function (r) { S.ctOpen = r.test.id; VIEWS.classtests(v); });
    });
  }
  function open(v, id) {
    E.call('ctests.get', { id: id }).then(function (d) {
      var t = d.test, pend = {};
      v.innerHTML = E.page('Exams ▸ Class tests', t.title, '<button class="btn" id="bk">← All tests</button><button class="btn" id="ed">Edit</button>' + (t.status === 'published' ? '<button class="btn" id="up">Unpublish</button>' : '<button class="btn primary" id="pb">Publish to parents</button>') + '<button class="btn danger" id="del">Delete</button>', esc(t.kind) + ' · ' + esc(t.section) + ' · ' + esc(t.subject) + ' · ' + E.d(t.date) + ' · out of ' + t.maxMarks + ' · by ' + esc(t.by || '')) +
        (t.status === 'published' ? '<div class="note">Published ' + E.dt(t.publishedAt) + ' — parents can see these marks.' + (t.editedAfter ? ' Marks were changed after publishing.' : '') + '</div>' : '<div class="note">Draft — parents cannot see it yet.</div>') +
        E.tiles([['Entered', t.entered + ' / ' + d.rows.length], ['Highest', t.highest == null ? '—' : t.highest], ['Average', t.average == null ? '—' : t.average]]) +
        '<section class="card"><div class="muted small" style="margin-bottom:8px">Type marks; AB for absent. Leave empty if not taken.</div>' + E.table(['Roll', 'Adm. no.', 'Student', 'Marks'], d.rows.map(function (r) { return [esc(r.rollNo || ''), esc(r.admissionNo || ''), esc(r.name), '<input data-sid="' + r.studentId + '" value="' + esc(r.marks) + '" style="width:90px;margin:0;text-align:center;font-weight:700">']; })) + '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="sv">Save marks</button></div></section>';
      $$('[data-sid]', v).forEach(function (i) { i.oninput = function () { pend[i.getAttribute('data-sid')] = i.value; }; });
      var save = function () { return Object.keys(pend).length ? E.call('ctests.marks', { id: id, marks: pend }).then(function () { pend = {}; }) : Promise.resolve(); };
      $('#bk', v).onclick = function () { S.ctOpen = null; VIEWS.classtests(v); };
      $('#ed', v).onclick = function () { form(v, t); };
      $('#sv', v).onclick = function () { var b = this; E.busy(b, true); save().then(function () { E.busy(b, false); E.toast('Marks saved'); open(v, id); }).catch(function () { E.busy(b, false); }); };
      if ($('#pb', v)) $('#pb', v).onclick = function () { E.confirmBox('Publish the marks? Each parent gets a notification with their child’s marks, and the marks appear in the app.', 'Publish').then(function (yes) { if (!yes) return; save().then(function () { return E.call('ctests.publish', { id: id }); }).then(function (r) { E.toast('Published — ' + r.notified + ' parent(s) told'); open(v, id); }); }); };
      if ($('#up', v)) $('#up', v).onclick = function () { E.call('ctests.publish', { id: id, unpublish: true }, null, 'Hidden from parents').then(function () { open(v, id); }); };
      $('#del', v).onclick = function () { E.confirmBox('Delete this test? Parents will no longer see it.', 'Delete').then(function (yes) { if (yes) E.call('ctests.delete', { id: id }, null, 'Deleted').then(function () { S.ctOpen = null; VIEWS.classtests(v); }); }); };
    }).catch(function (r) { S.ctOpen = null; E.fail(v, r); });
  }
})();
/* Syllabus progress (30 Dec 2026): every class and subject, % covered, chapters done, teacher. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS;
  VIEWS.syllabusboard = function (v) {
    var F = S.sbF = S.sbF || { classId: '' };
    var cls = ((S.boot.lookups && S.boot.lookups.classes) || []);
    v.innerHTML = E.page('Teaching', 'Syllabus progress', '<a class="btn" href="#/plans">Chapters &amp; lesson plans</a>', 'How much of each subject’s syllabus is covered in every class. Teachers tick chapters Started / Done in the teacher app; parents see the same progress in the parent app (Study ▸ Syllabus). Chapters are added in Weekly lesson plan ▸ Syllabus, or by the teacher from the app.') +
      '<section class="card row" style="gap:10px;align-items:flex-end"><label>Class<select id="sc"><option value="">All classes</option>' + cls.map(function (c) { return '<option value="' + c.id + '"' + (c.id === F.classId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label></section><div id="sb"><div class="card muted">Loading…</div></div>';
    $('#sc', v).onchange = function () { F.classId = this.value; VIEWS.syllabusboard(v); };
    E.call('syllabus.board', F).then(function (d) {
      var bar = function (p) { if (p == null) return '<span class="muted small">no chapters yet</span>'; var col = p >= 75 ? '#1d8a4a' : p >= 40 ? '#e0901b' : '#C8161E'; return '<div style="display:flex;align-items:center;gap:8px;min-width:160px"><div style="flex:1;height:8px;border-radius:9px;background:#f1ebe6;overflow:hidden"><i style="display:block;height:100%;width:' + p + '%;background:' + col + '"></i></div><b style="width:42px;text-align:right">' + p + '%</b></div>'; };
      var withCh = d.rows.filter(function (r) { return r.total; }), avg = withCh.length ? Math.round(withCh.reduce(function (a, r) { return a + r.pct; }, 0) / withCh.length) : null;
      $('#sb', v).innerHTML = E.tiles([['Average covered', avg == null ? '—' : avg + '%', 'g'], ['Class–subjects', d.rows.length], ['Without chapters', d.noSyllabus, d.noSyllabus ? 'r' : '']]) +
        '<section class="card">' + E.table(['Class', 'Subject', 'Teacher', 'Covered', 'Chapters done', 'Last done'], d.rows.map(function (r) { return [esc(r.section), esc(r.subject), esc(r.teacher), bar(r.pct), r.total ? r.done + ' / ' + r.total : '—', r.last ? E.d(r.last) : '']; }), { empty: 'No teacher is given a class and subject yet (Who teaches what).' }) + '</section>';
    }).catch(function (r) { E.fail($('#sb', v), r); });
  };
})();
