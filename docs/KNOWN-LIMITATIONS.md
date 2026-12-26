# What Odyssey does not do, or has not checked

Updated 2026-12-26. The README points here. It is meant to be read before trusting anything else.

## Not reviewed by people

| | |
|---|---|
| **No teacher has reviewed the lessons, problems or solutions** | Solutions are checked by running them. That finds wrong answers, not poor explanations |
| **No outside security review** | Only the author and the tools used to build it have looked |
| **No lawyer has read the terms, the privacy page or the licence** | They are written in good faith and in plain words |
| **No screen-reader user has tried it** | Automatic accessibility checks pass; that is not the same thing |

## Not tested

| | |
|---|---|
| **Firefox and Safari** | The browser suite runs Chromium only, at phone, tablet and laptop sizes |
| **Real, older phones** | Phone sizes are tested on a laptop. The compilers are large downloads and may be slow |

## Not built, or limited

| | |
|---|---|
| **45 of the 1,594 DSA rows are not ready to practise** | 40 of them are headings or lessons. Each page says so |
| **Without a server, work does not follow you** | On a site built without `VITE_API_BASE`, code, notes and progress are in one browser on one device. Clearing the browser's data deletes them; export is the only backup |
| **With a server, one text edited on two devices at once does not merge** | Ticks, tries, notes and submissions from both are kept. For one draft, one copy wins and the other is among the earlier copies the administrator can see. Some lesson pages show a newer copy from another device only after a reload |
| **The saving server is one small machine** | If it stops, the site works and saves later, but a new browser cannot load earlier work until it is back. The database is copied once a night, so a lost disk can lose a day |
| **No button to delete an account** | Write to the address on the Terms and privacy page |
| **The account list from Firebase shows only on the owner's computer** | It needs a private key that must not be on a public server. With a server, the admin page on the site shows the people who have saved work |
| **System design figures come from a model** | It is a queueing model with stated assumptions, not a running system. The page marks every such figure |
| **Simulations have edges** | C++ low-level designs cannot be simulated, very long runs are cut short, and 54 SQL queries show one part as a whole |
| **English only** | |
| **The problems are not secret** | Signing in opens the site, but the problems are ordinary files: they could be read by anybody who downloads them |
