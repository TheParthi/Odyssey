import java.util.Map;

/** A cleanup step: once everything it follows is finished, it runs, whatever the outcome. */
public class AlwaysRun implements RunCondition {
  public Decision decide(Map<String, WorkflowRun.StepState> deps) {
    return deps.containsValue(WorkflowRun.StepState.PENDING) ? Decision.WAIT : Decision.RUN;
  }
}
