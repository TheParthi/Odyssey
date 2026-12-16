import java.util.*;

class Solution {
    private long[] pre;

    private long cost(int from, int to, long k, int c) {
        int split = Math.min(Math.max(c, from), to);
        return pre[split] - pre[from] + 2 * k * (to - split) - (pre[to] - pre[split]);
    }

    public int[] solve(int[] prices, int[][] queries) {
        int[] a = prices.clone();
        Arrays.sort(a);
        int n = a.length;
        pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            long k = queries[q][0];
            int m = queries[q][1], w = n - m;
            int lo = 0, hi = m;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (k - a[mid] > a[mid + w] - k) lo = mid + 1; else hi = mid;
            }
            int start = lo;
            lo = 0; hi = n;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (a[mid] <= k) lo = mid + 1; else hi = mid;
            }
            out[q] = (int) (cost(0, start, k, lo) + cost(start + w, n, k, lo));
        }
        return out;
    }
}
