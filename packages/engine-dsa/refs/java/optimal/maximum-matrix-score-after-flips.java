class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int score = m * (1 << (n - 1));
        for (int c = 1; c < n; c++) {
            int ones = 0;
            for (int r = 0; r < m; r++) if (grid[r][c] == grid[r][0]) ones++;
            score += Math.max(ones, m - ones) * (1 << (n - 1 - c));
        }
        return score;
    }
}
