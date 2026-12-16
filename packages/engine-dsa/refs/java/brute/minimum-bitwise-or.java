import java.util.*;

class Solution {
    private int[][] grid;
    private int best;

    public int solve(int[][] grid) {
        this.grid = grid;
        this.best = Integer.MAX_VALUE;
        pick(0, 0);
        return best;
    }

    private void pick(int r, int acc) {
        if (r == grid.length) {
            best = Math.min(best, acc);
            return;
        }
        for (int j = 0; j < grid[r].length; j++) {
            pick(r + 1, acc | grid[r][j]);
        }
    }
}
