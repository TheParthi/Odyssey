import java.util.*;

class Solution {
    private int[][] grid;
    private int[][][] memo;

    private int pick(int r, int a, int b) {
        int cols = grid[0].length;
        if (a < 0 || a >= cols || b < 0 || b >= cols) return Integer.MIN_VALUE;
        if (memo[r][a][b] != -1) return memo[r][a][b];
        int here = a == b ? grid[r][a] : grid[r][a] + grid[r][b];
        if (r == grid.length - 1) return memo[r][a][b] = here;
        int most = Integer.MIN_VALUE;
        for (int da = -1; da <= 1; da++)
            for (int db = -1; db <= 1; db++) most = Math.max(most, pick(r + 1, a + da, b + db));
        return memo[r][a][b] = here + most;
    }

    public int solve(int[][] grid) {
        this.grid = grid;
        int cols = grid[0].length;
        memo = new int[grid.length][cols][cols];
        for (int[][] layer : memo) for (int[] row : layer) Arrays.fill(row, -1);
        return pick(0, 0, cols - 1);
    }
}
