import java.util.*;

class Solution {
    public int solve(int n, int[][] mines) {
        boolean[] blocked = new boolean[n * n];
        for (int[] m : mines) blocked[m[0] * n + m[1]] = true;
        int[][] dp = new int[n][n];
        for (int[] row : dp) Arrays.fill(row, n);
        for (int i = 0; i < n; i++) {
            int left = 0, right = 0, up = 0, down = 0;
            for (int j = 0; j < n; j++) {
                left = blocked[i * n + j] ? 0 : left + 1;
                dp[i][j] = Math.min(dp[i][j], left);
                right = blocked[i * n + n - 1 - j] ? 0 : right + 1;
                dp[i][n - 1 - j] = Math.min(dp[i][n - 1 - j], right);
                up = blocked[j * n + i] ? 0 : up + 1;
                dp[j][i] = Math.min(dp[j][i], up);
                down = blocked[(n - 1 - j) * n + i] ? 0 : down + 1;
                dp[n - 1 - j][i] = Math.min(dp[n - 1 - j][i], down);
            }
        }
        int best = 0;
        for (int[] row : dp) for (int v : row) best = Math.max(best, v);
        return best;
    }
}
