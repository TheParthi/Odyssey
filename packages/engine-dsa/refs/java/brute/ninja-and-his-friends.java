class Solution {
    int[][] g; int rows, cols;
    int collect(int r, int a, int b) {
        if (a < 0 || a >= cols || b < 0 || b >= cols) return -1;
        int here = a == b ? g[r][a] : g[r][a] + g[r][b];
        if (r == rows - 1) return here;
        int best = -1;
        for (int da = -1; da <= 1; da++) for (int db = -1; db <= 1; db++) best = Math.max(best, collect(r + 1, a + da, b + db));
        return here + best;
    }
    public int solve(int[][] grid) { g = grid; rows = grid.length; cols = grid[0].length; return collect(0, 0, cols - 1); }
}
