import java.util.*;

class Solution {
    int[][] g; int rows, cols; int[] memo;
    int collect(int r, int a, int b) {
        if (a < 0 || a >= cols || b < 0 || b >= cols) return -1;
        int key = (r * cols + a) * cols + b;
        if (memo[key] != -1) return memo[key];
        int best = 0;
        if (r < rows - 1) for (int da = -1; da <= 1; da++) for (int db = -1; db <= 1; db++) best = Math.max(best, collect(r + 1, a + da, b + db));
        return memo[key] = (a == b ? g[r][a] : g[r][a] + g[r][b]) + best;
    }
    public int solve(int[][] grid) {
        g = grid; rows = grid.length; cols = grid[0].length;
        memo = new int[rows * cols * cols]; Arrays.fill(memo, -1);
        return collect(0, 0, cols - 1);
    }
}
