import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length, big = rows * cols;
        int[][] dist = new int[rows][cols];
        for (int[] row : dist) Arrays.fill(row, big);
        dist[0][0] = 0;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++)
                for (int c = 0; c < cols; c++) {
                    int near = Math.min(Math.min(r > 0 ? dist[r - 1][c] : big, r + 1 < rows ? dist[r + 1][c] : big),
                                        Math.min(c > 0 ? dist[r][c - 1] : big, c + 1 < cols ? dist[r][c + 1] : big));
                    if (near + grid[r][c] < dist[r][c]) { dist[r][c] = near + grid[r][c]; changed = true; }
                }
        }
        return dist[rows - 1][cols - 1];
    }
}
