# 05 — Software Engineering Practice Specification (M09)

Phase 0.5 · Odyssey · 2026-12-03 · `[RECOMMENDED]` — new module

---

## 1. Why this is a module and not a sprinkling

Phase 0 put Git, testing, CI/CD, Docker, HTTP and secure coding inside M08 "CS Fundamentals",
alongside computer architecture and operating systems. That was wrong on three counts.

1. **They are a different discipline.** M08 teaches *how the machine works* — knowledge, mostly
   unobservable, honestly taught through models. M09 teaches *what an engineer does* — skills,
   fully observable, and only learnable by doing. Nothing about the pedagogy is shared.
2. **Distributed topics get taught by nobody.** "Testing is covered inside each module" reliably
   means testing is mentioned in each module and taught in none. There is no owner, no
   progression and no assessment.
3. **It is the largest gap in self-taught engineers**, and the most common reason a
   technically capable candidate fails. They can write a function and cannot resolve a merge
   conflict, read a stack trace, or explain what their CI pipeline does.

`[RECOMMENDED]` M09 is a first-class module. M08 is narrowed to theory (Document 02 §3).

---

## 2. Purpose and audience

| | |
|---|---|
| **Purpose** | Close the gap between understanding a concept and working as an engineer |
| **Audience** | P2 (career switcher) and P7 (CS student) critically; P1 after M01; P3 for specific gaps |
| **Outcomes** | Use Git confidently including conflicts and history repair · write tests that catch real defects · debug from a stack trace rather than by guessing · design and consume a REST API · reason about auth · containerise an application · build and read a CI pipeline · read logs and metrics · investigate an incident from symptom to cause · recognise and repay technical debt |

---

## 3. Curriculum, with the read/interact/execute/debug/build determination

The brief required a decision per topic on what the learner should actually *do*. Making this
call per topic is how `R6` (content cost) is controlled — interactivity is expensive and must
buy understanding.

**Legend:** 📖 read · 🖱 interact with a model · ▶ genuinely execute · 🐞 debug a real failure · 🔨 build

| Topic | Mode | Notes |
|---|---|---|
| **Version control** | | |
| What version control is, commits as snapshots | 📖 🖱 | Interactive commit-graph model earns its cost — the DAG is the whole mental model |
| Staging, committing, history | ▶ | Real repository operations `[OPEN]` `RQ-14` |
| Branching, merging | ▶ 🖱 | Graph visualisation alongside real commands |
| **Merge conflicts** | ▶ 🐞 | **Must be genuinely executed.** The single most valuable Git lesson, and the one every tutorial skips because it is awkward to stage. |
| Rebase vs merge | 🖱 ▶ | Visual first; the trade-off is the lesson |
| History repair (reset, revert, reflog) | ▶ 🐞 | Taught as recovery from a real mistake the learner just made |
| Pull requests, code review | 🔨 📖 | Review *someone else's* code — also serves X2 |
| **Testing** | | |
| Why tests, what they can and cannot prove | 📖 | |
| Unit tests | ▶ 🔨 | Learner writes them; tests run for real |
| **Writing a test that catches a real bug** | 🔨 🐞 | The lesson that converts testing from ritual to tool |
| Integration tests | ▶ 🔨 | |
| Mocking, stubs, fakes | ▶ 🔨 | Including *when not to mock* |
| End-to-end tests | 📖 🖱 | Honestly: expensive to run in-browser. Likely modelled. |
| Coverage and its limits | 🖱 📖 | Must teach that 100% coverage proves little |
| Test-driven development | ▶ 🔨 | Presented as one technique, not doctrine |
| **Debugging** | | |
| Reading a stack trace | 🖱 🐞 | Annotated real traces |
| Breakpoints, stepping, watches | ▶ 🐞 | **`[CORRECTED — G-2]` Taught from stack traces, logs and language-native debugging only. This topic no longer depends on M03 System B's tracing infrastructure.** Phase 0.5 originally specified reuse of System B; Document 10 schedules M09 tranche 1 at v0.6 and System B at v0.7, so the dependency was inverted — and System B is research-grade (`R1`), which makes depending on it unwise at any ordering. Debugging from a stack trace is the realistic skill in any case. If System B later exists and is solid, richer stepping may be added as an enhancement, not a prerequisite. |
| Bisecting a failure | ▶ 🐞 | Pairs with Git history |
| Logging for diagnosis | 🔨 ▶ | |
| Reproducing a defect | 🐞 | The skill that precedes all debugging |
| **HTTP and APIs** | | |
| HTTP anatomy: methods, status, headers | 🖱 ▶ | Real requests `[OPEN]` `RQ-14` |
| REST design, resources, idempotency | 📖 🔨 | |
| Designing a contract | 🔨 | Carries into M10 part 5 |
| Consuming an API, handling failure | ▶ 🔨 | Timeouts and retries belong here |
| Versioning and breaking changes | 📖 🖱 | |
| **Authentication & authorisation** | | |
| Identity vs permission | 📖 🖱 | The distinction most learners never get straight |
| Sessions, tokens, refresh | 🖱 ▶ | |
| Password storage, hashing | 🖱 ▶ | |
| Common auth failures | 🐞 | Broken access control, by inspection |
| **Build & dependencies** | | |
| Build systems, compile vs bundle | 📖 🖱 | |
| Package managers, lockfiles | ▶ 🖱 | |
| Transitive dependencies, conflicts | 🐞 🖱 | A real dependency conflict, resolved |
| Supply-chain basics | 📖 | |
| **Containers** | | |
| What a container is and is not | 📖 🖱 | Links to M08 virtualisation |
| Images, layers, builds | 🖱 | **`[CONSTRAINT]` cannot run real containers in a browser** — modelled, labelled |
| Containerising an app | 🔨 🖱 | Learner authors a real Dockerfile; build may be modelled |
| **CI/CD** | | |
| What a pipeline is | 📖 🖱 | |
| Authoring a pipeline | 🔨 | Real config, validated by schema |
| **Reading a red build** | 🐞 | Diagnose from log output — the practical skill |
| Deployment strategies | 📖 🖱 | Blue/green, canary, rollback: modelled |
| **Operations** | | |
| Logs, metrics, traces | 🖱 📖 | |
| Reading a dashboard | 🖱 | |
| Alerting and on-call reality | 📖 | |
| **Incident investigation** | 🐞 🖱 | Symptom → hypothesis → evidence → cause. Highest-value operations lesson. |
| Postmortems | 🔨 📖 | Blameless, written by the learner |
| **Secure coding** | | |
| Input validation, injection | 🐞 ▶ | **SQL injection demonstrated against the real M04 engine** — genuine reuse |
| Secrets handling | 🖱 🐞 | Find the leaked secret |
| Dependency vulnerabilities | 🖱 | |
| Least privilege | 📖 🖱 | |
| **Code quality** | | |
| Readability, naming, structure | 📖 🔨 | |
| Refactoring with tests as a safety net | ▶ 🔨 🐞 | Refactor without breaking — the point of the tests |
| Code smells | 🖱 🔨 | |
| Technical debt as a decision | 📖 🖱 | Debt as deliberate trade-off, not moral failing |

### Distribution

Roughly **55% requires genuine execution or debugging**, 25% interactive models, 20% reading.
That ratio is the module's whole justification — and also its cost and its risk.

---

## 4. Execution requirements `[OPEN]` `RQ-14`

M09 needs more real execution than any module except M10, and **how much is achievable
in-browser is genuinely unknown.** This is the module's gating question.

| Capability | Status |
|---|---|
| Real Git repository operations | `[OPEN]` — in-browser Git implementations exist; must be verified, not assumed |
| Test runner (interpreted languages) | Plausible via the M01/M02 execution path |
| Real HTTP request/response | `[OPEN]` — service workers may suffice for teaching-grade work |
| Real SQL for injection lessons | **Yes** — reuses M04's engine. Zero marginal cost. |
| Container build/run | **No.** Modelled and labelled. |
| Real CI pipeline execution | **No.** Config authored and schema-validated; execution modelled. |
| Real deployment | **No** without infrastructure |

`[CONSTRAINT]` Everything modelled is labelled modelled, with assumptions one action away. The
specific danger here is **`R20`: teaching habits that do not transfer.** A learner who "used
Git" in a simplified model and cannot operate real Git has been taught something false about
their own ability. Where the model diverges from the real tool, the divergence must be stated
explicitly in the lesson.

---

## 5. Relationship to other modules

| Module | Relationship |
|---|---|
| M01/M02 | Supplies the language M09 practises on |
| M03 | **`[CORRECTED — G-2]` No dependency.** Phase 0.5 originally claimed shared tracing infrastructure. That created a dependency inversion (M09 tranche 1 at v0.6, System B at v0.7) and tied M09 to a research-grade risk (`R1`). M09's debugging is now specified from stack traces and logs only. Any later reuse of System B is an optional enhancement. |
| M04 | **Supplies the real engine** for SQL-injection lessons — zero marginal cost |
| M05 | Refactoring and testability connect directly to SOLID |
| M06/M07 | Observability and failure handling connect to architecture |
| M08 | Containers ← virtualisation; HTTP ← networking; debugging ← memory model |
| **M10** | **M09 is M10's prerequisite.** Projects require Git, tests, APIs, containers from milestone one. |

---

## 6. Risks

| ID | Risk | Mitigation | Residual |
|---|---|---|---|
| `R19` | **Fastest-ageing content in the product.** Tooling, CI syntax and container practice move constantly. | Version-pin every example; annual review cadence; teach concepts tool-agnostically and name the tool as an instance | **High** — unavoidable; the cost is permanent |
| `R20` | Simulated environments teach non-transferring habits | Label every model; state divergence from the real tool explicitly; prefer real execution wherever achievable | Medium |
| `R14` | Incorrect explanations in a security-adjacent module could teach genuinely unsafe practice | Educational review (Doc 07) mandatory for all secure-coding content | Medium |
| `R6` | Content volume — ~45 topics, >half needing execution | Ship in three tranches (§7); reuse M03 and M04 infrastructure | High |

---

## 7. Scope commitment

| Item | Status |
|---|---|
| M09 in the product vision | `[RECOMMENDED]` — owner decision `OD-01` |
| M09 in committed delivery scope | **Not committed.** v0.6, gated on `RQ-14`. |
| Tranche 1 if accepted | **Git (including real conflicts) · testing · debugging** — highest value, most verifiable, least infrastructure |
| Tranche 2 | HTTP/APIs · auth · secure coding *(reuses M04's engine)* |
| Tranche 3 | Build/dependencies · containers · CI/CD · operations · incidents — most infrastructure-dependent and fastest-ageing |

**Tranche 1 is deliberately the part needing least infrastructure and offering most verifiable
value.** If `RQ-14` shows in-browser Git is impractical, tranche 1 shrinks to testing and
debugging and M09 still justifies itself — the module does not collapse on one unknown.
