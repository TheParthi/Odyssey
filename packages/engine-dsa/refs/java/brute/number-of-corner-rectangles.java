import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length, count = 0;
        for (int r1 = 0; r1 < m; r1++)
            for (int r2 = r1 + 1; r2 < m; r2++)
                for (int c1 = 0; c1 < n; c1++)
                    for (int c2 = c1 + 1; c2 < n; c2++)
                        if (grid[r1][c1] == 1 && grid[r1][c2] == 1 && grid[r2][c1] == 1 && grid[r2][c2] == 1) count++;
        return count;
    }
}
