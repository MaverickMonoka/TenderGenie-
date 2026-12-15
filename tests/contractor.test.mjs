import test from "node:test";
import assert from "node:assert/strict";
import { schedule, pending, reviewLines } from "../lib/contractor.ts";
import { screenOpportunity } from "../lib/tender-fit.ts";
const rows = [
  {
    desc: '=SUM(A1), "test"',
    unit: "m³",
    qty: 2,
    material: 10,
    labour: 20,
    plant: 15,
    subcontract: 5,
  },
];
test("Overheads and markup compound before optional VAT", () => {
  assert.ok(
    schedule(rows, 10, 15, false, "A", "B").endsWith('"Total","126.50"'),
  );
  assert.ok(
    schedule(rows, 10, 15, true, "A", "B").endsWith('"Total","145.48"'),
  );
});
test("CSV quotes and spreadsheet formula protection", () => {
  assert.ok(
    schedule(rows, 0, 0, false, "A", "B").includes('\u0027=SUM(A1), ""test""'),
  );
});
test("Readiness counts distinct checks only", () => {
  assert.equal(pending(["tax", "tax", "unknown"]).length, 4);
  assert.equal(pending(["cipc", "tax", "cidb", "coid", "bee"]).length, 0);
});
test("Review catches unpriced lines and assumptions", () => {
  assert.equal(
    reviewLines([
      {
        description: "Concrete",
        unit_rate: 0,
        quantity: 3,
        rate_basis: "estimator_assumption",
      },
    ]).length,
    2,
  );
  assert.match(reviewLines([])[0], /No BOQ/);
});
test("Match grades against the company", () => {
  assert.equal(
    screenOpportunity(
      { title: "Road works 5CE", categories: [] },
      {
        service_categories: [],
        cidb_categories: ["6CE"],
        cidb_grade: null,
        csd_number: null,
      },
    ).cidbStatus,
    "covered",
  );
});
