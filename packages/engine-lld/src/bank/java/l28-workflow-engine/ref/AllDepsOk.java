import java.util.Map;

public class AllDepsOk implements RunCondition {
  public Decision decide(Map<String, WorkflowRun.StepState> deps) {
    if (deps.containsValue(WorkflowRun.StepState.PENDING)) return Decision.WAIT;
    for (Map.Entry<String, WorkflowRun.StepState> d : deps.entrySet()) if (d.getValue() != WorkflowRun.StepState.OK) return Decision.skip(d.getKey() + " not ok");
    return Decision.RUN;
  }
}
