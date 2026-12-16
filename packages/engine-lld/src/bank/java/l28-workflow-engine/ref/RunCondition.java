import java.util.Map;

/** When a step may run, given its dependencies' states (dependency id to state, in order). */
public interface RunCondition {
  Decision decide(Map<String, WorkflowRun.StepState> deps);
}
