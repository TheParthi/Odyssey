import java.util.*;

class Solution {
    public int solve(int n, int[] wells, int[][] pipes) {
        int m = pipes.length;
        long best = Long.MAX_VALUE;
        for (long mask = 0; mask < (1L << m); mask++) {
            int[] comp = new int[n + 1];
            for (int x = 0; x <= n; x++) comp[x] = x;
            long cost = 0;
            for (int j = 0; j < m; j++) {
                if (((mask >> j) & 1) == 1) {
                    cost += pipes[j][2];
                    int old = comp[pipes[j][0]], nw = comp[pipes[j][1]];
                    for (int x = 0; x <= n; x++) if (comp[x] == old) comp[x] = nw;
                }
            }
            long[] cheap = new long[n + 1];
            Arrays.fill(cheap, Long.MAX_VALUE);
            for (int h = 1; h <= n; h++) cheap[comp[h]] = Math.min(cheap[comp[h]], wells[h - 1]);
            for (long x : cheap) if (x != Long.MAX_VALUE) cost += x;
            if (cost < best) best = cost;
        }
        return (int) best;
    }
}
