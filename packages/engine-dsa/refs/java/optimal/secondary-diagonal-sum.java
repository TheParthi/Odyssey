import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length, sum = 0;
        for (int i = 0; i < n; i++) sum += grid[i][n - 1 - i];
        return sum;
    }
}
