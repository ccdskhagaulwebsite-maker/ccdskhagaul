/* CCDS ERP — fee screens: collect & record (v2), fee structure, day book (4 views), demand register, defaulters, student ledger. */
(function () {
  'use strict';
  var E = window.ERP;
  if (!E) return;
  var S = E.S, api = E.api, esc = E.esc, $ = E.$, $$ = E.$$, rs = E.rs, can = E.can, toast = E.toast, busy = E.busy, MONTHS = E.MONTHS, VIEWS = E.VIEWS;
  var MODES = [['Cash', 'Cash'], ['UPI', 'UPI'], ['Card', 'Card'], ['Cheque', 'Cheque'], ['Bank', 'Bank / NEFT'], ['App', 'App proof'], ['Salary', 'Salary deduction']];

  function L() { return S.boot.lookups; }
  function head(name) { return L().feeHeads.filter(function (h) { return h.name === name; })[0]; }
  function clsName(id) { var c = L().classes.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function secName(id) { var c = L().sections.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function streamsOf(c) { return String((c && c.stream) || '').split(/[,/]/).map(function (x) { return x.trim(); }).filter(String); }
  function sessionNow() { return S.boot.settings.currentSession || ''; }
  function opt(list, cur, blank) { return (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function classOpts(cur, blank) { return opt(L().classes.map(function (c) { return [c.id, c.name]; }), cur, blank); }
  function sectionOpts(classId, cur, blank) { return opt(L().sections.filter(function (x) { return !classId || x.classId === classId; }).map(function (x) { return [x.id, (classId ? '' : clsName(x.classId) + '-') + x.name]; }), cur, blank); }
  function groupOpts(cur, blank) { return opt(L().feeGroups.map(function (g) { return [g.id, g.name]; }), cur, blank); }
  function today() { return E.today(); }
  function words(n) {
    n = Math.round(Number(n) || 0);
    var a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    var b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    function two(x) { return x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? '-' + a[x % 10] : ''); }
    function three(x) { return (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : ''); }
    if (!n) return 'Zero';
    var out = [], cr = Math.floor(n / 1e7), la = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1000) % 100, rest = n % 1000;
    if (cr) out.push(three(cr) + ' Crore'); if (la) out.push(two(la) + ' Lakh'); if (th) out.push(two(th) + ' Thousand'); if (rest) out.push(three(rest));
    return out.join(' ');
  }
  E.words = words;

  /** A small form in a modal. fields: [[name, label, type, value]] → Promise(values|null) */
  function askBox(title, intro, fields, okLabel) {
    return new Promise(function (resolve) {
      var m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<form class="card grid" role="dialog" aria-modal="true" style="gap:12px"><h2 style="margin:0">' + esc(title) + '</h2>' + (intro ? '<div class="small">' + intro + '</div>' : '') +
        fields.map(function (f) { return '<label>' + esc(f[1]) + (f[2] === 'textarea' ? '<textarea name="' + f[0] + '" rows="3">' + esc(f[3] || '') + '</textarea>' : '<input name="' + f[0] + '" type="' + (f[2] || 'text') + '" value="' + esc(f[3] == null ? '' : f[3]) + '">') + '</label>'; }).join('') +
        '<div class="err" data-e></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="no">Go back</button><button class="btn primary">' + esc(okLabel || 'Save') + '</button></div></form>';
      document.body.appendChild(m);
      var f = $('form', m);
      var first = $('input,textarea', f); if (first) first.focus();
      $('[data-a=no]', m).onclick = function () { m.remove(); resolve(null); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var out = {}; fields.forEach(function (fd) { out[fd[0]] = f[fd[0]].value.trim(); });
        var miss = fields.filter(function (fd) { return fd[4] !== false && !out[fd[0]]; });
        if (miss.length) { $('[data-e]', m).textContent = 'Please fill in: ' + miss.map(function (x) { return x[1]; }).join(', '); return; }
        m.remove(); resolve(out);
      };
    });
  }
  E.askBox = askBox;

  function dupBox(info) {
    E.infoBox('Receipt number already used', '<div class="note bad" style="font-size:14px;line-height:1.6"><b>' + esc(info.series) + ' receipt no. ' + esc(info.no) + '</b> is already entered.<br>' +
      (info.status === 'cancelled' ? 'Marked <b>Cancelled</b> on ' + esc(info.date) + (info.cancelReason ? ' — ' + esc(info.cancelReason) : '') :
        esc(info.name || '') + '<br>' + rs(info.amount) + ' ' + esc(info.payMode || '') + ' on ' + esc(info.date) + (info.items ? '<br>For: ' + esc(info.items) : '') + (info.enteredBy ? '<br>Entered by ' + esc(info.enteredBy) : '')) +
      '</div><p class="small muted">Check the number written on the hard copy.</p>');
  }

  /* =========================================================== Collect & record (v2) */
  VIEWS.collect = function (v) {
    if (!can('fees.collect')) { v.innerHTML = '<div class="card">You do not have access to fee collection.</div>'; return; }
    var st = S.boot.settings;
    var finePer = Number(st.lateFinePerMonth) || 0;
    var accts = L().bankAccounts || [];
    var defAcct = (accts.filter(function (b) { return String(b.isDefault) === 'true' || b.isDefault === true; })[0] || accts[0] || {}).id || '';
    var C = fresh(S.pickStudent || null);
    S.pickStudent = null;
    function fresh(stu) { return { tab: 'student', student: stu, dues: null, pick: {}, amt: {}, extra: [], sales: [], bus: false, busFee: '', busMonths: [], mode: 'Cash', ref: '', split: false, pays: [], recv: '', bank: defAcct, date: today(), paidOn: '', fineOn: true, fineReason: '', walk: { name: '', mobile: '' }, nums: {} }; }
    var series = {};
    function loadSeries() { series = {}; S.boot.series.forEach(function (s) { series[s.id] = s; }); }
    loadSeries();

    /* Two sessions open (from about January): fees for this year or for next year. A child admitted for next year pays
       only next year's fees. Next-year fees taken before 1 April are dated 1 April, with "paid on" = the real day. */
    var CUR = st.currentSession || '', NEXT = String(Number(String(CUR).slice(0, 4)) + 1) + '-' + String(Number(String(CUR).slice(0, 4)) + 2).slice(2);
    var OPEN = String(st.nextSessionOpen) === 'true' ? [CUR, NEXT] : [CUR];
    function setSession(ses) {
      C.session = ses; var start = String(ses).slice(0, 4) + '-04-01';
      if (ses !== CUR && today() < start) { C.date = start; C.paidOn = today(); } else if (ses === CUR) { C.date = today(); C.paidOn = ''; }
    }
    function loadDues() {
      if (!C.student) { draw(); return; }
      if (C.student.status === 'upcoming' && C.student.joinSession && C.session !== C.student.joinSession) setSession(C.student.joinSession);
      if (!C.session) { var vs = E.viewSession(); if (vs !== CUR && OPEN.indexOf(vs) >= 0) setSession(vs); else C.session = CUR; }
      api('fees.dues', { studentId: C.student.id, session: C.session, asOf: C.paidOn || C.date }).then(function (r) {
        C.dues = r.ok ? r.data : null; C.duesErr = r.ok ? '' : r.error;
        if (C.dues) { var keep = {}; Object.keys(C.pick).forEach(function (k) { if (itemByKey(k)) keep[k] = true; }); C.pick = keep; }
        draw();
      });
    }
    function key(it) { return it.extraId ? 'x:' + it.extraId : it.headId + '|' + it.month; }
    function itemByKey(k) { return C.dues && C.dues.items.filter(function (i) { return key(i) === k; })[0]; }
    function openItems() { return C.dues ? C.dues.items.filter(function (i) { return i.balance > 0.005 && i.series !== 'TRANSPORT'; }) : []; }

    function draw() {
      var isStu = C.tab === 'student';
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Collect &amp; record</h1></div>' +
        '<div class="seg" role="tablist"><button data-tab="student" class="' + (isStu ? 'on' : '') + '">Student fee</button><a class="btn" href="#/familycollect" id="famlink" style="border:0">Family receipt</a><button data-tab="walk" class="' + (!isStu ? 'on' : '') + '">Walk-in sale</button></div></section>' +
        (st.receiptBookCheck && st.receiptBookCheck === CUR ? '<div class="note small row" id="rbc" style="justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px"><span><b>New session ' + esc(CUR) + ':</b> if new receipt books started on 1 April, set their first numbers (Receipt registers ▸ numbering) before the first receipt — so the numbers carry on correctly.</span><span class="row" style="gap:6px"><a class="btn small" href="#/registers">Receipt numbering</a><button class="btn small primary" id="rbok">Checked</button></span></div>' : '') +
        '<div class="row" style="align-items:flex-start;gap:20px"><div style="flex:3 1 540px;min-width:0" class="grid">' +
        (isStu ? studentBlock() : walkBlock()) + (isStu && C.student ? duesBlock() : '') + otherBlock(isStu) + (isStu && C.student ? busBlock() : '') +
        '</div><aside class="card grid" style="flex:2 1 330px;gap:14px;position:sticky;top:12px">' + payBlock(isStu) + '</aside></div>';
      wire();
    }

    function studentBlock() {
      if (!C.student) return '<section class="card"><h2>Find the student</h2><input id="sq" placeholder="Admission no., name or parent’s mobile" autocomplete="off"><div id="sr" style="margin-top:8px"></div></section>';
      var s = C.student, d = C.dues;
      var conc = d && d.items.some(function (i) { return i.concession > 0; });
      return '<section class="card row" style="justify-content:space-between"><div class="row"><div class="avatar" style="background:var(--ground);color:var(--red);width:56px;height:56px;border-radius:16px">' + esc(E.initials(s.name)) + '</div><div><div style="font-size:19px;font-weight:800">' + esc(s.name) + '</div><div class="muted small">' + esc((s.className || clsName(s.classId)) + (s.section ? '-' + s.section : '')) + ' · Adm. No. ' + esc(s.admissionNo) + ' · ' + esc(s.fatherName || '') + ' · ' + esc(s.mobile || '') + '</div>' +
        (d ? '<div class="row small" style="gap:8px;margin-top:6px"><span class="pill ' + (d.totals.dueNow > 0 ? 'r' : 'g') + '">Due now ' + rs(d.totals.dueNow) + '</span><span class="pill">Session balance ' + rs(d.totals.outstanding) + '</span>' + (d.totals.lateMonths ? '<span class="pill y">' + d.totals.lateMonths + ' month(s) late</span>' : '') + (conc ? '<span class="pill b">Concession on profile</span>' : '') + '</div>' : '') +
        '</div></div><div class="row">' + (s.status === 'upcoming' ? '<span class="pill b">Admitted for ' + esc(s.joinSession) + '</span>' : OPEN.length > 1 ? '<div class="seg" id="sesSeg">' + OPEN.map(function (x) { return '<button data-ses="' + x + '" class="' + (C.session === x ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>' : '') + '<a class="btn small" href="#/ledger?id=' + encodeURIComponent(s.id) + '">Ledger</a><button class="btn small" id="chg">Change student</button></div></section>' +
        (C.session && C.session !== CUR ? '<div class="note small" style="margin-top:-6px">Fees for <b>' + esc(C.session) + '</b>' + (s.status !== 'upcoming' ? ' (for the class after promotion)' : '') + '. Receipt dated ' + esc(C.date) + (C.paidOn ? ', money received ' + esc(C.paidOn) : '') + ' — it goes to the ' + esc(C.session) + ' books.</div>' : '');
    }
    function walkBlock() {
      return '<section class="card grid g2"><label>Buyer name<input id="wn" value="' + esc(C.walk.name) + '" placeholder="Parent buying a prospectus"></label><label>Mobile<input id="wm" value="' + esc(C.walk.mobile) + '" inputmode="numeric" maxlength="10" placeholder="10-digit mobile"></label><div class="muted small" style="grid-column:1/-1">Walk-in sales go in the School receipt book.</div></section>';
    }
    function duesBlock() {
      if (C.duesErr) return '<section class="card note bad">' + esc(C.duesErr) + '</section>';
      if (!C.dues) return '<section class="card muted">Loading dues…</section>';
      var items = openItems();
      if (!C.dues.items.length) return '<section class="card"><h2>School fees</h2><p class="muted small" style="margin:0">No fee structure is set for this student’s class and fee group yet (Fees ▸ Fee structure).</p></section>';
      if (!items.length) return '<section class="card"><h2>School fees</h2><div class="note ok">All school fees for ' + esc(C.dues.session) + ' are paid.</div></section>';
      var monthly = {}, single = [];
      items.forEach(function (i) { if (i.single || i.extraId) single.push(i); else (monthly[i.headName] = monthly[i.headName] || []).push(i); });
      var canPart = can('fees.partial', 'edit');
      var ruleNote = orderRule() ? '<div class="muted small" style="margin-top:6px">Oldest month first — ticking a month ticks the older ones too.</div>' : '';
      var html = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">School fees due</h2><div class="row small"><button class="btn small" id="selnow">Select all due now</button><button class="btn small" id="selnone">Clear</button></div></div>' + ruleNote;
      Object.keys(monthly).forEach(function (h) {
        html += '<div style="margin-top:14px"><div class="small" style="font-weight:700;margin-bottom:6px">' + esc(h) + '</div><div class="months">' + monthly[h].map(function (i) {
          var k = key(i), on = !!C.pick[k];
          return '<button data-k="' + esc(k) + '" class="' + (on ? 'on' : '') + '" title="' + esc(i.month + ' — ' + rs(i.balance) + (i.concession ? ' after concession ' + rs(i.concession) : '') + (i.overdue ? ' — late' : '')) + '" style="' + (i.overdue && !on ? 'border-color:#e8a9ab;background:#fff5f5' : '') + '">' + esc(i.month) + '<br><span style="font-size:11px;font-weight:600">' + rs(i.balance) + '</span></button>';
        }).join('') + '</div></div>';
      });
      if (single.length) {
        html += '<div class="tablebox" style="margin-top:14px"><table><tbody>' + single.map(function (i) {
          var k = key(i), on = !!C.pick[k];
          return '<tr><td style="width:36px"><input type="checkbox" data-k="' + esc(k) + '"' + (on ? ' checked' : '') + ' style="width:auto" aria-label="' + esc(i.headName) + '"></td><td>' + esc(i.headName) + (i.concession ? ' <span class="pill b">concession ' + rs(i.concession) + '</span>' : '') + (i.overdue ? ' <span class="pill r">late</span>' : '') + '<div class="muted small">Due ' + esc(i.month) + '</div></td><td style="text-align:right;font-weight:700">' + rs(i.balance) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }
      var sel = selectedLines();
      if (canPart && sel.length) {
        html += '<details style="margin-top:12px"><summary class="small" style="cursor:pointer;font-weight:700">Part payment (less than the full amount)</summary><div class="grid g3" style="margin-top:8px">' + sel.map(function (l) { return '<label>' + esc(l.label) + ' — due ' + rs(l.due) + '<input type="number" min="0" data-amt="' + esc(l.k) + '" value="' + esc(C.amt[l.k] != null ? C.amt[l.k] : '') + '" placeholder="' + l.due + '"></label>'; }).join('') + '</div></details>';
      }
      return html + '</section>';
    }
    /** Selected dues grouped into receipt lines: monthly heads → one line with months; single items one each. */
    function selectedLines() {
      var lines = [], byHead = {};
      Object.keys(C.pick).forEach(function (k) {
        var i = itemByKey(k); if (!i) return;
        var amount = i.paid > 0 ? i.balance : i.amount, conc = i.paid > 0 ? 0 : i.concession;
        if (i.single || i.extraId) { lines.push({ k: k, headId: i.headId, label: i.headName, amount: amount, concession: conc, due: i.balance }); return; }
        var g = byHead[i.headId] = byHead[i.headId] || { k: 'h:' + i.headId, headId: i.headId, label: i.headName, months: [], amount: 0, concession: 0, due: 0, late: 0 };
        g.months.push(i.month); g.amount += amount; g.concession += conc; g.due += i.balance; if (i.overdue) g.late++;
      });
      Object.keys(byHead).forEach(function (h) { var g = byHead[h]; g.months.sort(function (a, b) { return MONTHS.indexOf(a) - MONTHS.indexOf(b); }); g.label += ' (' + g.months.join(', ') + ')'; lines.push(g); });
      lines.forEach(function (l) { if (C.amt[l.k] != null && C.amt[l.k] !== '') { l.part = Number(C.amt[l.k]); } });
      return lines;
    }
    function lateFine() {
      var tu = head('Tuition fee'); if (!tu || !finePer) return 0;
      var late = 0; Object.keys(C.pick).forEach(function (k) { var i = itemByKey(k); if (i && i.headId === tu.id && i.overdue && !i.single) late++; });
      return late * finePer;
    }
    function otherBlock(isStu) {
      var misc = L().feeHeads.filter(function (h) { return h.series === 'SCHOOL' && ['Misc charge', 'TC fee', 'Conduct certificate fee', 'Registration fee', 'Previous dues'].indexOf(h.name) >= 0; });
      return '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + (isStu ? 'Other charges &amp; sales' : 'Items sold') + '</h2><span class="pill y">SCHOOL BOOK</span></div>' +
        '<div class="tablebox" style="margin-top:10px"><table class="lines"><tbody>' +
        C.extra.map(function (l, i) { return '<tr><td><select data-x="h" data-i="' + i + '">' + opt(misc.map(function (h) { return [h.id, h.name]; }), l.headId) + '</select></td><td style="width:140px"><input type="number" min="0" data-x="a" data-i="' + i + '" value="' + esc(l.amount) + '" placeholder="₹"></td><td style="width:44px"><button class="btn small" data-x="del" data-i="' + i + '" aria-label="Remove">✕</button></td></tr>'; }).join('') +
        C.sales.map(function (l, i) { return '<tr><td>' + esc(l.name) + ' <span class="muted small">@ ' + rs(l.price) + '</span></td><td style="width:140px"><input type="number" min="1" data-s="q" data-i="' + i + '" value="' + esc(l.qty) + '" aria-label="Quantity"></td><td style="width:44px"><button class="btn small" data-s="del" data-i="' + i + '" aria-label="Remove">✕</button></td></tr>'; }).join('') +
        '</tbody></table></div><div class="row" style="margin-top:8px">' +
        L().saleItems.map(function (it) { return '<button class="btn small" data-sale="' + esc(it.id) + '">+ ' + esc(it.name) + ' ' + rs(it.price) + '</button>'; }).join('') +
        (isStu ? '<button class="btn small" id="addx">+ Other charge (TC fee, misc …)</button>' : '') + '</div></section>';
    }
    function busBlock() {
      var slab = C.student.transportSlabId ? L().transportSlabs.filter(function (x) { return x.id === C.student.transportSlabId; })[0] : null;
      return '<section class="card"><div class="row" style="justify-content:space-between"><div class="row"><h2 style="margin:0">Bus / van fee</h2><span class="pill k">TRANSPORT BOOK</span></div><label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" id="bus" style="width:auto" ' + (C.bus ? 'checked' : '') + '> Collect now</label></div>' +
        (C.bus ? '<div style="margin-top:12px"><div class="months">' + MONTHS.map(function (m) { return '<button data-bm="' + m + '" class="' + (C.busMonths.indexOf(m) >= 0 ? 'on' : '') + '">' + m + '</button>'; }).join('') + '</div><label style="margin-top:10px;max-width:260px">Monthly bus fee (₹)<input id="bf" type="number" min="0" value="' + esc(C.busFee) + '"></label><div class="muted small" style="margin-top:4px">' + (slab ? 'Slab: ' + esc(slab.name) : 'No distance slab on this student’s profile yet.') + ' · separate receipt</div></div>' : '') + '</section>';
    }
    function totals() {
      var t = { school: 0, bus: 0 };
      selectedLines().forEach(function (l) { t.school += l.part != null ? l.part : (l.amount - l.concession); });
      if (C.fineOn) t.school += lateFine();
      C.extra.forEach(function (l) { t.school += Number(l.amount) || 0; });
      C.sales.forEach(function (l) { t.school += (Number(l.price) || 0) * (Number(l.qty) || 0); });
      if (C.bus) t.bus = (Number(C.busFee) || 0) * C.busMonths.length;
      return t;
    }
    function orderRule() { return String(S.boot.settings.feeOrderRule) !== 'false' && !S.user.superAdmin && !can('fees.anyOrder', 'edit'); }
    function received() { if (C.split) return C.pays.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0); return C.recv !== '' && C.recv != null ? Number(C.recv) : null; }
    /** Shows where extra money goes (next months, oldest first) — the server does the same. */
    function extraNote(t) {
      var r = received(), tot = t.school + t.bus; if (r == null) return '';
      var diff = Math.round((r - tot) * 100) / 100;
      if (Math.abs(diff) < 0.01) return C.split ? '<div class="note ok small">Adds up to the total.</div>' : '';
      if (diff < 0) return '<div class="note bad small">₹' + (-diff) + ' less than the total. ' + (C.tab === 'student' ? 'Enter part amounts above (part payment), or untick a month.' : '') + '</div>';
      if (C.tab !== 'student') return '<div class="note bad small">₹' + diff + ' more than the total.</div>';
      var tu = head('Tuition fee'), left = diff, out = [];
      var rest = openItems().filter(function (i) { return !C.pick[key(i)]; }).sort(function (a, b) { return MONTHS.indexOf(a.month) - MONTHS.indexOf(b.month) || (b.single ? 1 : 0) - (a.single ? 1 : 0); });
      rest.forEach(function (i) { if (left <= 0) return; var take = Math.min(left, i.balance); left -= take; out.push(esc(i.headName) + (i.single ? '' : ' ' + i.month) + ' ' + rs(take) + (take < i.balance ? ' (part — ' + rs(i.balance - take) + ' still due)' : '')); if (take >= i.balance && i.overdue && tu && i.headId === tu.id && finePer && left > 0) { var f = Math.min(finePer, left); left -= f; out.push('late fine ' + rs(f)); } });
      if (left > 0.004) out.push('advance for next session ' + rs(left));
      return '<div class="note small"><b>' + rs(diff) + ' extra</b> goes to: ' + out.join(', ') + '.</div>';
    }
    function payBlock(isStu) {
      var t = totals(), fine = isStu ? lateFine() : 0;
      var noField = function (id, s, label) {
        return s.mode === 'printed' ? '<div class="small"><b>' + label + '</b><br>Number given automatically: ' + s.nextExpected + '</div>' :
          '<label>' + label + ' no.<input id="' + id + 'n" type="number" value="' + esc(C.nums[id + 'n'] != null ? C.nums[id + 'n'] : s.nextExpected) + '"></label><label>Book no.<input id="' + id + 'b" value="' + esc(C.nums[id + 'b'] || '') + '"></label>';
      };
      var modes = MODES.filter(function (m) { return isStu || m[0] !== 'Salary'; });
      return '<h2 style="margin:0">Payment</h2>' +
        '<div class="grid" style="grid-template-columns:1fr 1fr;gap:8px"><label>Receipt date<input type="date" id="dt" value="' + esc(C.date) + '"></label>' + (isStu ? '<label>Paid on <span class="muted">(if earlier)</span><input type="date" id="po" value="' + esc(C.paidOn) + '" max="' + esc(C.date) + '"></label>' : '') + '</div>' +
        (isStu && C.paidOn ? '<div class="note small">Money received on ' + esc(C.paidOn) + ' — late fine is worked out as of that day.</div>' : '') +
        (fine ? '<div class="note' + (C.fineOn ? '' : ' bad') + ' small row" style="justify-content:space-between"><span>Late fine ' + rs(fine) + ' (' + (fine / finePer) + ' late month' + (fine / finePer > 1 ? 's' : '') + ')' + (C.fineOn ? '' : ' — removed: ' + esc(C.fineReason)) + '</span><button class="btn small" id="finetog">' + (C.fineOn ? 'Remove fine' : 'Add back') + '</button></div>' : '') +
        (!C.split ? '<div class="modes">' + modes.map(function (m) { return '<button data-mode="' + m[0] + '" class="' + (C.mode === m[0] ? 'on' : '') + '">' + esc(m[1]) + '</button>'; }).join('') + '</div>' +
        (C.mode !== 'Cash' ? '<label>' + (C.mode === 'Cheque' ? 'Cheque no. and bank' : C.mode === 'Salary' ? 'Staff name and salary month' : 'Transaction / reference no.') + '<input id="ref" value="' + esc(C.ref) + '"></label>' : '') +
        (isStu ? '<label>Money received (₹) <span class="muted">— leave blank if exactly the total</span><input id="recv" type="number" min="0" value="' + esc(C.recv) + '" placeholder="' + (t.school + t.bus) + '"></label>' : '')
        : '<div class="grid" style="gap:6px"><div class="small"><b>Paid in more than one way</b></div>' + C.pays.map(function (x, i) { return '<div class="splitrow"><label>Mode<select data-pm="' + i + '">' + opt(modes.filter(function (m) { return m[0] !== 'Salary'; }).map(function (m) { return [m[0], m[1]]; }), x.mode) + '</select></label><label>₹<input type="number" min="0" data-pa="' + i + '" value="' + esc(x.amount) + '"></label><label>' + (x.mode === 'Cash' ? '&nbsp;' : 'Reference no.') + '<input data-pr="' + i + '" value="' + esc(x.ref) + '"' + (x.mode === 'Cash' ? ' disabled placeholder="—"' : '') + '></label><button class="btn small" data-pd="' + i + '" aria-label="Remove">✕</button></div>'; }).join('') + '<button class="btn small" id="padd" style="justify-self:start">+ Add another mode</button></div>') +
        '<div class="row small" style="gap:12px"><a href="#" id="splt">' + (C.split ? 'Paid in one way only' : 'Split: part cash, part UPI…') + '</a>' + (S.boot.settings.upiOn !== 'false' ? '<a href="#" id="showqr">Show UPI QR for this amount</a>' : '') + '</div>' +
        ((!C.split ? C.mode !== 'Cash' && C.mode !== 'Salary' : C.pays.some(function (x) { return x.mode !== 'Cash'; })) && accts.length ? '<label>Money went to<select id="bank">' + opt(accts.map(function (b) { return [b.id, b.name + (b.last4 ? ' ••' + b.last4 : '')]; }), C.bank) + '</select></label>' : '') +
        extraNote(t) +
        '<div style="background:#FFF8DB;border-radius:16px;padding:14px" class="grid"><div class="small"><b>Handwritten receipt numbers</b></div><div class="grid" style="grid-template-columns:1.4fr 1fr;gap:8px">' +
        noField('rs', series.SCHOOL, 'School receipt') + (isStu && C.bus ? noField('rt', series.TRANSPORT, 'Transport receipt') : '') + '</div><div id="nchk" class="small muted">Next number in each book is filled in. The ERP warns on a skip or a repeat.</div></div>' +
        '<div class="grid" style="gap:6px"><div class="row" style="justify-content:space-between"><span class="muted">School receipt</span><b>' + rs(t.school) + '</b></div>' + (C.bus ? '<div class="row" style="justify-content:space-between"><span class="muted">Transport receipt</span><b>' + rs(t.bus) + '</b></div>' : '') +
        '<div class="row" style="justify-content:space-between;border-top:1px dashed var(--line);padding-top:10px"><span>Total received</span><b style="font-size:28px">' + rs(t.school + t.bus) + '</b></div><div class="muted small" style="text-align:right">' + esc(words(t.school + t.bus)) + ' Rupees only</div></div>' +
        '<div class="err" id="perr"></div><button class="btn primary" id="save" style="padding:14px">Save entry</button><div class="muted small">Goes to the day book of the receipt date for the accountant to verify.</div>';
    }

    function wire() {
      $$('[data-tab]', v).forEach(function (b) { b.onclick = function () { C.tab = b.getAttribute('data-tab'); draw(); }; });
      var fl = $('#famlink', v); if (fl) fl.onclick = function () { if (C.student) S.famPick = C.student.id; };
      if ($('#rbok', v)) $('#rbok', v).onclick = function () { E.call('receipts.bookChecked', {}, this, 'Noted').then(function () { st.receiptBookCheck = ''; draw(); }); };
      var sq = $('#sq', v);
      if (sq) {
        sq.focus(); var t;
        sq.oninput = function () {
          clearTimeout(t);
          t = setTimeout(function () {
            if (sq.value.trim().length < 2) { $('#sr', v).innerHTML = ''; return; }
            api('students.search', { q: sq.value.trim() }).then(function (r) {
              if (!r.ok) return;
              $('#sr', v).innerHTML = r.data.length ? r.data.map(function (s) { return '<button class="btn" style="width:100%;justify-content:flex-start;margin-top:6px" data-pick="' + esc(s.id) + '"><b>' + esc(s.admissionNo) + '</b> ' + esc(s.name) + ' <span class="muted small">' + esc(s.className + (s.section ? '-' + s.section : '')) + ' · ' + esc(s.mobile || '') + '</span></button>'; }).join('') : '<div class="muted small">No student found.</div>';
              $$('[data-pick]', v).forEach(function (b) { b.onclick = function () { C = fresh(r.data.filter(function (x) { return x.id === b.getAttribute('data-pick'); })[0]); loadDues(); }; });
            });
          }, 250);
        };
      }
      var chg = $('#chg', v); if (chg) chg.onclick = function () { C = fresh(null); draw(); };
      $$('[data-k]', v).forEach(function (el) {
        var fn = function () {
          var k = el.getAttribute('data-k'), it = itemByKey(k), on = !C.pick[k];
          if (on) C.pick[k] = true; else delete C.pick[k];
          // oldest-first (Users & Access): ticking a month ticks the older ones; unticking unticks the later ones
          if (orderRule() && it && !it.extraId) {
            var mi = MONTHS.indexOf(it.month), rank = function (i) { return i.single ? 0 : 1; };
            openItems().forEach(function (i) {
              if (i.extraId) return; var j = MONTHS.indexOf(i.month), kk = key(i);
              var older = j < mi || (j === mi && rank(i) < rank(it)), newer = j > mi || (j === mi && rank(i) > rank(it));
              if (on && older) C.pick[kk] = true;
              if (!on && newer) delete C.pick[kk];
            });
          }
          draw();
        };
        if (el.tagName === 'INPUT') el.onchange = fn; else el.onclick = fn;
      });
      var sn = $('#selnow', v); if (sn) sn.onclick = function () { var now = new Date(C.paidOn || C.date); openItems().forEach(function (i) { if (new Date(i.dueDate) <= new Date(now.getFullYear(), now.getMonth() + 1, 0) || i.overdue) C.pick[key(i)] = true; }); draw(); };
      var nn = $('#selnone', v); if (nn) nn.onclick = function () { C.pick = {}; C.amt = {}; draw(); };
      $$('[data-amt]', v).forEach(function (el) { el.onchange = function () { C.amt[el.getAttribute('data-amt')] = el.value; draw(); }; });
      $$('[data-bm]', v).forEach(function (b) { b.onclick = function () { tog(C.busMonths, b.getAttribute('data-bm')); draw(); }; });
      bind('#bf', function (x) { C.busFee = x; });
      bind('#ref', function (x) { C.ref = x; }, true);
      bind('#wn', function (x) { C.walk.name = x; }, true);
      bind('#wm', function (x) { C.walk.mobile = x; }, true);
      var bank = $('#bank', v); if (bank) bank.onchange = function () { C.bank = bank.value; };
      $$('#sesSeg [data-ses]', v).forEach(function (b) { b.onclick = function () { setSession(b.getAttribute('data-ses')); C.pick = {}; C.amt = {}; C.dues = null; loadDues(); }; });
      var dt = $('#dt', v); if (dt) dt.onchange = function () { C.date = dt.value || today(); if (C.paidOn && C.paidOn > C.date) C.paidOn = ''; loadDues(); };
      var po = $('#po', v); if (po) po.onchange = function () { C.paidOn = po.value && po.value < C.date ? po.value : ''; loadDues(); };
      var ft = $('#finetog', v);
      if (ft) ft.onclick = function () {
        if (!C.fineOn) { C.fineOn = true; C.fineReason = ''; draw(); return; }
        askBox('Remove the late fine', 'The fine is due as per school rules. Give the reason for removing it — it is recorded with your name.', [['r', 'Reason', 'text', '']], 'Remove fine').then(function (x) { if (x) { C.fineOn = false; C.fineReason = x.r; draw(); } });
      };
      var bus = $('#bus', v); if (bus) bus.onchange = function () {
        C.bus = bus.checked;
        if (C.bus && !C.busFee && C.student.transportSlabId) { var sl = L().transportSlabs.filter(function (x) { return x.id === C.student.transportSlabId; })[0]; if (sl) C.busFee = String(sl.monthlyFee); }
        draw();
      };
      $$('[data-sale]', v).forEach(function (b) { b.onclick = function () { var it = L().saleItems.filter(function (x) { return x.id === b.getAttribute('data-sale'); })[0]; C.sales.push({ name: it.name, price: Number(it.price) || 0, qty: 1 }); draw(); }; });
      var addx = $('#addx', v); if (addx) addx.onclick = function () { var h = head('Misc charge') || head('TC fee'); C.extra.push({ headId: h ? h.id : '', amount: '' }); draw(); };
      $$('[data-x]', v).forEach(function (el) {
        var i = Number(el.getAttribute('data-i')), k = el.getAttribute('data-x');
        if (k === 'del') el.onclick = function () { C.extra.splice(i, 1); draw(); };
        else el.onchange = function () {
          C.extra[i][k === 'h' ? 'headId' : 'amount'] = el.value;
          if (k === 'h' && !C.extra[i].amount) { var hn = (L().feeHeads.filter(function (h) { return h.id === el.value; })[0] || {}).name; if (hn === 'TC fee') C.extra[i].amount = st.tcFee || ''; if (hn === 'Conduct certificate fee') C.extra[i].amount = st.conductCertificateFee || ''; }
          draw();
        };
      });
      $$('[data-s]', v).forEach(function (el) { var i = Number(el.getAttribute('data-i')); if (el.getAttribute('data-s') === 'del') el.onclick = function () { C.sales.splice(i, 1); draw(); }; else el.onchange = function () { C.sales[i].qty = el.value; draw(); }; });
      $$('[data-mode]', v).forEach(function (b) { b.onclick = function () { C.mode = b.getAttribute('data-mode'); draw(); }; });
      var rv = $('#recv', v); if (rv) rv.onchange = function () { C.recv = rv.value; draw(); };
      var sp = $('#splt', v); if (sp) sp.onclick = function (e) { e.preventDefault(); C.split = !C.split; if (C.split && !C.pays.length) { var tt = totals(); C.pays = [{ mode: 'Cash', amount: '', ref: '' }, { mode: 'UPI', amount: '', ref: '' }]; C.pays[0].amount = String(tt.school + tt.bus); } draw(); };
      var pa = $('#padd', v); if (pa) pa.onclick = function () { C.pays.push({ mode: 'UPI', amount: '', ref: '' }); draw(); };
      $$('[data-pm]', v).forEach(function (el) { el.onchange = function () { C.pays[+el.getAttribute('data-pm')].mode = el.value; draw(); }; });
      $$('[data-pa]', v).forEach(function (el) { el.onchange = function () { C.pays[+el.getAttribute('data-pa')].amount = el.value; draw(); }; });
      $$('[data-pr]', v).forEach(function (el) { el.oninput = function () { C.pays[+el.getAttribute('data-pr')].ref = el.value; }; });
      $$('[data-pd]', v).forEach(function (el) { el.onclick = function () { C.pays.splice(+el.getAttribute('data-pd'), 1); if (C.pays.length < 2) { C.split = false; if (C.pays[0]) { C.mode = C.pays[0].mode; C.ref = C.pays[0].ref; } C.pays = []; } draw(); }; });
      var sq2 = $('#showqr', v); if (sq2) sq2.onclick = function (e) {
        e.preventDefault(); var tt = totals(), r = received(), up = C.split ? C.pays.filter(function (x) { return x.mode === 'UPI'; })[0] : null;
        var amt = up ? Number(up.amount) || 0 : (r != null ? r : tt.school + tt.bus); if (!(amt > 0)) { toast('Choose what is being paid first.'); return; }
        var stt = S.boot.settings, id = stt.upiId || '8340270835@okbizaxis', nm = stt.upiName || stt.schoolName || 'CCDS Khagaul', note = ('Fee ' + (C.student ? C.student.admissionNo : 'sale')).slice(0, 40);
        var link = 'upi://pay?pa=' + encodeURIComponent(id) + '&pn=' + encodeURIComponent(nm) + '&am=' + amt.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(note);
        E.infoBox('Scan to pay ' + rs(amt), '<div style="text-align:center"><div class="upiqr">' + E.qr(link, 6) + '</div><div class="big" style="font-size:30px">' + rs(amt) + '</div><p class="muted small">Pays to ' + esc(nm) + ' · ' + esc(id) + '<br>After the parent pays, type the UTR in the reference box and save the entry.</p></div>');
      };
      ['rsn', 'rsb', 'rtn', 'rtb'].forEach(function (id) { var el = $('#' + id, v); if (el) el.oninput = function () { C.nums[id] = el.value; }; });
      ['rs', 'rt'].forEach(function (id) {
        var inp = $('#' + id + 'n', v);
        if (inp) inp.onchange = function () {
          api('receipts.checkNo', { series: id === 'rs' ? 'SCHOOL' : 'TRANSPORT', no: inp.value }).then(function (r) {
            var n = $('#nchk', v);
            if (!r.ok && r.code === 'duplicate_receipt') { n.className = 'small note bad'; n.textContent = r.error; return; }
            n.className = 'small note ' + (!r.ok ? 'bad' : r.data.problem === 'gap' ? '' : 'ok');
            n.textContent = !r.ok ? r.error : r.data.problem ? r.data.message : 'Number ' + inp.value + ' is the next in the book.';
          });
        };
      });
      $('#save', v).onclick = function () { save({}); };
    }
    function bind(sel, fn, noRedraw) { var el = $(sel, v); if (!el) return; el.oninput = function () { fn(el.value); }; if (!noRedraw) el.onchange = function () { fn(el.value); draw(); }; }
    function tog(arr, m) { var i = arr.indexOf(m); if (i >= 0) arr.splice(i, 1); else arr.push(m); arr.sort(function (a, b) { return MONTHS.indexOf(a) - MONTHS.indexOf(b); }); }
    function val(sel) { var el = $(sel, v); return el ? el.value : ''; }

    function payload(o) {
      var isStu = C.tab === 'student';
      var p = { payMode: C.mode, payRef: C.ref, source: 'counter', date: C.date, confirmGap: !!o.confirmGap, session: C.tab === 'student' ? (C.session || CUR) : (C.walkSession || CUR) };
      if (C.mode !== 'Cash' && C.mode !== 'Salary' && C.bank) p.bankAccountId = C.bank;
      if (C.split) {
        p.payments = C.pays.filter(function (x) { return Number(x.amount) > 0; }).map(function (x) { return { mode: x.mode, amount: Number(x.amount), ref: x.ref, bankAccountId: x.mode !== 'Cash' ? C.bank : '' }; });
        if (p.payments.length < 1) throw new Error('Enter the amount paid in each way.');
        p.payMode = p.payments.length > 1 ? 'Mixed' : p.payments[0].mode;
      } else if (isStu && C.recv !== '' && C.recv != null) p.received = Number(C.recv);
      if (isStu) { if (!C.student) throw new Error('Choose the student first.'); p.studentId = C.student.id; if (C.paidOn) p.paidOn = C.paidOn; }
      else { p.payerName = C.walk.name.trim(); p.payerMobile = C.walk.mobile.trim(); }
      var lines = [];
      selectedLines().forEach(function (l) {
        var line = { headId: l.headId, amount: l.amount, concession: l.concession };
        if (l.months) line.months = l.months.slice();
        if (l.part != null) { if (!(l.part > 0)) throw new Error('Enter the part amount for ' + l.label + '.'); line.amount = l.part; line.concession = 0; }
        lines.push(line);
      });
      var fine = isStu ? lateFine() : 0;
      if (fine && C.fineOn) lines.push({ headId: C.dues.lateFineHeadId, amount: fine });
      if (fine && !C.fineOn) p.fineWaiveReason = C.fineReason;
      if (o.fineWaiveReason) p.fineWaiveReason = o.fineWaiveReason;
      C.extra.forEach(function (l) { if (!(Number(l.amount) > 0)) throw new Error('Enter the amount for each other charge.'); lines.push({ headId: l.headId, amount: Number(l.amount) }); });
      var sale = head('Sale item');
      C.sales.forEach(function (l) { if (!(Number(l.qty) > 0)) throw new Error('Quantity must be at least 1.'); lines.push({ headId: sale.id, headName: l.name, qty: Number(l.qty), amount: l.price * Number(l.qty) }); });
      if (lines.length) p.school = { no: val('#rsn'), bookNo: val('#rsb'), lines: lines };
      if (isStu && C.bus) {
        if (!C.busMonths.length) throw new Error('Choose the bus months.');
        if (!(Number(C.busFee) > 0)) throw new Error('Enter the monthly bus fee.');
        p.transport = { no: val('#rtn'), bookNo: val('#rtb'), lines: [{ headId: head('Bus / van fee').id, months: C.busMonths.slice(), amount: Number(C.busFee) * C.busMonths.length }] };
      }
      if (!p.school && !p.transport) throw new Error('Choose what is being paid: fee months, an item, or bus fee.');
      return p;
    }
    function save(o) {
      var err = $('#perr', v), btn = $('#save', v);
      err.textContent = '';
      var p;
      try { p = payload(o); } catch (e) { err.textContent = e.message; return; }
      busy(btn, true, 'Saving…');
      api('receipts.record', p).then(function (r) {
        busy(btn, false);
        if (!r.ok && r.code === 'confirm_gap') { E.confirmBox(r.error, 'Save and continue').then(function (yes) { if (yes) save(Object.assign({}, o, { confirmGap: true })); }); return; }
        if (!r.ok && r.code === 'duplicate_receipt' && r.info) { dupBox(r.info); err.textContent = r.error; return; }
        if (!r.ok && r.code === 'fine_due') {
          askBox('Late fine not collected', esc(r.error), [['r', 'Reason for removing the fine', 'text', '']], 'Save without fine').then(function (x) { if (x) save(Object.assign({}, o, { fineWaiveReason: x.r })); });
          return;
        }
        if (!r.ok) { err.textContent = r.error; return; }
        var who = C.tab === 'student' ? C.student : null;
        E.refreshBoot().then(function () {
          loadSeries();
          E.infoBox('Entry saved', '<div class="grid" style="gap:8px">' + r.data.receipts.map(function (x) { return '<div class="note ok"><b>' + (x.series === 'SCHOOL' ? 'School' : 'Transport') + ' receipt no. ' + x.no + '</b> — ' + rs(x.amount) + (x.note ? '<br><span class="small">' + esc(x.note) + '</span>' : '') + '</div>'; }).join('') +
            '<div class="row" style="justify-content:space-between"><span>Total</span><b>' + rs(r.data.total) + '</b></div>' +
            (who && who.mobile ? '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/91' + esc(who.mobile) + '?text=' + encodeURIComponent('Dear Parent, we have received ' + rs(r.data.total) + ' for ' + who.name + ' (Adm. No. ' + who.admissionNo + '). Receipt no. ' + r.data.receipts.map(function (x) { return (x.series === 'SCHOOL' ? 'S-' : 'T-') + x.no; }).join(', ') + '. Thank you. — CCDS Khagaul') + '">Send WhatsApp confirmation</a>' : '') + '</div>');
          var keepTab = C.tab; C = fresh(null); C.tab = keepTab; draw();
        });
      });
    }
    if (C.student) loadDues(); else draw();
  };

  /* =========================================================== Day book (4 views) */
  VIEWS.daybook = function (v) {
    var Q = S.daybookQ || { view: 'book', from: today(), to: today() };
    S.daybookQ = Q;
    var VIEWS4 = [['fees', 'Fee receipts'], ['bus', 'Bus receipts'], ['extras', 'Extras (prospectus, diary …)'], ['book', 'Receipt book — everything']];
    function load() {
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Day book</h1></div><div class="row noprint"><button class="btn" id="xl">Excel</button><button class="btn" onclick="window.print()">Print</button></div></section>' +
        '<div class="seg noprint" role="tablist" style="flex-wrap:wrap">' + VIEWS4.map(function (x) { return '<button data-v="' + x[0] + '" class="' + (Q.view === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
        '<section class="card grid g4 noprint" style="gap:10px"><label>From<input type="date" id="f1" value="' + esc(Q.from) + '"></label><label>To<input type="date" id="f2" value="' + esc(Q.to) + '"></label>' +
        '<label>Class<select id="fc">' + classOpts(Q.classId, 'All classes') + '</select></label><label>Section<select id="fs">' + sectionOpts(Q.classId, Q.sectionId, 'All') + '</select></label>' +
        '<label>Fee group<select id="fg">' + groupOpts(Q.feeGroupId, 'All') + '</select></label><label>Mode<select id="fm">' + opt(MODES.map(function (m) { return [m[0], m[1]]; }), Q.payMode, 'All modes') + '</select></label>' +
        '<label style="grid-column:span 2">Search<input id="fq" value="' + esc(Q.q || '') + '" placeholder="Receipt no., adm. no., name, mobile, UPI ref"></label><div class="row" style="align-items:flex-end;flex-wrap:nowrap"><button class="btn dark" id="go">Show</button><button class="btn" id="today">Today</button></div></section>' +
        '<div id="db" class="muted">Loading…</div>';
      $$('[data-v]', v).forEach(function (b) { b.onclick = function () { Q.view = b.getAttribute('data-v'); load(); }; });
      $('#fc', v).onchange = function () { Q.classId = this.value; Q.sectionId = ''; $('#fs', v).innerHTML = sectionOpts(Q.classId, '', 'All'); };
      $('#go', v).onclick = function () { read(); load(); };
      $('#today', v).onclick = function () { Q.from = Q.to = today(); load(); };
      $('#fq', v).onkeydown = function (e) { if (e.key === 'Enter') { read(); load(); } };
      api('daybook.view', clean(Q)).then(function (r) {
        var box = $('#db', v);
        if (!r.ok) { box.textContent = r.error; return; }
        render(box, r.data);
        $('#xl', v).onclick = function () { excel(r.data); };
      });
    }
    function read() { Q.from = $('#f1', v).value || today(); Q.to = $('#f2', v).value || Q.from; Q.classId = $('#fc', v).value; Q.sectionId = $('#fs', v).value; Q.feeGroupId = $('#fg', v).value; Q.payMode = $('#fm', v).value; Q.q = $('#fq', v).value.trim(); }
    function clean(q) { var o = {}; Object.keys(q).forEach(function (k) { if (q[k]) o[k] = q[k]; }); return o; }
    function render(box, d) {
      var t = d.totals, single = d.from === d.to;
      box.className = 'grid';
      var modes = Object.keys(t.byMode).map(function (m) { return esc(m) + ' ' + rs(t.byMode[m]); }).join(' · ') || '—';
      var html = '<div class="grid g4">' + card('Total', rs(t.amount), t.receipts + (t.receipts === 1 ? ' receipt' : ' receipts') + (t.cancelled ? ' · ' + t.cancelled + ' cancelled' : '')) + card('Cash', rs(t.cash), 'to count') + card('UPI / bank', rs(t.bank), 'check statement') + card('By mode', '', modes) + '</div>';
      var cols = d.headCols;
      html += '<section class="card" style="padding:0"><div class="row" style="justify-content:space-between;padding:14px 16px"><h2 style="margin:0">' + esc((VIEWS4.filter(function (x) { return x[0] === d.view; })[0] || [])[1]) + ' · ' + esc(d.from) + (single ? '' : ' to ' + esc(d.to)) + '</h2>' +
        (single ? (d.verified ? '<span class="pill g">Verified by accountant</span>' : (can('fees.verify', 'edit') && t.receipts ? '<button class="btn dark small noprint" id="ver">Verify this day</button>' : '<span class="pill y">Not verified</span>')) : '') + '</div>';
      if (!d.rows.length) html += '<p class="muted" style="padding:0 16px 16px">No receipts for these filters.</p>';
      else html += '<div class="tablebox"><table><thead><tr><th>Book</th><th>No.</th><th>Student / payer</th><th>Class</th><th>Months</th>' + cols.map(function (c) { return '<th style="text-align:right">' + esc(c) + '</th>'; }).join('') + '<th style="text-align:right">Amount</th><th>Mode</th><th>Ref</th><th>By</th></tr></thead><tbody>' +
        d.rows.map(function (x) {
          if (x.status === 'missing') return '<tr style="background:#fff1f1"><td>' + (x.series === 'SCHOOL' ? 'School' : 'Bus') + '</td><td><b>' + x.no + '</b></td><td colspan="' + (6 + cols.length) + '" style="color:var(--red-d);font-weight:700">Missing — not entered yet</td></tr>';
          var canc = x.status === 'cancelled';
          return '<tr' + (canc ? ' style="color:var(--mute)"' : '') + '><td>' + (x.series === 'SCHOOL' ? 'School' : 'Bus') + '</td><td><b>' + x.no + '</b>' + (x.paidOn ? '<div class="small muted">paid ' + esc(x.paidOn) + '</div>' : '') + '</td><td>' + (canc ? '<s>' + esc(x.name || '') + '</s> <span class="pill">Cancelled</span><div class="small">' + esc(x.reason) + '</div>' : esc(x.name || '') + (x.admissionNo ? '<div class="small muted">' + esc(x.admissionNo) + '</div>' : '')) + '</td><td>' + esc(x.className + (x.section ? '-' + x.section : '')) + '</td><td class="small">' + esc((x.months || []).join(', ')) + '</td>' +
            cols.map(function (c) { return '<td style="text-align:right">' + (x.byHead[c] ? rs(x.byHead[c]) : '') + '</td>'; }).join('') + '<td style="text-align:right;font-weight:700">' + rs(x.amount) + (x.fineWaiveReason ? '<div class="small" style="color:var(--red-d)">fine removed: ' + esc(x.fineWaiveReason) + '</div>' : '') + '</td><td>' + esc(x.payMode) + '</td><td class="small">' + esc(x.payRef || '') + '</td><td class="small">' + esc(x.user || '') + '</td></tr>';
        }).join('') + '</tbody><tfoot><tr style="font-weight:800"><td colspan="5">Total</td>' + cols.map(function (c) { return '<td style="text-align:right">' + rs(t.byHead[c] || 0) + '</td>'; }).join('') + '<td style="text-align:right">' + rs(t.amount) + '</td><td colspan="3"></td></tr></tfoot></table></div>';
      html += '</section>';
      var users = Object.keys(t.byUser);
      if (users.length) html += '<section class="card"><h2>Collected by</h2><div class="tablebox"><table><thead><tr><th>User</th>' + Object.keys(t.byMode).map(function (m) { return '<th style="text-align:right">' + esc(m) + '</th>'; }).join('') + '<th style="text-align:right">Total</th></tr></thead><tbody>' + users.map(function (u) { return '<tr><td>' + esc(u) + '</td>' + Object.keys(t.byMode).map(function (m) { return '<td style="text-align:right">' + (t.byUser[u][m] ? rs(t.byUser[u][m]) : '') + '</td>'; }).join('') + '<td style="text-align:right;font-weight:700">' + rs(t.byUser[u].total) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
      box.innerHTML = html;
      var ver = $('#ver', v);
      if (ver) ver.onclick = function () {
        askBox('Verify ' + d.from, 'Cash counted ' + rs(t.cash) + ' and UPI / bank ' + rs(t.bank) + ' as per this day book. After verifying, only the Principal or VP can cancel a receipt of this day.', [['note', 'Note (bank deposit slip no. etc.)', 'text', '', false]], 'Verify day').then(function (x) {
          if (!x) return;
          api('daybook.verify', { date: d.from, note: x.note }).then(function (r) { toast(r.ok ? 'Day verified' : r.error); if (r.ok) load(); });
        });
      };
    }
    function card(l, val, sub) { return '<div class="card"><div class="muted small">' + l + '</div>' + (val ? '<div style="font-size:22px;font-weight:800;margin-top:4px">' + val + '</div>' : '') + '<div class="small muted" style="margin-top:2px">' + sub + '</div></div>'; }
    function excel(d) {
      var cols = ['Book', 'Receipt no.', 'Date', 'Paid on', 'Adm. no.', 'Name', 'Class', 'Months'].concat(d.headCols, ['Amount', 'Mode', 'Reference', 'Entered by', 'Status']);
      var rows = d.rows.map(function (x) { return [x.series, x.no, x.date || '', x.paidOn || '', x.admissionNo || '', x.name || '', (x.className || '') + (x.section ? '-' + x.section : ''), (x.months || []).join(' ')].concat(d.headCols.map(function (c) { return (x.byHead || {})[c] || ''; }), [x.amount, x.payMode || '', x.payRef || '', x.user || '', x.status]); });
      E.downloadCsv('daybook-' + d.view + '-' + d.from + (d.to !== d.from ? '-to-' + d.to : '') + '.csv', [cols].concat(rows));
    }
    load();
  };

  E.downloadCsv = function (name, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* =========================================================== Defaulters */
  VIEWS.dues = function (v) {
    if (!can('fees.registers')) { v.innerHTML = '<div class="card">You do not have access to fee reports.</div>'; return; }
    var Q = S.duesQ || { minMonths: '', byFamily: false };
    S.duesQ = Q;
    function load() {
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Defaulters</h1></div><div class="row noprint"><button class="btn" id="slips">Fee slips with UPI QR</button><button class="btn" id="xl">Excel</button><button class="btn" onclick="window.print()">Print</button></div></section>' +
        '<section class="card grid g4 noprint" style="gap:10px"><label>Class<select id="fc">' + classOpts(Q.classId, 'All classes') + '</select></label><label>Section<select id="fs">' + sectionOpts(Q.classId, Q.sectionId, 'All') + '</select></label>' +
        '<label>Fee group<select id="fg">' + groupOpts(Q.feeGroupId, 'All') + '</select></label><label>Bus slab<select id="fb">' + opt(L().transportSlabs.map(function (x) { return [x.id, x.name]; }), Q.transportSlabId, 'Any') + '</select></label>' +
        '<label>Months' + E.multiPick('fmo', [['Apr', 'April'], ['May', 'May'], ['Jun', 'June'], ['Jul', 'July'], ['Aug', 'August'], ['Sep', 'September'], ['Oct', 'October'], ['Nov', 'November'], ['Dec', 'December'], ['Jan', 'January'], ['Feb', 'February'], ['Mar', 'March']], Q.months, 'All months due till today') + '</label>' +
        '<label>Fee heads' + E.multiPick('fhd', L().feeHeads.filter(function (h) { return String(h.active) !== 'false'; }).map(function (h) { return [h.id, h.name]; }), Q.headIds, 'All') + '</label>' +
        '<label>Overdue for<select id="fo">' + opt([['1', '1 month or more'], ['2', '2 months or more'], ['3', '3 months or more']], Q.minMonths, 'Any amount due') + '</select></label><label>Search<input id="fq" value="' + esc(Q.q || '') + '" placeholder="Name, adm. no., mobile"></label>' +
        '<label class="row" style="gap:8px;color:var(--ink);align-self:end"><input type="checkbox" id="ff" style="width:auto"' + (Q.byFamily ? ' checked' : '') + '> Brothers &amp; sisters together</label><div class="row" style="align-items:flex-end"><button class="btn dark" id="go">Show</button></div></section><div id="dl" class="muted">Loading…</div>';
      $('#fc', v).onchange = function () { Q.classId = this.value; Q.sectionId = ''; $('#fs', v).innerHTML = sectionOpts(Q.classId, '', 'All'); };
      var getMo = E.multiWire(v, 'fmo', 'All months due till today'), getHd = E.multiWire(v, 'fhd', 'All');
      $('#go', v).onclick = function () { Q.months = getMo(); Q.headIds = getHd(); Q.classId = $('#fc', v).value; Q.sectionId = $('#fs', v).value; Q.feeGroupId = $('#fg', v).value; Q.transportSlabId = $('#fb', v).value; Q.minMonths = $('#fo', v).value; Q.q = $('#fq', v).value.trim(); Q.byFamily = $('#ff', v).checked; load(); };
      var q = {}; Object.keys(Q).forEach(function (k) { if (Q[k] && !(Array.isArray(Q[k]) && !Q[k].length)) q[k] = Q[k]; });
      if (E.viewState() === 'next') q.session = E.viewSession();
      api('fees.dueList', q).then(function (r) {
        var box = $('#dl', v);
        if (!r.ok) { box.textContent = r.error; return; }
        var d = r.data, s = d.summary;
        box.className = 'grid';
        var msg = function (x) { return 'Dear Parent, the school fee of ' + x.name + ' (' + x.className + (x.section ? '-' + x.section : '') + ') is due: ' + rs(x.balance) + (x.monthsDue.length ? ' for ' + x.monthsDue.join(', ') : '') + '. Kindly pay at the earliest. — CCDS Khagaul'; };
        var wa = function (mobile, text) { return mobile ? '<a class="btn small" target="_blank" rel="noopener" href="https://wa.me/91' + esc(mobile) + '?text=' + encodeURIComponent(text) + '">WhatsApp</a>' : ''; };
        var html = '<div class="grid g4"><div class="card"><div class="muted small">Students with dues</div><div class="big" style="font-size:28px">' + s.students + '</div></div><div class="card"><div class="muted small">Balance due</div><div class="big" style="font-size:28px;color:var(--red-d)">' + rs(s.balance) + '</div></div><div class="card"><div class="muted small">Late fine (if all paid today)</div><div class="big" style="font-size:28px">' + rs(s.lateFine) + '</div></div><div class="card"><div class="muted small">Overdue</div><div class="small" style="margin-top:6px">1 month: <b>' + s.aging.one + '</b> · 2–3: <b>' + s.aging.twoThree + '</b> · 3+: <b style="color:var(--red-d)">' + s.aging.moreThree + '</b></div></div></div>';
        if (d.families) {
          html += '<section class="card tablebox"><table><thead><tr><th>Family</th><th>Children</th><th style="text-align:right">Balance</th><th></th></tr></thead><tbody>' + d.families.map(function (f) { return '<tr><td><b>' + esc(f.fatherName || '') + '</b><div class="small muted">' + esc(f.mobile || '') + '</div></td><td class="small">' + f.children.map(function (c) { return esc(c.name) + ' (' + esc(c.className) + ') ' + rs(c.balance) + (c.monthsDue.length ? ' · ' + esc(c.monthsDue.join(', ')) : ''); }).join('<br>') + '</td><td style="text-align:right;font-weight:800">' + rs(f.balance) + '</td><td class="noprint">' + wa(f.mobile, 'Dear Parent, school fees due: ' + f.children.map(function (c) { return c.name + ' ' + rs(c.balance); }).join(', ') + ' — total ' + rs(f.balance) + '. Kindly pay at the earliest. — CCDS Khagaul') + '</td></tr>'; }).join('') + '</tbody></table></section>';
        } else {
          html += '<section class="card tablebox"><table><thead><tr><th>Adm.</th><th>Student</th><th>Class</th><th>Months due</th><th style="text-align:right">Due</th><th style="text-align:right">Concession</th><th style="text-align:right">Received</th><th style="text-align:right">Balance</th><th>Last paid</th><th>Follow-up</th><th class="noprint"></th></tr></thead><tbody>' +
            d.rows.map(function (x) { return '<tr><td>' + esc(x.admissionNo) + '</td><td><a href="#/ledger?id=' + encodeURIComponent(x.id) + '"><b>' + esc(x.name) + '</b></a><div class="small muted">' + esc(x.fatherName || '') + ' · ' + esc(x.mobile || '') + '</div></td><td>' + esc(x.className + (x.section ? '-' + x.section : '')) + '</td><td class="small">' + esc(x.monthsDue.join(', ')) + (x.overdueCount > 3 ? ' <span class="pill r">' + x.overdueCount + '</span>' : '') + '</td><td style="text-align:right">' + rs(x.totalDue) + '</td><td style="text-align:right">' + (x.concession ? rs(x.concession) : '') + '</td><td style="text-align:right">' + rs(x.received) + '</td><td style="text-align:right;font-weight:800;color:var(--red-d)">' + rs(x.balance) + '</td><td class="small">' + esc(x.lastPayment || '—') + '</td><td class="small">' + (x.promise ? esc(x.promise.note) + '<div class="muted">' + esc(x.promise.by) + '</div>' : '') + (can('fees.collect', 'edit') ? '<button class="btn small noprint" data-note="' + esc(x.id) + '">Note</button>' : '') + '</td><td class="noprint">' + (x.mobile ? '<button class="btn small" data-rem="' + esc(x.id) + '">WhatsApp + pay link</button>' : '') + '</td></tr>'; }).join('') +
            '</tbody></table>' + (d.rows.length ? '' : '<p class="muted">Nobody has dues for these filters.</p>') + '</section>';
        }
        box.innerHTML = html;
        $$('[data-rem]', v).forEach(function (b) { b.onclick = function () { E.call('pay.link', { studentId: b.getAttribute('data-rem'), reminder: true }, b).then(function (r) { if (r.whatsapp) window.open(r.whatsapp, '_blank'); else E.infoBox('Pay link', '<p>' + esc(r.text) + '</p>'); }); }; });
        $('#slips', v).onclick = function () { var ids = (d.rows || []).map(function (x) { return x.id; }); if (d.families) d.families.forEach(function (f) { f.children.forEach(function (c) { ids.push(c.id); }); }); if (!ids.length) { toast('Nobody in this list.'); return; } E.call('pay.upiDue', { studentIds: ids.slice(0, 200) }, this).then(function (list) { E.printDueSlips(list.filter(function (x) { return x.amount > 0; })); }); };
        $$('[data-note]', v).forEach(function (b) { b.onclick = function () { askBox('Follow-up note', 'For example: "Father promised to pay by 15th".', [['n', 'Note', 'text', '']], 'Save note').then(function (x) { if (x) api('fees.promise', { studentId: b.getAttribute('data-note'), note: x.n }).then(function (r) { toast(r.ok ? 'Note saved' : r.error); if (r.ok) load(); }); }); }; });
        $('#xl', v).onclick = function () { E.downloadCsv('defaulters-' + today() + '.csv', [['Adm. no.', 'Name', 'Father', 'Mobile', 'Class', 'Months due', 'Due', 'Concession', 'Received', 'Balance', 'Late fine', 'Last paid', 'Note']].concat(d.rows.map(function (x) { return [x.admissionNo, x.name, x.fatherName, x.mobile, x.className + (x.section ? '-' + x.section : ''), x.monthsDue.join(' '), x.totalDue, x.concession, x.received, x.balance, x.lateFine, x.lastPayment, x.promise ? x.promise.note : '']; }))); };
      });
    }
    load();
  };

  /* =========================================================== Demand register */
  VIEWS.demand = function (v) {
    if (!can('fees.registers')) { v.innerHTML = '<div class="card">You do not have access to fee reports.</div>'; return; }
    var Q = S.demandQ || { tab: 'month', months: [] };
    S.demandQ = Q;
    function load() {
      v.innerHTML = '<section class="row" style="justify-content:space-between"><div><div class="muted small">Fees &amp; receipts</div><h1>Demand register</h1></div><div class="row noprint"><button class="btn" id="xl">Excel</button><button class="btn" onclick="window.print()">Print</button></div></section>' +
        '<section class="card grid noprint" style="gap:10px"><div class="grid g4" style="gap:10px"><label>Class<select id="fc">' + classOpts(Q.classId, 'All classes') + '</select></label><label>Section<select id="fs">' + sectionOpts(Q.classId, Q.sectionId, 'All') + '</select></label><label>Fee group<select id="fg">' + groupOpts(Q.feeGroupId, 'All') + '</select></label><label>Students<select id="fa">' + opt([['active', 'Current students'], ['all', 'Including left']], Q.status || 'active') + '</select></label></div>' +
        '<div class="months" style="grid-template-columns:repeat(12,minmax(0,1fr))">' + MONTHS.map(function (m) { return '<button data-m="' + m + '" class="' + (Q.months.indexOf(m) >= 0 ? 'on' : '') + '">' + m + '</button>'; }).join('') + '</div><div class="row"><button class="btn small" id="till">Till this month</button><button class="btn small" id="allm">Whole session</button><button class="btn dark" id="go">Show</button></div></section>' +
        '<div class="seg noprint">' + [['month', 'By month'], ['mh', 'Month × head'], ['class', 'By class'], ['student', 'By student'], ['grp', 'By category (fee group)'], ['est', 'Expected to come in']].map(function (x) { return '<button data-t="' + x[0] + '" class="' + (Q.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div id="dr" class="muted">Loading…</div>';
      $('#fc', v).onchange = function () { Q.classId = this.value; Q.sectionId = ''; $('#fs', v).innerHTML = sectionOpts(Q.classId, '', 'All'); };
      $$('[data-m]', v).forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-m'), i = Q.months.indexOf(m); if (i >= 0) Q.months.splice(i, 1); else Q.months.push(m); b.classList.toggle('on'); }; });
      $('#till', v).onclick = function () { var d = new Date(), idx = (d.getMonth() + 9) % 12; Q.months = MONTHS.slice(0, idx + 1); load(); };
      $('#allm', v).onclick = function () { Q.months = []; load(); };
      $$('[data-t]', v).forEach(function (b) { b.onclick = function () { Q.tab = b.getAttribute('data-t'); load(); }; });
      var getMo = E.multiWire(v, 'fmo', 'All months due till today'), getHd = E.multiWire(v, 'fhd', 'All');
      $('#go', v).onclick = function () { Q.months = getMo(); Q.headIds = getHd(); Q.classId = $('#fc', v).value; Q.sectionId = $('#fs', v).value; Q.feeGroupId = $('#fg', v).value; Q.status = $('#fa', v).value; load(); };
      var q = { months: Q.months.slice().sort(function (a, b) { return MONTHS.indexOf(a) - MONTHS.indexOf(b); }) };
      ['classId', 'sectionId', 'feeGroupId', 'status'].forEach(function (k) { if (Q[k]) q[k] = Q[k]; });
      if (E.viewState() === 'next') q.session = E.viewSession();
      api('fees.demandRegister', q).then(function (r) {
        var box = $('#dr', v);
        if (!r.ok) { box.textContent = r.error; return; }
        var d = r.data, t = d.total;
        box.className = 'grid';
        var other = Object.keys(d.other || {}).reduce(function (a, k) { return a + d.other[k]; }, 0);
        var html = '<div class="grid g4"><div class="card"><div class="muted small">Students</div><div class="big" style="font-size:26px">' + d.count + '</div><div class="small muted">Boys ' + (d.gender.Male || 0) + ' · Girls ' + (d.gender.Female || 0) + '</div></div>' +
          '<div class="card"><div class="muted small">Demand (after concession)</div><div class="big" style="font-size:26px">' + rs(t.net) + '</div><div class="small muted">Gross ' + rs(t.gross) + ' − concession ' + rs(t.concession) + '</div></div>' +
          '<div class="card"><div class="muted small">Collected against demand</div><div class="big" style="font-size:26px;color:var(--green)">' + rs(t.collected) + '</div><div class="small muted">' + t.percent + '% of demand</div></div>' +
          '<div class="card"><div class="muted small">Balance</div><div class="big" style="font-size:26px;color:var(--red-d)">' + rs(t.balance) + '</div><div class="small muted">Other collection (fines, sales) ' + rs(other) + '</div></div></div>';
        var tr = function (lab, o) { return '<tr><td><b>' + esc(lab) + '</b></td><td style="text-align:right">' + rs(o.gross) + '</td><td style="text-align:right">' + rs(o.concession) + '</td><td style="text-align:right">' + rs(o.net) + '</td><td style="text-align:right;color:var(--green)">' + rs(o.collected) + '</td><td style="text-align:right;color:var(--red-d);font-weight:700">' + rs(o.balance) + '</td><td style="width:140px"><div style="height:8px;background:#f1e9e3;border-radius:9px;overflow:hidden"><div style="height:100%;width:' + Math.min(100, o.percent || 0) + '%;background:var(--green)"></div></div><div class="small muted">' + (o.percent || 0) + '%</div></td></tr>'; };
        var th = '<thead><tr><th></th><th style="text-align:right">Gross</th><th style="text-align:right">Concession</th><th style="text-align:right">Demand</th><th style="text-align:right">Collected</th><th style="text-align:right">Balance</th><th>Collected %</th></tr></thead>';
        if (Q.tab === 'month') html += '<section class="card tablebox"><table>' + th + '<tbody>' + d.byMonth.map(function (o) { return tr(o.month, o); }).join('') + tr('Total', t) + '</tbody></table></section>';
        if (Q.tab === 'class') html += '<section class="card tablebox"><table>' + th.replace('<th></th>', '<th>Class (students)</th>') + '<tbody>' + d.byClass.map(function (o) { return tr(o.className + ' (' + o.count + ')', o); }).join('') + tr('Total', t) + '</tbody></table></section>';
        if (Q.tab === 'student') html += '<section class="card tablebox"><table>' + th.replace('<th></th>', '<th>Student</th>') + '<tbody>' + d.students.map(function (o) { return tr(o.admissionNo + ' ' + o.name + ' (' + o.className + (o.section ? '-' + o.section : '') + ')', o); }).join('') + '</tbody></table></section>';
        if (Q.tab === 'grp' && d.byGroup) {
          html += '<section class="card tablebox"><p class="muted small" style="margin-top:0">Demand, collection and balance for each category of student (fee group — OLD STUDENT, NEW STUDENT …), and inside it class by class. New categories can be added in Masters ▸ Fee groups.</p><table>' + th.replace('<th></th>', '<th>Category / class (students)</th>') + '<tbody>' +
            d.byGroup.map(function (g) { return '<tr style="background:#FFF8DB"><td><b>' + esc(g.group) + '</b> (' + g.count + ')</td><td style="text-align:right">' + rs(g.gross) + '</td><td style="text-align:right">' + rs(g.concession) + '</td><td style="text-align:right"><b>' + rs(g.net) + '</b></td><td style="text-align:right">' + rs(g.collected) + '</td><td style="text-align:right;color:var(--red-d)"><b>' + rs(g.balance) + '</b></td><td style="text-align:right">' + g.percent + '%</td></tr>' + g.classes.map(function (o) { return '<tr><td style="padding-left:26px">' + esc(o.className) + ' (' + o.count + ')</td><td style="text-align:right">' + rs(o.gross) + '</td><td style="text-align:right">' + rs(o.concession) + '</td><td style="text-align:right">' + rs(o.net) + '</td><td style="text-align:right">' + rs(o.collected) + '</td><td style="text-align:right">' + rs(o.balance) + '</td><td style="text-align:right">' + o.percent + '%</td></tr>'; }).join(''); }).join('') + tr('Total', t) + '</tbody></table></section>';
        }
        if (Q.tab === 'est' && d.estimate) {
          var es = d.estimate, rsn = function (n) { return n ? rs(n) : '—'; };
          html += '<section class="card tablebox"><p class="muted small" style="margin-top:0">Still to come in, after concessions and what is already paid (advance included). Months already over are added up as <b>overdue now</b>; the rest is month by month till March.</p><table><thead><tr><th>Class</th><th style="text-align:right">Overdue now</th>' + es.months.map(function (m) { return '<th style="text-align:right">' + m + '</th>'; }).join('') + '<th style="text-align:right">Rest of year</th><th style="text-align:right">All</th></tr></thead><tbody>' +
            es.rows.map(function (r) { return '<tr><td><b>' + esc(r.className) + '</b></td><td style="text-align:right;color:var(--red-d)">' + rsn(r.overdue) + '</td>' + es.months.map(function (m) { return '<td style="text-align:right">' + rsn(r.cells[m]) + '</td>'; }).join('') + '<td style="text-align:right;font-weight:700">' + rsn(r.total) + '</td><td style="text-align:right;font-weight:800">' + rsn(r.overdue + r.total) + '</td></tr>'; }).join('') +
            '<tr style="border-top:2px solid var(--ink)"><td><b>Total</b></td><td style="text-align:right;font-weight:800;color:var(--red-d)">' + rsn(es.totals.overdue) + '</td>' + es.months.map(function (m) { return '<td style="text-align:right;font-weight:800">' + rsn(es.totals.cells[m]) + '</td>'; }).join('') + '<td style="text-align:right;font-weight:800">' + rsn(es.totals.total) + '</td><td style="text-align:right;font-weight:900">' + rsn(es.totals.overdue + es.totals.total) + '</td></tr></tbody></table></section>';
        }
        if (Q.tab === 'mh') {
          var heads = d.byHead.map(function (h) { return h.head; }), months = d.byMonth.map(function (m) { return m.month; });
          var cell = function (m, h) { return d.monthHead.filter(function (x) { return x.month === m && x.head === h; })[0]; };
          html += '<section class="card tablebox"><table><thead><tr><th>Month</th>' + heads.map(function (h) { return '<th style="text-align:right">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + months.map(function (m) { return '<tr><td><b>' + m + '</b></td>' + heads.map(function (h) { var c = cell(m, h); return '<td style="text-align:right">' + (c ? rs(c.collected) + '<div class="small muted">of ' + rs(c.net) + '</div>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '<tr style="font-weight:800"><td>Total</td>' + d.byHead.map(function (h) { return '<td style="text-align:right">' + rs(h.collected) + '<div class="small muted">of ' + rs(h.net) + '</div></td>'; }).join('') + '</tr></tbody></table></section>';
        }
        box.innerHTML = html;
        $('#xl', v).onclick = function () {
          if (Q.tab === 'grp' && d.byGroup) { var gr = [['Category', 'Class', 'Students', 'Gross', 'Concession', 'Demand', 'Collected', 'Balance', 'Collected %']]; d.byGroup.forEach(function (g) { gr.push([g.group, 'All', g.count, g.gross, g.concession, g.net, g.collected, g.balance, g.percent]); g.classes.forEach(function (o) { gr.push([g.group, o.className, o.count, o.gross, o.concession, o.net, o.collected, o.balance, o.percent]); }); }); E.downloadCsv('fees-by-category.csv', gr); return; }
          if (Q.tab === 'est' && d.estimate) { var es = d.estimate; E.downloadCsv('expected-collection.csv', [['Class', 'Overdue now'].concat(es.months, ['Rest of year', 'All'])].concat(es.rows.map(function (r) { return [r.className, r.overdue].concat(es.months.map(function (m) { return r.cells[m] || 0; }), [r.total, r.overdue + r.total]); })).concat([['Total', es.totals.overdue].concat(es.months.map(function (m) { return es.totals.cells[m] || 0; }), [es.totals.total, es.totals.overdue + es.totals.total])])); return; }
          var rows = [['Row', 'Gross', 'Concession', 'Demand', 'Collected', 'Balance', 'Collected %']];
          var src = Q.tab === 'class' ? d.byClass.map(function (o) { return [o.className, o]; }) : Q.tab === 'student' ? d.students.map(function (o) { return [o.admissionNo + ' ' + o.name, o]; }) : d.byMonth.map(function (o) { return [o.month, o]; });
          src.concat([['Total', t]]).forEach(function (p) { rows.push([p[0], p[1].gross, p[1].concession, p[1].net, p[1].collected, p[1].balance, p[1].percent]); });
          E.downloadCsv('demand-register-' + Q.tab + '.csv', rows);
        };
      });
    }
    load();
  };

  /* =========================================================== Student ledger (A4) */
  VIEWS.ledger = function (v) {
    var id = (S.query || {}).id;
    if (!id) { v.innerHTML = '<div class="card">Open a student’s ledger from the search, the collect screen or the defaulters list.</div>'; return; }
    api('fees.ledger', { studentId: id }).then(function (r) {
      if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
      var d = r.data, s = d.student;
      var stat = { paid: ['g', 'Full paid'], part: ['y', 'Part paid'], due: ['r', 'Due'], upcoming: ['', 'Upcoming'], none: ['', '—'] };
      v.innerHTML = '<section class="row noprint" style="justify-content:space-between"><div><div class="muted small">Fees</div><h1>Student ledger</h1></div><div class="row">' + (can('fees.collect', 'edit') ? '<button class="btn primary" id="col">Collect fee</button>' : '') + '<button class="btn" onclick="window.print()">Print / PDF</button></div></section>' +
        '<section class="card" style="max-width:900px"><div style="text-align:center;border-bottom:3px solid var(--red);padding-bottom:10px"><div style="font:900 20px Montserrat,sans-serif">' + esc(d.school) + '</div><div class="small muted">' + esc(d.address) + '</div><div style="font-weight:800;margin-top:6px">FEE LEDGER — SESSION ' + esc(d.session) + '</div></div>' +
        '<div class="grid g3" style="margin:12px 0;gap:6px"><div><span class="muted small">Student</span><br><b>' + esc(s.name) + '</b></div><div><span class="muted small">Adm. No. · Class</span><br><b>' + esc(s.admissionNo) + ' · ' + esc(s.className + (s.section ? '-' + s.section : '')) + '</b></div><div><span class="muted small">Father · Mobile</span><br><b>' + esc(s.fatherName || '') + '</b> · ' + esc(s.mobile || '') + '</div></div>' +
        '<div class="tablebox"><table><thead><tr><th>Month</th><th>Due (by head)</th><th style="text-align:right">Due</th><th>Payments</th><th style="text-align:right">Balance</th><th>Status</th></tr></thead><tbody>' +
        d.months.filter(function (m) { return m.due || m.payments.length; }).map(function (m) {
          return '<tr><td><b>' + m.month + '</b></td><td class="small">' + m.heads.map(function (h) { return esc(h.head) + ' ' + rs(h.amount); }).join('<br>') + (m.concession ? '<div style="color:var(--green)">concession ' + rs(m.concession) + '</div>' : '') + '</td><td style="text-align:right">' + rs(m.due) + '</td><td class="small">' + m.payments.map(function (p) { return esc(p.date) + ' · ' + (p.series === 'SCHOOL' ? 'S-' : 'T-') + p.receiptNo + ' · ' + esc(p.mode) + ' · ' + esc(p.head) + ' ' + rs(p.amount) + (p.paidOn ? ' (paid ' + esc(p.paidOn) + ')' : ''); }).join('<br>') + '</td><td style="text-align:right;font-weight:700">' + (m.balance ? rs(m.balance) : '') + '</td><td><span class="pill ' + stat[m.status][0] + '">' + stat[m.status][1] + '</span></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="grid g4" style="margin-top:12px"><div><span class="muted small">Total for the year</span><br><b style="font-size:20px">' + rs(d.totals.yearly) + '</b></div><div><span class="muted small">Paid</span><br><b style="font-size:20px;color:var(--green)">' + rs(d.totals.paid) + '</b></div><div><span class="muted small">Balance</span><br><b style="font-size:20px;color:var(--red-d)">' + rs(d.totals.balance) + '</b></div><div><span class="muted small">Other payments (fines, sales, bus)</span><br><b style="font-size:20px">' + rs(d.totals.otherPaid) + '</b></div></div>' +
        '<div class="small muted" style="margin-top:12px">Report date ' + esc(d.reportDate) + '</div></section>';
      var col = $('#col', v); if (col) col.onclick = function () { S.pickStudent = { id: id, name: s.name, admissionNo: s.admissionNo, className: s.className, section: s.section, fatherName: s.fatherName, mobile: s.mobile }; location.hash = '#/collect'; };
    });
  };

  /* =========================================================== Fee structure (one page) */
  VIEWS.feestructure = function (v) {
    var edit = can('fees.structure', 'edit');
    var F = S.fsQ || { session: E.viewSession(), group: (L().feeGroups[0] || {}).id };
    S.fsQ = F;
    var EXCLUDE = ['Late fine', 'Previous dues', 'Sale item', 'Misc charge', 'TC fee', 'Conduct certificate fee', 'Registration fee', 'Bus / van fee', 'Transport previous dues'];
    var DEFAULT = { 'Tuition fee': ['monthly', false], 'Admission fee': ['once', false], 'Development fee': ['once', false], 'Robotics & AI': ['session', true] };
    var heads = L().feeHeads.filter(function (h) { return h.series === 'SCHOOL' && EXCLUDE.indexOf(h.name) < 0 && h.kind !== 'sale'; });
    var rows = [];
    L().classes.forEach(function (c) { var st = streamsOf(c); if (st.length) st.forEach(function (x) { rows.push({ classId: c.id, stream: x, label: c.name + ' ' + x }); }); else rows.push({ classId: c.id, stream: '', label: c.name }); });
    function load() {
      api('fees.structure', { session: F.session }).then(function (r) {
        if (!r.ok) { v.innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
        F.data = r.data; draw();
      });
    }
    function cellRow(classId, stream, headId) {
      var exact = F.data.filter(function (x) { return x.feeGroupId === F.group && x.classId === classId && x.headId === headId && String(x.stream || '') === stream; })[0];
      if (exact || !stream) return { row: exact, inherited: false };
      var whole = F.data.filter(function (x) { return x.feeGroupId === F.group && x.classId === classId && x.headId === headId && !x.stream; })[0];
      return { row: whole, inherited: !!whole };
    }
    function headMeta(h) {
      var any = F.data.filter(function (x) { return x.headId === h.id; })[0];
      var d = DEFAULT[h.name] || ['session', false];
      return { frequency: any ? any.frequency : d[0], optional: any ? String(any.optional) === 'true' || any.optional === true : d[1], dueMonth: any ? any.dueMonth || 'Apr' : 'Apr' };
    }
    function freqLabel(m) { return m.frequency === 'monthly' ? 'Monthly' : m.frequency === 'once' ? 'At admission' : 'Once · ' + m.dueMonth; }
    function draw() {
      var meta = {}; heads.forEach(function (h) { meta[h.id] = headMeta(h); });
      var groupName = (L().feeGroups.filter(function (g) { return g.id === F.group; })[0] || {}).name || '';
      v.innerHTML = '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">Fees · Setup</div><h1>Fee structure</h1><p class="muted small" style="margin:4px 0 0">Classes down the side, fee heads across the top. Type an amount — it is saved when you leave the box. Empty = not charged.</p></div>' +
        '<div class="row"><label style="width:150px">Session<input id="ses" value="' + esc(F.session) + '"></label>' + (edit ? '<button class="btn" id="copy">Copy from last session…</button>' : '') + '<button class="btn" id="xl">Excel</button></div></section>' +
        '<div class="row">' + L().feeGroups.map(function (g) { return '<button class="btn' + (g.id === F.group ? ' dark' : '') + '" data-g="' + esc(g.id) + '">' + esc(g.name) + '</button>'; }).join('') + '</div>' +
        '<section class="card" style="padding:0"><div class="tablebox"><table class="lines"><thead><tr><th>Class / stream</th>' + heads.map(function (h) {
          var m = meta[h.id];
          return '<th style="text-align:right;min-width:110px">' + esc(h.name) + '<br><span class="pill ' + (m.frequency === 'monthly' ? 'r' : m.frequency === 'once' ? 'b' : m.optional ? 'y' : 'g') + '" style="margin-top:4px">' + freqLabel(m) + (m.optional ? ' · optional' : '') + '</span>' + (edit ? '<br><button class="btn small" data-hm="' + esc(h.id) + '" style="margin-top:4px;min-height:24px;padding:2px 8px">Change</button>' : '') + '</th>';
        }).join('') + '<th style="text-align:right">Total for the year</th></tr></thead><tbody>' +
        rows.map(function (rw) {
          var tot = 0;
          var cells = heads.map(function (h) {
            var c = cellRow(rw.classId, rw.stream, h.id), m = meta[h.id];
            var val = c.row ? Number(c.row.amount) : '';
            if (val !== '' && !m.optional) tot += m.frequency === 'monthly' ? val * 12 : val;
            return '<td style="text-align:right"><input type="number" min="0" style="width:96px;text-align:right' + (c.inherited ? ';color:#a89c97' : '') + '" data-c="' + esc(rw.classId) + '" data-st="' + esc(rw.stream) + '" data-h="' + esc(h.id) + '" value="' + esc(c.inherited ? '' : val) + '" placeholder="' + esc(c.inherited ? val : '') + '"' + (edit ? '' : ' disabled') + ' aria-label="' + esc(rw.label + ' ' + h.name) + '"></td>';
          }).join('');
          return '<tr><td><b>' + esc(rw.label) + '</b></td>' + cells + '<td style="text-align:right;font-weight:800">' + (tot ? rs(tot) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="small muted" style="padding:12px 16px">' + esc(groupName) + ' · Total = monthly × 12 + once-a-session heads; optional heads (e.g. Robotics) are charged only to students who opt in. Grey numbers in a stream row come from the whole class — type to give that stream its own amount.</div></section>';
      $$('[data-g]', v).forEach(function (b) { b.onclick = function () { F.group = b.getAttribute('data-g'); draw(); }; });
      $('#ses', v).onchange = function () { F.session = this.value.trim(); load(); };
      $$('[data-c]', v).forEach(function (inp) {
        inp.onchange = function () {
          var h = inp.getAttribute('data-h'), m = meta[h];
          var p = { session: F.session, headId: h, classIds: [inp.getAttribute('data-c')], feeGroupIds: [F.group], stream: inp.getAttribute('data-st') || '', amount: inp.value === '' ? '' : Number(inp.value), frequency: m.frequency, optional: m.optional, dueMonth: m.dueMonth };
          inp.disabled = true;
          api('fees.saveStructure', p).then(function (r) { if (!r.ok) { toast(r.error); inp.disabled = false; return; } toast('Saved'); load(); });
        };
      });
      $$('[data-hm]', v).forEach(function (b) {
        b.onclick = function () {
          var h = heads.filter(function (x) { return x.id === b.getAttribute('data-hm'); })[0], m = meta[h.id];
          askBox(h.name, 'How often is it charged? This applies to every class in this session.', [['f', 'Monthly / session / once (type one)', 'text', m.frequency], ['d', 'Due month for once-a-session (Apr … Mar)', 'text', m.dueMonth], ['o', 'Optional — only students who opt in (yes / no)', 'text', m.optional ? 'yes' : 'no']], 'Apply').then(function (x) {
            if (!x) return;
            var f = x.f.toLowerCase(), o = /^y/i.test(x.o), d = MONTHS.filter(function (mm) { return mm.toLowerCase() === x.d.toLowerCase().slice(0, 3); })[0] || 'Apr';
            if (['monthly', 'session', 'once'].indexOf(f) < 0) { toast('Type monthly, session or once.'); return; }
            var mine = F.data.filter(function (r0) { return r0.headId === h.id; });
            if (!mine.length) { DEFAULT[h.name] = [f, o]; draw(); return; }
            Promise.all(mine.map(function (r0) { return api('fees.saveStructure', { session: F.session, headId: h.id, classIds: [r0.classId], feeGroupIds: [r0.feeGroupId], stream: r0.stream || '', amount: Number(r0.amount), frequency: f, optional: o, dueMonth: d }); })).then(function (res) { var bad = res.filter(function (z) { return !z.ok; }); toast(bad.length ? bad[0].error : h.name + ' updated'); load(); });
          });
        };
      });
      var cp = $('#copy', v);
      if (cp) cp.onclick = function () {
        var y = Number(String(F.session).slice(0, 4));
        askBox('Copy a session', 'Copies every amount of the previous session into ' + esc(F.session) + '. Amounts are rounded to ₹10. You can still change any box afterwards.', [['from', 'Copy from session', 'text', (y - 1) + '-' + String(y).slice(2)], ['pct', 'Increase by % (0 for same amounts)', 'number', '0']], 'Copy').then(function (x) {
          if (!x) return;
          var go = function (replace) { api('fees.copyStructure', { fromSession: x.from, toSession: F.session, percent: Number(x.pct) || 0, replace: !!replace }).then(function (r) { if (!r.ok && r.code === 'confirm_replace') { E.confirmBox(r.error, 'Replace').then(function (yes) { if (yes) go(true); }); return; } toast(r.ok ? r.data.copied + ' amounts copied' : r.error); if (r.ok) load(); }); };
          go(false);
        });
      };
      $('#xl', v).onclick = function () {
        var out = [['Class / stream'].concat(heads.map(function (h) { return h.name + ' (' + freqLabel(meta[h.id]) + ')'; }))];
        rows.forEach(function (rw) { out.push([rw.label].concat(heads.map(function (h) { var c = cellRow(rw.classId, rw.stream, h.id); return c.row ? c.row.amount : ''; }))); });
        E.downloadCsv('fee-structure-' + F.session + '-' + groupName + '.csv', out);
      };
    }
    load();
  };

  /* Refunds: office asks (receipt + amount + reason) → Principal / VP approve → paid in cash or by bank. */
  VIEWS.refunds = function (v) {
    var st = S.rfSt || '';
    E.call('refund.list', { status: st }).then(function (l) {
      var pr = S.user.superAdmin, ed = can('fees.collect', 'edit');
      v.innerHTML = E.page('Fees', 'Refunds', ed ? '<button class="btn primary" id="rfn">+ Refund</button>' : '', 'For an admission cancelled after paying, or money taken by mistake. The receipt stays as it is; the refund is shown against it and taken off fee income in the accounts.') +
        '<section class="card tablebox"><select id="rfs" style="max-width:220px;margin-bottom:10px">' + E.opt([['', 'All'], ['pending', 'Waiting for approval'], ['approved', 'Approved — to pay'], ['paid', 'Paid'], ['rejected', 'Rejected']], st) + '</select>' +
        E.table(['Refund', 'Receipt', 'Paid by', '₹', 'Reason', 'Status', ''], l.map(function (r) {
          return ['<b>' + esc(r.no) + '</b><div class="small muted">' + esc(E.d(String(r.at).slice(0, 10))) + '</div>', esc(r.receiptNo) + '<div class="small muted">' + esc(E.d(r.receiptDate)) + '</div>', esc(r.payer), '<b>' + E.rs(r.amount) + '</b>', esc(r.reason) + (r.note ? '<div class="small muted">' + esc(r.note) + '</div>' : ''),
            E.pill({ pending: 'Waiting for Principal / VP', approved: 'Approved — to pay', paid: 'Paid ' + E.d(r.paidOn) + ' · ' + r.modeName, rejected: 'Rejected' }[r.status], r.status === 'paid' ? 'g' : r.status === 'rejected' ? 'r' : 'y'),
            (pr && r.status === 'pending' ? '<button class="btn small primary" data-ap="' + r.id + '">Approve</button> <button class="btn small" data-rj="' + r.id + '">Reject</button>' : '') + (ed && r.status === 'approved' ? '<button class="btn small primary" data-pay="' + r.id + '">Pay</button>' : '')];
        }), { empty: 'No refunds.' }) + '</section>';
      $('#rfs', v).onchange = function () { S.rfSt = this.value; VIEWS.refunds(v); };
      if ($('#rfn', v)) $('#rfn', v).onclick = function () {
        E.ask('Refund', '<div class="grid g2" style="gap:10px">' + E.fld('Receipt book', '<select name="series">' + E.opt([['SCHOOL', 'School'], ['TRANSPORT', 'Bus / van']], 'SCHOOL') + '</select>') + E.fld('Receipt no.', E.inp('no', '', 'inputmode="numeric"')) + E.fld('Amount to refund ₹', E.inp('amount', '', 'inputmode="decimal"')) + E.fld('Reason', E.inp('reason'), true) + '</div><p class="small muted">The Principal / VP approve it before any money is given.</p>', 'Send for approval').then(function (f) {
          if (!f) return;
          E.call('receipts.find', { series: f.series, no: f.no }).then(function (r) { return E.call('refund.ask', { receiptId: r.id, amount: f.amount, reason: f.reason }, null, 'Sent for approval'); }).then(function () { VIEWS.refunds(v); });
        });
      };
      $$('[data-ap]', v).forEach(function (x) { x.onclick = function () { E.call('refund.decide', { id: x.getAttribute('data-ap'), decision: 'approve' }, this, 'Approved').then(function () { VIEWS.refunds(v); }); }; });
      $$('[data-rj]', v).forEach(function (x) { x.onclick = function () { E.ask('Reject refund', E.fld('Why?', E.inp('note'), true), 'Reject').then(function (f) { if (f) E.call('refund.decide', { id: x.getAttribute('data-rj'), decision: 'reject', note: f.note }, null, 'Rejected').then(function () { VIEWS.refunds(v); }); }); }; });
      $$('[data-pay]', v).forEach(function (x) { x.onclick = function () { E.ask('Pay refund', '<div class="grid g2" style="gap:10px">' + E.fld('Paid by', '<select name="mode">' + E.opt([['Cash', 'Cash'], ['Bank', 'Bank transfer / cheque']], 'Cash') + '</select>') + E.fld('Date', E.inp('date', E.today(), 'type="date"')) + E.fld('Cheque / transfer ref. (bank)', E.inp('ref'), true) + '</div>', 'Mark paid').then(function (f) { if (f) E.call('refund.pay', { id: x.getAttribute('data-pay'), mode: f.mode, date: f.date, ref: f.ref }, null, 'Refund paid').then(function () { VIEWS.refunds(v); }); }); }; });
    }).catch(function (r) { E.fail(v, r); });
  };
})();

/* ================================================== Family receipt (30 Dec 2026)
   Brothers and sisters on one screen: months for each child, one payment (cash, UPI or split), a receipt for each
   child. The server checks every child first and saves nothing unless all of them are fine. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, api = E.api, esc = E.esc, $ = E.$, $$ = E.$$, rs = E.rs, toast = E.toast, can = E.can, VIEWS = E.VIEWS;
  var MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  VIEWS.familycollect = function (v) {
    if (!can('fees.collect', 'edit')) { v.innerHTML = '<div class="card">You do not have access to fee collection.</div>'; return; }
    var st = S.boot.settings, finePer = Number(st.lateFinePerMonth) || 0;
    var accts = E.L().bankAccounts || [], defAcct = (accts.filter(function (b) { return String(b.isDefault) === 'true'; })[0] || accts[0] || {}).id || '';
    var tuition = (E.L().feeHeads.filter(function (h) { return h.name === 'Tuition fee'; })[0] || {}).id;
    var series = {}; S.boot.series.forEach(function (s) { series[s.id] = s; });
    var F = null, pays = [{ mode: 'Cash', amount: '', ref: '' }], bank = defAcct, date = E.today(), paidOn = '';
    var orderRule = function () { return String(st.feeOrderRule) !== 'false' && !S.user.superAdmin && !can('fees.anyOrder', 'edit'); };
    var key = function (i) { return i.extraId ? 'x:' + i.extraId : i.headId + '|' + i.month; };
    var open = function (k) { return k.dues ? k.dues.items.filter(function (i) { return i.balance > 0.005; }) : []; };
    function shell() {
      v.innerHTML = '<section class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><div class="muted small">Fees &amp; receipts</div><h1>Family receipt</h1></div><div class="seg"><a class="btn" href="#/collect">One student</a><button class="on">Family receipt</button></div></section>' +
        '<section class="card"><div class="small muted" style="margin-bottom:6px">Find any one of the children — all brothers and sisters come up together.</div><div id="pk"></div></section><div id="fam"></div>';
      E.studentPicker($('#pk', v), function (s) { load(s.id); }, 'Admission no., name or parent’s mobile');
      if (S.famPick) { var id = S.famPick; S.famPick = null; load(id); }
    }
    function load(id) {
      $('#fam', v).innerHTML = '<div class="card muted">Loading…</div>';
      api('fees.family', { studentId: id, asOf: paidOn || date }).then(function (r) {
        if (!r.ok) { $('#fam', v).innerHTML = '<div class="card">' + esc(r.error) + '</div>'; return; }
        var keep = F ? F.kids.reduce(function (o, k) { o[k.id] = k; return o; }, {}) : {};
        F = r.data; F.anyId = id;
        F.kids = F.children.map(function (k) { var old = keep[k.id]; return Object.assign(k, { pick: old ? old.pick : {}, fineOff: old ? old.fineOff : '', sNo: old ? old.sNo : '', tNo: old ? old.tNo : '' }); });
        numbers(); draw();
      });
    }
    function numbers() {   // next receipt numbers, one after another for each child who pays
      var s = series.SCHOOL || {}, t = series.TRANSPORT || {}, ns = Number(s.nextExpected) || 0, nt = Number(t.nextExpected) || 0;
      F.kids.forEach(function (k) { var L = lines(k); if (L.school.length) { if (!k.sNoTyped) k.sNo = s.mode === 'printed' ? '' : String(ns++); } else if (!k.sNoTyped) k.sNo = ''; if (L.transport.length) { if (!k.tNoTyped) k.tNo = t.mode === 'printed' ? '' : String(nt++); } else if (!k.tNoTyped) k.tNo = ''; });
    }
    function lines(k) {
      var out = { school: [], transport: [] }, by = {}, late = 0;
      open(k).forEach(function (i) {
        if (!k.pick[key(i)]) return;
        var amount = i.paid > 0 ? i.balance : i.amount, conc = i.paid > 0 ? 0 : i.concession, ser = i.series === 'TRANSPORT' ? 'transport' : 'school';
        if (i.headId === tuition && i.overdue && !i.single) late++;
        if (i.single || i.extraId) { out[ser].push({ headId: i.headId, amount: amount, concession: conc, label: i.headName }); return; }
        var g = by[ser + i.headId] = by[ser + i.headId] || { ser: ser, line: { headId: i.headId, months: [], amount: 0, concession: 0 }, label: i.headName };
        g.line.months.push(i.month); g.line.amount += amount; g.line.concession += conc;
      });
      Object.keys(by).forEach(function (x) { var g = by[x]; g.line.months.sort(function (a, b) { return MONTHS.indexOf(a) - MONTHS.indexOf(b); }); out[g.ser].push(g.line); });
      k.fine = late * finePer;
      if (k.fine && !k.fineOff && k.dues.lateFineHeadId) out.school.push({ headId: k.dues.lateFineHeadId, amount: k.fine });
      return out;
    }
    var sum = function (ls) { return ls.reduce(function (a, l) { return a + (Number(l.amount) || 0) - (Number(l.concession) || 0); }, 0); };
    function total() { return F.kids.reduce(function (a, k) { var L = lines(k); return a + sum(L.school) + sum(L.transport); }, 0); }
    function draw() {
      var T = total();
      if (pays.length === 1 && !pays[0].typed) pays[0].amount = String(T);
      var paid = pays.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
      var ruleNote = orderRule() ? '<div class="muted small">Oldest month first — ticking a month ticks the older ones too.</div>' : '';
      $('#fam', v).innerHTML = '<div class="famgrid"><div class="grid" style="gap:14px">' + (F.kids.length < 2 ? '<div class="note small">Only one child is linked to this family. Link brothers and sisters on the student profile (Brothers &amp; sisters tab).</div>' : '') +
        F.kids.map(function (k, n) {
          var L = lines(k), sub = sum(L.school) + sum(L.transport), items = open(k);
          var monthly = {}, single = [];
          items.forEach(function (i) { if (i.single || i.extraId) single.push(i); else (monthly[(i.series === 'TRANSPORT' ? 'Bus: ' : '') + i.headName] = monthly[(i.series === 'TRANSPORT' ? 'Bus: ' : '') + i.headName] || []).push(i); });
          return '<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><b style="font-size:17px">' + esc(k.name) + '</b> <span class="muted small">' + esc(k.className + (k.section ? '-' + k.section : '')) + ' · Adm. ' + esc(k.admissionNo) + (k.status === 'upcoming' ? ' · for ' + esc(k.session) : '') + '</span></div><b style="font-size:18px">' + rs(sub) + '</b></div>' +
            (k.error ? '<div class="note bad small">' + esc(k.error) + '</div>' : !items.length ? '<div class="note ok small" style="margin-top:8px">Nothing due for ' + esc(k.session) + '.</div>' :
              ruleNote + Object.keys(monthly).map(function (h) { return '<div style="margin-top:10px"><div class="small" style="font-weight:700;margin-bottom:6px">' + esc(h) + '</div><div class="months">' + monthly[h].map(function (i) { var on = !!k.pick[key(i)]; return '<button data-k="' + n + '|' + esc(key(i)) + '" class="' + (on ? 'on' : '') + '" style="' + (i.overdue && !on ? 'border-color:#e8a9ab;background:#fff5f5' : '') + '">' + esc(i.month) + '<small>' + rs(i.balance) + '</small></button>'; }).join('') + '</div></div>'; }).join('') +
              (single.length ? '<div style="margin-top:10px">' + single.map(function (i) { return '<label class="row small" style="gap:8px;color:var(--ink)"><input type="checkbox" data-k="' + n + '|' + esc(key(i)) + '" style="width:auto"' + (k.pick[key(i)] ? ' checked' : '') + '> ' + esc(i.headName) + ' — ' + rs(i.balance) + '</label>'; }).join('') + '</div>' : '') +
              (k.fine ? '<div class="note small row" style="justify-content:space-between;margin-top:8px"><span>Late fine ' + rs(k.fine) + (k.fineOff ? ' — removed: ' + esc(k.fineOff) : '') + '</span><button class="btn small" data-fine="' + n + '">' + (k.fineOff ? 'Add back' : 'Remove') + '</button></div>' : '') +
              (L.school.length || L.transport.length ? '<div class="grid g2" style="gap:8px;margin-top:10px">' + (L.school.length ? (series.SCHOOL || {}).mode === 'printed' ? '<div class="small muted">School receipt: number given automatically</div>' : '<label>School receipt no.<input data-no="' + n + '|s" value="' + esc(k.sNo) + '" inputmode="numeric"></label>' : '') + (L.transport.length ? (series.TRANSPORT || {}).mode === 'printed' ? '<div class="small muted">Transport receipt: automatic</div>' : '<label>Transport receipt no.<input data-no="' + n + '|t" value="' + esc(k.tNo) + '" inputmode="numeric"></label>' : '') + '</div>' : '')) +
            '</section>';
        }).join('') + '</div>' +
        '<aside class="card grid" style="gap:12px;position:sticky;top:12px;align-self:start"><h2 style="margin:0">Payment</h2>' +
        '<div class="grid g2" style="gap:8px"><label>Receipt date<input type="date" id="fdt" value="' + esc(date) + '"></label><label>Paid on <span class="muted">(if earlier)</span><input type="date" id="fpo" value="' + esc(paidOn) + '"></label></div>' +
        F.kids.filter(function (k) { return sum(lines(k).school) + sum(lines(k).transport) > 0; }).map(function (k) { var L = lines(k); return '<div class="row small" style="justify-content:space-between"><span>' + esc(k.name) + '</span><b>' + rs(sum(L.school) + sum(L.transport)) + '</b></div>'; }).join('') +
        '<div class="row" style="justify-content:space-between;border-top:1px dashed var(--line);padding-top:8px"><span>Total for all</span><b style="font-size:26px">' + rs(T) + '</b></div>' +
        pays.map(function (x, i) { return '<div class="splitrow"><label>Mode<select data-pm="' + i + '">' + ['Cash', 'UPI', 'Card', 'Cheque', 'Bank'].map(function (m) { return '<option' + (x.mode === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label><label>₹<input type="number" data-pa="' + i + '" value="' + esc(x.amount) + '"></label><label>' + (x.mode === 'Cash' ? '&nbsp;' : 'Reference no.') + '<input data-pr="' + i + '" value="' + esc(x.ref) + '"' + (x.mode === 'Cash' ? ' disabled placeholder="—"' : '') + '></label>' + (pays.length > 1 ? '<button class="btn small" data-pd="' + i + '">✕</button>' : '<span></span>') + '</div>'; }).join('') +
        '<button class="btn small" id="fpadd" style="justify-self:start">+ Paid in another way too</button>' +
        (pays.some(function (x) { return x.mode !== 'Cash'; }) && accts.length ? '<label>Money went to<select id="fbank">' + E.opt(accts.map(function (b) { return [b.id, b.name]; }), bank) + '</select></label>' : '') +
        (Math.abs(paid - T) > 0.004 && T > 0 ? '<div class="note bad small">The amounts add up to ' + rs(paid) + '; the total is ' + rs(T) + '.</div>' : '') +
        '<div class="err" id="ferr"></div><button class="btn primary" id="fsave" style="padding:14px"' + (T > 0 ? '' : ' disabled') + '>Save — ' + F.kids.filter(function (k) { return sum(lines(k).school) + sum(lines(k).transport) > 0; }).length + ' receipt(s)</button><div class="muted small">A separate receipt is made for each child. If anything is wrong for one child, nothing is saved.</div></aside></div>';
      wire();
    }
    function wire() {
      $$('[data-k]', v).forEach(function (el) {
        var fn = function () {
          var p = el.getAttribute('data-k').split('|'), k = F.kids[+p[0]], kk = p.slice(1).join('|'), it = open(k).filter(function (i) { return key(i) === kk; })[0], on = !k.pick[kk];
          if (on) k.pick[kk] = true; else delete k.pick[kk];
          if (orderRule() && it && !it.extraId) {
            var mi = MONTHS.indexOf(it.month);
            open(k).forEach(function (i) { if (i.extraId || i.series !== it.series) return; var j = MONTHS.indexOf(i.month), older = j < mi || (j === mi && i.single && !it.single), newer = j > mi || (j === mi && !i.single && it.single); if (on && older) k.pick[key(i)] = true; if (!on && newer) delete k.pick[key(i)]; });
          }
          numbers(); draw();
        };
        if (el.tagName === 'INPUT') el.onchange = fn; else el.onclick = fn;
      });
      $$('[data-fine]', v).forEach(function (b) { b.onclick = function () { var k = F.kids[+b.getAttribute('data-fine')]; if (k.fineOff) { k.fineOff = ''; draw(); return; } E.ask('Remove the late fine — ' + k.name, E.fld('Reason (recorded with your name)', E.inp('r', ''), true), 'Remove').then(function (f) { if (f && f.r) { k.fineOff = f.r; draw(); } }); }; });
      $$('[data-no]', v).forEach(function (el) { el.oninput = function () { var p = el.getAttribute('data-no').split('|'), k = F.kids[+p[0]]; if (p[1] === 's') { k.sNo = el.value; k.sNoTyped = true; } else { k.tNo = el.value; k.tNoTyped = true; } }; });
      $$('[data-pm]', v).forEach(function (el) { el.onchange = function () { pays[+el.getAttribute('data-pm')].mode = el.value; draw(); }; });
      $$('[data-pa]', v).forEach(function (el) { el.onchange = function () { var x = pays[+el.getAttribute('data-pa')]; x.amount = el.value; x.typed = true; draw(); }; });
      $$('[data-pr]', v).forEach(function (el) { el.oninput = function () { pays[+el.getAttribute('data-pr')].ref = el.value; }; });
      $$('[data-pd]', v).forEach(function (el) { el.onclick = function () { pays.splice(+el.getAttribute('data-pd'), 1); draw(); }; });
      $('#fpadd', v).onclick = function () { pays.forEach(function (x) { x.typed = true; }); pays.push({ mode: 'UPI', amount: '', ref: '', typed: true }); draw(); };
      var fb = $('#fbank', v); if (fb) fb.onchange = function () { bank = fb.value; };
      $('#fdt', v).onchange = function () { date = this.value || E.today(); if (paidOn && paidOn > date) paidOn = ''; load(F.anyId); };
      $('#fpo', v).onchange = function () { paidOn = this.value && this.value < date ? this.value : ''; load(F.anyId); };
      $('#fsave', v).onclick = function () { save({}); };
    }
    function save(o) {
      var err = $('#ferr', v), btn = $('#fsave', v); err.textContent = '';
      var kids = [];
      F.kids.forEach(function (k) {
        var L = lines(k); if (!L.school.length && !L.transport.length) return;
        var c = { studentId: k.id, session: k.session };
        if (L.school.length) c.school = { no: k.sNo, lines: L.school.map(function (l) { return { headId: l.headId, months: l.months, amount: l.amount, concession: l.concession }; }) };
        if (L.transport.length) c.transport = { no: k.tNo, lines: L.transport.map(function (l) { return { headId: l.headId, months: l.months, amount: l.amount, concession: l.concession }; }) };
        if (k.fine && k.fineOff) c.fineWaiveReason = k.fineOff;
        kids.push(c);
      });
      var p = { date: date, paidOn: paidOn || undefined, confirmGap: !!o.confirmGap, children: kids, payments: pays.filter(function (x) { return Number(x.amount) > 0; }).map(function (x) { return { mode: x.mode, amount: Number(x.amount), ref: x.ref, bankAccountId: x.mode !== 'Cash' ? bank : '' }; }) };
      E.busy(btn, true, 'Saving…');
      api('receipts.recordFamily', p).then(function (r) {
        E.busy(btn, false);
        if (!r.ok && r.code === 'confirm_gap') { E.confirmBox(r.error, 'Save and continue').then(function (y) { if (y) save({ confirmGap: true }); }); return; }
        if (!r.ok) { err.textContent = r.error; return; }
        var rc = r.data.receipts;
        E.infoBox('Saved — ' + rc.length + ' receipt(s), ' + rs(r.data.total), '<div class="grid" style="gap:6px">' + rc.map(function (x) { return '<div class="note ok small">' + esc(x.name) + ' — ' + (x.series === 'SCHOOL' ? 'School' : 'Transport') + ' receipt no. <b>' + x.no + '</b> — ' + rs(x.amount) + '</div>'; }).join('') + '<button class="btn" id="fprint">Print all receipts</button></div>');
        setTimeout(function () { var pb = document.getElementById('fprint'); if (pb) pb.onclick = function () { Promise.all(rc.map(function (x) { return E.call('receipts.print', { id: x.id }); })).then(E.printReceipts); }; }, 50);
        pays = [{ mode: 'Cash', amount: '', ref: '' }]; F.kids.forEach(function (k) { k.pick = {}; k.fineOff = ''; k.sNoTyped = k.tNoTyped = false; });
        S.boot.series.forEach(function (s) { var used = rc.filter(function (x) { return x.series === s.id; }).map(function (x) { return Number(x.no); }); if (used.length && s.mode !== 'printed') s.nextExpected = Math.max.apply(null, used) + 1; });
        load(F.anyId);
      });
    }
    shell();
  };
})();
