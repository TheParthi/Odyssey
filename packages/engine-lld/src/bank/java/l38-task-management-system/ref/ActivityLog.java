import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class ActivityLog implements TaskListener {
  private final Map<String, List<String>> entries = new LinkedHashMap<>();

  public void onChange(Task task, String entry) {
    List<String> list = entries.get(task.id);
    if (list == null) {
      list = new ArrayList<>();
      entries.put(task.id, list);
    }
    list.add(entry);
  }

  List<String> of(Task task) {
    List<String> list = entries.get(task.id);
    return list == null ? new ArrayList<String>() : list;
  }
}
