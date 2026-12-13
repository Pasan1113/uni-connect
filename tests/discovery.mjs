import test from "node:test";
import assert from "node:assert/strict";
import {
  campusDistance,
  sriLankaTime,
  isOpen,
  isCurrent,
} from "../apps/web/app/discovery.ts";
test("Sri Lankan date rollover and visibility", () => {
  const now = Date.parse("2026-12-13T18:30Z");
  const { today, minutes } = sriLankaTime(now);
  assert.equal(today, "2026-12-14");
  assert.equal(minutes, 0);
  const live = { status: "published" };
  for (const p of [
    { status: "pending" },
    { status: "resolved" },
    { available: false },
    { expires_at: "2026-12-13T18:30Z" },
    { event_date: "2026-12-13" },
  ])
    assert.equal(isCurrent({ ...live, ...p }, now, today), false);
  assert.equal(isCurrent({ ...live, event_date: today }, now, today), true);
});
test("Only unambiguous opening hours yield badges", () => {
  assert.equal(isOpen("8 AM – 5 PM", 480), true);
  assert.equal(isOpen("08:00-17:00", 1020), false);
  assert.equal(isOpen("21:00 to 02:00", 60), true);
  assert.equal(isOpen("21:00 to 02:00", 720), false);
  assert.equal(isOpen("24/7", 0), true);
  for (const v of [null, "8-5", "Weekdays 08:00-18:00", "25:00-18:00", "8-5pm"])
    assert.equal(isOpen(v, 490), null);
});
test("Campus distance in km, missing coordinates are excluded", () => {
  const c = { latitude: 7, longitude: 80 };
  assert.equal(campusDistance(c, c), 0);
  assert.ok(
    Math.abs(campusDistance(c, { ...c, latitude: 7.05 }) - 5.56) < 0.01,
  );
  assert.equal(campusDistance(c, {}), null);
});
