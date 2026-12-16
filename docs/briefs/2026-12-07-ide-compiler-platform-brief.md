# ODYSSEY — GLOBAL PROFESSIONAL IDE, COMPILER AND EXECUTION PLATFORM
## Mandatory engineering requirement across all relevant studios

This is an additional platform-wide requirement for Odyssey.

I do not want a basic online code editor. I want a professional, production-quality coding environment with genuine language execution, compiler/runtime integration, debugging capabilities and a consistent developer experience.

The objective is to make Odyssey a world-class engineering education platform.

This requirement applies to:
- Programming Studio.
- DSA Studio.
- Low-Level Design Studio.
- Project Engineering Lab.
- Any other studio that requires executable code.

System Design should use appropriate code/configuration editors and execution or simulation tools where relevant, without forcing a general-purpose compiler into every exercise.

## 1. DEEP TECHNICAL RESEARCH IS MANDATORY

Before selecting or implementing the IDE and execution infrastructure, conduct deep technical research.

Do not rely on existing knowledge alone.

Research current official documentation, engineering repositories, implementation examples, technical benchmarks, browser compatibility, licensing and production deployment considerations.

Investigate:

### Code editor technologies
- Monaco Editor.
- CodeMirror 6.
- Other credible browser IDE/editor technologies.

Compare:
- Editing performance.
- Large-file performance.
- Syntax highlighting.
- Language services.
- IntelliSense and autocomplete.
- Diagnostics.
- Code folding.
- Formatting.
- Keyboard shortcuts.
- Accessibility.
- Extensibility.
- Bundle size.
- Mobile compatibility.
- Licensing and commercial-use requirements.

Select the most suitable architecture for Odyssey. Do not choose a technology merely because it is popular.

### Compiler and runtime technologies

Research practical browser-compatible compilation and execution for:

- Java.
- Python.
- C.
- C++.
- JavaScript.

Investigate:
- WebAssembly-based compilers.
- Browser-based language runtimes.
- WASM execution environments.
- Language Server Protocol support.
- Browser-compatible debuggers.
- Compiler diagnostics.
- Standard input/output handling.
- Package and dependency support.
- Runtime compatibility.
- Version management.
- Cold-start and download costs.

Also research future language extensibility for:
- TypeScript.
- Go.
- Rust.
- PHP.
- Kotlin.
- Swift.
- C#.
- Ruby.
- Dart.

Do not claim a language is supported merely because syntax highlighting exists. Distinguish editing, compilation, execution, debugging and testing capabilities.

### Official documentation and source repositories

Prefer:
- Official project documentation.
- Official compiler documentation.
- Official runtime documentation.
- GitHub repositories maintained by the original projects.
- Browser and WebAssembly specifications.
- Reputable engineering benchmarks and technical analyses.

Verify current versions, maintenance activity, licensing, browser compatibility and limitations.

Maintain a research record containing:
- Source URL.
- Technology.
- Version and date checked.
- Findings.
- Licensing.
- Advantages.
- Limitations.
- Security implications.
- Final recommendation.

Do not invent benchmarks, capabilities or compatibility claims.

## 2. ARCHITECTURE MUST RESPECT ODYSSEY'S EXISTING DECISIONS

Odyssey has an established permanent local-only architecture.

The platform must retain:
- No backend execution service.
- No server-side storage.
- No telemetry.
- No cloud synchronization.
- No external transmission of learner source code.
- Local progress and code storage according to existing privacy decisions.

Do not introduce a backend, remote code execution API, account service or cloud dependency to make the IDE easier to implement.

If an external runtime or execution service appears attractive, document it as an alternative but do not implement it without a new explicit owner decision.

Research whether each language can be compiled and executed locally in the browser using maintained technologies.

If a language cannot achieve the required experience under these constraints, explain the limitation honestly and recommend the strongest feasible alternative.

Do not pretend a simulated result is a real compilation result.

## 3. PROFESSIONAL IDE EXPERIENCE

Build a consistent, professional IDE experience across applicable studios.

Core editor capabilities:

- Professional syntax highlighting.
- Language-aware autocomplete.
- Intelligent indentation.
- Line numbers.
- Code folding.
- Bracket matching.
- Auto-closing brackets.
- Find and replace.
- Multi-cursor editing where supported.
- Code formatting.
- Adjustable font size.
- Multiple editor themes.
- Full-screen mode.
- Keyboard shortcuts.
- Minimap where useful.
- Error and warning markers.
- Inline diagnostics.
- Code navigation where supported.
- Save and restore code.
- Reset starter code.
- Copy and paste.
- Multiple tabs and files where the task requires them.
- Resizable editor panels.
- Responsive layouts.
- Accessible keyboard navigation.

The experience must feel like a genuine developer tool, not a decorative code box.

Preserve Odyssey's Slate + Violet design identity.

Avoid unnecessary visual clutter.

## 4. PROPER COMPILATION AND EXECUTION

Build a reusable execution architecture with language-specific adapters.

Every language must clearly distinguish:

1. Editor support.
2. Syntax and language-service support.
3. Compilation support.
4. Execution support.
5. Debugging support.
6. Test-case evaluation support.

Provide genuine capabilities wherever feasible.

For compiled languages, execute the actual compilation pipeline.

For interpreted languages, execute the actual interpreter/runtime.

Support:
- Run.
- Compile.
- Run with custom input.
- Standard input.
- Standard output.
- Standard error.
- Compilation diagnostics.
- Runtime errors.
- Execution status.
- Multiple test cases.
- Execution timeout.
- Cancellation.
- Reset.
- Submission and evaluation.
- Previous execution history.

Display actual compiler/runtime versions and relevant environment details.

Do not invent execution time or memory measurements when the browser runtime cannot reliably expose them.

Distinguish measured, estimated, unavailable and simulated metrics.

## 5. EXECUTION ISOLATION AND SECURITY

Never execute learner code directly on the application's main UI thread.

Investigate and implement appropriate isolation using browser workers and sandboxed WebAssembly runtimes.

Consider:
- CPU time limits.
- Memory limits where enforceable.
- Execution cancellation.
- Infinite-loop protection.
- Process and recursion limits where supported.
- Filesystem isolation.
- No access to Odyssey application secrets.
- No access to unrelated application data.
- Network disabled by default.
- Controlled standard input/output.
- Worker lifecycle management.
- Memory cleanup.
- Runtime cleanup.
- Dependency isolation.
- Malicious or resource-exhaustion code.

Document the actual security boundary of each runtime.

Do not claim browser workers alone provide a complete security sandbox.

Do not claim strict CPU, memory or filesystem restrictions unless the selected runtime genuinely enforces them.

Because execution occurs locally in the learner's browser, explain the remaining browser and device limitations honestly.

## 6. DEBUGGER AND EXECUTION INSPECTOR

Build a proper debugging experience where supported by the runtime.

Capabilities should include:
- Breakpoints.
- Step into.
- Step over.
- Step out.
- Continue.
- Pause.
- Reset.
- Variable inspection.
- Call stack inspection.
- Current execution position.
- Error location.
- Execution trace.

For environments where native debugging integration is unavailable, build an explicitly labelled educational execution tracer where feasible.

Never present a simplified educational tracer as a native debugger.

## 7. PROFESSIONAL EDITOR LAYOUT

Provide a configurable IDE layout with:

- File explorer.
- Editor workspace.
- Language/version selector.
- Run and compile controls.
- Input panel.
- Output console.
- Error and diagnostic panel.
- Test-case panel.
- Execution history.
- Debugger panel.
- Problem statement and hints panel.

Support adjustable panel sizes and a distraction-free mode.

The layout should adapt to different screen sizes without sacrificing core functionality.

## 8. SHARED IDE, DOMAIN-SPECIFIC EXPERIENCE

Do not build separate unrelated code editors in every studio.

Build a reusable IDE and execution foundation, while preserving domain-specific workflows.

Examples:

DSA Studio:
- Problem statement.
- Starter code.
- Custom test input.
- Test-case results.
- Algorithm execution trace.
- Data-structure visualization.
- Line-by-line explanation.

Programming Studio:
- Language roadmap.
- Multi-file coding.
- Compilation and execution.
- Debugging.
- Input/output.
- Language exercises and projects.

LLD Studio:
- Design diagram.
- Class and relationship editor.
- Code generated from the design where supported.
- Editable implementation.
- Compilation and testing.
- Design validation.

Project Engineering Lab:
- Multi-file project workspace.
- Project structure.
- Implementation.
- Testing and debugging.
- Project milestones.

Share editor infrastructure, language adapters, execution lifecycle, diagnostics and testing contracts where technically appropriate.

## 9. LANGUAGE SUPPORT MUST BE HONEST

Start with the five approved Programming Studio languages:

- Java.
- Python.
- C.
- C++.
- JavaScript.

Research and select appropriate compiler/runtime implementations for each.

For every language, record:

- Supported version.
- Editor capabilities.
- Compiler/interpreter.
- Compilation behavior.
- Runtime behavior.
- Debugging capabilities.
- Standard library support.
- Dependency support.
- Browser compatibility.
- Initial download size.
- Runtime startup cost.
- Known limitations.

Use lazy initialization and transparent download information.

Do not download every compiler/runtime on initial page load.

Give learners clear information about runtime initialization and offline limitations.

Design the language adapter architecture so future languages can be added without rebuilding the IDE.

## 10. CODE EXPLANATION INTEGRATION

The IDE must integrate with Odyssey's global educational explanation standard.

For every meaningful line of code, support explanations covering:

- What the line does.
- Why it is needed.
- How it changes execution or program state.
- Why this approach was chosen.
- Alternative approaches and their trade-offs.
- When the approach is useful in real engineering.

Where possible:
- Synchronize explanation with the current code line.
- Highlight the active execution line.
- Connect variables to the runtime state.
- Connect execution steps to visualizations.
- Let learners move between code, explanation and execution.

The explanations must correspond to actual executable code.

## 11. TESTING AND QUALITY GATES

Create automated tests for:

- Editor initialization.
- Language selection.
- Syntax highlighting.
- Editing and saving.
- Compilation.
- Successful execution.
- Compilation errors.
- Runtime errors.
- Standard input.
- Standard output.
- Standard error.
- Multiple test cases.
- Timeouts.
- Cancellation.
- Infinite loops.
- Worker termination.
- Memory cleanup.
- Runtime initialization failures.
- Network-disabled execution.
- Language switching.
- Execution history.
- Progress persistence.
- Responsive editor interactions.

Test each supported language using genuine compilation or interpretation.

Verify actual outputs against expected results.

Test large source files and repeated execution.

Document unsupported capabilities rather than hiding them.

## 12. IMPLEMENTATION ORDER

Add this as a global engineering workstream to the existing sequential studio queue.

Do not interrupt currently authorized DSA and SQL work.

Before broad final UI design, complete the following:

1. Deep technical research.
2. Technology and licensing comparison.
3. Architecture decision records.
4. Shared editor foundation.
5. Language adapter contracts.
6. Browser execution and isolation foundation.
7. Java, Python, C, C++ and JavaScript integrations.
8. Standard input/output and compiler diagnostics.
9. Test-case execution.
10. Debugging and tracing.
11. Studio-specific IDE integration.
12. Educational explanation synchronization.
13. Security and compatibility testing.
14. Performance optimization.
15. Final technical validation.

Integrate this foundation into Programming Studio first, then reuse it in DSA, LLD and Project Engineering Lab as appropriate.

Do not implement multiple competing editors or runtimes without a demonstrated technical reason.

## 13. FINAL ACCEPTANCE CRITERIA

The work is not complete merely because an editor is visible.

It must demonstrate:

- Professional editing experience.
- Genuine execution for every claimed supported language.
- Genuine compilation for compiled languages.
- Correct standard input/output.
- Accurate error reporting.
- Reliable test-case evaluation.
- Appropriate isolation and cancellation.
- No application UI freezing during execution.
- Honest runtime and security limitations.
- Reusable studio integration.
- Comprehensive automated tests.
- Documentation of every selected technology and its licensing.

Provide a language-by-language verification matrix.

Report each feature as:
- Implemented.
- Tested.
- Partially supported.
- Not supported.
- Requires human/device validation.

Do not mark unsupported functionality as complete.

## FINAL PRODUCT EXPECTATION

Odyssey should feel like a professional engineering learning environment with its own integrated developer workspace.

The learner should be able to learn a concept, write real code, compile it, execute it, inspect errors, debug it, understand every meaningful line, experiment with different approaches and build real projects without leaving Odyssey.

Make technical decisions based on deep research, correctness, security, maintainability, accessibility and long-term extensibility—not shortcuts or superficial UI.
