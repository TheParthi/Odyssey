class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        int m = grid[0].length;
        int best = 0;
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < m; c++) {
                for (int k = 1; r + k <= n && c + k <= m; k++) {
                    boolean full = true;
                    for (int i = r; i < r + k; i++)
                        for (int j = c; j < c + k; j++)
                            if (grid[i][j] == 0) full = false;
                    if (!full) break;
                    best = Math.max(best, k * k);
                }
            }
        }
        return best;
    }
}
