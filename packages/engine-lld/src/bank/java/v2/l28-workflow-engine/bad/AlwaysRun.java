// Planted bug: AlwaysRun never waits, so the cleanup step runs in the first round before the steps it follows have finished.
import java.util.Map;

/** A cleanup step: once everything it follows is finished, it runs, whatever the outcome. */
public class AlwaysRun implements RunCondition {
  public Decision decide(Map<String, WorkflowRun.StepState> deps) {
    return Decision.RUN;
  }
}
