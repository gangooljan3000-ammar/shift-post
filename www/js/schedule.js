/* منطق محاسبهٔ شیفت‌ها (بدون وابستگی به صفحه). هر بار از روی تنظیمات و ورودی‌ها دوباره محاسبه می‌شود. */
(function (root) {
  "use strict";
  const J = root.J || (typeof require !== "undefined" ? require("./jalali.js") : null);

  const CODES = {
    D: { label: "روزکار", short: "ر", hours: 12 },
    N: { label: "شب‌کار", short: "ش", hours: 12 },
    F: { label: "۲۴ ساعته", short: "۲۴", hours: 24 },
    O: { label: "استراحت", short: "–", hours: 0 },
    L: { label: "مرخصی", short: "م", hours: 0 }
  };
  const MODE_CODES = { "12": ["D", "N", "O"], "24": ["F", "O"] };
  const PRESETS = {
    "12": [
      { name: "روز، شب، ۲ استراحت (۴ گروه)", pattern: ["D", "N", "O", "O"] },
      { name: "۲ روز، ۲ شب، ۲ استراحت (۶ گروه)", pattern: ["D", "D", "N", "N", "O", "O"] },
      { name: "۲ روز، ۲ شب، ۴ استراحت (۸ گروه)", pattern: ["D", "D", "N", "N", "O", "O", "O", "O"] }
    ],
    "24": [
      { name: "۲۴ ساعت کار، ۴۸ استراحت (۳ گروه)", pattern: ["F", "O", "O"] },
      { name: "۲۴ ساعت کار، ۷۲ استراحت (۴ گروه)", pattern: ["F", "O", "O", "O"] },
      { name: "۲۴ ساعت کار، ۲۴ استراحت (۲ گروه)", pattern: ["F", "O"] }
    ]
  };

  const faN = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const MIN_TEAMS = 2, MAX_TEAMS = 14;

  /* الگوهای پیشنهادی برای «n گروه»: طول چرخه همیشه برابر تعداد گروه‌هاست */
  function patternsFor(mode, n) {
    n = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Math.round(Number(n)) || MIN_TEAMS));
    const rep = (c, k) => new Array(k).fill(c), out = [];
    if (mode === "24") {
      out.push({ name: `۲۴ ساعت کار، ${faN((n - 1) * 24)} ساعت استراحت (${faN(n)} گروه)`, pattern: ["F"].concat(rep("O", n - 1)) });
      if (n >= 4) out.push({ name: `۴۸ ساعت کار، ${faN((n - 2) * 24)} ساعت استراحت (${faN(n)} گروه)`, pattern: ["F", "F"].concat(rep("O", n - 2)) });
    } else {
      for (let a = 1; 2 * a < n; a++) {
        const r = n - 2 * a;
        out.push({ name: `${faN(a)} روز، ${faN(a)} شب، ${faN(r)} استراحت (${faN(n)} گروه)`, pattern: rep("D", a).concat(rep("N", a), rep("O", r)) });
      }
      if (!out.length) out.push({ name: `روز، شب بدون استراحت (${faN(n)} گروه)`, pattern: rep("D", n / 2).concat(rep("N", n - n / 2)) });
    }
    return out;
  }

  /* تغییر تعداد گروه‌ها: الگوی چرخش با طول جدید جایگزین می‌شود؛ افرادِ گروهِ حذف‌شده «خودکار» می‌شوند */
  function setTeamCount(state, n) {
    const st = state.settings;
    n = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Math.round(Number(n)) || st.pattern.length));
    if (st.pattern.length === n) return;
    st.pattern = patternsFor(st.mode, n)[0].pattern.slice();
    if (!st.pattern.includes(st.anchor.shift)) st.anchor.shift = st.pattern.find(c => c !== "O");
    st.anchor.team = Math.min(st.anchor.team, n);
  }

  const mod = (a, b) => ((a % b) + b) % b;
  const uid = () => "p" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  function defaultState() {
    const t = J.d2j(J.todayJdn());
    return {
      v: 1,
      substation: { name: "", code: "", company: "", region: "", phone: "", notes: "", levels: [{ from: 230, to: 63, count: 2, mva: 200 }] },
      people: [],
      settings: {
        mode: "12", crew: 3, dayStart: "07:00", nightStart: "19:00", start24: "07:00",
        pattern: PRESETS["12"][0].pattern.slice(),
        anchor: { jy: t.jy, jm: t.jm, jd: 1, shift: "D", team: 1 }
      },
      overrides: {}
    };
  }

  /* اصلاح و کامل‌کردن وضعیت ذخیره‌شده (برای نسخه‌های قدیمی یا ورودی ناقص) */
  function normalize(s) {
    const d = defaultState();
    s = s && typeof s === "object" ? s : {};
    const out = {
      v: 1,
      substation: Object.assign({}, d.substation, s.substation || {}),
      people: Array.isArray(s.people) ? s.people.filter(p => p && p.name !== undefined).map(p => ({ id: p.id || uid(), name: String(p.name || "").trim(), role: p.role || "", phone: p.phone || "", team: Number(p.team) || 0 })) : [],
      settings: Object.assign({}, d.settings, s.settings || {}),
      overrides: s.overrides && typeof s.overrides === "object" ? Object.assign({}, s.overrides) : {}
    };
    if (!Array.isArray(out.substation.levels)) out.substation.levels = [];
    const st = out.settings;
    st.mode = st.mode === "24" ? "24" : "12";
    st.crew = Math.max(1, Math.min(50, Number(st.crew) || 1));
    const ok = MODE_CODES[st.mode];
    if (!Array.isArray(st.pattern) || st.pattern.length < 2 || st.pattern.some(c => !ok.includes(c)) || !st.pattern.some(c => c !== "O")) st.pattern = PRESETS[st.mode][0].pattern.slice();
    st.anchor = Object.assign({}, d.settings.anchor, st.anchor || {});
    if (!st.pattern.includes(st.anchor.shift)) st.anchor.shift = st.pattern.find(c => c !== "O");
    st.anchor.team = Math.max(1, Math.min(st.pattern.length, Number(st.anchor.team) || 1));
    st.anchor.jm = Math.max(1, Math.min(12, Number(st.anchor.jm) || 1));
    st.anchor.jd = Math.max(1, Math.min(J.monthLength(st.anchor.jy, st.anchor.jm), Number(st.anchor.jd) || 1));
    return out;
  }

  /* تغییر نوع شیفت (۱۲ ⇄ ۲۴ ساعته): الگو به پیش‌فرض نوع جدید برمی‌گردد و تغییرات دستی ناسازگار حذف می‌شود */
  function setMode(state, mode) {
    const st = state.settings;
    if (st.mode === mode) return;
    st.mode = mode;
    st.pattern = PRESETS[mode][0].pattern.slice();
    st.anchor.shift = st.pattern.find(c => c !== "O");
    st.anchor.team = 1;
    const ok = MODE_CODES[mode].concat("L");
    Object.keys(state.overrides).forEach(k => { if (!ok.includes(state.overrides[k])) delete state.overrides[k]; });
  }

  const teamCount = state => state.settings.pattern.length;

  /* گروه‌بندی: افراد با گروه دستی ثابت می‌مانند؛ بقیه به ترتیب فهرست و به اندازهٔ ظرفیت هر گروه پر می‌شوند */
  function assignTeams(state) {
    const L = teamCount(state), crew = state.settings.crew;
    const map = {}, sizes = new Array(L + 1).fill(0);
    const autos = [];
    state.people.forEach(p => {
      if (p.team >= 1 && p.team <= L) { map[p.id] = p.team; sizes[p.team]++; } else autos.push(p);
    });
    let t = 1;
    autos.forEach(p => {
      let guard = 0;
      while (t <= L && sizes[t] >= crew && guard++ < L + 1) t++;
      if (t > L) { // همهٔ گروه‌ها پر هستند: توزیع چرخشی روی گروه کم‌جمعیت‌تر
        let best = 1; for (let i = 2; i <= L; i++) if (sizes[i] < sizes[best]) best = i;
        map[p.id] = best; sizes[best]++;
      } else { map[p.id] = t; sizes[t]++; }
    });
    return { map, sizes, L };
  }

  const anchorJdn = state => J.j2d(state.settings.anchor.jy, state.settings.anchor.jm, state.settings.anchor.jd);

  function autoCode(state, team, jdn) {
    const st = state.settings, L = st.pattern.length;
    const p0 = Math.max(0, st.pattern.indexOf(st.anchor.shift));
    return st.pattern[mod(jdn - anchorJdn(state) + p0 + (st.anchor.team - team), L)];
  }
  const keyOf = (pid, jdn) => pid + "|" + jdn;
  function codeOf(state, person, jdn, teams) {
    const o = state.overrides[keyOf(person.id, jdn)];
    if (o) return o;
    return autoCode(state, (teams || assignTeams(state)).map[person.id], jdn);
  }

  /* فهرست افراد هر شیفت در یک روز */
  function dayRoster(state, jdn, teams) {
    teams = teams || assignTeams(state);
    const r = { D: [], N: [], F: [], O: [], L: [], teams: { D: new Set(), N: new Set(), F: new Set() } };
    state.people.forEach(p => {
      const c = codeOf(state, p, jdn, teams);
      (r[c] || r.O).push(p);
      if (r.teams[c] && !state.overrides[keyOf(p.id, jdn)]) r.teams[c].add(teams.map[p.id]);
    });
    // گروه‌های شیفت (حتی اگر عضوی نداشته باشند) برای نمایش در تقویم
    const L = teams.L;
    for (let t = 1; t <= L; t++) { const c = autoCode(state, t, jdn); if (r.teams[c]) r.teams[c].add(t); }
    return r;
  }

  const hoursOf = c => (CODES[c] ? CODES[c].hours : 0);

  function monthStats(state, jy, jm, person, teams) {
    teams = teams || assignTeams(state);
    const n = J.monthLength(jy, jm), base = J.j2d(jy, jm, 1);
    const s = { D: 0, N: 0, F: 0, L: 0, O: 0, hours: 0, days: n };
    for (let i = 0; i < n; i++) { const c = codeOf(state, person, base + i, teams); s[c] = (s[c] || 0) + 1; s.hours += hoursOf(c); }
    s.shifts = s.D + s.N + s.F;
    return s;
  }
  function yearStats(state, jy, person, teams) {
    teams = teams || assignTeams(state);
    const months = []; const tot = { D: 0, N: 0, F: 0, L: 0, hours: 0, shifts: 0 };
    for (let m = 1; m <= 12; m++) {
      const s = monthStats(state, jy, m, person, teams); months.push(s);
      ["D", "N", "F", "L", "hours", "shifts"].forEach(k => { tot[k] += s[k]; });
    }
    return { months, total: tot };
  }

  /* هشدارها: کمبود نفر در یک شیفت نسبت به «تعداد نفرات هر شیفت» */
  function dayWarnings(state, jdn, teams) {
    const r = dayRoster(state, jdn, teams), crew = state.settings.crew, w = [];
    const codes = state.settings.mode === "24" ? ["F"] : ["D", "N"];
    codes.forEach(c => {
      const need = crew * Math.max(1, r.teams[c].size);
      if (r[c].length === 0) w.push(`${CODES[c].label}: بدون نفر`);
      else if (r[c].length < need && r.teams[c].size <= 1) w.push(`${CODES[c].label}: ${r[c].length} نفر از ${need}`);
    });
    return w;
  }

  function shiftTimeText(state, code) {
    const st = state.settings;
    if (code === "D") return `${st.dayStart} تا ${st.nightStart}`;
    if (code === "N") return `${st.nightStart} تا ${st.dayStart} روز بعد`;
    if (code === "F") return `${st.start24} تا ${st.start24} روز بعد`;
    return "";
  }

  const api = { CODES, MODE_CODES, PRESETS, patternsFor, setTeamCount, MIN_TEAMS, MAX_TEAMS, uid, defaultState, normalize, setMode, teamCount, assignTeams, anchorJdn, autoCode, codeOf, dayRoster, monthStats, yearStats, dayWarnings, shiftTimeText, keyOf, mod };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.S = api;
})(typeof window !== "undefined" ? window : globalThis);
