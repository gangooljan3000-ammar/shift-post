(function () {
  "use strict";
  const KEY = "substation-shift-v1";
  const $ = id => document.getElementById(id);
  const fa = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CODES = S.CODES;
  let state;
  try { state = S.normalize(JSON.parse(localStorage.getItem(KEY))); } catch (e) { state = S.defaultState(); }
  const t0 = J.d2j(J.todayJdn());
  const ui = { tab: "cal", jy: t0.jy, jm: t0.jm, filter: "", sv: "month", sp: "", sheet: null, rep: { kind: "monthAll", pid: "" } };

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  /* هر تغییری: ذخیره + محاسبهٔ دوبارهٔ همه‌چیز از روی ورودی‌ها */
  function commit(msg) { state = S.normalize(state); persist(); render(); if (msg) toast(msg); }
  let toastT;
  function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2400); }
  const opts = (list, sel) => list.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(sel) ? " selected" : ""}>${esc(o[1])}</option>`).join("");
  const monthOpts = sel => opts(J.MONTHS.map((m, i) => [i + 1, m]), sel);
  const yearOpts = sel => { const a = []; for (let y = Math.min(sel, t0.jy) - 3; y <= Math.max(sel, t0.jy) + 6; y++) a.push([y, fa(y)]); return opts(a, sel); };
  const personOpts = (sel, first) => opts([["", first]].concat(state.people.map(p => [p.id, p.name || "—"])), sel);
  const dateText = jdn => { const j = J.d2j(jdn), g = J.d2g(jdn); return { full: `${J.WEEKDAYS[J.weekday(jdn)]} ${fa(j.jd)} ${J.MONTHS[j.jm - 1]} ${fa(j.jy)}`, greg: `${fa(g.gd)} ${J.GREG_MONTHS[g.gm - 1]} ${fa(g.gy)}` }; };
  const is24 = () => state.settings.mode === "24";
  const teamsTxt = set => [...set].sort((a, b) => a - b).map(fa).join("،");

  /* ================= نمایش‌ها ================= */
  function monthControls(extra) {
    return `<div class="cal-nav"><button type="button" data-act="nextM" aria-label="ماه بعد">›</button>
      <select data-f="jm" aria-label="ماه">${monthOpts(ui.jm)}</select><select data-f="jy" aria-label="سال">${yearOpts(ui.jy)}</select>
      <button type="button" data-act="prevM" aria-label="ماه قبل">‹</button></div>${extra || ""}`;
  }

  function vCal(T) {
    const n = J.monthLength(ui.jy, ui.jm), base = J.j2d(ui.jy, ui.jm, 1), blanks = J.weekday(base), today = J.todayJdn();
    let cells = '<i class="day blank"></i>'.repeat(blanks);
    const person = state.people.find(p => p.id === ui.filter);
    for (let i = 0; i < n; i++) {
      const jdn = base + i, wd = J.weekday(jdn), g = J.d2g(jdn), hol = J.FIXED_HOLIDAYS[ui.jm + "-" + (i + 1)];
      let tags = "";
      if (person) {
        const c = S.codeOf(state, person, jdn, T);
        tags = c === "O" ? "" : `<span class="tag ${c}">${CODES[c].short === "–" ? "" : CODES[c].label}</span>`;
      } else {
        const r = S.dayRoster(state, jdn, T);
        tags = is24() ? `<span class="tag F">گروه ${teamsTxt(r.teams.F)}</span>` : `<span class="tag D">روز ${teamsTxt(r.teams.D)}</span><span class="tag N">شب ${teamsTxt(r.teams.N)}</span>`;
      }
      cells += `<button type="button" class="day${wd === 6 ? " fri" : ""}${hol ? " hol" : ""}${jdn === today ? " today" : ""}" data-act="day" data-jdn="${jdn}" ${hol ? `title="${esc(hol)}"` : ""}><b>${fa(i + 1)}</b><small>${g.gd}</small>${tags}</button>`;
    }
    const hero = (!state.people.length) ? `<div class="card hero"><h2>به برنامه شیفت پست خوش آمدید</h2><p class="note">برای شروع این سه مرحله را انجام دهید:</p>
      <ol><li>در بخش «پست» مشخصات پست را وارد کنید.</li><li>در بخش «پرسنل» نام افراد را اضافه کنید.</li><li>در «تنظیمات» نوع شیفت، الگوی چرخش و اولین شیفت را مشخص کنید.</li></ol>
      <button type="button" class="btn" data-act="tab" data-tab="people">افزودن پرسنل</button></div>` : "";
    return hero + `<div class="card">${monthControls(`<div class="row" style="margin-top:10px"><label class="f grow">نمایش برای<select data-f="filter">${personOpts(ui.filter, "همهٔ پرسنل (گروه‌ها)")}</select></label></div>`)}
      <div class="cal-week">${J.WEEKDAYS.map((w, i) => `<span class="${i === 6 ? "fri" : ""}">${w.slice(0, 1)}</span>`).join("")}</div>
      <div class="cal-grid">${cells}</div>
      <div class="legend">${is24() ? '<span><i class="c-F"></i>شیفت ۲۴ ساعته</span>' : '<span><i class="c-D"></i>روزکار</span><span><i class="c-N"></i>شب‌کار</span>'}<span><i class="c-L"></i>مرخصی</span><span>عدد = شمارهٔ گروه</span></div>
      <p class="note">روی هر روز بزنید تا افراد شیفت آن روز را ببینید.</p></div>`;
  }

  function vSched(T) {
    const seg = `<div class="seg" style="margin-top:12px"><button type="button" data-act="sv" data-v="month" class="${ui.sv === "month" ? "on" : ""}">برنامهٔ ماهانه</button><button type="button" data-act="sv" data-v="year" class="${ui.sv === "year" ? "on" : ""}">برنامهٔ سالانه</button></div>`;
    let body = "";
    if (!state.people.length) body = `<p class="note">ابتدا در بخش «پرسنل» افراد را اضافه کنید.</p>`;
    else if (ui.sv === "month") {
      const n = J.monthLength(ui.jy, ui.jm), base = J.j2d(ui.jy, ui.jm, 1), today = J.todayJdn();
      const cls = i => `${J.weekday(base + i) === 6 ? "fri" : ""} ${base + i === today ? "tod" : ""}`;
      let h = `<tr><th class="st">نام</th>`; for (let i = 0; i < n; i++) h += `<th class="${cls(i)}">${fa(i + 1)}<small>${J.WEEKDAYS[J.weekday(base + i)].slice(0, 1)}</small></th>`; h += `<th class="sum">ساعت</th><th class="sum">شیفت</th></tr>`;
      let b = "";
      state.people.forEach(p => {
        const st = S.monthStats(state, ui.jy, ui.jm, p, T);
        b += `<tr><th class="st">${esc(p.name)}</th>`;
        for (let i = 0; i < n; i++) { const c = S.codeOf(state, p, base + i, T); b += `<td class="${cls(i)} c-${c}" data-act="ovr" data-jdn="${base + i}" data-pid="${p.id}">${c === "O" ? "" : CODES[c].short}</td>`; }
        b += `<td class="sum">${fa(st.hours)}</td><td class="sum">${fa(st.shifts)}</td></tr>`;
      });
      let f = "";
      (is24() ? [["نفرات ۲۴ ساعته", "F"]] : [["نفرات روزکار", "D"], ["نفرات شب‌کار", "N"]]).forEach(([lab, c]) => {
        f += `<tr><td class="st">${lab}</td>`; for (let i = 0; i < n; i++) f += `<td>${fa(S.dayRoster(state, base + i, T)[c].length)}</td>`; f += `<td class="sum"></td><td class="sum"></td></tr>`;
      });
      body = `${monthControls()}<div class="tbl-wrap" style="margin-top:12px"><table class="grid"><thead>${h}</thead><tbody>${b}</tbody><tfoot>${f}</tfoot></table></div>
        <p class="note">برای تغییر دستی شیفت یک نفر (تعویض، مرخصی)، روی خانهٔ او بزنید.</p>`;
    } else {
      const yc = `<div class="row"><label class="f grow">سال<select data-f="jy">${yearOpts(ui.jy)}</select></label><label class="f grow">نمایش<select data-f="sp">${personOpts(ui.sp, "خلاصهٔ همهٔ پرسنل")}</select></label></div>`;
      const person = state.people.find(p => p.id === ui.sp);
      if (person) {
        const ys = S.yearStats(state, ui.jy, person, T), today = J.todayJdn();
        let h = `<tr><th class="st">ماه</th>`; for (let i = 1; i <= 31; i++) h += `<th>${fa(i)}</th>`; h += `<th class="sum">شیفت</th><th class="sum">ساعت</th></tr>`;
        let b = "";
        for (let m = 1; m <= 12; m++) {
          const n = J.monthLength(ui.jy, m), base = J.j2d(ui.jy, m, 1);
          b += `<tr><th class="st">${J.MONTHS[m - 1]}</th>`;
          for (let i = 0; i < 31; i++) {
            if (i >= n) { b += `<td style="cursor:default;opacity:.35"></td>`; continue; }
            const c = S.codeOf(state, person, base + i, T);
            b += `<td class="c-${c}${base + i === today ? " tod" : ""}${J.weekday(base + i) === 6 && c === "O" ? " fri" : ""}" data-act="ovr" data-jdn="${base + i}" data-pid="${person.id}">${c === "O" ? "" : CODES[c].short}</td>`;
          }
          b += `<td class="sum">${fa(ys.months[m - 1].shifts)}</td><td class="sum">${fa(ys.months[m - 1].hours)}</td></tr>`;
        }
        b += `<tr><th class="st">جمع سال</th><td class="sum" colspan="31" style="text-align:right">${is24() ? fa(ys.total.F) + " شیفت ۲۴ ساعته" : fa(ys.total.D) + " روزکار، " + fa(ys.total.N) + " شب‌کار"} | ${fa(ys.total.L)} روز مرخصی</td><td class="sum">${fa(ys.total.shifts)}</td><td class="sum">${fa(ys.total.hours)}</td></tr>`;
        body = `${yc}<div class="tbl-wrap" style="margin-top:12px"><table class="grid small"><thead>${h}</thead><tbody>${b}</tbody></table></div>`;
      } else {
        let h = `<tr><th class="st">نام</th>${J.MONTHS.map(m => `<th>${m}</th>`).join("")}<th class="sum">کل ساعت</th></tr>`, b = "";
        state.people.forEach(p => { const ys = S.yearStats(state, ui.jy, p, T); b += `<tr><th class="st">${esc(p.name)}</th>${ys.months.map(m => `<td style="cursor:default">${fa(m.hours)}</td>`).join("")}<td class="sum">${fa(ys.total.hours)}</td></tr>`; });
        body = `${yc}<div class="tbl-wrap big" style="margin-top:12px"><table class="grid big"><thead>${h}</thead><tbody>${b}</tbody></table></div><p class="note">اعداد، ساعت کار هر ماه است. برای دیدن برنامهٔ روز‌به‌روز یک نفر، او را از فهرست بالا انتخاب کنید.</p>`;
      }
    }
    return `<div class="card"><div class="row spread"><h2 style="margin:0">برنامهٔ شیفت</h2><button type="button" class="btn sm" data-act="report">📄 گزارش PDF</button></div>${seg}${body}</div>`;
  }

  function vPeople(T) {
    const L = T.L, crew = state.settings.crew;
    const list = state.people.map(p => `<button type="button" class="person" data-act="personEdit" data-id="${p.id}"><span class="avatar">${esc((p.name || "؟").trim().slice(0, 1))}</span><span><b>${esc(p.name)}</b><small>${esc(p.role || "—")}${p.phone ? " | " + esc(p.phone) : ""}</small></span><span class="badge">گروه ${fa(T.map[p.id])}${p.team ? "" : " (خودکار)"}</span></button>`).join("");
    let teams = "";
    for (let t = 1; t <= L; t++) {
      const ms = state.people.filter(p => T.map[p.id] === t);
      const warn = ms.length !== crew;
      teams += `<div class="team-card"><div class="row spread"><b>گروه ${fa(t)}</b><span class="badge ${warn ? "warn" : ""}">${fa(ms.length)} از ${fa(crew)} نفر</span></div><div class="row" style="margin-top:6px">${ms.map(p => `<span class="pill">${esc(p.name)}</span>`).join("") || '<span class="note" style="margin:0">بدون عضو</span>'}</div></div>`;
    }
    const need = L * crew;
    return `<div class="card"><div class="row spread"><h2 style="margin:0">پرسنل (${fa(state.people.length)} نفر)</h2><div class="row"><button type="button" class="btn sm sec" data-act="bulkAdd">چند نفر</button><button type="button" class="btn sm" data-act="personAdd">+ افزودن</button></div></div>
      ${list || '<p class="note">هنوز کسی اضافه نشده است.</p>'}
      ${state.people.length !== need && state.people.length ? `<div class="warn-box">طبق الگوی فعلی، ${fa(L)} گروه ${fa(crew)} نفره (جمعاً ${fa(need)} نفر) لازم است؛ ${fa(state.people.length)} نفر ثبت شده است.</div>` : ""}</div>
      <div class="card"><div class="row spread"><h2 style="margin:0">گروه‌بندی شیفت</h2><button type="button" class="btn sm sec" data-act="resetTeams">بازنشانی خودکار</button></div>
      <p class="note">افراد به ترتیب فهرست و به اندازهٔ «تعداد نفرات هر شیفت» در گروه‌ها قرار می‌گیرند. با افزودن، حذف یا تغییر نفرات، گروه‌ها و برنامه خودکار دوباره محاسبه می‌شود.</p>${teams}</div>`;
  }

  function vSub() {
    const s = state.substation;
    const f = (k, label, ph, type) => `<label class="f">${label}<input type="${type || "text"}" data-sub="${k}" value="${esc(s[k])}" placeholder="${ph || ""}"></label>`;
    const lv = s.levels.map((l, i) => `<div class="card" style="margin-top:8px;padding:12px;box-shadow:none"><div class="row spread"><b>تبدیل ${fa(i + 1)}</b><button type="button" class="btn sm ghost" data-act="levelDel" data-i="${i}">حذف</button></div>
      <div class="grid2" style="margin-top:6px"><label class="f">ولتاژ ورودی (kV)<input type="number" inputmode="decimal" data-lv="${i}:from" value="${esc(l.from)}"></label><label class="f">ولتاژ خروجی (kV)<input type="number" inputmode="decimal" data-lv="${i}:to" value="${esc(l.to)}"></label>
      <label class="f">تعداد ترانسفورماتور<input type="number" inputmode="numeric" data-lv="${i}:count" value="${esc(l.count)}"></label><label class="f">ظرفیت هر ترانس (MVA)<input type="number" inputmode="decimal" data-lv="${i}:mva" value="${esc(l.mva)}"></label></div></div>`).join("");
    return `<div class="card"><h2>مشخصات پست</h2><div style="display:grid;gap:10px">${f("name", "نام پست", "مثلاً قشم ۱")}${f("code", "کد / شمارهٔ پست", "")}${f("company", "شرکت برق منطقه‌ای / توزیع", "")}${f("region", "شهر / منطقه", "")}${f("phone", "تلفن اتاق کنترل", "", "tel")}<label class="f">توضیحات<textarea data-sub="notes">${esc(s.notes)}</textarea></label></div></div>
      <div class="card"><div class="row spread"><h2 style="margin:0">تبدیل ولتاژ پست</h2><button type="button" class="btn sm" data-act="levelAdd">+ افزودن</button></div>
      <p class="note">هر ردیف یک سطح تبدیل است؛ مثلاً ۲۳۰ به ۶۳ کیلوولت با ۲ ترانس ۲۰۰ مگاولت‌آمپری.</p>${lv || '<p class="note">تبدیلی ثبت نشده است.</p>'}</div>`;
  }

  function vSet(T) {
    const st = state.settings, a = st.anchor, L = T.L, mode = st.mode;
    const presets = S.patternsFor(mode, L), cur = st.pattern.join("");
    const pi = presets.findIndex(p => p.pattern.join("") === cur);
    const nonOff = [...new Set(st.pattern.filter(c => c !== "O"))];
    const chips = st.pattern.map((c, i) => `<button type="button" class="pchip c-${c}" data-act="chip" data-i="${i}">${CODES[c].label}<small>روز ${fa(i + 1)} چرخه</small></button>`).join("");
    const ovCount = Object.keys(state.overrides).length;
    const timeRow = mode === "12"
      ? `<div class="grid2"><label class="f">شروع روزکار<input type="time" data-f="dayStart" value="${st.dayStart}"></label><label class="f">شروع شب‌کار<input type="time" data-f="nightStart" value="${st.nightStart}"></label></div>`
      : `<label class="f">ساعت شروع شیفت ۲۴ ساعته<input type="time" data-f="start24" value="${st.start24}"></label>`;
    return `<div class="card"><h2>نوع شیفت</h2><div class="seg"><button type="button" data-act="mode" data-m="12" class="${mode === "12" ? "on" : ""}">۱۲ ساعته (روز / شب)</button><button type="button" data-act="mode" data-m="24" class="${mode === "24" ? "on" : ""}">۲۴ ساعته</button></div>
      <div class="grid2" style="margin-top:12px"><label class="f">تعداد گروه‌ها<input type="number" inputmode="numeric" min="${S.MIN_TEAMS}" max="${S.MAX_TEAMS}" data-f="teams" value="${L}"></label><label class="f">تعداد نفرات هر گروه<input type="number" inputmode="numeric" min="1" max="50" data-f="crew" value="${st.crew}"></label></div><div style="margin-top:10px">${timeRow}</div></div>
      <div class="card"><h2>الگوی چرخش گروه‌ها</h2><label class="f">الگوی آماده<select data-f="preset">${presets.map((p, i) => `<option value="${i}"${i === pi ? " selected" : ""}>${p.name}</option>`).join("")}${pi < 0 ? '<option value="custom" selected>سفارشی</option>' : ""}</select></label>
      <h3>چرخهٔ شیفت (برای تغییر، روی هر روز بزنید)</h3><div class="chips">${chips}</div>
      <div class="row" style="margin-top:8px"><button type="button" class="btn sm sec" data-act="chipAdd">+ روز به چرخه</button><button type="button" class="btn sm sec" data-act="chipDel">− حذف آخرین روز</button></div>
      <p class="note">با تغییر «تعداد گروه‌ها»، الگوهای مناسب همان تعداد در فهرست بالا می‌آید (فعلاً ${fa(L)} گروه). هر گروه نسبت به گروه قبلی یک روز عقب‌تر در چرخه است.</p></div>
      <div class="card"><h2>اولین شیفت کاری (مبدأ محاسبه)</h2>
      <p class="note">مشخص کنید یک گروه در چه تاریخی کدام شیفت را شروع می‌کند؛ بقیهٔ روزها، ماه‌ها و سال‌ها از روی آن محاسبه می‌شود.</p>
      <div class="grid3"><label class="f">سال<select data-f="aY">${yearOpts(a.jy)}</select></label><label class="f">ماه<select data-f="aM">${monthOpts(a.jm)}</select></label><label class="f">روز<select data-f="aD">${opts(Array.from({ length: J.monthLength(a.jy, a.jm) }, (_, i) => [i + 1, fa(i + 1)]), a.jd)}</select></label></div>
      <div class="grid2" style="margin-top:10px"><label class="f">شیفت<select data-f="aS">${opts(nonOff.map(c => [c, CODES[c].label]), a.shift)}</select></label><label class="f">این شیفت برای گروه<select data-f="aT">${opts(Array.from({ length: L }, (_, i) => [i + 1, "گروه " + fa(i + 1)]), a.team)}</select></label></div></div>
      <div class="card"><h2>گزارش و پشتیبان</h2><button type="button" class="btn block" data-act="report">📄 ساخت گزارش PDF</button>
      <div class="grid2" style="margin-top:10px"><button type="button" class="btn sec" data-act="export">⬇ ذخیرهٔ پشتیبان</button><button type="button" class="btn sec" data-act="import">⬆ بازیابی پشتیبان</button></div>
      <h3>تغییرات دستی</h3><p class="note">${fa(ovCount)} تغییر دستی (تعویض/مرخصی) ثبت شده است.</p>${ovCount ? '<button type="button" class="btn sm sec" data-act="clearOvr">پاک کردن تغییرات دستی</button>' : ""}
      <h3>پاک‌سازی</h3><button type="button" class="btn sm danger" data-act="resetAll">حذف همهٔ اطلاعات</button></div>`;
  }

  /* ================= شیت‌ها ================= */
  function sheetFrame(title, sub, body) {
    return `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="${esc(title)}" data-stop="1"><div class="sheet-head"><div><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ""}</div><button type="button" class="x" data-act="closeSheet" aria-label="بستن">✕</button></div>${body}</div></div>`;
  }
  function vSheet(T) {
    const sh = ui.sheet; if (!sh) return "";
    if (sh.type === "day") {
      const dt = dateText(sh.jdn), r = S.dayRoster(state, sh.jdn, T), j = J.d2j(sh.jdn);
      const hol = J.FIXED_HOLIDAYS[j.jm + "-" + j.jd];
      const sec = (code) => {
        const ms = r[code]; const tm = S.shiftTimeText(state, code);
        return `<div class="sec-title"><span>${CODES[code].label}${r.teams[code] && r.teams[code].size ? " | گروه " + teamsTxt(r.teams[code]) : ""}</span><small>${tm}</small></div>` +
          (ms.map(p => `<button type="button" class="mrow" data-act="ovr" data-jdn="${sh.jdn}" data-pid="${p.id}"><span><b>${esc(p.name)}</b> <small>${esc(p.role || "")}</small></span><span class="badge">گروه ${fa(T.map[p.id])}${state.overrides[S.keyOf(p.id, sh.jdn)] ? " ✎" : ""}</span></button>`).join("") || '<p class="note" style="margin:4px 0">کسی در این شیفت نیست.</p>');
      };
      const rest = r.O.concat(r.L);
      const w = S.dayWarnings(state, sh.jdn, T);
      return sheetFrame(dt.full, `${dt.greg}${hol ? " | " + hol : ""}`,
        (is24() ? sec("F") : sec("D") + sec("N")) + (w.length ? `<div class="warn-box">⚠ ${w.join(" | ")}</div>` : "") +
        (rest.length ? `<div class="sec-title"><span>استراحت / مرخصی</span></div>` + rest.map(p => `<button type="button" class="mrow" data-act="ovr" data-jdn="${sh.jdn}" data-pid="${p.id}"><span>${esc(p.name)}</span><span class="badge">${r.L.includes(p) ? "مرخصی" : "استراحت"}${state.overrides[S.keyOf(p.id, sh.jdn)] ? " ✎" : ""}</span></button>`).join("") : "") +
        (is24() ? "" : `<p class="note">شب‌کار این تاریخ از ${state.settings.nightStart} همین روز تا ${state.settings.dayStart} صبح روز بعد است.</p>`));
    }
    if (sh.type === "ovr") {
      const p = state.people.find(x => x.id === sh.pid); if (!p) return "";
      const dt = dateText(sh.jdn), auto = S.autoCode(state, T.map[p.id], sh.jdn), cur = state.overrides[S.keyOf(p.id, sh.jdn)] || "";
      const list = S.MODE_CODES[state.settings.mode].concat("L");
      return sheetFrame(esc(p.name), `${dt.full} — برنامهٔ عادی: ${CODES[auto].label}`,
        `<button type="button" class="opt${cur === "" ? " on" : ""}" data-act="setOvr" data-code="">طبق برنامهٔ خودکار (${CODES[auto].label})</button>` +
        list.map(c => `<button type="button" class="opt${cur === c ? " on" : ""}" data-act="setOvr" data-code="${c}">${CODES[c].label}</button>`).join(""));
    }
    if (sh.type === "person") {
      const p = sh.id ? state.people.find(x => x.id === sh.id) : { name: "", role: "", phone: "", team: 0 };
      return sheetFrame(sh.id ? "ویرایش پرسنل" : "افزودن پرسنل", "", `<div style="display:grid;gap:10px"><label class="f">نام و نام خانوادگی<input type="text" id="pName" value="${esc(p.name)}"></label>
        <label class="f">سمت<input type="text" id="pRole" value="${esc(p.role)}" placeholder="مثلاً سرپرست شیفت / اپراتور"></label>
        <label class="f">تلفن<input type="tel" id="pPhone" value="${esc(p.phone)}"></label>
        <label class="f">گروه شیفت<select id="pTeam">${opts([[0, "خودکار"]].concat(Array.from({ length: T.L }, (_, i) => [i + 1, "گروه " + fa(i + 1)])), p.team)}</select></label>
        <div class="row"><button type="button" class="btn grow" data-act="personSave">ذخیره</button>${sh.id ? '<button type="button" class="btn danger" data-act="personDel">حذف</button>' : ""}</div></div>`);
    }
    if (sh.type === "bulk") return sheetFrame("افزودن چند نفر", "", `<p class="note">هر خط یک نفر. می‌توانید سمت را بعد از «،» بنویسید: علی احمدی، اپراتور</p><textarea id="bulkText" placeholder="علی احمدی، سرپرست شیفت&#10;رضا کریمی"></textarea><button type="button" class="btn block" style="margin-top:10px" data-act="bulkSave">افزودن</button>`);
    if (sh.type === "report") {
      const r = ui.rep, monthly = r.kind.startsWith("month"), indiv = r.kind.endsWith("Person");
      return sheetFrame("گزارش PDF", "", `<div style="display:grid;gap:10px">
        <label class="f">نوع گزارش<select data-f="repKind">${opts([["monthAll", "برنامهٔ ماهانه — همهٔ پرسنل"], ["monthPerson", "برنامهٔ ماهانه — یک نفر"], ["yearAll", "برنامهٔ سالانه — خلاصهٔ همهٔ پرسنل"], ["yearPerson", "برنامهٔ سالانه — یک نفر"]], r.kind)}</select></label>
        <div class="grid2">${monthly ? `<label class="f">ماه<select data-f="jm">${monthOpts(ui.jm)}</select></label>` : ""}<label class="f">سال<select data-f="jy">${yearOpts(ui.jy)}</select></label></div>
        ${indiv ? `<label class="f">نام فرد<select data-f="repPid">${opts(state.people.map(p => [p.id, p.name]), r.pid || (state.people[0] || {}).id)}</select></label>` : ""}
        <button type="button" class="btn block" data-act="makePdf" id="pdfBtn">ساخت و ذخیرهٔ PDF</button></div>`);
    }
    return "";
  }

  /* ================= رندر ================= */
  function render() {
    const T = S.assignTeams(state), sy = window.scrollY;
    const sub = state.substation;
    $("hdrName").textContent = sub.name ? "پست " + sub.name.replace(/^پست\s+/, "") : "مدیریت شیفت پست فوق توزیع";
    const lv = sub.levels.filter(l => l.from && l.to).map(l => `${fa(l.from)}/${fa(l.to)} kV`).join(" | ");
    $("hdrSub").textContent = [lv, sub.company].filter(Boolean).join(" | ");
    $("hdrMode").textContent = is24() ? "شیفت ۲۴ ساعته" : "شیفت ۱۲ ساعته";
    const td = dateText(J.todayJdn()); $("hdrToday").textContent = td.full;
    const views = { cal: vCal, sched: vSched, people: vPeople, sub: vSub, set: vSet };
    $("view").innerHTML = views[ui.tab](T);
    document.querySelectorAll(".nav button").forEach(b => { if (b.dataset.tab === ui.tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("sheet").innerHTML = vSheet(T);
    window.scrollTo(0, sy);
  }

  /* ================= رویدادها ================= */
  function shiftMonth(d) { ui.jm += d; if (ui.jm > 12) { ui.jm = 1; ui.jy++; } if (ui.jm < 1) { ui.jm = 12; ui.jy--; } render(); }
  function openSheet(o) { ui.sheet = o; render(); }
  function closeSheet() { ui.sheet = null; render(); }
  function fixAnchorAfterPattern() { state = S.normalize(state); }

  document.addEventListener("click", async e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.classList.contains("scrim") && e.target !== el) return;   // کلیک روی خود شیت، آن را نمی‌بندد
    const a = el.dataset.act, d = el.dataset;
    switch (a) {
      case "tab": ui.tab = d.tab; ui.sheet = null; window.scrollTo(0, 0); render(); break;
      case "today": ui.jy = t0.jy; ui.jm = t0.jm; ui.tab = "cal"; render(); break;
      case "prevM": shiftMonth(-1); break;
      case "nextM": shiftMonth(1); break;
      case "day": openSheet({ type: "day", jdn: +d.jdn }); break;
      case "ovr": openSheet({ type: "ovr", jdn: +d.jdn, pid: d.pid, back: ui.sheet && ui.sheet.type === "day" ? ui.sheet.jdn : null }); break;
      case "setOvr": {
        const k = S.keyOf(ui.sheet.pid, ui.sheet.jdn);
        if (d.code) state.overrides[k] = d.code; else delete state.overrides[k];
        const back = ui.sheet.back; ui.sheet = back ? { type: "day", jdn: back } : null; commit(d.code ? "تغییر ثبت شد" : "به برنامهٔ خودکار برگشت"); break;
      }
      case "closeSheet": closeSheet(); break;
      case "sv": ui.sv = d.v; render(); break;
      case "personAdd": openSheet({ type: "person" }); break;
      case "personEdit": openSheet({ type: "person", id: d.id }); break;
      case "bulkAdd": openSheet({ type: "bulk" }); break;
      case "personSave": {
        const name = $("pName").value.trim(); if (!name) { toast("نام را وارد کنید"); return; }
        const data = { name, role: $("pRole").value.trim(), phone: $("pPhone").value.trim(), team: +$("pTeam").value };
        if (ui.sheet.id) Object.assign(state.people.find(p => p.id === ui.sheet.id), data); else state.people.push(Object.assign({ id: S.uid() }, data));
        ui.sheet = null; commit("ذخیره شد؛ برنامه دوباره محاسبه شد"); break;
      }
      case "personDel": {
        if (!confirm("این فرد از فهرست و برنامه حذف شود؟")) return;
        const id = ui.sheet.id; state.people = state.people.filter(p => p.id !== id);
        Object.keys(state.overrides).forEach(k => { if (k.startsWith(id + "|")) delete state.overrides[k]; });
        if (ui.filter === id) ui.filter = ""; if (ui.sp === id) ui.sp = "";
        ui.sheet = null; commit("حذف شد؛ گروه‌بندی و برنامه دوباره محاسبه شد"); break;
      }
      case "bulkSave": {
        const lines = $("bulkText").value.split(/\n+/).map(s => s.trim()).filter(Boolean);
        lines.forEach(l => { const [n, r] = l.split(/[،,]/); state.people.push({ id: S.uid(), name: (n || "").trim(), role: (r || "").trim(), phone: "", team: 0 }); });
        ui.sheet = null; commit(lines.length ? `${fa(lines.length)} نفر اضافه شد` : ""); break;
      }
      case "resetTeams": state.people.forEach(p => { p.team = 0; }); commit("گروه‌بندی خودکار بازنشانی شد"); break;
      case "levelAdd": state.substation.levels.push({ from: "", to: "", count: 1, mva: "" }); commit(); break;
      case "levelDel": state.substation.levels.splice(+d.i, 1); commit(); break;
      case "mode": if (d.m !== state.settings.mode) { S.setMode(state, d.m); commit(`الگو به حالت پیش‌فرض ${d.m === "24" ? "۲۴" : "۱۲"} ساعته تنظیم و برنامه دوباره محاسبه شد`); } break;
      case "chip": { const list = S.MODE_CODES[state.settings.mode], i = +d.i, p = state.settings.pattern, old = p[i]; p[i] = list[(list.indexOf(old) + 1) % list.length]; if (!p.some(c => c !== "O")) p[i] = old; commit(); break; }
      case "chipAdd": if (state.settings.pattern.length < S.MAX_TEAMS) { state.settings.pattern.push("O"); commit(); } break;
      case "chipDel": if (state.settings.pattern.length > S.MIN_TEAMS) { state.settings.pattern.pop(); if (!state.settings.pattern.some(c => c !== "O")) state.settings.pattern[0] = S.MODE_CODES[state.settings.mode][0]; commit(); } break;
      case "clearOvr": if (confirm("همهٔ تغییرات دستی پاک شود؟")) { state.overrides = {}; commit("پاک شد"); } break;
      case "resetAll": if (confirm("همهٔ اطلاعات (پست، پرسنل، تنظیمات) حذف شود؟ این کار قابل بازگشت نیست.")) { state = S.defaultState(); commit("همه چیز پاک شد"); } break;
      case "report": ui.rep.pid = ui.rep.pid || (state.people[0] || {}).id || ""; openSheet({ type: "report" }); break;
      case "makePdf": await makePdf(); break;
      case "export": {
        const bytes = new TextEncoder().encode(JSON.stringify(state, null, 1));
        try { await PDFReport.save(bytes, `shift-backup-${t0.jy}${String(t0.jm).padStart(2, "0")}${String(t0.jd).padStart(2, "0")}.json`); } catch (err) { toast("ذخیره نشد"); }
        break;
      }
      case "import": $("importFile").click(); break;
    }
  });

  async function makePdf() {
    if (ui.rep.kind.endsWith("Person") && !state.people.length) { toast("ابتدا پرسنل را اضافه کنید"); return; }
    const btn = $("pdfBtn"); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>در حال ساخت…';
    await new Promise(r => setTimeout(r, 60));
    try {
      const r = ui.rep, pid = r.pid || (state.people[0] || {}).id;
      let bytes, name;
      if (r.kind === "monthAll") { bytes = PDFReport.monthAll(state, ui.jy, ui.jm); name = `shift-month-${ui.jy}-${String(ui.jm).padStart(2, "0")}.pdf`; }
      else if (r.kind === "monthPerson") { bytes = PDFReport.monthPerson(state, ui.jy, ui.jm, pid); name = `shift-person-${ui.jy}-${String(ui.jm).padStart(2, "0")}.pdf`; }
      else if (r.kind === "yearAll") { bytes = PDFReport.yearAll(state, ui.jy); name = `shift-year-${ui.jy}.pdf`; }
      else { bytes = PDFReport.yearPerson(state, ui.jy, pid); name = `shift-person-year-${ui.jy}.pdf`; }
      await PDFReport.save(bytes, name);
      toast("گزارش PDF آماده شد");
    } catch (err) { console.error(err); toast("ساخت PDF با خطا روبه‌رو شد"); }
    const b2 = $("pdfBtn"); if (b2) { b2.disabled = false; b2.textContent = "ساخت و ذخیرهٔ PDF"; }
  }

  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "importFile") {
      const f = el.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { try { const n = S.normalize(JSON.parse(rd.result)); if (confirm("اطلاعات فعلی با پشتیبان جایگزین شود؟")) { state = n; commit("بازیابی شد"); } } catch (err) { toast("فایل پشتیبان معتبر نیست"); } el.value = ""; };
      rd.readAsText(f); return;
    }
    const f = el.dataset.f; if (!f) return;
    const v = el.value, st = state.settings;
    switch (f) {
      case "jm": ui.jm = +v; render(); return;
      case "jy": ui.jy = +v; render(); return;
      case "filter": ui.filter = v; render(); return;
      case "sp": ui.sp = v; render(); return;
      case "repKind": ui.rep.kind = v; render(); return;
      case "repPid": ui.rep.pid = v; return;
      case "crew": st.crew = Math.max(1, Math.min(50, +v || 1)); break;
      case "dayStart": case "nightStart": case "start24": if (v) st[f] = v; break;
      case "preset": if (v !== "custom") { const ps = S.patternsFor(st.mode, st.pattern.length); if (ps[+v]) st.pattern = ps[+v].pattern.slice(); } break;
      case "teams": S.setTeamCount(state, +v); break;
      case "aY": st.anchor.jy = +v; break;
      case "aM": st.anchor.jm = +v; break;
      case "aD": st.anchor.jd = +v; break;
      case "aS": st.anchor.shift = v; break;
      case "aT": st.anchor.team = +v; break;
    }
    commit("برنامه دوباره محاسبه شد");
  });

  /* ورودی‌های مشخصات پست: ذخیره هنگام تایپ، بدون رندر دوباره (تا نشانگر از جا نپرد) */
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.sub) { state.substation[el.dataset.sub] = el.value; persist(); const sub = state.substation; $("hdrName").textContent = sub.name ? "پست " + sub.name.replace(/^پست\s+/, "") : "مدیریت شیفت پست فوق توزیع"; }
    else if (el.dataset.lv) { const [i, k] = el.dataset.lv.split(":"); state.substation.levels[+i][k] = el.value === "" ? "" : Number(el.value); persist(); }
  });

  /* دکمهٔ برگشت گوشی: ابتدا شیت را می‌بندد، سپس به تقویم برمی‌گردد و در آخر از برنامه خارج می‌شود */
  function onBack() {
    if (ui.sheet) { if (ui.sheet.type === "ovr" && ui.sheet.back) openSheet({ type: "day", jdn: ui.sheet.back }); else closeSheet(); return; }
    if (ui.tab !== "cal") { ui.tab = "cal"; render(); return; }
    const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (A && A.exitApp) A.exitApp();
  }
  try { const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (A && A.addListener) A.addListener("backButton", onBack); } catch (e) {}
  document.addEventListener("keydown", e => { if (e.key === "Escape") onBack(); });

  render();
})();
