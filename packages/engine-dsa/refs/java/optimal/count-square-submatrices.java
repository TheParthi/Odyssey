import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] side = new int[rows][cols];
        int count = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 1) {
                    if (r == 0 || c == 0) side[r][c] = 1;
                    else side[r][c] = 1 + Math.min(side[r - 1][c], Math.min(side[r][c - 1], side[r - 1][c - 1]));
                    count += side[r][c];
                }
            }
        }
        return count;
    }
}
