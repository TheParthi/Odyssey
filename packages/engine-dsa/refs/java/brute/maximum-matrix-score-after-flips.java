class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length, top = 0;
        for (int mask = 0; mask < (1 << m); mask++) {
            int total = 0;
            for (int c = 0; c < n; c++) {
                int ones = 0;
                for (int r = 0; r < m; r++) ones += grid[r][c] ^ ((mask >> r) & 1);
                total += Math.max(ones, m - ones) * (1 << (n - 1 - c));
            }
            if (total > top) top = total;
        }
        return top;
    }
}
