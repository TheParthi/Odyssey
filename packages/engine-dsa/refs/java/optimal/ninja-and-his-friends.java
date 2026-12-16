class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] next = null;
        for (int r = rows - 1; r >= 0; r--) {
            int[][] cur = new int[cols][cols];
            for (int a = 0; a < cols; a++)
                for (int b = 0; b < cols; b++) {
                    int best = 0;
                    if (r < rows - 1)
                        for (int da = Math.max(-1, -a); da <= Math.min(1, cols - 1 - a); da++)
                            for (int db = Math.max(-1, -b); db <= Math.min(1, cols - 1 - b); db++)
                                best = Math.max(best, next[a + da][b + db]);
                    cur[a][b] = (a == b ? grid[r][a] : grid[r][a] + grid[r][b]) + best;
                }
            next = cur;
        }
        return next[0][cols - 1];
    }
}
