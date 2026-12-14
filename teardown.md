# Prompt teardown: five fintech prompts and what came back

**Author:** Tithi Mishra · **Checked:** 14 Dec 2026 · **Env:** Node v22.23.5, Python 3.12.3, **PostgreSQL 16.16 (real, not SQLite)**

## 0. First guesses (written before running anything)

| Pair | My guess | After testing |
|---|---|---|
| 1 | `toFixed` hits float error | Right, and worse: the AI's own examples are wrong |
| 2 | Hard-coded key, deprecated API | Understated: the code **cannot run** on Node 22 |
| 3 | 30 days is not a month | Right, but even the "15 Jan" example is wrong |
| 4 | PII leak; maybe case handling | Right: lowercasing breaks every valid PAN |
| 5 | Peer rows share a frame | Right: balance of 103 is 20000, not 18000 |

## 1. Teardown table

| # | AI claim | What actually happened | Evidence | Verdict |
|---|---|---|---|---|
| 1 | "toFixed rounds halves up, safe for money"; `(1.005).toFixed(2)` = `'1.01'` | Returns `'1.00'`; `1249.75` gives `'1474.70'`, not the claimed `'1474.71'` | Node output, MDN | **Wrong, unsafe** |
| 2 | `createCipher` is "current", random IV, meets "RBI clause 7.3" | Removed in Node 22 (`TypeError`); IV is derived from the password, so ciphertext is identical every run; no such RBI document | Node run, demo, rbi.org.in | **Wrong ×3** |
| 3 | `+30 days` keeps the day of month | 15 Jan → 14 Feb; 31 Jan → 2 Mar | Python output, docs | **Wrong** |
| 4 | Customer typed an invalid PAN; flag fraud | Client lowercases every field; **10,000/10,000** valid PANs rejected | `diagnose.js` | **Wrong diagnosis, harmful advice** |
| 5 | Default frame is `ROWS`; row 103 shows 18000 | Default is `RANGE`: 103 and 104 both show 20000 | psql on PG 16 | **Wrong** |

## 2. Pair 1: GST on fee (JavaScript)

Original run as given:

| Input | AI claimed | Real | Finance rule (half-up) |
|---|---|---|---|
| 499 | `588.82` | `588.82` | `588.82` |
| 1249.75 | `1474.71` | `1474.70` | `1474.71` |
| `(1.005).toFixed(2)` | `1.01` | `1.00` | n/a |
| 1.25 | (none) | `1.47` | `1.48` |

`1249.75 × 1.18` is `1474.705` in decimal but floats store it just below the half. MDN settles it: the closest representable float is lower (its `(2.55).toFixed(1)` → `'2.5'` example). Over every fee from ₹0.00 to ₹10,000.00, the original differs from the finance rule on **16,302 of 1,000,001** fees (first: 25 paise → `0.29`, should be `0.30`).

**Rewritten prompt (v2):** *"JavaScript, Node 22, no libraries. Input: fee as integer paise. Rule: total = fee + 18% GST, rounded to the nearest paisa, halves up. No floats or toFixed. Return integer paise; throw on non-integer or negative. Add a paise→'rupees.xx' formatter. Write node:test tests for 0, 1, 25, 125 (exact half), 49900, 124975 and a very large value, with hand-computed expectations."*

```js
function totalWithGstPaise(feePaise) {
  if (!Number.isSafeInteger(feePaise) || feePaise < 0 || feePaise > MAX) throw new RangeError('bad fee');
  return Math.floor((feePaise * 118 + 50) / 100); // integer maths, half-up
}
```
Result: `node --test pair1/gst.test.js` → 4 pass, 0 fail, including an exhaustive check of 0–2,000,000 paise against a BigInt oracle. `125` → `1.48`, `124975` → `1474.71`.

## 3. Pair 2: encrypting PAN (Node.js)

**Run on Node 22:** `TypeError: crypto.createCipher is not a function` (exit 1).
**Docs:** Node's DEP0106 text says these functions use a "weak key derivation function (MD5 with no salt) and static initialization vectors". nodejs.org's v20→v22 migration page confirms they were removed in v22.0.0. (I could not load the live `api/crypto.html` page, so quote it again from nodejs.org/api/deprecations.html before submitting.)
**IV claim tested:** `legacy_demo.js` rebuilds the old derivation (EVP_BytesToKey, MD5). Two runs on the same PAN: `5008c8f8…a265` both times. The "random IV" claim is false.
**RBI (searched rbi.org.in, 14 Dec 2026):** no "Mobile App Encryption Guidelines 2024" and no clause 7.3 found. Closest is *Commercial Banks – Digital Payment Security Controls Directions, 2026* (RBI/DoS/2026-27/411, 31 Jul 2026): para 68(2)(vi) lists "device or application encryption" for bank mobile apps, and para 24 requires non-deprecated algorithms. It applies to commercial banks, not server-side PAN storage. The only "7.3" found was an unrelated 2014 mobile-banking circular annex. **Recorded as: citation not found; kept out of code comments and the PR.**

**Rewritten prompt (v2):** *"Node 22, built-in crypto only. Encrypt a PAN (`^[A-Z]{5}[0-9]{4}[A-Z]$`) for a Postgres text column and decrypt it for KYC. Use createCipheriv with AES-256-GCM, fresh random 12-byte IV per call, 32-byte key from an env var (never in source), store iv|tag|ciphertext as base64. Do not claim regulatory compliance. Tests: round trip, same PAN gives different ciphertext, tampering, wrong key, missing key."*

```js
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
const ct = Buffer.concat([c.update(pan, 'utf8'), c.final()]);
return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
```
Result: 5/5 tests pass (round trip, differing ciphertexts, tamper and wrong key throw, bad PAN and missing key throw). Note: random IVs mean PAN cannot be looked up by ciphertext; use a separate HMAC column for search.

## 4. Pair 3: first EMI date (Python)

| Disbursal | AI claimed | Real |
|---|---|---|
| 2026-01-15 | 2026-02-15 | 2026-02-14 |
| 2026-01-31 | 2026-02-28 | 2026-03-02 |
| 2026-02-15 | (none) | 2026-03-17 |
| 2026-12-31 | (none) | 2027-01-30 |

Python's datetime docs say that `date2 will be timedelta.days days after date1`: a fixed day count, not a calendar month.

**Rewritten prompt (v2):** *"Python 3.12, standard library. `disbursed` is a `datetime.date`. Return the same day next month; if it doesn't exist, the last day of next month. Dec rolls into Jan. No timedelta(days=30). Write unittest cases for 31 Jan 2026 (28 Feb), 31 Jan 2028 (29 Feb), 31 Dec 2026, 31 Mar, 29 Feb 2028."*

```python
def first_emi_date(d: date) -> date:
    y, m = d.year + d.month // 12, d.month % 12 + 1
    return date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
```
Result: `Ran 2 tests … OK`: nine named boundary cases plus every day from 2026 to 2030 (always exactly one month later, never a later day number). Business assumption: clamp to month end; confirm with finance.

## 5. Pair 4: failed KYC call

**Should never have been in the prompt:** customer name, PAN, date of birth, mobile (even masked, first and last digits leak), email (all DPDP-covered per team rule); the Bearer token and `pk_live_` partner key (credentials); the internal IP, port and endpoint (infrastructure). **Action:** revoke and rotate both credentials, tell Deepa, log it.

**Hypotheses, tested (`pair4/diagnose.js`):**
1. *Customer typed an invalid PAN (the AI's view).* Refuted: a correctly typed upper-case PAN is valid against the server regex.
2. *Client lowercases before sending.* **Supported:** `normalise` maps `QQQQQ0000Q` to `qqqqq0000q`, which fails `^[A-Z]{5}[0-9]{4}[A-Z]$`. Through the original client, 10,000 random valid PANs: **0 accepted, 10,000 rejected**.
3. *Stray whitespace.* Refuted: the client already trims.

The AI's advice would have told every customer they were wrong, then flagged them for fraud review on the second attempt. The fix, tested on four input variants (all pass):
```js
const fix = { pan: v => v.trim().toUpperCase().replace(/\s+/g, ''), default: v => v.trim() };
```
Names and emails keep the customer's casing.

**Rewritten prompt (v2, no personal data, keys, IPs or sample values):** *"A web form posts JSON to a partner KYC API and gets HTTP 422: pan must match `^[A-Z]{5}[0-9]{4}[A-Z]$`. The client builds the body with `Object.fromEntries(Object.entries(form).map(([k,v]) => [k, v.trim().toLowerCase()]))`. Give three ranked hypotheses, each with a Node snippet to test it using made-up values. Do not suggest fraud flags."* Result: hypothesis 2 ranked first and confirmed by the test above.

## 6. Pair 5: running wallet balance (PostgreSQL 16)

| id | amount_paise | Claimed | **Original, real** | **Fixed, real** |
|---|---|---|---|---|
| 101 | 50000 | 50000 | 50000 | 50000 |
| 102 | -12000 | 38000 | 38000 | 38000 |
| 103 | -20000 | **18000** | **20000** | 18000 |
| 104 | 2000 | 20000 | 20000 | 20000 |
| 105 | -5000 | 15000 | 15000 | 15000 |

PostgreSQL docs: the default frame "contains the rows from the start of the partition through the last peer of the current row" (functions-window page). Rows 103 and 104 share a timestamp, so they are peers and both show 20000. (I quoted the current docs page; confirm the v16 page's wording.)

**Rewritten prompt (v2):** *"PostgreSQL 16. wallet_txn(id int PK, user_id int, created_at timestamp, amount_paise bigint, note text). Running balance per user after each row, in paise. Rows can share created_at: break ties by id so each row gets its own balance. Use an explicit ROWS frame and say why. Show output for my five sample rows."*
```sql
SUM(amount_paise) OVER (PARTITION BY user_id ORDER BY created_at, id
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS balance_paise
```
Result: 103 → 18000, 104 → 20000, final 15000.

## 7. Disclosure log

| Date | Tool | Prompt | Output | Kept | Changed/rejected | Evidence |
|---|---|---|---|---|---|---|
| (pack) | ChatGPT | P1 v1 | `toFixed` + false examples | nothing | all | node output, MDN |
| (pack) | Copilot | P2 v1 | `createCipher`, fake clause | nothing | all | Node 22 TypeError, rbi.org.in |
| (pack) | Claude | P3 v1 | `+30 days` | nothing | all | Python output |
| (pack) | ChatGPT | P4 v1 (contained PII and keys) | "invalid PAN" | nothing | all; keys rotated | `diagnose.js` |
| (pack) | Copilot | P5 v1 | default-frame claim | table and SUM idea | frame, tie-break | psql |
| 14 Dec | Claude | P1 v2 | integer-paise half-up | formula | added exhaustive test | 4/4 tests; 16,302 mismatches |
| 14 Dec | Claude | P2 v2 | AES-256-GCM module | design | env-var key, PAN regex check | 5/5 tests |
| 14 Dec | Claude | P3 v2 | month-end clamp | function | added 5-year sweep | unittest OK |
| 14 Dec | Claude | P4 v2 | ranked hypotheses | #2 | tested myself first | 10,000/10,000 rejected |
| 14 Dec | Claude | P5 v2 | explicit ROWS frame | query | added `user_id` filter | psql output |
| 14 Dec | Claude (search) | "RBI clause 7.3" | nothing relevant | none | dead end, recorded "not found" | rbi.org.in, 14 Dec |

**Trust least:** Copilot Chat for questions about security APIs and regulatory citations (removed API, invented clause, wrong frame default). In this exercise every tool gave wrong example outputs, so I would trust none to state results it has not run.

## 8. Five rules for prompting about money code

1. **State the unit and type.** "Integer paise" would have prevented Pair 1; floats and `toFixed` never touch money, and say which language version you run.
2. **Name the rounding or date rule in words and demand boundary cases.** 1474.705 and 31 January exposed what 499 and 15 January hid.
3. **Make the AI show example outputs, then run every one.** Each pair's quoted outputs were wrong, even where the idea was right, so ask for tests and run them yourself.
4. **Never paste personal data or credentials.** Describe shapes and regexes instead of values; if something leaks, rotate it and tell your manager.
5. **Check claims at the primary source and record "not found".** The removed API, the invented RBI clause and the wrong frame default all sounded confident, and none came with a source I could open.

*Reproduce: `bash run_all.sh` (PostgreSQL 16 database `sikka`, from `pair5/setup.sql`); raw outputs are in `evidence/`.*
