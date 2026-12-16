import java.util.*;

class Solution {
    static class Node {
        int val;
        Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    public int[] solve(int[] values, int x) {
        Node head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node(values[i], head);
        if (head.val == x) {
            head = head.next;
        } else {
            Node prev = head;
            while (prev.next != null && prev.next.val != x) prev = prev.next;
            if (prev.next != null) prev.next = prev.next.next;
        }
        List<Integer> out = new ArrayList<>();
        for (Node cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
