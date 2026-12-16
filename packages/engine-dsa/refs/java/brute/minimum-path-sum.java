import java.util.*;

class Solution {
    private int[][] grid;

    private int cost(int r, int c) {
        if (r == 0 && c == 0) return grid[0][0];
        int best = Integer.MAX_VALUE;
        if (r > 0) best = Math.min(best, cost(r - 1, c));
        if (c > 0) best = Math.min(best, cost(r, c - 1));
        return best + grid[r][c];
    }

    public int solve(int[][] grid) {
        this.grid = grid;
        return cost(grid.length - 1, grid[0].length - 1);
    }
}
