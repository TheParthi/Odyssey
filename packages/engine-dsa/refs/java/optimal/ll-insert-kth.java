import java.util.*;

class Solution {
    static class Node {
        int val;
        Node next;
        Node(int val, Node next) { this.val = val; this.next = next; }
    }

    public int[] solve(int[] values, int x, int k) {
        Node head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node(values[i], head);
        if (k == 1) {
            head = new Node(x, head);
        } else {
            Node prev = head;
            for (int s = 1; s < k - 1; s++) prev = prev.next;
            prev.next = new Node(x, prev.next);
        }
        List<Integer> out = new ArrayList<>();
        for (Node cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
