// Planted bug: the retry check uses < instead of <=, so a step gets one retry fewer than its definition allows.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class WorkflowRun {
  /** Where one step of a run is. */
  enum StepState {
    PENDING("pending"), OK("ok"), FAILED("failed"), SKIPPED("skipped");

    private final String label;

    StepState(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  private final Map<String, StepState> states = new LinkedHashMap<>();
  private final Map<String, Long> failures = new HashMap<>();
  private long round = 0;
  private final String id;
  private final WorkflowDefinition def;
  private final StepExecutor executor;

  WorkflowRun(String id, WorkflowDefinition def, StepExecutor executor) {
    this.id = id;
    this.def = def;
    this.executor = executor;
    for (StepDefinition s : def.steps) {
      states.put(s.id, StepState.PENDING);
      failures.put(s.id, 0L);
    }
  }

  private StepState state(String stepId) {
    StepState s = states.get(stepId);
    return s == null ? StepState.PENDING : s;
  }

  private Decision decide(StepDefinition s) {
    Map<String, StepState> deps = new LinkedHashMap<>();
    for (String d : s.after) deps.put(d, state(d));
    return s.condition.decide(deps);
  }

  public boolean finished() {
    return !states.containsValue(StepState.PENDING);
  }

  public String result() {
    if (!finished()) return "running";
    List<String> failed = new ArrayList<>();
    for (StepDefinition s : def.steps) if (state(s.id) == StepState.FAILED) failed.add(s.id);
    return failed.isEmpty() ? "succeeded" : "failed (" + String.join(", ", failed) + ")";
  }

  /** One round: every step that is ready now runs once; then skips cascade until nothing changes. */
  public String advance() {
    round += 1;
    List<StepDefinition> ready = new ArrayList<>();
    for (StepDefinition s : def.steps) if (state(s.id) == StepState.PENDING && decide(s).kind == Decision.Kind.RUN) ready.add(s);
    List<String> ran = new ArrayList<>();
    for (StepDefinition s : ready) {
      if (executor.execute(s.id).equals("ok")) {
        states.put(s.id, StepState.OK);
        ran.add(s.id + " ok");
        continue;
      }
      Long prev = failures.get(s.id);
      long n = (prev == null ? 0 : prev) + 1;
      failures.put(s.id, n);
      if (n < s.retries) {
        ran.add(s.id + " failed, retrying (" + n + " of " + s.retries + ")");
        continue;
      }
      states.put(s.id, StepState.FAILED);
      ran.add(s.id + " failed");
    }
    List<String> skipped = new ArrayList<>();
    for (boolean changed = true; changed;) {
      changed = false;
      for (StepDefinition s : def.steps) {
        if (state(s.id) != StepState.PENDING) continue;
        Decision d = decide(s);
        if (d.kind == Decision.Kind.SKIP) {
          states.put(s.id, StepState.SKIPPED);
          skipped.add(s.id + " skipped (" + d.reason + ")");
          changed = true;
        }
      }
    }
    String body = String.join(", ", ran) + (skipped.isEmpty() ? "" : "; " + String.join(", ", skipped));
    return id + " round " + round + ": " + body + (finished() ? " | " + id + " " + result() : "");
  }

  public String status() {
    String r = result();
    int sp = r.indexOf(' ');
    String head = sp < 0 ? r : r.substring(0, sp);
    List<String> parts = new ArrayList<>();
    for (StepDefinition s : def.steps) parts.add(s.id + " " + state(s.id));
    return id + " " + head + " — " + String.join(", ", parts);
  }
}
