"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { inputSchema } from "../lib/validate";

const KEY = "cin-lists";
const schema = z.array(z.object({ id: z.number(), name: z.string().max(60), text: inputSchema })).max(20);
type Saved = z.infer<typeof schema>;

export default function SavedLists({ text, load }: { text: string; load: (text: string) => void }) {
  const [lists, setLists] = useState<Saved>([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const p = schema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
      if (p.success) setLists(p.data);
    } catch { /* storage blocked or damaged: start empty */ }
  }, []);

  function store(next: Saved) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setLists(next);
      setMessage("");
      return true;
    } catch {
      setMessage("This browser could not save the list.");
      return false;
    }
  }
  function save() {
    const next = [{ id: Date.now(), name: name.trim(), text }, ...lists];
    if (!schema.safeParse(next).success) return setMessage("You can keep up to 20 lists of 5,000 lines each.");
    if (store(next)) setName("");
  }

  return <details className="saved">
    <summary>Saved lists ({lists.length})</summary>
    <div className="actions">
      <input aria-label="List name" placeholder="Name this list" maxLength={60} value={name} onChange={e => setName(e.target.value)} />
      <button className="go" disabled={!name.trim() || !text.trim()} onClick={save}>Save current list</button>
    </div>
    {lists.map(l => <div className="actions" key={l.id}>
      <span>{l.name}</span>
      <button className="link" onClick={() => load(l.text)}>Open</button>
      <button className="link" onClick={() => store(lists.filter(x => x.id !== l.id))}>Delete</button>
    </div>)}
    <small>Saved only in this browser. Avoid saving on a shared computer.</small>
    {message && <p role="alert" className="error">{message}</p>}
  </details>;
}
