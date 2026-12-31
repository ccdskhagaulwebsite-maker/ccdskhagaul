/* xlsx-mini — writes a real .xlsx (one sheet) with no library: zip "store" + CRC32, inline strings, bold frozen header,
   chosen columns kept as text (IDs, codes, mobiles keep their leading zeros). CCDS ERP, 28 Dec 2026. */
(function () {
  var T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function col(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function zip(files) {
    var parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var name = utf8(f.name), data = f.data, c = crc(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var e = new DataView(new ArrayBuffer(46));
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint32(16, c, true); e.setUint32(20, data.length, true); e.setUint32(24, data.length, true); e.setUint16(28, name.length, true); e.setUint32(42, off, true);
      central.push(new Uint8Array(e.buffer), name);
      off += 30 + name.length + data.length;
    });
    var cs = central.reduce(function (a, p) { return a + p.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function build(sheetName, columns, rows, textCols) {
    textCols = textCols || [];
    var r = ['<row r="1">' + columns.map(function (c, i) { return '<c r="' + col(i) + '1" t="inlineStr" s="1"><is><t>' + x(c) + '</t></is></c>'; }).join('') + '</row>'];
    rows.forEach(function (row, ri) {
      var n = ri + 2;
      r.push('<row r="' + n + '">' + columns.map(function (c, i) {
        var v = Array.isArray(row) ? row[i] : row[c], ref = col(i) + n;
        if (v == null || v === '') return '';
        if (typeof v === 'number' && textCols.indexOf(c) < 0 && isFinite(v)) return '<c r="' + ref + '"><v>' + v + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + (textCols.indexOf(c) >= 0 ? ' s="2"' : '') + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>');
    });
    var widths = columns.map(function (c, i) { var w = String(c).length; rows.slice(0, 200).forEach(function (row) { var v = Array.isArray(row) ? row[i] : row[c]; w = Math.max(w, String(v == null ? '' : v).length); }); return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.min(60, w + 2) + '" customWidth="1"/>'; }).join('');
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + widths + '</cols><sheetData>' + r.join('') + '</sheetData></worksheet>';
    var files = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + x(String(sheetName || 'Sheet1').slice(0, 31).replace(/[\\\/?*\[\]:]/g, ' ')) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="0"/><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs></styleSheet>'],
      ['xl/worksheets/sheet1.xml', sheet]
    ];
    return zip(files.map(function (f) { return { name: f[0], data: utf8(f[1]) }; }));
  }
  
  /* ---- reading an .xlsx (first sheet, or the one named): unzip with the browser's own inflate, read the XML ---- */
  function inflate(bytes) { if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser is too old to read Excel files. Please use Chrome or Edge.')); var ds = new DecompressionStream('deflate-raw'); return new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function unzip(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('This is not an Excel (.xlsx) file.'));
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), out = {}, jobs = [];
    for (var k = 0; k < n; k++) {
      var meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u.subarray(ds, ds + csz);
      (function (name, meth, data) { if (!/\.xml$|\.rels$/.test(name)) return; jobs.push((meth === 0 ? Promise.resolve(data) : inflate(data)).then(function (b) { out[name] = new TextDecoder().decode(b); })); })(name, meth, data);
      p += 46 + nl + xl + cl;
    }
    return Promise.all(jobs).then(function () { return out; });
  }
  function read(file, want) {
    return file.arrayBuffer().then(unzip).then(function (f) {
      var X = function (s) { return new DOMParser().parseFromString(s || '<x/>', 'application/xml'); };
      var ss = [], sx = X(f['xl/sharedStrings.xml']);
      Array.prototype.forEach.call(sx.getElementsByTagName('si'), function (si) { ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
      var wb = X(f['xl/workbook.xml']), rels = X(f['xl/_rels/workbook.xml.rels']), sheets = Array.prototype.map.call(wb.getElementsByTagName('sheet'), function (s) { return { name: s.getAttribute('name'), rid: s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') }; });
      var pick = sheets.filter(function (s) { return want && s.name.toLowerCase() === String(want).toLowerCase(); })[0] || sheets[0];
      var target = ''; Array.prototype.forEach.call(rels.getElementsByTagName('Relationship'), function (r) { if (pick && r.getAttribute('Id') === pick.rid) target = r.getAttribute('Target'); });
      target = target.replace(/^\/?(xl\/)?/, 'xl/');
      var sh = X(f[target] || f['xl/worksheets/sheet1.xml']), rows = [];
      var colN = function (ref) { var m = String(ref).match(/^[A-Z]+/), c = 0; if (!m) return -1; for (var i = 0; i < m[0].length; i++) c = c * 26 + m[0].charCodeAt(i) - 64; return c - 1; };
      Array.prototype.forEach.call(sh.getElementsByTagName('row'), function (r) {
        var idx = Number(r.getAttribute('r')) - 1, row = [];
        Array.prototype.forEach.call(r.getElementsByTagName('c'), function (c) {
          var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = v ? v.textContent : '';
          if (t === 's') val = ss[Number(val)] || ''; else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join(''); else if (t === 'b') val = val === '1'; else if (t !== 'str' && t !== 'e' && val !== '' && !isNaN(val)) val = Number(val);
          var ci = colN(c.getAttribute('r')); row[ci < 0 ? row.length : ci] = val;
        });
        rows[idx] = row;
      });
      return { sheet: pick ? pick.name : '', sheets: sheets.map(function (s) { return s.name; }), rows: rows };
    });
  }
window.XLSX_MINI = { read: read, zip: zip, blob: build, download: function (file, sheetName, columns, rows, textCols) { var b = build(sheetName, columns, rows, textCols), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = /\.xlsx$/i.test(file) ? file : file + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); } };
})();
