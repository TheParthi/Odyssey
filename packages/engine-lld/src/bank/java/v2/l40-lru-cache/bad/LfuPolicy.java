// Planted bug: among keys used equally often, the LFU victim is the most recently used one instead of the least recently used.
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Least frequently used: each key counts its uses; the victim has the lowest count, and among
// equal counts the least recently used (the list is still kept newest-first).
public class LfuPolicy extends ListPolicy {
  private final Map<String, Long> uses = new LinkedHashMap<>();

  public String name() {
    return "LFU";
  }

  @Override
  public void inserted(String key) {
    super.inserted(key);
    uses.put(key, 1L);
  }

  @Override
  public void removed(String key) {
    super.removed(key);
    uses.remove(key);
  }

  public void accessed(String key) {
    ListNode n = nodes.get(key);
    if (n == null) return;
    Long count = uses.get(key);
    uses.put(key, (count == null ? 0 : count) + 1);
    list.remove(n);
    list.addFront(n);
  }

  @Override
  public String victim() {
    List<String> keys = list.keys();
    String best = null;
    for (int i = 0; i < keys.size(); i++) {
      String k = keys.get(i);
      if (best == null || uses.get(k) < uses.get(best)) best = k;
    }
    return best;
  }

  @Override
  public List<String> order() {
    List<String> keys = new ArrayList<>(list.keys());
    Collections.sort(keys, (a, b) -> Long.compare(uses.get(b), uses.get(a)));
    return keys;
  }
}
