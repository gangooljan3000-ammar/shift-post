global.J = require("../www/js/jalali.js");
const S = require("../www/js/schedule.js");
const assert = require("assert");
const st = S.defaultState();
st.settings.crew = 2;
st.settings.anchor = { jy: 1405, jm: 1, jd: 1, shift: "D", team: 1 };
for (let i = 1; i <= 8; i++) st.people.push({ id: "p" + i, name: "نفر " + i, role: "", phone: "", team: 0 });
const t = S.assignTeams(st);
assert.deepStrictEqual([1, 2, 3, 4].map(x => t.sizes[x]), [2, 2, 2, 2]);
assert.strictEqual(t.map.p1, 1); assert.strictEqual(t.map.p3, 2); assert.strictEqual(t.map.p8, 4);
const j0 = S.anchorJdn(st);
// هر روز دقیقاً یک گروه روزکار و یک گروه شب‌کار
for (let d = -20; d < 60; d++) {
  const r = S.dayRoster(st, j0 + d, t);
  assert.strictEqual(r.D.length, 2); assert.strictEqual(r.N.length, 2); assert.strictEqual(r.O.length, 4);
}
// گروه ۱: روز، شب، استراحت، استراحت، روز...
assert.deepStrictEqual([0, 1, 2, 3, 4].map(d => S.codeOf(st, st.people[0], j0 + d, t)), ["D", "N", "O", "O", "D"]);
// گروه ۲ یک قدم عقب‌تر است
assert.deepStrictEqual([0, 1, 2, 3].map(d => S.codeOf(st, st.people[2], j0 + d, t)), ["O", "D", "N", "O"]);
// شروع با شب‌کار
st.settings.anchor.shift = "N";
assert.deepStrictEqual([0, 1, 2].map(d => S.codeOf(st, st.people[0], j0 + d, t)), ["N", "O", "O"]);
// تغییر دستی
st.overrides[S.keyOf("p1", j0)] = "L";
assert.strictEqual(S.codeOf(st, st.people[0], j0, t), "L");
// ۲۴ ساعته
S.setMode(st, "24");
assert.deepStrictEqual(st.settings.pattern, ["F", "O", "O"]); assert.strictEqual(Object.keys(st.overrides).length, 1);
const t3 = S.assignTeams(st); assert.deepStrictEqual([1, 2, 3].map(x => t3.sizes[x]), [3, 3, 2]);
const ms = S.monthStats(st, 1405, 1, st.people[0], t3);
assert.strictEqual(ms.hours, ms.F * 24);
const ys = S.yearStats(st, 1405, st.people[0], t3); assert.ok(ys.total.hours > 2000);
const n = S.normalize(JSON.parse(JSON.stringify(st))); assert.strictEqual(n.settings.mode, "24");
console.log("schedule OK");
