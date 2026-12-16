import java.util.*;

class Node4 {
    int val;
    Node4 next;
    Node4(int val, Node4 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values) {
        Node4 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new Node4(values[i], head);
        Map<Integer, Integer> count = new HashMap<>();
        for (Node4 cur = head; cur != null; cur = cur.next) count.merge(cur.val, 1, Integer::sum);
        Node4 dummy = new Node4(0, head), prev = dummy;
        while (prev.next != null) {
            if (count.get(prev.next.val) > 1) prev.next = prev.next.next;
            else prev = prev.next;
        }
        List<Integer> out = new ArrayList<>();
        for (Node4 p = dummy.next; p != null; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
