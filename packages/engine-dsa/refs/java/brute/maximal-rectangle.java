import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int best = 0;
        for (int r1 = 0; r1 < rows; r1++) {
            for (int c1 = 0; c1 < cols; c1++) {
                int width = cols - c1;
                for (int r2 = r1; r2 < rows && width > 0; r2++) {
                    int w = 0;
                    while (w < width && grid[r2][c1 + w] == 1) w++;
                    width = w;
                    best = Math.max(best, width * (r2 - r1 + 1));
                }
            }
        }
        return best;
    }
}
