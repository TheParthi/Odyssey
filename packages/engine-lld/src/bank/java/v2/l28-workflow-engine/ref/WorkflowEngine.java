import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class WorkflowEngine {
  private final Map<String, WorkflowDefinition> defs = new HashMap<>();
  private final Map<String, WorkflowRun> runs = new HashMap<>();

  public String define(String name, List<Op> specs) {
    List<StepDefinition> steps = new ArrayList<>();
    for (Op s : specs) {
      if (!s.isWhole("retries") || s.num("retries") < 0) throw new IllegalArgumentException("Retries must be a whole number of at least 0");
      String runIf = s.has("runIf") ? s.str("runIf") : "";
      RunCondition condition = runIf.equals("any-failed") ? new AnyDepFailed() : runIf.equals("always") ? new AlwaysRun() : new AllDepsOk();
      steps.add(new StepDefinition(s.str("id"), s.strings("after"), s.num("retries"), condition));
    }
    WorkflowDefinition def = new WorkflowDefinition(name, steps);
    defs.put(name, def);
    return def.describe();
  }

  public String start(String runId, String workflow, Map<String, List<String>> outcomes) {
    WorkflowDefinition def = defs.get(workflow);
    if (def == null) throw new IllegalArgumentException("Unknown workflow " + workflow);
    for (String k : outcomes.keySet()) {
      boolean known = false;
      for (StepDefinition s : def.steps) if (s.id.equals(k)) known = true;
      if (!known) throw new IllegalArgumentException("Unknown step " + k + " in outcomes");
    }
    if (runs.containsKey(runId)) return "refused: run " + runId + " already exists";
    runs.put(runId, new WorkflowRun(runId, def, new ScriptedExecutor(outcomes)));
    return runId + " started (" + workflow + ")";
  }

  public String step(String runId) {
    WorkflowRun run = run(runId);
    if (run.finished()) return "refused: " + runId + " already finished";
    return run.advance();
  }

  public String status(String runId) {
    return run(runId).status();
  }

  private WorkflowRun run(String id) {
    WorkflowRun r = runs.get(id);
    if (r == null) throw new IllegalArgumentException("Unknown run " + id);
    return r;
  }
}
