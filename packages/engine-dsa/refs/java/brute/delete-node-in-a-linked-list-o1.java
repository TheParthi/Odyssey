import java.util.*;

class BruteNode1 {
    int val;
    BruteNode1 next;
    BruteNode1(int val, BruteNode1 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values, int pos) {
        BruteNode1 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new BruteNode1(values[i], head);
        BruteNode1 node = head;
        for (int k = 0; k < pos; k++) node = node.next;
        BruteNode1 cur = node;
        while (cur.next.next != null) {
            cur.val = cur.next.val;
            cur = cur.next;
        }
        cur.val = cur.next.val;
        cur.next = null;
        List<Integer> out = new ArrayList<>();
        for (BruteNode1 p = head; p != null; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
