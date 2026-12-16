public class LruPolicy extends ListPolicy {
  public String name() {
    return "LRU";
  }

  // Using a key makes it the most recent: move its node to the front.
  public void accessed(String key) {
    ListNode n = nodes.get(key);
    if (n == null) return;
    list.remove(n);
    list.addFront(n);
  }
}
