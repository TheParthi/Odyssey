import java.util.*;

class Solution {
    public boolean solve(int[][] grid) {
        int[] top = grid[0];
        for (int r = 1; r < grid.length; r++) {
            boolean same = grid[r][0] == top[0];
            for (int c = 1; c < top.length; c++) {
                if ((grid[r][c] == top[c]) != same) return false;
            }
        }
        return true;
    }
}
