/* CCDS ERP — shared building blocks for the module screens (28 Dec 2026). */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var esc = E.esc, $ = E.$, $$ = E.$$;

  E.L = function () { return E.S.boot.lookups; };
  E.opt = function (list, cur, blank) { return (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); };
  E.classOpts = function () { return E.L().classes.map(function (c) { return [c.id, c.name]; }); };
  E.secOpts = function (classId) { return E.L().sections.filter(function (x) { return x.classId === classId; }).map(function (x) { return [x.id, x.name]; }); };
  E.allSections = function () {
    var cls = {}; E.L().classes.forEach(function (c) { cls[c.id] = c; });
    return E.L().sections.filter(function (s) { return cls[s.classId]; }).sort(function (a, b) { return (cls[a.classId].order - cls[b.classId].order) || String(a.name).localeCompare(String(b.name)); }).map(function (s) { return [s.id, cls[s.classId].name + ' – ' + s.name]; });
  };
  E.page = function (sub, title, actions, lead) {
    return '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">' + esc(sub) + '</div><h1>' + esc(title) + '</h1>' + (lead ? '<p class="muted small" style="margin:4px 0 0;max-width:780px">' + lead + '</p>' : '') + '</div><div class="row">' + (actions || '') + '</div></section>';
  };
  E.tabs = function (list, cur, id) { return '<div class="seg tabs" id="' + (id || 'tabs') + '" role="tablist">' + list.map(function (t) { return '<button role="tab" data-tab="' + esc(t[0]) + '" class="' + (t[0] === cur ? 'on' : '') + '">' + esc(t[1]) + (t[2] != null ? ' <span class="cnt">' + esc(t[2]) + '</span>' : '') + '</button>'; }).join('') + '</div>'; };
  E.onTabs = function (root, fn, id) { $$('#' + (id || 'tabs') + ' [data-tab]', root).forEach(function (b) { b.onclick = function () { fn(b.getAttribute('data-tab')); }; }); };
  E.table = function (cols, rows, opts) {
    opts = opts || {};
    if (!rows.length) return '<div class="muted" style="padding:14px 4px">' + esc(opts.empty || 'Nothing here yet.') + '</div>';
    return '<div class="tablebox"><table' + (opts.cls ? ' class="' + opts.cls + '"' : '') + '><thead><tr>' + cols.map(function (c) { return '<th' + (/^(₹|No\.|Qty|Marks|%|Days)/.test(c) ? ' class="num"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr' + (r.attrs ? ' ' + r.attrs : '') + '>' + (r.cells || r).map(function (c) { return '<td>' + (c == null ? '' : c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  };
  E.tiles = function (list) { return '<div class="tiles">' + list.map(function (t) { return '<div class="tile' + (t[2] ? ' ' + t[2] : '') + '"><div class="muted small">' + esc(t[0]) + '</div><b>' + esc(t[1]) + '</b>' + (t[3] ? '<div class="muted small">' + esc(t[3]) + '</div>' : '') + '</div>'; }).join('') + '</div>'; };
  E.pill = function (text, tone) { return '<span class="pill ' + (tone || '') + '">' + esc(text) + '</span>'; };
  E.fail = function (v, r) { v.innerHTML = '<div class="card">' + esc(r.error || 'Something went wrong.') + '</div>'; };
  E.call = function (action, data, btn, okMsg) {
    if (btn) E.busy(btn, true);
    return E.api(action, data).then(function (r) { if (btn) E.busy(btn, false); if (!r.ok) { E.toast(r.error); throw r; } if (okMsg) E.toast(okMsg); return r.data; });
  };
  E.form = function (root) { var o = {}; $$('[name]', root).forEach(function (i) { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value; }); return o; };
  E.modal = function (title, html, buttons, wide) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="card' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">' + esc(title) + '</h2><button class="btn ghost" data-x="1" aria-label="Close">✕</button></div><div class="mbody">' + html + '</div><div class="err" data-err></div><div class="row" style="justify-content:flex-end;margin-top:14px">' + (buttons || []).map(function (b) { return '<button class="btn ' + (b[2] || '') + '" data-b="' + esc(b[0]) + '">' + esc(b[1]) + '</button>'; }).join('') + '</div></div>';
    document.body.appendChild(m);
    m.close = function () { m.remove(); };
    m.err = function (t) { $('[data-err]', m).textContent = t || ''; };
    $('[data-x]', m).onclick = m.close;
    m.on = function (key, fn) { var b = $('[data-b="' + key + '"]', m); if (b) b.onclick = function () { fn(b); }; return m; };
    return m;
  };
  E.ask = function (title, fields, okLabel) {
    return new Promise(function (resolve) {
      var m = E.modal(title, '<div class="grid g2" style="gap:10px">' + fields + '</div>', [['no', 'Cancel'], ['ok', okLabel || 'Save', 'primary']]);
      m.on('no', function () { m.close(); resolve(null); });
      m.on('ok', function () { var f = E.form(m); m.close(); resolve(f); });
    });
  };
  E.fld = function (label, input, wide) { return '<label' + (wide ? ' style="grid-column:1/-1"' : '') + '>' + esc(label) + input + '</label>'; };
  E.inp = function (name, val, attrs) { return '<input name="' + name + '" value="' + esc(val == null ? '' : val) + '"' + (attrs ? ' ' + attrs : '') + '>'; };
  E.wa = function (mobile, text) { var m = String(mobile || '').replace(/\D/g, '').slice(-10); return m ? 'https://wa.me/91' + m + '?text=' + encodeURIComponent(text) : ''; };
  E.d = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : iso; };
  E.dt = function (iso) { if (!iso) return ''; try { return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } };
  /** Reads a picked file; photos are shrunk (longest side maxPx) and saved as JPEG. */
  E.readFile = function (file, maxPx, quality) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = reject;
      if (!/^image\//.test(file.type) || !maxPx) { fr.onload = function () { resolve({ name: file.name, mime: file.type || 'application/octet-stream', data: fr.result }); }; fr.readAsDataURL(file); return; }
      fr.onload = function () {
        var img = new Image();
        img.onload = function () { var k = Math.min(1, maxPx / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve({ name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', quality || 0.82) }); };
        img.onerror = reject; img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };
  E.xlsx = function (file, sheet, columns, rows, textCols) { if (!window.XLSX_MINI) { E.toast('Excel writer not loaded.'); return; } window.XLSX_MINI.download(file, sheet, columns, rows, textCols); };
  E.signinHelp = function (root) {
    /* Sign-in pages (30 Dec 2026): an eye to show / hide the password, and the Sign in button stays off until the
       Privacy Policy / DPDP box is ticked. */
    root = root || document;
    Array.prototype.slice.call(root.querySelectorAll('input[type=password]')).forEach(function (inp) {
      if (inp.getAttribute('data-eye')) return; inp.setAttribute('data-eye', '1');
      var box = document.createElement('span'); box.className = 'pwbox'; inp.parentNode.insertBefore(box, inp); box.appendChild(inp);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pweye'; b.setAttribute('aria-label', 'Show password'); b.title = 'Show password';
      var eye = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
      var shut = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.9 17.9A10.1 10.1 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M1 1l22 22"/></svg>';
      b.innerHTML = eye;
      b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = show ? shut : eye; b.title = show ? 'Hide password' : 'Show password'; b.setAttribute('aria-label', b.title); inp.focus(); };
      box.appendChild(b);
    });
    var ag = root.querySelector('input[name=agree], #ag'), go = root.querySelector('#go');
    if (ag && go && !ag.getAttribute('data-gate')) {
      ag.setAttribute('data-gate', '1');
      var set = function () { go.disabled = !ag.checked; go.classList.toggle('gated', !ag.checked); go.title = ag.checked ? '' : 'Tick the box above to sign in'; };
      ag.addEventListener('change', set); set();
    }
  };
  E.qr = function (text, cell) { if (!window.qrcode) return ''; var q = window.qrcode(0, 'M'); q.addData(String(text)); q.make(); return q.createSvgTag({ cellSize: cell || 3, margin: 0, scalable: true }); };
  E.logo = function () { return new URL('logo.png', location.href).href; };
  /** School header used on every printed page. */
  E.letterhead = function (school, opts) {
    opts = opts || {};
    return '<div class="lh"><img src="' + E.logo() + '" alt=""><div class="lh-t"><div class="lh-n">' + esc(school.name || 'CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL') + '</div><div class="lh-a">' + esc(String(school.address || '').toUpperCase()) + '</div><div class="lh-s">' + esc(school.tagline || '') + '</div>' +
      (opts.codes !== false ? '<div class="lh-c">Affiliation No. <b>' + esc(school.affiliation) + '</b> | School Code <b>' + esc(school.schoolCode) + '</b>' + (opts.udise !== false ? ' | UDISE No. <b>' + esc(school.udise) + '</b>' : '') + '</div>' : '') + '</div>' + (opts.right || '') + '</div>';
  };
  var PRINT_CSS = '@page{size:A4 ' + '%O%' + ';margin:10mm}*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;color:#1A1414;margin:0;font-size:12.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.lh{display:flex;align-items:center;gap:14px}.lh img{width:74px;height:74px}.lh-t{flex:1;text-align:center}.lh-n{font:900 22px Montserrat,Arial;letter-spacing:.01em}.lh-a{color:#B3141B;font-weight:800;font-size:12px;margin-top:2px}.lh-s{font-size:11.5px;margin-top:2px}.lh-c{font-size:11.5px;margin-top:2px}.lh-c b{color:#B3141B}' +
    '.band{background:#1A1414;color:#fff;text-align:center;font:800 15px Montserrat,Arial;letter-spacing:.08em;padding:8px;margin:10px -2px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cfc6c0;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f3eeea;font-size:11.5px}.num{text-align:right}.muted{color:#776}.sig{display:flex;justify-content:space-between;margin-top:46px}.sig div{border-top:1px solid #1A1414;padding-top:4px;min-width:150px;text-align:center;font-weight:700}.pb{page-break-after:always}.pb:last-child{page-break-after:auto}h2{font-size:15px;margin:12px 0 6px}';
  /** Opens a print window with the given pages (HTML) and extra CSS. */
  E.printDoc = function (title, html, css, landscape) {
    var w = window.open('', '_blank');
    if (!w) { E.toast('Allow pop-ups to print.'); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Montserrat:wght@800;900&family=Merriweather:ital@0;1&display=swap" rel="stylesheet"><style>' + PRINT_CSS.replace('%O%', landscape ? 'landscape' : 'portrait') + (css || '') + '</style></head><body>' + html + '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>');
    w.document.close();
  };
  E.money = function (n) { return E.rs(n); };
  E.staffList = function () { return E.call('staff.list', {}).catch(function () { return []; }); };
  /** Simple student picker (search box → callback(student)). */
  E.studentPicker = function (root, onPick, placeholder, action) {
    root.innerHTML = '<div class="search inline"><input placeholder="' + esc(placeholder || 'Admission no., name or mobile') + '" autocomplete="off"><div class="results" hidden></div></div>';
    var q = $('input', root), box = $('.results', root), t;
    q.oninput = function () {
      clearTimeout(t); var v = q.value.trim(); if (v.length < 2) { box.hidden = true; return; }
      t = setTimeout(function () { E.api(action || 'students.search', { q: v }).then(function (r) {
        if (!r.ok) return; box.hidden = false;
        box.innerHTML = r.data.length ? r.data.map(function (s) { return '<button data-id="' + esc(s.id) + '"><b>' + esc(s.admissionNo) + '</b><span>' + esc(s.name) + '<br><span class="muted small">' + esc((s.className || '') + (s.section ? '-' + s.section : '')) + ' · ' + esc(s.fatherName || '') + '</span></span></button>'; }).join('') : '<div style="padding:12px" class="muted">No student found.</div>';
        $$('button', box).forEach(function (b) { b.onclick = function () { box.hidden = true; q.value = ''; onPick(r.data.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]); }; });
      }); }, 220);
    };
  };
  /** A drop-down list with ticks, Select all and Deselect all (Defaulters months, fee heads). Nothing ticked = all. */
  E.multiPick = function (id, items, picked, allLabel) {
    picked = picked || [];
    var lab = function () { return !picked.length || picked.length === items.length ? (allLabel || 'All') : picked.length <= 3 ? items.filter(function (x) { return picked.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join(', ') : picked.length + ' chosen'; };
    return '<details class="mpick" id="' + id + '"><summary><span>' + esc(lab()) + '</span><b>▾</b></summary><div class="mpbox"><div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn small primary" data-mall>Select all</button><button type="button" class="btn small" data-mnone>Deselect all</button></div>' +
      items.map(function (x) { return '<label class="mpi"><input type="checkbox" value="' + esc(x[0]) + '"' + (picked.indexOf(x[0]) >= 0 ? ' checked' : '') + '> ' + esc(x[1]) + '</label>'; }).join('') + '</div></details>';
  };
  /** Wires a multiPick; returns a function giving the ticked values ([] when all or none are ticked = no filter). */
  E.multiWire = function (root, id, allLabel, onChange) {
    var el = root.querySelector('#' + id); if (!el) return function () { return []; };
    var boxes = function () { return Array.prototype.slice.call(el.querySelectorAll('input[type=checkbox]')); };
    var val = function () { var b = boxes(), on = b.filter(function (x) { return x.checked; }); return on.length === b.length ? [] : on.map(function (x) { return x.value; }); };
    var show = function () { var b = boxes(), on = b.filter(function (x) { return x.checked; }); el.querySelector('summary span').textContent = !on.length || on.length === b.length ? (allLabel || 'All') : on.length <= 3 ? on.map(function (x) { return x.parentNode.textContent.trim(); }).join(', ') : on.length + ' chosen'; if (onChange) onChange(val()); };
    el.querySelector('[data-mall]').onclick = function () { boxes().forEach(function (x) { x.checked = true; }); show(); };
    el.querySelector('[data-mnone]').onclick = function () { boxes().forEach(function (x) { x.checked = false; }); show(); };
    boxes().forEach(function (x) { x.onchange = show; });
    document.addEventListener('click', function (e) { if (el.open && !el.contains(e.target)) el.open = false; });
    return val;
  };
  /** Discipline / behaviour entry for one child (Student life and the Discipline register). */
  E.noteForm = function (studentId, studentName, meta) {
    var sev = meta.severities || [['minor', 'Minor'], ['serious', 'Serious'], ['very', 'Very serious']];
    return E.ask('Entry for ' + studentName,
      E.fld('Kind', '<select name="kind">' + E.opt(meta.kinds, 'behaviour') + '</select>') + E.fld('How serious (not for Good)', '<select name="severity">' + E.opt(sev, 'minor') + '</select>') +
      E.fld('Date', E.inp('date', E.today(), 'type="date"')) + E.fld('Where (optional)', E.inp('place', '', 'placeholder="Class, playground, bus…"')) +
      E.fld('What happened (500 letters)', '<textarea name="note" maxlength="500" rows="3"></textarea>', true) +
      E.fld('Action taken', '<select name="action">' + E.opt((meta.actions || []).map(function (a) { return [a, a]; }), '', '—') + '</select>', true) +
      '<label class="row" style="gap:6px;color:var(--ink);grid-column:1/-1"><input type="checkbox" name="informParent" style="width:auto"> Inform parent — it shows in the parent app with a notification</label>', 'Save').then(function (f) {
      if (!f) return null; f.studentId = studentId; return E.call('life.addNote', f, null, f.informParent ? 'Saved and sent to the parent' : 'Saved');
    });
  };

  /* Every list table can be sorted: click a column heading (again to reverse). Numbers, ₹ amounts, % and dates
     (dd-mm-yyyy) sort as values; rows that span the whole table (totals, "nothing here") stay at the bottom. */
  (function () {
    var hit = function (t) { var th = t && t.closest && t.closest('th'); if (!th) return null; var tb = th.closest('table'); if (!tb || tb.classList.contains('nosort') || !tb.closest('.tablebox') || !th.closest('thead')) return null; return { th: th, table: tb }; };
    var val = function (td) {
      var s = (td ? td.textContent : '').trim(), m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
      if (m) return { n: Number(m[3] + ('0' + m[2]).slice(-2) + ('0' + m[1]).slice(-2)) };
      var c = s.replace(/[₹,%\s]/g, ''); if (c !== '' && /^-?\d+(\.\d+)?$/.test(c)) return { n: Number(c) };
      return { s: s.toLowerCase() };
    };
    document.addEventListener('mouseover', function (e) { var h = hit(e.target); if (h && !h.th.classList.contains('sortable') && h.th.textContent.trim()) { h.th.classList.add('sortable'); h.th.title = h.th.title || 'Click to sort'; } });
    document.addEventListener('click', function (e) {
      var h = hit(e.target); if (!h || !h.th.textContent.trim() || e.target.closest('button,a,input,select')) return;
      var row = h.th.parentNode, idx = Array.prototype.indexOf.call(row.children, h.th), body = h.table.tBodies[0]; if (!body || idx < 0) return;
      var dir = h.th.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
      Array.prototype.forEach.call(row.children, function (x) { x.removeAttribute('aria-sort'); });
      h.th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
      var rows = Array.prototype.slice.call(body.rows), keep = rows.filter(function (r) { return r.cells.length === 1 || r.querySelector('td[colspan]'); }), list = rows.filter(function (r) { return keep.indexOf(r) < 0; });
      list.sort(function (a, b) { var x = val(a.cells[idx]), y = val(b.cells[idx]); if (x.n != null && y.n != null) return (x.n - y.n) * dir; if (x.n != null) return -1 * dir; if (y.n != null) return dir; return (x.s || '').localeCompare(y.s || '', 'en', { numeric: true }) * dir; });
      list.concat(keep).forEach(function (r) { body.appendChild(r); });
    });
  })();
})();
