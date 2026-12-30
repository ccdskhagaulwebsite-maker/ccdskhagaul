/* CCDS ERP — Exams & results: marks entry, co-scholastic, remarks, results & award roll, print centre (report cards,
   desk slips, admit cards), who has finished, who teaches what, subjects, exam pattern, exam routine. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS, can = E.can;
  var TERMS = [['T1', 'Term 1'], ['T2', 'Term 2 / Final']];
  var Q = S.exQ = S.exQ || { term: 'T1' };
  function pick(v, mine, withSubject, after) {
    var secs = mine.map(function (m) { return [m.sectionId, m.name]; });
    var cur = mine.filter(function (m) { return m.sectionId === Q.sectionId; })[0] || mine[0];
    if (cur) Q.sectionId = cur.sectionId;
    var subs = cur ? cur.subjects.map(function (s) { return [s.id, s.name]; }) : [];
    if (withSubject && cur && !cur.subjects.some(function (s) { return s.id === Q.subjectId; })) Q.subjectId = (cur.subjects[0] || {}).id;
    return '<section class="card grid g4" style="gap:10px"><label>Class & section<select id="xs">' + E.opt(secs, Q.sectionId) + '</select></label>' + (withSubject ? '<label>Subject<select id="xj">' + E.opt(subs, Q.subjectId) + '</select></label>' : '') + '<label>Term<select id="xt">' + E.opt(TERMS, Q.term) + '</select></label>' + (after || '') + '</section>';
  }
  function wirePick(v, again) { ['xs', 'xj', 'xt'].forEach(function (id) { var el = $('#' + id, v); if (el) el.onchange = function () { Q.sectionId = $('#xs', v).value; if ($('#xj', v)) Q.subjectId = $('#xj', v).value; Q.term = $('#xt', v).value; again(); }; }); }
  function mine() { return E.call('exams.mine', {}); }

  /* ---------- marks entry: the whole term on one sheet, saved by itself ---------- */
  VIEWS.marks = function (v) {
    mine().then(function (m) {
      if (!m.length) { v.innerHTML = E.page('Exams', 'Marks entry') + '<div class="card">No class or subject is given to you yet. Ask the office to fill “Who teaches what”.</div>'; return; }
      v.innerHTML = E.page('Exams', 'Marks entry', '', 'Type marks — they save by themselves. <b>A</b> = absent, <b>M</b> = medical, <b>X</b> = exempt. Half marks allowed (38.5). Enter moves down; arrow keys move around.') + pick(v, m, true) + '<div id="sh" class="card">Loading…</div>';
      wirePick(v, function () { VIEWS.marks(v); });
      load();
    });
    function load() {
      E.call('exams.marks', { sectionId: Q.sectionId, subjectId: Q.subjectId, term: Q.term }).then(function (d) {
        var lock = d.locked && !d.canUnlock, outOf = d.items.reduce(function (a, i) { return a + Number(i.max); }, 0);
        /* Approved design "Marks entry": whole term on one sheet, live total / grade / result, side panel with keys and class summary. */
        $('#sh', v).className = '';
        $('#sh', v).innerHTML = '<div class="split" style="grid-template-columns:minmax(0,1fr) 260px;align-items:start"><section class="card"><div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:8px"><div><h2 style="margin:0">' + esc(d.title + ' · ' + d.subject + ' · ' + (d.termName || '')) + '</h2><div class="muted small">' + (d.teacher ? 'Subject teacher: ' + esc(d.teacher) + ' · ' : '') + d.rows.length + ' students · sorted by roll no.</div></div><div class="row small" style="gap:8px">' + (d.locked ? E.pill('Locked' + (d.lockedBy ? ' by ' + d.lockedBy : ''), 'k') : '<span class="bar" style="width:110px;display:inline-block"><i id="pb" style="width:0%"></i></span><span id="pc"></span>') + ' <span class="muted small" id="sv"></span></div></div>' +
          '<div class="tablebox"><table class="sheet mk"><thead><tr><th>Roll</th><th>Adm.</th><th>Student</th>' + d.items.map(function (i) { return '<th class="num">' + esc(i.name) + '<br><span class="muted">out of ' + i.max + '</span></th>'; }).join('') + '<th class="num">Total<br><span class="muted">/' + outOf + '</span></th><th>Grade</th><th>Result</th></tr></thead><tbody>' +
          d.rows.map(function (r, ri) { return '<tr data-s="' + r.studentId + '"><td>' + esc(r.rollNo) + '</td><td class="muted">' + esc(r.admissionNo || '') + '</td><td><b>' + esc(String(r.name).toUpperCase()) + '</b></td>' + d.items.map(function (i, ci) { return '<td><input data-k="' + i.key + '" data-max="' + i.max + '" data-r="' + ri + '" data-c="' + ci + '" value="' + esc(r.values[i.key]) + '"' + (lock ? ' disabled' : '') + ' inputmode="decimal" aria-label="' + esc(r.name + ' ' + i.name) + '"></td>'; }).join('') + '<td class="num tot"></td><td class="gr"></td><td class="rs"></td></tr>'; }).join('') + '</tbody></table></div></section>' +
          '<div class="grid" style="gap:12px"><section class="card"><h2>Quick keys</h2><div class="keys small"><span><kbd>Enter</kbd> next student (down)</span><span><kbd>Tab</kbd> next column (right)</span><span><span class="pill y">A</span> Absent</span><span><span class="pill b">M</span> Medical leave</span><span><span class="pill">X</span> Not applicable</span></div><p class="muted small">Marks above the maximum are refused at once. Every mark saves as soon as you move on — nothing is lost if the power goes.</p></section>' +
          '<section class="card"><h2>This class so far</h2><div class="grid g2" style="gap:8px" id="sumt"></div><p class="muted small" id="avg"></p></section>' +
          '<section class="card">' + (can('exams.lock', 'edit') ? '<button class="btn primary" style="width:100%" id="lk">' + (d.locked ? 'Unlock marks' : 'Finish & lock marks') + '</button><p class="muted small">After this the marks lock. Only the Principal / VP can unlock them.</p>' : '<p class="muted small">When every mark is in, tell the class teacher. The Principal / VP lock the marks.</p>') + '<div class="grid g2" style="gap:8px;margin-top:8px"><button class="btn" id="bl">Print blank sheet</button><button class="btn" id="xl">Excel</button></div></section></div></div>';
        var GB = [[91, 'A1'], [81, 'A2'], [71, 'B1'], [61, 'B2'], [51, 'C1'], [41, 'C2'], [33, 'D']];
        function gradeOf(p) { for (var i = 0; i < GB.length; i++) if (p >= GB[i][0] - 0.5) return GB[i][1]; return d.senior ? (p >= 21 ? 'E1' : 'E2') : 'E'; }
        function totals() {
          var pass = 0, fail = 0, abs = 0, none = 0, sum = 0, n = 0, best = null, filled = 0;
          $$('tr[data-s]', v).forEach(function (tr) {
            var t = 0, any = false, all = true, absent = false;
            $$('input', tr).forEach(function (i) { var val = i.value.trim().toUpperCase(), x = Number(val), max = Number(i.getAttribute('data-max'));
              i.classList.toggle('ab', val === 'A'); i.classList.toggle('ml', val === 'M'); i.classList.toggle('low', val !== '' && !isNaN(x) && x < max * d.passPct / 100);
              if (val === '') all = false; else { filled++; any = true; if (val === 'A') absent = true; if (!isNaN(x)) t += x; } });
            var pct = outOf ? t / outOf * 100 : 0;
            $('.tot', tr).textContent = any ? Math.round(t * 10) / 10 : '—'; $('.gr', tr).textContent = all ? gradeOf(pct) : '—';
            $('.rs', tr).innerHTML = all ? (pct < d.passPct ? '<span class="pill r">Below ' + d.passPct + '%</span>' : '<span class="pill g">Pass</span>') : '';
            if (!any) none++; if (absent) abs++; if (all) { if (pct < d.passPct) fail++; else pass++; sum += pct; n++; if (!best || t > best.t) best = { t: t, name: $('td:nth-child(3)', tr).textContent }; }
          });
          $('#sumt', v).innerHTML = '<div class="tile g"><b>' + pass + '</b>Pass</div><div class="tile r"><b>' + fail + '</b>Below ' + d.passPct + '%</div><div class="tile y"><b>' + abs + '</b>Absent in a test</div><div class="tile"><b>' + none + '</b>Not entered</div>';
          $('#avg', v).textContent = n ? 'Class average ' + (Math.round(sum / n * 10) / 10) + '% · highest ' + best.t + ' (' + best.name + ')' : '';
          var all = d.rows.length * d.items.length; if ($('#pb', v)) { $('#pb', v).style.width = (all ? filled / all * 100 : 0) + '%'; $('#pc', v).textContent = filled + ' of ' + all + ' complete'; }
        }
        totals();
        $('#xl', v).onclick = function () { E.xlsx('Marks ' + d.title + ' ' + d.subject, 'Marks', ['Roll', 'Adm.', 'Student'].concat(d.items.map(function (i) { return i.name + ' /' + i.max; }), ['Total', 'Grade']), $$('tr[data-s]', v).map(function (tr) { var r = d.rows.filter(function (x) { return x.studentId === tr.getAttribute('data-s'); })[0]; return [r.rollNo, r.admissionNo, r.name].concat($$('input', tr).map(function (i) { return i.value; }), [$('.tot', tr).textContent, $('.gr', tr).textContent]); }), ['Roll']); };
        $('#bl', v).onclick = function () { E.printDoc('Marks sheet', E.letterhead(schoolOf(), { codes: false }) + '<div class="band">MARKS SHEET — ' + esc(d.title + ' · ' + d.subject + ' · ' + (d.termName || '')) + '</div><table><tr><th>Roll</th><th>Adm.</th><th>Student</th>' + d.items.map(function (i) { return '<th>' + esc(i.name) + ' /' + i.max + '</th>'; }).join('') + '<th>Total</th></tr>' + d.rows.map(function (r) { return '<tr><td>' + esc(r.rollNo) + '</td><td>' + esc(r.admissionNo || '') + '</td><td>' + esc(r.name) + '</td>' + d.items.map(function () { return '<td style="min-width:16mm"></td>'; }).join('') + '<td></td></tr>'; }).join('') + '</table><div class="sig" style="margin-top:30px"><div>Subject teacher</div><div>Class teacher</div></div>', 'td,th{font-size:11px;padding:6px}'); };
        var pend = {}, timer;
        function flush() {
          var cells = Object.keys(pend).map(function (k) { return pend[k]; }); pend = {};
          if (!cells.length) return;
          $('#sv', v).textContent = 'Saving…';
          E.api('exams.saveMarks', { sectionId: Q.sectionId, subjectId: Q.subjectId, term: Q.term, cells: cells }).then(function (r) { $('#sv', v).textContent = r.ok ? 'Saved ✓' : ''; if (!r.ok) E.toast(r.error); });
        }
        $$('input[data-k]', v).forEach(function (inp) {
          inp.oninput = function () {
            var val = inp.value.trim().toUpperCase(), n = Number(val), bad = val !== '' && ['A', 'M', 'X'].indexOf(val) < 0 && (isNaN(n) || n < 0 || n > Number(inp.getAttribute('data-max')) || n * 2 !== Math.round(n * 2));
            inp.classList.toggle('bad', bad); totals(); if (bad) { E.toast('Marks above ' + inp.getAttribute('data-max') + ' are not allowed'); return; }
            pend[inp.closest('tr').getAttribute('data-s') + inp.getAttribute('data-k')] = { studentId: inp.closest('tr').getAttribute('data-s'), key: inp.getAttribute('data-k'), value: val };
            clearTimeout(timer); timer = setTimeout(flush, 600);
          };
          inp.onkeydown = function (e) {
            var r = +inp.getAttribute('data-r'), c = +inp.getAttribute('data-c'), to = null;
            if (e.key === 'Enter' || e.key === 'ArrowDown') to = [r + 1, c]; else if (e.key === 'ArrowUp') to = [r - 1, c]; else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) to = [r, c + 1]; else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) to = [r, c - 1];
            if (to) { var n = $('input[data-r="' + to[0] + '"][data-c="' + to[1] + '"]', v); if (n) { e.preventDefault(); n.focus(); n.select(); } }
          };
          inp.onblur = function () { clearTimeout(timer); flush(); };
        });
        var lk = $('#lk', v); if (lk) lk.onclick = function () { E.call('exams.lock', { sectionId: Q.sectionId, term: Q.term, unlock: d.locked }, lk, d.locked ? 'Unlocked' : 'Locked').then(load); };
      }).catch(function () {});
    }
  };

  /* ---------- co-scholastic ---------- */
  VIEWS.coscholastic = function (v) {
    mine().then(function (m) {
      m = m.filter(function (x) { return x.classTeacher; });
      if (!m.length) { v.innerHTML = E.page('Exams', 'Co-scholastic grades') + '<div class="card">Only class teachers and the office fill these.</div>'; return; }
      v.innerHTML = E.page('Exams', 'Co-scholastic grades', '<button class="btn" id="fill">Fill all blanks with A</button><button class="btn primary" id="save">Save now</button>', 'Ten areas graded A / B / C — the report card prints the words. Choose one interest per student.') + pick(v, m, false) + '<div id="sh" class="card">Loading…</div><section class="card row" style="justify-content:space-between;margin-top:12px"><span class="muted small">Each drop-down shows the words that print on the report card, e.g. “Neat (A)”. Days present come from daily attendance — nothing to type. After the marks are locked, only the Principal / VP can change them.</span></section>';
      wirePick(v, function () { VIEWS.coscholastic(v); });
      var data;
      /* Approved design "Co-scholastic entry": drop-downs show the printed words, coloured A green / B amber / C red, "Fill rest with A" per area, saves by itself. */
      var timer;
      function colour(sel) { sel.className = 'co co' + (sel.value || 'x'); }
      function count() { var t = 0, f = 0; $$('tr[data-s]', v).forEach(function (tr) { t++; if ($$('select[data-a]', tr).every(function (x) { return x.value; })) f++; }); if ($('#pb', v)) { $('#pb', v).style.width = (t ? f / t * 100 : 0) + '%'; $('#pc', v).textContent = f + ' of ' + t + ' complete'; } }
      function rowsNow() { return $$('tr[data-s]', v).map(function (tr) { var g = {}; $$('[data-a]', tr).forEach(function (x) { g[x.getAttribute('data-a')] = x.value; }); return { studentId: tr.getAttribute('data-s'), grades: g, interest: $('[data-i]', tr).value }; }); }
      function autosave() { clearTimeout(timer); $('#sv', v).textContent = 'Saving…'; timer = setTimeout(function () { E.api('exams.saveCo', { sectionId: Q.sectionId, term: Q.term, rows: rowsNow() }).then(function (r) { $('#sv', v).textContent = r.ok ? '✓ Saved automatically · ' + new Date().toTimeString().slice(0, 5) : ''; if (!r.ok) E.toast(r.error); }); }, 700); }
      function draw(d) {
        data = d;
        var sec = (E.allSections().filter(function (x) { return x[0] === Q.sectionId; })[0] || [])[1] || '';
        $('#sh', v).innerHTML = '<div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:8px"><div><h2 style="margin:0">' + esc(sec) + ' · Co-scholastic · ' + (Q.term === 'T1' ? 'Term 1' : 'Term 2') + '</h2><div class="muted small">' + d.rows.length + ' students · choose from the drop-down (or type A / B / C; Enter = next student)</div></div><div class="row small" style="gap:8px"><span class="bar" style="width:110px;display:inline-block"><i id="pb"></i></span><span id="pc"></span><span class="ok small" id="sv" style="color:var(--green)"></span></div></div>' +
          '<div class="tablebox"><table class="sheet cot"><thead><tr><th>Roll</th><th>Student</th>' + d.areas.map(function (a) { return '<th>' + esc(a.name) + '<br><button class="btn small ghost" data-fill="' + a.key + '" style="padding:1px 6px;font-size:10px">Fill rest with A</button></th>'; }).join('') + '<th>Interest</th></tr></thead><tbody>' +
          d.rows.map(function (r, ri) { return '<tr data-s="' + r.studentId + '"><td>' + esc(r.rollNo) + '</td><td><b>' + esc(String(r.name).toUpperCase()) + '</b></td>' + d.areas.map(function (a, ci) { return '<td><select data-a="' + a.key + '" data-r="' + ri + '" data-c="' + ci + '">' + E.opt([['', '—'], ['A', a.A + ' (A)'], ['B', a.B + ' (B)'], ['C', a.C + ' (C)']], r.grades[a.key] || '') + '</select></td>'; }).join('') + '<td><select data-i="1">' + E.opt(d.interests.map(function (x) { return [x, x]; }), r.interest, '—') + '</select></td></tr>'; }).join('') + '</tbody></table></div>';
        $$('select[data-a]', v).forEach(function (sel) { colour(sel);
          sel.onchange = function () { colour(sel); count(); autosave(); };
          sel.onkeydown = function (e) { var k = e.key.toUpperCase(); if (['A', 'B', 'C'].indexOf(k) >= 0) { e.preventDefault(); sel.value = k; sel.onchange(); } if (e.key === 'Enter') { e.preventDefault(); var n = $('select[data-r="' + (+sel.getAttribute('data-r') + 1) + '"][data-c="' + sel.getAttribute('data-c') + '"]', v); if (n) n.focus(); } };
        });
        $$('select[data-i]', v).forEach(function (sel) { sel.onchange = autosave; });
        $$('[data-fill]', v).forEach(function (b) { b.onclick = function () { $$('select[data-a="' + b.getAttribute('data-fill') + '"]', v).forEach(function (x) { if (!x.value) { x.value = 'A'; colour(x); } }); count(); autosave(); }; });
        count();
      }
      E.call('exams.co', { sectionId: Q.sectionId, term: Q.term }).then(draw);
      $('#save', v).onclick = function () {
        var rows = $$('tr[data-s]', v).map(function (tr) { var g = {}; $$('[data-att],[data-a]', tr).forEach(function (s) { g[s.getAttribute('data-a')] = s.value; }); return { studentId: tr.getAttribute('data-s'), grades: g, interest: $('[data-i]', tr).value }; });
        E.call('exams.saveCo', { sectionId: Q.sectionId, term: Q.term, rows: rows }, this, 'Saved').then(draw);
      };
      $('#fill', v).onclick = function () { E.call('exams.fillCo', { sectionId: Q.sectionId, term: Q.term }, this, 'Blanks filled with A').then(draw); };
    });
  };

  /* ---------- remarks with suggestions ---------- */
  VIEWS.remarks = function (v) {
    mine().then(function (m) {
      m = m.filter(function (x) { return x.classTeacher; });
      if (!m.length) { v.innerHTML = E.page('Exams', 'Report-card remarks') + '<div class="card">Only class teachers and the office write remarks.</div>'; return; }
      v.innerHTML = E.page('Exams', 'Report-card remarks', '<button class="btn" id="fill">Fill all with suggestions</button><button class="btn primary" id="save">Save</button>', 'Suggestions come from the %, growth since Term 1, weak / best subjects and attendance. Tick to add, then edit the words.') + pick(v, m, false) + '<div id="sh">Loading…</div>';
      wirePick(v, function () { VIEWS.remarks(v); });
      /* Approved design "Report-card remarks": one student at a time, suggestions to tick, editable text (160 characters fit the card), the whole remark bank to add from. */
      var D, at = 0;
      function fillName(t, r) { var f = String(r.gender) === 'Female', first = String(r.name).split(' ')[0]; first = first.charAt(0) + first.slice(1).toLowerCase();
        return String(t).replace(/\[Name\]/g, first).replace(/\[He\/She\]/g, f ? 'She' : 'He').replace(/\[he\/she\]/g, f ? 'she' : 'he').replace(/\[his\/her\]/g, f ? 'her' : 'his').replace(/\[His\/Her\]/g, f ? 'Her' : 'His').replace(/\[him\/her\]/g, f ? 'her' : 'him').replace(/\[subjects?\]/g, r.lowest ? r.lowest.name : 'weaker subjects'); }
      function draw() { E.call('exams.remarks', { sectionId: Q.sectionId, term: Q.term }).then(function (d) { D = d; if (at >= d.rows.length) at = 0; show(); }); }
      function save(then) { var r = D.rows[at]; if (!r) return; r.text = $('#rt', v).value; E.call('exams.saveRemarks', { sectionId: Q.sectionId, term: Q.term, rows: [{ studentId: r.studentId, text: r.text }] }, null, 'Saved').then(then || function () {}); }
      function show() {
        var r = D.rows[at];
        if (!r) { $('#sh', v).innerHTML = '<div class="card muted">No students with results yet.</div>'; return; }
        var chip = function (t, c) { return '<span class="pill ' + c + '">' + t + '</span>'; };
        var ini = String(r.name).split(/\s+/).map(function (x) { return x.charAt(0); }).join('').slice(0, 2);
        var sec = (E.allSections().filter(function (x) { return x[0] === Q.sectionId; })[0] || [])[1] || '';
        $('#sh', v).innerHTML = '<section class="card row" style="justify-content:space-between"><div class="row" style="gap:12px"><span class="avatar" style="background:#fde8e9;color:#B3141B">' + esc(ini) + '</span><div><b style="font:800 18px Montserrat,sans-serif">' + esc(String(r.name).toUpperCase()) + '</b><div class="muted small">' + esc(sec) + ' · Roll ' + esc(r.rollNo) + ' · ' + (Q.term === 'T1' ? 'Term 1' : 'Term 2 (final)') + ' · ' + (at + 1) + ' of ' + D.rows.length + '</div></div></div><div class="row" style="gap:6px">' +
          chip((Q.term === 'T1' ? 'Term 1 ' : 'Final ') + r.pct + '% · ' + esc(r.grade || ''), 'b') + (r.growth != null ? chip((r.growth >= 0 ? '▲ +' : '▼ ') + r.growth + ' since Term 1', r.growth >= 0 ? 'g' : 'r') : '') + (r.attendancePct != null ? chip('Attendance ' + r.attendancePct + '%', 'y') : '') + (r.best ? chip('Best: ' + esc(r.best.name) + ' ' + r.best.pct, 'g') : '') + (r.lowest ? chip('Lowest: ' + esc(r.lowest.name) + ' ' + r.lowest.pct, 'r') : '') + '</div></section>' +
          '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Suggested for ' + esc(fillName('[Name]', r)) + ' — tick one or more</h2><span class="muted small">worked out from marks, progress and attendance</span></div><div class="grid g2" style="gap:8px;margin-top:10px">' + r.suggestions.map(function (t, i) { var on = r.text.indexOf(t) >= 0; return '<label class="sug' + (on ? ' on' : '') + '"><input type="checkbox" data-sg="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(t) + '</span></label>'; }).join('') + '</div></section>' +
          '<section class="card"><div class="muted small">Remark that will print on the report card (you can edit the words)</div><textarea id="rt" rows="3" maxlength="400" style="margin-top:6px">' + esc(r.text) + '</textarea><div class="row" style="justify-content:space-between;margin-top:8px"><span class="muted small" id="cc"></span><div class="row"><button class="btn" id="pv"' + (at ? '' : ' disabled') + '>Previous student</button><button class="btn primary" id="nx">' + (at < D.rows.length - 1 ? 'Save &amp; next student' : 'Save') + '</button></div></div></section>' +
          '<section class="card row" style="justify-content:space-between"><div><b>Whole class at once</b><div class="muted small">Fill every blank remark with the suggestions, then change only the ones you want.</div></div><button class="btn" id="fill2">Fill all with suggestions</button></section>' +
          '<section class="card"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">All remarks · ' + D.bank.reduce(function (a, g) { return a + g.remarks.length; }, 0) + '</h2><div class="muted small">Name, He/She and his/her are filled in by themselves. The Principal can add or edit remarks in Settings.</div></div><input id="rq" placeholder="Search remarks" style="width:220px"></div><div class="bank" id="bk">' +
          D.bank.map(function (g) { return '<div class="bg"><div class="bh">' + esc(g.group.toUpperCase()) + ' <span class="muted">' + g.remarks.length + '</span></div>' + g.remarks.map(function (t) { return '<div class="br"><span>' + esc(t) + '</span><button class="btn small" data-add="' + esc(t) + '">+ Add</button></div>'; }).join('') + '</div>'; }).join('') + '</div></section>';
        var ta = $('#rt', v), cc = function () { $('#cc', v).textContent = ta.value.length + ' of 160 characters' + (ta.value.length > 160 ? ' — too long for the card' : ' · fits on the card'); $('#cc', v).style.color = ta.value.length > 160 ? 'var(--red)' : ''; };
        ta.oninput = cc; cc();
        $$('[data-sg]', v).forEach(function (c) { c.onchange = function () { var t = r.suggestions[+c.getAttribute('data-sg')]; c.closest('label').classList.toggle('on', c.checked); ta.value = c.checked ? (ta.value.trim() ? ta.value.trim() + ' ' : '') + t : ta.value.replace(t, '').replace(/\s+/g, ' ').trim(); cc(); }; });
        $$('[data-add]', v).forEach(function (b) { b.onclick = function () { ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + fillName(b.getAttribute('data-add'), r); cc(); }; });
        $('#rq', v).oninput = function () { var q = this.value.toLowerCase(); $$('.br', v).forEach(function (x) { x.hidden = q && x.textContent.toLowerCase().indexOf(q) < 0; }); };
        $('#pv', v).onclick = function () { save(function () { at--; show(); }); };
        $('#nx', v).onclick = function () { save(function () { if (at < D.rows.length - 1) { at++; show(); window.scrollTo(0, 0); } }); };
        $('#fill2', v).onclick = function () { $('#fill', v).click(); };
      }
      draw();
      $('#save', v).onclick = function () { save(); };
      $('#fill', v).onclick = function () { E.call('exams.saveRemarks', { sectionId: Q.sectionId, term: Q.term, fillBlanks: true }, this, 'Blank remarks filled').then(draw); };
    });
  };

  /* ---------- results & award roll ---------- */
  VIEWS.results = function (v) {
    mine().then(function (m) {
      v.innerHTML = E.page('Exams', 'Results & award roll', '<button class="btn" id="xl">Excel</button><button class="btn dark" id="pr">Print (A4 landscape)</button>', 'Pass mark 33 % in every subject. Rank only when every subject is passed; equal % share a rank.') + pick(v, m, false) + '<div id="sh" class="card">Loading…</div>';
      wirePick(v, function () { VIEWS.results(v); });
      E.call('exams.awardRoll', { sectionId: Q.sectionId, term: Q.term }).then(function (d) {
        var cols = ['Roll', 'Name'].concat(d.subjects.map(function (s) { return s.name; }), ['Total', '%', 'Grade', 'Rank']);
        var body = d.rows.map(function (r) { return [esc(r.rollNo), esc(r.name)].concat(d.subjects.map(function (s) { var x = r.subjects.filter(function (y) { return y.id === s.id; })[0]; return !x ? '<span class="muted">NA</span>' : x.total == null ? '' : '<span class="' + (x.fail ? 'grade low' : '') + '">' + x.total + '</span>'; }), [r.total + '/' + r.outOf, '<b style="color:' + (r.passed ? 'inherit' : 'var(--red)') + '">' + r.pct + '</b>', '<span class="grade' + (r.passed ? '' : ' low') + '">' + esc(r.grade) + '</span>', '<b>' + esc(r.rank) + '</b>']); });
        body.push({ attrs: 'style="background:#fbf8f6"', cells: ['', '<b>Highest / avg / pass %</b>'].concat(d.summary.map(function (s) { return '<span class="small">' + s.highest + ' / ' + s.average + ' / ' + s.passPct + '%</span>'; }), ['', '', '', '']) });
        $('#sh', v).innerHTML = '<h2>' + esc(d.title) + ' — ' + (Q.term === 'T1' ? 'Term 1' : 'Final') + '</h2>' + E.table(cols, body, { cls: 'sheet' });
        $('#xl', v).onclick = function () { E.xlsx('Award roll ' + d.title, 'Award roll', cols, d.rows.map(function (r) { return [r.rollNo, r.name].concat(d.subjects.map(function (s) { var x = r.subjects.filter(function (y) { return y.id === s.id; })[0]; return x ? (x.total == null ? '' : x.total) : 'NA'; }), [r.total, r.pct, r.grade, r.rank]); }), ['Roll']); };
        /* Approved design "Award roll (A4 landscape)". */
        $('#pr', v).onclick = function () {
          var sch = S.boot.settings.__school || schoolOf(), short = function (n) { return String(n).replace('Mathematics', 'Maths').replace('Social Science', 'S. Sci.').replace('General Knowledge', 'G.K.').replace('Moral Science', 'Moral Sc.').replace('Information Technology', 'I.T.'); };
          var maxOf = function (sid) { for (var i = 0; i < d.rows.length; i++) { var x = d.rows[i].subjects.filter(function (y) { return y.id === sid; })[0]; if (x && x.max) return x.max; } return ''; };
          var red = 'background:#fde8e9;color:#B3141B;font-weight:800';
          var head = '<tr><th>Roll</th><th>Adm.</th><th style="text-align:left">Student</th>' + d.subjects.map(function (s) { return '<th class="tc">' + esc(short(s.name)) + '<div class="mx">' + maxOf(s.id) + '</div></th>'; }).join('') + '<th class="tc">Total<div class="mx">' + ((d.rows[0] || {}).outOf || '') + '</div></th><th class="tc">%</th><th class="tc">Grade</th><th class="tc">Rank</th></tr>';
          var rows = d.rows.map(function (r) { return '<tr><td class="tc">' + esc(r.rollNo) + '</td><td class="tc">' + esc(r.admissionNo || '') + '</td><td><b>' + esc(String(r.name).toUpperCase()) + '</b></td>' + d.subjects.map(function (s) { var x = r.subjects.filter(function (y) { return y.id === s.id; })[0]; return '<td class="tc" style="' + (x && x.fail ? red : '') + '">' + (!x ? 'NA' : x.total == null ? '' : x.total) + '</td>'; }).join('') + '<td class="tc"><b>' + r.total + '</b></td><td class="tc" style="' + (r.passed ? '' : 'color:#B3141B;font-weight:700') + '">' + (r.pct != null ? Number(r.pct).toFixed(2) : '') + '</td><td class="tc">' + esc(r.grade) + '</td><td class="tc"><b>' + (typeof r.rank === 'number' ? r.rank : '–') + '</b></td></tr>'; }).join('');
          var sum = function (lab, k, pc) { return '<tr style="background:#fbf8f6"><td colspan="3"><b>' + lab + '</b></td>' + d.summary.map(function (s) { return '<td class="tc">' + (s[k] === '' ? '' : s[k] + (pc ? '%' : '')) + '</td>'; }).join('') + '<td colspan="4"></td></tr>'; };
          var passed = d.rows.filter(function (r) { return r.passed; }).length, avg = d.rows.length ? Math.round(d.rows.reduce(function (a, r) { return a + (Number(r.pct) || 0); }, 0) / d.rows.length * 100) / 100 : 0;
          var tops = d.rows.filter(function (r) { return typeof r.rank === 'number'; }).sort(function (a, b) { return a.rank - b.rank; }).slice(0, 3);
          var html = '<div class="ar"><div style="display:flex;align-items:center;gap:12px;border-bottom:2.5px solid #B3141B;padding-bottom:8px"><img src="' + E.logo() + '" style="width:54px;height:54px"><div style="flex:1"><div style="font:800 19px Montserrat,sans-serif;color:#B3141B">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</div><div style="font-size:10.5px">' + esc(sch.address || '') + ' · Affiliated to CBSE, New Delhi (Aff. No. ' + esc(sch.affiliation || '') + ')</div></div><div style="text-align:right"><div style="font:900 15px Montserrat,sans-serif;letter-spacing:.06em">AWARD ROLL</div><div style="font-size:11px">' + esc(d.title) + ' · ' + (Q.term === 'T1' ? 'Term 1' : 'Term 2 (final)') + ' · ' + esc(E.S.boot.settings.currentSession) + '</div></div></div>' +
            '<table class="m"><thead>' + head + '</thead><tbody>' + rows + sum('Highest', 'highest') + sum('Average', 'average') + sum('Pass %', 'passPct', 1) + '</tbody></table>' +
            '<div style="display:flex;gap:12px;font-size:11px;margin-top:auto;align-items:flex-end"><div style="flex:1;display:flex;gap:16px;flex-wrap:wrap"><span><b>Students</b> ' + d.rows.length + '</span><span><b>Passed</b> ' + passed + '</span><span style="color:#B3141B"><b>Below 33% in a subject</b> ' + (d.rows.length - passed) + '</span><span><b>Class average</b> ' + avg.toFixed(2) + '%</span>' + (tops.length ? '<span><b>Toppers</b> ' + tops.map(function (t, i) { return (i + 1) + '. ' + esc(String(t.name).toUpperCase()) + (i === 0 ? ' (' + t.pct + '%)' : ''); }).join(' · ') + '</span>' : '') + '</div><div style="display:flex;gap:30px;font-size:10px;text-align:center"><div style="border-top:1px solid #1A1414;padding-top:3px;width:120px">Class Teacher</div><div style="border-top:1px solid #1A1414;padding-top:3px;width:120px">Principal</div></div></div>' +
            '<div style="font-size:9.5px;color:#7a6e6b">Red cell = below 33% in that subject; such students get no rank ("–"). Equal totals share a rank.</div></div>';
          E.printDoc('Award roll ' + d.title, html, '@page{size:A4 landscape;margin:0}.ar{width:297mm;min-height:209mm;box-sizing:border-box;padding:24px 28px;display:flex;flex-direction:column;gap:10px}table.m{width:100%;border-collapse:collapse}table.m th{background:#1A1414;color:#fff;font-size:10px;padding:5px 5px;border:0}table.m td{font-size:11px;padding:5px 6px;border:0;border-bottom:1px solid #eee5df}table.m .tc{text-align:center}.mx{font-weight:500;opacity:.7;font-size:8.5px}', true);
        };
      });
    });
  };
  function schoolOf() { var s = S.boot.settings; return { name: s.schoolName, address: s.address, affiliation: s.cbseAffiliationNo, schoolCode: s.cbseSchoolCode, udise: s.udiseNo, tagline: s.tagline, website: s.website, phone: s.phone, email: s.email }; }
  E.schoolOf = schoolOf;

  /* ---------- print centre: report cards, desk slips, admit cards ---------- */
  /* Approved design: "Final report card — Term 1 + Term 2 (A4)" on the canvas. */
  var RC_CSS = '@page{size:A4;margin:0}body{font-size:11px}.rcp{width:210mm;height:297mm;box-sizing:border-box;background:#fff;position:relative;overflow:hidden;display:flex;flex-direction:column;page-break-after:always}' +
    '.k{color:#7a6e6b;margin-right:6px;font-size:9.5px}.tag{font:800 10px Inter,sans-serif;padding:3px 9px;border-radius:99px}' +
    'table.m{width:100%;border-collapse:separate;border-spacing:0}table.m th{color:#fff;font-size:9.5px;padding:4px 4px;font-weight:700;border:0}table.m td{font-size:11px;padding:4.2px 5px;border:0;border-bottom:1px solid #f1e9e3}table.m .tc{text-align:center}.mx{font-weight:500;opacity:.75;font-size:8px}' +
    '.st{border-radius:12px;padding:6px 10px;display:flex;flex-direction:column;gap:1px}.st small{font:800 8.5px Inter,sans-serif;letter-spacing:.08em;opacity:.85}.st b{font:800 18px Montserrat,sans-serif}.st b span{font-size:10px;opacity:.7;margin-left:2px}.st i{font-style:normal;font-size:9.5px;opacity:.85}' +
    '.held{position:absolute;top:42%;left:8%;right:8%;text-align:center;font:900 40px Montserrat;color:rgba(179,20,27,.22);transform:rotate(-14deg);z-index:5}';
  var SUBCOL = ['#e4572e', '#f3a712', '#29335c', '#7fa650', '#669bbc', '#a4036f', '#6a0dad', '#2a9d8f', '#e76f51', '#457b9d', '#bc6c25'];
  var GRADE_COL = { A1: ['#dcf3e4', '#0f7a3f'], A2: ['#e3f5e9', '#2e8b57'], B1: ['#e1edfa', '#1f6fbf'], B2: ['#e9f1fb', '#3d7fd0'], C1: ['#fff0d6', '#b36b00'], C2: ['#fff5df', '#c98a12'], D: ['#ffe9d6', '#c2410c'], E: ['#fde4e4', '#8f1016'], E1: ['#fde4e4', '#8f1016'], E2: ['#fde4e4', '#8f1016'] };
  function gBadge(g) { if (!g) return ''; var c = GRADE_COL[g] || ['#eee', '#333']; return '<span style="display:inline-block;min-width:26px;padding:2px 6px;border-radius:99px;background:' + c[0] + ';color:' + c[1] + ';font-weight:800;font-size:10px">' + esc(g) + '</span>'; }
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + '<sup>' + (s[(v - 20) % 10] || s[v] || s[0]) + '</sup>'; }
  function initialsOf(n) { return String(n || '').split(/\s+/).filter(String).map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function nextClassName(cls) { var all = E.L().classes, i = all.map(function (c) { return c.name; }).indexOf(cls); return i >= 0 && all[i + 1] ? all[i + 1].name : ''; }
  function reportHtml(d, c, photo) {
    var r = c.result, t1 = c.term1, fin = d.term === 'T2';
    var terms = d.items.filter(function (t) { return fin ? true : t.id === 'T1'; });
    var res = function (tid) { return tid === 'T1' && fin ? t1 : r; };
    var sub = function (rr, id) { return rr ? rr.subjects.filter(function (x) { return x.id === id; })[0] : null; };
    var head = '<tr><th rowspan="2" style="text-align:left;background:#1A1414;border-top-left-radius:10px">Subject</th>' + terms.map(function (t, i) { var last = i === terms.length - 1; return '<th colspan="' + (t.items.length + 1 + (last ? 1 : 0)) + '" class="tc" style="background:' + (t.id === 'T1' ? '#163a69' : '#8e0f15') + (last ? ';border-top-right-radius:10px' : '') + '">' + (t.id === 'T1' ? 'TERM 1' : 'TERM 2 · FINAL RESULT') + '</th>'; }).join('') + '</tr><tr>' +
      terms.map(function (t, i) { var bg = t.id === 'T1' ? '#1f4e8c' : '#B3141B', last = i === terms.length - 1, tot = t.items.reduce(function (a, x) { return a + Number(x.max); }, 0); return t.items.map(function (x) { return '<th class="tc" style="background:' + bg + '">' + esc(x.name.replace('Notebook / Project', 'NB').replace('Subject Enrichment', 'SE').replace(/-/g, '')) + '<div class="mx">' + x.max + '</div></th>'; }).join('') + '<th class="tc" style="background:' + bg + '">Total<div class="mx">' + tot + '</div></th>' + (last ? '<th class="tc" style="background:' + bg + '">Grade</th>' : ''); }).join('') + '</tr>';
    var rows = r.subjects.map(function (s, si) {
      var col = SUBCOL[si % SUBCOL.length];
      return '<tr style="background:' + (si % 2 ? '#fdf8f3' : '#fff') + '"><td><span style="display:inline-block;width:7px;height:7px;border-radius:2px;background:' + col + ';margin-right:6px"></span><b>' + esc(s.name) + '</b></td>' + terms.map(function (t, i) {
        var x = sub(res(t.id), s.id), t2 = t.id !== 'T1', last = i === terms.length - 1;
        return t.items.map(function (it) { var v = x ? x.values[it.key] : ''; return '<td class="tc"' + (t2 ? ' style="background:#fff3f3"' : '') + '>' + esc(v === '' || v == null ? '–' : v) + '</td>'; }).join('') +
          '<td class="tc" style="background:' + (t2 ? '#ffe3e4' : '#eef4fb') + ';font-weight:800;color:' + (x && x.fail ? '#B3141B' : t2 ? '#8e0f15' : '#1f4e8c') + '">' + esc(x && x.total != null ? x.total : '–') + '</td>' + (last ? '<td class="tc">' + gBadge(x ? x.grade : '') + '</td>' : '');
      }).join('') + '</tr>';
    }).join('');
    var att = c.sessionAttendance, attPct = att.working ? Math.round(att.present / att.working * 1000) / 10 : 0, a1 = t1 ? t1.attendance : null, a2 = r.attendance;
    var co = d.coAreas.map(function (a, i) { var g = c.co.grades[a.key], t1g = c.coT1 ? c.coT1.grades[a.key] : null, col = function (x) { return x === 'A' ? '#0f7a3f' : x === 'B' ? '#b36b00' : '#B3141B'; }, cell = function (x) { return x ? '<span style="color:' + col(x) + ';font-weight:600">' + esc(a[x]) + '</span>' : '–'; };
      return '<tr style="background:' + (i % 2 ? '#faf6ff' : '#fff') + '"><td><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + SUBCOL[i % SUBCOL.length] + ';margin-right:7px"></span>' + esc(a.name) + '</td>' + (fin ? '<td class="tc">' + cell(t1g) + '</td>' : '') + '<td class="tc">' + cell(g) + '</td></tr>'; }).join('') +
      '<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#B3141B;margin-right:7px"></span>Interest</td>' + (fin ? '<td class="tc"><span style="color:#6b2fb3;font-weight:600">' + esc(c.coT1 ? c.coT1.interest : '') + '</span></td>' : '') + '<td class="tc"><span style="color:#6b2fb3;font-weight:600">' + esc(c.co.interest) + '</span></td></tr>';
    var growth = fin && t1 && t1.outOf ? Math.round((r.pct - t1.pct) * 10) / 10 : null;
    var rk = c.rankChange == null ? '' : c.rankChange > 0 ? '<b style="color:#0f7a3f">▲ Up ' + c.rankChange + ' place' + (c.rankChange > 1 ? 's' : '') + '</b>' : c.rankChange < 0 ? '<b style="color:#B3141B">▼ Down ' + (-c.rankChange) + ' place' + (c.rankChange < -1 ? 's' : '') + '</b>' : '<b style="color:#7a6e6b">= Same rank</b>';
    var nxt = nextClassName(d.className);
    var resultTile = fin ? '<div class="st" style="background:' + (r.passed ? '#dcf3e4;color:#0f7a3f' : '#fde4e4;color:#8f1016') + '"><small>RESULT</small><b style="font-size:13px;line-height:1.15">' + (r.passed ? (nxt ? 'PROMOTED<br>TO ' + esc(nxt.toUpperCase()) : 'PASSED') : 'NOT PASSED') + '</b></div>' : '<div class="st" style="background:#dcf3e4;color:#0f7a3f"><small>ATTENDANCE</small><b>' + attPct + '%</b><i>' + att.present + ' of ' + att.working + ' days</i></div>';
    var maxBar = 70;
    var bars = r.subjects.map(function (s, si) { var x1 = sub(t1, s.id), col = SUBCOL[si % SUBCOL.length], h = function (x) { return x && x.pct != null ? Math.max(2, x.pct / 100 * maxBar) : 2; }; return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px"><div style="font-size:7.5px;font-weight:800;color:' + col + '">' + esc(s.total != null ? Math.round(s.pct) : '') + '</div><div style="height:' + maxBar + 'px;display:flex;align-items:flex-end;gap:2px">' + (fin ? '<div style="width:8px;height:' + h(x1) + 'px;background:' + col + ';opacity:.35;border-radius:3px 3px 0 0"></div>' : '') + '<div style="width:8px;height:' + h(s) + 'px;background:' + col + ';border-radius:3px 3px 0 0"></div></div><div style="font-size:7px;color:#4a403d;text-align:center;line-height:1.1;height:16px">' + esc(s.name.replace('Social Science', 'S. Sci.').replace('General Knowledge', 'G.K.').replace('Mathematics', 'Maths').replace('Moral Science', 'Moral Sc.').replace('Information Technology', 'I.T.')) + '</div></div>'; }).join('');
    var logo = E.logo();
    return '<div class="rcp">' + (c.held ? '<div class="held">HELD — FEES DUE</div>' : '') +
      '<div style="height:8px;background:linear-gradient(90deg,#B3141B 0%,#B3141B 55%,#FFD200 55%,#FFD200 78%,#1f4e8c 78%)"></div>' +
      '<svg width="260" height="260" viewBox="0 0 260 260" style="position:absolute;right:-100px;top:-100px;opacity:.12"><circle cx="130" cy="130" r="120" fill="#FFD200"/><circle cx="130" cy="130" r="78" fill="#fff"/><circle cx="130" cy="130" r="50" fill="#B3141B"/></svg>' +
      '<svg width="220" height="220" viewBox="0 0 220 220" style="position:absolute;left:-120px;bottom:60px;opacity:.08"><circle cx="110" cy="110" r="100" fill="#1f4e8c"/></svg>' +
      '<img src="' + logo + '" alt="" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:420px;opacity:.04">' +
      '<div style="padding:14px 30px 16px;display:flex;flex-direction:column;gap:7px;flex:1;position:relative">' +
      '<div style="display:flex;gap:12px;align-items:center;padding-bottom:5px;border-bottom:2px dashed #f0c8ca"><img src="' + logo + '" alt="" style="width:68px;height:68px"><div style="flex:1"><div style="font:800 33px Montserrat,sans-serif;color:#B3141B;line-height:1.1;white-space:nowrap">CHRIST CHURCH DIOCESAN SCHOOL,</div><div style="font:800 33px Montserrat,sans-serif;color:#B3141B;line-height:1.15">KHAGAUL</div><div style="font-size:10.5px;margin-top:2px">' + esc(d.school.address) + '</div><div style="font-size:10.5px;font-weight:600">Affiliated to CBSE, New Delhi (Aff. No. ' + esc(d.school.affiliation) + ')</div></div></div>' +
      '<div style="display:flex;justify-content:center"><div style="background:linear-gradient(90deg,#B3141B,#d63a40);color:#fff;font:900 12px Montserrat,sans-serif;letter-spacing:.14em;padding:4px 22px;border-radius:99px;box-shadow:0 3px 0 #FFD200">PERFORMANCE REPORT ' + esc(d.session) + (fin ? '' : ' · TERM 1') + '</div></div>' +
      '<div style="display:grid;grid-template-columns:76px 1fr;gap:14px;background:linear-gradient(135deg,#fff8dc 0%,#fff 70%);border:1px solid #f3e3a6;border-radius:14px;padding:8px 14px">' + (photo ? '<img src="' + photo + '" style="width:76px;height:90px;border-radius:12px;border:3px solid #FFD200;object-fit:cover;box-sizing:border-box">' : '<div style="width:76px;height:90px;border-radius:12px;background:#fde8e9;border:3px solid #FFD200;display:flex;align-items:center;justify-content:center;font:900 24px Montserrat;color:#B3141B;box-sizing:border-box">' + esc(initialsOf(c.student.name)) + '</div>') +
      '<div><div style="font:900 22px Montserrat,sans-serif">' + esc(c.student.name) + '</div><div style="display:flex;gap:6px;margin:4px 0 6px;flex-wrap:wrap"><span class="tag" style="background:#B3141B;color:#fff">' + esc(d.className + ' – ' + d.section) + '</span><span class="tag" style="background:#1f4e8c;color:#fff">Roll ' + esc(c.student.rollNo) + '</span><span class="tag" style="background:#FFD200;color:#1A1414">Adm. ' + esc(c.student.admissionNo) + '</span>' + (c.student.house ? '<span class="tag" style="background:#dbe7fb;color:#1f4e8c">' + esc(c.student.house) + ' House</span>' : '') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;font-size:10.5px"><div><span class="k">Father</span>' + esc(String(c.student.father || '').toUpperCase()) + '</div><div><span class="k">Date of birth</span>' + esc(String(c.student.dob || '').split('-').reverse().join('-')) + '</div><div><span class="k">Mother</span>' + esc(String(c.student.mother || '').toUpperCase()) + '</div><div><span class="k">Mobile</span>' + esc(String(c.student.mobile || '').replace(/^(\d{2})\d{6}(\d{2})$/, '$1XXXXXX$2')) + '</div></div></div></div>' +
      '<table class="m"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>' +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px">' +
        (fin && t1 ? '<div class="st" style="background:#eef4fb;color:#1f4e8c"><small>TERM 1</small><b>' + t1.total + '<span>/' + t1.outOf + '</span></b><i>' + t1.pct + '% · Grade ' + esc(t1.grade) + '</i><i style="font-weight:800">Rank ' + (typeof t1.rank === 'number' ? ord(t1.rank) : '–') + '</i></div>' : '') +
        '<div class="st" style="background:#ffe9ea;color:#8e0f15"><small>' + (fin ? 'FINAL MARKS' : 'TERM 1 MARKS') + '</small><b>' + r.total + '<span>/' + r.outOf + '</span></b><i>' + (fin ? 'Term 2' : 'Term 1') + '</i></div>' +
        '<div class="st" style="background:#fff4c7;color:#7a5600"><small>PERCENTAGE</small><b>' + r.pct + '%</b><i>Grade ' + esc(r.grade) + '</i></div>' +
        '<div class="st" style="background:#efe6fb;color:#6b2fb3"><small>RANK IN CLASS</small><b>' + (typeof r.rank === 'number' ? ord(r.rank) : '–') + '</b><i>of ' + d.cards.length + ' students</i></div>' + resultTile + (fin ? '' : '<div></div>') + '</div>' +
      '<div style="display:grid;grid-template-columns:' + (fin ? '1.35fr 1fr' : '1fr') + ';gap:8px"><div style="display:flex;gap:10px;align-items:center;background:' + (c.remarkLow ? '#fff5f5;border-left:5px solid #B3141B' : '#f6fbf7;border-left:5px solid #2e9d55') + ';border-radius:8px;padding:7px 12px;font-size:11px;line-height:1.4"><b style="color:' + (c.remarkLow ? '#B3141B' : '#0f7a3f') + '">Remark</b><span style="' + (c.remarkLow ? 'color:#B3141B' : '') + '">' + esc(c.remark) + '</span></div>' +
        (fin && t1 ? '<div style="background:#fffbea;border:1px solid #f3e3a6;border-radius:8px;padding:6px 11px;font-size:10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="color:#7a5600">Progress from Term 1 to Term 2</b><b style="color:' + (growth >= 0 ? '#0f7a3f' : '#B3141B') + ';font-size:12px">' + (growth >= 0 ? '▲ +' : '▼ ') + growth + '% marks</b></div><div style="position:relative;height:10px;border-radius:99px;background:#efe7d0;margin:6px 0 3px;overflow:hidden"><div style="position:absolute;left:0;top:0;bottom:0;width:' + Math.min(t1.pct, r.pct) + '%;background:#9bb8e0"></div><div style="position:absolute;left:' + Math.min(t1.pct, r.pct) + '%;top:0;bottom:0;width:' + Math.abs(growth || 0) + '%;background:' + (growth >= 0 ? 'linear-gradient(90deg,#2e9d55,#7ed39b)' : '#e86b70') + '"></div></div><div style="display:flex;justify-content:space-between;color:#4a403d"><span>Term 1 · ' + t1.pct + '%</span><span>Term 2 · ' + r.pct + '%</span></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px;padding-top:5px;border-top:1px dashed #ead9a0"><span><b style="color:#7a5600">Rank</b> &nbsp;<span style="background:#e1edfa;color:#1f4e8c;border-radius:99px;padding:1px 7px;font-weight:800">' + (typeof t1.rank === 'number' ? ord(t1.rank) : '–') + '</span> → <span style="background:#efe6fb;color:#6b2fb3;border-radius:99px;padding:1px 7px;font-weight:800">' + (typeof r.rank === 'number' ? ord(r.rank) : '–') + '</span></span>' + rk + '</div></div>' : '') + '</div>' +
      '<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:10px"><table class="m"><thead><tr><th style="text-align:left;background:#6b2fb3;border-top-left-radius:10px">Co-scholastic</th>' + (fin ? '<th class="tc" style="background:#1f4e8c">Term 1</th>' : '') + '<th class="tc" style="background:#B3141B;border-top-right-radius:10px">' + (fin ? 'Term 2' : 'Term 1') + '</th></tr></thead><tbody>' + co + '</tbody></table>' +
        '<div style="display:flex;flex-direction:column;gap:8px"><div style="border:1px solid #d8ecd9;background:#f6fbf7;border-radius:12px;padding:6px 12px;display:flex;gap:12px;align-items:center"><div style="width:56px;height:56px;border-radius:50%;background:conic-gradient(#2e9d55 0 ' + attPct + '%,#fde3e4 ' + attPct + '% 100%);display:flex;align-items:center;justify-content:center;flex:none"><div style="width:40px;height:40px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font:800 12px Montserrat;color:#0f7a3f">' + Math.round(attPct) + '%</div></div>' +
          '<div style="font-size:10.5px;flex:1"><b style="font-size:11.5px;color:#0f7a3f">Attendance</b> <span style="font-size:9px;color:#4a403d">(ring = whole session)</span><div style="display:grid;grid-template-columns:1fr auto auto auto;gap:1px 10px;margin-top:3px"><span></span><span class="k">Term 1</span><span class="k">' + (fin ? 'Term 2' : '') + '</span><span class="k" style="color:#0f7a3f;font-weight:800">Session</span>' +
          ['working', 'present'].map(function (k) { var t1v = fin ? (a1 ? a1[k] : 0) : a2[k], t2v = fin ? a2[k] : ''; return '<span>' + (k === 'working' ? 'Working days' : 'Present') + '</span><b>' + t1v + '</b><b>' + t2v + '</b><b style="color:#0f7a3f">' + att[k] + '</b>'; }).join('') + '<span>Absent</span><b>' + (fin ? (a1 ? a1.working - a1.present : 0) : a2.working - a2.present) + '</b><b>' + (fin ? a2.working - a2.present : '') + '</b><b style="color:#0f7a3f">' + (att.working - att.present) + '</b></div></div></div>' +
          '<div style="border:1px solid #eee5df;border-radius:12px;padding:8px 9px 4px;background:#fff"><div style="font-size:9px;font-weight:800;display:flex;justify-content:space-between"><span>Subject-wise marks</span><span style="color:#7a6e6b;font-weight:600">' + (fin ? 'light = Term 1 · dark = Term 2' : '% in each subject') + '</span></div><div style="display:flex;gap:2px;margin-top:5px">' + bars + '</div></div></div></div>' +
      '<div style="margin-top:auto;display:grid;grid-template-columns:1fr 1fr 1fr 1.5fr;gap:18px;font-size:10px;text-align:center;padding-top:40px"><div style="border-top:1.5px solid #1A1414;padding-top:4px">Date</div><div style="border-top:1.5px solid #1A1414;padding-top:4px">Class Teacher</div><div style="border-top:1.5px solid #1A1414;padding-top:4px">Parent</div><div style="border-top:1.5px solid #1A1414;padding-top:4px">Principal (Seal)</div></div></div>' +
      '<div style="height:8px;background:linear-gradient(90deg,#1f4e8c 0%,#1f4e8c 22%,#FFD200 22%,#FFD200 45%,#B3141B 45%)"></div></div>';
  }
  function photos(cards, getId) { return Promise.all(cards.map(function (c) { var id = getId(c); return id.has ? E.studentPhoto(id.id) : Promise.resolve(''); })); }
  E.studentPhoto = function (id) { return E.api('students.photo', { studentId: id }).then(function (r) { return r.ok && r.data ? r.data.dataUrl || '' : ''; }); };
  E.photos = photos;
  E.printReportCards = function (d, only) {
    var cards = d.cards.filter(function (c) { return !only || c.student.id === only; });
    photos(cards, function (c) { return { has: c.student.hasPhoto, id: c.student.id }; }).then(function (ph) { E.printDoc('Report cards ' + d.className + ' ' + d.section, cards.map(function (c, i) { return reportHtml(d, c, ph[i]); }).join(''), RC_CSS); });
  };
  /* Approved design "Exam print centre": print buttons on top, four counts, one row per student with fee hold / readiness / print. */
  VIEWS.printcentre = function (v) {
    mine().then(function (m) {
      v.innerHTML = E.page('Exams', 'Exam print centre', '', 'Cards for students with fees due are held until the Principal, VP or Administrator allow them. Teachers see no fee details.') + pick(v, m, false, '<label>Exam (for admit cards)<select id="xr"><option value="">Loading…</option></select></label>') +
        '<div class="pcact"><button id="ad"><b style="color:#B3141B">Admit cards</b><span>2 per A4, with photo</span></button><button id="ds"><b>Desk slips</b><span>8 per A4</span></button><button id="bl"><b>Blank mark list</b><span>per subject, for teachers</span></button><button id="rc"><b style="color:#B3141B">Report cards</b><span>one A4 each</span></button><button id="aw"><b>Award roll</b><span>A4 landscape + Excel</span></button><button id="rel"><b style="color:var(--green)">Results to parent app</b><span>after Principal’s OK</span></button></div>' +
        '<div class="tiles" id="cnt"></div><section class="card" id="sh">Loading…</section><p class="muted small">Students with fees due are held: their admit card / report card does not print and is not sent to the parent app until the Principal, VP or Administrator allow it (reason saved).</p>';
      wirePick(v, function () { VIEWS.printcentre(v); });
      var heads = S.user.superAdmin || S.user.kind === 'ad', D = null, A = null;
      E.call('exams.routines', {}).then(function (rs) { var sel = $('#xr', v); sel.innerHTML = E.opt(rs.filter(function (r) { return !Q.term || r.term === Q.term || !r.term; }).map(function (r) { return [r.id, r.name]; }), Q.routineId, rs.length ? '' : 'No routine yet'); if (!Q.routineId && rs.length) Q.routineId = sel.value; sel.onchange = function () { Q.routineId = sel.value; loadAdmit(); }; loadAdmit(); }).catch(function () {});
      function loadAdmit() { A = null; if (!Q.routineId) return draw(); E.call('exams.admitCards', { routineId: Q.routineId, sectionId: Q.sectionId }).then(function (r) { A = r; draw(); }).catch(function () { draw(); }); }
      function load() { E.call('exams.reportCards', { sectionId: Q.sectionId, term: Q.term }).then(function (d) { D = d; draw(); }).catch(function (r) { E.fail($('#sh', v), r); }); }
      function draw() {
        if (!D) return;
        var held = D.cards.filter(function (c) { return c.held; }), notDone = D.cards.filter(function (c) { return !c.result.complete; });
        $('#cnt', v).innerHTML = '<div class="tile"><span class="muted">Students</span><b>' + D.cards.length + '</b></div><div class="tile g"><span class="muted">Ready to print</span><b>' + D.cards.filter(function (c) { return !c.held && c.result.complete; }).length + '</b></div>' + (S.user.kind === 'te' ? '' : '<div class="tile r"><span class="muted">Held for fees</span><b>' + held.length + '</b></div>') + '<div class="tile y"><span class="muted">Marks not complete</span><b>' + notDone.length + '</b>' + (notDone.length ? '<a href="#/marksmonitor" class="small">See who has not finished</a>' : '') + '</div>';
        $('#sh', v).innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">' + esc(D.className + ' – ' + D.section) + ' · ' + D.cards.length + ' students</h2><input id="fq" placeholder="Search name or adm. no." style="width:240px"></div>' +
          E.table(S.user.kind === 'te' ? ['', 'Roll', 'Student', 'Ready?', 'Print'] : ['', 'Roll', 'Student', 'Fees', 'Ready?', 'Print'], D.cards.map(function (c) {
            var adm = A ? A.cards.filter(function (x) { return x.studentId === c.student.id; })[0] : null;
            var fee = c.heldAmount === undefined ? '' : c.held ? E.pill('Held — ' + E.rs(c.heldAmount) + ' due', 'r') : c.heldAmount ? E.pill('Allowed', 'b') : E.pill('Fees clear', 'g');
            var ready = (c.result.complete ? E.pill('Marks complete', 'g') : E.pill('Marks missing', 'y')) + (c.student.hasPhoto ? '' : ' ' + E.pill('No photo', 'y'));
            var pr = c.held ? (heads ? '<button class="btn small" data-allow="' + c.student.id + '">Allow anyway…</button> ' : '') + '<button class="btn small" data-one="' + c.student.id + '">Preview</button>' : (adm && !adm.held ? '<button class="btn small" data-adm="' + c.student.id + '">Admit card</button> ' : '') + '<button class="btn small" data-one="' + c.student.id + '">Report card</button>';
            return { attrs: 'data-q="' + esc((c.student.name + ' ' + c.student.admissionNo).toLowerCase()) + '"', cells: ['<input type="checkbox" data-ck="' + c.student.id + '" checked style="width:auto">', esc(c.student.rollNo), '<b>' + esc(String(c.student.name).toUpperCase()) + '</b><div class="muted small">' + esc(String(c.student.father || '').toUpperCase()) + '</div>'].concat(S.user.kind === 'te' ? [] : [fee]).concat([ready, pr]) };
          }));
        $('#fq', v).oninput = function () { var q = this.value.toLowerCase(); $$('tr[data-q]', v).forEach(function (tr) { tr.hidden = q && tr.getAttribute('data-q').indexOf(q) < 0; }); };
        $$('[data-one]', v).forEach(function (b) { b.onclick = function () { E.printReportCards(D, b.getAttribute('data-one')); }; });
        $$('[data-adm]', v).forEach(function (b) { b.onclick = function () { printAdmit([b.getAttribute('data-adm')]); }; });
        $$('[data-allow]', v).forEach(function (b) { b.onclick = function () { E.ask('Allow this student’s cards', E.fld('Reason (kept in the log)', E.inp('reason', '', 'required'), true), 'Allow').then(function (f) { if (!f || !f.reason) return; var id = b.getAttribute('data-allow'); E.call('exams.allowReport', { studentId: id, term: Q.term, reason: f.reason }, null, 'Allowed').then(function () { return Q.routineId ? E.call('exams.allowAdmit', { routineId: Q.routineId, studentId: id, reason: f.reason }) : null; }).then(function () { load(); loadAdmit(); }); }); }; });
      }
      function chosen() { return $$('[data-ck]', v).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-ck'); }); }
      function printAdmit(ids) {
        if (!A) { E.toast('Make the exam routine first (Exam routine).'); return; }
        var list = A.cards.filter(function (c) { return ids.indexOf(c.studentId) >= 0 && !c.held; });
        if (!list.length) { E.toast('No admit card to print — held ones need the Principal’s OK.'); return; }
        photos(list, function (c) { return { has: c.hasPhoto, id: c.studentId }; }).then(function (ph) {
          var card = function (c, i) { return '<div class="adc"><div style="display:flex;gap:10px;align-items:center;border-bottom:2px solid #B3141B;padding-bottom:6px"><img src="' + E.logo() + '" style="width:48px"><div style="flex:1;text-align:center"><div style="font:800 16px Montserrat,sans-serif;color:#B3141B">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</div><div style="font-size:10px">' + esc(A.school.address) + '</div></div></div><div style="text-align:center;margin:6px 0"><span style="background:#1A1414;color:#FFD200;font:900 11px Montserrat,sans-serif;letter-spacing:.12em;padding:3px 14px;border-radius:99px">ADMIT CARD</span><div style="font-weight:700;font-size:12px;margin-top:4px">' + esc(String(A.exam).toUpperCase()) + '</div></div>' +
            '<div style="display:flex;gap:12px"><div style="flex:1;display:grid;grid-template-columns:90px 1fr;row-gap:4px;font-size:12px"><span class="muted">Student</span><b>' + esc(String(c.name).toUpperCase()) + '</b><span class="muted">Father</span><span>' + esc(String(c.father || '').toUpperCase()) + '</span><span class="muted">Class</span><b>' + esc(A.className) + '</b><span class="muted">Roll / Adm.</span><b>' + esc(c.rollNo) + ' / ' + esc(c.admissionNo) + '</b></div><div style="width:26mm;height:31mm;border:1.5px solid #1A1414;border-radius:6px;background:' + (ph[i] ? 'url(' + ph[i] + ') center/cover' : '#f3eeea') + '"></div></div>' +
            '<table style="margin-top:6px"><tr><th>Date</th><th>Day</th><th>Paper</th></tr>' + A.papers.map(function (p) { return '<tr><td>' + E.d(p.date) + '</td><td>' + new Date(p.date).toLocaleDateString('en-IN', { weekday: 'short' }) + '</td><td>' + esc(p.subjects.join(' & ')) + '</td></tr>'; }).join('') + '</table>' +
            (A.timings.length ? '<div style="font-size:10.5px;margin-top:4px"><b>Timing:</b> ' + A.timings.map(function (t) { return esc(t.classes) + ' — ' + esc(t.time); }).join(' · ') + '</div>' : '') + '<div style="display:flex;justify-content:space-between;margin-top:auto;font-size:11px;font-weight:700"><span style="border-top:1px solid #1A1414;padding-top:2px;width:110px;text-align:center">Class Teacher</span><span style="border-top:1px solid #1A1414;padding-top:2px;width:110px;text-align:center">Principal</span></div></div>'; };
          var pages = []; for (var i = 0; i < list.length; i += 2) pages.push('<div class="adp pb">' + list.slice(i, i + 2).map(function (c, j) { return card(c, i + j); }).join('') + '</div>');
          E.printDoc('Admit cards', pages.join(''), '@page{size:A4;margin:0}.adp{width:210mm;height:297mm;box-sizing:border-box;padding:12mm;display:grid;grid-template-rows:1fr 1fr;gap:10mm}.adc{border:1.5px solid #1A1414;border-radius:8px;padding:10px 14px;display:flex;flex-direction:column;gap:4px}.adc table{width:100%;border-collapse:collapse}.adc td,.adc th{border:1px solid #e3d7cf;font-size:11px;padding:3px 6px}.muted{color:#7a6e6b}');
        });
      }
      load();
      $('#rc', v).onclick = function () { if (!D) return; var ids = chosen(); var d2 = Object.assign({}, D, { cards: D.cards.filter(function (c) { return ids.indexOf(c.student.id) >= 0; }) }); if (D.cards.some(function (c) { return c.held && ids.indexOf(c.student.id) >= 0; })) E.toast('Held cards print with “HELD — FEES DUE” across them.'); E.printReportCards(d2); };
      $('#ad', v).onclick = function () { printAdmit(chosen()); };
      $('#aw', v).onclick = function () { location.hash = '#/results'; };
      $('#bl', v).onclick = function () { location.hash = '#/marks'; E.toast('Choose the subject, then “Print blank sheet”.'); };
      $('#rel', v).onclick = function () { E.call('exams.release', { sectionId: Q.sectionId, term: Q.term }, this).then(function (r) { E.toast(r.released + ' released to the parent app' + (r.held ? ', ' + r.held + ' held' : '')); }); };
      /* Approved design "Exam desk slips": 8 per A4, exam name, father's name, roll / adm. no. / room typed by the office, no photo. */
      $('#ds', v).onclick = function () {
        var sec = E.L().sections.filter(function (s) { return s.id === Q.sectionId; })[0] || {}, ses = E.S.boot.settings.currentSession;
        E.ask('Desk slips', E.fld('Examination', E.inp('exam', (Q.term === 'T2' ? 'ANNUAL EXAMINATION ' : 'HALF-YEARLY EXAMINATION ') + ses)) + E.fld('Room no.', E.inp('room', '', 'placeholder="e.g. 12"')), 'Print').then(function (f) {
          if (!f) return;
          E.call('students.list', { sectionId: Q.sectionId, classId: sec.classId }).then(function (l) {
            var list = (l.students || l).slice().sort(function (a, b) { return (Number(a.rollNo) || 0) - (Number(b.rollNo) || 0); }), cls = E.allSections().filter(function (x) { return x[0] === Q.sectionId; })[0][1];
            var box = function (k, val, big) { return '<div style="border:1px solid #ccc;border-radius:4px;padding:4px 6px;text-align:center"><div style="font-size:8.5px;color:#555;font-weight:700;letter-spacing:.06em">' + k + '</div><div style="font:800 ' + (big ? '20px' : '16px;margin-top:3px') + ' Montserrat,sans-serif">' + esc(val || '') + '</div></div>'; };
            var slip = function (s) { return '<div class="ds"><div style="text-align:center;border-bottom:1px solid #1A1414;padding-bottom:6px"><div style="font:800 13px Montserrat,sans-serif;color:#B3141B">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</div><div style="font-size:10px;font-weight:600;margin-top:2px">' + esc(String(f.exam).toUpperCase()) + '</div><div style="display:inline-block;margin-top:4px;font:800 10px Inter,sans-serif;letter-spacing:.18em;border:1px solid #1A1414;padding:2px 10px">DESK SLIP</div></div>' +
              '<div style="display:grid;grid-template-columns:88px 1fr;row-gap:5px;font-size:11.5px"><span style="color:#555">Student</span><b>' + esc(String(s.name).toUpperCase()) + '</b><span style="color:#555">Father’s name</span><span>' + esc(String(s.fatherName || '').toUpperCase()) + '</span><span style="color:#555">Class</span><span><b>' + esc(cls) + '</b></span></div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:2px">' + box('ROLL NO.', s.rollNo, 1) + box('ADM. NO.', s.admissionNo) + box('ROOM', f.room) + '</div></div>'; };
            var pages = []; for (var i = 0; i < list.length; i += 8) pages.push('<div class="dsp pb">' + list.slice(i, i + 8).map(slip).join('') + '</div>');
            E.printDoc('Desk slips', pages.join(''), '@page{size:A4;margin:0}.dsp{width:210mm;height:297mm;box-sizing:border-box;padding:36px 34px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);gap:14px 16px}.ds{border:1.5px solid #1A1414;border-radius:6px;padding:10px 14px 12px;display:flex;flex-direction:column;gap:6px;box-sizing:border-box}');
          });
        });
      };
    });
  };

  /* ---------- who has finished ---------- */
  /* Approved design "Marks entry monitoring": one grid — class × subject, plus co-scholastic and remarks; who is behind; click a box for each assessment. */
  VIEWS.marksmonitor = function (v) {
    v.innerHTML = E.page('Exams', 'Marks & grades — who has finished?', '<select id="xt" style="width:auto">' + E.opt(TERMS, Q.term) + '</select>') + '<div class="tiles" id="mt"></div><section class="card" id="sh">Loading…</section><div class="split" style="grid-template-columns:1.3fr 1fr;align-items:start;margin-top:12px"><section class="card" id="bh"></section><section class="card" id="sel"><p class="muted">Click a box to see each assessment, who typed it and when.</p></section></div>';
    $('#xt', v).onchange = function () { Q.term = this.value; VIEWS.marksmonitor(v); };
    E.call('exams.monitor', { term: Q.term }).then(function (d) {
      var names = []; d.rows.forEach(function (r) { r.subjects.forEach(function (x) { if (names.indexOf(x.name) < 0) names.push(x.name); }); });
      var all = 0, done = 0, prog = 0, none = 0; d.rows.forEach(function (r) { r.subjects.forEach(function (x) { all++; if (x.pct === 100) done++; else if (x.filled) prog++; else none++; }); });
      $('#mt', v).innerHTML = '<div class="tile"><span class="muted">Mark sheets</span><b>' + all + '</b><span class="muted small">class-section × subject</span></div><div class="tile g"><span class="muted">Completed</span><b>' + done + ' <small>' + (all ? Math.round(done / all * 100) : 0) + '%</small></b><span class="bar"><i style="width:' + (all ? done / all * 100 : 0) + '%"></i></span></div><div class="tile y"><span class="muted">In progress</span><b style="color:#9a6400">' + prog + '</b><span class="muted small">some students still blank</span></div><div class="tile r"><span class="muted">Not started</span><b>' + none + '</b><span class="muted small">no marks typed yet</span></div>';
      var short = function (n) { return String(n).replace('Mathematics', 'Maths').replace('Social Science', 'S. Sci.').replace('General Knowledge', 'G.K.').replace('Moral Science', 'Moral Sc.').replace('Information Technology', 'I.T.'); };
      var cell = function (pct, filled, key, lock) { return '<td><button class="mc ' + (pct === 100 ? 'd' : filled ? 'p' : 'n') + '" data-cell="' + key + '">' + (pct === 100 ? '✓ Done' + (lock ? ' 🔒' : '') : filled ? pct + '%<i style="width:' + pct + '%"></i>' : 'Not started') + '</button></td>'; };
      $('#sh', v).innerHTML = '<div class="row" style="justify-content:space-between"><h2 style="margin:0">Class × subject — ' + (Q.term === 'T1' ? 'Term 1' : 'Term 2') + ' (all assessments)</h2><span class="muted small">click a box to see each assessment, who typed it and when</span></div><div class="tablebox"><table class="sheet mon"><thead><tr><th>Class</th>' + names.map(function (n) { return '<th>' + esc(short(n)) + '</th>'; }).join('') + '<th class="pu">Co-scholastic</th><th class="pu">Remarks</th></tr></thead><tbody>' +
        d.rows.map(function (r, ri) { return '<tr><td><b>' + esc(r.name) + '</b>' + (r.locked ? ' 🔒' : '') + '<div class="muted small">Class teacher: ' + esc(r.classTeacher || '—') + '</div></td>' + names.map(function (n) { var j = -1; r.subjects.forEach(function (x, k) { if (x.name === n) j = k; }); return j < 0 ? '<td class="muted" style="text-align:center">—</td>' : cell(r.subjects[j].pct, r.subjects[j].filled, ri + ':' + j, r.locked); }).join('') + cell(r.co.pct, r.co.done, ri + ':co') + cell(r.remarks.pct, r.remarks.done, ri + ':rm') + '</tr>'; }).join('') + '</tbody></table></div><p class="muted small">✓ Done = every student, every assessment · — = subject not taught in that class · purple columns = class teacher’s work · 🔒 = locked</p>';
      $('#bh', v).innerHTML = '<div class="row" style="justify-content:space-between"><h2 style="margin:0">Who is behind</h2>' + (d.behind.length ? '<button class="btn green small" id="ra">Remind all on WhatsApp</button>' : '') + '</div>' + (d.behind.length ? d.behind.map(function (b, i) { var ini = String(b.name).split(/\s+/).map(function (x) { return x.charAt(0); }).join('').slice(0, 2); return '<div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid #f1e9e3"><div class="row" style="gap:10px"><span class="avatar" style="width:34px;height:34px;font-size:12px;background:#efe6fb;color:#6b2fb3">' + esc(ini) + '</span><div><b>' + esc(b.name) + '</b><div class="muted small">' + esc(b.items.slice(0, 3).join(', ')) + (b.items.length > 3 ? ' +' + (b.items.length - 3) : '') + '</div></div></div><div class="row" style="gap:6px"><span class="pill r">' + b.sheets + ' sheet' + (b.sheets > 1 ? 's' : '') + ' · ' + b.pct + '%</span><button class="btn green small" data-rem="' + i + '">Remind</button></div></div>'; }).join('') : '<p class="muted">Everyone has finished. 🎉</p>');
      var msg = function (b) { return 'Dear ' + b.name + ', please finish entering ' + (Q.term === 'T1' ? 'Term 1' : 'Term 2') + ' marks in the CCDS ERP: ' + b.items.join('; ') + '. Thank you.'; };
      $$('[data-rem]', v).forEach(function (x) { x.onclick = function () { var b = d.behind[+x.getAttribute('data-rem')]; if (!b.mobile) { E.toast('No mobile number saved for ' + b.name); return; } window.open(E.wa(b.mobile, msg(b)), '_blank'); }; });
      if ($('#ra', v)) $('#ra', v).onclick = function () { var n = 0; d.behind.forEach(function (b, i) { if (b.mobile) setTimeout(function () { window.open(E.wa(b.mobile, msg(b)), '_blank'); }, i * 400); else n++; }); if (n) E.toast(n + ' without a mobile number'); };
      $$('[data-cell]', v).forEach(function (btn) { btn.onclick = function () {
        var k = btn.getAttribute('data-cell').split(':'), r = d.rows[+k[0]];
        if (k[1] === 'co' || k[1] === 'rm') { var o = k[1] === 'co' ? r.co : r.remarks; $('#sel', v).innerHTML = '<h2>Selected: ' + esc(r.name) + ' · ' + (k[1] === 'co' ? 'Co-scholastic' : 'Remarks') + '</h2><p>' + o.done + ' of ' + r.students + ' students done · class teacher ' + esc(r.classTeacher || '—') + '</p><a class="btn" href="#/' + (k[1] === 'co' ? 'coscholastic' : 'remarks') + '">Open</a>'; Q.sectionId = r.sectionId; return; }
        var x = r.subjects[+k[1]];
        $('#sel', v).innerHTML = '<h2>Selected: ' + esc(r.name) + ' · ' + esc(x.name) + '</h2><div class="muted small">Teacher: ' + esc(x.teacher || '—') + '</div>' + x.items.map(function (i) { return '<div class="row" style="justify-content:space-between;padding:4px 0;border-bottom:1px solid #f1e9e3"><span>' + esc(i.name) + '</span><span class="row" style="gap:8px"><span class="pill ' + (i.done >= i.of ? 'g' : i.done ? 'y' : 'r') + '">' + i.done + '/' + i.of + '</span><span class="muted small">' + esc(i.by ? i.by + ' · ' + E.d(i.at) : '—') + '</span></span></div>'; }).join('') +
          '<div class="grid g2" style="gap:8px;margin-top:10px"><button class="btn" id="om">Open marks sheet</button>' + (can('exams.lock', 'edit') ? '<button class="btn" id="lk2">' + (r.locked ? 'Unlock' : 'Lock') + '</button>' : '') + '</div>';
        $('#om', v).onclick = function () { Q.sectionId = r.sectionId; Q.subjectId = x.id; location.hash = '#/marks'; };
        if ($('#lk2', v)) $('#lk2', v).onclick = function () { E.call('exams.lock', { sectionId: r.sectionId, term: Q.term, unlock: r.locked }, this, r.locked ? 'Unlocked' : 'Locked').then(function () { VIEWS.marksmonitor(v); }); };
      }; });
    }).catch(function (r) { E.fail($('#sh', v), r); });
  };

  /* ---------- who teaches what ---------- */
  VIEWS.teachers = function (v) {
    var TS = E.viewState() === 'next' ? E.viewSession() : '';   // planning next session's teachers
    E.call('exams.teachers', TS ? { session: TS } : {}).then(function (d) {
      var heads = S.user.superAdmin || S.user.kind === 'ad';
      var topts = d.teachers.map(function (t) { return [t.id, t.name + ' (' + t.load + ')']; });
      /* Approved design "Teaching assignments": grid + teacher load panel, copy from last session, Excel. */
      v.innerHTML = E.page('Exams', 'Who teaches what', E.pill(d.unassigned + ' not given', d.unassigned ? 'r' : 'g') + (heads ? '<button class="btn" id="cpl">' + (TS ? 'Copy from this year' : 'Copy from last session') + '</button>' : '') + '<button class="btn" id="xls">Export to Excel</button>', 'Class teacher and subject teachers for every section on one page. Pick a name from the box — it saves at once. A red box = no teacher yet.' + (heads ? '' : ' Only the Principal, VP or Administrator change it.')) +
        '<div class="split" style="grid-template-columns:minmax(0,1fr) 260px;align-items:start"><section class="card">' + E.table(['Class', 'Class teacher', 'Subjects'], d.rows.map(function (r) { return ['<b>' + esc(r.name) + '</b>', heads ? '<select data-ct="' + r.sectionId + '">' + E.opt(topts, r.classTeacherUserId, '—') + '</select>' : esc(r.classTeacher), '<div class="grid g4" style="gap:6px">' + r.subjects.map(function (s) { return '<label style="font-size:12px">' + esc(s.name) + (heads ? '<select data-sec="' + r.sectionId + '" data-sub="' + s.id + '" style="padding:5px;' + (s.userId ? '' : 'border-color:var(--red)') + '">' + E.opt(topts, s.userId, '—') + '</select>' : '<b style="display:block;color:' + (s.userId ? 'inherit' : 'var(--red)') + '">' + esc(s.teacher || '—') + '</b>') + '</label>'; }).join('') + '</div>']; })) + '</section><section class="card"><h2>Teacher load</h2><p class="muted small">Number of class-subjects each teacher has. Click a name to see their sections.</p>' + d.teachers.slice().sort(function (a, b) { return b.load - a.load; }).map(function (t) { return '<div class="row" style="justify-content:space-between;padding:5px 0;border-bottom:1px solid #f1e9e3;cursor:pointer" data-tl="' + t.id + '"><b style="font-size:13px">' + esc(t.name) + '</b><span class="row" style="gap:6px"><span class="bar" style="width:70px;display:inline-block"><i style="width:' + Math.min(100, t.load * 10) + '%;background:' + (t.load > 8 ? 'var(--red)' : 'var(--green)') + '"></i></span><b>' + t.load + '</b></span></div><div class="muted small" hidden data-tll="' + t.id + '">' + esc(d.rows.reduce(function (a, r) { r.subjects.forEach(function (x) { if (x.userId === t.id) a.push(x.name + ' · ' + r.name); }); if (r.classTeacherUserId === t.id) a.unshift('Class teacher · ' + r.name); return a; }, []).join(', ') || 'Nothing given yet') + '</div>'; }).join('') + '</section></div>';
      $$('[data-tl]', v).forEach(function (x) { x.onclick = function () { var l = $('[data-tll="' + x.getAttribute('data-tl') + '"]', v); l.hidden = !l.hidden; }; });
      $('#xls', v).onclick = function () { var rows = []; d.rows.forEach(function (r) { rows.push([r.name, 'Class teacher', r.classTeacher || '']); r.subjects.forEach(function (x) { rows.push([r.name, x.name, x.teacher || '']); }); }); E.xlsx('Who teaches what', 'Teachers', ['Section', 'Subject', 'Teacher'], rows, ['Section']); };
      if ($('#cpl', v)) $('#cpl', v).onclick = function () { var y = Number(String(E.S.boot.settings.currentSession).slice(0, 4)) - 1; (TS ? E.call('teachers.prepareNext', {}, this, 'Copied from this year') : E.call('exams.copyTeachers', { from: y + '-' + String(y + 1).slice(-2) }, this, 'Copied from last session')).then(function () { VIEWS.teachers(v); }); };
      $$('[data-ct]', v).forEach(function (s) { s.onchange = function () { E.call('exams.setClassTeacher', { sectionId: s.getAttribute('data-ct'), userId: s.value, session: TS || undefined }, null, TS ? 'Saved for ' + TS : 'Class teacher saved'); }; });
      $$('[data-sub]', v).forEach(function (s) { s.onchange = function () { E.call('exams.setTeacher', { sectionId: s.getAttribute('data-sec'), subjectId: s.getAttribute('data-sub'), userId: s.value, session: TS || undefined }, null, TS ? 'Saved for ' + TS : 'Saved'); s.style.borderColor = s.value ? '' : 'var(--red)'; }; });
    }).catch(function (r) { E.fail(v, r); });
  };

  /* ---------- subjects grid ---------- */
  VIEWS.subjects = function (v) {
    E.call('exams.subjects', {}).then(function (d) {
      var heads = S.user.superAdmin || S.user.kind === 'ad';
      /* Approved design "Subjects setup": step 1 the subject list, step 2 the class grid with a total per row. */
      v.innerHTML = E.page('Exams', 'Subjects', '', 'Step 1 — the subject list, once. Step 2 — click which classes take which subject. Sections follow their class automatically.') +
        '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">1 · Subject list</h2>' + (heads ? '<button class="btn primary" id="adds">+ Add subject</button>' : '') + '</div><div class="row" style="gap:6px;margin-top:10px">' + d.subjects.map(function (s) { return '<span class="pill" style="background:#f4efea;font-size:12px">' + esc(s.name) + (s.code ? ' <span class="muted">' + esc(s.code) + '</span>' : '') + '</span>'; }).join('') + '</div><p class="muted small">Each subject: name and CBSE code. Edit once — every class using it updates.</p></section>' +
        '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">2 · Which classes take which subjects — click a box</h2><span class="row small" style="gap:10px"><span class="pill g">C</span> Compulsory <span class="pill y">E</span> Elective (chosen per student)</span></div><div class="tablebox"><table class="sheet"><thead><tr><th>Class / stream</th>' + d.subjects.map(function (s) { return '<th style="writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px">' + esc(s.name) + '</th>'; }).join('') + '<th style="writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px">Total</th></tr></thead><tbody>' +
        d.rows.map(function (r) { return '<tr><td><b>' + esc(r.className) + '</b>' + (r.stream ? ' <span class="muted small">' + esc(r.stream) + '</span>' : '') + '</td>' + d.subjects.map(function (s) { var m = r.cells[s.id] || ''; return '<td><button class="btn small" ' + (heads ? '' : 'disabled ') + 'data-c="' + r.classId + '" data-st="' + esc(r.stream) + '" data-s="' + s.id + '" style="min-width:34px;' + (m === 'C' ? 'background:var(--green-l)' : m === 'E' ? 'background:var(--yellow-l)' : '') + '">' + m + '</button></td>'; }).join('') + '<td class="tot" style="font-weight:800;text-align:center">' + d.subjects.filter(function (s) { return r.cells[s.id]; }).length + '</td></tr>'; }).join('') + '</tbody></table></div><p class="muted small">XI and XII have one row per stream. Compulsory subjects are added to students automatically; electives are ticked on the student profile or for a whole section at once. Report cards and the award roll show “NA” for subjects a student does not take.</p></section>';
      $$('[data-s]', v).forEach(function (b) { b.onclick = function () { E.call('exams.setSubject', { classId: b.getAttribute('data-c'), stream: b.getAttribute('data-st'), subjectId: b.getAttribute('data-s') }).then(function (r) { b.textContent = r.mode; b.style.background = r.mode === 'C' ? 'var(--green-l)' : r.mode === 'E' ? 'var(--yellow-l)' : ''; var tr = b.closest('tr'); $('.tot', tr).textContent = $$('[data-s]', tr).filter(function (x) { return x.textContent.trim(); }).length; }); }; });
      if ($('#adds', v)) $('#adds', v).onclick = function () { E.ask('Add a subject', E.fld('Subject name', E.inp('name', '', 'required')) + E.fld('CBSE code (if any)', E.inp('code')), 'Add').then(function (f) { if (f && f.name) E.call('masters.save', { table: 'Subjects', row: { name: f.name, code: f.code, active: true } }, null, 'Subject added').then(function () { VIEWS.subjects(v); }); }); };
    }).catch(function (r) { E.fail(v, r); });
  };

  /* ---------- exam routine ---------- */
  VIEWS.routine = function (v) {
    E.call('exams.routines', {}).then(function (list) {
      var blank = { name: '', grid: {}, timings: [{ classes: 'II–VIII', time: '8:00–11:30' }, { classes: 'IX–XII', time: '8:00–12:00' }], notes: '' };
      var cur = Q.routineId === '__new' ? blank : (list.filter(function (r) { return r.id === Q.routineId; })[0] || list[0] || blank);
      Q.routineId = cur.id;
      var classes = E.L().classes, dates = Object.keys(cur.grid).sort(), subjOf = {};
      /* Approved design "Exam routine": grid of dates × classes, papers shown as chips, timing and notes cards below. */
      v.innerHTML = E.page('Exams', 'Exam routine' + (cur.name ? ' — ' + cur.name : ''), '<select id="rl" style="width:auto">' + E.opt(list.map(function (r) { return [r.id, r.name + (r.status === 'published' ? ' ✓' : '')]; }), cur.id, '+ New routine') + '</select>' + (cur.id ? '<button class="btn" id="cp">Copy</button><button class="btn" id="pr">Print</button><button class="btn dark" id="pub">' + (cur.status === 'published' ? 'Send to apps again' : 'Send to apps') + '</button>' : ''), 'One grid: dates × classes. Each box takes 1–2 papers from that class’s subjects. Sundays and holidays are skipped when copying.') +
        '<section class="card grid g3" style="gap:10px">' + E.fld('Name', '<input id="rn" value="' + esc(cur.name) + '" placeholder="Annual Examination 2027">') + E.fld('Term', '<select id="rt">' + E.opt(TERMS, cur.term || 'T2') + '</select>') + E.fld('Add a date', '<div class="row"><input type="date" id="nd" style="width:auto"><button class="btn small" id="ad">Add</button></div>') + '</section>' +
        '<section class="card tablebox"><table class="sheet" id="rg"><thead><tr><th>Date</th>' + classes.map(function (c) { return '<th style="font-size:11px">' + esc(c.name.replace('STD. ', '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + dates.map(row).join('') + '</tbody></table>' +
        '<p class="muted small" style="margin-top:6px">Tap a box and tick the paper(s). Sundays &amp; holidays are skipped by themselves when copying.</p></section>' +
        '<div class="grid g2" style="gap:12px;margin-top:12px"><section class="card"><h2>Timing</h2><textarea id="tm" rows="3" placeholder="II–VIII | 08:00 AM – 11:30 AM">' + esc((cur.timings || []).map(function (t) { return t.classes + ' | ' + t.time; }).join('\n')) + '</textarea><p class="muted small">One line each: classes | time</p>' +
        (Object.keys(cur.checks || {}).length ? Object.keys(cur.checks).map(function (cid) { var c = cur.checks[cid]; return '<div class="note bad small" style="margin-top:6px">' + esc((classes.filter(function (x) { return x.id === cid; })[0] || {}).name) + ': ' + (c.missing.length ? c.missing.length + ' subject(s) without a paper' : '') + (c.twice.length ? ' · a subject twice' : '') + '</div>'; }).join('') : (dates.length ? '<p class="small" style="color:var(--green);font-weight:700">✓ Every class has every subject once · no clashes</p>' : '')) + '</section>' +
        '<section class="card"><h2>Notes printed below</h2><textarea id="nt" rows="4" placeholder="1. Any child absent in any written/oral exam will be marked absent &amp; awarded zero in that subject.">' + esc(cur.notes) + '</textarea><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="sv">Save routine</button></div></section></div>';
      function row(dt) { return '<tr data-d="' + dt + '"><td><b>' + dt.slice(8) + '-' + dt.slice(5, 7) + '</b><br><span class="muted small">' + new Date(dt).toLocaleDateString('en-IN', { weekday: 'long' }) + '</span></td>' + classes.map(function (c) { var sel = (cur.grid[dt] || {})[c.id] || []; return '<td data-c="' + c.id + '" data-v="' + esc(sel.join(',')) + '"><button class="rcell"></button></td>'; }).join('') + '</tr>'; }
      function chips(sel) { return sel.length ? sel.map(function (x) { return '<span>' + esc(String(subjOf[x] || '').toUpperCase()) + '</span>'; }).join('') : '<em>— no paper —</em>'; }
      E.call('exams.subjects', {}).then(function (g) {
        g.subjects.forEach(function (s) { subjOf[s.id] = s.name; });
        $$('#rg td[data-c] button', v).forEach(function (b) { var td = b.parentNode; var sel = td.getAttribute('data-v').split(',').filter(String); b.innerHTML = chips(sel);
          b.onclick = function () {
            var cid = td.getAttribute('data-c'), offered = g.rows.filter(function (r) { return r.classId === cid; }).reduce(function (a, r) { Object.keys(r.cells).forEach(function (k) { if (r.cells[k] && a.indexOf(k) < 0) a.push(k); }); return a; }, []);
            var m = E.modal('Papers on this day', '<p class="muted small">Tick 1 or 2 papers.</p><div class="grid g3" style="gap:6px">' + offered.map(function (sid) { return '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" value="' + sid + '" style="width:auto"' + (sel.indexOf(sid) >= 0 ? ' checked' : '') + '>' + esc(subjOf[sid]) + '</label>'; }).join('') + '</div>', [['ok', 'Done', 'primary']]);
            m.on('ok', function () { var t = $$('input:checked', m).map(function (i) { return i.value; }); if (t.length > 2) { m.err('At most 2 papers a day.'); return; } sel = t; td.setAttribute('data-v', t.join(',')); b.innerHTML = chips(t); m.close(); });
          };
        });
      });
      function collect() {
        var grid = {}; $$('#rg tr[data-d]', v).forEach(function (tr) { var dt = tr.getAttribute('data-d'); grid[dt] = {}; $$('td[data-c]', tr).forEach(function (td) { var s = td.getAttribute('data-v').split(',').filter(String); if (s.length) grid[dt][td.getAttribute('data-c')] = s; }); });
        return { id: cur.id, name: $('#rn', v).value, term: $('#rt', v).value, grid: grid, notes: $('#nt', v).value, timings: $('#tm', v).value.split('\n').filter(String).map(function (l) { var p = l.split('|'); return { classes: (p[0] || '').trim(), time: (p[1] || '').trim() }; }) };
      }
      $('#rl', v).onchange = function () { Q.routineId = this.value; if (!this.value) { Q.routineId = '__new'; } VIEWS.routine(v); };
      $('#ad', v).onclick = function () { var dt = $('#nd', v).value; if (!dt) return; if (new Date(dt).getDay() === 0) { E.toast('That is a Sunday.'); return; } cur.grid = collect().grid; cur.grid[dt] = cur.grid[dt] || {}; cur.name = $('#rn', v).value; $('#rg tbody', v).insertAdjacentHTML('beforeend', row(dt)); E.call('exams.saveRoutine', collect(), null, 'Date added').then(function (r) { Q.routineId = r.id; VIEWS.routine(v); }); };
      $('#sv', v).onclick = function () { E.call('exams.saveRoutine', collect(), this, 'Routine saved').then(function (r) { Q.routineId = r.id; VIEWS.routine(v); }); };
      if ($('#pub', v)) $('#pub', v).onclick = function () { E.call('exams.publishRoutine', { id: cur.id }, this, 'Sent to the parent and teacher apps'); };
      if ($('#cp', v)) $('#cp', v).onclick = function () { E.ask('Copy this routine', E.fld('New name', E.inp('name', cur.name + ' (copy)')) + E.fld('First exam date', E.inp('startDate', '', 'type="date"')), 'Copy').then(function (f) { if (f) E.call('exams.copyRoutine', { id: cur.id, name: f.name, startDate: f.startDate }, null, 'Copied').then(function (r) { Q.routineId = r.id; VIEWS.routine(v); }); }); };
      if ($('#pr', v)) $('#pr', v).onclick = function () {
        var c = collect(), used = classes.filter(function (cl) { return Object.keys(c.grid).some(function (dt) { return c.grid[dt][cl.id]; }); });
        /* Approved design "Exam routine (printable)". */
        var dates = Object.keys(c.grid).sort(), sch = schoolOf(), fmt = function (x) { return x.split('-').reverse().join('-'); };
        var ordn = function (d) { d = Number(d); return d + ([, 'st', 'nd', 'rd'][d % 100 >> 3 ^ 1 && d % 10] || 'th'); };
        var span = dates.length ? (dates.length > 1 ? ordn(dates[0].slice(8)) + ' – ' : '') + ordn(dates[dates.length - 1].slice(8)) + ' ' + new Date(dates[dates.length - 1]).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '';
        var notes = String(c.notes || '').trim();
        E.printDoc('Exam routine', '<div class="er"><div style="display:flex;align-items:center;gap:16px;border-bottom:3px solid #B3141B;padding-bottom:10px"><img src="' + E.logo() + '" style="width:64px;height:64px"><div style="flex:1;text-align:center"><div style="font:800 24px Montserrat,sans-serif;color:#B3141B">CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL</div><div style="font-size:12px">' + esc(sch.address || '') + ' · Affiliated to CBSE, New Delhi (Aff. No. ' + esc(sch.affiliation || '') + ')</div></div><div style="width:64px"></div></div>' +
          '<div style="text-align:center;margin:12px 0 10px"><div style="font:800 16px Montserrat,sans-serif">' + esc(c.name.toUpperCase()) + '</div><div style="font-size:12.5px;font-weight:600">' + esc(span) + '</div></div>' +
          '<table><tr><th>DATE</th>' + used.map(function (cl) { return '<th>' + esc(String(cl.name).toUpperCase()) + '</th>'; }).join('') + '</tr>' + dates.map(function (dt) { return '<tr><td class="dt">' + new Date(dt).toLocaleDateString('en-IN', { weekday: 'long' }).toUpperCase() + '<br>' + fmt(dt) + '</td>' + used.map(function (cl) { var l = (c.grid[dt][cl.id] || []).map(function (x) { return esc(String(subjOf[x] || '').toUpperCase()); }); return '<td>' + (l.length ? l.join(' &amp; ') : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' +
          '<div style="font-size:11.5px;line-height:1.6;margin-top:10px">' + (notes ? '<b>NOTE:</b> ' + esc(notes).replace(/\n/g, ' ') + '<br>' : '') + (c.timings.length ? '<b>TIMING: ' + c.timings.map(function (t, i) { return '(' + ['i', 'ii', 'iii', 'iv'][i] + ') ' + esc(t.classes) + ' – ' + esc(t.time); }).join('   ') + '</b>' : '') + '</div>' +
          '<div style="text-align:right;font-weight:800;font-size:12.5px;margin-top:30px">PRINCIPAL</div></div>',
          '@page{size:A4 landscape;margin:10mm}.er table{width:100%;border-collapse:collapse}.er th{background:#B3141B;color:#fff;font-size:11px;padding:6px 4px;border:1px solid #9a1117;text-align:center}.er td{border:1px solid #e3d7cf;font-size:11px;font-weight:700;text-align:center;padding:6px 4px;background:#fdfbf9}.er td.dt{background:#fff6cf;color:#7a1015;font-weight:800;white-space:nowrap}', true);
      };
    }).catch(function (r) { E.fail(v, r); });
  };
})();
