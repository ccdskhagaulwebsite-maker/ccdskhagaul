/* CCDS ERP — CBSE / UDISE+ / APAAR exports, stock & assets, data privacy, online payments & receipt tools,
   certificates (TC, conduct, bonafide, fee, tax) with alumni and online requests, promotion & new session. */
(function () {
  'use strict';
  var E = window.ERP; if (!E) return;
  var S = E.S, esc = E.esc, $ = E.$, $$ = E.$$, VIEWS = E.VIEWS, can = E.can;
  var heads = function () { return S.user.superAdmin || S.user.kind === 'ad'; };

  /* ---------- exports ---------- */
  VIEWS.exports = function (v) {
    var tab = S.exTab || 'all';
    v.innerHTML = E.page('School', 'CBSE, UDISE+ & APAAR — files ready to upload', '', 'Everything is taken from the student and staff records already in the ERP — no retyping. The ERP checks for missing or wrong fields first, then gives the file in the format the CBSE / UDISE+ portals take.') + E.tabs([['all', 'All files'], ['reg', 'CBSE registration (IX & XI)'], ['loc', 'List of Candidates (X & XII)'], ['udise', 'UDISE+'], ['apaar', 'APAAR']], tab) + '<div id="eb"></div>';
    E.onTabs(v, function (t) { S.exTab = t; VIEWS.exports(v); });
    var b = $('#eb', v);
    /* Approved design "CBSE & govt exports": one card per file with a Ready / Fix badge, then what to fix. */
    if (tab === 'all') Promise.all([E.call('exports.cbse', { kind: 'reg' }), E.call('exports.cbse', { kind: 'loc' }), E.call('exports.udise', {}), E.call('exports.apaar', {})].map(function (p) { return p.catch(function () { return null; }); })).then(function (x) {
      var cards = [['reg', x[0], 'CBSE registration ' + E.S.boot.settings.currentSession, 'Class IX & XI registration for CBSE'], ['loc', x[1], 'List of Candidates (LOC)', 'Class X & XII — board exam'], ['udise', x[2], 'UDISE+ ' + E.S.boot.settings.currentSession, 'Students, enrolment by class'], ['apaar', x[3], 'APAAR IDs', 'Status for every child']];
      b.innerHTML = '<div class="grid g4" style="gap:12px">' + cards.map(function (c) { var d = c[1]; if (!d) return '<section class="card"><b>' + esc(c[2]) + '</b><p class="muted small">Not available for your login.</p></section>'; var miss = d.missing ? d.missing.length : 0, n = d.rows ? d.rows.length : 0, extra = c[0] === 'apaar' ? Object.keys(d.counts).map(function (k) { return k + ' ' + d.counts[k]; }).join(' · ') : n + ' ' + (c[0] === 'udise' ? 'students' : 'candidates');
        return '<section class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><b>' + esc(c[2]) + '</b>' + (miss ? E.pill('Fix ' + miss, 'y') : E.pill('Ready', 'g')) + '</div><div class="muted small">' + esc(c[3]) + '</div><div class="small" style="margin:6px 0">' + esc(extra) + (miss ? '<br><span style="color:#9a6400">' + miss + ' children need a detail</span>' : '') + '</div><div class="row"><button class="btn small" data-see="' + c[0] + '">See list</button>' + (c[0] !== 'apaar' ? '<button class="btn small primary" data-dl="' + c[0] + '">Download .xlsx</button>' : '') + '</div></section>'; }).join('') + '</div>';
      var allMiss = []; [x[0], x[1], x[2]].forEach(function (d) { if (d && d.missing) d.missing.forEach(function (m) { if (!allMiss.some(function (y) { return y.studentId === m.studentId; })) allMiss.push(m); }); });
      b.innerHTML += allMiss.length ? '<section class="card" style="margin-top:12px"><h2>Fix before download</h2>' + E.table(['Student', 'Class', 'Missing', ''], allMiss.map(function (m) { return ['<b>' + esc(m.name) + '</b>', esc(m.className), '<span style="color:var(--red)">' + esc(m.missing.join(', ')) + '</span>', '<a class="btn small" href="#/student?id=' + m.studentId + '">Open</a>']; })) + '</section>' : '<div class="note ok" style="margin-top:12px">Everything is filled in. All files are ready.</div>';
      $$('[data-see]', b).forEach(function (y) { y.onclick = function () { S.exTab = y.getAttribute('data-see'); VIEWS.exports(v); }; });
      $$('[data-dl]', b).forEach(function (y) { y.onclick = function () { var k = y.getAttribute('data-dl'), d = x[k === 'reg' ? 0 : k === 'loc' ? 1 : 2]; E.xlsx(k === 'udise' ? 'UDISE+ student data' : d.title, k === 'reg' ? 'Registration' : k === 'loc' ? 'LOC' : 'Students', d.columns, d.rows, d.textColumns); }; });
    });
    var missing = function (m) { return m.length ? '<section class="card"><h2>' + m.length + ' children with missing details</h2>' + E.table(['Student', 'Class', 'Missing', ''], m.map(function (x) { return ['<b>' + esc(x.name) + '</b>', esc(x.className), '<span style="color:var(--red)">' + esc(x.missing.join(', ')) + '</span>', '<a class="btn small" href="#/student?id=' + x.studentId + '">Open</a>']; })) + '</section>' : '<div class="note ok">Everything is filled in. Ready to download.</div>'; };
    if (tab === 'reg' || tab === 'loc') E.call('exports.cbse', { kind: tab }).then(function (d) { b.innerHTML = missing(d.missing) + '<section class="card"><div class="row" style="justify-content:space-between"><h2>' + esc(d.title) + ' — ' + d.rows.length + ' candidates</h2><button class="btn primary" id="dl">Download .xlsx</button></div>' + E.table(d.columns.slice(0, 9), d.rows.slice(0, 50).map(function (r) { return d.columns.slice(0, 9).map(function (c) { return esc(r[c]); }); })) + '</section>'; $('#dl', b).onclick = function () { E.xlsx(d.title, tab === 'reg' ? 'Registration' : 'LOC', d.columns, d.rows, d.textColumns); }; }).catch(function (r) { E.fail(b, r); });
    if (tab === 'udise') E.call('exports.udise', {}).then(function (d) { b.innerHTML = missing(d.missing) + '<section class="card"><div class="row" style="justify-content:space-between"><h2>Enrolment</h2><button class="btn primary" id="dl">Download student data .xlsx</button></div>' + E.table(['Class', 'Boys', 'Girls', 'General', 'SC', 'ST', 'OBC', 'CWSN', 'Minority', 'With PEN', 'With APAAR'], d.enrolment.map(function (e) { return [esc(e.className), e.boys, e.girls, e.gen, e.sc, e.st, e.obc, e.cwsn, e.minority, e.withPen, e.withApaar]; })) + '</section>'; $('#dl', b).onclick = function () { E.xlsx('UDISE+ student data', 'Students', d.columns, d.rows, d.textColumns); }; }).catch(function (r) { E.fail(b, r); });
    if (tab === 'apaar') E.call('exports.apaar', {}).then(function (d) { b.innerHTML = E.tiles(Object.keys(d.counts).map(function (k) { return [k, d.counts[k], k === 'Has APAAR' ? 'g' : k === 'Parent refused' ? 'r' : '']; })) + '<section class="card"><div class="row" style="justify-content:space-between"><h2>Students</h2><button class="btn" id="ps">Paste APAAR / PEN from the portal</button></div>' + E.table(['Adm. no.', 'Name', 'Class', 'PEN', 'APAAR', 'Status'], d.rows.map(function (r) { return [esc(r.admissionNo), esc(r.name), esc(r.className), esc(r.pen), esc(r.apaar), E.pill(r.status, r.status === 'Has APAAR' ? 'g' : r.status === 'Ready to generate' ? 'b' : 'y')]; })) + '</section>';
      $('#ps', b).onclick = function () { E.ask('Paste from the portal', E.fld('One line each: admission no. (or PEN), APAAR ID, PEN', '<textarea name="text" rows="8" placeholder="3002, 123456789012, 2026123456"></textarea>', true), 'Update').then(function (f) { if (f) E.call('exports.pasteIds', f).then(function (r) { E.toast(r.updated + ' updated' + (r.notFound.length ? ' · not found: ' + r.notFound.join(', ') : '')); VIEWS.exports(v); }); }); };
    }).catch(function (r) { E.fail(b, r); });
  };

  /* ---------- stock & assets ---------- */
  VIEWS.stock = function (v) {
    var tab = S.skTab || 'items';
    E.call('stock.registers', {}).then(function (R) {
      var regs = R.registers, reg = S.skReg || '', regName = function (id) { return (regs.filter(function (r) { return r.id === id; })[0] || {}).name || ''; };
      var tabs = [['items', 'Items'], ['buy', 'Purchase bills'], ['reg', 'Stock register'], ['req', 'Requests'], ['assets', 'Assets'], ['mine', 'Ask for items']].concat(R.canEdit ? [['setup', 'Registers & in-charges']] : []);
      if (!R.all) tabs = tabs.filter(function (t) { return ['buy', 'setup'].indexOf(t[0]) < 0; });
      v.innerHTML = E.page('School', tab === 'assets' ? 'Assets register' : 'Stock registers', '', 'One register for each room. A purchase bill puts each item into its register, lasting items into Assets, and the bill into Accounts.') +
        (['items', 'reg', 'buy'].indexOf(tab) >= 0 ? '<div class="chips" style="margin-bottom:10px"><button class="chip' + (!reg ? ' on' : '') + '" data-rg="">All registers</button>' + regs.map(function (r) { return '<button class="chip' + (reg === r.id ? ' on' : '') + '" data-rg="' + r.id + '">' + esc(r.name) + (r.low ? ' <b class="pill r" style="margin-left:4px">' + r.low + '</b>' : '') + (R.mine.indexOf(r.id) >= 0 ? ' ★' : '') + '</button>'; }).join('') + '</div>' : '') +
        E.tabs(tabs, tab) + '<div id="kb"></div>';
      E.onTabs(v, function (t) { S.skTab = t; VIEWS.stock(v); });
      $$('[data-rg]', v).forEach(function (x) { x.onclick = function () { S.skReg = x.getAttribute('data-rg'); VIEWS.stock(v); }; });
      var b = $('#kb', v);
      if (tab === 'items') stockItems(v, b, R, reg, regName);
      if (tab === 'buy') purchases(v, b, R, reg);
      if (tab === 'setup') regSetup(v, b, R);
      if (tab === 'reg') { b.innerHTML = '<section class="card row">' + E.fld('From', '<input type="date" id="rf">') + E.fld('To', '<input type="date" id="rt" value="' + E.today() + '">') + '<button class="btn" id="rg" style="align-self:flex-end">Show</button><button class="btn" style="align-self:flex-end" onclick="window.print()">Print</button></section><div id="rr"></div>';
        var show = function () { E.call('stock.register', { from: $('#rf', b).value, to: $('#rt', b).value, registerId: reg }).then(function (d) {
          $('#rr', b).innerHTML = '<section class="card"><h2 style="margin-top:0">' + esc(reg ? regName(reg) : 'All registers') + ' · ' + E.d(d.from) + ' – ' + E.d(d.to) + '</h2>' + E.table(['Item'].concat(reg ? [] : ['Register']).concat(['Unit', 'Opening', 'Received', 'Given out', 'Used', 'Broken', 'Moved', '+ / −', 'Closing', '₹ Bought']), d.rows.map(function (r) { return ['<b>' + esc(r.item) + '</b>'].concat(reg ? [] : [esc(r.register)]).concat([esc(r.unit), r.opening, r.received, r.issued, r.used, r.broken, r.moved, (r.plus ? '+' + r.plus : '') + (r.minus ? ' −' + r.minus : ''), '<b>' + r.closing + '</b>', E.rs(r.spent)]); }), { empty: 'No entries in these dates.' }) + '<p class="muted small">Bought in these dates: <b>' + E.rs(d.spent) + '</b></p></section>';
        }).catch(function (r) { E.fail($('#rr', b), r); }); };
        $('#rg', b).onclick = show; show(); }
      stockOld(v, b, tab);
    }).catch(function (r) { E.fail(v, r); });
  };
  function stockItems(v, b, R, reg, regName) {
    var regs = R.registers, canCharge = !!(S.user.superAdmin || ['ad', 'of', 'fi'].indexOf(S.user.kind) >= 0);
    E.call('stock.list', { registerId: reg }).then(function (d) {
      b.innerHTML = E.tiles([['Items', d.items.length], ['Low / finished', d.low, d.low ? 'r' : 'g'], ['Requests waiting', d.requests, d.requests ? 'y' : ''], d.value != null ? ['Stock value', E.rs(d.value)] : ['', '']].filter(function (t) { return t[0]; })) +
        '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + esc(reg ? regName(reg) : 'All registers') + '</h2><button class="btn primary" id="ni">+ Item</button></div>' +
        E.table(['Item'].concat(reg ? [] : ['Register']).concat(['In stock', 'Keep at least', '₹ Value', '']), d.items.map(function (x) {
          return ['<b>' + esc(x.name) + '</b>' + (String(x.lasting) === 'true' ? ' ' + E.pill('lasting', '') : '')].concat(reg ? [] : [esc(regName(x.registerId || 'sr_main'))]).concat(['<b style="color:' + (x.low ? 'var(--red)' : 'inherit') + '">' + x.qty + ' ' + esc(x.unit) + '</b>', x.minQty, x.value != null ? E.rs(x.value) : '',
            '<select class="small" data-act="' + x.id + '" style="max-width:150px"><option value="">Record…</option><option value="in">Received</option><option value="issue">Given out</option><option value="use">Used up</option><option value="break">Broken / lost</option><option value="transfer">Move to another register</option><option value="adjust">Count correction</option></select>']);
        }), { empty: 'No items yet. Use “+ Item”, or enter a purchase bill.' }) + '</section>';
      $('#ni', b).onclick = function () { E.ask('New item', E.fld('Register', '<select name="registerId">' + E.opt(regs.map(function (r) { return [r.id, r.name]; }), reg || 'sr_main') + '</select>') + E.fld('Name', E.inp('name')) + E.fld('Unit', E.inp('unit', 'pcs')) + E.fld('Keep at least', E.inp('minQty', '0')) + E.fld('Opening stock', E.inp('opening', '0')) + E.fld('Rate ₹', E.inp('rate', '0')) + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="lasting" style="width:auto"> Lasting item (equipment)</label>', 'Add').then(function (f) { if (f) E.call('stock.saveItem', f, null, 'Added').then(function () { VIEWS.stock(v); }); }); };
      $$('[data-act]', b).forEach(function (sel) { sel.onchange = function () {
        var k = sel.value, it = d.items.filter(function (y) { return y.id === sel.getAttribute('data-act'); })[0]; sel.value = ''; if (!k) return;
        var title = { in: 'Received', issue: 'Given out', use: 'Used up', break: 'Broken / lost', transfer: 'Move to another register', adjust: 'Count correction (+ / −)' }[k] + ' — ' + it.name;
        var f = E.fld('Quantity (' + it.unit + ')', E.inp('qty')) + E.fld('Date', E.inp('date', E.today(), 'type="date"'));
        if (k === 'in') f += E.fld('Rate ₹', E.inp('rate')) + E.fld('Supplier', E.inp('supplier')) + E.fld('Bill no.', E.inp('bill'));
        if (k === 'issue') f += E.fld('Given to (teacher / class / department)', E.inp('to'), true);
        if (k === 'use' || k === 'adjust') f += E.fld(k === 'use' ? 'For (optional)' : 'Reason', E.inp('reason'), true);
        if (k === 'break') f += E.fld('What happened', E.inp('reason'), true) + '<div style="grid-column:1/-1"><div class="muted small">Child responsible (optional)</div><div id="bkp"></div><input type="hidden" name="studentId"></div>' + (canCharge ? E.fld('Charge to the child\u2019s fees ₹ (0 = no charge)', E.inp('charge', '0')) : '');
        if (k === 'transfer') f += E.fld('Move to', '<select name="toRegisterId">' + E.opt(regs.filter(function (r) { return r.id !== (it.registerId || 'sr_main'); }).map(function (r) { return [r.id, r.name]; }), '') + '</select>', true);
        var p = E.ask(title, f, 'Save');
        if (k === 'break') setTimeout(function () { var ms = document.querySelectorAll('.modal'), m = ms[ms.length - 1], box = m && m.querySelector('#bkp'); if (box) E.studentPicker(box, function (s) { m.querySelector('[name=studentId]').value = s.id; box.innerHTML = '<b>' + esc(s.name) + '</b> <span class="muted small">' + esc(s.className || '') + '</span>'; }, 'Name or admission no.', 'discipline.pick'); }, 60);
        p.then(function (o) { if (!o) return; o.itemId = it.id; o.kind = k; E.call('stock.move', o, null, 'Saved').then(function () { VIEWS.stock(v); }); });
      }; });
    }).catch(function (r) { E.fail(b, r); });
  }
  function purchases(v, b, R, reg) {
    var regs = R.registers;
    E.call('stock.purchases', { registerId: reg }).then(function (d) {
      b.innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Purchase bills</h2><button class="btn primary" id="nb">+ New purchase bill</button></div>' +
        E.table(['No.', 'Date', 'Shop', 'Bill no.', 'Items', '₹ Total', 'Paid', 'In Accounts', ''], d.rows.map(function (p) {
          return ['<b>' + esc(p.no) + '</b>' + (p.status === 'cancelled' ? '<br>' + E.pill('Cancelled', 'r') : ''), E.d(p.date), esc(p.party), esc(p.billNo || ''),
            '<div class="small">' + p.lines.map(function (l) { return esc(l.name) + ' × ' + l.qty + ' <span class="muted">→ ' + esc(l.registerName) + '</span>' + (l.lasting ? ' ' + E.pill('asset', '') : ''); }).join('<br>') + (p.assets.length ? '<div class="muted">Tags: ' + esc(p.assets.join(', ')) + '</div>' : '') + '</div>',
            '<b>' + E.rs(p.total) + '</b>', p.payMode === 'payable' ? E.pill('To pay', 'y') : esc(p.payMode), '<div class="small">' + p.refs.map(function (x) { return esc(x.no) + ' · ' + esc(x.head) + ' ' + E.rs(x.amount); }).join('<br>') + '</div>',
            S.user.superAdmin && p.status !== 'cancelled' ? '<button class="btn small" data-cx="' + p.id + '">Cancel</button>' : ''];
        }), { empty: 'No purchase bills yet.' }) + '<p class="muted small">Total of these bills: <b>' + E.rs(d.total) + '</b></p></section>';
      $('#nb', b).onclick = function () { purchaseForm(v, b, R, reg); };
      $$('[data-cx]', b).forEach(function (x) { x.onclick = function () { E.ask('Cancel purchase bill', E.fld('Why', E.inp('reason'), true), 'Cancel bill').then(function (o) { if (o) E.call('stock.cancelPurchase', { id: x.getAttribute('data-cx'), reason: o.reason }, null, 'Cancelled').then(function () { VIEWS.stock(v); }); }); }; });
    }).catch(function (r) { E.fail(b, r); });
  }
  function purchaseForm(v, b, R, reg) {
    var regs = R.registers, banks = (E.L ? E.L().bankAccounts : (ERP.L ? ERP.L().bankAccounts : [])) || [];
    E.call('stock.list', {}).then(function (all) {
      var names = {}; all.items.forEach(function (x) { names[x.name] = x; });
      var row = function () { return '<tr class="pbl"><td><input class="pn" list="pbitems" placeholder="Item name"></td><td><select class="pr">' + E.opt(regs.map(function (r) { return [r.id, r.name]; }), reg || 'sr_main') + '</select></td><td><input class="pu" value="pcs" style="width:70px"></td><td><input class="pq" type="number" min="0" step="any" style="width:80px"></td><td><input class="pt" type="number" min="0" step="any" style="width:100px"></td><td class="pa" style="text-align:right;font-weight:700">₹0</td><td style="text-align:center"><input type="checkbox" class="pl" style="width:auto"></td><td><input class="pw" type="date" style="width:140px" title="Warranty till (lasting items)"></td><td><button class="btn small" type="button" data-rm>✕</button></td></tr>'; };
      b.innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">New purchase bill</h2><button class="btn" id="pbk">← Back to bills</button></div>' +
        '<div class="grid g4" style="gap:10px;margin-top:10px">' + E.fld('Shop / supplier', '<input id="pbp" list="pbparties">') + E.fld('Bill no.', '<input id="pbn">') + E.fld('Bill date', '<input id="pbd" type="date" value="' + E.today() + '">') + E.fld('Bill photo / PDF', '<input id="pbf" type="file" accept="image/*,application/pdf">') + '</div>' +
        '<datalist id="pbitems">' + Object.keys(names).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
        '<div class="tablebox" style="margin-top:12px"><table><thead><tr><th>Item</th><th>Goes to register</th><th>Unit</th><th>Qty</th><th>Rate ₹</th><th style="text-align:right">Amount</th><th>Lasting<br><span class="muted small">(asset)</span></th><th>Warranty till</th><th></th></tr></thead><tbody id="pbb">' + row() + row() + row() + '</tbody></table></div>' +
        '<button class="btn small" id="pba" type="button" style="margin-top:8px">+ Line</button>' +
        '<div class="grid g4" style="gap:10px;margin-top:14px;align-items:end">' + E.fld('Discount ₹', '<input id="pbx" type="number" min="0" value="0">') + E.fld('Carriage / other ₹', '<input id="pbo" type="number" min="0" value="0">') + '<div><div class="muted small">Bill total</div><div id="pbt" class="big" style="font-size:28px">₹0</div></div><div></div>' +
        E.fld('Paid how', '<select id="pbm"><option value="Cash">Paid in cash</option><option value="Bank">Paid from bank</option><option value="payable">To be paid later</option></select>') +
        '<label id="pbbk" style="display:none">Bank account<select id="pbba">' + E.opt(banks.map(function (x) { return [x.id, x.name || x.bank || 'Bank']; }), '') + '</select></label><label id="pbrf" style="display:none">Cheque / transfer ref.<input id="pbr"></label><label id="pbdu" style="display:none">Pay by<input id="pbdd" type="date"></label></div>' +
        '<p class="muted small">Each line goes into its register at once. Ticked lasting items also get asset tags in that room. Accounts get one entry for each head (lab, sports, cleaning…; lasting items under Equipment).</p>' +
        '<div class="row" style="gap:8px"><button class="btn primary" id="pbs">Save purchase bill</button></div></section>';
      var tb = $('#pbb', b);
      var calc = function () { var sub = 0; $$('.pbl', tb).forEach(function (tr) { var a = (Number(tr.querySelector('.pq').value) || 0) * (Number(tr.querySelector('.pt').value) || 0); sub += a; tr.querySelector('.pa').textContent = E.rs(Math.round(a * 100) / 100); }); $('#pbt', b).textContent = E.rs(Math.round((sub - (Number($('#pbx', b).value) || 0) + (Number($('#pbo', b).value) || 0)) * 100) / 100); };
      var wire = function (tr) {
        tr.querySelectorAll('input').forEach(function (i) { i.oninput = calc; });
        tr.querySelector('.pn').onchange = function () { var it = names[this.value]; if (it) { tr.querySelector('.pu').value = it.unit; tr.querySelector('.pr').value = it.registerId || 'sr_main'; if (String(it.lasting) === 'true') tr.querySelector('.pl').checked = true; } };
        tr.querySelector('[data-rm]').onclick = function () { tr.remove(); calc(); };
      };
      $$('.pbl', tb).forEach(wire);
      $('#pba', b).onclick = function () { tb.insertAdjacentHTML('beforeend', row()); wire(tb.lastElementChild); };
      $('#pbx', b).oninput = calc; $('#pbo', b).oninput = calc;
      $('#pbm', b).onchange = function () { var m = this.value; $('#pbbk', b).style.display = $('#pbrf', b).style.display = m === 'Bank' ? '' : 'none'; $('#pbdu', b).style.display = m === 'payable' ? '' : 'none'; };
      $('#pbk', b).onclick = function () { VIEWS.stock(v); };
      $('#pbs', b).onclick = function () {
        var btn = this, lines = $$('.pbl', tb).map(function (tr) { var n = tr.querySelector('.pn').value.trim(), it = names[n]; return { itemId: it && (it.registerId || 'sr_main') === tr.querySelector('.pr').value ? it.id : '', name: n, unit: tr.querySelector('.pu').value.trim() || 'pcs', registerId: tr.querySelector('.pr').value, qty: tr.querySelector('.pq').value, rate: tr.querySelector('.pt').value, lasting: tr.querySelector('.pl').checked, warrantyTill: tr.querySelector('.pw').value }; }).filter(function (l) { return l.name && Number(l.qty) > 0; });
        var send = function (bill) { E.call('stock.purchase', { party: $('#pbp', b).value, billNo: $('#pbn', b).value, date: $('#pbd', b).value, lines: lines, discount: $('#pbx', b).value, other: $('#pbo', b).value, payMode: $('#pbm', b).value, bankAccountId: $('#pbba', b).value, payRef: $('#pbr', b).value, dueDate: $('#pbdd', b).value, bill: bill }, btn, 'Purchase bill saved').then(function (p) { S.skTab = 'buy'; VIEWS.stock(v); E.toast(p.no + ' saved · ' + p.lines.length + ' items into stock' + (p.assets.length ? ' · ' + p.assets.length + ' asset tags' : '')); }); };
        var fl = $('#pbf', b).files[0];
        if (fl) { var rd = new FileReader(); rd.onload = function () { send(rd.result); }; rd.readAsDataURL(fl); } else send('');
      };
    });
  }
  function regSetup(v, b, R) {
    b.innerHTML = '<section class="card">' + E.table(['Register', 'In-charges', 'Account head', 'Items', ''], R.registers.map(function (r) { return ['<b>' + esc(r.name) + '</b>', esc(r.inChargeNames.join(', ') || '—'), esc(r.headName), r.items, '<button class="btn small" data-er="' + r.id + '">Change</button>']; })) + '<div class="row" style="margin-top:10px"><button class="btn" id="nr">+ Register</button></div><p class="muted small">In-charges and the office can record in every register. Only the office, accounts and the Principal / VP enter purchase bills; only the Principal / VP cancel one.</p></section>';
    var form = function (r) {
      r = r || { name: '', head: 'misc_exp', inCharge: [] };
      E.ask(r.id ? 'Change ' + r.name : 'New register', E.fld('Name', E.inp('name', r.name), true) + E.fld('Account head for purchases', '<select name="head">' + E.opt(R.heads, r.head) + '</select>', true) +
        '<div style="grid-column:1/-1"><div class="muted small" style="margin-bottom:4px">In-charges</div><div style="max-height:220px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">' + R.staff.map(function (s) { return '<label class="row" style="gap:6px;color:var(--ink);padding:3px 0"><input type="checkbox" name="ic_' + s[0] + '" style="width:auto"' + (r.inCharge.indexOf(s[0]) >= 0 ? ' checked' : '') + '> ' + esc(s[1]) + '</label>'; }).join('') + '</div></div>', 'Save').then(function (o) {
        if (!o) return; var ic = Object.keys(o).filter(function (k) { return k.indexOf('ic_') === 0 && o[k]; }).map(function (k) { return k.slice(3); });
        E.call('stock.saveRegister', { id: r.id, name: o.name, head: o.head, inCharge: ic }, null, 'Saved').then(function () { VIEWS.stock(v); });
      });
    };
    $$('[data-er]', b).forEach(function (x) { x.onclick = function () { form(R.registers.filter(function (r) { return r.id === x.getAttribute('data-er'); })[0]); }; });
    $('#nr', b).onclick = function () { form(null); };
  }
  function stockOld(v, b, tab) {
    if (tab === 'req') E.call('stock.requests', {}).then(function (l) { b.innerHTML = '<section class="card">' + E.table(['No.', 'Item', 'Qty', 'Asked by', 'Purpose', 'In stock', 'Status', ''], l.map(function (r) { return [esc(r.no), esc(r.item), r.qty + ' ' + esc(r.unit), esc(r.byName), esc(r.purpose), r.inStock, E.pill(r.status, r.status === 'issued' ? 'g' : r.status === 'waiting' ? 'y' : 'r'), r.status === 'waiting' ? '<button class="btn small green" data-ok="' + r.id + '">Issue</button> <button class="btn small" data-no="' + r.id + '">Not given</button>' : '']; })) + '</section>';
      $$('[data-ok]', b).forEach(function (x) { x.onclick = function () { var r = l.filter(function (y) { return y.id === x.getAttribute('data-ok'); })[0]; E.call('stock.move', { itemId: r.itemId, kind: 'issue', qty: r.qty, to: r.byName, requestId: r.id }, x, 'Issued').then(function () { VIEWS.stock(v); }); }; });
      $$('[data-no]', b).forEach(function (x) { x.onclick = function () { E.call('stock.refuse', { id: x.getAttribute('data-no') }, x, 'Marked not given').then(function () { VIEWS.stock(v); }); }; });
    }).catch(function (r) { E.fail(b, r); });
    // stock register: handled above
    if (tab === 'mine') E.call('stock.myRequests', {}).then(function (l) { E.call('stock.list', {}).then(function (d) { b.innerHTML = '<section class="card"><div class="row"><select id="mi" style="max-width:280px">' + E.opt(d.items.map(function (x) { return [x.id, x.name + ' (' + x.unit + ')']; }), '') + '</select><input id="mq" placeholder="Qty" style="max-width:90px"><input id="mp" placeholder="For (class / purpose)" style="max-width:260px"><button class="btn primary" id="ma">Ask</button></div></section><section class="card">' + E.table(['No.', 'Item', 'Qty', 'Status'], l.map(function (r) { return [esc(r.no), esc(r.item), r.qty, E.pill(r.statusText, r.status === 'issued' ? 'g' : r.status === 'waiting' ? 'y' : 'r')]; })) + '</section>'; $('#ma', b).onclick = function () { E.call('stock.ask', { itemId: $('#mi', b).value, qty: $('#mq', b).value, purpose: $('#mp', b).value }, this, 'Request sent').then(function () { VIEWS.stock(v); }); }; }).catch(function () { b.innerHTML = '<div class="card muted">The store list is not open to you.</div>'; }); });
    if (tab === 'assets') assets(b);
  };
  function assets(b) {
    var Qa = S.asQ = S.asQ || {};
    E.call('assets.list', Qa).then(function (d) {
      b.innerHTML = E.tiles([['Assets', d.assets.length], ['Value (not written off)', E.rs(d.value)], ['Need repair', d.assets.filter(function (a) { return a.condition === 'Needs repair' || a.condition === 'Out of order'; }).length, 'y'], ['Warranty ending in 60 days', d.assets.filter(function (a) { return a.warrantySoon; }).length]]) +
        '<section class="card"><div class="row" style="justify-content:space-between"><div class="row"><input id="aq" placeholder="Search" value="' + esc(Qa.q || '') + '" style="max-width:220px"><select id="ar" style="max-width:200px">' + E.opt(d.rooms.map(function (r) { return [r.room, r.room + ' (' + r.count + ')']; }), Qa.room, 'All rooms') + '</select></div><div class="row"><button class="btn" id="al">QR labels</button><button class="btn" id="ac">Room check</button><button class="btn" id="ax">Excel</button><button class="btn primary" id="aa">+ Assets</button></div></div>' +
        E.table(['Tag', 'Name', 'Type', 'Room', 'Condition', '₹ Cost', 'Warranty', ''], d.assets.map(function (a) { return ['<b>' + esc(a.tag) + '</b>', esc(a.name), esc(a.type), esc(a.room), E.pill(a.condition, a.condition === 'Good' ? 'g' : a.condition === 'Written off' ? '' : 'r'), E.rs(a.cost), E.d(a.warrantyTill) + (a.warrantySoon ? ' ' + E.pill('ends soon', 'y') : ''), '<button class="btn small" data-a="' + a.id + '">Open</button>']; })) + '</section>';
      $('#aq', b).onchange = function () { Qa.q = this.value; assets(b); }; $('#ar', b).onchange = function () { Qa.room = this.value; assets(b); };
      $('#aa', b).onclick = function () { E.ask('Add assets', E.fld('Name', E.inp('name')) + E.fld('Type', E.inp('type', 'Furniture')) + E.fld('Room / place', E.inp('room')) + E.fld('How many', E.inp('count', '1')) + E.fld('Cost each ₹', E.inp('cost')) + E.fld('Bought on', E.inp('boughtOn', '', 'type="date"')) + E.fld('Supplier', E.inp('supplier')) + E.fld('Bill no.', E.inp('bill')) + E.fld('Warranty till', E.inp('warrantyTill', '', 'type="date"')) + E.fld('With whom', E.inp('withWhom')), 'Add').then(function (f) { if (f) E.call('assets.add', f).then(function (r) { E.toast('Tags ' + r.tags[0] + (r.tags.length > 1 ? ' … ' + r.tags[r.tags.length - 1] : '')); assets(b); }); }); };
      $('#ax', b).onclick = function () { var c = ['Tag', 'Name', 'Type', 'Room', 'Condition', 'Cost', 'Bought on', 'Supplier', 'Warranty till', 'With whom']; E.xlsx('Assets register', 'Assets', c, d.assets.map(function (a) { return [a.tag, a.name, a.type, a.room, a.condition, a.cost, a.boughtOn, a.supplier, a.warrantyTill, a.withWhom]; }), ['Tag']); };
      $('#al', b).onclick = function () { E.printDoc('Asset labels', '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4mm">' + d.assets.map(function (a) { return '<div style="border:1px dashed #999;border-radius:3mm;padding:3mm;display:flex;gap:3mm;align-items:center;height:30mm"><div style="width:22mm">' + E.qr(location.origin + location.pathname + '#/stock?asset=' + encodeURIComponent(a.tag), 2) + '</div><div><b style="font-size:13px">' + esc(a.tag) + '</b><br>' + esc(a.name) + '<br><span class="muted">' + esc(a.room) + '</span><br><span style="font-size:9px">CCDS Khagaul</span></div></div>'; }).join('') + '</div>', 'svg{width:22mm;height:22mm}'); };
      $('#ac', b).onclick = function () { var room = Qa.room || prompt('Room to check'); if (!room) return; var list = d.assets.filter(function (a) { return a.room === room && a.condition !== 'Written off'; }); var m = E.modal('Room check — ' + room, '<p class="muted small">Tick what you can see.</p>' + list.map(function (a) { return '<label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" value="' + a.id + '" style="width:auto">' + esc(a.tag + ' ' + a.name) + '</label>'; }).join(''), [['ok', 'Save check', 'primary']]); m.on('ok', function () { E.call('assets.check', { room: room, found: $$('input:checked', m).map(function (i) { return i.value; }) }).then(function (r) { m.close(); E.infoBox('Room check saved', '<p>' + r.found + ' of ' + r.total + ' found.</p>' + (r.missing.length ? '<p style="color:var(--red)">Missing: ' + r.missing.map(function (x) { return esc(x.tag + ' ' + x.name); }).join(', ') + '</p>' : '')); }); }); };
      $$('[data-a]', b).forEach(function (x) { x.onclick = function () { E.call('assets.get', { id: x.getAttribute('data-a') }).then(function (a) { var m = E.modal(a.tag + ' — ' + a.name, '<div class="grid g3" style="gap:10px">' + E.fld('Room', E.inp('room', a.room)) + E.fld('With whom', E.inp('withWhom', a.withWhom)) + E.fld('Condition', '<select name="condition">' + E.opt(d.conditions, a.condition) + '</select>') + E.fld('Reason', E.inp('reason'), true) + '</div><h2 style="margin-top:12px">History</h2>' + E.table(['When', 'Room', 'Condition', 'Reason', 'By'], a.moves.map(function (mv) { return [E.dt(mv.at), esc(mv.fromRoom + ' → ' + mv.toRoom), esc(mv.fromCondition + ' → ' + mv.toCondition), esc(mv.reason), esc(mv.by)]; })) + '<h2>Repairs</h2>' + E.table(['Date', 'What', '₹'], a.repairs.map(function (r) { return [E.d(r.date), esc(r.what), E.rs(r.cost)]; })), [['rep', 'Add repair'], ['save', 'Save', 'primary']], true);
        m.on('save', function (btn) { var f = E.form(m); f.id = a.id; E.call('assets.update', f, btn, 'Saved').then(function () { m.close(); assets(b); }).catch(function (r) { m.err(r.error); }); });
        m.on('rep', function () { E.ask('Repair', E.fld('What was done', E.inp('what')) + E.fld('Cost ₹', E.inp('cost')) + E.fld('Date', E.inp('date', E.today(), 'type="date"')), 'Add').then(function (f) { if (f) { f.assetId = a.id; E.call('assets.repair', f, null, 'Added'); m.close(); } }); });
      }); }; });
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- data privacy ---------- */
  VIEWS.privacy = function (v) {
    var tab = S.pvTab || 'consent';
    v.innerHTML = E.page('Setup', 'Data privacy (DPDP Act)', '<button class="btn" id="rep">Privacy report</button>') + E.tabs([['consent', 'Parent consent'], ['req', 'Requests register'], ['breach', 'Breach register']], tab) + '<div id="pb"></div>';
    E.onTabs(v, function (t) { S.pvTab = t; VIEWS.privacy(v); });
    var b = $('#pb', v);
    $('#rep', v).onclick = function () { E.call('privacy.report', {}).then(function (r) { E.printDoc('Privacy report', E.letterhead(E.schoolOf(), { codes: false }) + '<div class="band">DATA PRIVACY REPORT — ' + E.d(E.today()) + '</div><table><tr><th>Consents</th><td>' + r.consents.total + ' students · ' + r.consents.pending + ' pending · WhatsApp No: ' + r.consents.whatsappNo + ' · Photo No: ' + r.consents.photoNo + '</td></tr><tr><th>Requests</th><td>' + r.requests.open + ' open (' + r.requests.late + ' late) · ' + r.requests.closed + ' closed</td></tr><tr><th>Breaches</th><td>' + r.breaches.length + '</td></tr><tr><th>Keep-for</th><td>Students ' + r.keep.students + ' yrs · Staff ' + r.keep.staff + ' yrs · Messages ' + r.keep.messages + ' yr</td></tr><tr><th>Staff agreement</th><td>Policy v' + esc(r.policyVersion) + ': ' + r.staffAgreed + ' staff agreed</td></tr></table><div class="sig"><span></span><div>PRINCIPAL</div></div>'); }); };
    if (tab === 'consent') E.call('privacy.consents', { pendingOnly: S.pvPending }).then(function (d) {
      b.innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" id="po" style="width:auto"' + (S.pvPending ? ' checked' : '') + '>Only pending (' + d.pending + ' of ' + d.total + ')</label></div>' + E.table(['Adm.', 'Student', 'Class'].concat(d.kinds.map(function (k) { return k.name; })), d.rows.slice(0, 400).map(function (r) { return [esc(r.admissionNo), esc(r.name), esc(r.className)].concat(d.kinds.map(function (k) { return '<select data-s="' + r.studentId + '" data-k="' + k.key + '" style="padding:4px;width:auto">' + E.opt([['', '—'], ['yes', 'Yes'], ['no', 'No']], r[k.key]) + '</select>'; })); })) + '</section>';
      $('#po', b).onchange = function () { S.pvPending = this.checked; VIEWS.privacy(v); };
      $$('[data-k]', b).forEach(function (s) { s.onchange = function () { if (!s.value) return; E.call('privacy.saveConsent', { studentId: s.getAttribute('data-s'), kind: s.getAttribute('data-k'), value: s.value, how: 'Form', family: true }, null, 'Saved for the whole family'); }; });
    }).catch(function (r) { E.fail(b, r); });
    if (tab === 'req') E.call('privacy.requests', {}).then(function (l) {
      b.innerHTML = '<section class="card"><div class="row" style="justify-content:flex-end"><button class="btn primary" id="nr">+ Request</button></div>' + E.table(['No.', 'Kind', 'From', 'Details', 'Received', 'Reply by', 'Status', ''], l.map(function (r) { return [esc(r.no), esc(r.kind), esc(r.name), esc(r.details), E.d(r.receivedOn), E.d(r.replyBy) + (r.status !== 'closed' ? ' ' + E.pill(r.late ? 'late ' + (-r.daysLeft) + ' d' : r.daysLeft + ' d left', r.late ? 'r' : 'y') : ''), E.pill(r.status, r.status === 'closed' ? 'g' : 'y'), r.status !== 'closed' ? '<button class="btn small" data-c="' + r.id + '">Reply & close</button>' + (r.kind === 'view' && r.studentId ? ' <button class="btn small" data-cp="' + r.studentId + '">Copy of data</button>' : '') : '']; })) + '</section>';
      $('#nr', b).onclick = function () { E.ask('Data request', E.fld('Kind', '<select name="kind">' + E.opt([['view', 'See my data'], ['correct', 'Correct'], ['delete', 'Delete'], ['complaint', 'Complaint']], 'view') + '</select>') + E.fld('From (name)', E.inp('name')) + E.fld('Relation', E.inp('relation', 'Parent')) + E.fld('Mobile', E.inp('mobile')) + E.fld('Received on', E.inp('receivedOn', E.today(), 'type="date"')) + E.fld('Details', '<textarea name="details" rows="3"></textarea>', true), 'Add').then(function (f) { if (f) E.call('privacy.saveRequest', f, null, 'Added').then(function () { VIEWS.privacy(v); }); }); };
      $$('[data-c]', b).forEach(function (x) { x.onclick = function () { E.ask('Reply & close', E.fld('Reply given', '<textarea name="reply" rows="3"></textarea>', true), 'Close').then(function (f) { if (f) E.call('privacy.saveRequest', { id: x.getAttribute('data-c'), status: 'closed', reply: f.reply }, null, 'Closed').then(function () { VIEWS.privacy(v); }); }); }; });
      $$('[data-cp]', b).forEach(function (x) { x.onclick = function () { E.call('privacy.copy', { studentId: x.getAttribute('data-cp') }).then(function (d) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'data-copy-' + d.student.admissionNo + '.json'; a.click(); }); }; });
    }).catch(function (r) { E.fail(b, r); });
    if (tab === 'breach') E.call('privacy.report', {}).then(function (r) { b.innerHTML = '<section class="card"><div class="row" style="justify-content:flex-end"><button class="btn primary" id="nb">+ Record a breach</button></div>' + E.table(['Date', 'What happened', 'Who was affected', 'Told the Board', 'Action'], r.breaches.map(function (x) { return [E.d(x.date), esc(x.what), esc(x.affected), x.toldBoard ? 'Yes' : 'No', esc(x.action)]; }), { empty: 'No breach recorded.' }) + '</section>'; $('#nb', b).onclick = function () { E.ask('Breach', E.fld('Date', E.inp('date', E.today(), 'type="date"')) + E.fld('What happened', E.inp('what'), true) + E.fld('Who was affected', E.inp('affected')) + E.fld('Action taken', E.inp('action')) + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="toldBoard" style="width:auto">Told the Data Protection Board</label><label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="toldPeople" style="width:auto">Told the people affected</label>', 'Save').then(function (f) { if (f) E.call('privacy.breach', f, null, 'Recorded').then(function () { VIEWS.privacy(v); }); }); }; }).catch(function (r) { E.fail(b, r); });
  };

  /* ---------- UPI payments sent by parents (screenshot) ---------- */
  function upiTab(b, v) {
    var f = S.upiF || 'proof';
    E.call('pay.upiList', { status: f }).then(function (d) {
      b.innerHTML = '<section class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="seg">' + [['proof', 'To check' + (d.waiting ? ' (' + d.waiting + ')' : '')], ['paid', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']].map(function (x) { return '<button data-uf="' + x[0] + '" class="' + (f === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        (d.canDecide ? '' : '<span class="muted small">You can see these; approving needs "Approve UPI payments" in Users &amp; Access.</span>') + '</div>' +
        (d.rows.length ? d.rows.map(function (o) {
          return '<div class="upirow"><button class="upishot" data-shot="' + esc(o.orderId) + '"' + (o.hasProof ? '' : ' disabled') + '>' + (o.hasProof ? 'View<br>screenshot' : 'No screenshot') + '</button><div style="flex:1;min-width:220px"><div><b>' + esc(o.student) + '</b> <span class="muted small">' + esc(o.className) + ' · Adm. ' + esc(o.admissionNo) + '</span></div>' +
            '<div class="small">' + esc(o.what.join(' · ')) + '</div><div class="small muted">Sent ' + E.dt(o.sentAt) + (o.utr ? ' · UTR ' + esc(o.utr) : ' · no UTR') + (o.remarks ? ' · “' + esc(o.remarks) + '”' : '') + '</div>' +
            (o.dupUtr ? '<div class="small" style="color:var(--red-d);font-weight:700">This UTR is already on another payment or receipt — check carefully.</div>' : '') +
            (o.status === 'paid' ? '<div class="small">' + E.pill('Approved', 'g') + ' by ' + esc(o.decidedBy) + ' · receipt ' + esc(o.receipts) + (o.origAmount !== '' ? ' · parent sent ₹' + o.origAmount + ' (' + esc(o.reason) + ')' : '') + '</div>' : o.status === 'rejected' ? '<div class="small">' + E.pill('Rejected', 'r') + ' by ' + esc(o.decidedBy) + ': ' + esc(o.reason) + '</div>' : '') +
            '</div><div style="text-align:right"><div class="big" style="font-size:24px">' + E.rs(o.amount) + '</div>' + (o.status === 'proof' && d.canDecide ? '<div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px"><button class="btn primary small" data-ok="' + esc(o.orderId) + '">Approve</button><button class="btn small" data-amt="' + esc(o.orderId) + '">Another amount</button><button class="btn small" data-no="' + esc(o.orderId) + '">Reject</button></div>' : '') + '</div></div>';
        }).join('') : '<p class="muted">Nothing here.</p>') + '</section>';
      $$('[data-uf]', b).forEach(function (x) { x.onclick = function () { S.upiF = x.getAttribute('data-uf'); upiTab(b, v); }; });
      var find = function (id) { return d.rows.filter(function (o) { return o.orderId === id; })[0]; };
      $$('[data-shot]', b).forEach(function (x) { x.onclick = function () { E.call('pay.upiView', { orderId: x.getAttribute('data-shot') }, x).then(function (r) { E.infoBox('Payment screenshot — ' + find(x.getAttribute('data-shot')).student, '<img src="' + r.dataUrl + '" alt="" style="max-width:100%;max-height:70vh;display:block;margin:auto;border-radius:10px">'); }); }; });
      $$('[data-no]', b).forEach(function (x) { x.onclick = function () { var o = find(x.getAttribute('data-no')); E.ask('Reject ' + E.rs(o.amount) + ' — ' + o.student, E.fld('Reason (the parent sees this)', E.inp('reason', '', 'placeholder="e.g. Payment not found in the bank"'), true), 'Reject').then(function (fm) { if (fm) E.call('pay.upiDecide', { orderId: o.orderId, action: 'reject', reason: fm.reason }, null, 'Rejected').then(function () { upiTab(b, v); }); }); }; });
      $$('[data-ok]', b).forEach(function (x) { x.onclick = function () { approve(find(x.getAttribute('data-ok')), null, ''); }; });
      $$('[data-amt]', b).forEach(function (x) { x.onclick = function () { var o = find(x.getAttribute('data-amt')); E.ask('Amount actually received — ' + o.student, E.fld('Amount received (₹)', E.inp('amount', o.amount, 'type="number" min="1"')) + E.fld('Why is it different?', E.inp('why', '', 'placeholder="e.g. screenshot shows ₹1,500"')), 'Next').then(function (fm) { if (fm) approve(o, fm.amount, fm.why); }); }; });
      function approve(o, amount, why, extra) {
        E.call('pay.upiPreview', { orderId: o.orderId, amount: amount == null ? '' : amount }).then(function (p) {
          var html = '<div style="grid-column:1/-1"><p class="small" style="margin:0 0 6px">' + E.rs(p.amount) + ' will be applied, oldest first:</p><ul class="small" style="margin:0 0 8px;padding-left:18px">' + p.used.map(function (u) { return '<li>' + esc(u.label) + ' — ' + E.rs(u.amount) + (u.full ? '' : ' <b>(part)</b>') + '</li>'; }).join('') + '</ul>' + (p.fineShort ? '<p class="small note">₹' + p.fineShort.amount + ' of the late fine stays due.</p>' : '') + '</div>' +
            (p.needs.SCHOOL ? E.fld('School receipt no.', E.inp('school', (p.next || {}).SCHOOL || '')) + E.fld('Book no.', E.inp('schoolBook')) : '') + (p.needs.TRANSPORT ? E.fld('Transport receipt no.', E.inp('transport', (p.next || {}).TRANSPORT || '')) + E.fld('Book no.', E.inp('transportBook')) : '');
          E.ask('Approve UPI payment — ' + o.student, html, 'Approve & make receipt').then(function (fm) {
            if (!fm) return;
            var q = Object.assign({ orderId: o.orderId, action: 'approve', amount: amount == null ? '' : amount, why: why || '' }, fm, extra || {});
            E.api('pay.upiDecide', q).then(function (r) {
              if (!r.ok && r.code === 'confirm_gap') { E.confirmBox(r.error, 'Save and continue').then(function (y) { if (y) E.call('pay.upiDecide', Object.assign(q, { confirmGap: true }), null, 'Approved').then(function () { upiTab(b, v); }); }); return; }
              if (!r.ok) { E.toast(r.error); return; }
              E.toast('Approved — receipt ' + r.data.receipts.map(function (x) { return (x.series === 'SCHOOL' ? 'S-' : 'T-') + x.no; }).join(', ')); upiTab(b, v);
            });
          });
        });
      }
    }).catch(function (r) { E.fail(b, r); });
  }

  /* ---------- online payments & receipt tools ---------- */
  VIEWS.feetools = function (v) {
    if (S.query && S.query.tab) { S.ftTab = S.query.tab; S.query.tab = ''; }
    var tab = S.ftTab || 'upi';
    v.innerHTML = E.page('Fees & receipts', { upi: 'UPI payments from parents', online: 'HDFC online payments', receipt: 'Print / correct a receipt', nodue: 'No Due Slip & pay link', bank: 'Payment settings' }[tab]) + E.tabs([['upi', 'UPI to check'], ['online', 'HDFC payments'], ['receipt', 'Print / correct a receipt'], ['nodue', 'No Due Slip & pay link']].concat(S.user.superAdmin ? [['bank', 'Payment settings']] : []), tab) + '<div id="fb"></div>';
    E.onTabs(v, function (t) { S.ftTab = t; VIEWS.feetools(v); });
    var b = $('#fb', v);
    if (tab === 'upi') upiTab(b, v);
    if (tab === 'online') E.call('pay.list', {}).then(function (l) {
      b.innerHTML = '<section class="card">' + E.table(['When', 'Order', 'Student', '₹', 'Status', 'Bank ref.', ''], l.map(function (o) { return [E.dt(o.at), esc(o.orderId) + (o.practice ? ' ' + E.pill('practice', 'y') : ''), esc(o.student) + ' <span class="muted small">' + esc(o.admissionNo) + '</span>', E.rs(o.amount), E.pill(o.status, o.status === 'paid' ? 'g' : o.status === 'failed' ? 'r' : 'y'), esc(o.txnId), o.needsReceipt ? '<button class="btn small primary" data-r="' + o.orderId + '">Enter receipt no.</button>' : (o.status === 'paid' ? E.pill('receipt made', 'g') : '')]; }), { empty: 'No online payments yet.' }) + '</section>';
      $$('[data-r]', b).forEach(function (x) { x.onclick = function () { var o = l.filter(function (y) { return y.orderId === x.getAttribute('data-r'); })[0]; E.ask('Receipt for ' + o.student + ' — ' + E.rs(o.amount), (o.series.indexOf('SCHOOL') >= 0 ? E.fld('School receipt no.', E.inp('school')) + E.fld('Book no.', E.inp('schoolBook')) : '') + (o.series.indexOf('TRANSPORT') >= 0 ? E.fld('Transport receipt no.', E.inp('transport')) + E.fld('Book no.', E.inp('transportBook')) : ''), 'Save receipt').then(function (f) { if (!f) return; f.orderId = o.orderId; var go = function (c) { f.confirmGap = c; E.api('pay.receipt', f).then(function (r) { if (r.code === 'confirm_gap') { E.confirmBox(r.error, 'Save').then(function (y) { if (y) go(true); }); return; } if (!r.ok) { E.toast(r.error); return; } E.toast('Receipt saved'); VIEWS.feetools(v); }); }; go(false); }); }; });
    }).catch(function (r) { E.fail(b, r); });
    if (tab === 'receipt') {
      b.innerHTML = '<section class="card row"><select id="rs" style="max-width:160px">' + E.opt([['SCHOOL', 'School series'], ['TRANSPORT', 'Transport series']], 'SCHOOL') + '</select><input id="rn" placeholder="Receipt no." style="max-width:160px" inputmode="numeric"><button class="btn primary" id="rf">Find</button></section><div id="rr"></div>' +
        '<section class="card"><h2>Print many receipts</h2><p class="muted small" style="margin-top:0">One book at a time — by receipt numbers, or by dates. Up to 200 at once; each prints as office copy + parent copy.</p><div class="grid g4" style="gap:10px">' +
        E.fld('Book', '<select id="ms1">' + E.opt([['SCHOOL', 'School series'], ['TRANSPORT', 'Transport series']], 'SCHOOL') + '</select>') + E.fld('From receipt no.', '<input id="ms2" inputmode="numeric">') + E.fld('To receipt no.', '<input id="ms3" inputmode="numeric">') + E.fld('Class (optional)', '<select id="ms6">' + E.opt(E.classOpts(), '', 'All classes') + '</select>') +
        E.fld('Or from date', '<input id="ms4" type="date">') + E.fld('To date', '<input id="ms5" type="date">') + '<label class="row" style="gap:8px;align-self:end"><input type="checkbox" id="ms7" style="width:auto"> Include cancelled</label><div style="align-self:end"><button class="btn primary" id="msp">Print</button></div></div></section>';
      $('#msp', b).onclick = function () {
        var q = { series: $('#ms1', b).value, classId: $('#ms6', b).value || undefined, cancelled: $('#ms7', b).checked };
        if ($('#ms2', b).value) { q.fromNo = $('#ms2', b).value; q.toNo = $('#ms3', b).value || $('#ms2', b).value; } else if ($('#ms4', b).value) { q.from = $('#ms4', b).value; q.to = $('#ms5', b).value || $('#ms4', b).value; } else { E.toast('Give receipt numbers or dates.'); return; }
        E.call('receipts.printMany', q, this).then(E.printReceipts);
      };
      $('#rf', b).onclick = function () {
        E.call('receipts.find', { series: $('#rs', b).value, no: $('#rn', b).value }).then(function (r) { openReceipt(r.id); }).catch(function () { $('#rr', b).innerHTML = '<div class="card muted">Not found.</div>'; });
      };
      function openReceipt(id) {
        Promise.all([E.call('receipts.print', { id: id }), E.call('receipts.edits', { id: id })]).then(function (x) {
          var p = x[0], ed = x[1];
          $('#rr', b).innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><h2>' + (p.series === 'SCHOOL' ? 'S-' : 'T-') + p.no + ' · ' + E.d(p.date) + ' · ' + E.rs(p.total) + (p.status !== 'active' ? ' ' + E.pill(p.status, 'r') : '') + (p.edits ? ' ' + E.pill('Edited ×' + p.edits, 'y') : '') + '</h2><div class="row"><button class="btn" id="pp">Print</button>' + (p.status === 'active' && can('fees.collect', 'edit') ? '<button class="btn primary" id="ce">Correct</button>' : '') + '</div></div><p>' + esc(p.payer.name) + ' ' + esc(p.payer.className || '') + ' · ' + esc(p.payMode) + ' ' + esc(p.payRef || '') + '</p>' + E.table(['Item', 'Months', '₹'], p.lines.map(function (l) { return [esc(l.name), esc((l.months || []).join(', ')), E.rs(l.net)]; })) + (ed.length ? '<h2 style="margin-top:10px">Corrections</h2>' + E.table(['When', 'Who', 'Why', 'Before → after'], ed.map(function (e) { return [E.dt(e.at), esc(e.byName), esc(e.reason), '<span class="small">No. ' + e.before.no + ' → ' + e.after.no + ' · ₹' + e.before.amount + ' → ₹' + e.after.amount + '</span>']; })) : '') + '</section>';
          $('#pp', b).onclick = function () { E.printReceipt(p); };
          if ($('#ce', b)) $('#ce', b).onclick = function () { E.ask('Correct the receipt', E.fld('Receipt no.', E.inp('no', p.no)) + E.fld('Book no.', E.inp('bookNo', '')) + E.fld('Date', E.inp('date', p.date, 'type="date"')) + E.fld('Paid on', E.inp('paidOn', p.paidOn, 'type="date"')) + E.fld('Mode', '<select name="payMode">' + E.opt(['Cash', 'UPI', 'Card', 'Cheque', 'Bank', 'Online', 'Salary'], p.payMode) + '</select>') + E.fld('Reference', E.inp('payRef', p.payRef)) + E.fld('Reason for the correction', E.inp('reason'), true), 'Save correction').then(function (f) { if (!f) return; var ch = { no: f.no, date: f.date, paidOn: f.paidOn, payMode: f.payMode, payRef: f.payRef }; if (f.bookNo) ch.bookNo = f.bookNo; E.call('receipts.edit', { id: id, reason: f.reason, changes: ch }, null, 'Corrected').then(function () { openReceipt(id); }); }); };
        });
      }
    }
    if (tab === 'nodue') { b.innerHTML = '<section class="card"><div id="pk"></div><div id="nd"></div></section>'; E.studentPicker($('#pk', b), function (s) {
      E.call('fees.noDueCheck', { studentId: s.id }).then(function (c) {
        $('#nd', b).innerHTML = '<h2 style="margin-top:12px">' + esc(s.name) + '</h2><p>' + (c.due > 0 ? '<span class="pill r">₹' + c.due + ' due — slip locked</span>' : '<span class="pill g">Nothing due this session</span>') + '</p><div class="row"><button class="btn primary" id="ns"' + (c.due > 0 ? ' disabled' : '') + '>No Due Slip</button><button class="btn" id="pl">Send pay link on WhatsApp</button></div>';
        $('#ns', b).onclick = function () { E.call('fees.noDueSlip', { studentId: s.id }, this).then(E.printNoDue); };
        $('#pl', b).onclick = function () { E.call('pay.link', { studentId: s.id }, this).then(function (r) { if (r.whatsapp) window.open(r.whatsapp, '_blank'); else E.infoBox('Pay link', '<p>' + esc(r.url) + '</p>'); }); };
      });
    }); }
    if (tab === 'bank') E.call('pay.settings', {}).then(function (d) {
      var u = d.upi || {};
      b.innerHTML = '<section class="card" style="max-width:640px"><h2>UPI (QR code and screenshot)</h2><p class="muted small">Parents pay the exact amount by UPI and upload the screenshot; the school checks it. The same QR appears on the counter screen and on fee slips.</p><div class="grid g2" style="gap:10px">' + E.fld('School UPI ID', '<input id="u1" value="' + esc(u.id || '') + '">') + E.fld('Name shown to the parent', '<input id="u2" value="' + esc(u.name || '') + '">') + '</div><label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" id="u3" style="width:auto"' + (u.on !== false ? ' checked' : '') + '> UPI payment on</label><button class="btn primary" id="us" style="margin-top:10px">Save UPI</button></section>' +
        '<section class="card" style="max-width:640px"><h2>HDFC gateway (cards, net banking)</h2>' + (d.practice ? '<p class="note">Practice mode — the pay page works with no money until the HDFC details are saved and switched on.</p>' : '<p class="note ok">Live: payments go to HDFC (' + esc(d.mode) + ').</p>') + '<div class="grid g2" style="gap:10px">' + E.fld('Merchant ID', '<input id="m1" value="' + esc(d.merchantId) + '">') + E.fld('Payment page client ID', '<input id="m2" value="' + esc(d.clientId) + '">') + E.fld('API key ' + (d.apiKeySaved ? '(saved — type only to change)' : ''), '<input id="m3" type="password" autocomplete="off">') + E.fld('Mode', '<select id="m4">' + E.opt([['test', 'Test (sandbox)'], ['live', 'Live']], d.mode) + '</select>') + E.fld('Return address', '<input id="m5" value="' + esc(d.returnUrl) + '">') + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" id="m6" style="width:auto"' + (d.on ? ' checked' : '') + '>Online payment on</label></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="ms">Save</button></div><p class="muted small">The API key is stored on the server only and is never shown again.</p></section>';
      $('#us', b).onclick = function () { E.call('pay.upiSettings', { upiId: $('#u1', b).value, upiName: $('#u2', b).value, upiOn: $('#u3', b).checked }, this, 'Saved').then(function (c) { S.boot.settings.upiId = c.id; S.boot.settings.upiName = c.name; S.boot.settings.upiOn = String(c.on); }); };
      $('#ms', b).onclick = function () { E.call('pay.saveSettings', { merchantId: $('#m1', b).value, clientId: $('#m2', b).value, apiKey: $('#m3', b).value, mode: $('#m4', b).value, returnUrl: $('#m5', b).value, on: $('#m6', b).checked }, this, 'Saved').then(function () { VIEWS.feetools(v); }); };
    }).catch(function (r) { E.fail(b, r); });
  };
  /* Approved designs: "Fee receipt (A4 landscape)" and "No due slip (A4 landscape)" — office copy | scissors | parent copy. */
  var RCSS = '@page{size:A4 landscape;margin:0}body{font-size:11.5px}.sheet2{width:297mm;height:209mm;box-sizing:border-box;padding:7mm;display:flex;page-break-after:always}' +
    '.cp{flex:1;min-width:0;box-sizing:border-box;border:1.5px solid #1A1414;border-radius:10px;padding:16px 18px 14px;position:relative;overflow:hidden;display:flex;flex-direction:column;gap:10px}' +
    '.cut{width:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}.cut i{flex:1;border-left:1.5px dashed #b8aca7}' +
    '.cp table{width:100%;border-collapse:collapse;position:relative}.cp th,.cp td{padding:6px 8px;font-size:11.5px;border:0;border-bottom:1px solid #f1e9e3;text-align:left;vertical-align:top}.cp th{background:#1A1414;color:#fff;font-weight:700;white-space:nowrap}.cp .n{text-align:right;white-space:nowrap}' +
    '.k{color:#7a6e6b}.ttl{font:900 17px Montserrat,sans-serif;letter-spacing:.06em}.ctag{font:800 9.5px Inter,sans-serif;letter-spacing:.14em;background:#1A1414;color:#fff;padding:3px 8px;border-radius:4px;display:inline-block;margin-bottom:5px}' +
    '.nl{color:#7a6e6b;font-size:9.5px;font-weight:700;letter-spacing:.06em}.stamp{font:900 15px Montserrat,sans-serif;letter-spacing:.12em;color:#0f7a3f;border:2.5px solid #0f7a3f;border-radius:8px;padding:6px 14px;transform:rotate(-4deg);display:inline-block}';
  function slipHead(sch) {
    var logo = E.logo();
    return '<div style="position:absolute;left:50%;top:56%;transform:translate(-50%,-50%);opacity:.045"><img src="' + logo + '" style="width:290px;height:290px;display:block"></div>' +
      '<div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #B3141B;padding-bottom:10px;position:relative"><img src="' + logo + '" style="width:66px;height:66px;display:block;flex:none"><div style="flex:1;min-width:0">' +
      '<div style="font:800 20px Montserrat,sans-serif;color:#B3141B;line-height:1.15;text-align:justify;text-align-last:justify">CHRIST CHURCH DIOCESAN SCHOOL,</div><div style="font:800 20px Montserrat,sans-serif;color:#B3141B;line-height:1.15">KHAGAUL</div>' +
      '<div style="font-size:10.5px;margin-top:3px;white-space:nowrap">' + esc(sch.address || '') + '</div><div style="font-size:10.5px;font-weight:600;white-space:nowrap">Affiliated to CBSE, New Delhi (Aff. No. ' + esc(sch.affiliation || '') + ')</div>' +
      '<div style="font-size:10.5px;color:#4a403d;white-space:nowrap">' + esc([sch.phone, sch.website].filter(String).join(' · ')) + '</div></div></div>';
  }
  function slipTitle(tag, title, session, noLabel, no, date) {
    return '<div style="display:flex;justify-content:space-between;align-items:flex-end;position:relative"><div><div class="ctag">' + tag + '</div><div class="ttl">' + title + '</div><div style="font-size:11px;color:#4a403d">Session ' + esc(session) + '</div></div>' +
      '<div style="display:flex;gap:18px;font-size:11.5px;text-align:right"><div><div class="nl">' + noLabel + '</div><b style="font:800 16px Montserrat,sans-serif;color:#B3141B">' + esc(no) + '</b></div><div><div class="nl">DATE</div><b style="font-size:14px">' + E.d(date) + '</b></div></div></div>';
  }
  function maskMob(m) { return String(m || '').replace(/^(\d{2})\d{6}(\d{2})$/, '$1XXXXXX$2'); }
  function slipWho(p) {
    return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;font-size:11.5px;background:#fbf8f6;border-radius:8px;padding:9px 12px;position:relative">' +
      '<div><span class="k">' + (p.admissionNo ? 'Student' : 'Paid by') + '</span> &nbsp;<b>' + esc(String(p.name || '').toUpperCase()) + '</b></div><div>' + (p.admissionNo ? '<span class="k">Adm. no.</span> &nbsp;<b>' + esc(p.admissionNo) + '</b>' : '') + '</div>' +
      (p.admissionNo ? '<div><span class="k">Father</span> &nbsp;' + esc(String(p.father || '').toUpperCase()) + '</div><div><span class="k">Class</span> &nbsp;<b>' + esc(String(p.className || '').toUpperCase()) + '</b>' + (p.rollNo ? ' &nbsp;·&nbsp; Roll ' + esc(p.rollNo) : '') + '</div>' : '') +
      (p.mobile ? '<div><span class="k">Mobile</span> &nbsp;' + esc(maskMob(p.mobile)) + '</div><div></div>' : '') + '</div>';
  }
  function slipFoot(note, code, byName) {
    return '<div style="display:flex;gap:12px;align-items:flex-end;margin-top:auto;position:relative"><div style="flex:1;font-size:10.5px;line-height:1.5;color:#7a6e6b">' + note + '</div>' +
      (code ? '<div style="text-align:center;font-size:9px;color:#7a6e6b"><div style="width:60px;height:60px">' + E.qr('https://www.ccdskhagaul.com/erp/verify.html?c=' + encodeURIComponent(code), 2) + '</div>Scan to check</div>' : '') +
      '<div style="text-align:center;font-size:10.5px;min-width:120px"><div style="border-top:1px solid #1A1414;padding-top:4px">Received by<br><b>' + esc(byName || 'Office') + '</b></div></div></div>';
  }
  var CUT = '<div class="cut"><i></i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9a8e8a" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg><i></i></div>';
  function money(n) { n = Number(n) || 0; return n ? n.toLocaleString('en-IN') : '—'; }
  E.printReceipt = function (p) { E.printDoc('Receipt ' + (p.series === 'SCHOOL' ? 'S-' : 'T-') + p.no, E.receiptSheet(p), RCSS, true); };
  E.printReceipts = function (list) { if (!list.length) { E.toast('No receipt in that range.'); return; } E.printDoc(list.length + ' receipts', list.map(E.receiptSheet).join(''), RCSS, true); };
  E.receiptSheet = function (p) {
    var no = (p.series === 'SCHOOL' ? 'S-' : 'T-') + p.no;
    if (p.modes && p.modes.length > 1) p = Object.assign({}, p, { payMode: p.modes.map(function (x) { return x.mode + ' ₹' + Number(x.amount).toLocaleString('en-IN'); }).join(' + '), payRef: p.modes.filter(function (x) { return x.mode !== 'Cash'; }).map(function (x) { return x.ref; }).join(', ') });
    var copy = function (tag) {
      return '<div class="cp">' + slipHead(p.school) + slipTitle(tag, p.series === 'SCHOOL' ? 'FEE RECEIPT' : 'TRANSPORT FEE RECEIPT', p.session || '', 'RECEIPT NO.', no, p.date) + slipWho(p.payer) +
        '<table><thead><tr><th>#</th><th>Fee head</th><th>Months</th><th class="n">Amount</th><th class="n">Concession</th><th class="n">Paid (₹)</th></tr></thead><tbody>' +
        p.lines.map(function (l, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(l.name) + '</b></td><td>' + esc((l.months || []).join(', ') || '—') + '</td><td class="n">' + money(l.amount) + '</td><td class="n">' + money(l.concession) + '</td><td class="n"><b>' + money(l.net) + '</b></td></tr>'; }).join('') +
        '<tr><td colspan="5" style="text-align:right;font-weight:800;border-bottom:2px solid #1A1414">TOTAL PAID</td><td class="n" style="font:800 15px Montserrat,sans-serif;border-bottom:2px solid #1A1414">₹' + Number(p.total).toLocaleString('en-IN') + '</td></tr></tbody></table>' +
        '<div style="font-size:11.5px;position:relative"><b>In words:</b> ' + esc(p.words) + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 14px;font-size:11px;border:1px solid #e6dcd5;border-radius:8px;padding:8px 12px;position:relative"><div><span class="k">Paid by</span><br><b>' + esc(p.payMode) + '</b></div><div><span class="k">' + (p.payMode === 'Cash' ? 'Paid on' : esc(p.payMode) + ' ref.') + '</span><br><b>' + esc(p.payMode === 'Cash' ? E.d(p.paidOn || p.date) : p.payRef || '—') + '</b></div><div><span class="k">Into</span><br><b>' + esc(p.bank ? p.bank + (p.bankLast4 ? ' ••' + p.bankLast4 : '') : p.payMode === 'Cash' ? 'School cash' : '—') + '</b></div></div>' +
        (p.status !== 'active' ? '<div style="position:absolute;top:45%;left:10%;right:10%;text-align:center;font:900 44px Montserrat;color:rgba(179,20,27,.25);transform:rotate(-14deg)">CANCELLED</div>' : '') +
        slipFoot('Fees are due by the last day of each month; a late fine applies per month after that.', 'R' + no, 'Office · ' + (p.byName || '')) + '</div>';
    };
    return '<div class="sheet2">' + copy('OFFICE COPY') + CUT + copy('PARENT COPY') + '</div>';
  };
  /* Fee due slips with an exact-amount UPI QR (30 Dec 2026): two children per A4 landscape sheet. */
  E.printDueSlips = function (list) {
    if (!list.length) { E.toast('Nothing is due for these students.'); return; }
    var sch = { address: S.boot.settings.address, affiliation: S.boot.settings.cbseAffiliationNo, phone: S.boot.settings.phone, website: S.boot.settings.website }, today = E.today();
    var st = S.boot.settings, payee = (st.upiName || st.schoolName || 'CCDS Khagaul') + ' · ' + (st.upiId || '8340270835@okbizaxis');
    var slip = function (x) {
      return '<div class="cp">' + slipHead(sch) + slipTitle('FEE DUE', 'FEE DUE SLIP', st.currentSession || '', 'ADM. NO.', x.admissionNo, today) + slipWho({ name: x.name, admissionNo: x.admissionNo, father: x.fatherName, className: x.className }) +
        '<table><thead><tr><th>Fee head</th><th>Month</th><th class="n">Due (₹)</th></tr></thead><tbody>' + x.lines.map(function (l) { return '<tr><td><b>' + esc(l.head) + '</b>' + (l.late ? ' <span style="color:#B3141B;font-weight:700">late</span>' : '') + '</td><td>' + esc(l.month || '—') + '</td><td class="n">' + money(l.amount) + '</td></tr>'; }).join('') +
        (x.fine ? '<tr><td><b>Late fine</b></td><td>—</td><td class="n">' + money(x.fine) + '</td></tr>' : '') +
        '<tr><td colspan="2" style="text-align:right;font-weight:800;border-bottom:2px solid #1A1414">TOTAL DUE TODAY</td><td class="n" style="font:800 15px Montserrat,sans-serif;border-bottom:2px solid #1A1414">₹' + Number(x.amount).toLocaleString('en-IN') + '</td></tr></tbody></table>' +
        '<div style="display:flex;gap:14px;align-items:center;margin-top:auto;position:relative;border:1.5px solid #1A1414;border-radius:10px;padding:10px 12px"><div style="width:118px;height:118px;flex:none">' + E.qr(x.upi, 3) + '</div><div style="font-size:11.5px;line-height:1.55"><b style="font-size:13px">Scan with any UPI app to pay ₹' + Number(x.amount).toLocaleString('en-IN') + '</b><br>Pays to ' + esc(payee) + '<br>After paying, upload the screenshot in the Parent app (Pay online) or show it at the school office.<br><span class="k">Amount is as on ' + E.d(today) + '; a late fine is added per month after the month ends.</span></div></div></div>';
    };
    var pages = [];
    for (var i = 0; i < list.length; i += 2) pages.push('<div class="sheet2">' + slip(list[i]) + (list[i + 1] ? CUT + slip(list[i + 1]) : '<div style="flex:1"></div>') + '</div>');
    E.printDoc('Fee due slips', pages.join(''), RCSS + '.cp svg{width:100%;height:100%}', true);
  };
  E.printNoDue = function (n) {
    var t = n.totals, rows = [['School fees (tuition, annual, exam &amp; others)', t.school, t.concession, t.school - t.concession], ['Late fines', t.fine, 0, t.fine], ['Bus / van fee', t.transport, 0, t.transport]];
    var tot = rows.reduce(function (a, r) { return [a[0] + r[1], a[1] + r[2], a[2] + r[3]]; }, [0, 0, 0]);
    var copy = function (tag) {
      return '<div class="cp">' + slipHead(n.school) + slipTitle(tag, 'NO DUE SLIP', n.session, 'SLIP NO.', n.no, n.issuedOn) + slipWho(n.student) +
        '<div style="font-size:12.5px;line-height:1.55;position:relative">This is to certify that <b>all fees for the session ' + esc(n.session) + '</b> (April ' + n.session.slice(0, 4) + ' – March ' + (Number(n.session.slice(0, 4)) + 1) + ') of the above student have been <b>paid in full</b>. Nothing is due to the school for this session.</div>' +
        '<table><thead><tr><th>Fees for the session</th><th class="n">Charged</th><th class="n">Concession</th><th class="n">Paid (₹)</th><th class="n">Due</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td class="n">' + Number(r[1]).toLocaleString('en-IN') + '</td><td class="n">' + Number(r[2]).toLocaleString('en-IN') + '</td><td class="n"><b>' + Number(r[3]).toLocaleString('en-IN') + '</b></td><td class="n" style="color:#0f7a3f;font-weight:800">0</td></tr>'; }).join('') +
        '<tr><td style="font-weight:800;border-bottom:2px solid #1A1414">TOTAL</td><td class="n" style="border-bottom:2px solid #1A1414">' + tot[0].toLocaleString('en-IN') + '</td><td class="n" style="border-bottom:2px solid #1A1414">' + tot[1].toLocaleString('en-IN') + '</td><td class="n" style="font:800 15px Montserrat,sans-serif;border-bottom:2px solid #1A1414">₹' + tot[2].toLocaleString('en-IN') + '</td><td class="n" style="font:800 15px Montserrat,sans-serif;color:#0f7a3f;border-bottom:2px solid #1A1414">₹0</td></tr></tbody></table>' +
        '<div style="display:flex;align-items:center;gap:12px;position:relative"><span class="stamp">NO DUES</span><span style="font-size:11px;color:#4a403d">Paid in ' + (n.receiptCount || 0) + ' receipt' + (n.receiptCount === 1 ? '' : 's') + (n.lastReceiptNo ? ' · last receipt <b style="color:#1A1414">' + esc(n.lastReceiptNo) + '</b> on ' + E.d(n.lastReceiptDate) : '') + '</span></div>' +
        slipFoot('This slip can be issued only when nothing is due for the session. It does not cover library books or other school property.', n.code, 'Office · ' + (n.byName || '')) + '</div>';
    };
    E.printDoc('No Due Slip ' + n.no, '<div class="sheet2">' + copy('OFFICE COPY') + CUT + copy('PARENT COPY') + '</div>', RCSS + '.cp svg{width:100%;height:100%}', true);
  };

  /* ---------- certificates & TC ---------- */
  var KINDS = [['tc', 'Transfer Certificate'], ['conduct', 'Conduct Certificate'], ['bonafide', 'Bonafide'], ['bonafideFee', 'Bonafide + fee for the session'], ['bonafidePaid', 'Bonafide + fee paid in a year'], ['taxFee', 'Fee paid — Income Tax']];
  var TC_ITEMS = [['form.examLast', 'School / Board annual examination last taken, with result'], ['form.failed', 'Whether failed; once / twice in same class', 'No'], ['form.promotedTo', 'Qualified for promotion; to which class'], ['form.ncc', 'NCC Cadet / Boy Scout / Girl Guide (details)', '—'], ['form.conduct', 'General conduct', 'Good'], ['form.applied', 'Date of application', '', 'date'], ['form.issueDate', 'Date of issue', '', 'date'], ['form.reason', 'Reason for leaving the school'], ['form.remarks', 'Any other remarks', '—']];
  VIEWS.certificates = function (v) {
    var tab = S.ceTab || 'make';
    v.innerHTML = E.page('Students', 'Certificates & TC') + E.tabs([['make', 'Make a certificate'], ['issued', 'Issued'], ['online', 'Online requests'], ['alumni', 'Alumni']], tab) + '<div id="cb"></div>';
    E.onTabs(v, function (t) { S.ceTab = t; VIEWS.certificates(v); });
    var b = $('#cb', v);
    if (tab === 'make') make(b);
    if (tab === 'issued') E.call('certs.list', {}).then(function (l) { b.innerHTML = '<section class="card">' + E.table(['Ref.', 'Kind', 'Student', 'Issued', 'Prints', 'Status', ''], l.map(function (c) { return ['<b>' + esc(c.refNo) + '</b>', esc(c.kindName), esc(c.student.name) + ' <span class="muted small">' + esc(c.student.admissionNo) + '</span>', E.d(c.issuedOn), c.prints, E.pill(c.status, c.status === 'cancelled' ? 'r' : 'g'), c.status !== 'cancelled' ? '<button class="btn small" data-p="' + c.id + '">Reprint</button>' + (S.user.superAdmin ? ' <button class="btn small" data-x="' + c.id + '" data-k="' + c.kind + '">Cancel</button>' : '') : '']; })) + '</section>';
      $$('[data-p]', b).forEach(function (x) { x.onclick = function () { E.call('certs.print', { id: x.getAttribute('data-p') }).then(printCert); }; });
      $$('[data-x]', b).forEach(function (x) { x.onclick = function () { E.ask('Cancel certificate', E.fld('Reason', E.inp('reason'), true) + (x.getAttribute('data-k') === 'tc' ? '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="bringBack" style="width:auto">Bring the student back (TC issued by mistake)</label>' : ''), 'Cancel it').then(function (f) { if (f) { f.id = x.getAttribute('data-x'); E.call('certs.cancel', f, null, 'Cancelled').then(function () { VIEWS.certificates(v); }); } }); }; });
    }).catch(function (r) { E.fail(b, r); });
    if (tab === 'online') E.call('certs.requests', {}).then(function (l) { b.innerHTML = '<p class="note small">Parents and old students ask from the website page <b>online.html</b>: TC copy, conduct, bonafide for earlier study, income-tax fee certificate.</p><section class="card">' + E.table(['No.', 'Asked for', 'Name', 'Adm. no.', 'Mobile', 'Purpose', 'Matched', 'Status'], l.map(function (r) { return [esc(r.no), esc(r.kind), esc(r.name), esc(r.admissionNo), '<a href="tel:' + esc(r.mobile) + '">' + esc(r.mobile) + '</a>', esc(r.purpose), r.studentId ? E.pill('record found', 'g') : E.pill('check', 'y'), '<select data-r="' + r.id + '" style="padding:4px;width:auto">' + E.opt([['new', 'New'], ['called', 'Called'], ['issued', 'Issued'], ['not_possible', 'Not possible']], r.status) + '</select>']; }), { empty: 'No online requests.' }) + '</section>'; $$('[data-r]', b).forEach(function (s) { s.onchange = function () { E.call('certs.updateRequest', { id: s.getAttribute('data-r'), status: s.value }, null, 'Updated'); }; }); }).catch(function (r) { E.fail(b, r); });
    if (tab === 'alumni') E.call('alumni.list', { status: S.alStatus || '' }).then(function (l) { b.innerHTML = '<section class="card"><div class="row" style="justify-content:space-between"><select id="as" style="max-width:220px">' + E.opt([['', 'All'], ['waiting', 'Waiting for approval'], ['approved', 'Approved']], S.alStatus || '') + '</select><button class="btn" id="ax">Excel</button></div>' + E.table(['Batch', 'Name', 'Last class', 'Work / college', 'City', 'On website', ''], l.map(function (a) { return [esc(a.batch), '<b>' + esc(a.name) + '</b>', esc(a.lastClass), esc([a.work, a.org, a.college].filter(String).join(', ')), esc(a.city), a.showOnWebsite ? '✓' : '', (a.approved ? '' : '<button class="btn small green" data-ok="' + a.id + '">Approve</button> ') + (a.mobile ? '<a class="btn small" target="_blank" href="' + E.wa(a.mobile, 'Dear ' + a.name + ', greetings from CCDS Khagaul!') + '">WhatsApp</a> ' : '') + '<button class="btn small" data-rm="' + a.id + '">Remove</button>']; })) + '</section>';
      $('#as', b).onchange = function () { S.alStatus = this.value; VIEWS.certificates(v); };
      $('#ax', b).onclick = function () { E.xlsx('Alumni', 'Alumni', ['Batch', 'Name', 'Last class', 'Mobile', 'Email', 'Work', 'Organisation', 'College', 'City'], l.map(function (a) { return [a.batch, a.name, a.lastClass, a.mobile, a.email, a.work, a.org, a.college, a.city]; }), ['Mobile']); };
      $$('[data-ok]', b).forEach(function (x) { x.onclick = function () { E.call('alumni.approve', { id: x.getAttribute('data-ok') }, x, 'Approved').then(function () { VIEWS.certificates(v); }); }; });
      $$('[data-rm]', b).forEach(function (x) { x.onclick = function () { E.call('alumni.approve', { id: x.getAttribute('data-rm'), remove: true }, x, 'Removed').then(function () { VIEWS.certificates(v); }); }; });
    }).catch(function (r) { E.fail(b, r); });
  };
  function make(b) {
    var st = S.ceStudent, kind = S.ceKind || 'bonafide';
    b.innerHTML = '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)"><section class="card"><h2>1. Student</h2><div id="pk"></div><div id="who" style="margin:8px 0"></div><h2>2. Kind</h2><div class="grid g2" style="gap:6px">' + KINDS.map(function (k) { return '<label class="row" style="gap:6px;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px"><input type="radio" name="ck" value="' + k[0] + '" style="width:auto"' + (k[0] === kind ? ' checked' : '') + '>' + k[1] + '</label>'; }).join('') + '</div><div id="chk" style="margin-top:12px"></div><div id="frm"></div></section><section class="card" id="pv"><div class="muted">Choose a student.</div></section></div>';
    E.studentPicker($('#pk', b), function (s) { S.ceStudent = s; make(b); }, 'Student (current or left)');
    $$('[name=ck]', b).forEach(function (r) { r.onchange = function () { S.ceKind = r.value; make(b); }; });
    if (!st) return;
    $('#who', b).innerHTML = '<b>' + esc(st.name) + '</b> <span class="muted small">Adm. ' + esc(st.admissionNo) + ' · ' + esc(st.className) + '</span>';
    E.call('certs.prepare', { studentId: st.id, kind: kind }).then(function (p) {
      $('#chk', b).innerHTML = '<h2>3. Checks</h2>' + (p.checks.length ? p.checks.map(function (c) { return '<div class="note ' + (c.ok ? 'ok' : 'bad') + ' small" style="margin-bottom:6px">' + (c.ok ? '✓ ' : '✕ ') + esc(c.text) + '</div>'; }).join('') : '<div class="note ok small">No checks needed.</div>') + '<p class="muted small">Next number: <b>' + esc(p.next) + '</b></p>';
      var form = '';
      if (kind === 'tc') form = TC_ITEMS.map(function (i) { var k = i[0].split('.')[1]; return E.fld(i[1], '<input name="' + k + '" ' + (i[3] === 'date' ? 'type="date" value="' + E.today() + '"' : 'value="' + esc(i[2] || (k === 'promotedTo' ? 'Yes' : '')) + '"') + '>'); }).join('');
      else if (kind === 'conduct') form = E.fld('Passed AISSE / AISSCE', '<input name="exam" value="AISSCE">') + E.fld('Held in (month year)', '<input name="heldIn" value="March ' + new Date().getFullYear() + '">') + E.fld('Moral character', '<select name="character">' + E.opt(['excellent', 'very good', 'good', 'satisfactory'], 'good') + '</select>') + E.fld('Date', '<input type="date" name="issueDate" value="' + E.today() + '">');
      else form = (kind === 'bonafide' ? E.fld('Studying now or studied earlier', '<select name="when">' + E.opt([['now', 'Is studying'], ['earlier', 'Studied in an earlier session']], 'now') + '</select>') + E.fld('Earlier session (if any)', '<input name="session" placeholder="2025-26">') + '<label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="character" style="width:auto">Add “bears a good moral character”</label><label class="row" style="gap:6px;color:var(--ink)"><input type="checkbox" name="annexureB" style="width:auto">Annexure ‘B’</label>' : '') + E.fld('Purpose (optional)', '<input name="purpose">') + E.fld('Date', '<input type="date" name="issueDate" value="' + E.today() + '">');
      var blocked = p.checks.some(function (c) { return !c.ok && c.block; }), allow = p.checks.some(function (c) { return !c.ok && c.allowable; });
      $('#frm', b).innerHTML = '<h2>4. Fill in</h2><div class="grid" style="gap:8px">' + form + (allow && p.canAllow ? E.fld('Reason to allow (fees / books due)', '<input name="allowReason">') : '') + '</div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="pvb">Preview</button><button class="btn primary" id="iss"' + (blocked || (allow && !p.canAllow) ? ' disabled' : '') + '>Issue & print</button></div>';
      function data() { var f = E.form($('#frm', b)); var ar = f.allowReason; delete f.allowReason; return { form: f, allowReason: ar }; }
      function preview() { var d = data(); var land = kind === 'conduct', W = land ? 1123 : 794, H = land ? 794 : 1123, k = Math.min(1, ($('#pv', b).clientWidth || 640) / W);
        var html = certHtml({ kind: kind, refNo: p.next, code: 'PREVIEW', copy: 'ORIGINAL', school: p.school, data: { auto: p.auto, form: d.form, fee: p.fee, pron: p.pron, className: p.student.className }, bookNo: '', slNo: '' });
        $('#pv', b).innerHTML = '<div style="width:' + Math.round(W * k) + 'px;height:' + Math.round(H * k) + 'px;overflow:hidden;box-shadow:0 10px 40px rgba(26,20,20,.12);background:#fff"><iframe title="Preview" style="border:0;width:' + W + 'px;height:' + H + 'px;transform:scale(' + k + ');transform-origin:0 0"></iframe></div>';
        var fr = $('#pv iframe', b); fr.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Montserrat:wght@800;900&display=swap" rel="stylesheet"><style>body{margin:0}' + CERT_CSS + '</style></head><body>' + html + '</body></html>'; }
      $('#pvb', b).onclick = preview; $$('#frm input,#frm select', b).forEach(function (i) { i.addEventListener('change', preview); }); preview();
      $('#iss', b).onclick = function () { var d = data(); E.call('certs.issue', { studentId: st.id, kind: kind, form: d.form, allowReason: d.allowReason }, this, 'Issued').then(function (c) { printCert(c); S.ceStudent = null; make(b); }); };
    }).catch(function (r) { E.fail($('#chk', b), r); });
  }
  var CP = window.CCDSCert(E), certHtml = CP.html, CERT_CSS = CP.css;
  function printCert(c) { E.printDoc(c.refNo, certHtml(c), CERT_CSS + (c.kind === 'conduct' ? '@page{size:A4 landscape;margin:0}' : ''), c.kind === 'conduct'); }
  E.certHtml = certHtml; E.CERT_CSS = CERT_CSS;

  /* ---------- promotion & new session ---------- */
  var PST = [['promoted', 'Promoted'], ['not_promoted', 'Not promoted (stays)'], ['withheld', 'Promotion withheld'], ['conditional', 'Conditional promotion'], ['left', 'Left / TC issued'], ['passed_out', 'Passed out']];
  VIEWS.promotion = function (v) {
    if (S.prClass) { promoClass(v, S.prClass); return; }
    E.call('promo.overview', {}).then(function (d) {
      v.innerHTML = E.page('Students', 'Promotion & new session', d.canStart ? '<button class="btn primary" id="go">Start session ' + esc(d.next) + '</button>' : '', 'Everyone is PROMOTED by default — change only the exceptions. Office saves; the Principal / VP confirm each class. When every class is confirmed, the Principal / VP start the new session.') +
        '<section class="card" id="nxs"></section>' +
        '<div class="grid g3" style="gap:12px">' +
        '<section class="card"><b>1 · Deadline for promotion lists</b><div class="small muted" style="margin:4px 0 8px">Class teachers are reminded in their app; classes still open show on the home page a week before.</div><div class="row" style="gap:8px;flex-wrap:wrap">' + (S.user.superAdmin ? '<input type="date" id="pdl" value="' + esc(d.deadline || '') + '" style="max-width:170px"><button class="btn small" id="pds">Save</button>' : '<b>' + (d.deadline ? E.d(d.deadline) : 'Not set') + '</b>') + '<button class="btn small" id="prm"' + (d.confirmed === d.total ? ' disabled' : '') + '>Remind class teachers</button></div></section>' +
        '<section class="card"><b>2 · Concessions for ' + esc(d.next) + '</b><div class="small muted" style="margin:4px 0 8px">Every concession / RTE seat is re-confirmed each year: keep, change or stop. Not decided = kept.</div>' + (d.concessionsPending ? E.pill(d.concessionsPending + ' to decide', 'y') : E.pill('All decided', 'g')) + ' <button class="btn small" id="crv">Open list</button></section>' +
        '<section class="card"><b>3 · Teachers for ' + esc(d.next) + '</b><div class="small muted" style="margin:4px 0 8px">Class teachers and who teaches what for next year — copied from this year, change only what changes. Takes effect when the new session starts.</div>' + (d.teachersNext.prepared ? E.pill(d.teachersNext.set + ' set' + (d.teachersNext.blank ? ' · ' + d.teachersNext.blank + ' blank' : ''), d.teachersNext.blank ? 'y' : 'g') + ' ' : '') + '<button class="btn small" id="tnx">' + (d.teachersNext.prepared ? 'Open' : 'Prepare from this year') + '</button></section></div>' +
        (d.feeStructureNext ? '' : '<div class="note bad small" style="margin:10px 0">The ' + esc(d.next) + ' fee structure is not set yet (Fees ▸ Fee structure).</div>') +
        '<section class="card"><div class="row" style="justify-content:space-between"><b>' + d.confirmed + ' of ' + d.total + ' classes confirmed</b><span class="muted small">Session ' + esc(d.session) + ' → ' + esc(d.next) + '</span></div><div class="bar" style="margin-top:8px"><i style="width:' + (d.total ? d.confirmed / d.total * 100 : 0) + '%"></i></div></section>' +
        '<div class="grid g4">' + d.cards.map(function (c) { return '<section class="card" style="cursor:pointer" data-c="' + c.classId + '"><b>' + esc(c.name) + '</b><div class="muted small">' + c.students + ' students</div><div style="margin-top:8px">' + E.pill(c.status === 'todo' ? 'To do' : c.status === 'saved' ? 'Saved — waiting for Principal' : 'Confirmed', c.status === 'confirmed' ? 'g' : c.status === 'saved' ? 'y' : '') + '</div></section>'; }).join('') + '</div>';
      $$('[data-c]', v).forEach(function (x) { x.onclick = function () { S.prClass = x.getAttribute('data-c'); VIEWS.promotion(v); }; });
      if ($('#pds', v)) $('#pds', v).onclick = function () { E.call('promo.deadline', { date: $('#pdl', v).value }, this, 'Deadline saved'); };
      $('#prm', v).onclick = function () { E.call('promo.remind', {}, this).then(function (r) { E.toast(r.sent ? 'Reminder sent to ' + r.sent + ' class teacher(s)' : 'No class teacher to remind — set class teachers first'); }); };
      $('#crv', v).onclick = function () { concReview(v); };
      $('#tnx', v).onclick = function () { var go = function () { E.setViewSession(d.next); location.hash = '#/teachers'; }; if (d.teachersNext.prepared) go(); else E.call('teachers.prepareNext', {}, this, 'Copied from this year').then(go); };
      /* Next session open for admissions & advance fees (from about January). */
      var nx = function () { E.call('session.next', {}).then(function (n) {
        $('#nxs', v).innerHTML = '<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><b>Session ' + esc(n.next) + '</b> — ' + (n.open ? E.pill('Open for admissions & fees', 'g') : E.pill('Not open yet', '')) +
          '<div class="muted small" style="margin-top:4px">When open, new children are admitted into ' + esc(n.next) + ' (kept out of ' + esc(n.current) + ' lists), and fees for ' + esc(n.next) + ' can be taken — those receipts go to the ' + esc(n.next) + ' books. ' + (n.upcoming ? '<b>' + n.upcoming + ' admitted for ' + esc(n.next) + '.</b> ' : '') + (n.feeStructureRows ? '' : '<b style="color:var(--red)">Set the ' + esc(n.next) + ' fee structure first (Fees ▸ Fee structure).</b>') + '</div></div>' +
          (S.user.superAdmin ? '<button class="btn ' + (n.open ? '' : 'primary') + '" id="nxt">' + (n.open ? 'Close ' : 'Open ') + esc(n.next) + '</button>' : '') + '</div>';
        if ($('#nxt', v)) $('#nxt', v).onclick = function () { E.call('session.next', { open: !n.open }, this, n.open ? 'Closed' : 'Opened').then(function () { S.boot.settings.nextSessionOpen = n.open ? 'false' : 'true'; nx(); }); };
      }).catch(function () { $('#nxs', v).remove(); }); };
      nx();
      if ($('#go', v)) $('#go', v).onclick = function () { E.ask('Start the new session', '<p style="grid-column:1/-1">Promoted students move up, unpaid fees become “Previous dues”, Class XII leavers go to Alumni and roll numbers are renumbered. Type <b>' + esc(d.next) + '</b> to confirm.</p>' + E.fld('Type the new session', E.inp('typed'), true), 'Start').then(function (f) { if (f) E.call('promo.start', f).then(function (r) { E.infoBox('Session ' + r.session + ' started', '<p>' + r.promoted + ' promoted · ' + r.stayed + ' stay · ' + r.left + ' left · ' + r.passedOut + ' passed out · ' + E.rs(r.dues) + ' carried as previous dues.</p>'); E.refreshBoot().then(function () { VIEWS.promotion(v); }); }); }); };
    }).catch(function (r) { E.fail(v, r); });
  };
  function promoClass(v, classId) {
    E.call('promo.class', { classId: classId }).then(function (d) {
      var locked = d.confirmed && !S.user.superAdmin;
      v.innerHTML = E.page('Promotion', d.name + (d.next ? ' → ' + d.next.name : ' (passing out)'), '<button class="btn" id="bk">← All classes</button>' + (locked ? '' : '<button class="btn" id="sv">Save</button>' + (S.user.superAdmin ? '<button class="btn primary" id="cf">Save & confirm</button>' : '')), d.confirmed ? 'Confirmed by the Principal / VP.' : '') +
        '<section class="card">' + E.table(['Roll', 'Student', 'Result', 'Decision', 'Condition', 'New section'], d.rows.map(function (r) { return [esc(r.rollNo), '<b>' + esc(r.name) + '</b> <span class="muted small">' + esc(r.section) + '</span>', r.result ? '<span class="' + (r.result.passed ? '' : 'grade low') + '">' + r.result.pct + '%</span>' + (r.result.failed.length ? '<br><span class="small" style="color:var(--red)">' + esc(r.result.failed.join(', ')) + '</span>' : '') : '<span class="muted">—</span>', '<select data-s="' + r.studentId + '" style="padding:5px"' + (locked ? ' disabled' : '') + '>' + E.opt(PST.filter(function (p) { return d.next ? p[0] !== 'passed_out' : p[0] !== 'promoted' && p[0] !== 'conditional'; }), r.status) + '</select>', '<input data-c="' + r.studentId + '" value="' + esc(r.condition) + '" style="padding:5px"' + (locked ? ' disabled' : '') + '>', d.next ? '<select data-n="' + r.studentId + '" style="padding:5px;width:auto"' + (locked ? ' disabled' : '') + '>' + E.opt(d.nextSections.map(function (s) { return [s.id, s.name]; }), r.newSectionId, '—') + '</select>' : '']; })) + '</section>';
      $('#bk', v).onclick = function () { S.prClass = null; VIEWS.promotion(v); };
      var rows = function () { return $$('[data-s]', v).map(function (s) { var id = s.getAttribute('data-s'); return { studentId: id, status: s.value, condition: $('[data-c="' + id + '"]', v).value, newSectionId: ($('[data-n="' + id + '"]', v) || {}).value || '' }; }); };
      if ($('#sv', v)) $('#sv', v).onclick = function () { E.call('promo.save', { classId: classId, rows: rows() }, this, 'Saved — waiting for the Principal / VP'); };
      if ($('#cf', v)) $('#cf', v).onclick = function () { E.call('promo.save', { classId: classId, rows: rows(), confirm: true }, this, 'Confirmed').then(function () { S.prClass = null; VIEWS.promotion(v); }); };
    }).catch(function (r) { E.fail(v, r); });
  }

  /* Concessions re-confirmed for next year */
  function concReview(v) {
    E.call('conc.review', {}).then(function (d) {
      var pr = S.user.superAdmin;
      v.innerHTML = E.page('Students', 'Concessions for ' + d.next, '<button class="btn" id="cbk">Back</button>' + (pr ? '<button class="btn" id="cka">Keep all undecided</button><button class="btn primary" id="csv">Save</button>' : ''), 'Every student who has a concession or RTE seat this year. Decide for next year: keep, change the value, or stop. The change happens on the day the new session starts. Not decided = kept as it is.') +
        '<section class="card tablebox">' + E.table(['Adm. no.', 'Student', 'Class', 'Concession', 'This year', 'Next year', 'New value', 'Note'], d.rows.map(function (r) {
          return [esc(r.admissionNo), '<b>' + esc(r.name) + '</b>', esc(r.className), esc(r.type), esc(r.value) + (r.basis === 'percent' ? '%' : ' ₹'),
            pr ? '<select data-dc="' + esc(r.studentId) + '">' + E.opt([['', '— decide —'], ['keep', 'Keep'], ['change', 'Change'], ['stop', 'Stop']], r.decision) + '</select>' : esc(r.decision || '—'),
            pr ? '<input data-dv="' + esc(r.studentId) + '" value="' + esc(r.newValue) + '" inputmode="decimal" style="max-width:90px"' + (r.decision === 'change' ? '' : ' disabled') + '>' : esc(r.newValue), pr ? '<input data-dn="' + esc(r.studentId) + '" value="' + esc(r.note) + '">' : esc(r.note)];
        }), { empty: 'No student has a concession.' }) + '</section>';
      $('#cbk', v).onclick = function () { VIEWS.promotion(v); };
      $$('[data-dc]', v).forEach(function (s) { s.onchange = function () { var i = $('[data-dv="' + s.getAttribute('data-dc') + '"]', v); i.disabled = s.value !== 'change'; }; });
      if ($('#cka', v)) $('#cka', v).onclick = function () { $$('[data-dc]', v).forEach(function (s) { if (!s.value) s.value = 'keep'; }); };
      if ($('#csv', v)) $('#csv', v).onclick = function () { var rows = $$('[data-dc]', v).filter(function (s) { return s.value; }).map(function (s) { var id = s.getAttribute('data-dc'); return { studentId: id, decision: s.value, value: $('[data-dv="' + id + '"]', v).value, note: $('[data-dn="' + id + '"]', v).value }; }); E.call('conc.saveReview', { rows: rows }, this, 'Saved').then(function () { concReview(v); }); };
    }).catch(function (r) { E.fail(v, r); });
  }
  /* Backup: weekly automatic to the ERP Google account's Drive + "Back up now" + restore */
  VIEWS.backup = function (v) {
    if (!S.user.superAdmin) { v.innerHTML = E.page('Setup', 'Backup') + '<p class="muted">Only the Principal or VP.</p>'; return; }
    E.call('backup.status', {}).then(function (b) {
      v.innerHTML = E.page('Setup', 'Backup', '', 'A backup is a full copy of the ERP\'s records (students, fees, receipts, marks, staff, accounts …). Keep one on this computer and one in the ERP Google account\'s Drive. Photos and documents are kept in Google Drive separately.') +
        E.tiles([['Last backup', b.last ? E.d(b.last.slice(0, 10)) : 'Never', b.days === null || b.days >= 8 ? 'r' : 'g'], ['Weekly to Drive', b.keeper ? 'Every ' + b.weekday : 'Not connected', b.keeper ? 'g' : 'y'], ['Last automatic', b.lastAuto ? E.d(b.lastAuto.slice(0, 10)) + ' · ' + b.autoResult : '—', /fail/.test(b.autoResult) ? 'r' : '']]) +
        '<div class="grid g2" style="gap:12px"><section class="card"><h2>Back up now</h2><p class="small muted">Downloads one file to this computer. Keep it in a safe folder or a pen drive.</p><div class="row" style="gap:8px"><button class="btn primary" id="bdl">Download backup</button>' + (b.keeper ? '<button class="btn" id="bdr">Save to Drive now</button>' : '') + '</div></section>' +
        '<section class="card"><h2>Restore</h2><p class="small muted">Puts the whole ERP back to how it was in a backup file. Everything entered after that backup is lost. Use only if something has gone badly wrong.</p><input type="file" id="brf" accept=".gz,.json"><div class="row" style="gap:8px;margin-top:8px"><input id="brt" placeholder="Type RESTORE" style="max-width:160px"><button class="btn" id="brs">Restore</button></div></section></div>' +
        '<section class="card" style="margin-top:12px"><h2>Weekly backup to the ERP Google account</h2><p class="small muted">One time: in the ERP email\'s Apps Script, paste the "Drive keeper" code, deploy it as a Web app, and paste its address here. The ERP then saves a backup every week by itself, in that Drive under CCDS ERP files ▸ Backups (the last 8 weekly files are kept; ones saved with \u201cSave to Drive now\u201d stay until you delete them).</p><div class="grid g3" style="gap:10px"><label>Web app address<input id="kpu" placeholder="https://script.google.com/macros/s/…/exec" value=""></label><label>Day<select id="kpd">' + E.opt(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (x) { return [x, x]; }), b.weekday) + '</select></label><label>Keep last<input id="kpk" value="8" inputmode="numeric"></label></div><div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" id="kps">Save</button><button class="btn" id="kpn">Show / new connection key</button></div><div id="kpx" class="small" style="margin-top:8px"></div></section>' +
        '<section class="card" style="margin-top:12px"><h2>Where photos and documents are kept</h2><p class="small muted">Split so that no account fills up: passport photos stay in the ERP (Cloudflare); documents, bills and class work go to the ERP Google account (email 3); event photos go to the website Google account (email 2). New files move there by themselves within a few minutes.</p><div id="spc" class="grid g3" style="gap:12px"></div>' +
        '<h3 style="margin-top:14px">Website Google account (email 2) — for event photos</h3><p class="small muted">Paste the same Drive keeper code in an Apps Script project of email 2, deploy it as a Web app, put this key in its Script properties (KEEPER_SECRET), and paste its address here.</p><div class="row" style="gap:8px;flex-wrap:wrap"><input id="wku" placeholder="https://script.google.com/macros/s/…/exec" style="flex:1;min-width:260px"><button class="btn primary" id="wks">Save</button><button class="btn" id="wkn">Show key</button></div><div id="wkx" class="small" style="margin-top:8px"></div></section>';
      $('#bdl', v).onclick = function () {
        var btn = this; E.busy(btn, true, 'Preparing…');
        var save = function (blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); E.toast('Backup downloaded'); VIEWS.backup(v); };
        // the online ERP sends one ready gzip file; an older server sends the records, zipped here
        fetch(E.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'backup.file', token: S.token, data: {} }) }).then(function (r) {
          if (/gzip/.test(r.headers.get('Content-Type') || '')) return r.blob().then(function (b) { E.busy(btn, false); save(b, 'CCDS-ERP-backup-' + E.today() + '.json.gz'); });
          return r.json().then(function (j) {
            if (j.code !== 'bad_action') { E.busy(btn, false); E.toast(j.error || 'The backup could not be made.'); return; }
            return E.call('backup.download', {}).then(function (data) {
              E.busy(btn, false);
              var json = JSON.stringify(data), name = 'CCDS-ERP-backup-' + data.at.slice(0, 10);
              if (window.CompressionStream) new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).blob().then(function (b2) { save(b2, name + '.json.gz'); }); else save(new Blob([json], { type: 'application/json' }), name + '.json');
            });
          });
        }).catch(function () { E.busy(btn, false); E.toast('Cannot reach the ERP. Check the internet connection and try again.'); });
      };
      if ($('#bdr', v)) $('#bdr', v).onclick = function () { E.call('backup.toDrive', {}, this, 'Saved to Drive').then(function () { VIEWS.backup(v); }); };
      $('#brs', v).onclick = function () {
        var f = $('#brf', v).files[0], btn = this, typed = $('#brt', v).value; if (!f) { E.toast('Choose the backup file'); return; }
        if (String(typed).trim().toUpperCase() !== 'RESTORE') { E.toast('Type RESTORE to confirm.'); return; }
        var read = /\.gz$/.test(f.name) && window.DecompressionStream ? new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text() : f.text();
        read.then(function (txt) {
          var b; try { b = JSON.parse(txt); } catch (e) { E.toast('This is not a CCDS ERP backup file.'); return; }
          if (!b || b.app !== 'CCDS Khagaul ERP' || !b.tables) { E.toast('This is not a CCDS ERP backup file.'); return; }
          E.confirmBox('Restore the ERP from ' + f.name + ' (' + String(b.at || '').slice(0, 10) + ')? Everything entered after that backup will be lost.', 'Restore').then(function (y) {
            if (!y) return;
            // pieces of at most ~1 MB: every table as groups of 400 rows
            var parts = [];
            Object.keys(b.tables).forEach(function (t) {
              var list = b.tables[t] || [], chunks = [];
              if (b.format === 'chunks') chunks = list.map(function (c) { return JSON.stringify(c); });
              else for (var i = 0; i < list.length; i += 400) { var rows = list.slice(i, i + 400), cols = []; rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); }); chunks.push(JSON.stringify({ c: cols, r: rows.map(function (r) { return cols.map(function (k) { return r[k] === undefined || r[k] === '' ? null : r[k]; }); }) })); }
              var cur = [], size = 0, start = 0;
              chunks.forEach(function (c, i) { if (cur.length && size + c.length > 1100000) { parts.push({ table: t, start: start, chunks: cur }); start = i; cur = []; size = 0; } cur.push(c); size += c.length; });
              if (cur.length) parts.push({ table: t, start: start, chunks: cur });
            });
            E.busy(btn, true, 'Starting…');
            E.api('backup.restoreStart', { typed: typed, from: b.at }).then(function (r) {
              if (!r.ok && r.code === 'bad_action') return E.call('backup.restore', { backup: txt, typed: typed }).then(function (x) { E.busy(btn, false); E.toast(x.restored + ' tables restored from ' + x.from.slice(0, 10)); });
              if (!r.ok) { E.busy(btn, false); E.toast(r.error); return; }
              var id = r.data.id, i = 0;
              var next = function () {
                if (i >= parts.length) return E.api('backup.restoreFinish', { id: id }).then(function (x) { E.busy(btn, false); if (!x.ok) { E.toast(x.error); return; } E.toast(x.data.restored + ' tables restored from ' + String(x.data.from).slice(0, 10)); VIEWS.backup(v); });
                btn.innerHTML = 'Restoring ' + Math.round(i / parts.length * 100) + '%';
                var p = parts[i++]; p.id = id;
                return E.api('backup.restorePart', p).then(function (x) { if (!x.ok) { E.busy(btn, false); E.toast(x.error + ' Nothing was changed.'); return; } return next(); });
              };
              return next();
            });
          });
        });
      };
      var gb = function (b) { return b >= 1e9 ? (b / 1073741824).toFixed(2) + ' GB' : (b / 1048576).toFixed(0) + ' MB'; };
      var meter = function (title, used, limit, note) { var pc = limit ? Math.min(100, used / limit * 100) : 0; return '<div class="card" style="box-shadow:none;border:1px solid var(--line)"><b>' + title + '</b><div class="bar" style="margin:8px 0"><i style="width:' + pc + '%;' + (pc >= 80 ? 'background:var(--red)' : '') + '"></i></div><div class="small">' + gb(used) + ' of ' + gb(limit) + ' (' + pc.toFixed(0) + '%)' + (pc >= 80 ? ' — <b style="color:var(--red-d)">nearly full</b>' : '') + '</div>' + (note ? '<div class="small muted">' + note + '</div>' : '') + '</div>'; };
      E.call('files.space', {}).then(function (sp) {
        var box = $('#spc', v), h = sp.here, cards = { local: h ? meter('ERP (Cloudflare)', h.total, h.limit, 'Records + passport photos' + (function () { var w = ((h.stores.k3 || {}).waiting || 0) + ((h.stores.k2 || {}).waiting || 0); return w ? ' · ' + w + ' file(s) waiting to move' : ''; })()) : '<div class="muted small">—</div>', k3: '<div class="muted small">Email 3: checking…</div>', k2: '<div class="muted small">Email 2: checking…</div>' };
        var draw = function () { box.innerHTML = cards.local + cards.k3 + cards.k2; };
        draw();
        ['k3', 'k2'].forEach(function (k) {
          if (!sp.keepers[k]) { cards[k] = '<div class="card" style="box-shadow:none;border:1px dashed var(--line)"><b>' + (k === 'k3' ? 'ERP Google account (email 3)' : 'Website Google account (email 2)') + '</b><div class="small muted" style="margin-top:6px">Not connected yet — files for it wait safely in the ERP until it is.</div></div>'; draw(); return; }
          E.call('files.space', { store: k }).then(function (r) { cards[k] = r.used !== undefined ? meter(k === 'k3' ? 'ERP Google account (email 3)' : 'Website Google account (email 2)', r.used, r.limit, 'Whole Drive + Gmail of that account') : '<div class="card" style="box-shadow:none;border:1px solid var(--line)"><b>' + k + '</b><div class="small" style="color:var(--red-d)">' + esc(r.error || 'No answer') + '</div></div>'; draw(); }).catch(function () {});
        });
      }).catch(function () {});
      $('#wks', v).onclick = function () { E.call('files.webKeeper', { url: $('#wku', v).value.trim() }, this, 'Saved').then(function () { VIEWS.backup(v); }); };
      $('#wkn', v).onclick = function () { E.call('files.webKeeper', {}, this).then(function (r) { $('#wkx', v).innerHTML = 'Connection key for email 2 (KEEPER_SECRET): <code style="user-select:all">' + esc(r.secret) + '</code>'; }); };
      $('#kps', v).onclick = function () { E.call('backup.keeper', { url: $('#kpu', v).value.trim() || undefined, weekday: $('#kpd', v).value, keep: $('#kpk', v).value }, this, 'Saved').then(function () { VIEWS.backup(v); }); };
      $('#kpn', v).onclick = function () { E.call('backup.keeper', { newSecret: !confirm('Keep the current key? (Cancel = make a new one)') }, this).then(function (r) { $('#kpx', v).innerHTML = 'Connection key (paste in the Drive keeper\'s Script properties as KEEPER_SECRET): <code style="user-select:all">' + esc(r.secret || '—') + '</code>'; }); };
    }).catch(function (r) { E.fail(v, r); });
  };
  /* Sessions master: every session, its state, and the two actions — open the next one, start it after results. */
  VIEWS.sessions = function (v) {
    E.call('session.master', {}).then(function (rows) {
      var ST = { running: ['Running now', 'g'], open: ['Open — admissions & advance fees', 'b'], not_open: ['Not opened yet', ''], past: ['Earlier — read only', 'y'] };
      var nx = rows.filter(function (r) { return r.state === 'open' || r.state === 'not_open'; })[0], cur = rows.filter(function (r) { return r.state === 'running'; })[0];
      v.innerHTML = E.page('Setup', 'Sessions', '', 'One session runs at a time (1 April – 31 March). From about January the next session is opened, so new admissions and next-year fees go straight into its books. After the final results, the Principal / VP start it from Promotion & new session — students move up and the old session becomes read only.') +
        '<section class="card tablebox">' + E.table(['Session', 'Dates', 'State', 'Students', 'Receipts', 'Fee structure', ''], rows.map(function (r) {
          var act = '<button class="btn small" data-view="' + esc(r.session) + '">View</button>';
          if (r.state === 'not_open') act = S.user.superAdmin ? '<button class="btn small primary" data-open="1">Create & open ' + esc(r.session) + '</button>' : '<span class="small muted">Principal / VP opens it</span>';
          return ['<b>' + esc(r.session) + '</b>', esc(E.d(r.from)) + ' – ' + esc(E.d(r.to)), E.pill(ST[r.state][0], ST[r.state][1]), r.state === 'not_open' ? '—' : r.students + (r.state === 'open' ? ' admitted' : r.state === 'past' ? ' studied' : ' active'), r.receipts ? r.receipts + ' · ' + E.rs(r.collected) : '—', r.feeRows ? r.feeRows + ' rows' : (r.state === 'past' ? '—' : '<span style="color:var(--red-d)">Not set</span>'), act];
        })) + '</section>' +
        '<div class="grid g3" style="gap:12px;margin-top:14px">' +
        '<section class="card"><b>1 · Create & open ' + esc(nx ? nx.session : '') + '</b><p class="small muted">Around January, when admission forms are sold. Set its fee structure first (Fees ▸ Fee structure, choose ' + esc(nx ? nx.session : '') + '). ' + (S.user.superAdmin && nx && nx.state === 'open' ? '<br><button class="btn small" data-close="1" style="margin-top:8px">Close ' + esc(nx.session) + ' again</button>' : '') + '</p></section>' +
        '<section class="card"><b>2 · Work in both</b><p class="small muted">Choose the session at the top right. New children are admitted into ' + esc(nx ? nx.session : 'the next session') + '; when a current student pays for next year, the receipt is dated 1 April and goes to that year’s books.</p></section>' +
        '<section class="card"><b>3 · Start ' + esc(nx ? nx.session : '') + ' after results</b><p class="small muted">Promotion & new session: confirm each class, then start. ' + esc(cur ? cur.session : '') + ' becomes read only.</p><a class="btn small" href="#/promotion" style="margin-top:8px">Promotion & new session</a></section></div>';
      $$('[data-view]', v).forEach(function (b) { b.onclick = function () { E.setViewSession(b.getAttribute('data-view')); location.hash = '#/students'; }; });
      var o = $('[data-open]', v); if (o) o.onclick = function () { E.call('session.next', { open: true }, this, 'Opened').then(function () { S.boot.settings.nextSessionOpen = 'true'; VIEWS.sessions(v); }); };
      var c = $('[data-close]', v); if (c) c.onclick = function () { E.call('session.next', { open: false }, this, 'Closed').then(function () { S.boot.settings.nextSessionOpen = 'false'; S.viewSession = ''; VIEWS.sessions(v); }); };
    }).catch(function (r) { E.fail(v, r); });
  };
})();
