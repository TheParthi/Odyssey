/** Runs one step and says how it went ("ok" or "fail"). */
public interface StepExecutor {
  String execute(String stepId);
}
