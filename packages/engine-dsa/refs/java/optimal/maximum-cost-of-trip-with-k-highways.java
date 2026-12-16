import java.util.*;

class Solution {
    public int solve(int n, int[][] highways, int k) {
        if (k >= n) return -1;
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] h : highways) { adj.get(h[0]).add(new int[] { h[1], h[2] }); adj.get(h[1]).add(new int[] { h[0], h[2] }); }
        int[][] dp = new int[1 << n][n];
        for (int[] row : dp) Arrays.fill(row, -1);
        for (int v = 0; v < n; v++) dp[1 << v][v] = 0;
        int best = -1;
        for (int mask = 1; mask < (1 << n); mask++) {
            int used = Integer.bitCount(mask) - 1;
            if (used > k) continue;
            for (int v = 0; v < n; v++) {
                if (dp[mask][v] < 0) continue;
                if (used == k) { best = Math.max(best, dp[mask][v]); continue; }
                for (int[] e : adj.get(v)) {
                    int u = e[0];
                    if (((mask >> u) & 1) == 1) continue;
                    int nxt = mask | (1 << u);
                    dp[nxt][u] = Math.max(dp[nxt][u], dp[mask][v] + e[1]);
                }
            }
        }
        return best;
    }
}
