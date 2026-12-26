import { z } from "zod";

export const MAX_LINES = 5000;
export const inputSchema = z.string()
  .max(200_000, "That is too much text. Paste up to 5,000 lines.")
  .refine(s => s.trim().length > 0, "Paste at least one CIN, LLPIN or FCRN.")
  .refine(s => s.split(/\r?\n/).filter(l => l.trim()).length <= MAX_LINES, "Check up to 5,000 lines at a time.");

export const STATES: Record<string, string> = {
  AN:"Andaman and Nicobar",AP:"Andhra Pradesh",AR:"Arunachal Pradesh",AS:"Assam",BR:"Bihar",CH:"Chandigarh",
  CG:"Chhattisgarh",CT:"Chhattisgarh",DD:"Daman and Diu",DL:"Delhi",DN:"Dadra and Nagar Haveli",GA:"Goa",GJ:"Gujarat",
  HP:"Himachal Pradesh",HR:"Haryana",JH:"Jharkhand",JK:"Jammu and Kashmir",KA:"Karnataka",KL:"Kerala",LA:"Ladakh",
  LD:"Lakshadweep",MH:"Maharashtra",ML:"Meghalaya",MN:"Manipur",MP:"Madhya Pradesh",MZ:"Mizoram",NL:"Nagaland",
  OD:"Odisha",OR:"Odisha",PB:"Punjab",PY:"Puducherry",RJ:"Rajasthan",SK:"Sikkim",TG:"Telangana",TS:"Telangana",
  TN:"Tamil Nadu",TR:"Tripura",UK:"Uttarakhand",UR:"Uttarakhand",UT:"Uttarakhand",UP:"Uttar Pradesh",WB:"West Bengal",
};
export const TYPES: Record<string, string> = {
  PLC:"Public company",PTC:"Private company",OPC:"One person company",GOI:"Union government company",
  SGC:"State government company",NPL:"Not-for-profit company",FTC:"Subsidiary of a foreign company",
  FLC:"Financial lease company",GAP:"Public general association",GAT:"Private general association",
  ULL:"Public unlimited company",ULT:"Private unlimited company",
};

export type Issue = { at: number[]; message: string };
export type Result = {
  line: number; raw: string; value: string; kind: "Company" | "LLP" | "Foreign company" | "Unknown";
  valid: boolean; issues: Issue[]; warnings: string[]; duplicate?: boolean; suggestion?: string;
  listed?: string; state?: string; year?: number; type?: string; industry?: string; regNo?: string;
};

export const clean = (raw: string) =>
  raw.replace(/^\s*\d{1,5}(?:[.)]|\t|,)\s*/, "").replace(/[\s"',;\u200B\uFEFF]/g, "").toUpperCase();

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

// L = letter, N = digit
const CIN = "LNNNNNLLNNNNLLLNNNNNN";
const shapes = { Company: CIN, LLP: "LLL-NNNN", "Foreign company": "LNNNNN" } as const;

function detect(v: string): Result["kind"] {
  if (/^[A-Z0-9]{3}-/.test(v) || /^[A-Z]{3}[0-9OI]{4}$/.test(v)) return "LLP";
  if (/^F[0-9OI]{3,7}$/.test(v)) return "Foreign company";
  return v.length >= 12 ? "Company" : "Unknown";
}

export function check(raw: string, line = 1, nowYear = new Date().getFullYear()): Result {
  let value = clean(raw);
  if (/^[A-Z]{3}\d{4}$/.test(value)) value = value.slice(0, 3) + "-" + value.slice(3);
  const kind = detect(value);
  const r: Result = { line, raw, value, kind, valid: false, issues: [], warnings: [] };
  const add = (at: number[], message: string) => r.issues.push({ at, message });

  if (kind === "Unknown") {
    add(range(0, value.length), "Not a CIN (21 characters), LLPIN (AAA-1234) or FCRN (F12345).");
    return r;
  }
  const shape = shapes[kind];
  if (value.length !== shape.length) {
    const short = value.length < shape.length;
    add(short ? range(value.length, shape.length) : range(shape.length, value.length),
      `${value.length} characters, needs ${shape.length}.`);
  } else {
    [...shape].forEach((s, i) => {
      const c = value[i];
      if (s === "L" && !/[A-Z]/.test(c)) add([i], `Character ${i + 1} must be a letter, found “${c}”.`);
      if (s === "N" && !/\d/.test(c)) add([i], `Character ${i + 1} must be a digit, found “${c}”.`);
      if (s === "-" && c !== "-") add([i], `Character ${i + 1} must be a hyphen.`);
    });
  }

  if (kind === "Company" && value.length === 21) {
    const listing = value[0], code = value.slice(6, 8), year = value.slice(8, 12), type = value.slice(12, 15);
    if (/[A-Z]/.test(listing) && !"LU".includes(listing)) add([0], "Character 1 must be L (listed) or U (unlisted).");
    if (/^[A-Z]{2}$/.test(code) && !STATES[code]) add(range(6, 8), `“${code}” is not a known state code.`);
    if (/^\d{4}$/.test(year) && (+year < 1850 || +year > nowYear)) add(range(8, 12), `Year ${year} is not possible.`);
    if (/^[A-Z]{3}$/.test(type) && !TYPES[type]) add(range(12, 15), `“${type}” is not a known company type.`);
  }

  r.valid = r.issues.length === 0;
  if (r.valid && kind === "Company") {
    Object.assign(r, {
      listed: value[0] === "L" ? "Listed" : "Unlisted", industry: value.slice(1, 6),
      state: STATES[value.slice(6, 8)], year: +value.slice(8, 12),
      type: TYPES[value.slice(12, 15)], regNo: value.slice(15),
    });
    if (value[0] === "L" && ["PTC", "OPC", "ULT"].includes(value.slice(12, 15)))
      r.warnings.push("Unusual: a private company marked as listed.");
  }
  if (!r.valid && value.length === shape.length) {
    const fixed = [...value].map((c, i) =>
      shape[i] === "N" ? ({ O: "0", I: "1" }[c] ?? c) : shape[i] === "L" ? ({ "0": "O", "1": "I" }[c] ?? c) : c).join("");
    if (fixed !== value && check(fixed, line, nowYear).valid) r.suggestion = fixed;
  }
  return r;
}

export function checkAll(text: string): Result[] {
  const seen = new Set<string>();
  return text.split(/\r?\n/).flatMap((raw, i) => {
    if (!raw.trim()) return [];
    const r = check(raw, i + 1);
    r.duplicate = seen.has(r.value);
    seen.add(r.value);
    return [r];
  });
}

// Quotes every cell and defuses spreadsheet formulas
export const toCsv = (rows: Result[]) => [
  ["Line","Number","Valid","Kind","Listing","State","Year","Type","Problems"],
  ...rows.map(r => [r.line, r.value, r.valid ? "Yes" : "No", r.kind, r.listed, r.state, r.year, r.type,
    r.issues.map(i => i.message).join(" ")]),
].map(row => row.map(c => {
  const s = String(c ?? "");
  return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
}).join(",")).join("\r\n");
