import java.util.*;

class Solution {
    private int[][] grid, memo;

    private int paths(int r, int c) {
        if (r < 0 || c < 0 || grid[r][c] == 1) return 0;
        if (r == 0 && c == 0) return 1;
        if (memo[r][c] != -1) return memo[r][c];
        return memo[r][c] = paths(r - 1, c) + paths(r, c - 1);
    }

    public int solve(int[][] grid) {
        this.grid = grid;
        memo = new int[grid.length][grid[0].length];
        for (int[] row : memo) Arrays.fill(row, -1);
        return paths(grid.length - 1, grid[0].length - 1);
    }
}
