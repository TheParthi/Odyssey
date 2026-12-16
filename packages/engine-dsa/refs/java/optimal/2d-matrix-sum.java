import java.util.*;

class Solution {
    public int solve(int[][] matrix) {
        int total = 0;
        for (int[] row : matrix) for (int x : row) total += x;
        return total;
    }
}
