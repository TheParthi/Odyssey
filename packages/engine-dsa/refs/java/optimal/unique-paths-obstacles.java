import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int cols = grid[0].length;
        int[] row = new int[cols];
        row[0] = 1;
        for (int[] line : grid) {
            for (int c = 0; c < cols; c++) {
                if (line[c] == 1) row[c] = 0;
                else if (c > 0) row[c] += row[c - 1];
            }
        }
        return row[cols - 1];
    }
}
