# ODYSSEY — SYSTEM DESIGN STUDIO: COMPLETE CURRICULUM, PROBLEM BANK, INTERACTIVE ARCHITECTURE DESIGN AND SIMULATION

You are working on Odyssey, a proprietary engineering education platform.

I am providing the file:

`TakeUForward_System_Design_Practice_Checklist(1).pdf`

This PDF is the initial source of truth for the System Design Studio's problem catalogue. Read and inspect the entire document, including its tables and page images.

## 1. EXECUTION ORDER — IMPORTANT

DSA and SQL expansion tasks have already been assigned.

Do not interrupt, restart, or run concurrently with those tasks in the same repository/worktree.

Add this System Design Studio task to the existing execution queue:

1. Finish the DSA expansion completely.
2. Validate DSA implementation and save a stable checkpoint.
3. Finish the SQL expansion completely.
4. Validate SQL implementation and save a stable checkpoint.
5. Start System Design Studio expansion automatically after SQL is complete.

Do not ask me to authorize these already-assigned sequential tasks again. Continue all unblocked work. Do not stop after producing a plan or audit report.

If execution cannot continue automatically because of session or runtime limitations, clearly report the exact remaining queue and next action. Do not claim that a queued task has started when it has not.

## 2. SOURCE CHECKLIST — PRESERVE THE COMPLETE SCOPE

Import and preserve all content from the supplied PDF.

The source contains:

- 150 system design implementation problems.
- 18 high-level system design interview prompts.
- 18 Easy, 105 Medium and 27 Hard implementation problems.
- 61 Premium-marked implementation problems.

Preserve:
- Original problem names.
- Original numbering.
- Topic tags.
- Difficulty.
- Premium access markers.
- Original section/category organization.
- Separate classification of implementation exercises and interview design prompts.

Do not silently remove, rename, merge or simplify problems.

Create a source manifest and verify that all 150 implementation problems and all 18 interview prompts are accounted for.

The source has some non-sequential numbering across sections. Preserve the original identifiers and create separate stable internal IDs.

The PDF does not provide a verified original URL for every exercise. Do not invent URLs or falsely attribute problem ownership. Research and verify source links wherever possible. Record unknown or unverified provenance honestly.

## 3. AUDIT THE EXISTING SYSTEM DESIGN STUDIO FIRST

The existing Odyssey System Design Studio has an initial implementation.

Inspect the actual codebase before changing anything.

Identify:
- Existing lessons and curriculum.
- Existing architecture visualizations.
- Existing simulation engine.
- Existing problem catalogue.
- Existing execution and trace infrastructure.
- Existing progress and assessment systems.
- Shared contracts and integrations.
- Missing features and incomplete implementations.

Reuse working infrastructure where appropriate.

Do not create duplicate engines, duplicate curriculum systems or a second generic studio.

Preserve the existing Slate + Violet design system and System Design studio identity.

## 4. BUILD A COMPLETE LEARNING CURRICULUM

The 150 problems are not sufficient by themselves to teach System Design.

Build a structured curriculum covering:

A. Foundations:
- Functional and non-functional requirements.
- Latency, throughput and availability.
- Reliability, durability and fault tolerance.
- Capacity estimation.
- Little's Law and queueing fundamentals.
- Horizontal and vertical scaling.
- Bottleneck identification.

B. Networking and APIs:
- DNS, TCP, HTTP and TLS fundamentals.
- Reverse proxies and API gateways.
- REST, GraphQL and gRPC.
- Pagination, idempotency and rate limiting.
- Deadlines, retries and timeouts.

C. Data and storage:
- SQL and NoSQL system trade-offs.
- Indexes, B-Trees and LSM Trees.
- Replication and sharding.
- Consistency and isolation.
- Caching and invalidation.
- Object storage and distributed file systems.
- Search and vector databases.

D. Distributed systems:
- CAP theorem and quorum systems.
- Leader election.
- Consensus, Raft and Paxos.
- Logical clocks and vector clocks.
- Replication and eventual consistency.
- Distributed locks and fencing tokens.
- CRDTs.
- Network partitions and failure detection.

E. Communication and processing:
- Queues and message brokers.
- Pub/Sub.
- Event-driven architecture.
- Transactional outbox.
- Saga patterns.
- Stream processing.
- Batch processing and MapReduce.

F. Architecture and microservices:
- Monolith versus microservices.
- Service discovery.
- API composition.
- Circuit breakers and bulkheads.
- Backend for Frontend.
- Strangler pattern.
- Service boundaries and dependencies.

G. Operations and reliability:
- Observability, logs, metrics and traces.
- SLOs, SLIs and error budgets.
- Deployment strategies.
- Canary and blue-green deployment.
- Security, authorization and secrets management.
- Disaster recovery and incident analysis.

Do not treat this list as a reason to remove any source checklist topic. Preserve the complete source coverage and identify any additional curriculum topics as separately curated additions.

Organize the curriculum into progressive learning units with prerequisites and competency outcomes.

## 5. EVERY PROBLEM MUST HAVE A COMPLETE LEARNING EXPERIENCE

For every implementation problem and interview design prompt, provide the appropriate learning workflow.

### Implementation problems

Each should contain:

1. Problem statement.
2. Real-world engineering scenario.
3. Requirements and constraints.
4. Input and output specification, where applicable.
5. Concepts and prerequisites.
6. Initial intuition.
7. Step-by-step algorithm or design.
8. Pseudocode.
9. Working implementation when applicable.
10. Line-by-line explanation.
11. Interactive execution or simulation.
12. Tests and edge cases.
13. Failure scenarios.
14. Alternative approaches.
15. Trade-offs and complexity analysis.
16. Common mistakes.
17. Progressive hints.
18. Independent practice.
19. Competency assessment.

### High-level interview design problems

Each should contain:

1. Problem statement.
2. Functional requirements.
3. Non-functional requirements.
4. Clarifying questions.
5. Capacity estimation and assumptions.
6. API design.
7. Data model and storage decisions.
8. High-level architecture.
9. Component responsibilities.
10. Detailed component design.
11. Data flows and request lifecycles.
12. Scaling strategy.
13. Reliability and failure handling.
14. Security and privacy considerations.
15. Bottlenecks and trade-offs.
16. Alternative architectures.
17. Architecture evolution as requirements change.
18. Interview evaluation rubric.

Do not turn interview design questions into short reference articles. Learners must actively design, experiment, defend and improve their own architecture.

## 6. GLOBAL LINE-BY-LINE EXPLANATION STANDARD

Apply Odyssey's global teaching standard to this studio.

Every meaningful line of code, pseudocode, configuration, query, algorithm or architectural specification must be explainable.

For each meaningful line or design decision explain:

- WHAT it does.
- WHY it is needed.
- HOW it affects execution, data, state or system behavior.
- WHY this approach was selected over another valid approach.
- What alternative approaches exist.
- What trade-offs each alternative introduces.
- When the approach is appropriate in real engineering.

For architecture diagrams, explain every meaningful component, connection, boundary and dependency.

For simulations, explain every meaningful state transition.

For configuration, explain important values and their operational consequences.

Do not provide a block of code or a diagram followed by only a generic explanation.

Explanations must correspond to the actual implementation or simulation being shown. Never generate explanations that contradict the executed behavior.

## 7. INTERACTIVE ARCHITECTURE DESIGNER

Build a real interactive architecture design environment.

Learners should be able to:

- Add and remove architecture components.
- Connect components.
- Configure component properties.
- Change traffic volumes and workload assumptions.
- Configure storage, cache and replication strategies.
- Introduce latency and failure conditions.
- Modify architecture as requirements change.
- Inspect request and event flows.
- Compare alternative designs.
- Save and revisit their work locally.

Support relevant components such as:
- Clients and mobile applications.
- Load balancers.
- API gateways.
- Application services.
- Databases and replicas.
- Caches.
- Queues and brokers.
- Object storage.
- Search services.
- CDN.
- Authentication services.
- Monitoring and observability services.

Provide useful architecture-specific interactions rather than a generic diagram editor.

## 8. REAL INTERACTIVE SYSTEM SIMULATIONS

Build reusable, domain-specific simulation engines.

Prioritize simulations for:

- Load balancing algorithms.
- Consistent hashing and node removal.
- Cache hits, misses, invalidation and stampedes.
- Rate limiting.
- Queue backpressure and consumer processing.
- Retry and exponential backoff.
- Circuit breakers.
- Replication lag.
- Quorum reads and writes.
- Leader election.
- Distributed transactions and Saga compensation.
- Sharding and resharding.
- Failure domains.
- Deployment rollouts.
- Observability and distributed traces.

Simulation requirements:

- Actual input changes must change the simulation.
- State transitions must be inspectable.
- Learners must be able to step through execution.
- Show the relevant architecture and component states.
- Show requests, events, messages and failures.
- Support play, pause, step forward, step backward, reset and speed control where meaningful.
- Explain each state transition.
- Allow learners to change parameters and rerun experiments.

Use genuine execution or deterministic models with explicitly stated assumptions.

Label provenance honestly:
- Real: actual execution.
- Derived: calculated from execution.
- Modelled: simulated behavior.
- Curated: prepared educational content.

Never present a modelled latency, throughput, availability or performance number as a real production measurement.

## 9. COMPARISON AND EXPERIMENT LAB

Allow learners to compare different approaches.

Examples:
- SQL vs NoSQL.
- Monolith vs microservices.
- Polling vs WebSockets.
- REST vs GraphQL vs gRPC.
- Cache-aside vs write-through.
- Round robin vs least connections vs weighted load balancing.
- Synchronous vs asynchronous communication.
- Strong consistency vs eventual consistency.
- Replication vs sharding.
- Single-region vs multi-region architecture.

Explain correctness, failure behavior, scalability, complexity, operational cost and trade-offs.

Do not declare a universal winner where the correct choice depends on workload and requirements.

## 10. FAILURE AND DEBUGGING LAB

Learners should be able to introduce failures such as:

- Database unavailability.
- Cache outage.
- Network partition.
- Increased latency.
- Queue backlog.
- Consumer crash.
- Replication lag.
- Duplicate messages.
- Service overload.
- Incorrect retry policy.
- Cascading failures.
- Deployment failure.

Show how the system behaves and let learners diagnose the root cause.

Explain recovery strategies, their limitations and their failure modes.

## 11. ASSESSMENT AND PROGRESS

Integrate with Odyssey's existing competency model:

1. Conceptual.
2. Predictive.
3. Applicative.
4. Diagnostic.
5. Independent.
6. Transfer.

Assess learners through:
- Concept questions.
- Capacity calculations.
- Architecture construction.
- Simulation predictions.
- Failure diagnosis.
- Trade-off justification.
- Independent design challenges.
- Requirement-change exercises.

Do not claim that automated grading can reliably assess every architectural decision. Use human-review requirements where appropriate.

Keep learner progress local according to Odyssey's existing permanent local-only data decision.

## 12. PROBLEM CATALOGUE STATUS

Track each problem with explicit implementation states:

- Catalogued.
- Source verified.
- Statement available.
- Explanation complete.
- Algorithm or design model implemented.
- Tests passing.
- Trace or simulation implemented.
- Visualization verified.
- Playground verified.
- Educational review pending.
- Released.

A problem must not be marked Released simply because its title appears in the catalogue.

Human educational review remains mandatory before content is considered reviewed or released.

## 13. TESTING AND QUALITY REQUIREMENTS

Test:
- All 150 implementation problem records.
- All 18 interview design prompts.
- Source and metadata integrity.
- Every simulation engine.
- State transitions.
- Edge cases and failure scenarios.
- Architecture editor interactions.
- Diagram serialization and recovery.
- Explanation consistency.
- Progress persistence.
- Keyboard accessibility.
- Responsive behavior.
- Integration with the existing Odyssey shell.

Add automated tests for simulation correctness and reproducibility.

Do not use screenshots or static animations as proof of working interactivity.

Do not claim browser, device or accessibility validation unless it was actually performed.

## 14. IMPLEMENTATION ORDER

Work in this order after SQL is complete:

1. Audit existing System Design implementation.
2. Import and verify the complete source checklist.
3. Build the curriculum and prerequisite map.
4. Create problem and interview design content schemas.
5. Complete problem explanations and educational material.
6. Implement reusable simulation infrastructure.
7. Implement architecture designer interactions.
8. Implement simulation and experiment labs.
9. Implement debugging and failure scenarios.
10. Implement assessment and progress integration.
11. Add comprehensive automated tests.
12. Integrate with the existing Odyssey platform.
13. Validate the complete studio and report remaining gaps.

Do not begin a broad UI redesign during these steps. Complete the learning infrastructure, educational content, execution, visualization and validation first.

## 15. PROJECT PROTECTION AND REPORTING

- Preserve existing working studios.
- Follow existing architectural and provenance contracts.
- Do not introduce a backend, account system, telemetry or cloud synchronization.
- Do not change Odyssey's proprietary licensing or privacy decisions.
- Do not add unnecessary dependencies.
- Do not remove existing features to simplify implementation.
- Do not commit, push, tag or deploy without separate explicit authorization.
- Preserve existing Git history and snapshots.

At completion, report:

1. All source problems imported and verified.
2. Curriculum coverage.
3. Implemented lessons and problems.
4. Implemented simulations.
5. Working architecture designer capabilities.
6. Explanation coverage.
7. Test results.
8. Known limitations.
9. Human validation still required.
10. Exact remaining work.

Be honest about what is implemented, tested, reviewed and released.

**Final objective:** System Design Studio must become a complete interactive engineering learning environment where learners can understand, design, simulate, break, debug, compare and defend real system architectures—not merely read system design interview answers.
