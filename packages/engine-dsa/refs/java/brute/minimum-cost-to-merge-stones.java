import java.util.*;

class Solution {
    int[] pre;
    int k;
    static final long INF = Long.MAX_VALUE / 4;
    long cost(int i, int j, int piles) {
        if (i == j) return piles == 1 ? 0 : INF;
        if (piles == 1) { long c = cost(i, j, k); return c >= INF ? INF : c + pre[j + 1] - pre[i]; }
        long best = INF;
        for (int m = i; m < j; m++) {
            long a = cost(i, m, 1);
            if (a >= INF) continue;
            long b = cost(m + 1, j, piles - 1);
            if (b >= INF) continue;
            best = Math.min(best, a + b);
        }
        return best;
    }
    public int solve(int[] stones, int k) {
        int n = stones.length;
        if ((n - 1) % (k - 1) != 0) return -1;
        this.k = k;
        pre = new int[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + stones[i];
        return (int) cost(0, n - 1, 1);
    }
}
