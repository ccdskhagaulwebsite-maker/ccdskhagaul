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
  /* Extra fields set in Masters ▸ Student form — extra fields (30 Dec 2026). */
  function xdefs(onAddOnly) { return (E.L().studentFields || []).filter(function (x) { return !onAddOnly || String(x.onAdd) === 'true'; }); }
  function xinput(x, val, disabled) {
    var nm = 'x.' + x.id, lab = esc(x.name) + (String(x.required) === 'true' ? ' *' : ''), dis = disabled ? ' disabled' : '';
    if (x.type === 'choice') return '<label>' + lab + '<select name="' + nm + '"' + dis + '>' + opt(String(x.options || '').split(',').map(function (o) { o = o.trim(); return [o, o]; }).filter(function (o) { return o[0]; }), val || '', '—') + '</select></label>';
    return '<label>' + lab + '<input name="' + nm + '"' + (x.type === 'date' ? ' type="date"' : x.type === 'number' ? ' type="number" step="any"' : x.type === 'mobile' ? ' inputmode="numeric" maxlength="10"' : '') + ' value="' + esc(val == null ? '' : val) + '"' + dis + '></label>';
  }
  /** Passport crop used everywhere: 5:6, centre, 400 × 480 JPEG. */
  function passport(file) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var W = 400, H = 480, r = W / H, sw = img.width, sh = img.height, cw = sw, ch = sh;
        if (sw / sh > r) cw = sh * r; else ch = sw / r;
        var c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d').drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('not a photo')); };
      img.src = url;
    });
  }
  /** Students ▸ Import from Excel: the office's corrected student file (or any sheet with the same headings).
      Step 1 reads the file and checks every row (nothing saved); step 2 saves. */
  var IMP_COLS = { admissionNo: ['admission no.', 'admission no', 'adm no', 'adm. no.'], checkStatus: ['check status'], name: ['student name', 'name'], gender: ['gender'], dob: ['date of birth', 'dob'],
    admittedOn: ['admission date', 'date of admission'], className: ['class'], section: ['section'], feeGroup: ['old / new student', 'fee group'], category: ['category'], religion: ['religion'], nationality: ['nationality'],
    house: ['house'], bloodGroup: ['blood group'], birthPlace: ['birth place'], motherTongue: ['mother tongue'], aadhaar: ['aadhaar no.', 'aadhaar'], pen: ['pen no.', 'pen'], apaar: ['apaar id', 'apaar'],
    mobile: ['student / home mobile', 'student mobile', 'mobile'], email: ['email', 'student email'], address: ['address'], city: ['city'], state: ['state'], pincode: ['pin code', 'pincode'], permAddress: ['permanent address'],
    fatherName: ['father name', "father's name"], fatherMobile: ['father mobile'], fatherOccupation: ['father occupation'], fatherQualification: ['father qualification'], fatherEmail: ['father email'],
    motherName: ['mother name', "mother's name"], motherMobile: ['mother mobile'], motherOccupation: ['mother occupation'], motherQualification: ['mother qualification'], motherEmail: ['mother email'],
    guardianName: ['guardian name'], guardianMobile: ['guardian mobile'], previousSchool: ['previous school'], status: ['status', 'student status', 'status 2026-27'] };
  function importExcel() {
    var m = E.modal('Import students from Excel', '<p class="small muted">Choose the corrected student file (<b>CCDS Student Data … for correction.xlsx</b>, or any Excel sheet with the same column headings). First every row is <b>checked</b> — nothing is saved until you press <b>Import</b>. Rows marked <b>Remove</b> or <b>Inactive</b>, and admission numbers already in the ERP, are skipped.</p>' +
      '<input type="file" id="xf" accept=".xlsx"><div id="xr" style="margin-top:12px"></div>', [['go', 'Import', 'primary']], true);
    var rows = [], checked = null;
    var off = function () { m.close(); window.removeEventListener('hashchange', off); }; window.addEventListener('hashchange', off);
    var res = $('#xr', m), btn = $('[data-b="go"]', m); btn.disabled = true;
    function batches(list, dry, each) {
      var out = [], i = 0;
      return new Promise(function (ok, bad) {
        (function next() {
          if (i >= list.length) { ok(out); return; }
          var part = list.slice(i, i + 60); each(i, list.length);
          api('students.import', { rows: part, dryRun: dry }).then(function (r) { if (!r.ok) { bad(r); return; } out = out.concat(r.data.rows); i += 60; next(); }, bad);
        })();
      });
    }
    function report(list, done) {
      var c = { ok: 0, skipped: 0, error: 0 }; list.forEach(function (r) { c[r.status]++; });
      var real = function (r) { return r.notes.filter(function (n) { return !/^sibling/.test(n); }); };
      var noted = list.filter(function (r) { return r.status !== 'ok' || real(r).length; });
      res.innerHTML = E.tiles([[done ? 'Imported' : 'Ready to import', c.ok, c.ok ? 'g' : ''], ['Skipped', c.skipped], ['Cannot import', c.error, c.error ? 'r' : '']]) +
        (noted.length ? '<div class="row" style="justify-content:space-between;margin-top:10px"><b>Worth a look (' + noted.length + ')</b><button class="btn small" id="xx">Excel</button></div><div class="tablebox" style="max-height:340px;overflow:auto;margin-top:6px">' +
          E.table(['Adm. no.', 'Student', 'Result', 'What to check'], noted.slice(0, 500).map(function (r) { return [esc(r.adm), esc(r.name), r.status === 'ok' ? (done ? 'Imported' : 'Will import') : r.status === 'skipped' ? 'Skipped' : '<b style="color:var(--red-d)">Not imported</b>', esc(real(r).join('; '))]; })) + '</div>' : '') +
        (done ? '<p class="small" style="margin-top:10px">Roll numbers were set alphabetically in each section. Next: <b>Upload many photos</b> to add the photos from your Photos folder.</p>' : '');
      var xx = $('#xx', res); if (xx) xx.onclick = function () { E.xlsx('Student import check', 'Rows', ['Row', 'Adm. no.', 'Student', 'Class', 'Result', 'Notes'], noted.map(function (r) { return [r.line, r.adm, r.name, r.className || '', r.status, r.notes.join('; ')]; }), [1]); };
    }
    $('#xf', m).onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (!window.XLSX_MINI || !window.XLSX_MINI.read) { res.textContent = 'Excel reader missing — refresh the page (Ctrl+F5).'; return; }
      res.innerHTML = '<p class="muted">Reading the file…</p>'; btn.disabled = true;
      window.XLSX_MINI.read(f, 'Students').then(function (x) {
        var hi = -1, map = {};
        for (var i = 0; i < Math.min(x.rows.length, 15) && hi < 0; i++) { var r = x.rows[i] || []; if (r.some(function (c) { return /^admission no\.?$/i.test(String(c || '').trim()); })) hi = i; }
        if (hi < 0) { res.innerHTML = '<p style="color:var(--red-d)">Could not find the heading row (a column called <b>Admission No.</b>) in sheet “' + esc(x.sheet) + '”.</p>'; return; }
        (x.rows[hi] || []).forEach(function (h, ci) { var k = String(h || '').trim().toLowerCase(); Object.keys(IMP_COLS).forEach(function (key) { if (map[key] === undefined && IMP_COLS[key].indexOf(k) >= 0) map[key] = ci; }); });
        rows = [];
        for (var j = hi + 1; j < x.rows.length; j++) { var row = x.rows[j]; if (!row || !row.some(function (c) { return c !== undefined && c !== ''; })) continue;
          var o = { line: j + 1 }; Object.keys(map).forEach(function (k) { var v = row[map[k]]; if (v !== undefined && v !== '') o[k] = v; }); if (o.name || o.admissionNo) rows.push(o); }
        if (!rows.length) { res.innerHTML = '<p class="muted">No student rows found under the headings.</p>'; return; }
        batches(rows, true, function (i, n) { res.innerHTML = '<p class="muted">Checking ' + Math.min(i + 60, n) + ' of ' + n + ' rows…</p><div class="bar"><i style="width:' + Math.round(i * 100 / n) + '%"></i></div>'; }).then(function (list) { checked = list; report(list, false); btn.disabled = !list.some(function (r) { return r.status === 'ok'; }); }, function (r) { res.textContent = (r && r.error) || 'Could not check the rows.'; });
      }, function (e) { res.innerHTML = '<p style="color:var(--red-d)">' + esc(e && e.message || 'Could not read this file.') + '</p>'; });
    };
    m.on('go', function () {
      if (!checked) return;
      var todo = rows.filter(function (r, i) { return checked[i] && checked[i].status === 'ok'; });
      if (!todo.length) return;
      if (!confirm('Import ' + todo.length + ' student(s) now?')) return;
      btn.disabled = true;
      batches(todo, false, function (i, n) { res.innerHTML = '<p class="muted">Importing ' + Math.min(i + 60, n) + ' of ' + n + '…</p><div class="bar"><i style="width:' + Math.round(i * 100 / n) + '%"></i></div>'; })
        .then(function (list) { return api('students.importDone', {}).then(function () { report(list, true); btn.textContent = 'Done'; btn.disabled = false; m.on('go', function () { m.close(); }); refreshList(); }); }, function (r) { res.textContent = (r && r.error) || 'Import stopped. Rows already saved stay; run it again to continue.'; btn.disabled = false; });
    });
    function refreshList() { if (location.hash.indexOf('#/students') === 0) { var v = $('#view'); if (v) VIEWS.students(v); } }
  }

  /** Photo day / first loading: pick many photos named by admission no. ("2931 - SHIVIKA RAJ.jpg"). */
  function bulkPhotos() {
    var m = E.modal('Upload many photos', '<p class="small muted">Choose the photos (you can select a whole class folder\'s photos at once). Each file name must <b>start with the admission number</b>, for example <b>2931 - SHIVIKA RAJ.jpg</b> or <b>2931.jpg</b>. Photos are cropped to passport size automatically.</p>' +
      '<input type="file" id="bf" accept="image/*" multiple><label class="row" style="gap:8px;color:var(--ink);margin-top:8px"><input type="checkbox" id="brep" style="width:auto"> Replace photos students already have</label><div id="bres" style="margin-top:10px"></div>', [['go', 'Save photos', 'primary']], true);
    var files = [], match = [];
    var off = function () { m.close(); window.removeEventListener('hashchange', off); }; window.addEventListener('hashchange', off);
    $('#bf', m).onchange = function () {
      files = Array.prototype.slice.call(this.files || []);
      if (!files.length) return;
      $('#bres', m).innerHTML = '<p class="muted">Checking ' + files.length + ' file names…</p>';
      api('students.photoMatch', { names: files.map(function (f) { return f.name; }) }).then(function (r) {
        if (!r.ok) { $('#bres', m).textContent = r.error; return; }
        match = r.data; show();
      });
    };
    $('#brep', m).onchange = show;
    function show() {
      var rep = $('#brep', m).checked, ok = match.filter(function (x) { return x.found && (rep || !x.hasPhoto); }), have = match.filter(function (x) { return x.found && x.hasPhoto && !rep; }), no = match.filter(function (x) { return !x.found; });
      $('#bres', m).innerHTML = E.tiles([['Will be saved', ok.length, ok.length ? 'g' : ''], ['Already have a photo', have.length], ['Not matched', no.length, no.length ? 'r' : '']]) +
        (no.length ? '<details open style="margin-top:8px"><summary><b>Not matched — rename these files</b></summary>' + E.table(['File', 'Why'], no.map(function (x) { return [esc(x.name), esc(x.reason)]; })) + '</details>' : '') +
        (ok.length ? '<details style="margin-top:8px"><summary>Will be saved (' + ok.length + ')</summary>' + E.table(['File', 'Student', 'Class'], ok.slice(0, 400).map(function (x) { return [esc(x.name), esc(x.adm + ' · ' + x.student), esc(x.className)]; })) + '</details>' : '');
    }
    m.on('go', function (btn) {
      var rep = $('#brep', m).checked, todo = match.map(function (x, i) { return { x: x, f: files[i] }; }).filter(function (t) { return t.x.found && (rep || !t.x.hasPhoto); });
      if (!todo.length) { m.err('Nothing to save — choose photos first.'); return; }
      btn.disabled = true; var done = 0, failed = [];
      (function next(i) {
        if (i >= todo.length) { $('#bres', m).innerHTML = '<p><b>' + done + ' photo(s) saved.</b>' + (failed.length ? '</p><p style="color:var(--red)">Not saved: ' + failed.map(esc).join(', ') + '</p>' : '</p>'); btn.disabled = false; btn.textContent = 'Done'; m.on('go', function () { m.close(); }); return; }
        $('#bres', m).innerHTML = '<p class="muted">Saving ' + (i + 1) + ' of ' + todo.length + ' — ' + esc(todo[i].x.student) + '…</p><div class="bar"><i style="width:' + Math.round(i * 100 / todo.length) + '%"></i></div>';
        passport(todo[i].f).then(function (url) { return api('students.savePhoto', { studentId: todo[i].x.studentId, dataUrl: url }); })
          .then(function (r) { if (r && r.ok) done++; else failed.push(todo[i].x.name); }, function () { failed.push(todo[i].x.name); })
          .then(function () { next(i + 1); });
      })(0);
    });
  }

  VIEWS.students = function (v) {
    var Q = S.stuQ || {};
    S.stuQ = Q;
    var edit = can('students', 'edit');
    v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">School</div><h1>Students</h1></div><div class="row"><span class="chip" id="nx">Next admission no. …</span>' + (edit ? '<button class="btn" id="bim">Import from Excel</button><button class="btn" id="bph">Upload many photos</button><a class="btn primary" href="#/student-new">+ Add student</a>' : '') + '</div></section>' +
      '<section class="card grid g4" style="gap:10px"><label>Show<select id="fst"><option value="active">Active students</option><option value="left">Inactive — left / TC</option></select></label><label>Class<select id="fc">' + opt(lk('classes'), Q.classId, 'Choose a class') + '</select></label><label>Section<select id="fs">' + opt(sections(Q.classId), Q.sectionId, 'All sections') + '</select></label>' +
      '<div id="lfx" class="grid g4" style="grid-column:1/-1;gap:10px;display:none"><label>Left from<input type="date" id="lf1"></label><label>Left up to<input type="date" id="lf2"></label><label>How they left<select id="lft"><option value="">All</option><option value="tc">TC issued</option><option value="tc_outside">TC given earlier / outside</option><option value="no_tc">Left without TC</option><option value="struck_off">Name struck off</option><option value="passed_out">Passed out</option><option value="cancelled">Admission cancelled</option><option value="other">Other</option></select></label><label>Name / adm. no. / mobile<input id="lfq"></label></div>' +
      '<label>Sort by<select id="fso"><option value="roll">Section & roll no.</option><option value="name">Name A–Z</option><option value="adm">Admission no.</option><option value="newest">Newest admission first</option></select></label><label class="row" id="fiw" style="gap:8px;color:var(--ink);align-self:end"><input type="checkbox" id="fi" style="width:auto"' + (Q.incompleteOnly ? ' checked' : '') + '> Only incomplete profiles</label></section>' +
      (edit ? '<div class="row" id="tools" style="display:none"><button class="btn" id="auto">Auto-assign sections…</button><button class="btn" id="rolls">Renumber roll numbers</button></div>' : '') +
      '<div id="sl" class="muted">Choose a class to see its students, or search above (Ctrl K).</div>';
    api('students.nextAdmissionNo', {}).then(function (r) { if (r.ok) $('#nx', v).textContent = 'Next admission no. ' + r.data.next; });
    if ($('#bph', v)) $('#bph', v).onclick = bulkPhotos;
    if ($('#bim', v)) $('#bim', v).onclick = importExcel;
    Q.session = E.viewState() === 'running' ? '' : E.viewSession();
    function read() { Q.classId = $('#fc', v).value; Q.sectionId = $('#fs', v).value; Q.incompleteOnly = $('#fi', v).checked; Q.lf1 = $('#lf1', v).value; Q.lf2 = $('#lf2', v).value; Q.lft = $('#lft', v).value; Q.lfq = $('#lfq', v).value.trim(); }
    $('#fst', v).value = Q.show || 'active';
    $('#fso', v).value = Q.sort || 'roll'; $('#fso', v).onchange = function () { Q.sort = this.value; load(); };
    ['lf1', 'lf2', 'lft', 'lfq'].forEach(function (k) { if (Q[k]) $('#' + k, v).value = Q[k]; });
    function showMode() { var left = Q.show === 'left'; $('#lfx', v).style.display = left ? 'grid' : 'none'; $('#fiw', v).style.display = left ? 'none' : 'flex'; }
    showMode();
    $('#fst', v).onchange = function () { Q.show = this.value; showMode(); load(); };
    ['#lf1', '#lf2', '#lft'].forEach(function (k) { $(k, v).onchange = function () { read(); load(); }; });
    var lqT; $('#lfq', v).oninput = function () { clearTimeout(lqT); lqT = setTimeout(function () { read(); load(); }, 350); };
    $('#fc', v).onchange = function () { Q.classId = this.value; Q.sectionId = ''; $('#fs', v).innerHTML = opt(sections(Q.classId), '', 'All sections'); load(); };
    ['#fs', '#fi'].forEach(function (s) { $(s, v).onchange = function () { read(); load(); }; });
    function load() {
      var box = $('#sl', v), tools = $('#tools', v);
      if (tools) tools.style.display = Q.classId ? 'flex' : 'none';
      if (Q.show === 'left') { if (tools) tools.style.display = 'none'; return leftList(box); }
      if (!Q.classId && !Q.incompleteOnly && !Q.session) { box.className = 'muted'; box.textContent = 'Choose a class to see its students, or search above (Ctrl K).'; return; }
      var q = {}; ['classId', 'sectionId', 'incompleteOnly', 'session'].forEach(function (k) { if (Q[k]) q[k] = Q[k]; });
      api('students.list', q).then(function (r) {
        if (!r.ok) { box.textContent = r.error; return; }
        var num = function (x) { var n = parseFloat(String(x).replace(/[^0-9.]/g, '')); return isNaN(n) ? 1e12 : n; };
        var rows = r.data.slice().sort(function (a, b) {
          if (Q.sort === 'name') return String(a.name).localeCompare(String(b.name), 'en', { numeric: true });
          if (Q.sort === 'adm') return num(a.admissionNo) - num(b.admissionNo) || String(a.admissionNo).localeCompare(String(b.admissionNo));
          if (Q.sort === 'newest') return String(b.admittedOn || '').localeCompare(String(a.admittedOn || '')) || num(b.admissionNo) - num(a.admissionNo);
          return String(a.section).localeCompare(String(b.section)) || (Number(a.rollNo) || 999) - (Number(b.rollNo) || 999) || String(a.name).localeCompare(String(b.name)); });
        box.className = 'card tablebox';
        box.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + rows.length + ' students <button class="btn small" id="sxl" style="margin-left:8px">Excel</button></b><span class="small muted">Boys ' + rows.filter(function (x) { return x.gender === 'Male'; }).length + ' · Girls ' + rows.filter(function (x) { return x.gender === 'Female'; }).length + '</span></div><table><thead><tr><th>Roll</th><th>Adm.</th><th>Name</th><th>Class</th><th>Father</th><th>Mobile</th><th>Profile</th></tr></thead><tbody>' +
          rows.map(function (s) { return '<tr><td>' + esc(s.rollNo || '') + '</td><td>' + esc(s.admissionNo) + '</td><td><a href="#/student?id=' + encodeURIComponent(s.id) + '"><b>' + esc(s.name) + '</b></a>' + (s.status && s.status !== 'active' ? ' <span class="pill">Left</span>' : '') + '</td><td>' + esc(s.className + (s.section ? '-' + s.section : '')) + '</td><td>' + esc(s.fatherName || '') + '</td><td>' + esc(s.mobile || '') + '</td><td>' + (s.missing ? '<span class="pill y" title="' + esc((s.missingList || []).join(', ')) + '">' + s.missing + ' missing</span>' : '<span class="pill g">Complete</span>') + '</td></tr>'; }).join('') + '</tbody></table>';
        var sx = $('#sxl', box); if (sx) sx.onclick = function () { var xd = xdefs(); E.xlsx('Students', 'Students', ['Roll', 'Adm. no.', 'Name', 'Class', 'Section', 'Gender', 'Father', 'Mobile'].concat(xd.map(function (x) { return x.name; })), rows.map(function (s) { return [s.rollNo || '', s.admissionNo, s.name, s.className, s.section, s.gender || '', s.fatherName || '', s.mobile || ''].concat(xd.map(function (x) { return (s.extra || {})[x.id] || ''; })); }), [1, 7]); };
      });
    }
    function leftList(box) {
      box.className = 'muted'; box.textContent = 'Loading…';
      api('students.left', { classId: Q.classId || undefined, from: Q.lf1 || undefined, to: Q.lf2 || undefined, exitType: Q.lft || undefined, q: Q.lfq || undefined }).then(function (r) {
        if (!r.ok) { box.textContent = r.error; return; }
        var rows = r.data, k = {}; rows.forEach(function (x) { k[x.exitType || ''] = (k[x.exitType || ''] || 0) + 1; });
        box.className = 'card tablebox';
        box.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:8px"><b>' + rows.length + (rows.length === 1 ? ' student' : ' students') + ' left</b><span class="small muted">With TC ' + ((k.tc || 0) + (k.tc_outside || 0)) + ' · Without TC ' + (k.no_tc || 0) + ' · Struck off ' + (k.struck_off || 0) + ' · Passed out ' + (k.passed_out || 0) + '</span>' + (rows.length ? '<button class="btn" id="lxl">Excel</button>' : '') + '</div>' +
          E.table(['Left on', 'Adm. no.', 'Student', 'Last class', 'How they left', 'TC no.', 'Reason', 'Going to', 'Dues when left'], rows.map(function (s) {
            return [esc(E.d(s.leftOn)), esc(s.admissionNo), '<a href="#/student?id=' + encodeURIComponent(s.id) + '"><b>' + esc(s.name) + '</b></a><div class="small muted">' + esc(s.fatherName || '') + (s.mobile ? ' · ' + esc(s.mobile) : '') + '</div>', esc(s.className + (s.section ? '-' + s.section : '')),
              E.pill(s.exitLabel.replace(/^Left — /, ''), s.exitType === 'tc' || s.exitType === 'tc_outside' ? 'g' : s.exitType === 'no_tc' || s.exitType === 'struck_off' ? 'r' : s.exitType ? 'b' : 'y'), esc(s.tcNo), esc(s.reason), esc(s.goingTo), s.duesAtExit && Number(s.duesAtExit) > 0 ? '<b style="color:var(--red-d)">₹' + esc(s.duesAtExit) + '</b>' : (s.duesAtExit !== '' && s.duesAtExit != null ? 'Nil' : '')];
          }), { empty: 'No student left in this period.' });
        if ($('#lxl', box)) $('#lxl', box).onclick = function () { E.xlsx('Students who left', 'Left', ['Left on', 'Adm. no.', 'Student', 'Father', 'Mobile', 'Last class', 'How they left', 'TC no.', 'TC date', 'Reason', 'Going to', 'Told by', 'Dues when left', 'Note', 'Recorded by'], rows.map(function (s) { return [s.leftOn, s.admissionNo, s.name, s.fatherName, s.mobile, s.className + (s.section ? '-' + s.section : ''), s.exitLabel, s.tcNo, s.tcDate, s.reason, s.goingTo, s.informedBy, s.duesAtExit, s.note, s.by]; })); };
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
      '</div>' + (xdefs(true).length ? '<div class="grid g3">' + xdefs(true).map(function (x) { return xinput(x, ''); }).join('') + '</div>' : '') + '<div class="muted small">* required. At least one parent mobile is needed.</div><div id="sib"></div><div class="err" id="e"></div><div class="row"><button class="btn primary" id="go">Add student</button><a class="btn" href="#/students">Cancel</a></div></form>';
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
      $$('input,select', f).forEach(function (el) { if (!el.name || el.value === '') return; if (el.name.indexOf('x.') === 0) { (d.extra = d.extra || {})[el.name.slice(2)] = el.value.trim(); return; } if (el.name.indexOf('f.') === 0) d.family[el.name.slice(2)] = el.value.trim(); else d[el.name] = el.value.trim(); });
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
      tabs.push(['history', 'Year by year' + (s.history && s.history.length ? ' (' + s.history.length + ')' : '')]);
      v.innerHTML = '<section class="card row" style="justify-content:space-between;align-items:center"><div class="row" style="gap:16px"><div id="ph" style="width:88px;height:104px;border-radius:16px;background:var(--ground);overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--mute);font-size:12px">' + (s.photoId ? 'Loading…' : 'No photo') + '</div>' +
        '<div><div class="muted small">Adm. No. ' + esc(s.admissionNo) + (s.rollNo ? ' · Roll ' + esc(s.rollNo) : '') + (s.status === 'upcoming' ? ' · <b style="color:var(--indigo)">ADMITTED FOR ' + esc(s.joinSession) + '</b>' : s.status !== 'active' ? ' · <b style="color:var(--red-d)">LEFT ' + esc(d10(s.leftOn)) + (s.tcRef ? ' · ' + esc(s.tcRef) : '') + '</b>' : '') + '</div><h1 style="font-size:26px">' + esc(s.name) + '</h1><div class="row small" style="gap:6px;margin-top:4px"><span class="pill">' + esc(s.className + (s.stream ? ' ' + s.stream : '') + (s.sectionName ? '-' + s.sectionName : '')) + '</span>' + (s.houseId ? '<span class="pill y">' + esc((L().houses.filter(function (h) { return h.id === s.houseId; })[0] || {}).name || '') + ' house</span>' : '') + '<span class="pill">' + esc((L().feeGroups.filter(function (g) { return g.id === s.feeGroupId; })[0] || {}).name || 'No fee group') + '</span>' + (s.missing.length ? '<span class="pill r" title="' + esc(s.missing.join(', ')) + '">' + s.missing.length + ' details missing</span>' : '<span class="pill g">Profile complete</span>') + '</div></div></div>' +
        '<div class="row">' + ((S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0) ? '<a class="btn small" id="docs" href="#/docs">Documents</a>' : '') + (edit ? '<label class="btn small" style="cursor:pointer">Upload photo<input type="file" id="pf" accept="image/jpeg,image/png" style="display:none"></label>' : '') + (seeFees ? '<a class="btn small" href="#/ledger?id=' + encodeURIComponent(id) + '">Ledger</a>' : '') + (can('fees.collect', 'edit') ? '<button class="btn small primary" id="col">Collect fee</button>' : '') + (edit ? '<button class="btn small" id="left">' + (s.status === 'left' ? 'Make active again' : s.status === 'upcoming' ? 'Cancel admission / left' : 'Student leaving…') + '</button>' : '') + '</div></section>' +
        (s.missing.length ? '<div class="note small">Still to fill: ' + esc(s.missing.join(', ')) + '</div>' : '') +
        '<div class="seg" role="tablist">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + esc(t[1]) + '</button>'; }).join('') + '</div><div id="tb"></div>';
      $$('[data-t]', v).forEach(function (b) { b.onclick = function () { tab = S.stuTab = b.getAttribute('data-t'); draw(); }; });
      if (s.photoId) api('students.photo', { studentId: id }).then(function (r) { var ph = $('#ph', v); if (ph && r.ok && r.data.dataUrl) ph.innerHTML = '<img alt="Photo of ' + esc(s.name) + '" src="' + r.data.dataUrl + '" style="width:100%;height:100%;object-fit:cover">'; });
      var dl = $('#docs', v); if (dl) dl.onclick = function () { S.docSid = id; };
      var pf = $('#pf', v); if (pf) pf.onchange = function () { if (pf.files[0]) photo(pf.files[0]); };
      var col = $('#col', v); if (col) col.onclick = function () { S.pickStudent = { id: s.id, name: s.name, admissionNo: s.admissionNo, className: s.className, section: s.sectionName, classId: s.classId, transportSlabId: s.transportSlabId, fatherName: f.fatherName, mobile: f.fatherMobile || f.motherMobile }; location.hash = '#/collect'; };
      var lf = $('#left', v); if (lf) lf.onclick = function () {
        if (s.status === 'active' || s.status === 'upcoming') exitBox(s);
        else if (s.status === 'left') E.confirmBox('Bring ' + s.name + ' back as an active student? The exit record will be cleared.', 'Make active').then(function (y) { if (y) api('students.setStatus', { id: id, status: 'active' }).then(function (r) { toast(r.ok ? 'Student is active again' : r.error); load(); }); });
      };
      var tb = $('#tb', v);
      if (tab === 'details') details(tb); else if (tab === 'family') family(tb); else if (tab === 'fees') fees(tb); else if (tab === 'history') history(tb); else siblings(tb);
    }
    /* Student leaving: how, when, why, where to, TC — a clear exit record. */
    function exitBox(s) {
      api('students.exitInfo', { id: s.id }).then(function (r) {
        if (!r.ok) { toast(r.error); return; }
        var x = r.data, m = document.createElement('div'); m.className = 'modal';
        var types = [['tc', 'With TC — issue the TC now', 'Opens Certificates ▸ TC. The student is marked left when the TC is issued.'], ['tc_outside', 'With TC — already given (handwritten / old book)', 'Write the TC number and date.'], ['no_tc', 'Left without TC', 'Parents did not take a TC. A TC can still be issued later.'], ['struck_off', 'Name struck off', 'Long absence or fees unpaid — the school removed the name.'], ['passed_out', 'Passed out', 'Finished Class X / XII and is not continuing.'], ['cancelled', 'Admission cancelled', 'Admitted, but parents withdrew before or soon after joining.'], ['other', 'Other', '']];
        if (x.upcoming) types = types.filter(function (t) { return t[0] === 'cancelled' || t[0] === 'other'; });
        m.innerHTML = '<form class="card grid" role="dialog" aria-modal="true" style="gap:12px;max-width:640px;width:100%"><h2 style="margin:0">' + esc(s.name) + ' is leaving</h2><div class="small muted">Adm. ' + esc(s.admissionNo) + ' · ' + esc(s.className + (s.sectionName ? '-' + s.sectionName : '')) + '</div>' +
          (x.tc ? '<div class="note ok small">TC <b>' + esc(x.tc) + '</b> is already issued.</div>' : '') +
          (Number(x.dues) > 0 ? '<div class="note bad small">Fees due today: <b>₹' + esc(x.dues) + '</b>. This is saved with the exit record.</div>' : '<div class="note ok small">No fees due.</div>') +
          '<div><div class="small" style="margin-bottom:6px"><b>How is the student leaving?</b></div><div class="grid" style="gap:6px">' + types.map(function (t, n) { return '<label class="tickrow" style="align-items:flex-start;gap:10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;cursor:pointer"><input type="radio" name="et" value="' + t[0] + '" style="width:auto;margin-top:3px"' + (n === 0 && !x.upcoming ? '' : '') + '><span><b>' + esc(t[1]) + '</b>' + (t[2] ? '<br><span class="small muted">' + esc(t[2]) + '</span>' : '') + '</span></label>'; }).join('') + '</div></div>' +
          '<div id="exf" class="grid g2" style="gap:10px;display:none">' +
          '<label>Date of leaving<input type="date" name="d" value="' + E.today() + '"></label>' +
          '<label>Reason<select name="r"><option value="">Choose…</option>' + x.reasons.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></label>' +
          '<label data-tc>TC number<input name="tn" placeholder="e.g. TC 12/345"></label><label data-tc>TC date<input type="date" name="td"></label>' +
          '<label>Going to (new school / city)<input name="g" placeholder="Optional"></label>' +
          '<label>Told by<select name="ib"><option value="">—</option><option>Father</option><option>Mother</option><option>Guardian</option><option>Written application</option><option>Phone call</option><option>School decision</option></select></label>' +
          '<label style="grid-column:1/-1">Note<textarea name="n" rows="2" placeholder="Anything else to remember — books / ID card returned, fees settled, etc."></textarea></label></div>' +
          '<div class="err" data-e></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="no">Go back</button><button class="btn primary" id="exgo" disabled>Save exit</button></div></form>';
        document.body.appendChild(m);
        var f = $('form', m);
        $('[data-a=no]', m).onclick = function () { m.remove(); };
        $$('[name=et]', m).forEach(function (rb) { rb.onchange = function () {
          var t = rb.value; $('#exgo', m).disabled = false;
          if (t === 'tc') { $('#exf', m).style.display = 'none'; $('#exgo', m).textContent = 'Go to TC'; return; }
          $('#exf', m).style.display = 'grid'; $('#exgo', m).textContent = 'Save exit';
          $$('[data-tc]', m).forEach(function (l) { l.style.display = t === 'tc_outside' ? '' : 'none'; });
          if (t === 'passed_out') f.r.value = 'Completed school';
        }; });
        f.onsubmit = function (e) {
          e.preventDefault();
          var t = (f.querySelector('[name=et]:checked') || {}).value;
          if (t === 'tc') { m.remove(); S.ceTab = 'make'; S.ceKind = 'tc'; S.ceStudent = { id: s.id, name: s.name, admissionNo: s.admissionNo, className: s.className }; location.hash = '#/certificates'; return; }
          api('students.setStatus', { id: s.id, status: 'left', exitType: t, leftOn: f.d.value, reason: f.r.value, tcNo: f.tn.value.trim(), tcDate: f.td.value, goingTo: f.g.value.trim(), informedBy: f.ib.value, note: f.n.value.trim() }).then(function (r2) {
            if (!r2.ok) { $('[data-e]', m).textContent = r2.error; return; }
            m.remove(); toast('Marked as left — kept in Inactive students'); load();
          });
        };
      });
    }
    function field(name, label, val, type, extra) { return '<label>' + esc(label) + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (edit ? '' : ' disabled') + (extra || '') + '></label>'; }
    function sel(name, label, options, val, blank) { return '<label>' + esc(label) + '<select name="' + name + '"' + (edit ? '' : ' disabled') + '>' + opt(options, val, blank == null ? '—' : blank) + '</select></label>'; }
    function history(b) {
        var s = P.student, h = s.history || [], RES = { promoted: 'Promoted', not_promoted: 'Not promoted', withheld: 'Promotion withheld', conditional: 'Conditional promotion', left: 'Left / TC', passed_out: 'Passed out' };
        b.innerHTML = '<section class="card"><h2>Year by year</h2><p class="muted small">Class, section and roll number of every session in this school — kept even after the child leaves. Report cards, receipts and attendance of each year stay with that year.</p>' +
          E.table(['Session', 'Class', 'Roll', 'Result'], h.map(function (x) { return [esc(x.session), esc(x.className + (x.section ? '-' + x.section : '')), esc(x.rollNo), esc(RES[x.result] || x.result || '')]; }).concat(s.status === 'active' ? [['<b>' + esc(S.boot.settings.currentSession) + '</b>', '<b>' + esc(s.className + (s.sectionName ? '-' + s.sectionName : '')) + '</b>', esc(s.rollNo || ''), 'Now studying']] : s.status === 'upcoming' ? [['<b>' + esc(s.joinSession) + '</b>', '<b>' + esc(s.className) + '</b>', '', 'Admitted — joins on 1 April']] : []), { empty: 'First year in school.' }) +
          (s.status !== 'active' && s.status !== 'upcoming' ? '<div class="note small" style="margin-top:10px;line-height:1.7"><b>Exit record</b><br>Left on <b>' + esc(d10(s.leftOn)) + '</b> · ' + esc(({ tc: 'TC issued', tc_outside: 'TC given (outside the ERP)', no_tc: 'Left without TC', struck_off: 'Name struck off', passed_out: 'Passed out', cancelled: 'Admission cancelled', other: 'Other' })[s.exitType] || (s.tcRef ? 'TC issued' : 'No details recorded')) + ((s.tcRef || s.exitTcNo) ? ' · TC <b>' + esc(s.tcRef || s.exitTcNo) + '</b>' : '') + (s.exitReason ? '<br>Reason: ' + esc(s.exitReason) : '') + (s.exitTo ? '<br>Going to: ' + esc(s.exitTo) : '') + (s.exitInformedBy ? '<br>Told by: ' + esc(s.exitInformedBy) : '') + (s.exitDues !== undefined && s.exitDues !== '' ? '<br>Fees due when left: ' + (Number(s.exitDues) > 0 ? '<b style="color:var(--red-d)">₹' + esc(s.exitDues) + '</b>' : 'Nil') : '') + (s.exitNote ? '<br>Note: ' + esc(s.exitNote) : '') + (s.exitBy ? '<br><span class="muted">Recorded by ' + esc(s.exitBy) + '</span>' : '') + '</div>' : '') + '</section>';
      }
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
        (xdefs().length ? '<h2 style="margin:4px 0 0">More details</h2><div class="grid g3">' + xdefs().map(function (x) { return xinput(x, (s.extra || {})[x.id], !edit); }).join('') + '</div>' : '') +
        '<label>Principal’s remarks<textarea name="remarks" rows="2"' + (edit ? '' : ' disabled') + '>' + esc(s.remarks || '') + '</textarea></label>' +
        (edit ? '<div class="err" id="e"></div><div><button class="btn primary" id="sv">Save changes</button></div>' : '') + '</form>';
      var df = $('#df', tb);
      var cl = df.classId; if (cl) cl.onchange = function () { df.sectionId.innerHTML = opt(sections(cl.value), '', '—'); };
      if (edit) df.onsubmit = function (e) {
        e.preventDefault();
        var d = { id: id };
        $$('input,select,textarea', df).forEach(function (el) {
          if (!el.name || el.disabled) return;
          if (el.name.indexOf('x.') === 0) { var k = el.name.slice(2), was = (s.extra || {})[k] == null ? '' : String((s.extra || {})[k]); if (el.value !== was) (d.extra = d.extra || {})[k] = el.value; return; }
          var old = s[el.name] == null ? '' : (el.type === 'date' ? d10(s[el.name]) : String(s[el.name])); if (el.value !== old) d[el.name] = el.value;
        });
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
        (edit ? (s.familyShared ? '<label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" id="only" style="width:auto"> Change only this student (make a separate copy)</label>' : '') + '<div class="err" id="e"></div><div><button class="btn primary" id="sv">Save parents &amp; address</button></div>' : '') + '</form>' +
        (s.familyId ? '<section class="card row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">🎂 Wishes in the app</h2><p class="muted small" style="margin:4px 0 0">Birthday wishes for the father and mother and the parents’ anniversary wish go to this family on the dates above (switches in Phone app ▸ Wishes). Switch off for a family where it would hurt — for example if a parent has passed away. The child’s own birthday wish is not affected.</p></div><label class="row" style="gap:8px;font-weight:700"><input type="checkbox" id="fwish" style="width:auto"' + (String(f.noWishes) === 'true' ? '' : ' checked') + (edit ? '' : ' disabled') + '> Parent wishes ' + (String(f.noWishes) === 'true' ? 'off' : 'on') + '</label></section>' : '') +
        (s.familyId && (s.status || 'active') === 'active' ? '<section class="card" id="plog"><h2 style="margin:0">📱 Parent app login</h2><div class="muted small" style="margin-top:6px">Checking…</div></section>' : '');
      var pl = $('#plog', tb);
      if (pl) {
        var waMsg = function (r) {
          var kids = (r.children || []).join(', '), id = String(r.username).split('@')[0];
          return 'CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL\nSchool app login for ' + kids + '\n\nAndroid: install "CCDS Khagaul" from the Play Store.\niPhone: open www.ccdskhagaul.com/app in Safari.\n\nLogin ID: ' + id + ' (any of your children\u2019s admission numbers also works)\nPassword: ' + r.password + '\n\nPlease change the password after signing in (More \u25b8 Change password).';
        };
        var showPw = function (r) {
          var mob = String(f.fatherMobile || f.motherMobile || '').replace(/\D/g, '').slice(-10), msg = waMsg(r);
          $('#plr', pl).innerHTML = '<div class="note" style="margin-top:10px">Password: <b style="font-size:18px;letter-spacing:1px">' + esc(r.password) + '</b> — shown only now. ' +
            (mob.length === 10 ? '<a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/91' + mob + '?text=' + encodeURIComponent(msg) + '">Send on WhatsApp</a> ' : '<span class="muted">No mobile number saved for this family.</span> ') + '<button class="btn" type="button" id="plc">Copy message</button></div>';
          $('#plc', pl).onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).then(function () { E.toast('Message copied'); }).catch(function () { window.prompt('Copy this message', msg); }); };
        };
        E.call('parents.login', { studentId: s.id }).then(function (r) {
          var id = String(r.username).split('@')[0];
          pl.innerHTML = '<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">📱 Parent app login</h2><p class="muted small" style="margin:4px 0 0">One login for the whole family (' + esc((r.children || []).join(', ')) + '). The parent signs in with <b>' + esc(id) + '</b> or any child\u2019s admission number. Last sign-in: ' + (r.lastLogin ? E.dt(r.lastLogin) : 'never') + '.</p></div>' +
            (edit ? '<div class="row" style="gap:8px"><button class="btn" type="button" id="plz">Reset to starting password</button><button class="btn" type="button" id="pln">Set a new password</button></div>' : '') + '</div><div id="plr"></div>';
          if (r.created && r.password) showPw(r);
          if (!edit) return;
          $('#plz', pl).onclick = function () { var b = this; E.confirmBox('Reset this family\u2019s app password to the starting password? They will be signed out of the app.', 'Reset').then(function (y) { if (y) E.call('parents.reset', { studentId: s.id }, b, 'Password reset').then(function (x) { showPw({ username: x.username, password: x.password, children: r.children }); }); }); };
          $('#pln', pl).onclick = function () { var b = this; E.ask('New app password', E.fld('Password (at least 6 characters)', '<input name="pw" autocomplete="off">', true), 'Set password').then(function (o) { if (o && o.pw) E.call('parents.reset', { studentId: s.id, newPassword: o.pw }, b, 'Password set').then(function (x) { showPw({ username: x.username, password: x.password, children: r.children }); }); }); };
        }).catch(function (r) { pl.innerHTML = '<h2 style="margin:0">📱 Parent app login</h2><div class="muted small" style="margin-top:6px">' + esc(r.error || '') + '</div>'; });
      }
      var fw = $('#fwish', tb); if (fw) fw.onchange = function () { E.call('students.wishes', { studentId: s.id, on: fw.checked }, null, fw.checked ? 'Parent wishes on' : 'Parent wishes off for this family').then(function (r) { f.noWishes = r.on ? false : true; fw.parentNode.lastChild.textContent = ' Parent wishes ' + (r.on ? 'on' : 'off'); }).catch(function () { fw.checked = !fw.checked; }); };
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
      passport(file).then(function (url) {
        api('students.savePhoto', { studentId: id, dataUrl: url }).then(function (res) { toast(res.ok ? 'Photo saved' : res.error); load(); });
      }, function () { toast('That file is not a photo the ERP can read. Use JPG or PNG.'); });
    }
    load();
  };
})();
