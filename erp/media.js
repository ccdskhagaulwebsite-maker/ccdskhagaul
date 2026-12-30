/* CCDS ERP — Event photos, scanned student documents, online classes.
   Approved designs "Event photos", "Scanned student documents", "Online classes". */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, VIEWS = E.VIEWS, esc = E.esc, $ = E.$, $$ = E.$$;
  function shrink(file, max) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = rej; fr.onload = function () {
        if (!/^image\//.test(file.type)) { res({ name: file.name, mime: file.type, data: String(fr.result).split(',')[1] }); return; }
        var img = new Image(); img.onload = function () { var r = Math.min(1, (max || 1600) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res({ name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] }); }; img.onerror = rej; img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function openData(mime, b64) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); window.open(URL.createObjectURL(new Blob([a], { type: mime })), '_blank'); }
  var thumbs = {};
  function thumb(img, action, data) { var k = action + JSON.stringify(data); if (thumbs[k]) { img.src = thumbs[k]; return; } E.api(action, data).then(function (r) { if (r.ok) { thumbs[k] = 'data:' + r.data.mime + ';base64,' + r.data.data; img.src = thumbs[k]; } }); }

  /* ---------- event photos ---------- */
  VIEWS.photos = function (v) {
    if (S.alId) return albumView(v, S.alId);
    E.call('albums.list', {}).then(function (l) {
      v.innerHTML = E.page('Communication', 'Event photos for parents', '<button class="btn primary" id="na">+ New album</button>', 'Photos go to the parent app — to the whole school, only to the classes tagged on each photo, or to chosen students. Untagged photos stay with the staff. Children whose parents said “no photos” are flagged before sharing.') +
        '<div class="grid g3" style="gap:12px">' + (l.map(function (a) { return '<section class="card" style="cursor:pointer" data-a="' + a.id + '"><div class="row" style="justify-content:space-between"><b>' + esc(a.title) + '</b>' + E.pill(a.status === 'archived' ? 'Downloaded & cleared' : a.status === 'shared' ? 'Shared' : 'Draft', a.status === 'shared' ? 'g' : a.status === 'archived' ? '' : 'y') + '</div><div class="muted small">' + E.d(a.date) + ' · ' + a.count + ' photos' + (a.untagged && a.visibility === 'classes' ? ' · ' + a.untagged + ' not tagged' : '') + '</div><div class="muted small">' + esc({ all: 'Whole school', classes: 'By class', students: 'Selected students' }[a.visibility]) + (a.showOnWebsite ? ' · also on website' : '') + '</div></section>'; }).join('') || '<div class="card muted">No album yet.</div>') + '</div>';
      $$('[data-a]', v).forEach(function (c) { c.onclick = function () { S.alId = c.getAttribute('data-a'); VIEWS.photos(v); }; });
      $('#na', v).onclick = function () { E.ask('New album', E.fld('Event', E.inp('title', '', 'required')) + E.fld('Date', E.inp('date', E.today(), 'type="date"')), 'Create').then(function (f) { if (f && f.title) E.call('albums.save', { title: f.title, date: f.date, visibility: 'classes' }).then(function (a) { S.alId = a.id; VIEWS.photos(v); }); }); };
    }).catch(function (r) { E.fail(v, r); });
  };
  function albumView(v, id) {
    E.call('albums.get', { id: id }).then(function (a) {
      var sel = {};
      setTimeout(function () { var b = $('#arc', v); if (!b) return; b.onclick = function () {
        E.ask('Download & clear this album', '<p class="small">Older than 2 years. First all ' + a.count + ' photos download to this computer as one ZIP; then they are removed from Google Drive and from the parent app. Keep the ZIP safely.</p>' + E.fld('Type CLEAR to confirm', E.inp('typed')), 'Download & clear').then(function (f) {
          if (!f) return; E.toast('Downloading ' + a.count + ' photos…'); var files = [], i = 0;
          var next = function () {
            if (i >= a.photos.length) { var blob = new Blob([window.XLSX_MINI.zip(files)], { type: 'application/zip' }), l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'album-' + a.date + '-' + a.title.replace(/[^\w]+/g, '-') + '.zip'; l.click(); E.call('album.archive', { id: a.id, typed: f.typed }, null, 'Album cleared').then(function () { S.alId = null; VIEWS.photos(v); }); return; }
            var p = a.photos[i++]; E.call('albums.photo', { id: p.id }).then(function (x) { var bin = atob(x.data), arr = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k); files.push({ name: ('000' + i).slice(-4) + '-' + String(p.name || 'photo').replace(/[^\w.]+/g, '-'), data: arr }); next(); }).catch(function () { E.toast('A photo could not be downloaded — nothing was cleared.'); });
          };
          next();
        });
      }; }, 0);
      var classOpts = E.L().classes.map(function (c) { return [c.id, c.name]; });
      var old = S.user.superAdmin && a.date && a.date < (Number(E.today().slice(0, 4)) - 2) + E.today().slice(4) && a.count;
      v.innerHTML = E.page('Communication', a.title, '<button class="btn" id="bk">← All albums</button>' + (old ? '<button class="btn" id="arc">Download & clear</button>' : '') + (a.status !== 'shared' ? '<button class="btn primary" id="sh">Share with parents</button>' : E.pill('Shared ' + E.dt(a.sharedAt), 'g'))) +
        '<div class="split" style="grid-template-columns:1.6fr 1fr;align-items:start"><section class="card"><div class="grid g2" style="gap:10px">' + E.fld('Event', '<input id="at" value="' + esc(a.title) + '">') + E.fld('Date', '<input type="date" id="ad" value="' + esc(a.date) + '">') + '</div>' +
        '<label class="drop" style="margin-top:10px"><input type="file" id="up" accept="image/*" multiple hidden>Drop photos here — or pick from the computer / phone · <b>' + a.count + ' photos</b> (made smaller by themselves)</label><div class="muted small" id="upm"></div>' +
        '<div class="muted small" style="margin:10px 0 6px">Who sees which photos</div><div class="grid g3 vis" style="gap:8px">' + [['all', 'Whole school', 'every parent sees all'], ['classes', 'By class', 'tag each photo with classes — parents see only their child’s class'], ['students', 'Selected students', 'only those children’s parents']].map(function (x) { return '<button class="vb' + (a.visibility === x[0] ? ' on' : '') + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div>' +
        (a.visibility === 'students' ? '<div id="sp" style="margin-top:8px"></div><div class="row" style="gap:6px;margin-top:6px">' + (a.studentIds.length ? a.studentIds.length + ' children chosen' : '<span class="muted small">No child chosen yet.</span>') + '</div>' : '') +
        (a.visibility === 'classes' ? '<div class="small" style="margin-top:10px">Tag the ticked photos with</div><div class="chips" id="tc">' + classOpts.map(function (c) { return '<label class="chip"><input type="checkbox" value="' + c[0] + '">' + esc(String(c[1]).replace('STD. ', '')) + '</label>'; }).join('') + '</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn small primary" id="tg">Tag ticked photos</button><button class="btn small" id="rm">Remove ticked photos</button></div><p class="muted small">Tick photos below → choose class(es) → Tag. Photos with no tag stay with the staff only.</p>' : '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn small" id="rm">Remove ticked photos</button></div>') +
        '<div class="pgrid" id="pg">' + a.photos.map(function (p) { return '<label class="ph"><img alt="" data-p="' + p.id + '"><input type="checkbox" data-c="' + p.id + '"><span>' + (a.visibility === 'classes' ? (p.classIds.length ? p.classIds.map(function (c) { return esc(String((classOpts.filter(function (x) { return x[0] === c; })[0] || ['', '?'])[1]).replace('STD. ', '')); }).join(', ') : '<i>staff only</i>') : '') + '</span></label>'; }).join('') + '</div>' +
        '<label class="tickrow" style="margin-top:10px"><input type="checkbox" id="ws" style="width:auto"' + (a.showOnWebsite ? ' checked' : '') + '>Also put the best 20 on the website gallery</label><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn ghost" id="del">Delete album</button><button class="btn" id="sv">Save</button></div></section>' +
        '<section class="card"><h2>Before sharing</h2>' + (a.noPhoto.length ? '<div class="note bad small"><b>' + a.noPhoto.length + ' child(ren) whose parents said “no photos”:</b><br>' + a.noPhoto.map(function (s) { return esc(s.name) + ' (' + esc(s.className) + ')'; }).join(', ') + '<br>Please remove photos showing them.</div>' : '<p class="note ok small">No “no photos” children in the classes this album reaches.</p>') + '<p class="muted small">Photos stay for one session in the parent app, then move to the archive.</p></section></div>';
      $$('[data-p]', v).forEach(function (img) { thumb(img, 'albums.photo', { photoId: img.getAttribute('data-p') }); });
      $$('[data-c]', v).forEach(function (c) { c.onchange = function () { sel[c.getAttribute('data-c')] = c.checked; c.closest('.ph').classList.toggle('on', c.checked); }; });
      var picked = function () { return Object.keys(sel).filter(function (k) { return sel[k]; }); };
      $('#bk', v).onclick = function () { S.alId = null; VIEWS.photos(v); };
      var save = function (extra) { return E.call('albums.save', Object.assign({ id: a.id, title: $('#at', v).value, date: $('#ad', v).value, visibility: a.visibility, classIds: a.classIds, studentIds: a.studentIds, showOnWebsite: $('#ws', v).checked }, extra || {})); };
      $('#sv', v).onclick = function () { save().then(function () { E.toast('Saved'); albumView(v, id); }); };
      $$('[data-v]', v).forEach(function (b) { b.onclick = function () { save({ visibility: b.getAttribute('data-v') }).then(function () { albumView(v, id); }); }; });
      if ($('#sp', v)) E.studentPicker($('#sp', v), function (s) { if (a.studentIds.indexOf(s.id) < 0) save({ studentIds: a.studentIds.concat([s.id]) }).then(function () { E.toast(s.name + ' added'); albumView(v, id); }); }, 'Add a child — admission no. or name');
      var up = $('#up', v), drop = $('.drop', v);
      var send = function (files) { files = Array.prototype.slice.call(files).filter(function (f) { return /^image\//.test(f.type); }); if (!files.length) return; var done = 0; $('#upm', v).textContent = 'Uploading 0 of ' + files.length + '…';
        var batch = function (i) { if (i >= files.length) { albumView(v, id); return; } Promise.all(files.slice(i, i + 5).map(function (f) { return shrink(f, 1600); })).then(function (x) { return E.call('albums.add', { albumId: a.id, files: x, classIds: a.visibility === 'classes' && a.classIds.length ? a.classIds : [] }); }).then(function () { done = Math.min(files.length, i + 5); $('#upm', v).textContent = 'Uploading ' + done + ' of ' + files.length + '…'; batch(i + 5); }).catch(function (r) { $('#upm', v).textContent = r.error || 'Upload stopped.'; }); };
        batch(0); };
      up.onchange = function () { send(up.files); };
      drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('on'); }; drop.ondragleave = function () { drop.classList.remove('on'); };
      drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('on'); send(e.dataTransfer.files); };
      if ($('#tg', v)) $('#tg', v).onclick = function () { var ids = picked(), cls = $$('#tc input:checked', v).map(function (o) { return o.value; }); if (!ids.length) { E.toast('Tick photos first.'); return; } E.call('albums.tag', { albumId: a.id, photoIds: ids, classIds: cls }, this, 'Tagged').then(function () { albumView(v, id); }); };
      $('#rm', v).onclick = function () { var ids = picked(); if (!ids.length) { E.toast('Tick photos first.'); return; } E.confirmBox('Remove ' + ids.length + ' photo(s) from this album?', 'Remove').then(function (y) { if (y) E.call('albums.tag', { albumId: a.id, photoIds: ids, remove: true }, null, 'Removed').then(function () { albumView(v, id); }); }); };
      $('#del', v).onclick = function () { E.confirmBox('Delete the album “' + a.title + '”? Parents will no longer see it.', 'Delete').then(function (y) { if (y) E.call('albums.delete', { id: a.id }, null, 'Deleted').then(function () { S.alId = null; VIEWS.photos(v); }); }); };
      if ($('#sh', v)) $('#sh', v).onclick = function () { var b = this; save().then(function () { return E.call('albums.share', { id: a.id }, b); }).then(function (r) { E.toast('Shared with ' + r.families + ' families'); albumView(v, id); }); };
    }).catch(function (r) { E.fail(v, r); });
  }

  /* ---------- scanned student documents ---------- */
  var DST = { verified: ['✓ Verified', 'g'], uploaded: ['✓ Uploaded', 'b'], missing: ['Missing', 'r'], not_needed: ['Not needed', ''] };
  VIEWS.docs = function (v) {
    E.call('docs.summary', {}).then(function (sm) {
      v.innerHTML = E.page('Students', 'Scanned documents — student file', '', 'Scan with the office phone camera or the scanner. Aadhaar copies only for the Principal, VP and Office; teachers cannot see documents; every view is logged.') +
        '<div class="tiles"><div class="tile g"><span class="muted">Students with all documents</span><b>' + sm.complete + ' / ' + sm.students + '</b><span class="muted small">' + (sm.students ? Math.round(sm.complete / sm.students * 100) : 0) + '%</span></div><div class="tile r"><span class="muted">Missing birth certificate</span><b>' + sm.missingBirth + '</b></div><div class="tile y"><span class="muted">Waiting to be verified</span><b style="color:#9a6400">' + sm.waiting + '</b></div></div>' +
        '<div class="split" style="grid-template-columns:1.5fr 1fr;align-items:start"><div><section class="card"><div id="pk"></div></section><div id="sd"></div></div><div><section class="card"><h2>Still to collect</h2>' + E.table(['Student', 'Missing'], sm.rows.slice(0, 60).map(function (r) { return ['<a href="#" data-s="' + r.studentId + '"><b>' + esc(r.name) + '</b></a><div class="muted small">' + esc(r.className) + '</div>', '<span class="small">' + esc(r.missing.join(', ') || '—') + (r.waiting ? ' ' + E.pill(r.waiting + ' to verify', 'y') : '') + '</span>']; }), { empty: 'Every student has every document. 🎉' }) + '</section><section class="card"><h2>Safe-keeping</h2><p class="small">Aadhaar copies open only for the Principal, VP and Office. Teachers cannot see documents. Every view and download is logged (DPDP). When a child leaves, papers are kept as per the rules, then deleted.</p></section></div></div>';
      E.studentPicker($('#pk', v), function (s) { S.docSid = s.id; one(s.id); }, 'Find a student — admission no. or name');
      $$('[data-s]', v).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); one(a.getAttribute('data-s')); }; });
      if (S.docSid) one(S.docSid);
      function one(sid) {
        E.call('docs.student', { studentId: sid }).then(function (d) {
          $('#sd', v).innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + esc(d.student.name) + ' · ' + esc(d.student.className) + ' · Adm. ' + esc(d.student.admissionNo) + '</h2><button class="btn small" id="zip">Download all (ZIP)</button></div>' +
            E.table(['Document', 'Status', 'Added', '', ''], d.kinds.map(function (k) { var st = DST[k.status] || [k.status, '']; return [esc(k.name) + (k.required ? '' : ' <span class="muted small">(if needed)</span>'), E.pill(st[0], st[1]) + (k.verifiedBy ? ' <span class="muted small">by ' + esc(k.verifiedBy) + '</span>' : ''), k.at ? E.d(k.at) : '—', k.id && k.status !== 'not_needed' ? (k.canView ? '<button class="btn small" data-view="' + k.id + '">View</button>' : '<span class="muted small">masked</span>') : '', '<label class="btn small" style="cursor:pointer">Scan / upload<input type="file" accept="image/*,application/pdf" capture="environment" data-up="' + k.kind + '" hidden></label>' + (k.status === 'uploaded' ? ' <button class="btn small green" data-ver="' + k.kind + '">Verify</button>' : '') + (k.status === 'missing' ? ' <button class="btn small ghost" data-nn="' + k.kind + '">Not needed</button>' : '')]; })) + '</section>';
          $$('[data-up]', v).forEach(function (i) { i.onchange = function () { var f = i.files[0]; if (!f) return; shrink(f, 2000).then(function (x) { return E.call('docs.upload', { studentId: sid, kind: i.getAttribute('data-up'), file: x }, null, 'Uploaded'); }).then(function () { one(sid); }).catch(function (r) { E.toast(r.error || 'Upload failed'); }); }; });
          $$('[data-ver]', v).forEach(function (b) { b.onclick = function () { E.call('docs.status', { studentId: sid, kind: b.getAttribute('data-ver'), status: 'verified' }, b, 'Verified').then(function () { one(sid); }); }; });
          $$('[data-nn]', v).forEach(function (b) { b.onclick = function () { E.call('docs.status', { studentId: sid, kind: b.getAttribute('data-nn'), status: 'not_needed' }, b, 'Marked not needed').then(function () { one(sid); }); }; });
          $$('[data-view]', v).forEach(function (b) { b.onclick = function () { E.call('docs.file', { id: b.getAttribute('data-view') }, b).then(function (f) { openData(f.mime, f.data); }); }; });
          $('#zip', v).onclick = function () { var b = this, have = d.kinds.filter(function (k) { return k.id && k.canView && k.status !== 'not_needed'; }); if (!have.length) { E.toast('No document uploaded yet.'); return; }
            Promise.all(have.map(function (k) { return E.call('docs.file', { id: k.id }).then(function (f) { var bin = atob(f.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return { name: k.name.replace(/[^\w]+/g, '-') + (/pdf/.test(f.mime) ? '.pdf' : '.jpg'), data: a }; }); })).then(function (files) { var blob = new Blob([window.XLSX_MINI.zip(files)], { type: 'application/zip' }), l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'documents-' + d.student.admissionNo + '.zip'; l.click(); }); };
        }).catch(function (r) { E.fail($('#sd', v), r); });
      }
    }).catch(function (r) { E.fail(v, r); });
  };

  /* ---------- online classes ---------- */
  VIEWS.online = function (v) {
    var date = S.olDate || E.today(), office = S.user.superAdmin || ['sa', 'pr', 'ad', 'of'].indexOf(S.user.kind) >= 0;
    Promise.all([E.call('online.list', { date: date }), E.call('exams.mine', {}).catch(function () { return []; })]).then(function (x) {
      var d = x[0], mine = [];
      x[1].forEach(function (c) { c.subjects.forEach(function (s) { mine.push([c.sectionId + '|' + s.id, c.name + ' · ' + s.name]); }); });
      v.innerHTML = E.page('Teaching', 'Online classes — Google Meet / Zoom', '<input type="date" id="od" value="' + date + '" style="width:auto">', 'No video of our own — classes run on Google Meet or Zoom. The ERP puts the link on the right period, tells the parents 5 minutes before, and keeps the record.') +
        '<div class="grid g3" style="gap:12px;align-items:start"><section class="card"><h2>1 · The class link (once)</h2><p class="muted small">Make the Meet from the school Gmail (or your own) — or a Zoom meeting — and paste the link once. The same link is kept for the whole term.</p>' + E.fld('Class & subject', '<select id="lc">' + E.opt(mine) + '</select>') + E.fld('Meet or Zoom link', '<input id="lu" placeholder="https://meet.google.com/…">') + '<button class="btn" id="ls">Save link</button>' + (d.links.length ? '<div style="margin-top:10px">' + d.links.map(function (l) { return '<div class="small" style="padding:4px 0;border-bottom:1px solid #f1e9e3"><b>' + esc(l.name) + '</b><br><span class="muted">' + esc(l.platform) + ' · ' + esc(l.url) + '</span></div>'; }).join('') + '</div>' : '') + '</section>' +
        '<section class="card"><h2>2 · Put a class online</h2>' + E.fld('Class & subject', '<select id="pc">' + E.opt(mine) + '</select>') + '<div class="grid g2" style="gap:8px">' + E.fld('Starts', '<input type="time" id="ps" value="10:00">') + E.fld('Ends', '<input type="time" id="pe" value="10:40">') + '</div><label class="tickrow"><input type="checkbox" id="pn" checked style="width:auto">Tell parents (app alert 5 min before, if the alert is on)</label><button class="btn primary" id="pg">Put online</button>' +
        (office ? '<hr style="margin:14px 0;border:0;border-top:1px solid #eee5df"><h2>Online day (whole school)</h2><p class="muted small">Every timetable period of ' + E.d(date) + ' goes online with each class’s saved link.</p>' + E.fld('Period times (one per line)', '<textarea id="ptimes" rows="7">08:00-08:40\n08:40-09:20\n09:20-10:00\n10:20-11:00\n11:00-11:40\n11:40-12:20\n12:20-13:00</textarea>') + '<button class="btn" id="pday">Put the whole day online</button>' : '') + '</section>' +
        '<section class="card"><h2>' + (date === E.today() ? 'Today' : E.d(date)) + '</h2>' + (d.classes.map(function (o) { return '<div style="padding:8px 0;border-bottom:1px solid #f1e9e3"><div class="row" style="justify-content:space-between"><b>' + esc(o.start) + (o.end ? '–' + esc(o.end) : '') + ' · ' + esc(o.subject) + '</b>' + E.pill(o.status === 'held' ? 'Held' : 'Planned', o.status === 'held' ? 'g' : 'y') + '</div><div class="muted small">' + esc(o.section) + ' · ' + esc(o.platform) + ' · ' + esc(o.teacher) + ' · ' + o.joined + ' joined</div><div class="row" style="gap:6px;margin-top:4px"><a class="btn small" target="_blank" rel="noopener" href="' + esc(o.url) + '">Open</a><button class="btn small" data-att="' + o.id + '">Attendance</button><button class="btn small ghost" data-cx="' + o.id + '">Cancel</button></div></div>'; }).join('') || '<p class="muted">No online class on this day.</p>') + '</section></div>' +
        '<section class="card" style="margin-top:12px"><p class="small"><b>After the class:</b> attendance = children who tapped “Join” in the parent app (with time); the teacher ticks / corrects at the end · the recording link, if the teacher recorded, goes to that day’s LMS page · the Principal sees which periods were held online and how many joined.</p></section>';
      $('#od', v).onchange = function () { S.olDate = this.value; VIEWS.online(v); };
      $('#ls', v).onclick = function () { var k = $('#lc', v).value.split('|'); E.call('online.link', { sectionId: k[0], subjectId: k[1], url: $('#lu', v).value.trim() }, this, 'Link saved').then(function () { VIEWS.online(v); }); };
      $('#pg', v).onclick = function () { var k = $('#pc', v).value.split('|'); E.call('online.put', { date: date, sectionId: k[0], subjectId: k[1], start: $('#ps', v).value, end: $('#pe', v).value, notify: $('#pn', v).checked }, this, 'Put online').then(function () { VIEWS.online(v); }); };
      if ($('#pday', v)) $('#pday', v).onclick = function () { E.call('online.put', { date: date, allDay: true, times: $('#ptimes', v).value.split('\n').map(function (t) { return t.trim(); }) }, this).then(function (r) { E.infoBox('Online day', '<p>' + r.made + ' periods put online.</p>' + (r.withoutLink.length ? '<p class="note bad small">No link saved yet for: ' + r.withoutLink.map(esc).join(', ') + '</p>' : '')); VIEWS.online(v); }); };
      $$('[data-cx]', v).forEach(function (b) { b.onclick = function () { E.call('online.cancel', { id: b.getAttribute('data-cx') }, b, 'Cancelled').then(function () { VIEWS.online(v); }); }; });
      $$('[data-att]', v).forEach(function (b) { b.onclick = function () { att(b.getAttribute('data-att')); }; });
    }).catch(function (r) { E.fail(v, r); });
    function att(id) {
      E.call('online.attendance', { id: id }).then(function (a) {
        var m = E.modal('Online attendance — ' + a.class.section + ' · ' + a.class.subject, '<p class="muted small">Ticked = joined from the parent app. Correct it if needed.</p>' + E.table(['Roll', 'Student', 'Joined at', 'Present'], a.rows.map(function (r) { return [esc(r.rollNo), esc(r.name), r.joinedAt ? E.dt(r.joinedAt) : '—', '<input type="checkbox" data-p="' + r.studentId + '" style="width:auto"' + (r.present ? ' checked' : '') + '>']; })) + E.fld('Recording link (optional — goes to the LMS)', '<input id="rec" value="' + esc(a.class.recording || '') + '" placeholder="https://drive.google.com/…">'), [['save', 'Save', 'primary']], true);
        m.on('save', function (b) { E.call('online.attendance', { id: id, save: true, present: $$('[data-p]', m).map(function (c) { return { studentId: c.getAttribute('data-p'), present: c.checked }; }), recording: $('#rec', m).value.trim() }, b, 'Saved').then(function () { m.close(); VIEWS.online(v); }).catch(function (r) { m.err(r.error); }); });
      });
    }
  };
})();
