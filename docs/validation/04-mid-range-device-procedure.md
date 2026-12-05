# `Q-G6` — mid-range device validation: the procedure, and the device it needs

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **NOT VERIFIED, and staying that way until a real device runs this.** No measurement in this document has been taken |
| **Criterion** | `Q-G6` — *"`time-to-first-content` and `time-to-engine-ready` measured **separately**, on real mid-range hardware"* |
| **What is already done** | The two numbers are measured separately on a developer laptop: **148 ms** and **1,907 ms** cold on LAN. See `01-sql-studio-technical-validation.md` §1 |
| **What is explicitly refused** | **4× CPU throttling is not offered as a substitute.** It moved engine start by 5% while moving first content by 4×, which is consistent with the throttle never reaching the Web Worker PGlite runs in. A proxy that probably missed its target is worse than no proxy |

---

## 1. The device required

`Q-G6` says "real mid-range hardware" and does not define it. This is the definition proposed, so
the measurement is repeatable and arguable rather than vague:

| | Requirement | Why this line |
|---|---|---|
| **Class** | A phone that cost roughly **₹12,000–20,000 / $150–250** new, **2–4 years old** | This is persona **P1**'s hardware. Doc 08 §7 names low-end hardware as first-class, and `R24` is about exactly this |
| **RAM** | **4 GB**, not 8 | PGlite instantiates a WASM heap and seeds 27,222 rows. 4 GB with a browser already open is where this gets interesting |
| **SoC** | Snapdragon 6-series / Dimensity 700-class or older | Single-thread performance is what WASM instantiation and `initdb` depend on |
| **Browser** | **Chrome for Android**, current stable | It is what the persona has, and it is the only Android browser that supports remote inspection, which §4 needs |
| **OS** | Android 12 or later | Below that, WASM and OPFS behaviour diverge enough to need its own entry |
| **Also acceptable** | A ~2018 low-end **laptop** — dual-core, 4 GB, integrated graphics | If no phone is available, this measures the same thing for a different persona and must be labelled as such |
| **Not acceptable** | A flagship phone, a tablet, any emulator, any CPU-throttled desktop | A flagship measures the wrong hardware; an emulator measures the host |

**Known constraint on this project:** no Android emulator may be started on the owner's machine,
and that rule is correct here for an independent reason — an emulator would measure the laptop.

## 2. What must be recorded, before any number is taken

A measurement without these is not reportable:

| Field | Example |
|---|---|
| Device model and marketing name | `Redmi Note 10 (sunny)` |
| SoC, core count, RAM | `Snapdragon 678, 8 cores, 4 GB` |
| Android version and build | `Android 13, TKQ1.220829.002` |
| Browser and exact version | `Chrome 141.0.7390.54` |
| Network | `Wi-Fi 2.4 GHz, 18 Mbps down measured by fast.com, RTT 24 ms` — or `4G, carrier, 3 bars` |
| Battery and thermal state | `87%, not charging, device cool` — a throttling phone measures throttling |
| Other tabs or apps open | `none` |
| Server reached | `http://192.168.1.x:4173`, production build, serving over LAN |
| Date and time | Local, with timezone |

## 3. Serving the build to the device

```bash
cd E:/odyssey/apps/web
npx vite build
npx vite preview --port 4173 --strictPort --host     # --host is what exposes it on the LAN
```

Then on the laptop, `ipconfig`, take the LAN address, and open `http://<address>:4173/` on the
phone. Both devices must be on the same network, and Windows Firewall must allow Node on the
private network — if the page does not load, that is almost always why.

`[CONSTRAINT]` **Serve the production build, never `npm run dev`.** Dev-server numbers measure
Vite, not Odyssey.

## 4. The nine measurements

Chrome for Android, remote-inspected from the laptop at `chrome://inspect` over USB with USB
debugging on. Every number comes from the device's own `performance` timeline or from the
on-screen state, never from the laptop's clock.

**Clear site data between runs** — Settings → Site settings → Data stored — and do each of the
first five **three times**, reporting all three. One number from one run on a phone is noise.

| # | Measurement | Exactly how | Pass condition |
|---|---|---|---|
| **1** | **First page load** | Open `/#/sql/sql-02-where` on a cleared profile. `performance.getEntriesByName('first-contentful-paint')[0].startTime`, and separately when `.lesson__title` becomes visible | The lesson is **readable**. `Q-G6` cares that this is reported apart from the engine, not that it hits a number |
| **2** | **Lesson navigation** | Curriculum → another lesson. Time from tap to the new `.lesson__title` painting | No visible stall. The engine must not be touched — confirm nothing downloads |
| **3** | **PGlite download** | Accept the opt-in. Time from tap to the last `progress` message. Record **bytes reported** and whether a percentage was shown | The panel never claims readiness while downloading. On a content-encoded response **no percentage** is shown — that is correct, not a bug |
| **4** | **Engine initialisation** | From the last byte to `.schema__counted` appearing. This is WASM compile + `initdb` + schema + seeding 22,685 + 4,537 rows | It completes. **This is the number most likely to be bad on 4 GB, and the one worth knowing** |
| **5** | **First query execution** | `select count(*) from employees`, tap Run, to `.results__count` | Returns `1 row`, and the envelope shows the real PostgreSQL version |
| **6** | **Repeated execution** | The same query five more times, then `select name, salary from employees where salary > 90000 order by salary desc limit 50` | Later runs are not slower than the first. A rising curve means a leak |
| **7** | **Memory** | `performance.memory.usedJSHeapSize` after load, after engine ready, and after ten queries. Also whether Chrome ever discards the tab | **No reload of the tab.** A discarded tab on 4 GB is the headline finding if it happens |
| **8** | **UI responsiveness** | While a query runs, scroll the lesson and tap a tab. Record whether either blocks | **Must not block.** The engine is in a Worker precisely so this holds; if it blocks on a real device, that design claim is wrong |
| **9** | **Worker lifecycle** | Background the browser for 2 minutes, return, run a query. Then cancel a download mid-way and retry | The engine survives backgrounding or **says** it does not. Cancel-and-retry re-downloads in full — known, `01-…-technical-validation.md` §5 |

## 5. Reporting

One table of the §2 fields, one table of the §4 results with all three repetitions, and a verdict
per row. Written into `docs/validation/` as `05-mid-range-device-results.md`.

`Q-G6` moves to **PASS** when rows 1 and 4 are reported separately with real device numbers and
no row is a failure. A row that fails is a **finding about the product**, not about the procedure,
and is recorded as such.

`[CONSTRAINT]` **Nothing in this file may be filled in from a desktop run, a throttled run or an
estimate.** If no device appears, `Q-G6` stays NOT VERIFIED, which is a true statement and
therefore an acceptable one.
