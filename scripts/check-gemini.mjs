const key = process.env.GEMINI_API_KEY;
if (!key) { console.log("GEMINI_API_KEY is empty. Put it in .env.local"); process.exit(1); }
for (const model of [process.env.GEMINI_MODEL || "gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
  const start = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", signal: AbortSignal.timeout(40_000),
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: "Say OK" }] }] }),
    });
    const data = await res.json();
    console.log(model, res.status, data.error?.message ?? "works", `${(Date.now() - start) / 1000}s`);
  } catch (e) {
    console.log(model, "failed:", e.name, e.cause?.code ?? e.message);
  }
}
