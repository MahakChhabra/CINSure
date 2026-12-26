# CIN and LLPIN Checker

A web app for CAs, lawyers and business owners to check Indian company identifiers in bulk. Paste CINs, LLPINs or FCRNs, one per line, and see which are correctly formed, what each one says and exactly which characters are wrong.

**Live site:** [https://cinsure-eta.vercel.app/]

## Features

- Bulk check of up to 5,000 lines, by pasting or attaching a `.csv` or `.txt` file
- Valid or invalid, with the wrong characters highlighted and the reason given
- Company, LLP or foreign company
- Listed or unlisted, state, year of incorporation, company type, industry code and registration number (CINs only)
- Suggested fixes for O/0 and I/1 mix-ups, and duplicate flags
- Charts and filters by kind, listing, state and year
- Side-by-side comparison of up to four numbers
- Lists saved in your browser
- CSV export and copying of wrong numbers
- AI assistant (Google Gemini) in a sidebar, with copy, share, download and PDF options

## CIN format

A CIN has 21 characters. Example: `L17110MH1973PLC019786`

| Characters | Example | Meaning |
|---|---|---|
| 1 | `L` | Listed (`L`) or unlisted (`U`) |
| 2 to 6 | `17110` | Industry code |
| 7 to 8 | `MH` | State |
| 9 to 12 | `1973` | Year of incorporation |
| 13 to 15 | `PLC` | Company type |
| 16 to 21 | `019786` | Registration number |

An LLPIN looks like `AAA-1234`. An FCRN (foreign company) looks like `F12345`. Neither encodes state, year or listing.

## Tech stack

Next.js (App Router), React, TypeScript, Zod, Recharts and the Google Gemini API. No database.

## Run locally

Needs Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev                  # http://localhost:3000
```

| Variable | Needed for | Value |
|---|---|---|
| `GEMINI_API_KEY` | AI assistant only | Key from Google AI Studio |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.8-flash` |

Other commands:

```bash
npm test                                             # validator tests
npm run build                                        # production build
node --env-file=.env.local scripts/check-gemini.mjs  # test the Gemini key
```

## Project structure

```
app/          page, layout, styles and the assistant API route
components/   charts, compare, saved lists and assistant
lib/          validation rules
test/         validator tests
scripts/      Gemini key check
```

## Privacy and security

- Checking, charts, comparison and saved lists run in the browser.
- The AI assistant sends your question, recent chat messages and up to 20 numbers, with their decoded details, to Google Gemini. Do not include confidential information.
- The API key stays on the server. The assistant route validates input and has a basic per-instance rate limit.

## Limitations

- A valid result means the **format** is correct, not that the company exists. Confirm on the MCA portal.
- Company names, turnover and status are not available, as they are not part of the number.
- State and company type codes are maintained in `lib/validate.ts` and may need updating.
- AI answers can be wrong.