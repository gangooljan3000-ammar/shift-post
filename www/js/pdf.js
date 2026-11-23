/* ساخت گزارش PDF بدون هیچ کتابخانهٔ خارجی:
   صفحه‌ها با Canvas رسم می‌شوند (مرورگر خودش حروف فارسی را درست می‌چسباند) و به‌صورت تصویر JPEG در یک فایل PDF قرار می‌گیرند. */
(function (root) {
  "use strict";
  const J = root.J, S = root.S;
  const FONT = '"Vazirmatn","Noto Naskh Arabic","Noto Sans Arabic",Tahoma,"DejaVu Sans",sans-serif';
  const fa = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const COLORS = { D: "#fde68a", N: "#bfdbfe", F: "#bbf7d0", L: "#fed7aa", O: "#ffffff" };
  const INK = "#14231f", MUTED = "#5b6b66", LINE = "#b9c4c0", HEAD = "#0f766e", FRI = "#fde2e4", SOFT = "#eef3f1";

  function Doc(state, title, landscape) {
    this.state = state; this.title = title; this.landscape = landscape;
    this.W = landscape ? 1754 : 1240; this.H = landscape ? 1240 : 1754;
    this.M = 56; this.pages = []; this.y = 0; this.limit = this.H - 80;
    this.newPage();
  }
  Doc.prototype.newPage = function () {
    const c = document.createElement("canvas"); c.width = this.W; c.height = this.H;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, this.W, this.H);
    x.direction = "rtl"; x.textBaseline = "middle";
    this.pages.push(c); this.ctx = x;
    const sub = this.state.substation;
    this.text(sub.name ? "پست " + sub.name.replace(/^پست\s+/, "") : "پست فوق توزیع برق", this.W - this.M, 70, { size: 40, bold: true, color: HEAD, align: "right" });
    this.text(this.title, this.W - this.M, 124, { size: 30, bold: true, align: "right" });
    const lv = (sub.levels || []).filter(l => l.from && l.to).map(l => `${fa(l.from)}/${fa(l.to)} کیلوولت`).join("  |  ");
    const info = [lv, sub.company, sub.region].filter(Boolean).join("  |  ");
    if (info) this.text(info, this.M, 70, { size: 22, color: MUTED, align: "left" });
    const t = J.d2j(J.todayJdn());
    this.text(`تاریخ تهیه: ${fa(t.jy)}/${fa(t.jm)}/${fa(t.jd)}`, this.M, 124, { size: 22, color: MUTED, align: "left" });
    this.ctx.strokeStyle = HEAD; this.ctx.lineWidth = 3; this.ctx.beginPath(); this.ctx.moveTo(this.M, 160); this.ctx.lineTo(this.W - this.M, 160); this.ctx.stroke();
    this.y = 184;
  };
  Doc.prototype.text = function (str, x, y, o) {
    o = o || {}; const c = this.ctx; let size = o.size || 24;
    const set = () => { c.font = `${o.bold ? "700" : "400"} ${size}px ${FONT}`; };
    set();
    if (o.maxW) { while (c.measureText(str).width > o.maxW && size > 11) { size -= 1; set(); } }
    c.fillStyle = o.color || INK; c.textAlign = o.align || "center"; c.fillText(str, x, y);
  };
  /* ردیف‌های جدول؛ ستون اول سمت راست است. cols: [{w}] ، rows: [{h, cells:[{t, fill, color, bold, size}], head, gap}] */
  Doc.prototype.table = function (cols, rows, headRows) {
    const total = cols.reduce((a, c) => a + c.w, 0);
    const drawRow = r => {
      let x = this.W - this.M - (this.W - 2 * this.M - total) / 2;
      r.cells.forEach((cell, i) => {
        const w = cols[i].w, left = x - w;
        this.ctx.fillStyle = cell.fill || (r.head ? HEAD : "#fff"); this.ctx.fillRect(left, this.y, w, r.h);
        this.ctx.strokeStyle = LINE; this.ctx.lineWidth = 1; this.ctx.strokeRect(left, this.y, w, r.h);
        const lines = String(cell.t === undefined ? "" : cell.t).split("\n");
        lines.forEach((ln, k) => {
          const cy = this.y + r.h / 2 + (k - (lines.length - 1) / 2) * ((cell.size || r.size || 22) + 8);
          this.text(ln, left + w / 2, cy, { size: k ? (cell.size || r.size || 22) - 4 : (cell.size || r.size || 22), bold: cell.bold || r.head, color: cell.color || (r.head ? "#fff" : k ? MUTED : INK), maxW: w - 8 });
        });
        x = left;
      });
      this.y += r.h;
    };
    headRows.forEach(drawRow);
    rows.forEach(r => {
      if (this.y + r.h > this.limit) { this.newPage(); headRows.forEach(drawRow); }
      drawRow(r);
    });
  };
  Doc.prototype.legend = function () {
    this.y += 22; let x = this.W - this.M;
    const items = this.state.settings.mode === "24" ? ["F", "L", "O"] : ["D", "N", "L", "O"];
    items.forEach(k => {
      this.ctx.fillStyle = COLORS[k]; this.ctx.fillRect(x - 34, this.y - 15, 34, 30); this.ctx.strokeStyle = LINE; this.ctx.strokeRect(x - 34, this.y - 15, 34, 30);
      this.text(`${S.CODES[k].short} = ${S.CODES[k].label}`, x - 44, this.y, { size: 22, align: "right" }); x -= 230;
    });
  };
  Doc.prototype.finish = function () {
    const n = this.pages.length;
    this.pages.forEach((c, i) => {
      const x = c.getContext("2d"); x.direction = "rtl"; x.textBaseline = "middle"; x.font = `400 20px ${FONT}`; x.fillStyle = MUTED; x.textAlign = "center";
      x.fillText(`صفحه ${fa(i + 1)} از ${fa(n)}`, this.W / 2, this.H - 36);
    });
    return assemble(this.pages, this.landscape);
  };

  function assemble(canvases, landscape) {
    const enc = new TextEncoder(), chunks = [], offs = []; let len = 0;
    const push = b => { if (typeof b === "string") b = enc.encode(b); chunks.push(b); len += b.length; };
    const wpt = landscape ? 842 : 595, hpt = landscape ? 595 : 842, n = canvases.length;
    push(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const obj = (id, fn) => { offs[id] = len; push(`${id} 0 obj\n`); fn(); push("\nendobj\n"); };
    obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${canvases.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}] >>`));
    canvases.forEach((c, i) => {
      const p = 3 + 3 * i, jpg = dataToBytes(c.toDataURL("image/jpeg", 0.92)), content = `q ${wpt} 0 0 ${hpt} 0 0 cm /Im0 Do Q`;
      obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wpt} ${hpt}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
      obj(p + 1, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
      obj(p + 2, () => { push(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push("\nendstream"); });
    });
    const total = 3 + 3 * n, xref = len;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, "0") + " 00000 n \n";
    push(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    const out = new Uint8Array(len); let o = 0; chunks.forEach(c => { out.set(c, o); o += c.length; });
    return out;
  }
  function dataToBytes(url) {
    const b = atob(url.split(",")[1]), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }

  /* ---------- گزارش‌ها ---------- */
  const personLabel = (p, teams) => `${p.name}`;
  const cellFor = (state, code) => ({ t: code === "O" ? "" : S.CODES[code].short, fill: COLORS[code], bold: true });

  function gridCols(nameW, days, dayW, extra) {
    const cols = [{ w: nameW }]; for (let i = 0; i < days; i++) cols.push({ w: dayW }); extra.forEach(w => cols.push({ w })); return cols;
  }
  function dayHeads(base, n, firstLabel, extraLabels) {
    const num = { h: 38, head: true, size: 20, cells: [{ t: firstLabel }] }, wd = { h: 34, head: true, size: 18, cells: [{ t: "" }] };
    for (let i = 0; i < n; i++) {
      const w = J.weekday(base + i), fri = w === 6;
      num.cells.push({ t: fa(i + 1), fill: fri ? "#b91c1c" : undefined });
      wd.cells.push({ t: J.WEEKDAYS[w].slice(0, 1), fill: fri ? "#b91c1c" : "#0b5e57" });
    }
    extraLabels.forEach(l => { num.cells.push({ t: l }); wd.cells.push({ t: "", fill: "#0b5e57" }); });
    return [num, wd];
  }

  function monthAll(state, jy, jm) {
    const n = J.monthLength(jy, jm), base = J.j2d(jy, jm, 1), teams = S.assignTeams(state);
    const doc = new Doc(state, `برنامه شیفت پرسنل — ${J.MONTHS[jm - 1]} ${fa(jy)} (${state.settings.mode === "24" ? "شیفت ۲۴ ساعته" : "شیفت ۱۲ ساعته"})`, true);
    const dayW = 40, cols = gridCols(300, n, dayW, [78, 66]);
    const rows = state.people.map(p => {
      const st = S.monthStats(state, jy, jm, p, teams), cells = [{ t: p.name, bold: true, size: 22 }];
      for (let i = 0; i < n; i++) { const c = S.codeOf(state, p, base + i, teams), cell = cellFor(state, c); if (c === "O" && J.weekday(base + i) === 6) cell.fill = FRI; cells.push(cell); }
      cells.push({ t: fa(st.hours), bold: true }, { t: fa(st.shifts) });
      return { h: 44, cells, size: 22 };
    });
    // ردیف شمار نفرات
    const countRow = (label, code) => { const cells = [{ t: label, fill: SOFT, bold: true }]; for (let i = 0; i < n; i++) cells.push({ t: fa(S.dayRoster(state, base + i, teams)[code].length), fill: SOFT }); cells.push({ t: "", fill: SOFT }, { t: "", fill: SOFT }); return { h: 40, cells, size: 20 }; };
    (state.settings.mode === "24" ? [["شمار نفرات ۲۴ ساعته", "F"]] : [["شمار نفرات روزکار", "D"], ["شمار نفرات شب‌کار", "N"]]).forEach(a => rows.push(countRow(a[0], a[1])));
    if (!state.people.length) rows.push({ h: 60, cells: [{ t: "هنوز پرسنلی ثبت نشده است" }].concat(new Array(n + 2).fill({ t: "" })) });
    doc.table(cols, rows, dayHeads(base, n, "نام و نام خانوادگی", ["ساعت", "شیفت"]));
    doc.legend();
    return doc.finish();
  }

  function monthPerson(state, jy, jm, pid) {
    const p = state.people.find(x => x.id === pid) || state.people[0]; if (!p) return monthAll(state, jy, jm);
    const n = J.monthLength(jy, jm), base = J.j2d(jy, jm, 1), teams = S.assignTeams(state), st = S.monthStats(state, jy, jm, p, teams);
    const doc = new Doc(state, `برنامه شیفت ${p.name} — ${J.MONTHS[jm - 1]} ${fa(jy)}`, false);
    doc.text(`${p.role ? p.role + "  |  " : ""}گروه ${fa(teams.map[p.id])}`, doc.W - doc.M, doc.y + 8, { size: 24, color: MUTED, align: "right" });
    doc.y += 36;
    const cols = [{ w: 150 }, { w: 170 }, { w: 220 }, { w: 190 }, { w: 330 }, { w: 80 }];
    const head = [{ h: 44, head: true, size: 22, cells: [{ t: "تاریخ شمسی" }, { t: "روز هفته" }, { t: "تاریخ میلادی" }, { t: "شیفت" }, { t: "ساعت" }, { t: "ساعت کار" }] }];
    const rows = [];
    for (let i = 0; i < n; i++) {
      const jdn = base + i, c = S.codeOf(state, p, jdn, teams), g = J.d2g(jdn), w = J.weekday(jdn);
      const cell = t => ({ t, fill: c === "O" ? (w === 6 ? FRI : undefined) : COLORS[c] });
      rows.push({ h: 40, size: 22, cells: [cell(`${fa(i + 1)} ${J.MONTHS[jm - 1]}`), cell(J.WEEKDAYS[w]), cell(`${fa(g.gd)} ${J.GREG_MONTHS[g.gm - 1]} ${fa(g.gy)}`), Object.assign(cell(S.CODES[c].label), { bold: c !== "O" }), cell(c === "O" || c === "L" ? "" : S.shiftTimeText(state, c)), cell(S.CODES[c].hours ? fa(S.CODES[c].hours) : "")] });
    }
    doc.table(cols, rows, head);
    doc.y += 34;
    const sum = state.settings.mode === "24"
      ? `جمع ماه: ${fa(st.F)} شیفت ۲۴ ساعته  |  ${fa(st.L)} روز مرخصی  |  ${fa(st.hours)} ساعت کار`
      : `جمع ماه: ${fa(st.D)} روزکار  |  ${fa(st.N)} شب‌کار  |  ${fa(st.L)} روز مرخصی  |  ${fa(st.hours)} ساعت کار`;
    doc.text(sum, doc.W - doc.M, doc.y, { size: 26, bold: true, color: HEAD, align: "right" });
    return doc.finish();
  }

  function yearAll(state, jy) {
    const teams = S.assignTeams(state), is24 = state.settings.mode === "24";
    const doc = new Doc(state, `خلاصه برنامه سالانه پرسنل — سال ${fa(jy)}`, true);
    const cols = [{ w: 240 }].concat(J.MONTHS.map(() => ({ w: 92 })), [{ w: 100 }, { w: 100 }, { w: 100 }]);
    const head = [{ h: 50, head: true, size: 22, cells: [{ t: "نام و نام خانوادگی" }].concat(J.MONTHS.map(m => ({ t: m, size: 20 })), [{ t: "کل ساعت" }, { t: is24 ? "شیفت ۲۴" : "روزکار" }, { t: is24 ? "مرخصی" : "شب‌کار" }]) }];
    const rows = state.people.map(p => {
      const ys = S.yearStats(state, jy, p, teams);
      const cells = [{ t: p.name, bold: true, size: 22 }].concat(ys.months.map(m => ({ t: `${fa(m.hours)}\n${fa(m.shifts)} شیفت`, size: 22 })), [{ t: fa(ys.total.hours), bold: true, fill: SOFT }, { t: fa(is24 ? ys.total.F : ys.total.D), fill: SOFT }, { t: fa(is24 ? ys.total.L : ys.total.N), fill: SOFT }]);
      return { h: 66, cells };
    });
    doc.table(cols, rows, head);
    doc.y += 30; doc.text("در هر خانه: بالا = ساعت کار ماه، پایین = تعداد شیفت", doc.W - doc.M, doc.y, { size: 21, color: MUTED, align: "right" });
    return doc.finish();
  }

  function yearPerson(state, jy, pid) {
    const p = state.people.find(x => x.id === pid) || state.people[0]; if (!p) return yearAll(state, jy);
    const teams = S.assignTeams(state), ys = S.yearStats(state, jy, p, teams);
    const doc = new Doc(state, `برنامه سالانه ${p.name} — سال ${fa(jy)}`, true);
    doc.text(`${p.role ? p.role + "  |  " : ""}گروه ${fa(teams.map[p.id])}`, doc.W - doc.M, doc.y + 6, { size: 24, color: MUTED, align: "right" });
    doc.y += 34;
    const cols = gridCols(120, 31, 40, [84, 84]);
    const head = dayHeads(J.j2d(jy, 1, 1), 31, "ماه", ["شیفت", "ساعت"]);
    head[1].cells.forEach((c, i) => { if (i >= 1 && i <= 31) c.t = ""; });
    head[0].cells.forEach((c, i) => { if (i >= 1 && i <= 31) c.fill = undefined; });
    head[1].cells.forEach((c, i) => { if (i >= 1 && i <= 31) c.fill = "#0b5e57"; });
    const rows = [];
    for (let m = 1; m <= 12; m++) {
      const n = J.monthLength(jy, m), base = J.j2d(jy, m, 1), cells = [{ t: J.MONTHS[m - 1], bold: true, size: 22 }];
      for (let i = 0; i < 31; i++) {
        if (i >= n) { cells.push({ t: "", fill: "#e5e7eb" }); continue; }
        const c = S.codeOf(state, p, base + i, teams), cell = cellFor(state, c);
        if (c === "O" && J.weekday(base + i) === 6) cell.fill = FRI; cells.push(cell);
      }
      cells.push({ t: fa(ys.months[m - 1].shifts), bold: true, fill: SOFT }, { t: fa(ys.months[m - 1].hours), bold: true, fill: SOFT });
      rows.push({ h: 58, cells, size: 22 });
    }
    rows.push({ h: 54, cells: [{ t: "جمع سال", bold: true, fill: SOFT }].concat(new Array(31).fill({ t: "", fill: SOFT }), [{ t: fa(ys.total.shifts), bold: true, fill: SOFT }, { t: fa(ys.total.hours), bold: true, fill: SOFT }]) });
    doc.table(cols, rows, head);
    doc.legend();
    return doc.finish();
  }

  /* ذخیره / اشتراک‌گذاری: در اپ اندروید با Share، در مرورگر به‌صورت دانلود */
  async function save(bytes, name) {
    const P = root.Capacitor && root.Capacitor.Plugins;
    if (P && P.Filesystem && P.Share && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform()) {
      let bin = ""; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      const r = await P.Filesystem.writeFile({ path: name, data: btoa(bin), directory: "CACHE" });
      await P.Share.share({ title: name, url: r.uri, dialogTitle: "ذخیره یا ارسال گزارش PDF" });
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: /\.json$/.test(name) ? "application/json" : "application/pdf" }));
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  root.PDFReport = { monthAll, monthPerson, yearAll, yearPerson, save, assemble };
})(window);
