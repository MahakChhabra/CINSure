"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import Insights, { applyFilters, NONE } from "../components/Insights";
import Compare from "../components/Compare";
import Assistant from "../components/Assistant";
import SavedLists from "../components/Saved";
import { checkAll, inputSchema, toCsv, type Result } from "../lib/validate";

const EXAMPLE = "L17110MH1973PLC019786\nU72200KA2015PTC082121\nAAA-1234\nL1711OMH1973PLC019786\nU12345XX2020PTC000001";

function Chars({ r }: { r: Result }) {
  const bad = new Set(r.issues.flatMap(i => i.at));
  const length = Math.max(r.value.length, ...[...bad].map(i => i + 1));
  return <code aria-label={r.value}>{Array.from({ length }, (_, i) =>
    <span key={i} className={bad.has(i) ? "bad" : undefined}>{r.value[i] ?? "_"}</span>)}</code>;
}

function Table({ title, rows }: { title: string; rows: Result[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(100);
  if (!rows.length) return null;
  return <section>
    <h3>{title} ({rows.length})</h3>
    <table>
      <thead><tr><th>Line</th><th>Number</th><th>Kind</th><th>State</th><th>Year</th><th>Details</th></tr></thead>
      <tbody>{rows.slice(0, limit).map(r => <Fragment key={r.line}>
        <tr className={r.valid ? "" : "wrong"}>
          <td data-label="Line">{r.line}</td>
          <td data-label="Number"><Chars r={r} />{r.duplicate && <em> Duplicate</em>}</td>
          <td data-label="Kind">{r.kind}</td>
          <td data-label="State">{r.state ?? "Not available"}</td>
          <td data-label="Year">{r.year ?? "Not available"}</td>
          <td><button className="link" aria-expanded={open === r.line}
            onClick={() => setOpen(open === r.line ? null : r.line)}>{open === r.line ? "Hide" : "Show"}</button></td>
        </tr>
        {open === r.line && <tr className="detail"><td colSpan={6}>
          {r.issues.map((i, n) => <p key={n}>{i.message}</p>)}
          {r.suggestion && <p>Did you mean <code>{r.suggestion}</code>?</p>}
          {r.warnings.map(w => <p key={w}>{w}</p>)}
          {r.valid && r.kind === "Company" && <dl className="company-details">
            <div><dt>Listing</dt><dd>{r.listed}</dd></div>
            <div><dt>Type</dt><dd>{r.type}</dd></div>
            <div><dt>Industry code</dt><dd>{r.industry}</dd></div>
            <div><dt>Registration number</dt><dd>{r.regNo}</dd></div>
          </dl>}
          {r.valid && r.kind !== "Company" && <p>This number does not encode state, year or listing.</p>}
        </td></tr>}
      </Fragment>)}</tbody>
    </table>
    {rows.length > limit && <button className="link" onClick={() => setLimit(limit + 200)}>Show more</button>}
  </section>;
}

const PARTS = [
  ["L", "Listing", "Listed on a stock exchange"],
  ["17110", "Industry", "Industry code 17110"],
  ["MH", "State", "Registered in Maharashtra"],
  ["1973", "Year", "Incorporated in 1973"],
  ["PLC", "Type", "Public company"],
  ["019786", "Number", "Registration number"],
];

function Decoder() {
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive(a => (a + 1) % PARTS.length), 1800);
    return () => clearInterval(t);
  }, [hold]);
  return <div className="decoder" onMouseLeave={() => setHold(false)}>
    <div className="segments">{PARTS.map(([code, name], i) =>
      <button key={name} className={i === active ? "on" : ""} aria-pressed={i === active}
        onMouseEnter={() => { setHold(true); setActive(i); }} onFocus={() => { setHold(true); setActive(i); }}
        onClick={() => { setHold(true); setActive(i); }}><code>{code}</code><span>{name}</span></button>)}</div>
    <p key={active}>{PARTS[active][2]}</p>
  </div>;
}

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let frame = 0, start = 0;
    const step = (t: number) => {
      start ||= t;
      const k = Math.min(1, (t - start) / 700);
      setN(Math.round(to * k));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <b>{n}</b>;
}

export default function Page() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [run, setRun] = useState(0);
  const [filters, setFilters] = useState(NONE);
  const card = useRef<HTMLDivElement>(null);

  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const top = wrap.current!.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight * 0.7)));
      card.current!.style.setProperty("--p", String(p));
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);

  function submit(value = text) {
    const parsed = inputSchema.safeParse(value);
    setNote("");
    setError(parsed.success ? "" : parsed.error.issues[0].message);
    setResults(parsed.success ? checkAll(value) : []);
    setRun(n => n + 1);
    setFilters(NONE);
  }
  async function upload(file?: File) {
    if (!file) return;
    if (!/\.(csv|txt)$/i.test(file.name) || file.size > 200_000) return setError("Choose a .csv or .txt file under 200 KB, one number per line.");
    const value = await file.text();
    setText(value);
    submit(value);
  }
  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(results)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "cin-check.csv" }).click();
    URL.revokeObjectURL(url);
  }
  const valid = results.filter(r => r.valid), wrong = results.filter(r => !r.valid);
  const shown = applyFilters(results, filters);

  return <>
    <header>CINSure</header>
    <div className="hero">
      <h1>Every company number <span>tells a story.</span></h1>
      <p>Check CINs, LLPINs and FCRNs in bulk with this free CINSure tool.</p>
      <Decoder />
      <a href="#checker">Check your numbers</a>
    </div>
    <main id="checker">
      <div ref={wrap}>
        <div className="card" ref={card} onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
          <textarea aria-label="CINs, LLPINs or FCRNs, one per line" rows={5} value={text} spellCheck={false}
            placeholder="Paste CINs or LLPINs, one per line" onChange={e => setText(e.target.value)} />
          <div className="bar">
            <label className="icon" title="Attach a .csv or .txt file" tabIndex={0}
              onKeyDown={e => { if (e.key === "Enter") e.currentTarget.querySelector("input")!.click(); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11l-8.6 8.6a5 5 0 01-7-7l9-9a3.3 3.3 0 014.7 4.700l-9 9a1.700 1.700 0 01-2.400-2.400L16 7.600" /></svg>
              <input type="file" accept=".csv,.txt" aria-label="Attach file" hidden
                onChange={e => { upload(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <button className="link" onClick={() => { setText(EXAMPLE); submit(EXAMPLE); }}>Try an example</button>
            {text && <button className="link" onClick={() => { setText(""); setResults([]); setError(""); }}>Clear</button>}
            <button className="go" onClick={() => submit()}>Check</button>
          </div>
        </div>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <SavedLists text={text} load={value => { setText(value); submit(value); }} />

      {results.length > 0 && <div key={run} aria-live="polite">
        <div className="counts">
          <p><Count to={results.length} />checked</p><p><Count to={valid.length} />valid</p><p><Count to={wrong.length} />wrong</p>
        </div>
        <div className="actions">
          <button className="link" onClick={download}>Download CSV</button>
          {wrong.length > 0 && <button className="link" onClick={() =>
            navigator.clipboard.writeText(wrong.map(r => r.value).join("\n"))
              .then(() => setNote("Copied"), () => setNote("Could not copy"))}>Copy wrong numbers</button>}
          <span role="status">{note}</span>
        </div>
        <Insights rows={results} filters={filters} set={setFilters} />
        <Table title="Wrong numbers" rows={shown.filter(r => !r.valid)} />
        <Table title="Valid numbers" rows={shown.filter(r => r.valid)} />
        {shown.length === 0 && <p>No numbers match these filters.</p>}
        <Compare rows={valid} />
        <small>A valid format does not prove the company exists. Confirm on the MCA portal.</small>
      </div>}
    </main>
    <Assistant rows={results.length ? applyFilters(results, filters) : []} />
  </>;
}
