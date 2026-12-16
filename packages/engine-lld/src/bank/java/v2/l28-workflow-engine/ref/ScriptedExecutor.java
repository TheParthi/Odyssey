import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ScriptedExecutor implements StepExecutor {
  private final Map<String, List<String>> queues = new HashMap<>();

  ScriptedExecutor(Map<String, List<String>> outcomes) {
    for (Map.Entry<String, List<String>> e : outcomes.entrySet()) queues.put(e.getKey(), new ArrayList<>(e.getValue()));
  }

  public String execute(String stepId) {
    List<String> q = queues.get(stepId);
    if (q == null || q.isEmpty()) return "ok";
    return q.remove(0);
  }
}
