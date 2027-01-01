/* CCDS ERP — Notices & messages, automatic alerts, message log. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS;
  var GROUPS = [['all', 'All parents'], ['pre', 'Nursery – UKG'], ['i_v', 'STD. I – V'], ['vi_viii', 'STD. VI – VIII'], ['ix_xii', 'STD. IX – XII'], ['classes', 'Chosen classes'], ['defaulters', 'Fee defaulters'], ['bus', 'Bus students'], ['house', 'A house'], ['students', 'Pick students (adm. nos.)']];
  var CH = [['app', 'App (free, at once)'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['email', 'Email'], ['website', 'Website news'], ['print', 'Print']];
  function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function letter(n) {
    var sch = E.schoolOf();
    return E.letterhead(sch, { udise: false }) + '<div style="display:flex;justify-content:space-between;margin:14px 0 6px;font-weight:700"><span>' + esc(n.no || '') + '</span><span>Date: ' + E.d(n.date) + '</span></div><div class="band" style="font-size:14px">NOTICE</div><h2 style="text-align:center;font-size:16px">' + esc(n.title) + '</h2><p>' + esc(n.addressedTo) + '</p>' +
      '<div style="font-size:14px;line-height:1.7">' + md(n.body) + '</div>' + (n.bodyHi ? '<hr><div style="font-size:14px;line-height:1.7">' + md(n.bodyHi) + '</div>' : '') + '<div class="sig"><span></span><div>' + esc(n.signedBy) + '</div></div>';
  }
  E.noticeLetter = letter;
  VIEWS.notices = function (v) {
    var tab = S.ntTab || 'new';
    v.innerHTML = E.page('Communication', 'Notices & messages') + E.tabs([['new', 'Send a notice'], ['sent', 'Sent notices'], ['log', 'Message log'], ['tpl', 'Templates']], tab) + '<div id="nb"></div>';
    E.onTabs(v, function (t) { S.ntTab = t; VIEWS.notices(v); });
    var b = $('#nb', v);
    if (tab === 'new') compose(b, S.ntDraft || {});
    if (tab === 'sent') sent(b);
    if (tab === 'log') E.call('notices.log', {}).then(function (l) { b.innerHTML = '<section class="card">' + E.table(['When', 'Kind', 'To', 'Ways', 'Message', 'Status'], l.map(function (m) { return [E.dt(m.at), esc(m.kind === 'alert' ? 'Alert: ' + m.key : 'Notice'), esc(m.student || m.mobile || ''), esc(m.channels), '<span class="small">' + esc(String(m.text).slice(0, 120)) + '</span>', E.pill(m.status, m.status === 'queued' ? 'y' : 'g')]; })) + '</section>'; });
    if (tab === 'tpl') E.call('notices.templates', {}).then(function (l) { b.innerHTML = '<section class="card"><div class="row" style="justify-content:flex-end"><button class="btn" id="nt">+ Template</button></div>' + E.table(['Name', 'Kind', 'Title', ''], l.map(function (t) { return [esc(t.name), esc(t.kind), esc(t.title), '<button class="btn small" data-use="' + t.id + '">Use</button>']; })) + '</section>';
      $('#nt', b).onclick = function () { E.ask('New template', E.fld('Name', E.inp('name')) + E.fld('Title', E.inp('title')) + E.fld('Text', '<textarea name="body" rows="5"></textarea>', true)).then(function (f) { if (f) E.call('notices.saveTemplate', f, null, 'Saved').then(function () { VIEWS.notices(v); }); }); };
      $$('[data-use]', b).forEach(function (x) { x.onclick = function () { var t = l.filter(function (y) { return y.id === x.getAttribute('data-use'); })[0]; S.ntDraft = { title: t.title, body: t.body, kind: t.kind }; S.ntTab = 'new'; VIEWS.notices(v); }; });
    });
  };
  function compose(b, n) {
    n.audience = n.audience || { who: 'parents', group: 'all' }; n.channels = n.channels || ['app']; n.kind = n.kind || 'letter';
    /* Approved design "Send notice": the notice on the left, "How to send" channel cards and "When" on the right. */
    var CHD = { app: ['📱', 'Parent &amp; teacher app', 'Push alert + saved in Notices with the full notice (free)'], whatsapp: ['🟢', 'WhatsApp', 'From the school WhatsApp number — the notice as a photo / PDF with a short line'], sms: ['✉️', 'SMS', 'For phones without the app — short text only'], email: ['📧', 'Email', 'Full notice + PDF to parent email'], website: ['🌐', 'Website', 'News page + scrolling line on ccdskhagaul.com'], print: ['🖨️', 'Print', 'A4 for the notice board'] };
    b.innerHTML = '<div class="split" style="grid-template-columns:1.15fr 1fr;align-items:start"><div class="grid" style="gap:12px"><section class="card grid" style="gap:10px"><div class="muted small">What are you sending?</div>' +
      '<div class="seg" id="nk">' + [['letter', 'Letterhead notice'], ['short', 'Short message'], ['upload', 'Upload photo / PDF']].map(function (k) { return '<button data-k="' + k[0] + '" class="' + (n.kind === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      '<div class="grid" style="grid-template-columns:2fr 1fr;gap:8px">' + E.fld('Title (for app & list)', '<input id="t" value="' + esc(n.title || '') + '">') + E.fld('Date', '<input type="date" id="dt" value="' + esc(n.date || E.today()) + '">') + '</div>' +
      (n.kind === 'letter' ? E.fld('Addressed to', '<input id="to" value="' + esc(n.addressedTo || 'Dear Parents and Students,') + '">') : '') +
      (n.kind === 'upload' ? E.fld('Notice photo or PDF', '<input type="file" id="f" accept="image/*,application/pdf">') : '') +
      (n.kind !== 'upload' ? E.fld(n.kind === 'letter' ? 'Points — **bold**; Enter for the next point' : 'Message', '<textarea id="bd" rows="7">' + esc(n.body || '') + '</textarea>') : '') +
      (n.kind === 'letter' ? '<div class="grid g2" style="gap:8px">' + E.fld('Signed by', '<input id="sg" value="' + esc(n.signedBy || 'PRINCIPAL') + '">') + '<details><summary class="small">Hindi version (optional)</summary><textarea id="hi" rows="4">' + esc(n.bodyHi || '') + '</textarea></details></div>' : '<textarea id="hi" hidden>' + esc(n.bodyHi || '') + '</textarea>') +
      '</section><section class="card grid" style="gap:10px"><div class="muted small">Send to</div><div class="seg" id="whos">' + [['everyone', 'Everyone'], ['parents', 'Parents'], ['staff', 'Staff']].map(function (w) { return '<button data-w="' + w[0] + '" class="' + (n.audience.who === w[0] ? 'on' : '') + '">' + w[1] + '</button>'; }).join('') + '</div><select id="who" hidden>' + E.opt([['parents', 'Parents'], ['staff', 'Staff'], ['everyone', 'Everyone']], n.audience.who) + '</select>' +
      '<div class="row" style="gap:6px" id="grps">' + GROUPS.map(function (g) { return '<button class="chipb' + (n.audience.group === g[0] ? ' on' : '') + '" data-g="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '</div><select id="grp" hidden>' + E.opt(GROUPS, n.audience.group) + '</select><div id="aux"></div><div class="muted small" id="aud"></div></section>' +
      '<section class="card" id="pvw"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Preview</h2><span class="muted small">what parents see</span></div><div id="pv" class="npv"></div></section></div>' +
      '<div class="grid" style="gap:12px"><section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">How to send</h2><span class="muted small">tick any number</span></div><div id="chs" class="grid" style="gap:8px;margin-top:10px">' + CH.map(function (c) { var dd = CHD[c[0]]; return '<label class="chc' + (n.channels.indexOf(c[0]) >= 0 ? ' on' : '') + '"><input type="checkbox" value="' + c[0] + '"' + (n.channels.indexOf(c[0]) >= 0 ? ' checked' : '') + '><span><b>' + dd[0] + ' ' + dd[1] + '</b><small>' + dd[2] + '</small>' + (c[0] === 'sms' ? '<span id="smsbox"' + (n.channels.indexOf('sms') >= 0 ? '' : ' hidden') + '><input id="sms" maxlength="160" placeholder="SMS text (160 letters, DLT template)" value="' + esc(n.smsText || '') + '"><small id="smsn"></small></span>' : '') + '</span></label>'; }).join('') + '</div></section>' +
      '<section class="card grid" style="gap:10px"><div class="muted small">When</div><div class="seg" id="whn"><button data-n="now" class="on">Send now</button><button data-n="later">Schedule</button></div><input type="datetime-local" id="when" hidden>' +
      '<p class="note small">App messages go at once. WhatsApp, SMS, email and website wait in the Outbox until the providers are connected (Setup ▸ SMS &amp; WhatsApp).</p><div class="row" style="justify-content:flex-end"><button class="btn" id="sd">Save draft</button><button class="btn primary" id="go">Send</button></div></section></div></div>';
    $$('#whos [data-w]', b).forEach(function (x) { x.onclick = function () { $$('#whos button', b).forEach(function (y) { y.classList.remove('on'); }); x.classList.add('on'); $('#who', b).value = x.getAttribute('data-w'); $('#grps', b).hidden = x.getAttribute('data-w') === 'staff'; preview(); }; });
    $$('#grps [data-g]', b).forEach(function (x) { x.onclick = function () { $$('#grps .chipb', b).forEach(function (y) { y.classList.remove('on'); }); x.classList.add('on'); $('#grp', b).value = x.getAttribute('data-g'); aux(); }; });
    $$('#chs input', b).forEach(function (x) { x.addEventListener('change', function () { x.closest('label').classList.toggle('on', x.checked); }); });
    $$('#whn [data-n]', b).forEach(function (x) { x.onclick = function () { $$('#whn button', b).forEach(function (y) { y.classList.remove('on'); }); x.classList.add('on'); $('#when', b).hidden = x.getAttribute('data-n') === 'now'; if ($('#when', b).hidden) $('#when', b).value = ''; }; });
    $('#grps', b).hidden = n.audience.who === 'staff';
    $$('#nk [data-k]', b).forEach(function (x) { x.onclick = function () { S.ntDraft = collect(); S.ntDraft.kind = x.getAttribute('data-k'); compose(b, S.ntDraft); }; });
    function aux() {
      var g = $('#grp', b).value, el = $('#aux', b);
      if (g === 'classes') el.innerHTML = E.fld('Classes (Ctrl-click)', '<select id="cls" multiple size="4">' + E.opt(E.classOpts(), '') + '</select>');
      else if (g === 'house') el.innerHTML = E.fld('House', '<select id="hs">' + E.opt(E.L().houses.map(function (h) { return [h.id, h.name]; }), n.audience.houseId) + '</select>');
      else if (g === 'students') el.innerHTML = E.fld('Admission nos. (comma)', '<input id="adm" value="' + esc((n.audience.admissionNos || []).join(', ')) + '">');
      else el.innerHTML = '';
      $$('#aux select,#aux input', b).forEach(function (i) { i.onchange = preview; });
      preview();
    }
    function collect() {
      var g = $('#grp', b).value, aud = { who: $('#who', b).value, group: g };
      if ($('#cls', b)) aud.classIds = Array.prototype.slice.call($('#cls', b).selectedOptions).map(function (o) { return o.value; });
      if ($('#hs', b)) aud.houseId = $('#hs', b).value;
      if ($('#adm', b)) aud.admissionNos = $('#adm', b).value.split(/[,\s]+/).filter(String);
      return { id: n.id, kind: n.kind, title: $('#t', b).value, body: $('#bd', b) ? $('#bd', b).value : '', bodyHi: $('#hi', b).value, date: $('#dt', b) ? $('#dt', b).value : E.today(), addressedTo: $('#to', b) ? $('#to', b).value : '', signedBy: $('#sg', b) ? $('#sg', b).value : 'PRINCIPAL', audience: aud, channels: $$('#chs input:checked', b).map(function (i) { return i.value; }), smsText: $('#sms', b).value, scheduleAt: $('#when', b).value ? new Date($('#when', b).value).toISOString() : '', fileId: n.fileId };
    }
    var pt;
    function preview() {
      var c = collect();
      $('#pv', b).innerHTML = c.kind === 'letter' ? '<div class="lpv">' + letter(c) + '</div>' : '<div class="chat"><div class="them"><b>' + esc(c.title) + '</b><br>' + md(c.body) + '</div></div>';
      $('#smsbox', b).hidden = c.channels.indexOf('sms') < 0; $('#smsn', b).textContent = (c.smsText || '').length + ' / 160';
      clearTimeout(pt); pt = setTimeout(function () { E.api('notices.audience', { audience: c.audience }).then(function (r) { if (r.ok) { $('#go', b).textContent = 'Send to ' + (r.data.families || r.data.staff || 0) + (r.data.families ? ' families' : ' staff'); } if (r.ok) $('#aud', b).textContent = 'Reaches ' + r.data.families + ' families (' + r.data.students + ' children, siblings counted once) · ' + r.data.withMobile + ' with a mobile' + (r.data.staff ? ' · ' + r.data.staff + ' staff' : ''); }); }, 300);
    }
    $('#grp', b).onchange = aux; $('#who', b).onchange = preview;
    $$('input,textarea,select', b).forEach(function (i) { if (!i.onchange) i.addEventListener('input', preview); });
    aux();
    var f = $('#f', b); if (f) f.onchange = function () { E.readFile(f.files[0], 1600, 0.85).then(function (x) { n.file = x; E.toast('File ready'); }); };
    function save(send, btn) {
      var c = collect(); c.send = send;
      if (n.kind === 'upload' && n.file && !n.fileId) c.upload = n.file;
      E.call('notices.save', c, btn, send ? 'Notice sent' : 'Draft saved').then(function (r) {
        S.ntDraft = null;
        if (send && c.channels.indexOf('print') >= 0 && r.kind === 'letter') E.printDoc(r.title, letter(r));
        if (send) { S.ntTab = 'sent'; E.route(); } else { n.id = r.id; }
      });
    }
    $('#sd', b).onclick = function () { save(false, this); };
    $('#go', b).onclick = function () { save(true, this); };
  }
  function sent(b) {
    E.call('notices.list', {}).then(function (l) {
      b.innerHTML = '<section class="card">' + E.table(['Date', 'No.', 'Title', 'Families', 'App opened', 'Status', ''], l.map(function (n) {
        return [E.d(n.date || String(n.at).slice(0, 10)), esc(n.no), '<b>' + esc(n.title) + '</b>' + (n.edited ? ' ' + E.pill('updated', 'y') : '') + (n.website === 'waiting' ? ' ' + E.pill('website: waiting for OK', 'y') : n.website === 'live' ? ' ' + E.pill('on website', 'g') : ''), (n.counts || {}).families || '', n.reads.read + ' / ' + n.reads.to, E.pill(n.status, n.status === 'sent' ? 'g' : n.status === 'scheduled' ? 'b' : n.status === 'withdrawn' ? 'r' : ''),
          '<button class="btn small" data-rep="' + n.id + '">Report</button>' + (n.website === 'waiting' && (S.user.superAdmin || S.user.kind === 'ad') ? ' <button class="btn small" data-ok="' + n.id + '">OK for website</button>' : '') + (n.status === 'sent' ? ' <button class="btn small" data-wd="' + n.id + '">Withdraw</button>' : '') + (n.status === 'draft' ? ' <button class="btn small" data-ed="' + n.id + '">Open</button>' : '') + (n.kind === 'letter' ? ' <button class="btn small" data-pr="' + n.id + '">Print</button>' : '')];
      })) + '</section>';
      var byId = function (id) { return l.filter(function (x) { return x.id === id; })[0]; };
      $$('[data-pr]', b).forEach(function (x) { x.onclick = function () { var n = byId(x.getAttribute('data-pr')); E.printDoc(n.title, letter(n)); }; });
      $$('[data-ok]', b).forEach(function (x) { x.onclick = function () { E.call('notices.approveWeb', { id: x.getAttribute('data-ok') }, x, 'Now on the website').then(function () { sent(b); }); }; });
      $$('[data-wd]', b).forEach(function (x) { x.onclick = function () { E.confirmBox('Withdraw this notice from the apps and website?', 'Withdraw').then(function (y) { if (y) E.call('notices.withdraw', { id: x.getAttribute('data-wd') }, null, 'Withdrawn').then(function () { sent(b); }); }); }; });
      $$('[data-ed]', b).forEach(function (x) { x.onclick = function () { S.ntDraft = byId(x.getAttribute('data-ed')); S.ntTab = 'new'; E.route(); }; });
      $$('[data-rep]', b).forEach(function (x) { x.onclick = function () { E.call('notices.report', { id: x.getAttribute('data-rep') }).then(function (r) {
        var ch = function (n, c) { return '<div class="tile"><div class="muted small">' + n + '</div><b>' + c.sent + ' / ' + c.total + '</b><div class="muted small">' + c.waiting + ' waiting · ' + c.failed + ' failed</div></div>'; };
        E.modal('Delivery — ' + r.notice.title, '<div class="tiles"><div class="tile"><div class="muted small">App</div><b>' + r.app.opened + ' / ' + r.app.delivered + '</b><div class="muted small">opened</div></div>' + ch('WhatsApp', r.whatsapp) + ch('SMS', r.sms) + ch('Email', r.email) + '</div><h2>Families not reached (' + r.notReached.length + ') — call list</h2>' + E.table(['Children', 'Mobile', ''], r.notReached.map(function (f) { return [esc(f.names.join(', ')), esc(f.mobile), f.mobile ? '<a class="btn small" href="tel:' + esc(f.mobile) + '">Call</a>' : '']; })), [], true);
      }); }; });
    });
  }
  VIEWS.alerts = function (v) {
    E.call('alerts.list', {}).then(function (d) {
      /* Approved design "Automatic alerts": grouped list, on/off switches per channel, message shown with an Edit link. */
      var GRP = [['Attendance', ['absent', 'late', 'childTaken']], ['Fees', ['feeReceived', 'feeDue', 'payFailed']], ['Exams', ['examRoutine', 'reportCard', 'examTomorrow', 'testPublished']], ['Homework &amp; requests', ['homework', 'requestReply', 'behaviour']], ['Birthdays', ['birthday']], ['Admissions', ['admissionForm']], ['Staff', ['leaveApproved', 'salaryCredited', 'substitution']], ['Campus', ['libraryOverdue', 'visitorArrived', 'transportPapers']]];
      var by = {}; d.alerts.forEach(function (a) { by[a.key] = a; }); var used = {};
      var sent = d.alerts.reduce(function (x, a) { return x + (Number(a.thisMonth) || 0); }, 0);
      var row = function (a) { used[a.key] = 1; var t = function (k) { if (k !== 'app' && String(a.paid || '').indexOf(k.charAt(0)) < 0) return '<td style="text-align:center" class="muted small" title="App only">–</td>'; return '<td style="text-align:center"><label class="sw"><input type="checkbox" data-k="' + a.key + '" data-c="' + k + '"' + (a[k] ? ' checked' : '') + '><i></i></label></td>'; };
        return '<tr><td><b>' + esc(a.name) + '</b><div class="muted small">' + esc(a.when) + '</div></td><td class="small"><span data-show="' + a.key + '">' + esc(a.text) + '</span><textarea data-t="' + a.key + '" rows="2" hidden style="font-size:13px">' + esc(a.text) + '</textarea></td>' + t('app') + t('whatsapp') + t('sms') + '<td class="small muted" style="text-align:center">' + a.thisMonth + '</td><td><a href="#" data-ed="' + a.key + '" class="small">Edit</a></td></tr>'; };
      var body = GRP.map(function (g) { var l = g[1].filter(function (k) { return by[k]; }); return l.length ? '<tr class="grp"><td colspan="7">' + g[0].toUpperCase() + '</td></tr>' + l.map(function (k) { return row(by[k]); }).join('') : ''; }).join('');
      var rest = d.alerts.filter(function (a) { return !used[a.key]; }); if (rest.length) body += '<tr class="grp"><td colspan="7">OTHER</td></tr>' + rest.map(row).join('');
      v.innerHTML = E.page('Communication', 'Automatic alerts — SMS, WhatsApp & app', (S.user.superAdmin ? '<a class="btn" href="#/messaging">WhatsApp &amp; SMS set-up</a>' : '') + '<button class="btn" id="mlg">Message log</button>', 'Sent by the ERP itself — switch on where you want them. All alerts start OFF. App alerts are free. SMS goes only to parents who do not use the app; WhatsApp only to parents who said Yes. The text you edit here is for the app — WhatsApp and SMS use their own approved wording.') +
        '<div class="tiles"><div class="tile ' + (d.providers.sms ? 'g' : 'r') + '"><span class="muted">SMS (DLT)</span><b>' + (d.providers.sms ? 'Connected' : 'Not yet') + '</b></div><div class="tile ' + (d.providers.whatsapp ? 'g' : 'r') + '"><span class="muted">WhatsApp provider</span><b>' + (d.providers.whatsapp ? 'Connected' : 'Not yet') + '</b></div><div class="tile"><span class="muted">Sent this month</span><b>' + sent + '</b></div><div class="tile ' + (d.waiting ? 'y' : '') + '"><span class="muted">Waiting in the Outbox</span><b>' + d.waiting + '</b></div></div>' +
        '<section class="card"><div class="tablebox"><table class="sheet alr"><thead><tr><th>When</th><th>Message (words in { } are filled in)</th><th>App</th><th>WhatsApp</th><th>SMS</th><th>This month</th><th></th></tr></thead><tbody>' + body + '</tbody></table></div></section>';
      $$('[data-c]', v).forEach(function (i) { i.onchange = function () { var o = { key: i.getAttribute('data-k') }; o[i.getAttribute('data-c')] = i.checked; E.call('alerts.save', o, null, 'Saved'); }; });
      $('#mlg', v).onclick = function () { S.ntTab = 'log'; location.hash = '#/notices'; };
      /* Monthly limit for paid messages: beyond it, messages are held until released. */
      var lim = document.createElement('section'); lim.className = 'card'; lim.style.marginTop = '12px'; v.appendChild(lim);
      var drawLim = function () { E.call('messages.limits', {}).then(function (m) {
        var one = function (k, name) { var x = m[k]; return '<div><b>' + name + '</b><div class="small muted">' + x.used + (x.cap ? ' of ' + x.cap : '') + ' this month' + (x.held ? ' · <b style="color:var(--red-d)">' + x.held + ' held</b>' : '') + '</div>' + (S.user.superAdmin ? '<div class="row" style="gap:6px;margin-top:6px"><input data-cap="' + k + '" value="' + (x.cap || '') + '" placeholder="No limit" inputmode="numeric" style="max-width:110px"><button class="btn small" data-cs="' + k + '">Save limit</button>' + (x.held ? '<button class="btn small primary" data-rl="' + k + '">Send the held ones</button>' : '') + '</div>' : '') + '</div>'; };
        lim.innerHTML = '<h2>Monthly limit (SMS and WhatsApp cost money per message)</h2><p class="small muted">When the limit is reached, further messages wait as "held" and the Principal / VP get a note in the app. App messages are free and never limited.</p><div class="grid g2" style="gap:12px">' + one('sms', 'SMS') + one('whatsapp', 'WhatsApp') + '</div>';
        $$('[data-cs]', lim).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-cs'), o = {}; o[k] = $('[data-cap="' + k + '"]', lim).value || 0; E.call('messages.saveLimits', o, b, 'Limit saved').then(drawLim); }; });
        $$('[data-rl]', lim).forEach(function (b) { b.onclick = function () { E.call('messages.saveLimits', { release: b.getAttribute('data-rl') }, b, 'Released').then(drawLim); }; });
      }).catch(function () { lim.remove(); }); };
      drawLim();
      $$('[data-ed]', v).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); var k = x.getAttribute('data-ed'), ta = $('[data-t="' + k + '"]', v), sp = $('[data-show="' + k + '"]', v); ta.hidden = !ta.hidden; sp.hidden = !ta.hidden; x.textContent = ta.hidden ? 'Edit' : 'Done'; if (!ta.hidden) ta.focus(); }; });
      $$('[data-t]', v).forEach(function (t) { t.onchange = function () { $('[data-show="' + t.getAttribute('data-t') + '"]', v).textContent = t.value; E.call('alerts.save', { key: t.getAttribute('data-t'), text: t.value }, null, 'Text saved'); }; });
    }).catch(function (r) { E.fail(v, r); });
  };
})();
