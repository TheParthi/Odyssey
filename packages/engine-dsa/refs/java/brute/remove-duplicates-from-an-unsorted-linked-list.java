import java.util.*;

class BruteNode4 {
    int val;
    BruteNode4 next;
    BruteNode4(int val, BruteNode4 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values) {
        BruteNode4 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new BruteNode4(values[i], head);
        BruteNode4 dummy = new BruteNode4(0, null);
        BruteNode4 tail = dummy;
        for (BruteNode4 cur = head; cur != null; cur = cur.next) {
            int count = 0;
            for (BruteNode4 scan = head; scan != null; scan = scan.next) {
                if (scan.val == cur.val) count++;
            }
            if (count == 1) {
                tail.next = new BruteNode4(cur.val, null);
                tail = tail.next;
            }
        }
        List<Integer> out = new ArrayList<>();
        for (BruteNode4 p = dummy.next; p != null; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
