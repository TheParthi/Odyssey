class Solution {
    public int solve(int[][] points) {
        int n = points.length, full = (1 << n) - 1;
        int[][] line = new int[n][n];
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                for (int k = 0; k < n; k++)
                    if ((long)(points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) == (long)(points[j][1] - points[i][1]) * (points[k][0] - points[i][0]))
                        line[i][j] |= 1 << k;
        int[] dp = new int[full + 1];
        for (int mask = full - 1; mask >= 0; mask--) {
            int i = 0;
            while ((mask & (1 << i)) != 0) i++;
            int best = 1;
            if ((mask | (1 << i)) != full) {
                best = n;
                for (int j = i + 1; j < n; j++)
                    if ((mask & (1 << j)) == 0) best = Math.min(best, 1 + dp[mask | line[i][j]]);
            }
            dp[mask] = best;
        }
        return dp[0];
    }
}
