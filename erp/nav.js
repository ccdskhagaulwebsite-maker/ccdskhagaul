/* CCDS ERP — the full menu (loaded after every screen file). */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, IC = E.IC, can = E.can, VIEWS = E.VIEWS, esc = E.esc, $ = E.$;
  var I = {
    exam: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    learn: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    bus: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 11h18M7 21v-4M17 21v-4"/>',
    lib: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/>',
    door: '<path d="M3 21h18M6 21V3h12v18M14 12h.01"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    box: '<path d="M21 16V8l-9-5-9 5v8l9 5 9-5zM3.3 7L12 12l8.7-5M12 22V12"/>',
    id: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M15 9h3M15 13h3M6 17c1-2 5-2 6 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    staff: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>'
  };
  var heads = function () { return S.user.superAdmin || S.user.kind === 'ad'; };
  var staffish = function () { return S.user.kind !== 'pa'; };
  var NAV = [
    ['home', 'Home', IC.home, null],
    ['sec', 'Reports'],
    ['analysis', 'Progress & analysis', IC.grid, heads],
    ['mgmtreport', 'Report to Management', IC.book, heads],
    ['mylists', 'My lists (make a report)', IC.list, 'students'],
    ['sec', 'Fees & receipts'],
    ['collect', 'Collect & record', IC.fee, 'fees.collect'],
    ['familycollect', 'Family receipt', IC.fee, 'fees.collect'],
    ['daybook', 'Day book', IC.book, 'fees.registers'],
    ['dues', 'Defaulters', IC.list, 'fees.registers'],
    ['demand', 'Demand register', IC.grid, 'fees.registers'],
    ['registers', 'Receipt registers', IC.list, 'fees.registers'],
    ['discounts', 'Discount register', IC.list, function () { return S.user.superAdmin || S.user.kind === 'ad' || S.user.kind === 'fi'; }],
    ['feetools', 'Online pay & receipt tools', I.rupee, 'fees.collect'],
    ['feestructure', 'Fee structure', IC.fee, 'fees.structure'],
    ['refunds', 'Refunds', I.rupee, 'fees.collect'],
    ['sec', 'Students'],
    ['students', 'Students', IC.student, 'students'],
    ['admissions', 'Online registrations', I.id, function () { return S.user.superAdmin || (S.user.perms['adm.applications'] || 'none') !== 'none'; }],
    ['enquiries', 'Enquiries', I.bell, function () { return S.user.superAdmin || (S.user.perms['adm.applications'] || 'none') !== 'none'; }],
    ['attendance', 'Attendance', IC.check, 'attendance'],
    ['life', 'Student life', I.heart, 'students'],
    ['requests', 'Parent requests', I.bell, function () { return staffish() && can('home'); }],
    ['discipline', 'Discipline register', I.shield, function () { return staffish(); }],
    ['earlywarning', 'Early warning', I.shield, 'students'],
    ['certificates', 'Certificates & TC', I.id, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0; }],
    ['idcards', 'ID cards', I.id, 'students'],
    ['docs', 'Scanned documents', I.id, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0; }],
    ['promotion', 'Promotion & new session', IC.student, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0; }],
    ['exports', 'CBSE / UDISE+ / APAAR', IC.list, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0; }],
    ['sec', 'Exams'],
    ['marks', 'Marks entry', I.exam, 'exams'],
    ['classtests', 'Class tests', I.exam, 'exams'],
    ['coscholastic', 'Co-scholastic', I.exam, 'exams'],
    ['remarks', 'Remarks', I.exam, 'exams'],
    ['results', 'Results & award roll', IC.grid, 'exams'],
    ['printcentre', 'Exam print centre', IC.book, function () { return can('exams') && (S.user.superAdmin || ['ad', 'of', 'te'].indexOf(S.user.kind) >= 0); }],
    ['marksmonitor', 'Who has finished?', IC.check, 'exams'],
    ['routine', 'Exam routine', IC.cal, 'exams'],
    ['teachers', 'Who teaches what', IC.users, 'exams'],
    ['subjects', 'Subjects per class', IC.grid, 'exams'],
    ['sec', 'Teaching'],
    ['timetable', 'Timetable', IC.cal, 'timetable'],
    ['plans', 'Weekly lesson plan', I.learn, 'lessons'],
    ['syllabusboard', 'Syllabus progress', IC.grid, 'lessons'],
    ['approvals', 'Plan approvals', IC.check, 'lessons'],
    ['observation', 'Classroom observation', IC.check, function () { return heads() || (staffish() && can('lessons')); }],
    ['lms', 'LMS class', I.learn, 'lessons'],
    ['online', 'Online classes', I.learn, 'lessons'],
    ['qbank', 'Question bank', IC.list, 'lessons'],
    ['tests', 'Online tests', I.exam, 'lessons'],
    ['sec', 'Staff'],
    ['staff', 'Staff & payroll', I.staff, function () { return can('staff') || can('payroll'); }],
    ['mystaff', 'My leave & payslips', IC.clock, staffish],
    ['sec', 'Campus'],
    ['calendar', 'School calendar', IC.cal, null],
    ['birthdays', 'Birthdays', I.heart, 'home'],
    ['transport', 'Transport', I.bus, 'transport'],
    ['library', 'Library', I.lib, 'library'],
    ['visitors', 'Visitors', I.door, 'visitors'],
    ['gatepass', 'Gate pass', I.door, 'visitors'],
    ['stock', 'Stock & assets', I.box, staffish],
    ['sec', 'Accounts'],
    ['accounts', 'Accounts', I.rupee, 'accounts'],
    ['sec', 'Communication'],
    ['notices', 'Notices & messages', I.bell, 'messages'],
    ['appctl', 'Phone app', '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>', 'messages'],
    ['photos', 'Event photos', I.heart, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0 || can('messages', 'edit'); }],
    ['alerts', 'Automatic alerts', I.bell, heads],
    ['messaging', 'WhatsApp & SMS', I.bell, function () { return S.user.superAdmin; }],
    ['webdash', 'Website dashboard', IC.grid, function () { var p = S.user.perms || {}; return S.user.superAdmin || ['web.content', 'web.gallery', 'web.settings'].some(function (k) { return p[k] === 'edit'; }); }],
    ['sec', 'Setup'],
    ['users', 'Users & access', IC.key, 'setup.users'],
    ['settings', 'School settings', IC.gear, 'setup.settings'],
    ['privacy', 'Data privacy', I.shield, heads],
    ['masters', 'Masters', IC.grid, 'masters'],
    ['backup', 'Backup', I.shield, function () { return !!S.user.superAdmin; }],
    ['sessions', 'Sessions', IC.clock, function () { return S.user.superAdmin || ['sa', 'pr', 'ad', 'of', 'fi'].indexOf(S.user.kind) >= 0; }],
    ['activity', 'Activity log', IC.clock, 'activity']
  ];
  E.NAV.length = 0; NAV.forEach(function (n) { E.NAV.push(n); });

  /* Website dashboard (website account) — opens already signed in with this ERP login (one-time ticket, 60 s). */
  VIEWS.webdash = function (v) {
    v.innerHTML = E.page('Communication', 'Website dashboard', '', 'Notices, calendar, gallery, downloads, TCs and pages of www.ccdskhagaul.com are managed in the website dashboard. It opens in a new tab, already signed in with your ERP login.') +
      '<section class="card"><button class="btn primary" id="wd">Open the website dashboard</button><p class="muted small" style="margin-top:10px">What you can change there follows your ERP access to the "Website" area.</p></section>';
    $('#wd', v).onclick = function () {
      var b = this, w = window.open('', '_blank');
      E.call('sso.ticket', { client: 'website' }, b).then(function (r) { var u = 'https://www.ccdskhagaul.com/web-dashboard.html?ticket=' + encodeURIComponent(r.ticket); if (w) w.location.href = u; else location.href = u; })
        .catch(function (r) { if (w) w.close(); E.toast(r.error || 'Could not open.'); });
    };
  };

  VIEWS.discounts = function (v) {
    var Q = S.dsQ = S.dsQ || {};
    E.call('fees.discountRegister', Q).then(function (d) {
      var cols = ['Date', 'Receipt', 'Student', 'Adm. no.', 'Class', 'Head', 'Months', '₹ Amount', '₹ Given up', 'Kind', 'Reason', 'Given by'];
      v.innerHTML = E.page('Fees & receipts', 'Discount register', '<button class="btn" id="dx">Excel</button><button class="btn" id="dp">Print</button>', 'Every concession on a receipt and every late fine waived, with who gave it and why.') +
        '<section class="card row">' + E.fld('From', '<input type="date" id="df" value="' + esc(d.from) + '">') + E.fld('To', '<input type="date" id="dt" value="' + esc(d.to) + '">') + E.fld('Class', '<select id="dc">' + E.opt(E.classOpts(), Q.classId, 'All') + '</select>') + '<button class="btn" id="dg" style="align-self:flex-end">Show</button></section>' +
        E.tiles([['Total given up', E.rs(d.total), 'r'], ['Students', d.students], ['Fines waived', d.fines], ['Biggest reason', d.biggestReason || '—']]) +
        '<section class="card">' + E.table(cols, d.rows.map(function (r) { return [E.d(r.date), esc(r.receipt), esc(r.student), esc(r.admissionNo), esc(r.className), esc(r.head), esc(r.months), E.rs(r.amount), '<b>' + E.rs(r.concession) + '</b>', E.pill(r.kind, r.kind === 'Fine waived' ? 'y' : 'b'), esc(r.reason), esc(r.givenBy)]; })) + '</section>';
      $('#dg', v).onclick = function () { Q.from = $('#df', v).value; Q.to = $('#dt', v).value; Q.classId = $('#dc', v).value; VIEWS.discounts(v); };
      $('#dx', v).onclick = function () { E.xlsx('Discount register', 'Discounts', cols.map(function (c) { return c.replace('₹ ', ''); }), d.rows.map(function (r) { return [r.date, r.receipt, r.student, r.admissionNo, r.className, r.head, r.months, r.amount, r.concession, r.kind, r.reason, r.givenBy]; }), ['Adm. no.']); };
      $('#dp', v).onclick = function () { E.printDoc('Discount register', E.letterhead(E.schoolOf(), { codes: false }) + '<div class="band">DISCOUNT REGISTER — ' + E.d(d.from) + ' TO ' + E.d(d.to) + '</div>' + $('table', v).outerHTML + '<p>Total: <b>' + E.rs(d.total) + '</b></p>', 'td,th{font-size:10.5px}', true); };
    }).catch(function (r) { E.fail(v, r); });
  };
})();
