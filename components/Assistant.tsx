"use client";
import { useEffect, useRef, useState } from "react";
import type { Result } from "../lib/validate";

const PROMPTS = ["How do I read a CIN?", "Explain my numbers", "Write a report on my numbers", "How do I fix the wrong ones?"];
type Message = { role: "user" | "model"; text: string };

export default function Assistant({ rows }: { rows: Result[] }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState("");
  const [question, setQuestion] = useState("");
  const [log, setLog] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState(-1);
  const end = useRef<HTMLDivElement>(null);
  const values = [...new Set(rows.map(r => r.value.slice(0, 60)))];

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log, busy]);
  useEffect(() => { if (printing >= 0) { print(); setPrinting(-1); } }, [printing]);

  async function ask(q: string) {
    if (busy || q.trim().length < 3) return;
    setBusy(true); setMessage("");
    const numbers = values.includes(pick) ? [pick] : values.slice(0, 20);
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numbers, question: q, history: log.slice(-6).map(m => ({ ...m, text: m.text.slice(0, 4000) })) }) });
      const data = await res.json();
      if (!res.ok) setMessage(data.error);
      else { setLog([...log, { role: "user", text: q }, { role: "model", text: data.answer }]); setQuestion(""); }
    } catch { setMessage("Could not reach the assistant."); }
    setBusy(false);
  }
  const report = (text: string) => `${text}\n\nNumbers: ${values.slice(0, 20).join(", ") || "none"}\nWritten by AI. Verify on the MCA portal.`;
  const copy = (text: string) => navigator.clipboard.writeText(report(text)).then(() => setMessage("Copied"), () => setMessage("Could not copy"));
  const share = (text: string) => navigator.share ? navigator.share({ title: "CIN report", text: report(text) }).catch(() => {}) : copy(text);
  function download(text: string) {
    const url = URL.createObjectURL(new Blob([report(text)], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "cin-report.txt" }).click();
    URL.revokeObjectURL(url);
  }

  if (!open) return <button className="tab" onClick={() => setOpen(true)}>Ask AI</button>;
  return <aside className="chat" aria-label="AI assistant" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
    <div className="chat-head"><strong>AI assistant</strong>
      <span>{log.length > 0 && <button className="link" onClick={() => setLog([])}>New chat</button>}
        <button className="link" aria-label="Close assistant" onClick={() => setOpen(false)}>✕</button></span></div>
    {values.length > 0 && <select aria-label="Numbers to ask about" value={pick} onChange={e => setPick(e.target.value)}>
      <option value="">{values.length > 20 ? "First 20 numbers" : "All checked numbers"}</option>
      {values.slice(0, 500).map(v => <option key={v}>{v}</option>)}
    </select>}
    <div className="log" aria-live="polite">
      {log.length === 0 && PROMPTS.map(q => <button key={q} className="link" onClick={() => ask(q)}>{q}</button>)}
      {log.map((m, i) => <div key={i}>
        <p className={`msg ${m.role}${printing === i ? " printing" : ""}`}>{m.text}</p>
        {m.role === "model" && <div className="actions">
          <button className="link" onClick={() => copy(m.text)}>Copy</button>
          <button className="link" onClick={() => share(m.text)}>Share</button>
          <button className="link" onClick={() => download(m.text)}>Download</button>
          <button className="link" onClick={() => setPrinting(i)}>PDF</button>
        </div>}
      </div>)}
      {busy && <p className="msg">Thinking…</p>}
      <div ref={end} />
    </div>
    {message && <p role="status" className="error">{message}</p>}
    <div className="actions">
      <input autoFocus aria-label="Your question" placeholder="Ask about CINs or LLPINs" maxLength={500} value={question}
        onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === "Enter") ask(question); }} />
      <button className="go" disabled={busy || question.trim().length < 3} onClick={() => ask(question)}>Ask</button>
    </div>
    <small>Sent to Google Gemini. No confidential details.</small>
  </aside>;
}
