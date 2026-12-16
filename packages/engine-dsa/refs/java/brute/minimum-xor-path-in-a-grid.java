import java.util.*;

class Solution {
    private int[][] grid;
    private int best;

    public int solve(int[][] grid) {
        this.grid = grid;
        this.best = Integer.MAX_VALUE;
        walk(0, 0, 0);
        return best;
    }

    private void walk(int r, int c, int acc) {
        int x = acc ^ grid[r][c];
        if (r == grid.length - 1 && c == grid[0].length - 1) {
            best = Math.min(best, x);
            return;
        }
        if (r + 1 < grid.length) walk(r + 1, c, x);
        if (c + 1 < grid[0].length) walk(r, c + 1, x);
    }
}
