import java.util.*;

class Solution {
    private int[][] d;
    private int m, n;

    private int need(int r, int c) {
        if (r == m - 1 && c == n - 1) return Math.max(1, 1 - d[r][c]);
        int after = Integer.MAX_VALUE;
        if (r + 1 < m) after = Math.min(after, need(r + 1, c));
        if (c + 1 < n) after = Math.min(after, need(r, c + 1));
        return Math.max(1, after - d[r][c]);
    }

    public int solve(int[][] dungeon) {
        d = dungeon;
        m = dungeon.length;
        n = dungeon[0].length;
        return need(0, 0);
    }
}
