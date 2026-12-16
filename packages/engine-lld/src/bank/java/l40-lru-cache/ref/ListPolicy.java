import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Shared bookkeeping: a list ordered newest-first and a map from key to node.
public abstract class ListPolicy implements EvictionPolicy {
  final DoublyLinkedList list = new DoublyLinkedList();
  final Map<String, ListNode> nodes = new LinkedHashMap<>();

  public void inserted(String key) {
    ListNode n = new ListNode(key);
    nodes.put(key, n);
    list.addFront(n);
  }

  public void removed(String key) {
    ListNode n = nodes.get(key);
    if (n == null) return;
    list.remove(n);
    nodes.remove(key);
  }

  public String victim() {
    ListNode n = list.last();
    return n == null ? null : n.key;
  }

  public List<String> order() {
    return list.keys();
  }
}
