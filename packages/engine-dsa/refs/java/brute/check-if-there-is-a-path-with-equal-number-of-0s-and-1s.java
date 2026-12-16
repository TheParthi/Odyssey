import java.util.*;

class Solution {
    private int[][] grid;
    private int m, n;

    public boolean solve(int[][] grid) {
        this.grid = grid;
        m = grid.length;
        n = grid[0].length;
        return walk(0, 0, 0);
    }

    private boolean walk(int r, int c, int bal) {
        int now = bal + (grid[r][c] == 1 ? 1 : -1);
        if (r == m - 1 && c == n - 1) return now == 0;
        boolean found = false;
        if (r + 1 < m) found = walk(r + 1, c, now);
        if (!found && c + 1 < n) found = walk(r, c + 1, now);
        return found;
    }
}
