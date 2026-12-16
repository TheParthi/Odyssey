import java.util.*;

class Solution {
    private static final long INF = Long.MAX_VALUE / 4;
    private int[][] grid;
    private Long[][] memo;

    private long best(int r, int c) {
        if (c < 0 || c >= grid[0].length) return INF;
        if (r == 0) return grid[0][c];
        if (memo[r][c] != null) return memo[r][c];
        long v = grid[r][c] + Math.min(best(r - 1, c - 1), Math.min(best(r - 1, c), best(r - 1, c + 1)));
        memo[r][c] = v;
        return v;
    }

    public int solve(int[][] grid) {
        this.grid = grid;
        memo = new Long[grid.length][grid[0].length];
        long answer = INF;
        for (int c = 0; c < grid[0].length; c++) answer = Math.min(answer, best(grid.length - 1, c));
        return (int) answer;
    }
}
