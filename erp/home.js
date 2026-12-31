/* CCDS ERP — interactive home dashboard (29 Dec 2026).
   Students (boys/girls), attendance today (click → Attendance), collection today by head (click → Day book),
   birthdays (students & staff, click → profile), staff attendance, things that need you, class-wise attendance,
   7-day attendance and 14-day collection trends, coming up. Hover any slice or bar for the number. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, VIEWS = E.VIEWS, esc = E.esc, $ = E.$, $$ = E.$$, can = E.can;
  var PAL = ['#B3141B', '#0F8B8D', '#F2B705', '#4F46E5', '#F28C28', '#1E8E4F', '#D4537E', '#1F6FB2', '#7B3FBF', '#8C5A3C'];
  var rs = function (n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); };
  var num = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-IN'); };

  /* ---- tooltip shared by all charts ---- */
  var tip;
  function tipOn(root) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'htip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    $$('[data-tip]', root).forEach(function (el) {
      el.addEventListener('mousemove', function (e) { tip.innerHTML = el.getAttribute('data-tip'); tip.style.display = 'block'; var x = e.clientX + 14, y = e.clientY + 14; if (x + tip.offsetWidth > innerWidth - 8) x = e.clientX - tip.offsetWidth - 14; tip.style.left = x + 'px'; tip.style.top = y + 'px'; });
      el.addEventListener('mouseleave', function () { tip.style.display = 'none'; });
      el.addEventListener('focus', function () { var r = el.getBoundingClientRect(); tip.innerHTML = el.getAttribute('data-tip'); tip.style.display = 'block'; tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = (r.bottom + 6) + 'px'; });
      el.addEventListener('blur', function () { tip.style.display = 'none'; });
    });
  }
  /* ---- donut: parts [{label, value, color}] ---- */
  function donut(parts, center, sub, size) {
    size = size || 168; var r = 64, c = 2 * Math.PI * r, tot = parts.reduce(function (a, p) { return a + p.value; }, 0), off = 0;
    var segs = tot ? parts.filter(function (p) { return p.value > 0; }).map(function (p) {
      var len = p.value / tot * c, pct = Math.round(p.value / tot * 1000) / 10;
      var s = '<circle class="seg" tabindex="0" cx="80" cy="80" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="22" stroke-dasharray="' + Math.max(0, len - 1.5) + ' ' + (c - len + 1.5) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 80 80)" data-tip="<b>' + esc(p.label) + '</b><br>' + esc(p.show || num(p.value)) + ' · ' + pct + '%"></circle>';
      off += len; return s;
    }).join('') : '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="#eee5df" stroke-width="22"></circle>';
    return '<svg class="donut" viewBox="0 0 160 160" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(parts.map(function (p) { return p.label + ' ' + (p.show || num(p.value)); }).join(', ')) + '">' + segs +
      '<text x="80" y="78" text-anchor="middle" class="dc">' + esc(center) + '</text><text x="80" y="98" text-anchor="middle" class="ds">' + esc(sub || '') + '</text></svg>';
  }
  function legend(parts, money) { return '<div class="lgd">' + parts.map(function (p) { return '<div><i style="background:' + p.color + '"></i><span>' + esc(p.label) + '</span><b>' + (money ? rs(p.value) : num(p.value)) + '</b></div>'; }).join('') + '</div>'; }
  /* ---- bars (trend) ---- */
  function bars(list, val, label, color, fmt, h) {
    h = h || 70; var max = Math.max.apply(null, list.map(val).concat([1])), w = 100 / list.length;
    return '<div class="hbars" style="height:' + h + 'px">' + list.map(function (x, i) { var v = val(x); return '<div class="hb" tabindex="0" style="width:' + w + '%" data-tip="<b>' + esc(label(x)) + '</b><br>' + esc(v === null ? 'Not marked' : fmt(v)) + '"><span style="height:' + (v === null ? 2 : Math.max(2, v / max * 100)) + '%;background:' + (v === null ? '#e6dcd5' : color) + '"></span></div>'; }).join('') + '</div>';
  }
  var dshort = function (iso) { var d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); };

  VIEWS.home = function (v) {
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening', st = S.boot.settings, checklist = [];
    if (S.user.superAdmin) {
      if (!st.nextAdmissionNo) checklist.push(['Set the next admission number (3002)', '#/settings']);
      S.boot.series.forEach(function (s) { if (!s.lastNo) checklist.push(['Set the first receipt number of the ' + (s.id === 'SCHOOL' ? 'School' : 'Transport') + ' book at session start', '#/registers']); });
      if (!S.boot.lookups.sections.length) checklist.push(['Add sections (A, B, C …) to classes', '#/masters']);
      if (!S.boot.lookups.transportSlabs.length) checklist.push(['Add transport distance slabs', '#/masters']);
    }
    var quick = [can('fees.collect', 'edit') ? ['#/collect', '+ Collect fee', 'primary'] : null, can('students', 'edit') ? ['#/students', '+ Student', 'dark'] : null, can('attendance', 'edit') ? ['#/attendance', 'Mark attendance', ''] : null, can('messages', 'edit') ? ['#/notices', 'Send a notice', ''] : null].filter(Boolean);
    v.innerHTML = '<section class="hhead"><div><div class="muted small">' + esc(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div><h1>' + greet + ', ' + esc(String(S.user.name).split(/\s+/)[0]) + '.</h1></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' + quick.map(function (q) { return '<a class="btn ' + q[2] + '" href="' + q[0] + '">' + q[1] + '</a>'; }).join('') + '</div></section>' +
      '<div id="attn"></div>' +
      (checklist.length ? '<details class="card ready"><summary><b>Getting the ERP ready</b> <span class="muted small">' + checklist.length + ' to do</span></summary><div class="grid" style="gap:8px;margin-top:10px">' + checklist.map(function (c) { return '<a class="note" style="text-decoration:none;color:inherit;display:flex;justify-content:space-between" href="' + c[1] + '"><span>' + esc(c[0]) + '</span><b>Open →</b></a>'; }).join('') + '</div></details>' : '') +
      '<div class="kpis" id="kp"><div class="card hsk ks"></div><div class="card hsk ks"></div><div class="card hsk ks"></div><div class="card hsk ks"></div></div>' +
      '<div class="hmid" id="hm"></div><div class="hgrid" id="hg"><div class="card hsk"></div><div class="card hsk"></div><div class="card hsk"></div></div>';
    E.call('home.dash', {}).then(function (d) { draw(v, d); }).catch(function (r) { E.fail($('#hg', v), r); });
  };

  function draw(v, d) {
    $('#attn', v).innerHTML = d.attention.length ? '<div class="attn">' + d.attention.map(function (a) { return '<a class="ach ' + a.tone + '" href="' + a.href + '"><span>●</span>' + esc(a.text) + ' →</a>'; }).join('') + '</div>' : '<div class="attn"><span class="ach g"><span>●</span>All clear — nothing waiting for you right now.</span></div>';
    var html = '';
    /* students */
    if (d.students) { var s = d.students, sp = [{ label: 'Girls', value: s.girls, color: PAL[6] }, { label: 'Boys', value: s.boys, color: PAL[7] }].concat(s.other ? [{ label: 'Not recorded', value: s.other, color: '#b9ada8' }] : []);
      html += '<a class="card hcard" href="#/students"><div class="hh"><h2>Students in school</h2><span class="go">Open →</span></div><div class="hbody">' + donut(sp, num(s.total), 'students') + '<div>' + legend(sp) + '<div class="mini">' + s.wings.map(function (w) { return '<span data-tip="<b>' + esc(w.name) + '</b><br>' + num(w.n) + ' students" tabindex="0">' + esc(w.name) + ' <b>' + num(w.n) + '</b></span>'; }).join('') + '</div>' + (s.newThisSession ? '<div class="muted small" style="margin-top:8px">' + num(s.newThisSession) + ' new this session</div>' : '') + '</div></div></a>'; }
    /* attendance */
    var mid = '';
    if (d.attendance) { var a = d.attendance, t = a.totals, ap = [{ label: 'Present', value: t.present - 0, color: PAL[5] }, { label: 'Absent', value: t.absent, color: PAL[0] }, { label: 'On leave', value: t.leave, color: PAL[2] }];
      mid += '<a class="card hcard" href="#/attendance"><div class="hh"><h2>Attendance today</h2><span class="go">Details →</span></div>' + (a.holiday ? '<p class="muted">Holiday / Sunday — no attendance today.</p>' :
        '<div class="hbody">' + donut(ap, t.total ? a.percent + '%' : '—', t.total ? 'present' : 'not marked') + '<div>' + legend(ap) + (t.late ? '<div class="muted small">' + num(t.late) + ' came late</div>' : '') +
        (a.notMarked.length ? '<div class="nm"><b>Not marked (' + a.notMarked.length + '):</b> ' + a.notMarked.slice(0, 10).map(esc).join(', ') + (a.notMarked.length > 10 ? ' …' : '') + '</div>' : '<div class="nm ok">All sections marked ✓</div>') + '</div></div>') +
        '<div class="muted small" style="margin-top:10px">Last 7 school days</div>' + bars(a.trend, function (x) { return x.pct; }, function (x) { return dshort(x.date); }, PAL[1], function (x) { return x + '% present'; }, 54) + '</a>'; }
    /* collection */
    if (d.fees) { var f = d.fees, fp = f.byHead.slice(0, 8).map(function (h, i) { return { label: h.name, value: h.amount, color: PAL[i % PAL.length], show: rs(h.amount) }; });
      if (f.byHead.length > 8) fp.push({ label: 'Others', value: f.byHead.slice(8).reduce(function (x, h) { return x + h.amount; }, 0), color: '#b9ada8', show: '' });
      html += '<a class="card hcard" href="#/daybook"><div class="hh"><h2>Collection today — by fee head</h2><span class="go">Day book →</span></div><div class="hbody">' + donut(fp, rs(f.total), f.receipts + ' receipts') + '<div>' + (fp.length ? legend(fp, true) : '<p class="muted small">No collection yet today.</p>') +
        '<div class="mini">' + f.byMode.map(function (m) { return '<span>' + esc(m.name) + ' <b>' + rs(m.amount) + '</b></span>'; }).join('') + '</div>' + (f.verified ? '<span class="pill g">Day book verified</span>' : '') + '</div></div>' +
        '<div class="row" style="justify-content:space-between;margin-top:10px"><span class="muted small">Last 14 days</span><span class="small">This month <b>' + rs(f.month) + '</b></span></div>' + bars(f.trend, function (x) { return x.amount; }, function (x) { return dshort(x.date); }, PAL[3], rs, 54) + '</a>'; }
    /* student birthdays */
    var bs = d.birthdays.students, bf = d.birthdays.staff;
    html += '<div class="card hcard"><div class="hh"><h2>🎂 Birthdays today — students</h2><a class="go" href="#/birthdays">Wishes →</a></div>' + (bs.length ? '<div class="blist">' + bs.map(function (b, i) { return '<a href="#/student?id=' + encodeURIComponent(b.id) + '"><span class="av" style="background:' + PAL[(i + 3) % PAL.length] + '">' + esc(ini(b.name)) + '</span><span><b>' + esc(b.name) + '</b><small>' + esc(b.className || '') + (b.age ? ' · turns ' + b.age : '') + '</small></span></a>'; }).join('') + '</div>' : '<p class="muted small">No student birthday today.' + (d.birthdays.comingWeek ? ' ' + d.birthdays.comingWeek + ' in the coming week.' : '') + '</p>') + '</div>';
    /* staff attendance */
    if (d.staff) { var c = d.staff.counts, sp2 = [{ label: 'Present', value: c.present, color: PAL[5] }, { label: 'Late', value: c.late, color: PAL[4] }, { label: 'Half day', value: c.half, color: PAL[2] }, { label: 'On leave', value: c.leave, color: PAL[3] }, { label: 'Absent', value: c.absent, color: PAL[0] }, { label: 'Not marked', value: c.notMarked, color: '#cfc4bf' }];
      var tot = d.staff.total || 1;
      html += '<a class="card hcard" href="#/staff"><div class="hh"><h2>Staff attendance today</h2><span class="go">Open →</span></div><div class="big2">' + num(c.present + c.late + c.half) + ' <span class="muted small">of ' + num(d.staff.total) + ' in school</span></div>' +
        '<div class="stack">' + sp2.filter(function (p) { return p.value; }).map(function (p) { return '<span tabindex="0" style="width:' + (p.value / tot * 100) + '%;background:' + p.color + '" data-tip="<b>' + p.label + '</b><br>' + p.value + '"></span>'; }).join('') + '</div>' + legend(sp2.filter(function (p) { return p.value; })) +
        (d.staff.away.length ? '<div class="nm"><b>Away:</b> ' + d.staff.away.map(function (x) { return esc(x.name) + ' <span class="muted">(' + esc(x.why) + ')</span>'; }).join(', ') + '</div>' : '') + '</a>'; }
    /* staff birthdays */
    html += '<div class="card hcard"><div class="hh"><h2>🎉 Birthdays today — staff</h2></div>' + (bf.length ? '<div class="blist">' + bf.map(function (b, i) { return '<a href="#/staff" data-staff="' + esc(b.id) + '"><span class="av" style="background:' + PAL[(i + 6) % PAL.length] + '">' + esc(ini(b.name)) + '</span><span><b>' + esc(b.name) + '</b><small>' + esc(b.designation || '') + '</small></span></a>'; }).join('') + '</div>' : '<p class="muted small">No staff birthday today.</p>') + '</div>';
    /* class-wise attendance */
    if (d.attendance && d.attendance.sections.length) html += '<a class="card hcard wide" href="#/attendance"><div class="hh"><h2>Class-wise attendance today</h2><span class="go">Details →</span></div><div class="heat">' + d.attendance.sections.map(function (x) { var col = x.pct >= 95 ? '#1E8E4F' : x.pct >= 90 ? '#5BAE6A' : x.pct >= 80 ? '#F2B705' : '#B3141B'; return '<span tabindex="0" style="background:' + col + '1f;border-color:' + col + ';color:' + col + '" data-tip="<b>' + esc(x.name) + '</b><br>' + x.pct + '% present · ' + x.absent + ' absent"><b>' + esc(String(x.name).replace('STD. ', '')) + '</b>' + x.pct + '%</span>'; }).join('') + '</div><div class="muted small">Green 95%+ · light green 90%+ · yellow 80%+ · red below 80%</div></a>';
    /* coming up */
    var TC = { Holiday: '#B3141B', Exam: '#1E8E4F', PTM: '#7B3FBF', Event: '#1F6FB2' };
    html += '<a class="card hcard" href="#/calendar"><div class="hh"><h2>Coming up</h2><span class="go">Calendar →</span></div>' + (d.coming.length ? '<div class="clist">' + d.coming.map(function (e) { var c2 = TC[e.type] || '#666', dt = new Date(e.from + 'T00:00:00'); return '<div><span class="cd" style="background:' + c2 + '1a;color:' + c2 + '"><b>' + dt.getDate() + '</b>' + dt.toLocaleDateString('en-IN', { month: 'short' }) + '</span><span><b>' + esc(e.title) + '</b><small>' + esc(e.type) + (e.to && e.to !== e.from ? ' · till ' + E.d(e.to) : '') + '</small></span></div>'; }).join('') + '</div>' : '<p class="muted small">Nothing on the calendar yet. It fills from the website calendar.</p>') + '</a>';
    /* receipt books */
    if (S.boot.series.length && can('fees.registers')) html += '<a class="card hcard" href="#/registers"><div class="hh"><h2>Receipt books</h2><span class="go">Registers →</span></div>' + S.boot.series.map(function (s) { return '<div class="rb"><span><b>' + (s.id === 'SCHOOL' ? 'School' : 'Transport') + '</b><small>' + (s.mode === 'printed' ? 'Printed' : 'Handwritten') + '</small></span><span>Next <b>' + s.nextExpected + '</b>' + (s.gaps.length ? '<small style="color:var(--red)">' + s.gaps.length + ' missing</small>' : '<small>no gaps</small>') + '</span></div>'; }).join('') + '</a>';
    $('#kp', v).innerHTML = kpis(d);
    var fc = d.fees ? '<div class="card hcard fchart"><div class="hh"><div><h2>Fee collection</h2><div class="muted small">Received and still due, month by month</div></div><div class="seg" role="group" aria-label="How many months">' +
      [3, 6, 12].map(function (n) { return '<button type="button" data-n="' + n + '"' + (n === (S.feeN || 6) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + (n === 12 ? 'Year' : n + ' months') + '</button>'; }).join('') + '</div></div>' +
      '<div class="flg"><span><i class="c1"></i>Received</span><span><i class="c2"></i>Still due</span></div><div class="fbars" id="fb"><div class="hsk" style="min-height:170px;border-radius:12px"></div></div></div>' : '';
    $('#hm', v).innerHTML = fc + mid; $('#hm', v).className = 'hmid' + (fc && mid ? '' : ' one');
    $('#hg', v).innerHTML = html; tipOn(v);
    if (d.fees) { feeChart(v, S.feeN || 6); $$('.seg button', v).forEach(function (b) { b.onclick = function () { S.feeN = Number(b.getAttribute('data-n')); $$('.seg button', v).forEach(function (x) { var on = x === b; x.className = on ? 'on' : ''; x.setAttribute('aria-pressed', on); }); feeChart(v, S.feeN); }; }); }
    $$('[data-staff]', v).forEach(function (a) { a.onclick = function () { S.sfTab = 'file'; S.openStaff = a.getAttribute('data-staff'); }; });
  }
  /* ---- headline tiles ---- */
  function spark(vals, color) {
    var v = vals.filter(function (x) { return x !== null && x !== undefined; }); if (v.length < 2) return '';
    var mx = Math.max.apply(null, v), mn = Math.min.apply(null, v), r = mx - mn || 1;
    return '<svg class="spk" viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' +
      v.map(function (x, i) { return Math.round(i * 200 / (v.length - 1)) + ',' + Math.round(30 - (x - mn) / r * 26); }).join(' ') + '"/></svg>';
  }
  function kpis(d) {
    var t = [], up = function (a, b) { if (!b) return ''; var p = Math.round((a - b) / b * 100); return (p >= 0 ? '+' : '') + p + '% vs yesterday'; };
    if (d.fees) { var tr = d.fees.trend, y = tr.length > 1 ? tr[tr.length - 2].amount : 0;
      t.push('<a class="card k hero" href="#/daybook"><div class="kr"><span class="ki">₹</span>' + (up(d.fees.total, y) ? '<span class="kt">' + up(d.fees.total, y) + '</span>' : '') + '</div><div class="kval">' + rs(d.fees.total) + '</div><div class="klab">Collected today · ' + num(d.fees.receipts) + ' receipts</div>' + spark(tr.map(function (x) { return x.amount; }), '#FFD200') + '</a>'); }
    if (d.students) t.push('<a class="card k" href="#/students"><div class="kr"><span class="ki">' + E.icon(E.IC.users) + '</span>' + (d.students.newThisSession ? '<span class="kt">+' + num(d.students.newThisSession) + ' new</span>' : '') + '</div><div class="kval">' + num(d.students.total) + '</div><div class="klab">Students in school</div>' +
      '<div class="kw">' + d.students.wings.map(function (w) { return '<span style="flex:' + Math.max(1, w.n) + '" data-tip="<b>' + esc(w.name) + '</b><br>' + num(w.n) + ' students"></span>'; }).join('') + '</div></a>');
    if (d.attendance) { var a = d.attendance;
      t.push('<a class="card k" href="#/attendance"><div class="kr"><span class="ki">✓</span>' + (a.totals.total ? '<span class="kt' + (a.percent < 85 ? ' r' : '') + '">' + a.percent + '%</span>' : '') + '</div><div class="kval">' + (a.holiday ? 'Holiday' : a.totals.total ? num(a.totals.present) + ' <small>present</small>' : '—') + '</div><div class="klab">Attendance today' + (a.notMarked.length && !a.holiday ? ' · ' + a.notMarked.length + ' not marked' : '') + '</div>' + spark(a.trend.map(function (x) { return x.pct; }), '#1f8a4c') + '</a>'); }
    if (d.fees) t.push('<a class="card k" href="#/dues"><div class="kr"><span class="ki">' + E.icon(E.IC.cal) + '</span><span class="kt r" id="kdue" hidden></span></div><div class="kval">' + short(d.fees.month) + '</div><div class="klab">Collected this month</div>' + spark(monthRun(d.fees.trend), '#1d1616') + '</a>');
    else if (d.staff) { var c = d.staff.counts; t.push('<a class="card k" href="#/staff"><div class="kr"><span class="ki">' + E.icon(E.IC.users) + '</span></div><div class="kval">' + num(c.present + c.late + c.half) + ' <small>of ' + num(d.staff.total) + '</small></div><div class="klab">Staff in school today</div></a>'); }
    return t.join('');
  }
  function monthRun(tr) { var mon = String((tr[tr.length - 1] || {}).date || '').slice(0, 7), s = 0; return tr.filter(function (x) { return String(x.date).slice(0, 7) === mon; }).map(function (x) { s += x.amount; return s; }); }
  function short(n) { n = Number(n) || 0; return n >= 1e7 ? '₹' + (Math.round(n / 1e5) / 100) + ' Cr' : n >= 1e5 ? '₹' + (Math.round(n / 1e3) / 100) + ' L' : rs(n); }
  /* ---- fee collection chart (loads after the page) ---- */
  function feeChart(v, n) {
    E.call('home.feeChart', { n: n }).then(function (r) {
      var box = $('#fb', v); if (!box) return;
      var mx = Math.max.apply(null, r.months.map(function (m) { return m.collected + m.due; }).concat([1])), cur = (r.months[r.months.length - 1] || {}).month;
      box.innerHTML = r.months.map(function (m) {
        var lab = new Date(m.month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short' }) + (n === 12 ? '' : '');
        return '<div class="fc" tabindex="0" data-tip="<b>' + esc(new Date(m.month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })) + '</b><br>Received ' + rs(m.collected) + '<br>Still due ' + rs(m.due) + '">' +
          '<div class="fs"><i class="d" style="height:' + (m.due / mx * 100) + '%"></i><i class="p' + (m.month === cur ? ' now' : '') + '" style="height:' + (m.collected / mx * 100) + '%"></i></div><small' + (m.month === cur ? ' class="now"' : '') + '>' + esc(lab) + '</small></div>';
      }).join('');
      tipOn(box);
      var kd = $('#kdue', v); if (kd && r.dueTillNow > 0) { kd.textContent = short(r.dueTillNow) + ' due'; kd.hidden = false; }
    }).catch(function () { var box = $('#fb', v); if (box) box.innerHTML = '<p class="muted small">Could not load the chart just now.</p>'; });
  }
  function ini(n) { return String(n || '?').split(/\s+/).map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
})();
