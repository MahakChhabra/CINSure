"use client";
import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Result } from "../lib/validate";

export type Filters = { state: string; year: string; kind: string; listed: string };
export const NONE: Filters = { state: "", year: "", kind: "", listed: "" };
const COLORS = ["#9b4fb5", "#ff7a59", "#4f6bff", "#1f9d63"];
const KEYS = Object.keys(NONE) as (keyof Filters)[];

const field = (r: Result, k: keyof Filters) => String((k === "kind" ? r.kind : r[k]) ?? "Not available");
export const applyFilters = (rows: Result[], f: Filters) =>
  rows.filter(r => KEYS.every(k => !f[k] || field(r, k) === f[k]));

function tally(rows: Result[], k: keyof Filters) {
  const m = new Map<string, number>();
  rows.forEach(r => m.set(field(r, k), (m.get(field(r, k)) ?? 0) + 1));
  return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export default function Insights({ rows, filters, set }: {
  rows: Result[]; filters: Filters; set: Dispatch<SetStateAction<Filters>>;
}) {
  const companies = rows.filter(r => r.valid && r.kind === "Company");
  const pick = (k: keyof Filters, v: string) =>
    set(current => ({ ...current, [k]: current[k] === v ? "" : v }));
  const states = tally(companies, "state");
  const years = tally(companies, "year").sort((a, b) => +a.name - +b.name);
  const pie = (title: string, data: ReturnType<typeof tally>, k: keyof Filters) =>
    <figure><figcaption>{title}</figcaption>
      <ResponsiveContainer height={220}><PieChart>
        <Pie data={data} dataKey="count" nameKey="name" innerRadius={45} outerRadius={75}
          onClick={(d: { name?: string }) => pick(k, String(d.name))}>
          {data.map((d, i) => <Cell key={d.name} fill={COLORS[i % 4]} />)}
        </Pie><Tooltip /><Legend />
      </PieChart></ResponsiveContainer>
    </figure>;

  return <div className="insights">
    <div className="actions">
      {KEYS.map(k => <select key={k} aria-label={`Filter by ${k}`} value={filters[k]}
        onChange={e => set(current => ({ ...current, [k]: e.target.value }))}>
        <option value="">All {{ state: "states", year: "years", kind: "kinds", listed: "listing" }[k]}</option>
        {tally(rows, k).map(d => <option key={d.name}>{d.name}</option>)}
      </select>)}
      {KEYS.some(k => filters[k]) && <button className="link" onClick={() => set(NONE)}>Reset filters</button>}
    </div>
    <div className="charts">
      {pie("Companies and LLPs", tally(rows.filter(r => r.valid), "kind"), "kind")}
      {companies.length > 0 && pie("Listed and unlisted companies", tally(companies, "listed"), "listed")}
      {companies.length > 0 && <figure><figcaption>Companies by state (click a bar)</figcaption>
        <ResponsiveContainer height={Math.max(220, states.length * 32)}>
          <BarChart data={states} layout="vertical">
            <XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} /><Tooltip />
            <Bar dataKey="count" fill={COLORS[0]} cursor="pointer" onClick={(d: { name?: string }) => pick("state", String(d.name))} />
          </BarChart>
        </ResponsiveContainer>
      </figure>}
      {companies.length > 0 && <figure><figcaption>Incorporation year</figcaption>
        <ResponsiveContainer height={220}>
          <BarChart data={years}>
            <XAxis dataKey="name" /><YAxis allowDecimals={false} width={30} /><Tooltip />
            <Bar dataKey="count" fill={COLORS[1]} cursor="pointer" onClick={(d: { name?: string }) => pick("year", String(d.name))} />
          </BarChart>
        </ResponsiveContainer>
      </figure>}
    </div>
  </div>;
}
