import { test } from "node:test";
import assert from "node:assert/strict";
import { check, checkAll, toCsv } from "../lib/validate";

test("decodes a good CIN", () => {
  const r = check("l17110mh1973plc019786");
  assert.equal(r.valid, true);
  assert.deepEqual([r.state, r.year, r.listed], ["Maharashtra", 1973, "Listed"]);
});
test("marks the bad characters", () => {
  assert.deepEqual(check("L17110XX1973PLC019786").issues[0].at, [6, 7]);
  assert.equal(check("L1711OMH1973PLC019786").suggestion, "L17110MH1973PLC019786");
});
test("LLPIN, duplicates and length", () => {
  assert.equal(check("aaa1234").value, "AAA-1234");
  assert.equal(checkAll("AAA-1234\nAAA-1234")[1].duplicate, true);
  assert.equal(check("U7220KA2015PTC08212").valid, false);
});
test("CSV defuses formulas", () => {
  assert.ok(toCsv([check("=1+1")]).includes(`"'=1+1"`));
});
