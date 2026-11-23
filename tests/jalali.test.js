const J = require("../www/js/jalali.js");
const assert = require("assert");
// مقایسه با Intl برای همهٔ روزهای ۱۳۸۰ تا ۱۴۲۰
const f = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
let n = 0;
for (let jdn = J.g2d(2001, 1, 1); jdn < J.g2d(2042, 1, 1); jdn++) {
  const g = J.d2g(jdn), d = new Date(Date.UTC(g.gy, g.gm - 1, g.gd, 12));
  const o = {}; f.formatToParts(d).forEach(p => { if (p.type !== "literal" && p.type !== "era") o[p.type] = +p.value; });
  const j = J.d2j(jdn);
  assert.deepStrictEqual([j.jy, j.jm, j.jd], [o.year, o.month, o.day], "jdn " + jdn);
  assert.strictEqual(J.j2d(j.jy, j.jm, j.jd), jdn);
  const wd = (d.getUTCDay() + 1) % 7;
  assert.strictEqual(J.weekday(jdn), wd, "weekday " + jdn);
  n++;
}
assert.strictEqual(J.monthLength(1403, 12), 30); assert.strictEqual(J.monthLength(1404, 12), 29);
console.log("jalali OK", n, "days");
