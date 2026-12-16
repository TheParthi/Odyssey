import java.util.*;

class BruteNode3 {
    int val;
    BruteNode3 next;
    BruteNode3(int val, BruteNode3 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values) {
        BruteNode3 head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new BruteNode3(values[i], head);
        List<Integer> digits = new ArrayList<>();
        for (BruteNode3 cur = head; cur != null; cur = cur.next) digits.add(cur.val);
        int k = digits.size() - 1;
        while (k >= 0 && digits.get(k) == 9) {
            digits.set(k, 0);
            k--;
        }
        if (k < 0) digits.add(0, 1);
        else digits.set(k, digits.get(k) + 1);
        BruteNode3 out = null;
        for (int j = digits.size() - 1; j >= 0; j--) out = new BruteNode3(digits.get(j), out);
        List<Integer> res = new ArrayList<>();
        for (BruteNode3 p = out; p != null; p = p.next) res.add(p.val);
        int[] r = new int[res.size()];
        for (int i = 0; i < r.length; i++) r[i] = res.get(i);
        return r;
    }
}
