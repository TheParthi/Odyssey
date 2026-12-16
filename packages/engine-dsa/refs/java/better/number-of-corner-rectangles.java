import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length, count = 0;
        for (int r1 = 0; r1 < m; r1++)
            for (int r2 = r1 + 1; r2 < m; r2++) {
                int shared = 0;
                for (int c = 0; c < n; c++) if (grid[r1][c] == 1 && grid[r2][c] == 1) shared++;
                count += shared * (shared - 1) / 2;
            }
        return count;
    }
}
