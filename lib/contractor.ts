export const checks = {
  cipc: "CIPC company registration",
  tax: "Tax compliance status",
  cidb: "CIDB grading certificate",
  coid: "COID Letter of Good Standing",
  bee: "B-BBEE affidavit or certificate",
};
export function pending(done: string[]) {
  return Object.entries(checks)
    .filter(([id]) => !done.includes(id))
    .map(([, name]) => name);
}
export type Line = {
  desc: string;
  unit: string;
  qty: number;
  material: number;
  labour: number;
  plant: number;
  subcontract: number;
};
const cents = (v: number) => Math.round((v + Number.EPSILON * v) * 100);
export function pricing(
  direct: number,
  oh: number,
  profit: number,
  vat: boolean,
) {
  const base = cents(direct);
  const overhead = Math.round((base * oh) / 100);
  const markup = Math.round(((base + overhead) * profit) / 100);
  const net = base + overhead + markup;
  const tax = vat ? Math.round((net * 15) / 100) : 0;
  return {
    overhead: overhead / 100,
    markup: markup / 100,
    net: net / 100,
    tax: tax / 100,
    total: (net + tax) / 100,
  };
}
export function schedule(
  rows: Line[],
  oh: number,
  profit: number,
  vat: boolean,
  name: string,
  bid: string,
) {
  const data: (string | number)[][] = [
    ["Estimate", name],
    ["Tender", bid],
    ["Currency", "ZAR"],
    [
      "Description",
      "Unit",
      "Quantity",
      "Material",
      "Labour",
      "Plant",
      "Subcontract",
      "Unit rate",
      "Amount",
    ],
  ];
  const direct = rows.reduce((sum, r) => {
    const rate = r.material + r.labour + r.plant + r.subcontract;
    data.push([
      r.desc,
      r.unit,
      r.qty,
      r.material,
      r.labour,
      r.plant,
      r.subcontract,
      rate.toFixed(4),
      (rate * r.qty).toFixed(2),
    ]);
    return sum + r.qty * rate;
  }, 0);
  const { overhead, markup, net, tax, total } = pricing(direct, oh, profit, vat);
  data.push(
    ["Direct cost", (cents(direct) / 100).toFixed(2)],
    ["Overheads " + oh + "%", overhead.toFixed(2)],
    ["Profit markup " + profit + "%", markup.toFixed(2)],
    ["Excluding VAT", net.toFixed(2)],
    [vat ? "VAT 15%" : "VAT excluded", tax.toFixed(2)],
    ["Total", total.toFixed(2)],
  );
  return data
    .map((row) =>
      row
        .map((v) => {
          const s = String(v);
          return (
            '"' +
            (/^\s*[=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
export function reviewLines(
  lines: {
    description: string;
    quantity: number;
    unit_rate: number;
    rate_basis: string;
  }[],
) {
  if (!lines.length)
    return ["No BOQ lines available. Add quantities and rates in Estimating."];
  const warnings = lines.flatMap((l) =>
    !(l.quantity > 0) || !(l.unit_rate > 0)
      ? [l.description + " needs a positive quantity and rate."]
      : [],
  );
  const assumptions = lines.filter(
    (l) => l.rate_basis === "estimator_assumption",
  ).length;
  if (assumptions)
    warnings.push(assumptions + " assumed rates need supporting quotations.");
  return warnings.length
    ? warnings
    : [
        "All quantities and rates are positive. Check scope, exclusions and supplier validity.",
      ];
}
