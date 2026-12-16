import java.util.*;

class Solution {
    long[] left, right;
    int n;
    static final long INF = Long.MAX_VALUE / 4;

    void update(int i, long v) {
        int at = i + n;
        left[at] = v - i;
        right[at] = v + i;
        while (at > 1) {
            at >>= 1;
            left[at] = Math.min(left[2 * at], left[2 * at + 1]);
            right[at] = Math.min(right[2 * at], right[2 * at + 1]);
        }
    }

    long lowest(long[] t, int lo, int hi) {
        long best = INF;
        int l = lo + n, r = hi + n + 1;
        while (l < r) {
            if ((l & 1) == 1) best = Math.min(best, t[l++]);
            if ((r & 1) == 1) best = Math.min(best, t[--r]);
            l >>= 1; r >>= 1;
        }
        return best;
    }

    public int[] solve(int[] price, int[][] queries) {
        n = price.length;
        left = new long[2 * n]; right = new long[2 * n];
        Arrays.fill(left, INF); Arrays.fill(right, INF);
        for (int i = 0; i < n; i++) update(i, price[i]);
        List<Integer> out = new ArrayList<>();
        for (int[] q : queries) {
            if (q[0] == 1) update(q[1] - 1, q[2]);
            else {
                int k = q[1] - 1;
                out.add((int) Math.min(lowest(left, 0, k) + k, lowest(right, k, n - 1) - k));
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
