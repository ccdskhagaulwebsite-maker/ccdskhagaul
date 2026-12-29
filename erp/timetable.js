/* CCDS ERP — Timetable (lesson cards, generator, class editor, teacher & master views, publish, prints) and substitutions. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS, can = E.can;
  var COLORS = ['#fde4e4', '#e3f3e8', '#e8eefc', '#FFF4CC', '#f3e8ff', '#e0f2f1', '#fff1e6', '#eef2ff', '#fce7f3', '#ecfccb'];
  function col(s) { var h = 0; String(s).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return COLORS[h % COLORS.length]; }
  function grid(t, cell, cfg) {
    return '<table class="ttgrid"><thead><tr><th></th>' + Array.apply(null, Array(cfg.periods)).map(function (x, p) { return '<th class="muted small">' + (p + 1) + '</th>' + (p + 1 === cfg.recessAfter ? '<th></th>' : ''); }).join('') + '</tr></thead><tbody>' + t.days.map(function (dn, d) { return '<tr><th class="small">' + dn + '</th>' + t.grid[d].map(function (x, p) { return '<td>' + cell(x, d, p) + '</td>' + (p + 1 === cfg.recessAfter ? (d === 0 ? '<td rowspan="' + t.days.length + '"><div class="rec">RECESS</div></td>' : '') : ''); }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  VIEWS.timetable = function (v) {
    var tab = S.ttTab || 'class', edit = can('timetable', 'edit');
    var tabs = [['class', 'Class timetable'], ['teacher', 'Teacher timetable'], ['master', 'Master'], ['subs', 'Substitutions']];
    if (edit) tabs.unshift(['cards', 'Lessons & rules']);
    v.innerHTML = E.page('School', 'Timetable & substitutions', edit ? '<button class="btn" id="pa">Print all</button><button class="btn dark" id="pub">Publish to apps</button>' : '') + E.tabs(tabs, tab) + '<div id="tb"></div>';
    E.onTabs(v, function (t) { S.ttTab = t; VIEWS.timetable(v); });
    var b = $('#tb', v);
    if ($('#pub', v)) $('#pub', v).onclick = function () { E.call('tt.publish', {}, this, 'Published — parents and teachers can see it'); };
    if ($('#pa', v)) $('#pa', v).onclick = printAll;
    ({ cards: cards, class: cls, teacher: teacher, master: master, subs: subs })[tab](b);
  };
  function cards(b) {
    E.call('tt.board', {}).then(function (d) {
      var secName = {}; d.sections.forEach(function (s) { secName[s.id] = s.name; });
      b.innerHTML = '<div class="split" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)"><section class="card"><div class="row" style="justify-content:space-between"><h2>Lesson cards (' + d.cards.length + ')</h2><div class="row"><button class="btn small" id="mk">Make cards from Who teaches what</button><button class="btn small" id="nc">+ Card</button><button class="btn small primary" id="gen">Generate (whole school)</button></div></div>' +
        E.table(['Class', 'Subject', 'Teacher', 'A week', 'Double', 'Placed', ''], d.cards.map(function (c) { return [esc(secName[c.sectionId] || ''), esc(c.subject), esc(c.teacher), c.perWeek, c.double ? '✓' : '', '<span class="pill ' + (c.placed >= c.perWeek ? 'g' : 'r') + '">' + c.placed + '/' + c.perWeek + '</span>', '<button class="btn small" data-e="' + c.id + '">Edit</button>']; })) + '</section>' +
        '<section class="card"><h2>Rules</h2><div class="grid g2" style="gap:8px">' + E.fld('Days a week', '<input id="r1" value="' + d.cfg.days + '">') + E.fld('Periods a day', '<input id="r2" value="' + d.cfg.periods + '">') + E.fld('Recess after period', '<input id="r3" value="' + d.cfg.recessAfter + '">') + E.fld('Most periods a teacher takes a day', '<input id="r4" value="' + d.cfg.maxPerDay + '">') + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" id="r5" style="width:auto"' + (d.cfg.ctFirst ? ' checked' : '') + '>Class teacher takes period 1 where possible</label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn small" id="rs">Save rules</button></div>' +
        '<h2 style="margin-top:14px">Class load</h2>' + E.table(['Class', 'Periods', ''], d.sections.map(function (s) { return [esc(s.name), s.load + ' / ' + s.capacity, s.over ? E.pill('over', 'r') : s.load < s.capacity ? E.pill((s.capacity - s.load) + ' free', 'y') : E.pill('full', 'g')]; })) +
        '<h2 style="margin-top:14px">Teacher load & not-available periods</h2>' + E.table(['Teacher', 'A week', ''], d.teachers.map(function (t) { return [esc(t.name), t.load, '<button class="btn small" data-u="' + t.userId + '">Not available (' + t.unavail.length + ')</button>']; })) + '</section></div>';
      $('#mk', b).onclick = function () { E.call('tt.makeCards', {}, this).then(function (r) { E.toast(r.made + ' cards made'); cards(b); }); };
      $('#gen', b).onclick = function () { E.call('tt.generate', {}, this).then(function (r) { E.infoBox('Timetable made', '<p>' + r.placed + ' periods placed in ' + Math.round(r.ms / 100) / 10 + ' s.' + (r.unplaced ? ' <b style="color:var(--red)">' + r.unplaced + ' could not be placed.</b>' : '') + '</p>' + (r.relaxed.length ? '<p class="note small">Placed by allowing a subject twice in a day: ' + r.relaxed.map(function (x) { return esc(x.subject + ' ' + x.day + ' P' + x.period); }).join(', ') + '</p>' : '')); cards(b); }); };
      $('#rs', b).onclick = function () { E.call('tt.settings', { ttDays: $('#r1', b).value, ttPeriods: $('#r2', b).value, ttRecessAfter: $('#r3', b).value, ttMaxPerDay: $('#r4', b).value, ttClassTeacherFirst: $('#r5', b).checked ? 'true' : 'false' }, this, 'Rules saved'); };
      function cardForm(c) { E.call('exams.teachers', {}).then(function (t) { E.call('exams.subjects', {}).then(function (g) { E.ask(c.id ? 'Edit card' : 'New lesson card', E.fld('Class & section', '<select name="sectionId">' + E.opt(E.allSections(), c.sectionId) + '</select>') + E.fld('Subject', '<select name="subjectId">' + E.opt(g.subjects.map(function (s) { return [s.id, s.name]; }), c.subjectId) + '</select>') + E.fld('Teacher', '<select name="userId">' + E.opt(t.teachers.map(function (x) { return [x.id, x.name]; }), c.userId) + '</select>') + E.fld('Periods a week', E.inp('perWeek', c.perWeek || 5)) + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="double" style="width:auto"' + (c.double ? ' checked' : '') + '>One double period</label>' + (c.id ? '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="remove" style="width:auto">Delete this card</label>' : ''), 'Save').then(function (f) { if (!f) return; f.id = c.id; if (f.remove) f.active = false; E.call('tt.saveCard', f, null, 'Saved').then(function () { cards(b); }); }); }); }); }
      $('#nc', b).onclick = function () { cardForm({}); };
      $$('[data-e]', b).forEach(function (x) { x.onclick = function () { cardForm(d.cards.filter(function (c) { return c.id === x.getAttribute('data-e'); })[0]); }; });
      $$('[data-u]', b).forEach(function (x) { x.onclick = function () { var t = d.teachers.filter(function (y) { return y.userId === x.getAttribute('data-u'); })[0], sel = {}; t.unavail.forEach(function (k) { sel[k] = 1; });
        var m = E.modal('Not available — ' + t.name, '<p class="muted small">Tap the periods this teacher cannot take.</p><table class="ttgrid"><tr><th></th>' + Array.apply(null, Array(d.cfg.periods)).map(function (z, p) { return '<th>' + (p + 1) + '</th>'; }).join('') + '</tr>' + d.days.map(function (dn, di) { return '<tr><th>' + dn + '</th>' + Array.apply(null, Array(d.cfg.periods)).map(function (z, p) { var k = di + '-' + (p + 1); return '<td><div data-k="' + k + '" style="min-height:30px;' + (sel[k] ? 'background:var(--red);color:#fff' : '') + '">' + (sel[k] ? '✕' : '') + '</div></td>'; }).join('') + '</tr>'; }).join('') + '</table>', [['ok', 'Save', 'primary']]);
        $$('[data-k]', m).forEach(function (c) { c.onclick = function () { var k = c.getAttribute('data-k'); if (sel[k]) delete sel[k]; else sel[k] = 1; c.style.background = sel[k] ? 'var(--red)' : ''; c.style.color = sel[k] ? '#fff' : ''; c.textContent = sel[k] ? '✕' : ''; }; });
        m.on('ok', function () { E.call('tt.unavailable', { userId: t.userId, unavail: Object.keys(sel) }, null, 'Saved').then(function () { m.close(); cards(b); }); });
      }; });
    }).catch(function (r) { E.fail(b, r); });
  }
  function cls(b) {
    var sid = S.ttSec || (E.allSections()[0] || [])[0];
    b.innerHTML = '<section class="card row"><select id="ts" style="max-width:260px">' + E.opt(E.allSections(), sid) + '</select>' + (can('timetable', 'edit') ? '<button class="btn" id="g1">Generate this class</button>' : '') + '<button class="btn" id="p1">Print</button><span class="muted small">Tap a card, then a period. Tap a period to move / lock / remove.</span></section><div id="te"></div>';
    $('#ts', b).onchange = function () { S.ttSec = this.value; cls(b); };
    if (!sid) return;
    var pickCard = null, pickSlot = null;
    function draw() {
      E.call('tt.section', { sectionId: sid }).then(function (t) {
        var edit = can('timetable', 'edit');
        $('#te', b).innerHTML = '<div class="split" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr)"><section class="card tablebox"><h2>' + esc(t.name) + (t.classTeacher ? ' <span class="muted small">Class teacher: ' + esc(t.classTeacher) + '</span>' : '') + '</h2>' + grid(t, function (x, d, p) { return '<div data-d="' + d + '" data-p="' + p + '" class="' + (x ? 'f' : '') + (x && x.locked ? ' lk' : '') + '" style="' + (x ? 'background:' + col(x.subject) : '') + '">' + (x ? '<b>' + esc(x.subject) + '</b><br><span class="muted">' + esc(x.teacher) + '</span>' + (x.locked ? ' 🔒' : '') : '') + '</div>'; }, t.cfg) + '</section>' +
          '<section class="card"><h2>Lesson cards</h2>' + t.cards.map(function (c) { return '<div class="row" style="justify-content:space-between;padding:6px 8px;border-radius:10px;margin-bottom:4px;cursor:pointer;background:' + col(c.subject) + '" data-c="' + c.id + '"><span><b>' + esc(c.subject) + '</b> <span class="muted small">' + esc(c.teacher) + '</span></span><span class="pill ' + (c.placed >= c.perWeek ? 'g' : 'r') + '">' + c.placed + '/' + c.perWeek + '</span></div>'; }).join('') + '</section></div>';
        if (!edit) return;
        $$('[data-c]', b).forEach(function (x) { x.onclick = function () { pickCard = x.getAttribute('data-c'); pickSlot = null; $$('[data-c]', b).forEach(function (y) { y.style.outline = ''; }); x.style.outline = '2px solid var(--red)'; E.toast('Now tap a period'); }; });
        $$('[data-d]', b).forEach(function (c) { c.onclick = function () {
          var d = +c.getAttribute('data-d'), p = +c.getAttribute('data-p'), x = t.grid[d][p];
          if (pickCard || pickSlot) { E.call('tt.place', { sectionId: sid, day: d, period: p, cardId: pickCard, fromSlotId: pickSlot }).then(function () { pickCard = pickSlot = null; draw(); }); return; }
          if (!x) return;
          var m = E.modal(x.subject + ' — ' + t.days[d] + ' P' + (p + 1), '<p>' + esc(x.teacher) + '</p>', [['mv', 'Move'], ['lk', x.locked ? 'Unlock' : 'Lock'], ['rm', 'Remove', 'ghost']]);
          m.on('mv', function () { pickSlot = x.slotId; m.close(); E.toast('Tap the new period'); });
          m.on('lk', function () { E.call('tt.place', { sectionId: sid, day: d, period: p, action: 'lock' }).then(function () { m.close(); draw(); }); });
          m.on('rm', function () { E.call('tt.place', { sectionId: sid, day: d, period: p, action: 'remove' }).then(function () { m.close(); draw(); }); });
        }; });
      });
    }
    draw();
    if ($('#g1', b)) $('#g1', b).onclick = function () { E.call('tt.generate', { sectionId: sid }, this).then(function (r) { E.toast(r.placed + ' placed' + (r.unplaced ? ', ' + r.unplaced + ' not placed' : '')); draw(); }); };
    $('#p1', b).onclick = function () { E.call('tt.section', { sectionId: sid }).then(function (t) { E.printDoc('Timetable ' + t.name, ttPage(t.name, 'Class teacher: ' + (t.classTeacher || '—'), t, function (x) { return x ? '<b>' + esc(x.subject) + '</b><br><span class="muted">' + esc(x.teacher) + '</span>' : ''; }), TTP, true); }); };
  }
  var TTP = '.tt th,.tt td{text-align:center;height:22mm;font-size:12px}.tt .rec{background:#FFF4CC;font-weight:800;writing-mode:vertical-rl}';
  function ttPage(title, sub, t, cell) { return '<div class="pb">' + E.letterhead(E.schoolOf(), { codes: false }) + '<div class="band">TIME TABLE — ' + esc(title) + '</div><p style="text-align:center">' + esc(sub) + '</p><table class="tt"><tr><th></th>' + Array.apply(null, Array(t.cfg.periods)).map(function (x, p) { return '<th>Period ' + (p + 1) + '</th>' + (p + 1 === t.cfg.recessAfter ? '<th class="rec" rowspan="' + (t.days.length + 1) + '">RECESS</th>' : ''); }).join('') + '</tr>' + t.days.map(function (dn, d) { return '<tr><th>' + dn + '</th>' + t.grid[d].map(function (x) { return '<td>' + cell(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; }
  function printAll() {
    var secs = E.allSections();
    Promise.all(secs.map(function (s) { return E.call('tt.section', { sectionId: s[0] }); })).then(function (all) {
      E.call('tt.master', {}).then(function (m) {
        E.printDoc('All timetables', all.map(function (t) { return ttPage(t.name, 'Class teacher: ' + (t.classTeacher || '—'), t, function (x) { return x ? '<b>' + esc(x.subject) + '</b><br>' + esc(x.teacher) : ''; }); }).join('') + m.teachers.map(function (t) { return ttPage(t.name, t.total + ' periods a week', { cfg: m.cfg, days: m.days, grid: t.grid }, function (x) { return x ? '<b>' + esc(x.section) + '</b><br>' + esc(x.subject) : ''; }); }).join(''), TTP, true);
      });
    });
  }
  function teacher(b) {
    var who = S.ttUser || S.user.id;
    E.call('exams.teachers', {}).then(function (tb) {
      b.innerHTML = '<section class="card row"><select id="tu" style="max-width:260px">' + E.opt(tb.teachers.map(function (t) { return [t.id, t.name]; }), who) + '</select></section><div id="tv"></div>';
      $('#tu', b).onchange = function () { S.ttUser = this.value; teacher(b); };
      E.call('tt.teacher', { userId: who }).then(function (t) {
        $('#tv', b).innerHTML = '<section class="card tablebox"><h2>' + esc(t.name) + ' — ' + t.total + ' periods a week <span class="muted small">(' + t.perDay.join(' · ') + ')</span></h2>' + grid(t, function (x) { return '<div class="' + (x ? 'f' : '') + '" style="' + (x ? 'background:' + col(x.subject) : '') + '">' + (x ? '<b>' + esc(x.section) + '</b><br><span class="muted">' + esc(x.subject) + '</span>' : '') + '</div>'; }, t.cfg) + (t.substitutions.length ? '<h2 style="margin-top:12px">Substitutions today</h2>' + E.table(['Period', 'Class', 'For'], t.substitutions.map(function (s) { return [s.period, esc(s.section), esc(s.forName)]; })) : '') + '</section>';
      });
    }).catch(function () { E.call('tt.teacher', {}).then(function (t) { b.innerHTML = '<section class="card tablebox"><h2>My timetable — ' + t.total + ' periods a week</h2>' + grid(t, function (x) { return '<div class="' + (x ? 'f' : '') + '">' + (x ? '<b>' + esc(x.section) + '</b><br><span class="muted">' + esc(x.subject) + '</span>' : '') + '</div>'; }, t.cfg) + '</section>'; }); });
  }
  function master(b) {
    E.call('tt.master', {}).then(function (m) {
      b.innerHTML = '<section class="card tablebox"><table class="sheet"><thead><tr><th>Teacher</th>' + m.days.map(function (d) { return '<th colspan="' + m.cfg.periods + '">' + d + '</th>'; }).join('') + '<th>Load</th></tr></thead><tbody>' + m.teachers.map(function (t) { return '<tr><td><b>' + esc(t.name) + '</b></td>' + t.grid.map(function (row) { return row.map(function (x) { return '<td style="font-size:10px;' + (x ? 'background:' + col(x.subject) : '') + '">' + (x ? esc(x.section) : '') + '</td>'; }).join(''); }).join('') + '<td><b>' + t.total + '</b></td></tr>'; }).join('') + '</tbody></table></section>';
    }).catch(function (r) { E.fail(b, r); });
  }
  function subs(b) {
    var date = S.sbDate || E.today();
    E.call('tt.subs', { date: date, extra: S.sbExtra || [] }).then(function (d) {
      b.innerHTML = '<section class="card row"><input type="date" id="sd" value="' + date + '" style="width:auto"><span class="muted small">Absent / on leave: ' + (d.absent.map(function (a) { return esc(a.name); }).join(', ') || 'nobody') + '</span><button class="btn small" id="sa">+ Add absent teacher</button><button class="btn small" id="sp">Print slips</button></section>' +
        (d.holiday ? '<div class="card muted">No classes on this day.</div>' : '<section class="card">' + E.table(['Period', 'Class', 'Subject', 'Absent', 'Substitute'], d.periods.map(function (p) { return [p.period + 1, esc(p.section), esc(p.subject), esc(p.absent), p.chosen ? '<b style="color:var(--green)">' + esc(p.chosen.name) + '</b>' : '<select data-p="' + p.period + '" data-s="' + p.sectionId + '" data-a="' + p.absentUserId + '" style="padding:5px">' + E.opt(p.suggestions.map(function (x) { return [x.userId, x.name + (x.sameSubject ? ' ★' : '') + ' · ' + x.today + ' today · ' + x.month + ' this month' + (x.teacher ? '' : ' (admin)')]; }), '', 'Choose') + '</select>']; }), { empty: 'No periods to cover.' }) + '</section>');
      $('#sd', b).onchange = function () { S.sbDate = this.value; subs(b); };
      $('#sa', b).onclick = function () { E.call('exams.teachers', {}).then(function (t) { E.ask('Add absent teacher', E.fld('Teacher', '<select name="u">' + E.opt(t.teachers.map(function (x) { return [x.id, x.name]; }), '') + '</select>'), 'Add').then(function (f) { if (f) { S.sbExtra = (S.sbExtra || []).concat([f.u]); subs(b); } }); }); };
      $$('[data-p]', b).forEach(function (s) { s.onchange = function () { if (!s.value) return; E.call('tt.chooseSub', { date: date, sectionId: s.getAttribute('data-s'), period: s.getAttribute('data-p'), subUserId: s.value, absentUserId: s.getAttribute('data-a') }, null, 'Substitute set — they see it in the teacher app').then(function () { subs(b); }); }; });
      $('#sp', b).onclick = function () { E.printDoc('Substitutions ' + date, E.letterhead(E.schoolOf(), { codes: false }) + '<div class="band">SUBSTITUTIONS — ' + E.d(date) + '</div><table><tr><th>Period</th><th>Class</th><th>Subject</th><th>Absent</th><th>Substitute</th><th style="width:120px">Signature</th></tr>' + d.periods.map(function (p) { return '<tr style="height:30px"><td>' + (p.period + 1) + '</td><td>' + esc(p.section) + '</td><td>' + esc(p.subject) + '</td><td>' + esc(p.absent) + '</td><td>' + esc(p.chosen ? p.chosen.name : '') + '</td><td></td></tr>'; }).join('') + '</table>'); };
    }).catch(function (r) { E.fail(b, r); });
  }
})();
