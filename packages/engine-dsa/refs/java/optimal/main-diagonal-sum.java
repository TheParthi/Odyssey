import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int sum = 0;
        for (int i = 0; i < grid.length; i++) sum += grid[i][i];
        return sum;
    }
}
