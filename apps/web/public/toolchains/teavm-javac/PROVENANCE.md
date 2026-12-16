# TeaVM javac (in-browser Java compiler) — provenance

Downloaded 2026-12-08T11:21:33Z by builder A for Odyssey's "Java (TeaVM subset)" runner, with the
owner's approval (relayed by d-user-b1, the owner's lead, 2026-12-08). Self-hosted: Odyssey serves
these files itself and does not load anything from teavm.org at run time.

Source: https://teavm.org/playground/4/ (the TeaVM javac playground, version directory 4).
Project: https://github.com/konsoletyper/teavm-javac (head commit b89345ad7448692ca06fc5e77dfef96eccdbea88, 2026-11-22).

| File | Bytes | SHA-256 | URL |
|---|---|---|---|
| compiler.wasm | 4858640 | f266a67498ca3ac190be2c447e509ca132494feac5061c4c7e8ddc8fc12c6cbd | https://teavm.org/playground/4/compiler.wasm |
| compiler.wasm-runtime.js | 17549 | 82975b5e1ee8b97e563974b7906578892a12b1d6c9d7666b93e808884c7ecf91 | https://teavm.org/playground/4/compiler.wasm-runtime.js |
| compile-classlib-teavm.bin | 211542 | b97852e0294463ad1ab4854391b92d74bed421e8af34e024c9ee803d385a73c9 | https://teavm.org/playground/4/compile-classlib-teavm.bin |
| runtime-classlib-teavm.bin | 2440417 | 9527cbab986c4f87cd64eb9eeaa73b44aa035484548103a4df18cea172e8138b | https://teavm.org/playground/4/runtime-classlib-teavm.bin |

## Licence (as stated by the project; please read)

The project's README (section "License") states: "This project is licensed under the Apache License
2.0", with a NOTICE that it uses OpenJDK components licensed under GPL v2 with the Classpath Exception
(https://openjdk.org/legal/gplv2+ce.html). **The teavm-javac repository has no LICENSE file**; the
README statement is the only licence text found (checked 2026-12-08). TeaVM itself
(https://github.com/konsoletyper/teavm) is Apache-2.0 with a LICENSE file.

The playground's own page files (worker.js, frame.*) were downloaded for reference only and are kept
outside the app, in E:\odyssey-status\teavm-original-download, with the same checksums recorded there.
