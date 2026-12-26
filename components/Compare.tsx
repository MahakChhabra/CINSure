"use client";
import { useState } from "react";
import type { Result } from "../lib/validate";

const ROWS = [["Kind", "kind"], ["Listing", "listed"], ["State", "state"], ["Year", "year"], ["Type", "type"], ["Industry code", "industry"], ["Registration number", "regNo"]] as const;

export default function Compare({ rows }: { rows: Result[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const unique = [...new Map(rows.map(r => [r.value, r])).values()];
  const chosen = picked.flatMap(v => unique.find(r => r.value === v) ?? []);
  if (unique.length < 2) return null;
  return <section>
    <h3>Compare</h3>
    <select aria-label="Add a number to compare" value="" disabled={chosen.length >= 4}
      onChange={e => setPicked([...chosen.map(r => r.value), e.target.value])}>
      <option value="">{chosen.length >= 4 ? "Four is the limit" : "Add a number (2 to 4)"}</option>
      {unique.filter(r => !picked.includes(r.value)).slice(0, 500).map(r => <option key={r.value}>{r.value}</option>)}
    </select>
    {chosen.length > 0 && <div className="scroll"><table className="compare">
      <thead><tr><th></th>{chosen.map(r => <th key={r.value}><code>{r.value}</code>
        <button className="link" onClick={() => setPicked(picked.filter(v => v !== r.value))}>Remove</button></th>)}</tr></thead>
      <tbody>{ROWS.map(([label, key]) => {
        const cells = chosen.map(r => String(r[key] ?? "Not available"));
        return <tr key={key} className={new Set(cells).size > 1 ? "differs" : ""}>
          <th>{label}</th>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>;
      })}</tbody>
    </table></div>}
  </section>;
}
