import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class WorkflowDefinition {
  final List<List<String>> levels = new ArrayList<>();
  final String name;
  final List<StepDefinition> steps;

  WorkflowDefinition(String name, List<StepDefinition> steps) {
    this.name = name;
    this.steps = steps;
    Set<String> ids = new HashSet<>();
    for (StepDefinition s : steps) {
      if (ids.contains(s.id)) throw new IllegalArgumentException("Duplicate step " + s.id);
      ids.add(s.id);
    }
    for (StepDefinition s : steps) for (String d : s.after) if (!ids.contains(d)) throw new IllegalArgumentException("Step " + s.id + " depends on unknown step " + d);
    // Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.
    Set<String> placed = new HashSet<>();
    while (placed.size() < steps.size()) {
      List<String> level = new ArrayList<>();
      for (StepDefinition s : steps) if (!placed.contains(s.id) && placed.containsAll(s.after)) level.add(s.id);
      if (level.isEmpty()) {
        List<String> left = new ArrayList<>();
        for (StepDefinition s : steps) if (!placed.contains(s.id)) left.add(s.id);
        throw new IllegalArgumentException("Cycle in " + name + " among " + String.join(", ", left));
      }
      placed.addAll(level);
      levels.add(level);
    }
  }

  public String describe() {
    List<String> parts = new ArrayList<>();
    for (List<String> l : levels) parts.add(String.join(", ", l));
    return name + ": " + String.join(" → ", parts);
  }
}
