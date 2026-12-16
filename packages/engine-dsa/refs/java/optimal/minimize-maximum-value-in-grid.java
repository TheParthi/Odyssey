import java.util.*;

class Solution {
    public int[][] solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        Integer[] cells = new Integer[m * n];
        for (int i = 0; i < m * n; i++) cells[i] = i;
        Arrays.sort(cells, (a, b) -> Integer.compare(grid[a / n][a % n], grid[b / n][b % n]));
        int[] rowTop = new int[m], colTop = new int[n];
        int[][] out = new int[m][n];
        for (int id : cells) {
            int r = id / n, c = id % n;
            int val = Math.max(rowTop[r], colTop[c]) + 1;
            out[r][c] = val;
            rowTop[r] = val;
            colTop[c] = val;
        }
        return out;
    }
}
