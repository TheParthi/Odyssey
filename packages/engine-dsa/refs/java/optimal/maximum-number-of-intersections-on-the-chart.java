import java.util.*;

class Solution {
    public int solve(int[] y) {
        TreeMap<Long, Integer> diff = new TreeMap<>();
        for (int i = 0; i + 1 < y.length; i++) {
            long a = 2L * y[i], b = 2L * y[i + 1];
            long lo = Math.min(a, b), hi = Math.max(a, b);
            if (i > 0 && a < b) lo = a + 1;
            else if (i > 0) hi = a - 1;
            diff.merge(lo, 1, Integer::sum);
            diff.merge(hi + 1, -1, Integer::sum);
        }
        int run = 0, best = 0;
        for (int v : diff.values()) {
            run += v;
            if (run > best) best = run;
        }
        return best;
    }
}
