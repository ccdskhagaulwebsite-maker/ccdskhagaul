/* CCDS Khagaul — website script. Content comes from the Master Dashboard (Google Apps Script). */
(function () {
  'use strict';

  /* ======== SETTINGS: paste the Apps Script web app URL here after deployment ======== */
  var API = window.CCDS_API || 'PASTE_APPS_SCRIPT_WEB_APP_URL_HERE';
  var DASHBOARD = API.indexOf('http') === 0 ? API : '#';

  var CLASSES = ['Nursery','LKG','UKG','STD. I','STD. II','STD. III','STD. IV','STD. V','STD. VI','STD. VII','STD. VIII','STD. IX','STD. X','STD. XI – Science','STD. XI – Commerce','STD. XI – Humanities','STD. XII – Science','STD. XII – Commerce','STD. XII – Humanities'];
  var CLASS_GROUPS = [['Pre-Primary', 0, 3], ['Primary & Middle', 3, 11], ['Secondary', 11, 13], ['Senior Secondary', 13, 19]];
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DEFAULTS = {
    schoolName: 'Christ Church Diocesan School, Khagaul', affiliationLine: 'Affiliated to C.B.S.E., New Delhi up to 10+2 level', affiliationNo: '330894',
    mobile: '+91 9473466902', phone: '+91 6115 232029', email: 'khagaul.ccds@gmail.com', address: 'Hospital Road, Khagaul, Patna - 801105', receptionHours: '8.30am – 2.30pm',
    heroText: 'To build creative, disciplined and dynamic leaders of tomorrow...', whatsapp: '919473466902', session: '',
    tiles: { 'Admissions': true, 'Notice & Circulars': true, 'Downloads': true }, showToppers: true, showBirthdays: true,
    downloadCategories: ['Syllabus', 'Holiday Homework'], calendarTypes: { Holiday: '#C21D1B', Exam: '#1E8E4F', PTM: '#7B3FBF', Event: '#1F6FB2' }
  };

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parse = function (s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var fmtDate = function (s, opts) { if (!s) return ''; var d = parse(s); return isNaN(d) ? s : d.toLocaleDateString('en-IN', opts || { day: 'numeric', month: 'short', year: 'numeric' }); };
  var shortDate = function (s) { return fmtDate(s, { day: 'numeric', month: 'short' }); };
  var days = function (a, b) { return Math.round((parse(b) - parse(a)) / 86400000) + 1; };
  var tel = function (n) { return 'tel:' + String(n).replace(/[^\d+]/g, ''); };
  var initials = function (n) { return String(n || '').split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); };

  var ICON = {
    mob: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFD84D" stroke-width="2" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
    mail: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFD84D" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    fb: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6z"/></svg>',
    ig: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    yt: '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.2.4-2.5.4-3.8s-.1-2.6-.4-3.8zM10 15.1V8.9l5.2 3.1z"/></svg>',
    wa: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
    file: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M12 10v7M9 14l3 3 3-3"/></svg>',
    ext: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
    menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };

  var MENU = [
    ['Home', 'index.html'],
    ['About Us', null, [["Our School", 'our-school.html'], ["Principal's Message", 'principals-message.html'], ['Vision & Mission', 'vision-mission.html'], ['CBSE Affiliation', 'cbse-affiliation.html'], ['Faculty Members', 'faculty.html']]],
    ['CBSE Mandatory', 'cbse-mandatory.html'],
    ['Academics', null, [['Curriculum', 'curriculum.html'], ['Transfer Certificate', 'transfer-certificate.html'], ['CBSE Website ↗', 'https://www.cbse.gov.in']]],
    ['Admissions', null, [['Admissions (Nursery to STD. IX)', 'admissions-nursery-ix.html'], ['Admissions (STD. XI)', 'admissions-xi.html']]],
    ['Gallery', null, [['Photo Gallery', 'photo-gallery.html'], ['Video Gallery', 'video-gallery.html']]],
    ['Notice & Circulars', 'notices.html'],
    ['Downloads', null, []],
    ['Careers', 'careers.html'],
    ['Contact Us', 'contact.html']
  ];
  var here = location.pathname.split('/').pop() || 'index.html';


  /* ======== data: show cached copy instantly, refresh in background ======== */
  var DATA = null;
  function cached() { try { return JSON.parse(localStorage.getItem('ccds_data') || 'null'); } catch (e) { return null; } }
  function settings() { var s = {}; var src = (DATA && DATA.settings) || {}; Object.keys(DEFAULTS).forEach(function (k) { s[k] = (src[k] !== undefined && src[k] !== '' && src[k] !== null) ? src[k] : DEFAULTS[k]; }); Object.keys(src).forEach(function (k) { if (s[k] === undefined) s[k] = src[k]; }); return s; }
  /* The ERP (school records) adds its part to the website: notices sent with the "Website" channel, today's birthdays
     (only with the parents' consent), staff ticked "show on website", achievements and alumni. Nothing is typed twice. */
  var ERP = window.ERP_API || '';
  function erp(action, data) { return fetch(ERP, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: action, data: data || {} }) }).then(function (r) { return r.json(); }); }
  function mergeErp(d, e) {
    if (!d || !e) return d;
    var seen = {}, notices = (e.notices || []).concat(d.notices || []).filter(function (n) { var k = (n.title + '|' + n.date).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    notices.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }); d.notices = notices;
    var names = {}; (d.birthdays || []).forEach(function (b) { names[String(b.name).toLowerCase()] = 1; });
    d.birthdays = (d.birthdays || []).concat((e.birthdays || []).filter(function (b) { return !names[String(b.name).toLowerCase()]; }));
    var fn = {}; (d.faculty || []).forEach(function (f) { var v = f.fields || {}, k = Object.keys(v).filter(function (x) { return /name/i.test(x); })[0]; if (k) fn[String(v[k]).toLowerCase()] = 1; });
    d.faculty = (d.faculty || []).concat((e.faculty || []).filter(function (f) { return !fn[String(f.fields.Name).toLowerCase()]; }));
    d.erpAchievements = e.achievements || []; d.erpAlumni = e.alumni || [];
    // event photos marked "website" in the ERP come first; older dashboard albums stay
    d.albums = (e.albums || []).concat(d.albums || []);
    if (d.settings && d.settings.erpLive) {   // the ERP is live: these come only from the ERP (old dashboard items stay where they make sense)
      if ((e.faculty || []).length) d.faculty = e.faculty;
      d.birthdays = e.birthdays || [];
      d.toppers = (e.achievements || []).map(function (a) { return { name: a.name, 'class': String(a.className || ''), score: [a.result, a.event].filter(Boolean).join(' — '), photo: '', year: String(a.date || '').slice(0, 4) }; }).concat(d.toppers || []);
    }
    return d;
  }
  function fetchData() {
    if (API.indexOf('http') !== 0) return Promise.resolve(null);
    var web = fetch(API + '?action=public', { cache: 'no-store' }).then(function (r) { return r.json(); });
    var fromErp = ERP ? erp('public.site').then(function (r) { return r && r.ok ? r.data : null; }).catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([web, fromErp]).then(function (x) {
      var d = mergeErp(x[0], x[1]);
      try { localStorage.setItem('ccds_data', JSON.stringify(d)); } catch (e) {}
      return d;
    }).catch(function () { return null; });
  }
  function post(body) {
    return fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }

  /* ======== header, menu, footer ======== */
  function menuDownloads(s) { return s.downloadCategories.map(function (c) { return [c, 'downloads.html?cat=' + encodeURIComponent(c)]; }); }
  function isCur(item) { return item[1] === here || (item[2] || []).some(function (x) { return x[1] && x[1].split('?')[0] === here; }); }
  function renderHeader() {
    var s = settings(), pc = s.pageContent || {}, menu = MENU.map(function (m) {
      if (m[0] === 'Downloads') return [m[0], null, menuDownloads(s)];
      if (m[0] === 'Academics') {
        var items = m[2].map(function (x) { return x[0].indexOf('CBSE Website') === 0 && pc.link_cbse ? [x[0], pc.link_cbse] : x; });
        var extra = ((DATA && DATA.infoPages) || []).map(function (p) { return [p.menu || p.title, 'info.html?p=' + encodeURIComponent(p.id)]; });
        if (s.alumniOn) extra.push(['Alumni Registration', 'alumni.html']);
        items.splice(items.length - 1, 0, ...extra);
        return [m[0], null, items];
      }
      return m; });
    var link = function (x) { var ext = x[1].indexOf('http') === 0; return '<a href="' + esc(x[1]) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(x[0]) + '</a>'; };
    var soc = [['facebook', 'Facebook', ICON.fb], ['instagram', 'Instagram', ICON.ig], ['youtube', 'YouTube', ICON.yt]].filter(function (x) { return s[x[0]]; })
      .map(function (x) { return '<a href="' + esc(s[x[0]]) + '" target="_blank" rel="noopener" aria-label="' + x[1] + '">' + x[2] + '</a>'; }).join('');
    var name = '<span>CHRIST CHURCH DIOCESAN SCHOOL,</span><br>KHAGAUL';
    $('#site-header').innerHTML =
      '<div class="strip"><div class="wrap"><div class="l"><a href="' + tel(s.mobile) + '">' + ICON.mob + esc(s.mobile) + '</a><a class="hide-m" href="mailto:' + esc(s.email) + '">' + ICON.mail + esc(s.email) + '</a><span class="aff">CBSE Aff. No. ' + esc(s.affiliationNo) + '</span></div><div class="soc"><a class="lg" href="parent/">Parent Login</a><a class="lg" href="teacher/">Teacher Login</a><a class="lg hide-m" href="erp/">Staff</a>' + soc + '</div></div></div>' +
      '<header class="hdr"><div class="wrap"><a href="index.html"><img class="logo" src="assets/img/logo.png" alt="CCDS Khagaul logo" width="84" height="84"></a><div style="min-width:0"><a href="index.html" style="color:inherit"><p class="sname">' + name + '</p></a><p class="aff-line">' + esc(s.affiliationLine) + '</p></div>' +
      (pc.hdr_btn_text === '-' ? '' : '<a class="btn cta" href="' + esc(pc.hdr_btn_link || 'admissions-nursery-ix.html') + '">' + esc(pc.hdr_btn_text || 'Admissions Open') + '</a>') + '<button class="burger" aria-label="Open menu" aria-expanded="false">' + ICON.menu + '</button></div></header>' +
      '<nav class="nav" aria-label="Main"><div class="full">' + menu.map(function (m) {
        return '<div class="ni' + (isCur(m) ? ' cur' : '') + '">' + (m[2] ? '<a href="' + esc(m[2][0] ? m[2][0][1] : '#') + '">' + esc(m[0]) + ' ▾</a><div class="dd">' + m[2].map(link).join('') + '</div>' : link(m)) + '</div>';
      }).join('') + '</div><div class="mini"><span>Menu</span><button class="allp" aria-expanded="false">' + ICON.menu + '<span>All pages</span></button></div></nav>' +
      '<div class="panel" id="panel"><div class="grid">' + menu.map(function (m) {
        return '<div class="g">' + (m[1] ? link(m) : '<a href="' + esc(m[2][0] ? m[2][0][1] : '#') + '">' + esc(m[0]) + '</a>') + (m[2] ? '<div class="s">' + m[2].map(link).join('') + '</div>' : '') + '</div>';
      }).join('') + '</div></div>';
    var panel = $('#panel'), toggle = function (btn) { var open = panel.classList.toggle('open'); btn.setAttribute('aria-expanded', open); };
    $('.burger').onclick = function () { toggle(this); };
    $('.allp').onclick = function () { toggle(this); this.querySelector('span').textContent = panel.classList.contains('open') ? 'Close' : 'All pages'; };
  }
  function renderFooter() {
    var s = settings();
    var soc = [['facebook', 'Facebook', ICON.fb], ['instagram', 'Instagram', ICON.ig], ['youtube', 'YouTube', ICON.yt]]
      .map(function (x) { return '<a href="' + esc(s[x[0]] || '#') + '" target="_blank" rel="noopener" aria-label="' + x[1] + '">' + x[2] + '</a>'; }).join('');
    $('#site-footer').innerHTML = '<footer class="ftr"><div class="wrap cols">' +
      '<div class="c1"><div class="brand"><img src="assets/img/logo.png" alt="" width="60" height="60" loading="lazy"><p class="sname"><span>CHRIST CHURCH DIOCESAN SCHOOL,</span><br>KHAGAUL</p></div><p style="font-size:14px;margin:14px 0 0">' + esc(s.affiliationLine) + '.</p><div class="soc">' + soc + '</div></div>' +
      '<div class="c2"><h4>Quick Links</h4><div class="links"><a href="cbse-mandatory.html">CBSE Mandatory Disclosure</a><a href="transfer-certificate.html">Transfer Certificate</a><a href="notices.html">Notice &amp; Circulars</a><a href="careers.html">Careers</a><a href="parent/">Parent Login</a><a href="teacher/">Teacher Login</a><a href="erp/">Staff Login (ERP)</a></div></div>' +
      '<div class="c3"><h4>Contact Us</h4><div>' + esc(s.address) + '</div><a href="' + tel(s.phone) + '">Tel: ' + esc(s.phone) + '</a><a href="' + tel(s.mobile) + '">Mob: ' + esc(s.mobile) + '</a><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a><div style="color:#A99595;font-size:13px">Reception: ' + esc(s.receptionHours) + '</div></div>' +
      '</div><div class="copy">© ' + new Date().getFullYear() + ' Christ Church Diocesan School, Khagaul. All rights reserved.<span class="vc" id="vc" title="Website visitors"><small>Visitors</small><b id="vcN">000000</b></span></div></footer>' +
      '<a class="wa" href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">' + ICON.wa + '</a>' +
      '<nav class="mbar" aria-label="Quick actions"><a href="' + tel(s.mobile) + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B3141B" stroke-width="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>Call</a>' +
      '<a href="notices.html"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B3141B" stroke-width="2" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/></svg>Notices</a>' +
      '<a class="apply" href="admissions-nursery-ix.html">Apply Now</a><a href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>WhatsApp</a></nav>';
  }

  /* ======== shared bits ======== */
  function lightboxViewer(photos, start) {
    var i = start, el = document.createElement('div'); el.className = 'lbx'; el.setAttribute('role', 'dialog');
    var draw = function () { el.innerHTML = '<button class="nb" aria-label="Previous photo">‹</button><img src="' + esc(photos[i]) + '" alt=""><button class="nb" aria-label="Next photo">›</button><button class="x" aria-label="Close">×</button><div class="ct">' + (i + 1) + ' / ' + photos.length + '</div>';
      var b = el.querySelectorAll('.nb'); b[0].onclick = function () { i = (i + photos.length - 1) % photos.length; draw(); }; b[1].onclick = function () { i = (i + 1) % photos.length; draw(); }; el.querySelector('.x').onclick = close; };
    var key = function (e) { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') { i = (i + photos.length - 1) % photos.length; draw(); } if (e.key === 'ArrowRight') { i = (i + 1) % photos.length; draw(); } };
    var close = function () { el.remove(); document.removeEventListener('keydown', key); };
    el.onclick = function (e) { if (e.target === el) close(); };
    document.addEventListener('keydown', key); draw(); document.body.appendChild(el);
  }
  function setMsg(el, ok, text) { el.className = 'msg ' + (ok ? 'ok' : 'err'); el.textContent = text; }
  function fileToB64(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result.split(',')[1]); }; r.onerror = rej; r.readAsDataURL(file); }); }

  /* ======== page renderers ======== */
  var PAGES = {};

  PAGES.home = function () {
    var s = settings(), d = DATA || {};
    if (s.buildingPhoto) $('.hero').style.backgroundImage = 'url("' + s.buildingPhoto + (window.innerWidth < 700 ? '=w1000' : '=w1800') + '")';
    $('#heroText').textContent = s.heroText;
    // marquees
    var notices = (d.notices || []).filter(function (n) { return n.inMarquee; });
    var mq = (d.marquees || [{ id: 'welcome', label: 'Welcome', text: 'Welcome to the official website of CHRIST CHURCH DIOCESAN SCHOOL, KHAGAUL' }]).map(function (m, i) {
      var items = m.id === 'notice' ? notices.map(function (n) { return '<a href="notices.html#notice-' + esc(n.id) + '">' + esc(n.title) + '</a>'; }) : (m.text ? [m.link ? '<a href="' + esc(m.link) + '">' + esc(m.text) + '</a>' : '<a>' + esc(m.text) + '</a>'] : []);
      if (!items.length) return '';
      var cls = m.id === 'welcome' ? 'm1' : m.id === 'timings' ? 'm2' : m.id === 'notice' ? 'm3' : ['m1', 'm2', 'm3'][i % 3];
      var row = items.join('<span aria-hidden="true">•</span>');
      return '<div class="mq ' + cls + '"><div class="tag">' + esc(m.label) + '</div><div class="run"><div class="track">' + row + '<span aria-hidden="true">' + row.replace(/<a /g, '<a tabindex="-1" ') + '</span></div></div></div>';
    }).join('');
    $('#marquees').innerHTML = mq;
    // slideshow
    var slides = d.slides || [], box = $('#slides');
    if (!slides.length) box.parentElement.style.display = 'none';
    else {
      box.parentElement.style.display = '';
      box.innerHTML = slides.map(function (x, i) { return '<img src="' + esc(x.src) + '" alt="' + esc(x.caption || 'School photo') + '"' + (i ? ' loading="lazy"' : '') + (i === 0 ? ' class="on"' : '') + '>'; }).join('') +
        '<div class="dots">' + slides.map(function (x, i) { return '<button aria-label="Show photo ' + (i + 1) + '"' + (i === 0 ? ' class="on"' : '') + '></button>'; }).join('') + '</div>';
      var cur = 0, imgs = box.querySelectorAll('img'), dots = box.querySelectorAll('.dots button');
      var show = function (n) { imgs[cur].classList.remove('on'); dots[cur].classList.remove('on'); cur = n; imgs[cur].classList.add('on'); dots[cur].classList.add('on'); };
      dots.forEach(function (b, i) { b.onclick = function () { show(i); }; });
      clearInterval(PAGES._t); if (slides.length > 1) PAGES._t = setInterval(function () { show((cur + 1) % imgs.length); }, 4000);
    }
    // birthdays
    var bd = d.birthdays || [], bbox = $('#bday');
    if (!s.showBirthdays || !bd.length) bbox.style.display = 'none';
    else {
      bbox.style.display = '';
      $('#bdayCount').textContent = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) + ' · ' + bd.length + (bd.length === 1 ? ' birthday today' : ' birthdays today');
      $('#bdayList').innerHTML = bd.map(function (k) { return '<div class="kid"><div class="pic"' + (k.photo ? ' style="background-image:url(\'' + esc(k.photo) + '=w200\')"' : '') + '>' + (k.photo ? '' : esc(initials(k.name))) + '</div><b>' + esc(k.name) + '</b><small>' + esc(k['class']) + '</small></div>'; }).join('');
    }
    // tiles
    var TI = {
      adm: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
      not: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
      dl: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>',
      gal: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
      tc: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15l2 2 4-4"/></svg>',
      cbse: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>'
    };
    var hasGallery = (d.albums || []).length + (d.videos || []).length > 0;
    var T = { 'Admissions': [TI.adm, 'Nursery to IX and XI', 'admissions-nursery-ix.html', true], 'Notice & Circulars': [TI.not, 'Daily notices', 'notices.html', (d.notices || []).length > 0], 'Downloads': [TI.dl, 'Syllabus & homework', 'downloads.html', (d.downloads || []).length > 0],
      'Gallery': [TI.gal, 'Photos & videos', (d.albums || []).length ? 'photo-gallery.html' : 'video-gallery.html', hasGallery], 'Transfer Certificate': [TI.tc, 'Download your TC', 'transfer-certificate.html', true], 'CBSE Mandatory': [TI.cbse, 'Public disclosure', 'cbse-mandatory.html', (d.cbse || []).some(function (c) { return c.file; })] };
    var tl = Object.keys(T).filter(function (k) { return s.tiles[k] && T[k][3]; });
    $('#tiles').style.display = tl.length ? '' : 'none';
    $('#tiles').innerHTML = tl.map(function (k) { var t = T[k]; return '<a class="tile card" href="' + t[2] + '"><span class="ic">' + t[0] + '</span><span><b>' + esc(k) + '</b><small>' + esc(t[1]) + '</small></span></a>'; }).join('');
    // toppers
    var tp = d.toppers || [];
    if (!s.showToppers || !tp.length) $('#toppers').style.display = 'none';
    else { $('#toppers').style.display = ''; $('#topGrid').innerHTML = tp.map(function (t) { return '<div class="top-card"><div class="pic"' + (t.photo ? ' style="background-image:url(\'' + esc(t.photo) + '=w240\')"' : '') + '></div><b>' + esc(t.name) + '</b><small>' + esc(t['class']) + (t.year ? ' · ' + esc(t.year) : '') + '</small><div class="sc">' + esc(t.score) + '</div></div>'; }).join(''); }
    calendar();
    // social
    var fb = s.facebook, ig = s.instagram, feed = s.fbFeed || [], fposts = s.facebookPosts || [];
    if (feed.length) $('#fbBody').innerHTML = '<div class="fbfeed">' + feed.map(function (p) { return '<a class="fbpost" href="' + esc(p.link || fb) + '" target="_blank" rel="noopener">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy">' : '') + '<div><small>' + esc(p.time) + '</small><p>' + esc(p.text || 'View post on Facebook') + '</p></div></a>'; }).join('') + '</div>';
    else if (fposts.length) $('#fbBody').innerHTML = '<div class="fbfeed">' + fposts.map(function (u) { return '<iframe title="Facebook post" loading="lazy" style="width:100%;height:520px;border:0;display:block" src="https://www.facebook.com/plugins/post.php?href=' + encodeURIComponent(u) + '&show_text=true&width=500" allow="encrypted-media"></iframe>'; }).join('') + '</div>';
    else $('#fbBody').innerHTML = fb ? '<iframe title="School Facebook page" loading="lazy" height="420" src="https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(fb) + '&tabs=timeline&width=500&height=420&small_header=true&adapt_container_width=true&hide_cover=false"></iframe><p style="margin:10px 0 0;font-size:13px;color:#7a6a6a;text-align:center">Posts not showing? <a href="' + esc(fb) + '" target="_blank" rel="noopener">Open our Facebook page</a></p>' : '<div class="follow">Facebook page coming soon.</div>';
    $('#fbFollow').href = fb || '#'; $('#igFollow').href = ig || '#';
    var posts = (s.instagramPosts || []).map(function (u) { var m = String(u).match(/instagram\.com\/(p|reel)\/([\w-]+)/); return m ? 'https://www.instagram.com/' + m[1] + '/' + m[2] + '/embed' : null; }).filter(Boolean);
    $('#igBody').innerHTML = posts.length ? '<div class="igrow">' + posts.map(function (src) { return '<iframe title="Instagram post" loading="lazy" src="' + esc(src) + '" scrolling="no"></iframe>'; }).join('') + '</div>'
      : '<div class="follow"><p style="margin:0 0 14px">Photos and reels from school life.</p>' + (ig ? '<a class="btn" style="background:#C13584" href="' + esc(ig) + '" target="_blank" rel="noopener">Open our Instagram</a>' : 'Instagram page coming soon.') + '</div>';
    // pop-up poster
    var lb = d.lightbox || [];
    var seen = false; try { seen = s.popupShow !== 'every' && !!sessionStorage.getItem('ccds_lb_seen'); } catch (e) {}
    if (lb.length && !seen && !document.querySelector('.popup')) setTimeout(function () { if (!document.querySelector('.popup')) popup(lb); }, (s.popupDelay === undefined ? 1 : +s.popupDelay || 0) * 1000);
  };

  function popup(list) {
    try { sessionStorage.setItem('ccds_lb_seen', '1'); } catch (e) {}
    var i = 0, el = document.createElement('div'); el.className = 'popup'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Announcement');
    var draw = function () { var p = list[i];
      el.innerHTML = '<div class="box"><button class="x" aria-label="Close">×</button><img src="' + esc(p.src) + '=w1200" alt="Announcement poster"><div class="go">' + (list.length > 1 ? '<div class="pdots">' + list.map(function (x, k) { return '<button aria-label="Poster ' + (k + 1) + '"' + (k === i ? ' class="on"' : '') + '></button>'; }).join('') + '</div>' : '') + (p.link ? '<a class="btn y" href="' + esc(p.link) + '">' + esc(p.buttonText || 'Know more') + '</a>' : '') + '</div></div>';
      el.querySelector('.x').onclick = function () { el.remove(); };
      el.querySelectorAll('.pdots button').forEach(function (b, k) { b.onclick = function () { i = k; draw(); }; });
      if (!p.link && list.length < 2) el.querySelector('.go').remove();
    };
    el.onclick = function (e) { if (e.target === el) el.remove(); };
    draw(); document.body.appendChild(el);
    if (list.length > 1) var t = setInterval(function () { if (!document.body.contains(el)) return clearInterval(t); i = (i + 1) % list.length; draw(); }, 5000);
  }

  var calOffset = 0;
  function calendar() {
    var s = settings(), cal = (DATA && DATA.calendar) || [], col = s.calendarTypes, now = new Date(), today = iso(now);
    var base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1), y = base.getFullYear(), m = base.getMonth();
    var first = base.getDay(), dim = new Date(y, m + 1, 0).getDate(), h = '';
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (w, i) { h += '<div class="dw' + (i ? '' : ' su') + '">' + w + '</div>'; });
    for (var i = 0; i < first; i++) h += '<div></div>';
    for (var dd = 1; dd <= dim; dd++) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(dd), ev = cal.filter(function (c) { return c.start <= ds && c.end >= ds; });
      var e = ev.find(function (c) { return c.type === 'Holiday'; }) || ev[0], c = e ? (col[e.type] || '#666') : null, sun = (first + dd - 1) % 7 === 0;
      h += '<div class="d' + (sun ? ' su' : '') + (ds === today ? ' today' : '') + '"' + (e ? ' title="' + esc(ev.map(function (x) { return x.title + ' (' + x.type + ')'; }).join(', ')) + '" style="background:' + c + '1F;color:' + c + ';font-weight:700;box-shadow:inset 0 -3px 0 ' + c + '"' : '') + '>' + dd + '</div>';
    }
    $('#calMonth').textContent = MONTHS[m] + ' ' + y; $('#calGrid').innerHTML = h;
    $('#legend').innerHTML = Object.keys(col).map(function (k) { return '<span><i style="background:' + col[k] + '"></i>' + esc(k) + '</span>'; }).join('');
    var up = cal.filter(function (c) { return c.end >= today && c.type !== 'Holiday'; }).slice(0, 2);
    $('#events').innerHTML = up.length ? up.map(function (c) { var k = col[c.type] || '#666', d0 = parse(c.start);
      return '<div class="ev card"><div class="dt" style="background:' + k + '1F;color:' + k + '"><b>' + pad(d0.getDate()) + '</b><small>' + MONTHS[d0.getMonth()].slice(0, 3).toUpperCase() + '</small></div><div><b>' + esc(c.title) + '</b><div style="font-size:13px;color:#6B5A5A">' + esc(c.type) + (c.end !== c.start ? ' · till ' + shortDate(c.end) : '') + '</div></div></div>'; }).join('') : '<p class="empty">No upcoming events.</p>';
    var hol = cal.filter(function (c) { return c.end >= today && c.type === 'Holiday'; }).slice(0, 4);
    $('#holidays').innerHTML = hol.length ? hol.map(function (c) { var n = days(c.start, c.end);
      return '<div class="hol"><div><b>' + esc(c.title) + '</b><small>' + shortDate(c.start) + (c.end !== c.start ? ' – ' + shortDate(c.end) : '') + '</small></div><span class="n">' + n + (n === 1 ? ' day' : ' days') + '</span></div>'; }).join('') : '<p class="empty">No upcoming holidays.</p>';
  }

  PAGES.notices = function () {
    var all = (DATA && DATA.notices) || [], q = $('#q'), mo = $('#mo'), box = $('#noticeList'), hash = location.hash.replace('#', '');
    var months = []; all.forEach(function (n) { var k = String(n.date).slice(0, 7); if (months.indexOf(k) < 0) months.push(k); });
    mo.innerHTML = '<option value="">All months</option>' + months.map(function (k) { return '<option value="' + k + '">' + MONTHS[+k.slice(5) - 1] + ' ' + k.slice(0, 4) + '</option>'; }).join('');
    var week = iso(new Date(Date.now() - 4 * 86400000));
    var draw = function () {
      var t = q.value.toLowerCase(), m = mo.value;
      var list = all.filter(function (n) { return (!m || String(n.date).indexOf(m) === 0) && (!t || (n.title + ' ' + (n.text || '')).toLowerCase().indexOf(t) >= 0); });
      box.innerHTML = list.length ? list.map(function (n) { var d0 = parse(n.date);
        var badge = n.type === 'PDF' ? 'background:#FDECEC;color:#B3141B' : n.type === 'Image' ? 'background:#E4F0FA;color:#1F6FB2' : 'background:#F1ECEC;color:#5A4A4A';
        return '<article class="notice card' + ('notice-' + n.id === hash ? ' hl' : '') + '" id="notice-' + esc(n.id) + '"><div class="row"><div class="date"><b>' + pad(d0.getDate()) + '</b><small>' + MONTHS[d0.getMonth()].slice(0, 3).toUpperCase() + ' ' + d0.getFullYear() + '</small></div><div style="flex:1;min-width:0">' +
          '<span class="chip" style="' + badge + '">' + esc(n.type) + '</span>' + (n.date >= week ? ' <span class="chip" style="background:#E52A27;color:#fff">New</span>' : '') +
          '<h2>' + esc(n.title) + '</h2>' + (n.text ? '<p>' + esc(n.text) + '</p>' : '') +
          (n.type === 'Image' && n.file ? '<img src="' + esc(n.file) + '=w1200" alt="' + esc(n.title) + '" loading="lazy" data-full="' + esc(n.file) + '=w2000">' : '') +
          (n.type === 'PDF' && n.file ? '<p><a class="btn" href="' + esc(n.file) + '" target="_blank" rel="noopener">Open PDF</a></p>' : '') +
          '<p class="share"><a class="wa-share" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('📢 ' + n.title + ' — CCDS Khagaul\n' + location.origin + '/notices.html#notice-' + n.id) + '">' + ICON.wa.replace('width="30" height="30"', 'width="18" height="18"') + ' Share on WhatsApp</a></p></div></div></article>'; }).join('') : '<p class="empty">No notices found.</p>';
      box.querySelectorAll('img[data-full]').forEach(function (im) { im.onclick = function () { lightboxViewer([im.dataset.full], 0); }; });
    };
    q.oninput = draw; mo.onchange = draw; draw();
    if (hash) { var el = document.getElementById(hash); if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100); }
  };

  PAGES.downloads = function () {
    var s = settings(), cats = s.downloadCategories, cat = new URLSearchParams(location.search).get('cat') || cats[0];
    if (cats.indexOf(cat) < 0) cat = cats[0];
    document.title = cat + ' — CCDS Khagaul'; $('#dlTitle').textContent = cat;
    $('#dlSub').textContent = (s.session ? 'Session ' + s.session + ' · ' : '') + 'Tap your class to open the file.';
    $('#dlTabs').innerHTML = cats.map(function (c) { return '<a href="downloads.html?cat=' + encodeURIComponent(c) + '"' + (c === cat ? ' class="on" aria-current="page"' : '') + '>' + esc(c) + '</a>'; }).join('');
    var files = ((DATA && DATA.downloads) || []).filter(function (d) { return d.category === cat; });
    $('#dlBody').innerHTML = CLASS_GROUPS.map(function (g) {
      return '<h2 class="dgroup">' + g[0] + '</h2><div class="dgrid">' + CLASSES.slice(g[1], g[2]).map(function (c) { var f = files.find(function (x) { return x['class'] === c; });
        return '<a class="dl' + (f ? '' : ' off') + '" href="' + (f ? esc(f.file) : '#') + '"' + (f ? ' target="_blank" rel="noopener"' : ' aria-disabled="true"') + '><span class="ic">' + ICON.file + '</span><span><b>' + esc(c) + '</b><small>' + (f ? 'PDF' + (f.updated ? ' · updated ' + shortDate(f.updated) : '') : 'Coming soon') + '</small></span></a>'; }).join('') + '</div>';
    }).join('');
  };

  PAGES.cbse = function () {
    var docs = ((DATA && DATA.cbse) || []).filter(function (d) { return String(d.title).indexOf('Curriculum:') !== 0; });
    if (!docs.length) return;
    $('#docs').innerHTML = docs.map(function (d, i) { return '<a class="doc' + (d.file ? '' : ' off') + '" href="' + (d.file ? esc(d.file) : '#') + '"' + (d.file ? ' target="_blank" rel="noopener"' : '') + '><span class="n">' + (i + 1) + '</span><b>' + esc(d.title) + '</b>' + (d.updated ? '<small>Updated ' + fmtDate(d.updated) + '</small>' : '') + '<span class="open">' + (d.file ? 'Open ' + ICON.ext : 'Coming soon') + '</span></a>'; }).join('');
  };

  PAGES.curriculum = function () {
    var docs = (DATA && DATA.cbse) || [];
    [['#aisse', 'Curriculum: AISSE - X'], ['#aissce', 'Curriculum: AISSCE - XII']].forEach(function (x) {
      var d = docs.find(function (c) { return c.title === x[1]; }), a = $(x[0]);
      if (d && d.file) { a.href = d.file; a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('href'); a.style.opacity = '.6'; a.title = 'Coming soon'; }
    });
  };

  PAGES.tc = function () {
    var f = $('#tcForm'), out = $('#tcOut');
    f.onsubmit = function (e) {
      e.preventDefault(); var btn = $('button', f), adm = $('#adm').value.trim(), dob = $('#dob').value;
      if (!adm || !dob) return;
      var win = window.open('', '_blank'); // open now so pop-up blockers allow it
      btn.disabled = true; btn.textContent = 'Please wait…';
      post({ action: 'tc', admissionNo: adm, dob: dob }).then(function (r) {
        if (r.ok) {
          var bytes = atob(r.pdfBase64), arr = new Uint8Array(bytes.length); for (var i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
          var url = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }));
          if (win) win.location.href = url;
          var a = document.createElement('a'); a.href = url; a.download = r.fileName; document.body.appendChild(a); a.click(); a.remove();
          out.innerHTML = '<div class="card" style="padding:36px;text-align:center"><div style="width:68px;height:68px;margin:0 auto;border-radius:50%;background:#E8F6EE;display:flex;align-items:center;justify-content:center"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#17643A" stroke-width="2.4" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></div><h3 style="margin:16px 0 8px;font-size:22px">Your TC is downloading</h3><p style="margin:0 auto;max-width:440px;color:#5A4A4A;line-height:1.6">The Transfer Certificate of <b>' + esc(r.name) + '</b>' + (r['class'] ? ' (' + esc(r['class']) + ')' : '') + ' has opened in a new tab and is saved to your downloads.</p><p style="margin-top:22px"><a class="btn" href="' + url + '" download="' + esc(r.fileName) + '">Didn\'t open? Download again</a></p>' + (r.tcNo ? '<p style="font-size:13px;color:#8A7676">TC No. ' + esc(r.tcNo) + (r.issueDate ? ' · Issued ' + fmtDate(r.issueDate) : '') + '</p>' : '') + '</div>';
        } else {
          if (win) win.close();
          var s = settings();
          out.innerHTML = '<div class="card" style="padding:36px;text-align:center"><h3 style="margin:0 0 8px;font-size:20px">' + (r.notFound ? 'No TC found' : 'Could not fetch the TC') + '</h3><p style="margin:0 auto;max-width:420px;color:#5A4A4A;line-height:1.6">' + esc(r.notFound ? 'Please check the admission number and date of birth. If the details are correct, please contact the school office.' : r.error) + '</p><div style="margin-top:18px;font-weight:700;color:#B3141B">' + esc(s.phone) + ' · ' + esc(s.receptionHours) + '</div>' + (r.notFound ? '<p style="margin:16px auto 0;max-width:420px;color:#5A4A4A;font-size:14px">TCs issued from the 2027–28 session are in the new school system: <a href="erp/online.html" style="color:#B3141B;font-weight:700">look there</a>.</p>' : '') + '</div>';
        }
      }).catch(function () { if (win) win.close(); out.innerHTML = '<div class="card" style="padding:28px">Could not connect. Please check your internet and try again.</div>'; })
        .finally(function () { btn.disabled = false; btn.textContent = 'Download Transfer Certificate'; });
    };
  };

  PAGES.photos = function () {
    var albums = (DATA && DATA.albums) || [], box = $('#gallery');
    var list = function () {
      box.innerHTML = albums.length ? '<div class="agrid">' + albums.map(function (a, i) { return '<button class="album" data-i="' + i + '"><div class="cv" style="background-image:url(\'' + esc(a.cover) + '=w600\')"><span class="cnt">' + a.photos.length + ' photos</span></div><div class="t"><b>' + esc(a.name) + '</b><small>' + fmtDate(a.date, { month: 'long', year: 'numeric' }) + '</small></div></button>'; }).join('') + '</div>' : '<p class="empty">Albums will appear here soon.</p>';
      box.querySelectorAll('.album').forEach(function (b) { b.onclick = function () { open(+b.dataset.i); }; });
    };
    var open = function (i) { var a = albums[i]; history.replaceState(null, '', '#album-' + a.id);
      box.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin-bottom:24px"><button class="btn o" id="back">← All albums</button><h2 class="h2" style="margin:0">' + esc(a.name) + '</h2><span style="color:#8A7676">' + a.photos.length + ' photos</span></div><div class="pgrid">' + a.photos.map(function (p, k) { return '<button aria-label="Open photo ' + (k + 1) + '" data-k="' + k + '" style="background-image:url(\'' + esc(p) + '=w400\')"></button>'; }).join('') + '</div>';
      $('#back').onclick = function () { history.replaceState(null, '', location.pathname); list(); };
      box.querySelectorAll('.pgrid button').forEach(function (b) { b.onclick = function () { lightboxViewer(a.photos.map(function (p) { return p + '=w2000'; }), +b.dataset.k); }; });
      window.scrollTo({ top: box.offsetTop - 80, behavior: 'smooth' });
    };
    var h = location.hash.match(/album-(.+)/), idx = h ? albums.findIndex(function (a) { return a.id === h[1]; }) : -1;
    idx >= 0 ? open(idx) : list();
  };

  PAGES.videos = function () {
    var vids = (DATA && DATA.videos) || [], box = $('#videos');
    box.innerHTML = vids.length ? '<div class="vgrid">' + vids.map(function (v, i) { var th = v.youtubeId ? 'https://i.ytimg.com/vi/' + v.youtubeId + '/hqdefault.jpg' : '';
      return '<button class="vid" data-i="' + i + '"><div class="th"' + (th ? ' style="background-image:url(\'' + th + '\')"' : '') + '><span class="pl"><svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="chip src" style="' + (v.source === 'YouTube' ? 'background:#FF0000;color:#fff' : 'background:#FFD200;color:#1A1414') + '">' + esc(v.source) + '</span></div><div class="t"><b>' + esc(v.title) + '</b><small>' + fmtDate(v.date, { month: 'long', year: 'numeric' }) + '</small></div></button>'; }).join('') + '</div>' : '<p class="empty">Videos will appear here soon.</p>';
    box.querySelectorAll('.vid').forEach(function (b) { b.onclick = function () { var v = vids[+b.dataset.i];
      var src = v.youtubeId ? 'https://www.youtube-nocookie.com/embed/' + v.youtubeId + '?autoplay=1&rel=0' : v.file;
      var el = document.createElement('div'); el.className = 'lbx'; el.innerHTML = '<iframe class="player" src="' + esc(src) + '" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe><button class="x" aria-label="Close">×</button>';
      var close = function () { el.remove(); }; el.querySelector('.x').onclick = close; el.onclick = function (e) { if (e.target === el) close(); }; document.body.appendChild(el); }; });
  };

  PAGES.admissions = function () {
    var level = document.body.dataset.level, a = ((DATA && DATA.admissions) || []).find(function (x) { return x.level === level; }) || {}, s = settings();
    if (s.session) $('#admSession').textContent = 'Session ' + s.session;
    $('#admStatus').innerHTML = a.open ? '<span class="chip" style="background:#E8F6EE;color:#17643A">Registration open</span>' : '<span class="chip" style="background:#F1ECEC;color:#5A4A4A">Registration closed</span>';
    $('#admNotice').textContent = a.noticeText || 'The admission notice will be published here.';
    $('#admNoticePdf').innerHTML = a.noticeFile ? '<a href="' + esc(a.noticeFile) + '" target="_blank" rel="noopener" style="font-weight:700">Open notice PDF →</a>' : '';
    var pb = $('#prospectus'); pb.style.opacity = ''; if (a.prospectus) { pb.href = a.prospectus; pb.target = '_blank'; pb.textContent = 'Download Prospectus (PDF)'; } else { pb.removeAttribute('href'); pb.textContent = 'Prospectus coming soon'; pb.style.opacity = '.6'; }
    var rb = $('#register');
    rb.style.opacity = '';
    if (a.open && a.formUrl) { rb.href = 'apply.html' + (level === 'STD. XI' ? '?l=xi' : ''); rb.removeAttribute('target'); rb.textContent = 'Start Registration'; $('#regNote').textContent = 'The online admission form opens on our website.'; }
    else { rb.removeAttribute('href'); rb.style.opacity = '.6'; rb.textContent = 'Registration closed'; $('#regNote').textContent = 'Registration for the new session will open here. Please check the notice above.'; }
  };

  PAGES.apply = function () {
    var xi = /[?&]l=xi/.test(location.search), level = xi ? 'STD. XI' : 'Nursery to STD. IX';
    var a = ((DATA && DATA.admissions) || []).find(function (x) { return x.level === level; }) || {};
    $('#apTitle').textContent = 'Online Admission — ' + (xi ? 'STD. XI' : 'Nursery to STD. IX');
    var box = $('#apBox'), nw = $('#apNew');
    if (!DATA) return;
    if (!(a.open && a.formUrl)) { box.innerHTML = '<p style="padding:40px;text-align:center;color:#6B5A5A">Registration is closed at the moment. Please see the <a href="' + (xi ? 'admissions-xi.html' : 'admissions-nursery-ix.html') + '">admission notice</a>.</p>'; nw.parentNode.style.display = 'none'; return; }
    nw.href = a.formUrl;
    var cur = box.querySelector('iframe');
    if (cur && cur.dataset.src === a.formUrl) return;
    box.innerHTML = '<iframe title="Online admission form" data-src="' + esc(a.formUrl) + '" src="' + esc(a.formUrl) + '" style="display:block;width:100%;height:calc(100vh - 120px);min-height:640px;border:0" allow="clipboard-write; payment" allowfullscreen></iframe>';
  };

  PAGES.careers = function () {
    var vac = (DATA && DATA.vacancies) || [];
    $('#vacancies').innerHTML = vac.length ? vac.map(function (v) { return '<div class="card" style="padding:22px 24px;display:flex;flex-wrap:wrap;gap:16px;align-items:center"><div style="flex:1 1 360px;min-width:0"><b style="font-size:18px">' + esc(v.post) + '</b><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;color:#5A4A4A">' + (v.qualification ? '<span>Qualification: ' + esc(v.qualification) + '</span>' : '') + (v.experience ? '<span>Experience: ' + esc(v.experience) + '</span>' : '') + (v.lastDate ? '<span style="color:#B3141B;font-weight:600">Last date: ' + fmtDate(v.lastDate) + '</span>' : '') + '</div></div><a class="btn" href="#apply" data-post="' + esc(v.post) + '">Apply</a></div>'; }).join('') : '<div class="card" style="padding:26px;color:#5A4A4A">There are no open vacancies right now. You can still send us your CV below — we will contact you when a suitable position opens.</div>';
    var sel = $('#cpos'); sel.innerHTML = '<option>General application</option>' + vac.map(function (v) { return '<option>' + esc(v.post) + '</option>'; }).join('');
    document.querySelectorAll('[data-post]').forEach(function (b) { b.onclick = function () { sel.value = b.dataset.post; }; });
    var f = $('#cvForm'), msg = $('#cvMsg');
    f.onsubmit = function (e) {
      e.preventDefault(); var btn = $('button[type=submit]', f), file = $('#cfile').files[0];
      if (!/^\d{10}$/.test($('#cmob').value.replace(/\D/g, '').slice(-10))) return setMsg(msg, false, 'Please enter a valid 10-digit mobile number.');
      if (file && file.size > 5 * 1024 * 1024) return setMsg(msg, false, 'CV file is too large (max 5 MB).');
      if (file && file.type !== 'application/pdf') return setMsg(msg, false, 'Please upload your CV as a PDF.');
      btn.disabled = true; btn.textContent = 'Sending…';
      (file ? fileToB64(file) : Promise.resolve('')).then(function (b64) {
        return post({ action: 'career', name: $('#cname').value, mobile: $('#cmob').value, email: $('#cemail').value, position: sel.value, qualification: $('#cqual').value, experience: $('#cexp').value, message: $('#cmsg').value, cvBase64: b64, website: $('#cweb').value });
      }).then(function (r) { if (r.ok) { f.reset(); setMsg(msg, true, 'Thank you! Your application has been received.'); } else setMsg(msg, false, r.error); })
        .catch(function () { setMsg(msg, false, 'Could not send. Please check your internet and try again.'); })
        .finally(function () { btn.disabled = false; btn.textContent = 'Submit Application'; });
    };
  };

  PAGES.info = function () {
    var id = (location.search.match(/[?&]p=([^&]+)/) || [])[1], list = (DATA && DATA.infoPages) || [];
    var p = list.filter(function (x) { return x.id === decodeURIComponent(id || ''); })[0];
    if (!DATA) return;
    if (!p) { $('#infoTitle').textContent = 'Page not found'; $('#infoBody').innerHTML = '<p class="empty">This information is not available yet. <a href="index.html">Go to the home page</a>.</p>'; return; }
    document.title = p.title + ' — Christ Church Diocesan School, Khagaul';
    $('#infoTitle').textContent = p.title;
    var html = '', lines = String(p.content || '').replace(/\r/g, '').split('\n'), i = 0;
    while (i < lines.length) {
      if (lines[i].indexOf('|') >= 0) { var rows = []; while (i < lines.length && lines[i].indexOf('|') >= 0) { rows.push(lines[i].split('|').map(function (c) { return c.trim(); })); i++; }
        html += '<div class="tw"><table><thead><tr>' + rows[0].map(function (c) { return '<th>' + fmtText(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + fmtText(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; continue; }
      if (/^\s*[-•]\s+/.test(lines[i])) { var li = []; while (i < lines.length && /^\s*[-•]\s+/.test(lines[i])) { li.push('<li>' + fmtText(lines[i].replace(/^\s*[-•]\s+/, '')) + '</li>'); i++; } html += '<ul>' + li.join('') + '</ul>'; continue; }
      if (/^\s*#\s+/.test(lines[i])) { html += '<h2 class="h2" style="font-size:26px;margin:26px 0 8px">' + fmtText(lines[i].replace(/^\s*#\s+/, '')) + '</h2>'; i++; continue; }
      var para = []; while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') < 0 && !/^\s*([-•#])\s+/.test(lines[i])) { para.push(lines[i]); i++; }
      if (para.length) html += '<p>' + fmtText(para.join('\n')) + '</p>'; else i++;
    }
    if (p.file) html += '<p><a class="btn" href="' + esc(p.file) + '" target="_blank" rel="noopener">' + ICON.file + ' Download (PDF)</a></p>';
    if (p.updated) html += '<p class="help" style="margin-top:24px;color:#8A7676;font-size:14px">Last updated: ' + esc(fmtDate(p.updated)) + '</p>';
    $('#infoBody').innerHTML = html || '<p class="empty">Coming soon.</p>';
  };

  PAGES.alumni = function () {
    var s = settings(), pc = s.pageContent || {};
    if (DATA && !s.alumniOn) { $('#alForm').outerHTML = '<p class="empty">Alumni registration is closed at the moment.</p>'; return; }
    if (pc.alumni_intro) $('#alIntro').innerHTML = String(pc.alumni_intro).split(/\n\s*\n/).map(function (x) { return '<p>' + fmtText(x.trim()) + '</p>'; }).join('');
    var f = $('#alForm'), msg = $('#alMsg'); if (!f || f.dataset.ready) return; f.dataset.ready = '1';
    f.onsubmit = function (e) {
      e.preventDefault(); var btn = $('button[type=submit]', f);
      if (!$('#alname').value.trim()) return setMsg(msg, false, 'Please enter your name.');
      if (!/^(19|20)\d\d$/.test($('#albatch').value.trim())) return setMsg(msg, false, 'Please enter your passing-out year, e.g. 2015.');
      if (!/^\d{10}$/.test($('#almob').value.replace(/\D/g, '').slice(-10))) return setMsg(msg, false, 'Please enter a valid 10-digit mobile number.');
      btn.disabled = true; setMsg(msg, true, 'Sending…');
      var liveA = DATA && DATA.settings && DATA.settings.erpLive && ERP;
      var toDashA = function () { return post({ action: 'alumni', name: $('#alname').value.trim(), batch: $('#albatch').value.trim(), mobile: $('#almob').value.trim(), email: $('#alemail').value.trim(), occupation: $('#alocc').value.trim(), city: $('#alcity').value.trim(), message: $('#altext').value.trim(), website: $('#alweb').value }); };
      (liveA ? erp('online.alumni', { name: $('#alname').value.trim(), yearLeft: $('#albatch').value.trim(), mobile: $('#almob').value.trim(), email: $('#alemail').value.trim(), work: $('#alocc').value.trim(), city: $('#alcity').value.trim(), message: $('#altext').value.trim() }).then(function (r) { return r && r.ok ? { ok: true, viaErp: true } : toDashA(); }).catch(toDashA) : toDashA())
        .then(function (r) { if (r.ok) { if (ERP && !r.viaErp && !$('#alweb').value) erp('online.alumni', { name: $('#alname').value.trim(), yearLeft: $('#albatch').value.trim(), mobile: $('#almob').value.trim(), email: $('#alemail').value.trim(), work: $('#alocc').value.trim(), city: $('#alcity').value.trim(), message: $('#altext').value.trim() }).catch(function () {}); f.reset(); setMsg(msg, true, 'Thank you for registering! The school will stay in touch with you.'); } else setMsg(msg, false, r.error); })
        .catch(function () { setMsg(msg, false, 'Could not send. Please check your internet and try again.'); })
        .then(function () { btn.disabled = false; });
    };
  };

  PAGES.principal = function () {
    var s = settings(), el = $('#pPhoto');
    if (el && s.principalPhoto) { el.textContent = ''; el.style.backgroundImage = "url('" + s.principalPhoto + "=w600')"; }
  };

  function mapSrc(m, s) {
    m = String(m || '').trim();
    var src = m.match(/src="([^"]+)"/); if (src) m = src[1];
    if (m.indexOf('google.com/maps/embed') >= 0 || m.indexOf('output=embed') >= 0) return m;
    var q = m.match(/[?&]q=([^&]+)/) || m.match(/\/place\/([^\/]+)/);
    var where = q ? decodeURIComponent(q[1].replace(/\+/g, ' ')) : ((s.schoolName || 'Christ Church Diocesan School') + ', ' + (s.address || 'Khagaul, Patna'));
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(where) + '&z=16&output=embed';
  }

  PAGES.contact = function () {
    var s = settings();
    $('#map').innerHTML = '<iframe title="School location on Google Maps" src="' + esc(mapSrc(s.mapEmbed, s)) + '" loading="lazy" style="width:100%;height:100%;min-height:460px;border:0;border-radius:20px" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>';
    var f = $('#qForm'), msg = $('#qMsg');
    f.onsubmit = function (e) {
      e.preventDefault(); var btn = $('button[type=submit]', f);
      if (!/^\d{10}$/.test($('#qmob').value.replace(/\D/g, '').slice(-10))) return setMsg(msg, false, 'Please enter a valid 10-digit mobile number.');
      btn.disabled = true; btn.textContent = 'Sending…';
      var toDash = function () { return post({ action: 'contact', name: $('#qname').value, mobile: $('#qmob').value, email: $('#qemail').value, subject: $('#qsub').value, message: $('#qtext').value, website: $('#qweb').value }); };
      var liveQ = DATA && DATA.settings && DATA.settings.erpLive && ERP;
      (liveQ ? erp('public.enquiry', { name: $('#qname').value, mobile: $('#qmob').value, email: $('#qemail').value, subject: $('#qsub').value, message: $('#qtext').value }).then(function (r) { return r && r.ok ? { ok: true, viaErp: true } : toDash(); }).catch(toDash) : toDash())
        .then(function (r) { if (r.ok) { if (ERP && !r.viaErp && !$('#qweb').value) erp('public.enquiry', { name: $('#qname').value, mobile: $('#qmob').value, subject: $('#qsub').value, message: $('#qtext').value }).catch(function () {}); f.reset(); setMsg(msg, true, 'Thank you! We have received your query and will get back to you.'); } else setMsg(msg, false, r.error); })
        .catch(function () { setMsg(msg, false, 'Could not send. Please check your internet and try again.'); })
        .finally(function () { btn.disabled = false; btn.textContent = 'Send Query'; });
    };
  };

  PAGES.faculty = function () {
    var fac = (DATA && DATA.faculty) || [];
    $('#faculty').innerHTML = fac.length ? '<div class="fac">' + fac.map(function (f) { var keys = Object.keys(f.fields || {}), nameKey = keys.find(function (k) { return /name/i.test(k); });
      return '<div class="card"><div class="pic"' + (f.photo ? ' style="background-image:url(\'' + esc(f.photo) + '=w300\')"' : '') + '></div>' + (nameKey ? '<div class="nm">' + esc(f.fields[nameKey]) + '</div>' : '') + '<dl>' + keys.filter(function (k) { return k !== nameKey; }).map(function (k) { return '<div><dt>' + esc(k) + ':</dt> <dd>' + esc(f.fields[k]) + '</dd></div>'; }).join('') + '</dl></div>'; }).join('') + '</div>' : '<p class="empty" style="text-align:center">Faculty details will be published here soon.</p>';
  };

  /* ======== boot ======== */
  function fmtText(t) { return esc(t).split('**').map(function (x, i) { return i % 2 ? '<b>' + x + '</b>' : x; }).join('').replace(/\n/g, '<br>'); }
  function applyContent() {
    var s = settings(), pc = s.pageContent || {};
    document.querySelectorAll('[data-edit]').forEach(function (el) {
      var k = el.dataset.edit, t = el.dataset.type, v = pc[k];
      if (el.dataset.orig === undefined) el.dataset.orig = el.innerHTML;
      if (v === undefined || v === '') { el.innerHTML = el.dataset.orig; return; }
      if (t === 'paras') el.innerHTML = String(v).split(/\n\s*\n/).map(function (p) { return '<p>' + fmtText(p.trim()) + '</p>'; }).join('');
      else if (t === 'lines') el.innerHTML = String(v).split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return '<li>' + fmtText(x.trim()) + '</li>'; }).join('');
      else if (t === 'kv') el.innerHTML = String(v).split('\n').filter(function (x) { return x.trim(); }).map(function (x) { var i = x.indexOf(':'); return '<p style="margin:0 0 8px">' + (i > 0 ? '<b>' + esc(x.slice(0, i).trim()) + ':</b> ' + fmtText(x.slice(i + 1).trim()) : fmtText(x)) + '</p>'; }).join('');
      else if (t === 'quote') el.textContent = '“' + String(v).replace(/^["“]+|["”]+$/g, '') + '”';
      else el.innerHTML = fmtText(v);
    });
    document.querySelectorAll('[data-photo]').forEach(function (el) { var u = pc[el.dataset.photo]; if (u) { el.textContent = ''; el.style.backgroundImage = "url('" + u + "=w1600')"; } });
    var hb = document.getElementById('heroBtn'); if (hb) { if (pc.hero_btn_text) hb.textContent = pc.hero_btn_text; if (pc.hero_btn_link) hb.href = pc.hero_btn_link; }
    if (s.logo) document.querySelectorAll('img.logo, .ftr img').forEach(function (im) { im.src = s.logo; });
  }
  function visitCounter() {
    var el = document.getElementById('vcN'); if (!el) return;
    var show = function (n) { el.textContent = String(n || 0).padStart(6, '0'); };
    var last = null; try { last = localStorage.getItem('ccds_vc'); } catch (e) {}
    if (last) show(last);
    var counted = false; try { counted = !!sessionStorage.getItem('ccds_v'); } catch (e) {}
    if (counted || visitCounter.busy) return;
    visitCounter.busy = true;
    fetch(window.CCDS_API + '?action=hit').then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.count) return;
      try { sessionStorage.setItem('ccds_v', '1'); localStorage.setItem('ccds_vc', String(r.count)); } catch (e) {}
      var e2 = document.getElementById('vcN'); if (e2) e2.textContent = String(r.count).padStart(6, '0');
    }).catch(function () {});
  }
  function analytics() {
    var id = settings().gaId; if (!id || analytics.done || !/^G-[A-Z0-9]+$/.test(id)) return; analytics.done = true;
    var sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.appendChild(sc);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', id);
  }
  function renderAll() {
    renderHeader(); renderFooter(); try { visitCounter(); analytics(); } catch (e) {} try { applyContent(); } catch (e) { if (window.console) console.error(e); }
    var p = document.body.dataset.page;
    if (p && PAGES[p]) try { PAGES[p](); } catch (e) { if (window.console) console.error(e); }
    if (p === 'home') { $('#calPrev').onclick = function () { calOffset--; calendar(); }; $('#calNext').onclick = function () { calOffset++; calendar(); }; }
  }
  DATA = cached(); renderAll();
  fetchData().then(function (fresh) { if (fresh && JSON.stringify(fresh) !== JSON.stringify(DATA)) { DATA = fresh; renderAll(); } });
})();
