import java.util.*;

class Solution {
    public int solve(int[][] triangle) {
        int[] row = triangle[triangle.length - 1].clone();
        for (int r = triangle.length - 2; r >= 0; r--) {
            for (int c = 0; c <= r; c++) {
                row[c] = triangle[r][c] + Math.min(row[c], row[c + 1]);
            }
        }
        return row[0];
    }
}
