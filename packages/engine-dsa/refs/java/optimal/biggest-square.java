class Solution {
    public int solve(int[][] grid) {
        int n = grid.length, m = grid[0].length, side = 0;
        int[][] dp = new int[n][m];
        for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) {
            if (grid[r][c] == 1) {
                dp[r][c] = (r == 0 || c == 0) ? 1 : 1 + Math.min(dp[r - 1][c], Math.min(dp[r][c - 1], dp[r - 1][c - 1]));
                side = Math.max(side, dp[r][c]);
            }
        }
        return side * side;
    }
}
