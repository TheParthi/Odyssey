import java.util.*;

class Solution {
    public int solve(int[][] workers, int[][] bikes) {
        int n = workers.length, m = bikes.length;
        int INF = Integer.MAX_VALUE;
        int[] dp = new int[1 << m];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        int best = INF;
        for (int mask = 0; mask < (1 << m); mask++) {
            if (dp[mask] == INF) continue;
            int i = Integer.bitCount(mask);
            if (i == n) {
                best = Math.min(best, dp[mask]);
                continue;
            }
            for (int j = 0; j < m; j++) {
                if ((mask & (1 << j)) == 0) {
                    int d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
                    dp[mask | (1 << j)] = Math.min(dp[mask | (1 << j)], dp[mask] + d);
                }
            }
        }
        return best;
    }
}
