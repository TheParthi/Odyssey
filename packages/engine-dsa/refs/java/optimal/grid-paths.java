class Solution {
    public int solve(int n, String[] grid) {
        final int MOD = 1000000007;
        int[][] dp = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r].charAt(c) == '*') dp[r][c] = 0;
                else if (r == 0 && c == 0) dp[r][c] = 1;
                else {
                    int up = r > 0 ? dp[r - 1][c] : 0;
                    int left = c > 0 ? dp[r][c - 1] : 0;
                    dp[r][c] = (up + left) % MOD;
                }
            }
        }
        return dp[n - 1][n - 1];
    }
}
