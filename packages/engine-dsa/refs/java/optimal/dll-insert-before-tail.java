import java.util.*;

class Solution {
    static class Node {
        int val;
        Node prev, next;
        Node(int val, Node prev, Node next) { this.val = val; this.prev = prev; this.next = next; }
    }

    public int[] solve(int[] values, int x) {
        Node head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            Node node = new Node(values[i], null, head);
            if (head != null) head.prev = node;
            head = node;
        }
        Node tail = head;
        while (tail.next != null) tail = tail.next;
        Node node = new Node(x, tail.prev, tail);
        if (tail.prev != null) tail.prev.next = node;
        else head = node;
        tail.prev = node;
        // Walk forward to the last node, then read the list backwards through prev links.
        Node last = null;
        for (Node cur = head; cur != null; cur = cur.next) last = cur;
        Deque<Integer> out = new ArrayDeque<>();
        for (Node cur = last; cur != null; cur = cur.prev) out.addFirst(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
