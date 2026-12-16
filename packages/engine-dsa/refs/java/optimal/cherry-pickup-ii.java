import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int cols = grid[0].length;
        int[][] below = null;
        for (int r = grid.length - 1; r >= 0; r--) {
            int[][] layer = new int[cols][cols];
            for (int a = 0; a < cols; a++) {
                for (int b = 0; b < cols; b++) {
                    int most = 0;
                    if (below != null) {
                        most = Integer.MIN_VALUE;
                        for (int da = -1; da <= 1; da++) {
                            for (int db = -1; db <= 1; db++) {
                                int na = a + da, nb = b + db;
                                if (na >= 0 && na < cols && nb >= 0 && nb < cols) most = Math.max(most, below[na][nb]);
                            }
                        }
                    }
                    int here = a == b ? grid[r][a] : grid[r][a] + grid[r][b];
                    layer[a][b] = here + most;
                }
            }
            below = layer;
        }
        return below[0][cols - 1];
    }
}
