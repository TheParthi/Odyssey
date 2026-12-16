import java.util.List;

public class StepDefinition {
  final String id;
  final List<String> after;
  final long retries;
  final RunCondition condition;

  StepDefinition(String id, List<String> after, long retries, RunCondition condition) {
    this.id = id;
    this.after = after;
    this.retries = retries;
    this.condition = condition;
  }

  public boolean dependsOn(String other) {
    return after.contains(other);
  }
}
