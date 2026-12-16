import java.util.*;

class Solution {
    public int solve(int[] a, int[] p) {
        int n = a.length;
        long[] best = new long[n];
        Arrays.fill(best, -1);
        for (int u = n - 1; u >= 1; u--) {
            long f = a[u];
            if (best[u] != -1) f = Math.min(best[u], Math.floorDiv(a[u] + best[u], 2L));
            int q = p[u - 1];
            if (best[q] == -1 || f < best[q]) best[q] = f;
        }
        return (int) (a[0] + best[0]);
    }
}
