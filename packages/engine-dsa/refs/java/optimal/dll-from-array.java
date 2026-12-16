import java.util.*;

class Solution {
    static class Node {
        int val;
        Node prev, next;
        Node(int val, Node prev, Node next) { this.val = val; this.prev = prev; this.next = next; }
    }

    public int[] solve(int[] values) {
        Node head = null, tail = null;
        for (int v : values) {
            Node node = new Node(v, tail, null);
            if (tail == null) head = node;
            else tail.next = node;
            tail = node;
        }
        // Walk forward to the last node, then read the list backwards through prev links.
        Node last = null;
        for (Node cur = head; cur != null; cur = cur.next) last = cur;
        Deque<Integer> out = new ArrayDeque<>();
        for (Node cur = last; cur != null; cur = cur.prev) out.addFirst(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
