import java.util.Map;

/** A compensation step: runs only if something it follows failed. */
public class AnyDepFailed implements RunCondition {
  public Decision decide(Map<String, WorkflowRun.StepState> deps) {
    if (deps.containsValue(WorkflowRun.StepState.PENDING)) return Decision.WAIT;
    if (deps.containsValue(WorkflowRun.StepState.FAILED)) return Decision.RUN;
    return Decision.skip("nothing failed");
  }
}
