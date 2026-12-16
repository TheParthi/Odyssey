import java.util.*;

class Solution {
    static class Node {
        int val;
        Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    public int[] solve(int[] values) {
        Node head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node(values[i], head);
        if (head.next == null) {
            head = null;
        } else {
            Node cur = head;
            while (cur.next.next != null) cur = cur.next;
            cur.next = null;
        }
        List<Integer> out = new ArrayList<>();
        for (Node cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
