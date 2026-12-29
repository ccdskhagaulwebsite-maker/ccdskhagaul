/* CCDS ERP — student screens: list & class tools, add, profile (details, family, fees, siblings, photo). */
(function () {
  'use strict';
  var E = window.ERP;
  if (!E) return;
  var S = E.S, api = E.api, esc = E.esc, $ = E.$, $$ = E.$$, rs = E.rs, can = E.can, toast = E.toast, busy = E.busy, MONTHS = E.MONTHS, VIEWS = E.VIEWS;
  function L() { return S.boot.lookups; }
  function opt(list, cur, blank) { return (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function lk(name) { return (L()[name] || []).map(function (x) { return [x.id, x.name]; }); }
  function list(name) { return (S.boot.lists[name] || []).map(function (x) { return [x, x]; }); }
  function streams(classId) { var c = L().classes.filter(function (x) { return x.id === classId; })[0]; return String((c && c.stream) || '').split(/[,/]/).map(function (x) { return x.trim(); }).filter(String); }
  function sections(classId) { return L().sections.filter(function (x) { return x.classId === classId; }).map(function (x) { return [x.id, x.name]; }); }
  function d10(v) { return v ? String(v).slice(0, 10) : ''; }
  function head(name) { return L().feeHeads.filter(function (h) { return h.name === name; })[0]; }

  /* ---------------------------------------------------------- list + class tools + add */
  VIEWS.students = function (v) {
    var Q = S.stuQ || {};
    S.stuQ = Q;
    var edit = can('students', 'edit');
    v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">School</div><h1>Students</h1></div><div class="row"><span class="chip" id="nx">Next admission no. …</span>' + (edit ? '<a class="btn primary" href="#/student-new">+ Add student</a>' : '') + '</div></section>' +
      '<section class="card grid g4" style="gap:10px"><label>Class<select id="fc">' + opt(lk('classes'), Q.classId, 'Choose a class') + '</select></label><label>Section<select id="fs">' + opt(sections(Q.classId), Q.sectionId, 'All sections') + '</select></label>' +
      '<label class="row" style="gap:8px;color:var(--ink);align-self:end"><input type="checkbox" id="fi" style="width:auto"' + (Q.incompleteOnly ? ' checked' : '') + '> Only incomplete profiles</label><label class="row" style="gap:8px;color:var(--ink);align-self:end"><input type="checkbox" id="fl" style="width:auto"' + (Q.includeLeft ? ' checked' : '') + '> Include students who left</label></section>' +
      (edit ? '<div class="row" id="tools" style="display:none"><button class="btn" id="auto">Auto-assign sections…</button><button class="btn" id="rolls">Renumber roll numbers</button></div>' : '') +
      '<div id="sl" class="muted">Choose a class to see its students, or search above (Ctrl K).</div>';
    api('students.nextAdmissionNo', {}).then(function (r) { if (r.ok) $('#nx', v).textContent = 'Next admission no. ' + r.data.next; });
    function read() { Q.classId = $('#fc', v).value; Q.sectionId = $('#fs', v).value; Q.incompleteOnly = $('#fi', v).checked; Q.includeLeft = $('#fl', v).checked; }
    $('#fc', v).onchange = function () { Q.classId = this.value; Q.sectionId = ''; $('#fs', v).innerHTML = opt(sections(Q.classId), '', 'All sections'); load(); };
    ['#fs', '#fi', '#fl'].forEach(function (s) { $(s, v).onchange = function () { read(); load(); }; });
    function load() {
      var box = $('#sl', v), tools = $('#tools', v);
      if (tools) tools.style.display = Q.classId ? 'flex' : 'none';
      if (!Q.classId && !Q.incompleteOnly) { box.className = 'muted'; box.textContent = 'Choose a class to see its students, or search above (Ctrl K).'; return; }
      var q = {}; ['classId', 'sectionId', 'incompleteOnly', 'includeLeft'].forEach(function (k) { if (Q[k]) q[k] = Q[k]; });
      api('students.list', q).then(function (r) {
        if (!r.ok) { box.textContent = r.error; return; }
        var rows = r.data.slice().sort(function (a, b) { return String(a.section).localeCompare(String(b.section)) || (Number(a.rollNo) || 999) - (Number(b.rollNo) || 999) || String(a.name).localeCompare(String(b.name)); });
        box.className = 'card tablebox';
        box.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + rows.length + ' students</b><span class="small muted">Boys ' + rows.filter(function (x) { return x.gender === 'Male'; }).length + ' · Girls ' + rows.filter(function (x) { return x.gender === 'Female'; }).length + '</span></div><table><thead><tr><th>Roll</th><th>Adm.</th><th>Name</th><th>Class</th><th>Father</th><th>Mobile</th><th>Profile</th></tr></thead><tbody>' +
          rows.map(function (s) { return '<tr><td>' + esc(s.rollNo || '') + '</td><td>' + esc(s.admissionNo) + '</td><td><a href="#/student?id=' + encodeURIComponent(s.id) + '"><b>' + esc(s.name) + '</b></a>' + (s.status && s.status !== 'active' ? ' <span class="pill">Left</span>' : '') + '</td><td>' + esc(s.className + (s.section ? '-' + s.section : '')) + '</td><td>' + esc(s.fatherName || '') + '</td><td>' + esc(s.mobile || '') + '</td><td>' + (s.missing ? '<span class="pill y" title="' + esc((s.missingList || []).join(', ')) + '">' + s.missing + ' missing</span>' : '<span class="pill g">Complete</span>') + '</td></tr>'; }).join('') + '</tbody></table>';
      });
    }
    var auto = $('#auto', v);
    if (auto) auto.onclick = function () {
      api('students.autoSections', { classId: Q.classId }).then(function (r) {
        if (!r.ok) { toast(r.error); return; }
        var p = r.data;
        E.confirmBox('Proposed sections — ' + p.summary.map(function (x) { return x.section + ': ' + x.students + ' (girls ' + x.girls + ', boys ' + x.boys + (x.robotics ? ', Robotics ' + x.robotics : '') + ')'; }).join(' · ') + '. Robotics & AI students go to Section A; everyone else is dealt A–Z evenly. Apply this?', 'Apply').then(function (y) {
          if (!y) return;
          api('students.autoSections', { classId: Q.classId, apply: true }).then(function (r2) {
            if (!r2.ok) { toast(r2.error); return; }
            api('students.assignRolls', { classId: Q.classId }).then(function () { toast('Sections assigned and roll numbers renumbered'); load(); });
          });
        });
      });
    };
    var rolls = $('#rolls', v);
    if (rolls) rolls.onclick = function () { api('students.assignRolls', { classId: Q.classId, sectionId: Q.sectionId || undefined }).then(function (r) { toast(r.ok ? 'Roll numbers renumbered A–Z (' + r.data.changed + ' changed)' : r.error); load(); }); };
    load();
  };

  /* ---------------------------------------------------------- add student (essentials) */
  VIEWS['student-new'] = function (v) {
    if (!can('students', 'edit')) { v.innerHTML = '<div class="card">You cannot add students.</div>'; return; }
    var newGroup = (L().feeGroups.filter(function (g) { return /NEW/i.test(g.name); })[0] || {}).id || '';
    v.innerHTML = '<section><div class="muted small">Students</div><h1>Add a student</h1><p class="muted small" style="margin:4px 0 0">Only the essentials are needed now; the rest can be completed on the profile later. Names are saved in CAPITALS.</p></section>' +
      '<form class="card grid" id="f" style="gap:14px"><div class="grid g3">' +
      '<label>Student name *<input name="name" required></label><label>Gender *<select name="gender" required>' + opt(list('gender'), '', 'Choose…') + '</select></label><label>Date of birth *<input name="dob" type="date" required></label>' +
      '<label>Class *<select name="classId" id="cl" required>' + opt(lk('classes'), '', 'Choose…') + '</select></label><label id="stw" style="display:none">Stream<select name="stream" id="st"></select></label><label>Section<select name="sectionId" id="se">' + opt([], '', '—') + '</select></label>' +
      '<label>Fee group<select name="feeGroupId">' + opt(lk('feeGroups'), newGroup) + '</select></label><label>Admission date<input name="admittedOn" type="date" value="' + esc(E.today()) + '"></label><label>Admission no. <span class="muted">(blank = next)</span><input name="admissionNo" type="number"></label>' +
      '<label>Father’s name *<input name="f.fatherName" required></label><label>Father’s mobile<input name="f.fatherMobile" inputmode="numeric" maxlength="10"></label><label>Mother’s name<input name="f.motherName"></label>' +
      '<label>Mother’s mobile<input name="f.motherMobile" inputmode="numeric" maxlength="10"></label><label>House<select name="houseId">' + opt(lk('houses'), '', '—') + '</select></label><label>Bus / van<select name="transportSlabId">' + opt(lk('transportSlabs'), '', 'No bus') + '</select></label>' +
      '</div><div class="muted small">* required. At least one parent mobile is needed.</div><div id="sib"></div><div class="err" id="e"></div><div class="row"><button class="btn primary" id="go">Add student</button><a class="btn" href="#/students">Cancel</a></div></form>';
    var f = $('#f', v);
    $('#cl', v).onchange = function () {
      var c = this.value, st = streams(c);
      $('#se', v).innerHTML = opt(sections(c), '', '—');
      $('#stw', v).style.display = st.length ? '' : 'none';
      $('#st', v).innerHTML = opt(st.map(function (x) { return [x, x]; }), '', 'Choose stream');
    };
    var mob = function () {
      var m = (f['f.fatherMobile'].value || f['f.motherMobile'].value).trim();
      if (!/^[6-9]\d{9}$/.test(m)) { $('#sib', v).innerHTML = ''; return; }
      api('students.search', { q: m }).then(function (r) {
        if (!r.ok || !r.data.length) { $('#sib', v).innerHTML = ''; return; }
        $('#sib', v).innerHTML = '<div class="note">Same mobile as ' + r.data.map(function (s) { return '<b>' + esc(s.name) + '</b> (' + esc(s.className) + ', Adm. ' + esc(s.admissionNo) + ')'; }).join(', ') + '. You can link them as siblings on the new profile after saving.</div>';
      });
    };
    f['f.fatherMobile'].onchange = mob; f['f.motherMobile'].onchange = mob;
    f.onsubmit = function (e) {
      e.preventDefault();
      var d = { family: {} };
      $$('input,select', f).forEach(function (el) { if (!el.name || el.value === '') return; if (el.name.indexOf('f.') === 0) d.family[el.name.slice(2)] = el.value.trim(); else d[el.name] = el.value.trim(); });
      var b = $('#go', v); busy(b, true);
      api('students.add', d).then(function (r) {
        busy(b, false);
        if (!r.ok) { $('#e', v).textContent = r.error; return; }
        toast(r.data.name + ' added — Adm. No. ' + r.data.admissionNo);
        location.hash = '#/student?id=' + encodeURIComponent(r.data.id);
      });
    };
  };

  /* ---------------------------------------------------------- profile */
  VIEWS.student = function (v) {
    var id = (S.query || {}).id, tab = S.stuTab || 'details';
    if (!id) { location.hash = '#/students'; return; }
    var edit = can('students', 'edit'), feeEdit = S.user.superAdmin || can('fees.structure', 'edit'), seeFees = can('fees.collect');
    var P = null;
    function load() { api('students.get', { id: id }).then(function (r) { if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; } P = r.data; draw(); }); }
    function draw() {
      var s = P.student, f = P.family;
      var tabs = [['details', 'Student'], ['family', 'Parents & address'], ['siblings', 'Brothers & sisters' + (P.siblings.length ? ' (' + P.siblings.length + ')' : '')]];
      if (seeFees) tabs.splice(2, 0, ['fees', 'Fees']);
      v.innerHTML = '<section class="card row" style="justify-content:space-between;align-items:center"><div class="row" style="gap:16px"><div id="ph" style="width:88px;height:104px;border-radius:16px;background:var(--ground);overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--mute);font-size:12px">' + (s.photoId ? 'Loading…' : 'No photo') + '</div>' +
        '<div><div class="muted small">Adm. No. ' + esc(s.admissionNo) + (s.rollNo ? ' · Roll ' + esc(s.rollNo) : '') + (s.status !== 'active' ? ' · <b style="color:var(--red-d)">LEFT ' + esc(d10(s.leftOn)) + '</b>' : '') + '</div><h1 style="font-size:26px">' + esc(s.name) + '</h1><div class="row small" style="gap:6px;margin-top:4px"><span class="pill">' + esc(s.className + (s.stream ? ' ' + s.stream : '') + (s.sectionName ? '-' + s.sectionName : '')) + '</span>' + (s.houseId ? '<span class="pill y">' + esc((L().houses.filter(function (h) { return h.id === s.houseId; })[0] || {}).name || '') + ' house</span>' : '') + '<span class="pill">' + esc((L().feeGroups.filter(function (g) { return g.id === s.feeGroupId; })[0] || {}).name || 'No fee group') + '</span>' + (s.missing.length ? '<span class="pill r" title="' + esc(s.missing.join(', ')) + '">' + s.missing.length + ' details missing</span>' : '<span class="pill g">Profile complete</span>') + '</div></div></div>' +
        '<div class="row">' + ((S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0) ? '<a class="btn small" id="docs" href="#/docs">Documents</a>' : '') + (edit ? '<label class="btn small" style="cursor:pointer">Upload photo<input type="file" id="pf" accept="image/jpeg,image/png" style="display:none"></label>' : '') + (seeFees ? '<a class="btn small" href="#/ledger?id=' + encodeURIComponent(id) + '">Ledger</a>' : '') + (can('fees.collect', 'edit') ? '<button class="btn small primary" id="col">Collect fee</button>' : '') + (edit ? '<button class="btn small" id="left">' + (s.status === 'active' ? 'Mark as left (TC)' : 'Bring back') + '</button>' : '') + '</div></section>' +
        (s.missing.length ? '<div class="note small">Still to fill: ' + esc(s.missing.join(', ')) + '</div>' : '') +
        '<div class="seg" role="tablist">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + esc(t[1]) + '</button>'; }).join('') + '</div><div id="tb"></div>';
      $$('[data-t]', v).forEach(function (b) { b.onclick = function () { tab = S.stuTab = b.getAttribute('data-t'); draw(); }; });
      if (s.photoId) api('students.photo', { studentId: id }).then(function (r) { var ph = $('#ph', v); if (ph && r.ok && r.data.dataUrl) ph.innerHTML = '<img alt="Photo of ' + esc(s.name) + '" src="' + r.data.dataUrl + '" style="width:100%;height:100%;object-fit:cover">'; });
      var dl = $('#docs', v); if (dl) dl.onclick = function () { S.docSid = id; };
      var pf = $('#pf', v); if (pf) pf.onchange = function () { if (pf.files[0]) photo(pf.files[0]); };
      var col = $('#col', v); if (col) col.onclick = function () { S.pickStudent = { id: s.id, name: s.name, admissionNo: s.admissionNo, className: s.className, section: s.sectionName, classId: s.classId, transportSlabId: s.transportSlabId, fatherName: f.fatherName, mobile: f.fatherMobile || f.motherMobile }; location.hash = '#/collect'; };
      var lf = $('#left', v); if (lf) lf.onclick = function () {
        if (s.status === 'active') E.askBox('Mark ' + s.name + ' as left', 'The section’s roll numbers are renumbered A–Z after this.', [['r', 'Reason (e.g. TC issued, transfer of parents)', 'text', ''], ['d', 'Date left', 'date', E.today()]], 'Mark as left').then(function (x) { if (x) api('students.setStatus', { id: id, status: 'left', reason: x.r, leftOn: x.d }).then(function (r) { toast(r.ok ? 'Marked as left' : r.error); load(); }); });
        else api('students.setStatus', { id: id, status: 'active' }).then(function (r) { toast(r.ok ? 'Student is active again' : r.error); load(); });
      };
      var tb = $('#tb', v);
      if (tab === 'details') details(tb); else if (tab === 'family') family(tb); else if (tab === 'fees') fees(tb); else siblings(tb);
    }
    function field(name, label, val, type, extra) { return '<label>' + esc(label) + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (edit ? '' : ' disabled') + (extra || '') + '></label>'; }
    function sel(name, label, options, val, blank) { return '<label>' + esc(label) + '<select name="' + name + '"' + (edit ? '' : ' disabled') + '>' + opt(options, val, blank == null ? '—' : blank) + '</select></label>'; }
    function details(tb) {
      var s = P.student;
      var dobLocked = s.dobLocked && !S.user.superAdmin;
      tb.innerHTML = '<form class="card grid" id="df" style="gap:16px">' +
        '<div class="grid g3">' + field('name', 'Name', s.name) + sel('gender', 'Gender', list('gender'), s.gender) + '<label>Date of birth' + (dobLocked ? ' <span class="muted">(locked — Principal / VP can change)</span>' : '') + '<input name="dob" type="date" value="' + esc(d10(s.dob)) + '"' + (dobLocked || !edit ? ' disabled' : '') + '></label>' +
        sel('classId', 'Class', lk('classes'), s.classId, null) + (streams(s.classId).length ? sel('stream', 'Stream', streams(s.classId).map(function (x) { return [x, x]; }), s.stream) : '') + sel('sectionId', 'Section', sections(s.classId), s.sectionId) +
        sel('houseId', 'House', lk('houses'), s.houseId) + sel('feeGroupId', 'Fee group', lk('feeGroups'), s.feeGroupId) + sel('transportSlabId', 'Bus / van', lk('transportSlabs'), s.transportSlabId, 'No bus') + '</div>' +
        '<h2 style="margin:4px 0 0">Identity</h2><div class="grid g3">' + field('aadhaar', 'Aadhaar' + (P.canSeeSensitive ? '' : ' (hidden)'), s.aadhaar, 'text', P.canSeeSensitive ? '' : ' disabled') + field('pen', 'PEN (11 digits)', s.pen) + field('apaar', 'APAAR ID (12 digits)', s.apaar) +
        sel('category', 'Category', list('category'), s.category) + sel('religion', 'Religion', list('religion'), s.religion) + sel('bloodGroup', 'Blood group', list('bloodGroup'), s.bloodGroup) +
        field('birthPlace', 'Birth place', s.birthPlace) + field('nationality', 'Nationality', s.nationality) + field('motherTongue', 'Mother tongue', s.motherTongue) + '</div>' +
        '<h2 style="margin:4px 0 0">Admission</h2><div class="grid g3">' + field('admittedOn', 'Admission date', d10(s.admittedOn), 'date') + field('registrationNo', 'School registration no.', s.registrationNo) + field('formSerialNo', 'Form serial no.', s.formSerialNo) +
        field('previousSchool', 'Previous school', s.previousSchool) + field('previousSchoolAddress', 'Previous school address', s.previousSchoolAddress) + sel('admissionStatus', 'Admission status', list('admissionStatus'), s.admissionStatus) + '</div>' +
        '<label>Principal’s remarks<textarea name="remarks" rows="2"' + (edit ? '' : ' disabled') + '>' + esc(s.remarks || '') + '</textarea></label>' +
        (edit ? '<div class="err" id="e"></div><div><button class="btn primary" id="sv">Save changes</button></div>' : '') + '</form>';
      var df = $('#df', tb);
      var cl = df.classId; if (cl) cl.onchange = function () { df.sectionId.innerHTML = opt(sections(cl.value), '', '—'); };
      if (edit) df.onsubmit = function (e) {
        e.preventDefault();
        var d = { id: id };
        $$('input,select,textarea', df).forEach(function (el) { if (el.name && !el.disabled) { var old = s[el.name] == null ? '' : (el.type === 'date' ? d10(s[el.name]) : String(s[el.name])); if (el.value !== old) d[el.name] = el.value; } });
        if (Object.keys(d).length === 1) { toast('Nothing changed'); return; }
        var b = $('#sv', tb); busy(b, true);
        api('students.update', d).then(function (r) { busy(b, false); if (!r.ok) { $('#e', tb).textContent = r.error; return; } toast('Saved'); load(); });
      };
    }
    function family(tb) {
      var f = P.family, s = P.student;
      var person = function (p, who) {
        return '<h2 style="margin:4px 0 0">' + who + '</h2><div class="grid g3">' + field('f.' + p + 'Name', 'Name', f[p + 'Name']) + field('f.' + p + 'Dob', 'Date of birth', d10(f[p + 'Dob']), 'date') + field('f.' + p + 'Qualification', 'Qualification', f[p + 'Qualification']) +
          sel('f.' + p + 'Occupation', 'Occupation', list('occupation'), f[p + 'Occupation']) + field('f.' + p + 'Org', 'Company / department', f[p + 'Org']) + field('f.' + p + 'Income', 'Annual income', f[p + 'Income'], 'text', f[p + 'Income'] === 'Hidden' ? ' disabled' : '') +
          field('f.' + p + 'Mobile', 'Mobile', f[p + 'Mobile']) + field('f.' + p + 'Whatsapp', 'WhatsApp', f[p + 'Whatsapp']) + field('f.' + p + 'Email', 'Email', f[p + 'Email'], 'email') + '</div>';
      };
      tb.innerHTML = '<form class="card grid" id="ff" style="gap:16px">' + (s.familyShared ? '<div class="note">These parent details are shared with a brother or sister. Changes apply to all of them unless you choose “only this student” below.</div>' : '') +
        person('father', 'Father') + person('mother', 'Mother') +
        '<h2 style="margin:4px 0 0">Address &amp; guardian</h2><div class="grid g3">' + field('f.permAddress', 'Permanent address', f.permAddress) + field('f.permPincode', 'Pincode', f.permPincode) + field('f.anniversary', 'Parents’ anniversary', d10(f.anniversary), 'date') +
        field('f.guardianName', 'Local guardian', f.guardianName) + sel('f.guardianRelation', 'Relationship', list('guardianRelation'), f.guardianRelation) + field('f.guardianAddress', 'Guardian address', f.guardianAddress) + '</div>' +
        (edit ? (s.familyShared ? '<label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" id="only" style="width:auto"> Change only this student (make a separate copy)</label>' : '') + '<div class="err" id="e"></div><div><button class="btn primary" id="sv">Save parents &amp; address</button></div>' : '') + '</form>';
      var ff = $('#ff', tb);
      if (edit) ff.onsubmit = function (e) {
        e.preventDefault();
        var fam = {};
        $$('input,select', ff).forEach(function (el) { if (el.name && el.name.indexOf('f.') === 0 && !el.disabled) { var k = el.name.slice(2), old = f[k] == null ? '' : (el.type === 'date' ? d10(f[k]) : String(f[k])); if (el.value !== old) fam[k] = el.value.trim(); } });
        if (!Object.keys(fam).length) { toast('Nothing changed'); return; }
        var b = $('#sv', tb); busy(b, true);
        api('students.update', { id: id, family: fam, familyScope: $('#only', tb) && $('#only', tb).checked ? 'this' : 'all' }).then(function (r) { busy(b, false); if (!r.ok) { $('#e', tb).textContent = r.error; return; } toast('Saved'); load(); });
      };
    }
    function fees(tb) {
      tb.innerHTML = '<div class="muted">Loading fees…</div>';
      Promise.all([api('fees.dues', { studentId: id }), api('fees.concessions', { studentId: id }), api('fees.studentItems', { studentId: id })]).then(function (x) {
        var d = x[0].ok ? x[0].data : null, conc = x[1].ok ? x[1].data : [], items = x[2].ok ? x[2].data : [];
        var hn = function (hid) { return hid === '*' ? 'All heads' : (L().feeHeads.filter(function (h) { return h.id === hid; })[0] || {}).name || ''; };
        var rob = head('Robotics & AI');
        var optedRob = rob && items.some(function (i) { return i.kind === 'optin' && i.headId === rob.id; });
        var start = items.filter(function (i) { return i.kind === 'start'; })[0];
        var html = (d ? '<div class="grid g4"><div class="card"><div class="muted small">Due now</div><div class="big" style="font-size:26px;color:' + (d.totals.dueNow ? 'var(--red-d)' : 'var(--green)') + '">' + rs(d.totals.dueNow) + '</div></div><div class="card"><div class="muted small">Balance for the session</div><div class="big" style="font-size:26px">' + rs(d.totals.outstanding) + '</div></div><div class="card"><div class="muted small">Late months</div><div class="big" style="font-size:26px">' + d.totals.lateMonths + '</div></div><div class="card"><div class="muted small">Late fine if paid today</div><div class="big" style="font-size:26px">' + rs(d.totals.lateFine) + '</div></div></div>' : '') +
          '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Concessions</h2>' + (feeEdit ? '<button class="btn small primary" id="addc">+ Give concession</button>' : '<span class="small muted">Only the Principal / VP can give concessions</span>') + '</div>' +
          (conc.length ? '<div class="tablebox" style="margin-top:10px"><table><thead><tr><th>On</th><th>How much</th><th>Months</th><th>Reason</th><th>Given by</th><th></th></tr></thead><tbody>' + conc.map(function (c) { return '<tr><td>' + esc(c.headName) + '</td><td><b>' + (c.basis === 'percent' ? c.value + '%' : rs(c.value) + (c.headId !== '*' ? '' : ' per head')) + '</b></td><td>' + esc(c.months || 'All') + '</td><td>' + esc(c.reason) + '</td><td class="small">' + esc(c.by) + '<br>' + esc(d10(c.at)) + '</td><td>' + (feeEdit ? '<button class="btn small" data-rc="' + esc(c.id) + '">Remove</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted small">No concession.</p>') + '</section>' +
          '<section class="card"><h2>Fee changes for this student</h2><div class="grid" style="gap:10px">' +
          (rob ? '<label class="row" style="gap:10px;color:var(--ink)"><input type="checkbox" id="rob" style="width:auto"' + (optedRob ? ' checked' : '') + (can('students', 'edit') || feeEdit ? '' : ' disabled') + '> Opted for <b>Robotics &amp; AI</b> (charged and placed in Section A)</label>' : '') +
          '<div class="small">Tuition starts from: <b>' + esc(start ? start.months : 'April (school rule)') + '</b>' + (feeEdit ? ' <button class="btn small" id="stm">' + (start ? 'Change' : 'Allow later start') + '</button>' : '') + '</div>' +
          (items.filter(function (i) { return ['override', 'exclude', 'extra', 'opening'].indexOf(i.kind) >= 0; }).map(function (i) { return '<div class="note small">' + esc({ override: 'Own amount', exclude: 'Not charged', extra: 'One-off charge', opening: 'Previous dues' }[i.kind]) + ': <b>' + esc(hn(i.headId)) + '</b>' + (i.amount !== '' && i.amount != null ? ' ' + rs(i.amount) : '') + (i.reason ? ' — ' + esc(i.reason) : '') + '</div>'; }).join('')) +
          (feeEdit ? '<div class="row"><button class="btn small" data-k="override">Own amount for a head</button><button class="btn small" data-k="exclude">Do not charge a head</button><button class="btn small" data-k="extra">One-off charge</button><button class="btn small" data-k="opening">Previous dues</button></div>' : '') + '</div></section>';
        tb.innerHTML = html;
        var addc = $('#addc', tb);
        if (addc) addc.onclick = function () {
          var hs = L().feeHeads.filter(function (h) { return h.series === 'SCHOOL' && h.kind !== 'sale'; }).map(function (h) { return h.name; });
          E.askBox('Give a concession', 'Head: type <b>All</b> or one of: ' + esc(hs.concat(['Bus / van fee']).join(', ')) + '. Months: leave blank for every month, or e.g. <b>Apr, May</b>.', [['h', 'Fee head', 'text', 'Tuition fee'], ['basis', 'Percent or amount (type % or ₹)', 'text', '%'], ['val', 'How much', 'number', ''], ['m', 'Months (blank = all)', 'text', '', false], ['r', 'Reason (e.g. sibling, staff ward, management decision)', 'text', '']], 'Give concession').then(function (z) {
            if (!z) return;
            var h = /^all/i.test(z.h) ? { id: '*' } : L().feeHeads.filter(function (x) { return x.name.toLowerCase() === z.h.toLowerCase(); })[0];
            if (!h) { toast('No fee head called "' + z.h + '"'); return; }
            var months = z.m ? z.m.split(/[ ,]+/).map(function (m) { return MONTHS.filter(function (mm) { return mm.toLowerCase() === m.toLowerCase().slice(0, 3); })[0]; }).filter(Boolean) : [];
            api('fees.concession', { studentId: id, headId: h.id, basis: /%|per/i.test(z.basis) ? 'percent' : 'amount', value: Number(z.val), months: months, reason: z.r }).then(function (r) { toast(r.ok ? 'Concession saved' : r.error); fees(tb); });
          });
        };
        $$('[data-rc]', tb).forEach(function (b) { b.onclick = function () { E.askBox('Remove concession', '', [['r', 'Reason', 'text', '']], 'Remove').then(function (z) { if (z) api('fees.concession', { studentId: id, id: b.getAttribute('data-rc'), remove: true, reason: z.r }).then(function (r) { toast(r.ok ? 'Removed' : r.error); fees(tb); }); }); }; });
        var robEl = $('#rob', tb); if (robEl) robEl.onchange = function () { api('fees.studentItem', { studentId: id, kind: 'optin', headId: rob.id, remove: !robEl.checked, reason: robEl.checked ? '' : 'opted out' }).then(function (r) { toast(r.ok ? (robEl.checked ? 'Robotics & AI added' : 'Robotics & AI removed') : r.error); fees(tb); }); };
        var stm = $('#stm', tb); if (stm) stm.onclick = function () { E.askBox('Tuition start month', 'Only if management allows. Tuition will be charged from this month instead of April. Leave the month blank to go back to April.', [['m', 'Month (Apr … Mar)', 'text', start ? start.months : '', false], ['r', 'Reason', 'text', '']], 'Save').then(function (z) { if (!z) return; var m = MONTHS.filter(function (mm) { return mm.toLowerCase() === z.m.toLowerCase().slice(0, 3); })[0]; api('fees.studentItem', m ? { studentId: id, kind: 'start', month: m, reason: z.r } : { studentId: id, kind: 'start', month: 'Apr', remove: true, reason: z.r }).then(function (r) { toast(r.ok ? 'Saved' : r.error); fees(tb); }); }); };
        $$('[data-k]', tb).forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute('data-k');
            var fields = k === 'opening' ? [['a', 'Previous dues amount (₹)', 'number', ''], ['r', 'Note', 'text', 'Carried from last session']] : [['h', 'Fee head', 'text', k === 'extra' ? 'Misc charge' : 'Tuition fee']].concat(k === 'exclude' ? [] : [['a', 'Amount (₹)', 'number', '']], [['r', 'Reason', 'text', '']]);
            E.askBox(b.textContent, '', fields, 'Save').then(function (z) {
              if (!z) return;
              var p = { studentId: id, kind: k, reason: z.r };
              if (z.h) { var h = L().feeHeads.filter(function (x) { return x.name.toLowerCase() === z.h.toLowerCase(); })[0]; if (!h) { toast('No fee head called "' + z.h + '"'); return; } p.headId = h.id; }
              if (z.a) p.amount = Number(z.a);
              api('fees.studentItem', p).then(function (r) { toast(r.ok ? 'Saved' : r.error); fees(tb); });
            });
          };
        });
      });
    }
    function siblings(tb) {
      var s = P.student;
      tb.innerHTML = '<section class="card"><h2>Linked brothers &amp; sisters</h2>' + (P.siblings.length ? '<div class="tablebox"><table><tbody>' + P.siblings.map(function (x) { return '<tr><td><a href="#/student?id=' + encodeURIComponent(x.id) + '"><b>' + esc(x.name) + '</b></a></td><td>' + esc(x.className + (x.section ? '-' + x.section : '')) + '</td><td>Adm. ' + esc(x.admissionNo) + '</td><td>' + (x.sharesParents ? '<span class="pill g">Same parent details</span>' : '<span class="pill">Separate details</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' + (edit ? '<button class="btn small" id="unl" style="margin-top:10px">Unlink this student</button>' : '') : '<p class="muted small">None linked.</p>') + '</section>' +
        (edit ? '<section class="card"><h2>Link a brother or sister</h2><div id="sug" class="muted small">Looking for matching parent mobiles…</div><div class="row" style="margin-top:10px"><input id="sq" placeholder="Or search by name / adm. no." style="max-width:320px"><div id="sr" class="grid" style="gap:6px;flex:1"></div></div></section>' : '');
      var unl = $('#unl', tb); if (unl) unl.onclick = function () { E.confirmBox('Unlink ' + s.name + ' from the brothers/sisters group?', 'Unlink').then(function (y) { if (y) api('students.unlinkSibling', { studentId: id }).then(function (r) { toast(r.ok ? 'Unlinked' : r.error); load(); }); }); };
      if (!edit) return;
      var pick = function (x) {
        E.askBox('Link ' + x.name, 'Linking works both ways and joins their whole group. Should they share one set of parent details (edit once for all, one parent-app login)?', [['share', 'Share parent details? (yes / no)', 'text', 'yes']], 'Link').then(function (z) {
          if (z) api('students.linkSibling', { studentId: id, siblingId: x.id, shareParents: /^y/i.test(z.share) }).then(function (r) { toast(r.ok ? 'Linked' : r.error); load(); });
        });
      };
      api('students.suggestSiblings', { id: id }).then(function (r) {
        var box = $('#sug', tb); if (!box) return;
        if (!r.ok || !r.data.length) { box.textContent = 'No other student has the same parent mobile.'; return; }
        box.innerHTML = 'Same parent mobile: ' + r.data.map(function (x) { return '<button class="btn small" data-sg="' + esc(x.id) + '">' + esc(x.name) + ' (' + esc(x.className) + ', Adm. ' + esc(x.admissionNo) + ')</button>'; }).join(' ');
        $$('[data-sg]', tb).forEach(function (b) { b.onclick = function () { pick(r.data.filter(function (x) { return x.id === b.getAttribute('data-sg'); })[0]); }; });
      });
      var t, sq = $('#sq', tb);
      sq.oninput = function () { clearTimeout(t); t = setTimeout(function () { if (sq.value.trim().length < 2) return; api('students.search', { q: sq.value.trim() }).then(function (r) { if (!r.ok) return; $('#sr', tb).innerHTML = r.data.filter(function (x) { return x.id !== id; }).map(function (x) { return '<button class="btn small" style="justify-content:flex-start" data-ss="' + esc(x.id) + '">' + esc(x.admissionNo) + ' ' + esc(x.name) + ' · ' + esc(x.className) + '</button>'; }).join(''); $$('[data-ss]', tb).forEach(function (b) { b.onclick = function () { pick(r.data.filter(function (x) { return x.id === b.getAttribute('data-ss'); })[0]); }; }); }); }, 250); };
    }
    function photo(file) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        // passport shape 5:6, centre crop, 480 px tall, JPEG
        var W = 400, H = 480, r = W / H, sw = img.width, sh = img.height, cw = sw, ch = sh;
        if (sw / sh > r) cw = sh * r; else ch = sw / r;
        var c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d').drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
        URL.revokeObjectURL(url);
        api('students.savePhoto', { studentId: id, dataUrl: c.toDataURL('image/jpeg', 0.85) }).then(function (res) { toast(res.ok ? 'Photo saved' : res.error); load(); });
      };
      img.onerror = function () { toast('That file is not a photo the ERP can read. Use JPG or PNG.'); };
      img.src = url;
    }
    load();
  };
})();
