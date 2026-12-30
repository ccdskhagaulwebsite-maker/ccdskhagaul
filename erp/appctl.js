/* CCDS ERP — Phone app control centre (30 Dec 2026): switches for every part of the parent and teacher apps,
   wishes (birthdays and anniversaries), everything sent to the app (edit / delete), teachers' posts, app users. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS;
  var WHO = { student: 'Student', father: 'Father', mother: 'Mother', anniversary: 'Parents', staff: 'Staff', staffAnniversary: 'Staff', work: 'Staff' };
  var ICO = { student: '🎂', father: '🎂', mother: '🎂', anniversary: '💐', staff: '🎉', staffAnniversary: '💐', work: '🌟' };

  VIEWS.appctl = function (v) {
    var tab = S.acTab || 'features';
    v.innerHTML = E.page('Communication', 'Phone app', '<a class="btn" href="/app/" target="_blank" rel="noopener">Open the app ↗</a>', 'Everything in the parent and teacher apps is controlled from here: what is switched on, the wishes, every message sent to the app (edit or delete), teachers’ posts and who uses the app.') +
      E.tabs([['features', 'Switches'], ['push', 'Notifications'], ['wishes', 'Wishes'], ['log', 'Sent to the app'], ['posts', 'Teachers’ posts'], ['users', 'App users']], tab) + '<div id="acb"></div>';
    E.onTabs(v, function (t) { S.acTab = t; VIEWS.appctl(v); });
    var b = $('#acb', v);
    b.innerHTML = '<div class="card muted">Loading…</div>';
    if (tab === 'features') return features(b);
    if (tab === 'push') return push(b);
    if (tab === 'wishes') return wishes(b);
    if (tab === 'log') return log(b);
    if (tab === 'posts') return posts(b);
    if (tab === 'users') return users(b);
  };

  /* ---------- switches ---------- */
  function features(b) {
    E.call('appctl.get', {}).then(function (g) {
      var can = g.canSwitch, st = g.stats;
      var block = function (app, title, sub) {
        return '<section class="card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><h2 style="margin:0">' + title + '</h2><div class="muted small">' + sub + '</div></div>' + (can ? '<div class="row"><button class="btn small" data-all="' + app + ':1">All on</button><button class="btn small" data-all="' + app + ':0">All off</button></div>' : '') + '</div>' +
          '<div class="swgrid">' + g.features[app].map(function (f) { var on = g.cfg[app][f[0]] !== false; return '<label class="asw' + (on ? ' on' : '') + '"><input type="checkbox" data-sw="' + app + '.' + f[0] + '"' + (on ? ' checked' : '') + (can ? '' : ' disabled') + '><span class="knob"></span><span><b>' + esc(f[1]) + '</b>' + (f[2] ? '<em>' + esc(f[2]) + '</em>' : '') + '</span></label>'; }).join('') + '</div></section>';
      };
      b.innerHTML = E.tiles([['Parent logins', st.parents, '', st.parentsUsing + ' have used the app'], ['Used in the last 30 days', st.parentsMonth, 'g', 'parent logins'], ['Teacher logins', st.teachers, '', st.teachersUsing + ' have used the app']]) +
        (can ? '' : '<div class="note">Only the Principal or Vice Principal can change these switches. You can see them.</div>') +
        block('parent', 'Parent / student app', 'What parents and students see. A part switched off disappears from the app at once and cannot be opened.') +
        block('teacher', 'Teacher app', 'What teachers can do from their phone.') +
        (can ? '<div class="row" style="justify-content:flex-end"><button class="btn primary" id="svf">Save switches</button></div>' : '');
      $$('[data-sw]', b).forEach(function (c) { c.onchange = function () { c.closest('.asw').classList.toggle('on', c.checked); }; });
      $$('[data-all]', b).forEach(function (x) { x.onclick = function () { var p = x.getAttribute('data-all').split(':'); $$('[data-sw^="' + p[0] + '."]', b).forEach(function (c) { c.checked = p[1] === '1'; c.closest('.asw').classList.toggle('on', c.checked); }); }; });
      if ($('#svf', b)) $('#svf', b).onclick = function () {
        var d = { parent: {}, teacher: {} }; $$('[data-sw]', b).forEach(function (c) { var k = c.getAttribute('data-sw').split('.'); d[k[0]][k[1]] = c.checked; });
        E.call('appctl.save', d, this, 'Saved — the apps change at once').then(function () { features(b); });
      };
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- phone notifications ---------- */
  function push(b) {
    E.call('appctl.pushStatus', {}).then(function (s) {
      var can = !!S.user.superAdmin, k = s.key, oldServer = !s.web; s.web = s.web || { set: false }; s.webPhones = s.webPhones || 0;
      b.innerHTML = E.tiles([['Phones getting notifications', s.phones, s.phones ? 'g' : ''], ['Parents’ phones', s.parentPhones], ['Staff phones', s.staffPhones]]) +
        '<div class="grid g2" style="align-items:start">' +
        '<section class="card"><h2>Notification key (Firebase)</h2>' + (k.set ? '<div class="note" style="background:#e7f6ee;border-color:#bfe6cd">✓ Key uploaded — project <b>' + esc(k.projectId) + '</b> · ' + esc(k.account) + '<br><span class="muted small">by ' + esc(k.setBy || '') + ' · ' + E.dt(k.setAt) + '. The key is kept on the server and is never shown again.</span></div>' : '<div class="note">No key yet — phone notifications are off. In Firebase: ⚙ Project settings ▸ Service accounts ▸ Generate new private key, then choose that file here.</div>') +
          (can ? '<label style="margin-top:10px">Choose the key file (.json)<input type="file" id="kf" accept=".json,application/json"></label><div class="row" style="margin-top:8px"><button class="btn primary" id="ku" disabled>Upload key</button>' + (k.set ? '<button class="btn danger" id="kr">Remove key</button>' : '') + '</div>' : '<p class="muted small">Only the Principal or VP can upload the key.</p>') +
          (s.lastOk ? '<p class="muted small" style="margin-top:10px">Last sent: ' + E.dt(s.lastOk) + '</p>' : '') + (s.lastError ? '<p class="small" style="color:#b3141b">Last problem: ' + esc(s.lastError) + '</p>' : '') +
          '<button class="btn" id="pt" style="margin-top:6px">🔔 Send a test to my phone</button> <button class="btn" id="pc" style="margin-top:6px">📱 Check this phone</button><div id="pcr"></div><p class="muted small">Sign in to the CCDS Khagaul app on your phone with this same login first.</p></section>' +
        '<section class="card"><h2>Notification sound</h2><p class="muted small">The sound phones play for school notifications. Parents can still mute it or change it in their phone settings.</p>' +
          s.sounds.map(function (x) { return '<label class="snd"><input type="radio" name="snd" value="' + x[0] + '"' + (s.sound === x[0] ? ' checked' : '') + (can ? '' : ' disabled') + ' style="width:auto;margin:0"><b>' + esc(x[1]) + '</b>' + (x[0] !== 'default' ? '<button class="btn small" data-play="' + x[0] + '" type="button">▶ Play</button>' : '') + '</label>'; }).join('') +
          (can ? '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn primary" id="ss">Save sound</button></div>' : '') + '<p class="muted small">All sounds are built into the app, so a change works on the next notification.</p></section></div>' +
        '<section class="card"><h2>Pop-ups for iPhone and computers (free)</h2><p class="muted small">Parents with an iPhone use the app from Safari (Add to Home Screen). With this switched on, they and anyone using the app in a computer browser can also get the same notifications as pop-ups. Uses the same Firebase project as the notification key.</p>' +
          (oldServer ? '<div class="note">The ERP online is still the older version. Put ERP version 22 online (CCDS ERP - put online), then open this page again.</div>' : s.web.set ? '<div class="note" style="background:#e7f6ee;border-color:#bfe6cd">✓ On — project <b>' + esc(s.web.projectId) + '</b> · ' + s.webPhones + ' iPhone / browser(s) signed up<br><span class="muted small">by ' + esc(s.web.setBy || '') + ' · ' + E.dt(s.web.setAt) + '</span></div>' : '<div class="note">Off. Needs the notification key above first.</div>') +
          (can && !oldServer ? '<div class="grid g2" style="gap:10px;margin-top:10px"><label>Web app settings (the firebaseConfig block)<textarea id="wcf" rows="6" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;…&quot;,&#10;  …&#10;};"></textarea></label><label>Web Push key (Key pair)<input id="wvk" placeholder="B…" autocomplete="off"></label></div><div class="row" style="margin-top:8px;gap:8px"><button class="btn primary" id="wsv">' + (s.web.set ? 'Replace' : 'Switch on') + '</button>' + (s.web.set ? '<button class="btn danger" id="wrm">Switch off</button>' : '') + '</div>' : '') + '</section>';
      if ($('#wsv', b)) $('#wsv', b).onclick = function () { E.call('appctl.pushWeb', { config: $('#wcf', b).value, vapidKey: $('#wvk', b).value }, this, 'iPhone / computer pop-ups switched on').then(function () { push(b); }); };
      if ($('#wrm', b)) $('#wrm', b).onclick = function () { var bt = this; E.confirmBox('Switch off pop-ups for iPhone and computers?', 'Switch off').then(function (y) { if (y) E.call('appctl.pushWeb', { remove: true }, bt, 'Switched off').then(function () { push(b); }); }); };
      var file = null;
      if ($('#kf', b)) $('#kf', b).onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { file = fr.result; $('#ku', b).disabled = false; }; fr.readAsText(f); };
      if ($('#ku', b)) $('#ku', b).onclick = function () { if (!file) return; E.call('appctl.pushKey', { json: file }, this, 'Key uploaded — notifications are on').then(function () { push(b); }); };
      if ($('#kr', b)) $('#kr', b).onclick = function () { E.confirmBox('Remove the notification key? Phones stop getting notifications until a key is uploaded again.', 'Remove').then(function (y) { if (y) E.call('appctl.pushKey', { remove: true }, null, 'Key removed').then(function () { push(b); }); }); };
      $('#pc', b).onclick = function () {
        var P = window.PUB, r = P && P.pushCheck ? P.pushCheck() : { inApp: false };
        if (r.inApp && P.pushInit) P.pushInit(function (a, d) { return E.call(a, d); });
        setTimeout(function () { var r2 = P && P.pushCheck ? P.pushCheck() : r;
          $('#pcr', b).innerHTML = '<div class="note small" style="margin-top:8px">' + (!r2.inApp ? 'This page is not open inside the CCDS Khagaul app. Open the ERP from the app on your phone, then press “Check this phone” there.' :
            'In the app: <b>yes</b> (' + esc(r2.platform) + ')<br>Notification part of the app: <b>' + (r2.plugin ? 'found' : 'NOT found') + '</b>' + (r2.pluginError ? ' — ' + esc(r2.pluginError) : '') + '<br>Permission: <b>' + esc(r2.permission || '?') + '</b><br>Status: <b>' + esc(r2.state || 'nothing yet') + '</b><br>Phone code: <b>' + (r2.token ? esc(r2.token) + '…' : 'none yet') + '</b>' + (r2.permission === 'denied' ? '<br><button class="btn small" id="pns" style="margin-top:6px">Allow notifications for this app</button>' : '')) + '</div>'; var ns = $('#pns', b); if (ns) ns.onclick = function () { window.PUB.openNotifSettings(); }; }, 6000);
        $('#pcr', b).innerHTML = '<div class="note small" style="margin-top:8px">Checking… (6 seconds)</div>';
      };
      $('#pt', b).onclick = function () { E.call('appctl.pushTest', {}, this, 'Test sent — it should reach your phone within a minute').catch(function () {}); };
      $$('[data-play]', b).forEach(function (x) { x.onclick = function (e) { e.preventDefault(); try { new Audio('/app/sounds/' + x.getAttribute('data-play') + '.mp3').play(); } catch (er) {} }; });
      if ($('#ss', b)) $('#ss', b).onclick = function () { var v = ($$('[name=snd]', b).filter(function (r) { return r.checked; })[0] || {}).value; E.call('appctl.pushSound', { sound: v }, this, 'Sound saved').then(function () { push(b); }); };
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- wishes ---------- */
  function wishes(b) {
    Promise.all([E.call('appctl.get', {}), E.call('appctl.wishes', {})]).then(function (x) {
      var g = x[0], w = x[1], can = g.canSwitch;
      var row = function (p, day) { return '<div class="wrow"><span class="wico">' + (ICO[p.kind] || '🎉') + '</span><div style="flex:1"><b>' + esc(p.name) + '</b><div class="muted small">' + esc(WHO[p.kind] || '') + ' · ' + esc((g.wishKinds.filter(function (k) { return k.key === p.kind; })[0] || {}).name || '') + (day ? ' · ' + E.d(day) : '') + '</div></div></div>'; };
      b.innerHTML = '<div class="grid g2" style="align-items:start">' +
        '<section class="card"><h2>Today</h2>' + (w.today.map(function (p) { return row(p); }).join('') || '<p class="muted">No birthday or anniversary today.</p>') + '<p class="muted small">Wishes go out at 7 AM on working days to the app (and WhatsApp, if the Birthday alert has WhatsApp on). Birthdays on a Sunday or holiday are wished on the next working day. The family also sees a wish card on the app home for the whole day.</p></section>' +
        '<section class="card"><h2>Next 7 days</h2>' + (w.coming.map(function (p) { return row(p, p.on); }).join('') || '<p class="muted">Nothing in the coming week.</p>') + '</section></div>' +
        '<section class="card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><h2 style="margin:0">Who gets a wish, and the words</h2>' + (can ? '' : '<span class="muted small">Only the Principal / VP can change these.</span>') + '</div><p class="muted small">{name} is replaced by the name; {years} by the number of years (work anniversary). Dates come from the student profile (Parents: father’s and mother’s date of birth, parents’ anniversary) and the staff file (date of birth, wedding anniversary, joining date).</p>' +
        g.wishKinds.map(function (k) { return '<div class="wkind"><label class="asw' + (k.on ? ' on' : '') + '" style="min-width:250px"><input type="checkbox" data-wk="' + k.key + '"' + (k.on ? ' checked' : '') + (can ? '' : ' disabled') + '><span class="knob"></span><span><b>' + ICO[k.key] + ' ' + esc(k.name) + '</b></span></label><textarea data-wt="' + k.key + '" rows="2" maxlength="300"' + (can ? '' : ' disabled') + '>' + esc(k.text) + '</textarea></div>'; }).join('') +
        (can ? '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="svw">Save wishes</button></div>' : '') + '</section>' +
        '<section class="card"><h2>Wishes sent</h2>' + E.table(['When', 'Message', 'Ways'], w.sent.map(function (m) { return [E.dt(m.at), esc(m.text), esc(m.channels || '')]; }), { empty: 'No wish sent yet.' }) + '</section>';
      $$('[data-wk]', b).forEach(function (c) { c.onchange = function () { c.closest('.asw').classList.toggle('on', c.checked); }; });
      if ($('#svw', b)) $('#svw', b).onclick = function () {
        var d = { wishes: {}, wishText: {} }; $$('[data-wk]', b).forEach(function (c) { d.wishes[c.getAttribute('data-wk')] = c.checked; }); $$('[data-wt]', b).forEach(function (t) { d.wishText[t.getAttribute('data-wt')] = t.value; });
        E.call('appctl.save', d, this, 'Wishes saved').then(function () { wishes(b); });
      };
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- everything sent to the app ---------- */
  function log(b) {
    var F = S.acLog = S.acLog || { q: '', from: '', to: '', title: '', who: '', showDeleted: false };
    E.call('appctl.log', F).then(function (l) {
      b.innerHTML = '<section class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label style="flex:2;min-width:180px">Search<input id="lq" value="' + esc(F.q) + '" placeholder="name, adm. no., words…"></label><label>From<input type="date" id="lf" value="' + esc(F.from) + '"></label><label>To<input type="date" id="lt" value="' + esc(F.to) + '"></label>' +
        '<label>Kind<select id="lk"><option value="">All</option>' + l.titles.map(function (t) { return '<option' + (t === F.title ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label><label>To whom<select id="lw"><option value="">Everyone</option><option value="parents"' + (F.who === 'parents' ? ' selected' : '') + '>Parents</option><option value="staff"' + (F.who === 'staff' ? ' selected' : '') + '>Staff</option></select></label>' +
        '<label class="row" style="gap:6px;font-weight:600"><input type="checkbox" id="ld" style="width:auto"' + (F.showDeleted ? ' checked' : '') + '> Show deleted</label><button class="btn primary" id="lgo">Show</button></div>' +
        '<div class="muted small" style="margin-top:8px">' + l.total + ' message(s) · ' + l.read + ' read' + (l.total > 500 ? ' · showing the latest 500' : '') + '</div></section>' +
        '<section class="card">' + E.table(['When', 'To', 'Message', 'Sent by', 'Read', ''], l.rows.map(function (r) {
          return { attrs: r.deleted ? 'style="opacity:.55"' : '', cells: [E.dt(r.at), esc(r.to), '<b>' + esc(r.title) + '</b><div class="small">' + esc(r.text) + '</div>' + (r.editedBy ? '<div class="muted small">edited by ' + esc(r.editedBy) + ' · ' + E.dt(r.editedAt) + '</div>' : '') + (r.deleted ? E.pill('deleted', 'r') : ''),
            '<b class="small">' + esc(r.sentByName || (r.noticeId ? 'Office' : 'Automatic')) + '</b>' + (/^automatic/i.test(r.sentBy || 'automatic') && !r.noticeId ? ' ' + E.pill('auto', 'b') : '') + '<div class="muted small">' + esc(r.source || '') + '</div>',
            r.readAt ? E.pill('read ' + E.dt(r.readAt), 'g') : E.pill('not read', ''), r.deleted ? '<button class="btn small" data-rs="' + r.id + '">Restore</button>' : '<div class="row" style="flex-wrap:nowrap"><button class="btn small" data-ed="' + r.id + '">Edit</button><button class="btn small danger" data-dl="' + r.id + '">Delete</button></div>'] };
        }), { empty: 'Nothing sent to the app for this choice.' }) + '</section>';
      var go = function () { F.q = $('#lq', b).value.trim(); F.from = $('#lf', b).value; F.to = $('#lt', b).value; F.title = $('#lk', b).value; F.who = $('#lw', b).value; F.showDeleted = $('#ld', b).checked; log(b); };
      $('#lgo', b).onclick = go; $('#lq', b).onkeydown = function (e) { if (e.key === 'Enter') go(); };
      var find = function (id) { return l.rows.filter(function (r) { return r.id === id; })[0]; };
      $$('[data-ed]', b).forEach(function (x) { x.onclick = function () { var r = find(x.getAttribute('data-ed'));
        var m = E.modal('Edit message in the app', '<div class="grid" style="gap:10px">' + E.fld('Title', E.inp('title', r.title, 'maxlength="150"')) + '<label>Message<textarea name="text" rows="5" maxlength="2000">' + esc(r.text) + '</textarea></label><label class="row" style="gap:8px;font-weight:600"><input type="checkbox" name="all" style="width:auto" checked> Change it for everyone who got this same message</label><div class="muted small">Parents see the corrected message at once. The change is written in the activity log.</div></div>', [['no', 'Cancel'], ['ok', 'Save correction', 'primary']]);
        m.on('no', m.close); m.on('ok', function (btn) { var f = E.form(m); E.call('appctl.logEdit', { id: r.id, title: f.title, text: f.text, all: f.all }, btn).then(function (x) { m.close(); E.toast('Corrected (' + x.changed + ')'); log(b); }); }); }; });
      $$('[data-dl]', b).forEach(function (x) { x.onclick = function () { var r = find(x.getAttribute('data-dl'));
        var m = E.modal('Delete from the app?', '<p>“<b>' + esc(r.title) + '</b>” will disappear from the app. You can restore it later from “Show deleted”.</p><label class="row" style="gap:8px;font-weight:600"><input type="checkbox" name="all" style="width:auto" checked> Delete it for everyone who got this same message</label>', [['no', 'Cancel'], ['ok', 'Delete', 'danger']]);
        m.on('no', m.close); m.on('ok', function (btn) { E.call('appctl.logEdit', { id: r.id, deleted: true, all: E.form(m).all }, btn).then(function (x) { m.close(); E.toast('Deleted (' + x.changed + ')'); log(b); }); }); }; });
      $$('[data-rs]', b).forEach(function (x) { x.onclick = function () { E.call('appctl.logEdit', { id: x.getAttribute('data-rs'), deleted: false, all: true }, x, 'Restored').then(function () { log(b); }); }; });
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- teachers' posts ---------- */
  function posts(b) {
    var F = S.acPosts = S.acPosts || { q: '', from: '', to: '', showDeleted: false };
    E.call('appctl.posts', F).then(function (l) {
      var KIND = { homework: 'Homework', notes: 'Notes', video: 'Video', link: 'Link' };
      b.innerHTML = '<section class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label style="flex:2;min-width:180px">Search<input id="pq" value="' + esc(F.q) + '" placeholder="teacher, class, subject, words…"></label><label>From<input type="date" id="pf" value="' + esc(F.from) + '"></label><label>To<input type="date" id="pt" value="' + esc(F.to) + '"></label><label class="row" style="gap:6px;font-weight:600"><input type="checkbox" id="pd" style="width:auto"' + (F.showDeleted ? ' checked' : '') + '> Show deleted</label><button class="btn primary" id="pgo">Show</button></div><div class="muted small" style="margin-top:8px">' + l.total + ' post(s)</div></section>' +
        '<section class="card">' + E.table(['Posted', 'Class · subject', 'Post', 'By', ''], l.rows.map(function (p) {
          return { attrs: p.deleted ? 'style="opacity:.55"' : '', cells: [E.dt(p.at) + (p.scheduled ? '<div>' + E.pill('⏰ ' + E.dt(p.postAt), 'y') + '</div>' : ''), esc(p.section) + '<div class="muted small">' + esc(p.subject) + '</div>', E.pill(KIND[p.kind] || p.kind) + ' <b>' + esc(p.title) + '</b><div class="small">' + esc(String(p.body || '').slice(0, 160)) + '</div>' + (p.dueDate ? '<div class="muted small">Due ' + E.d(p.dueDate) + '</div>' : '') + (p.only ? '<div class="muted small">For ' + p.only + ' selected student(s)</div>' : '') + (p.editedBy ? '<div class="muted small">edited by ' + esc(p.editedBy) + '</div>' : ''),
            esc(p.by), p.deleted ? '<button class="btn small" data-prs="' + p.id + '">Restore</button>' : '<div class="row" style="flex-wrap:nowrap"><button class="btn small" data-ped="' + p.id + '">Edit</button><button class="btn small danger" data-pdl="' + p.id + '">Delete</button></div>'] };
        }), { empty: 'No post for this choice.' }) + '</section>';
      var go = function () { F.q = $('#pq', b).value.trim(); F.from = $('#pf', b).value; F.to = $('#pt', b).value; F.showDeleted = $('#pd', b).checked; posts(b); };
      $('#pgo', b).onclick = go; $('#pq', b).onkeydown = function (e) { if (e.key === 'Enter') go(); };
      var find = function (id) { return l.rows.filter(function (r) { return r.id === id; })[0]; };
      $$('[data-ped]', b).forEach(function (x) { x.onclick = function () { var p = find(x.getAttribute('data-ped'));
        E.ask('Edit post', E.fld('Title', E.inp('title', p.title, 'maxlength="150"'), true) + '<label style="grid-column:1/-1">Details<textarea name="body" rows="6" maxlength="4000">' + esc(p.body || '') + '</textarea></label>' + (p.kind === 'homework' ? E.fld('Due date', E.inp('dueDate', p.dueDate, 'type="date"')) : ''), 'Save correction').then(function (f) { if (!f) return; E.call('appctl.postEdit', Object.assign({ id: p.id }, f), null, 'Post corrected').then(function () { posts(b); }); }); }; });
      $$('[data-pdl]', b).forEach(function (x) { x.onclick = function () { E.confirmBox('Delete this post from the app? Parents and students will no longer see it. You can restore it from “Show deleted”.', 'Delete').then(function (yes) { if (yes) E.call('appctl.postEdit', { id: x.getAttribute('data-pdl'), deleted: true }, null, 'Post deleted').then(function () { posts(b); }); }); }; });
      $$('[data-prs]', b).forEach(function (x) { x.onclick = function () { E.call('appctl.postEdit', { id: x.getAttribute('data-prs'), deleted: false }, x, 'Restored').then(function () { posts(b); }); }; });
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- app users ---------- */
  function users(b) {
    var F = S.acUsers = S.acUsers || { who: 'parents', q: '', state: '' };
    E.call('appctl.users', F).then(function (l) {
      b.innerHTML = '<section class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><div class="seg" style="margin:0"><button data-w="parents" class="' + (F.who === 'parents' ? 'on' : '') + '">Parents</button><button data-w="teachers" class="' + (F.who === 'teachers' ? 'on' : '') + '">Teachers</button></div><label style="flex:2;min-width:180px">Search<input id="uq" value="' + esc(F.q) + '" placeholder="login, name, child, mobile…"></label>' +
        '<label>Show<select id="us"><option value="">All</option><option value="using"' + (F.state === 'using' ? ' selected' : '') + '>Have used the app</option><option value="never"' + (F.state === 'never' ? ' selected' : '') + '>Never signed in</option><option value="off"' + (F.state === 'off' ? ' selected' : '') + '>Switched off</option></select></label><button class="btn primary" id="ugo">Show</button></div><div class="muted small" style="margin-top:8px">' + l.total + ' login(s). A parent\u2019s password is reset from the student\u2019s profile (Parents &amp; address tab \u25b8 Parent app login); teacher passwords from Users &amp; access.</div></section>' +
        (F.who === 'parents' && S.user.superAdmin ? '<section class="card"><h2 style="margin:0">Logins for all families</h2><p class="muted small" style="margin:4px 0 10px">Makes a login for every family that has none yet, with the starting password below. Download the list and send each family its login on WhatsApp. Families that already have a login are not changed.</p><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end"><label>Starting password<select id="usp"><option value="123456"' + (l.startMode !== 'dob' ? ' selected' : '') + '>123456</option><option value="dob"' + (l.startMode === 'dob' ? ' selected' : '') + '>Eldest child\u2019s date of birth (ddmmyyyy)</option></select></label><button class="btn primary" id="umk">Make logins</button></div><div id="umr"></div></section>' : '') +
        '<section class="card">' + E.table(['Login', 'Name', F.who === 'parents' ? 'Children' : 'Mobile', 'Last sign-in', 'App'], l.rows.map(function (r) {
          return [esc(r.username), esc(r.name || ''), esc(F.who === 'parents' ? r.children : r.mobile), r.lastLogin ? E.dt(r.lastLogin) : '<span class="muted">never</span>', '<label class="asw mini' + (r.active ? ' on' : '') + '"><input type="checkbox" data-us="' + r.id + '"' + (r.active ? ' checked' : '') + (S.user.superAdmin ? '' : ' disabled') + '><span class="knob"></span><span>' + (r.active ? 'On' : 'Off') + '</span></label>'];
        }), { empty: 'No login for this choice.' }) + '</section>';
      $$('[data-w]', b).forEach(function (x) { x.onclick = function () { F.who = x.getAttribute('data-w'); users(b); }; });
      var go = function () { F.q = $('#uq', b).value.trim(); F.state = $('#us', b).value; users(b); };
      $('#ugo', b).onclick = go; $('#uq', b).onkeydown = function (e) { if (e.key === 'Enter') go(); };
      if ($('#usp', b)) $('#usp', b).onchange = function () { E.call('setup.saveSetting', { key: 'parentStartPassword', value: this.value }, null, 'Starting password saved'); };
      if ($('#umk', b)) $('#umk', b).onclick = function () {
        var btn = this;
        E.confirmBox('Make app logins for every family that has none yet?', 'Make logins').then(function (y) {
          if (!y) return;
          E.call('parents.makeAll', {}, btn).then(function (r) {
            var csv = 'Login ID,Password,Child,Mobile\n' + r.made.map(function (m) { return [String(m.username).split('@')[0], m.password, m.child, m.mobile || ''].map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
            $('#umr', b).innerHTML = '<div class="note" style="margin-top:10px"><b>' + r.made.length + '</b> new login(s) made; ' + r.total + ' families in all. ' + (r.made.length ? '<button class="btn primary" id="umd">Download the list (Excel)</button> <span class="muted small">The passwords are shown only now.</span>' : '') + '</div>';
            if ($('#umd', b)) $('#umd', b).onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'Parent-app-logins-' + E.today() + '.csv'; document.body.appendChild(a); a.click(); a.remove(); };
          });
        });
      };
      $$('[data-us]', b).forEach(function (c) { c.onchange = function () { E.call('appctl.userSwitch', { id: c.getAttribute('data-us'), on: c.checked }, null, c.checked ? 'App login on' : 'App login off — signed out').then(function () { users(b); }).catch(function () { c.checked = !c.checked; }); }; });
    }).catch(function (r) { E.fail(b, r); });
  }
})();
