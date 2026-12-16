import java.util.*;

class Solution {
    private int[][] grid;
    private int m, n, off;
    private byte[][][] memo;

    public boolean solve(int[][] grid) {
        this.grid = grid;
        m = grid.length;
        n = grid[0].length;
        off = m + n;
        memo = new byte[m][n][2 * off + 1];
        return walk(0, 0, 0);
    }

    private boolean walk(int r, int c, int bal) {
        int now = bal + (grid[r][c] == 1 ? 1 : -1);
        if (r == m - 1 && c == n - 1) return now == 0;
        if (memo[r][c][now + off] != 0) return memo[r][c][now + off] == 1;
        boolean found = false;
        if (r + 1 < m) found = walk(r + 1, c, now);
        if (!found && c + 1 < n) found = walk(r, c + 1, now);
        memo[r][c][now + off] = (byte) (found ? 1 : 2);
        return found;
    }
}
