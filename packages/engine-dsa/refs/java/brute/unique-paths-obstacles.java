import java.util.*;

class Solution {
    private int[][] grid;

    private int paths(int r, int c) {
        if (r < 0 || c < 0 || grid[r][c] == 1) return 0;
        if (r == 0 && c == 0) return 1;
        return paths(r - 1, c) + paths(r, c - 1);
    }

    public int solve(int[][] grid) {
        this.grid = grid;
        return paths(grid.length - 1, grid[0].length - 1);
    }
}
