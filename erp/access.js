/* CCDS ERP — Users & access: seven kinds of user, 19 areas × 4 levels, per-person extras. */
(function () {
  'use strict';
  var E = window.ERP;
  if (!E) return;
  var S = E.S, api = E.api, esc = E.esc, $ = E.$, $$ = E.$$, can = E.can, toast = E.toast, busy = E.busy, VIEWS = E.VIEWS;
  var PILL = { '-': ['—', 'background:#F6F2EE;color:#b8aca7'], S: ['See', 'background:#E7F1FF;color:#1d4f91'], W: ['Work', 'background:#EEF7EE;color:#2d6a33'], F: ['Full', 'background:#1A1414;color:#FFD200'] };
  var NEXT = { '-': 'S', S: 'W', W: 'F', F: '-' };

  VIEWS.users = function (v) {
    var edit = can('setup.users', 'edit');
    var st = { sel: null };
    function load() {
      Promise.all([api('setup.screens', {}), api('setup.roles', {}), api('setup.users', {})]).then(function (x) {
        if (!x[0].ok || !x[1].ok || !x[2].ok) { v.innerHTML = '<div class="card">' + esc((x[0].error || x[1].error || x[2].error)) + '</div>'; return; }
        st.meta = x[0].data; st.users = x[2].data;
        st.kinds = st.meta.kinds.map(function (k) { var r = x[1].data.filter(function (y) { return y.kind === k.kind && String(y.retired) !== 'true' && String(y.custom) !== 'true'; })[0]; return r ? Object.assign({}, k, { role: r }) : null; }).filter(Boolean);
        // kinds made by the school (e.g. Fee Collector) come after the built-in ones, before Parents
        var BASEN = { ad: 'Administrator', fi: 'Finance Office', of: 'Office', te: 'Teachers' };
        var cust = x[1].data.filter(function (y) { return String(y.custom) === 'true' && String(y.retired) !== 'true'; }).map(function (r) {
          var b = st.meta.kinds.filter(function (k) { return k.kind === r.base; })[0] || {};
          return { kind: r.id, name: r.name, custom: true, off: String(r.active) === 'false', base: r.base, rank: Math.min(b.rank || 30, 60), text: (r.description ? r.description + ' ' : '') + '(Made by the school, started from ' + (BASEN[r.base] || r.base) + ' — follows its everyday rules.)', role: r };
        });
        var pi = st.kinds.map(function (k) { return k.kind; }).indexOf('pa'); if (pi < 0) pi = st.kinds.length;
        st.kinds = st.kinds.slice(0, pi).concat(cust, st.kinds.slice(pi));
        if (!st.sel) st.sel = (st.kinds[1] || st.kinds[0]).kind;
        draw();
      });
    }
    function kindOf(roleId) { return st.kinds.filter(function (k) { return k.role.id === roleId; })[0]; }
    function canManage(k) { if (!k) return false; if (k.custom) return !!S.user.superAdmin && (k.base !== 'ad' || !!S.user.owner); return k.rank >= 60 ? !!S.user.owner : edit; }
    function draw() {
      var sel = st.kinds.filter(function (k) { return k.kind === st.sel; })[0];
      var staff = st.users.filter(function (u) { var k = kindOf(u.roleId); return !k || k.kind !== 'pa'; });
      v.innerHTML = '<section class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="muted small">Setup</div><h1>Users &amp; access</h1><p class="muted small" style="margin:4px 0 0">Pick a kind of user when you create a login — the access comes with it.</p></div>' + (edit ? '<button class="btn primary" id="add">+ Add a user</button>' : '') + '</section>' +
        '<div class="row">' + st.kinds.map(function (k) { var n = st.users.filter(function (u) { return u.roleId === k.role.id; }).length; return '<button class="btn' + (k.kind === st.sel ? ' primary' : '') + '" data-k="' + k.kind + '" style="flex-direction:column;align-items:flex-start;gap:0"><b>' + esc(k.name) + '</b><span class="small" style="opacity:.75">' + (k.kind === 'pa' ? 'parent app' : n + ' login' + (n === 1 ? '' : 's')) + (k.off ? ' · off' : '') + '</span></button>'; }).join('') + (S.user.superAdmin ? '<button class="btn" id="addk" style="border-style:dashed">+ Add a kind of user</button>' : '') + '</div>' +
        '<section class="card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><div class="small" style="font-weight:800;color:var(--red);letter-spacing:.08em">' + esc(sel.name.toUpperCase()) + (sel.off ? ' <span class="pill">switched off</span>' : '') + '</div><p style="margin:4px 0 0">' + esc(sel.text) + '</p></div>' +
          (sel.custom && canManage(sel) ? '<div class="row" style="gap:6px"><button class="btn small" id="kren">Rename</button><button class="btn small" id="koff">' + (sel.off ? 'Switch on' : 'Switch off') + '</button><button class="btn small" id="kdel">Delete</button></div>' : '') + '</div><div class="row small" style="margin-top:10px;gap:14px">' + ['-', 'S', 'W', 'F'].map(function (l) { return '<span><span class="pill" style="' + PILL[l][1] + '">' + PILL[l][0] + '</span> ' + { '-': 'hidden', S: 'open & print', W: 'day-to-day entry', F: 'also approve, cancel, unlock' }[l] + '</span>'; }).join('') + '</div></section>' +
        '<section class="card" style="padding:0"><div class="tablebox"><table><thead><tr><th>What they can reach</th>' + st.kinds.map(function (k) { return '<th style="text-align:center' + (k.kind === st.sel ? ';background:#FFF4CC' : '') + '">' + esc(k.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        st.meta.areas.map(function (a) {
          return '<tr><td><b>' + esc(a.name) + '</b><div class="small muted">' + esc(a.sub) + '</div></td>' + st.kinds.map(function (k) {
            var lv = (k.role.areas || {})[a.id] || (k.kind === 'sa' ? 'F' : '-');
            var locked = k.kind === 'sa' || !canManage(k) || k.kind === 'pa';
            return '<td style="text-align:center' + (k.kind === st.sel ? ';background:#FFFBEA' : '') + '"><button data-a="' + a.id + '" data-r="' + k.kind + '" ' + (locked ? 'disabled ' : '') + 'aria-label="' + esc(a.name + ' for ' + k.name + ': ' + PILL[lv][0]) + '" style="min-width:56px;font:800 12px Inter,sans-serif;padding:5px 8px;border-radius:99px;border:0;cursor:' + (locked ? 'default' : 'pointer') + ';' + PILL[lv][1] + '">' + PILL[lv][0] + '</button></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div><div class="small muted" style="padding:12px 16px">Click a box to change it (— → See → Work → Full). Super Admin is always Full. Principal / VP and Administrator can be changed only by the Super Admin. Teachers see only their own classes; parents only their own children.</div></section>' +
        '<section class="card row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">Fees: oldest month first at the counter</h2><p class="muted small" style="margin:4px 0 0">When on, the office can take a month only after the older months are paid (parents paying online always follow it). Principal / VP, and anyone given the extra “Take fees in any order”, can still skip it.</p></div>' +
          '<label class="row" style="gap:8px;font-weight:700"><input type="checkbox" id="ordr" style="width:auto"' + (String(S.boot.settings.feeOrderRule) !== 'false' ? ' checked' : '') + (S.user.superAdmin ? '' : ' disabled') + '> ' + (String(S.boot.settings.feeOrderRule) !== 'false' ? 'On' : 'Off') + '</label></section>' +
        '<section class="card"><h2>Logins</h2><div class="tablebox"><table><thead><tr><th>Username</th><th>Name</th><th>Kind</th><th>Extras</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>' +
        staff.map(function (u) {
          var k = kindOf(u.roleId), active = !(u.active === false || String(u.active).toLowerCase() === 'false');
          var mine = canManage(k) || (!k && edit);
          return '<tr><td><b>' + esc(u.username) + '</b></td><td>' + esc(u.name) + '</td><td>' + esc(k ? k.name : u.roleName + ' (old role)') + '</td><td class="small" style="color:var(--red-d)">' + esc((u.extras || []).map(function (x) { return (st.meta.extras.filter(function (e) { return e[0] === x; })[0] || [x, x])[1]; }).join(', ')) + ((u.hidden || []).length ? '<div class="muted">' + u.hidden.length + ' section' + (u.hidden.length > 1 ? 's' : '') + ' hidden</div>' : '') + '</td><td class="small">' + esc(u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : 'Never') + '</td><td>' + (u.locked ? '<span class="pill r">Locked</span>' : active ? '<span class="pill g">Active</span>' : '<span class="pill">Off</span>') + (String(u.mustChange) === 'true' ? ' <span class="pill y">Temp password</span>' : '') + '</td><td style="white-space:nowrap">' + (mine && u.id !== S.user.id ? '<button class="btn small" data-ed="' + esc(u.id) + '">Edit</button> ' : '') + (mine ? '<button class="btn small" data-reset="' + esc(u.id) + '">Reset password</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
      $$('[data-k]', v).forEach(function (b) { b.onclick = function () { st.sel = b.getAttribute('data-k'); draw(); }; });
      var ak = $('#addk', v); if (ak) ak.onclick = function () {
        var bases = [['of', 'Office'], ['fi', 'Finance Office'], ['te', 'Teachers']].concat(S.user.owner ? [['ad', 'Administrator']] : []);
        E.ask('Add a kind of user', E.fld('Name', E.inp('name', '', 'placeholder="e.g. Fee Collector" required'), true) + E.fld('What they do', E.inp('description', '', 'placeholder="e.g. Fee collection and reporting"'), true) + E.fld('Start from', '<select name="base">' + E.opt(bases, 'of') + '</select>', true) + '<p class="muted small" style="grid-column:1/-1;margin:0">It starts with the same sections as the kind you pick, and follows its everyday rules. Then change its sections in the grid.</p>', 'Add kind').then(function (fm) {
          if (!fm) return; api('setup.addKind', fm).then(function (r) { if (!r.ok) { toast(r.error); return; } st.sel = r.data.id; toast('Added — now set its sections'); load(); });
        });
      };
      var sel0 = st.kinds.filter(function (k) { return k.kind === st.sel; })[0];
      if ($('#kren', v)) $('#kren', v).onclick = function () { E.ask('Rename ' + sel0.name, E.fld('Name', E.inp('name', sel0.name), true) + E.fld('What they do', E.inp('description', sel0.role.description || ''), true), 'Save').then(function (fm) { if (fm) api('setup.updateKind', Object.assign({ id: sel0.role.id }, fm)).then(function (r) { if (!r.ok) { toast(r.error); return; } toast('Saved'); load(); }); }); };
      if ($('#koff', v)) $('#koff', v).onclick = function () { api('setup.updateKind', { id: sel0.role.id, active: !!sel0.off }).then(function (r) { if (!r.ok) { toast(r.error); return; } toast(sel0.off ? 'Switched on' : 'Switched off'); load(); }); };
      if ($('#kdel', v)) $('#kdel', v).onclick = function () { E.confirmBox('Delete the kind "' + sel0.name + '"? Only possible when no login uses it.', 'Delete').then(function (y) { if (y) api('setup.updateKind', { id: sel0.role.id, remove: true }).then(function (r) { if (!r.ok) { toast(r.error); return; } st.sel = null; toast('Deleted'); load(); }); }); };
      var wts = $('#wts', v); if (wts) wts.onchange = function () { api('app.writeToSchool', { on: wts.checked }).then(function (r) { if (!r.ok) { toast(r.error); return; } S.boot.settings.writeToSchool = String(r.data.on); toast(r.data.on ? 'Write to School is on in the parent app' : 'Write to School is hidden from parents'); draw(); }); };
      var ordr = $('#ordr', v); if (ordr) ordr.onchange = function () { api('fees.orderRule', { on: ordr.checked }).then(function (r) { if (!r.ok) { toast(r.error); return; } S.boot.settings.feeOrderRule = String(r.data.on); toast(r.data.on ? 'Oldest-first is on' : 'Oldest-first is off — the office can take any month'); draw(); }); };
      $$('[data-a]', v).forEach(function (b) {
        if (b.disabled) return;
        b.onclick = function () {
          var k = st.kinds.filter(function (x) { return x.kind === b.getAttribute('data-r'); })[0];
          var areas = Object.assign({}, k.role.areas || {}); var a = b.getAttribute('data-a');
          areas[a] = NEXT[areas[a] || '-'];
          api('setup.saveRole', { id: k.role.id, areas: areas }).then(function (r) { if (!r.ok) { toast(r.error); return; } k.role.areas = areas; st.sel = k.kind; draw(); });
        };
      });
      $$('[data-reset]', v).forEach(function (b) {
        b.onclick = function () {
          var u = st.users.filter(function (x) { return x.id === b.getAttribute('data-reset'); })[0];
          E.confirmBox('Give ' + u.name + ' a new one-time password? Their current password stops working.', 'Reset').then(function (y) {
            if (y) api('setup.resetPassword', { userId: u.id }).then(function (r) { if (!r.ok) { toast(r.error); return; } E.infoBox('New one-time password', '<p>Tell <b>' + esc(u.name) + '</b> (username <b>' + esc(r.data.username) + '</b>) this password. They must change it when they sign in:</p><div class="big" style="font-size:28px;letter-spacing:.06em">' + esc(r.data.tempPassword) + '</div>'); });
          });
        };
      });
      $$('[data-ed]', v).forEach(function (b) { b.onclick = function () { editUser(st.users.filter(function (x) { return x.id === b.getAttribute('data-ed'); })[0]); }; });
      var add = $('#add', v); if (add) add.onclick = function () { editUser(null); };
    }
    function editUser(u) {
      var kinds = st.kinds.filter(function (k) { return k.kind !== 'pa' && canManage(k) && (!k.off || (u && k.role.id === u.roleId)); });
      var cur = u ? kindOf(u.roleId) : kinds.filter(function (k) { return k.kind === 'of'; })[0] || kinds[0];
      var active = u ? !(u.active === false || String(u.active).toLowerCase() === 'false') : true;
      var m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<form class="card grid" style="gap:12px;max-width:560px" role="dialog" aria-modal="true"><h2 style="margin:0">' + (u ? 'Edit ' + esc(u.name) : 'Add a user') + '</h2><div class="grid g2">' +
        (u ? '' : '<label>Username<input name="username" required placeholder="e.g. office1"></label>') + '<label>Full name<input name="name" required value="' + esc(u ? u.name : '') + '"></label><label>Mobile<input name="mobile" inputmode="numeric" maxlength="10" value="' + esc(u ? u.mobile || '' : '') + '"></label>' +
        '<label>Kind of user<select name="roleId">' + kinds.map(function (k) { return '<option value="' + esc(k.role.id) + '"' + (cur && k.kind === cur.kind ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select></label></div>' +
        (S.user.superAdmin ? '<div><div class="small" style="font-weight:700;margin-bottom:6px">Extra powers for this person only <span class="muted">(shown in red)</span></div>' + st.meta.extras.map(function (e) { return '<label class="row" style="gap:8px;color:var(--ink);padding:3px 0"><input type="checkbox" name="x" value="' + esc(e[0]) + '" style="width:auto"' + (u && (u.extras || []).indexOf(e[0]) >= 0 ? ' checked' : '') + '> ' + esc(e[1]) + '</label>'; }).join('') + '</div>' : '') +
        (S.user.superAdmin && !(u && cur && cur.kind === 'sa') ? '<div><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px"><div class="small" style="font-weight:700">Hide sections from this person <span class="muted">(menu and screens)</span></div><div class="row" style="gap:6px"><button type="button" class="btn small" data-hall="1">Hide all</button><button type="button" class="btn small" data-hall="0">Show all</button></div></div><div class="hidegrid">' + st.meta.areas.map(function (a) { var on = !(u && (u.hidden || []).indexOf(a.id) >= 0); return '<label class="hidesw"><input type="checkbox" name="vis" value="' + esc(a.id) + '"' + (on ? ' checked' : '') + '><span class="sw"></span>' + esc(a.name) + '</label>'; }).join('') + '</div><div class="muted small" style="margin-top:4px">Switched off = hidden. What the kind of user allows still applies; this only takes away.</div></div>' : '') +
        (u ? '<label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" name="active" style="width:auto"' + (active ? ' checked' : '') + '> Login is switched on</label>' : '') +
        '<div class="err" data-e></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-a="no">Cancel</button><button class="btn primary">' + (u ? 'Save' : 'Create login') + '</button></div></form>';
      document.body.appendChild(m);
      var f = $('form', m);
      $('[data-a=no]', m).onclick = function () { m.remove(); };
      $$('[data-hall]', m).forEach(function (b) { b.onclick = function () { var show = b.getAttribute('data-hall') === '0'; $$('input[name=vis]', m).forEach(function (c) { c.checked = show; }); }; });
      var hiddenOf = function () { var c = $$('input[name=vis]', f); return c.length ? c.filter(function (x) { return !x.checked; }).map(function (x) { return x.value; }) : undefined; };
      f.onsubmit = function (e) {
        e.preventDefault();
        var extras = $$('input[name=x]', f).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
        var b = $('button.primary', f); busy(b, true);
        var done = function (r) { busy(b, false); if (!r.ok) { $('[data-e]', m).textContent = r.error; return; } m.remove(); if (r.data && r.data.tempPassword) E.infoBox('Login created', '<p>Username <b>' + esc(r.data.user.username) + '</b>. Give this one-time password; they must change it when they first sign in:</p><div class="big" style="font-size:28px;letter-spacing:.06em">' + esc(r.data.tempPassword) + '</div>'); else toast('Saved'); load(); };
        if (!u) api('setup.addUser', { username: f.username.value.trim(), name: f.name.value.trim(), mobile: f.mobile.value.trim(), roleId: f.roleId.value, extras: S.user.superAdmin ? extras : undefined, hidden: S.user.superAdmin ? hiddenOf() : undefined }).then(done);
        else {
          var p = { id: u.id, name: f.name.value.trim(), mobile: f.mobile.value.trim() };
          if (f.roleId.value !== u.roleId) p.roleId = f.roleId.value;
          if (S.user.superAdmin) { p.extras = extras; if (hiddenOf() !== undefined) p.hidden = hiddenOf(); }
          if (f.active.checked !== active) p.active = f.active.checked;
          api('setup.updateUser', p).then(done);
        }
      };
    }
    load();
  };
})();
