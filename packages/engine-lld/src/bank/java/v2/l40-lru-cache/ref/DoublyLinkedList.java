import java.util.ArrayList;
import java.util.List;

// Doubly linked list with sentinels: every operation is O(1). Head side = most recent.
public class DoublyLinkedList {
  private final ListNode head = new ListNode("<head>");
  private final ListNode tail = new ListNode("<tail>");

  DoublyLinkedList() {
    head.next = tail;
    tail.prev = head;
  }

  void addFront(ListNode n) {
    n.prev = head;
    n.next = head.next;
    if (head.next != null) head.next.prev = n;
    head.next = n;
  }

  void remove(ListNode n) {
    n.unlink();
  }

  ListNode last() {
    ListNode n = tail.prev;
    return n == head ? null : n;
  }

  List<String> keys() {
    List<String> out = new ArrayList<>();
    for (ListNode n = head.next; n != null && n != tail; n = n.next) out.add(n.key);
    return out;
  }
}
