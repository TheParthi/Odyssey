public class ListNode {
  final String key;
  ListNode prev = null;
  ListNode next = null;

  ListNode(String key) {
    this.key = key;
  }

  // Splices this node out of whatever list holds it.
  void unlink() {
    if (prev != null) prev.next = next;
    if (next != null) next.prev = prev;
    prev = null;
    next = null;
  }
}
