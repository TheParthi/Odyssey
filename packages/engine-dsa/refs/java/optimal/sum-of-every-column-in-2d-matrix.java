import java.util.*;

class Solution {
    public int[] solve(int[][] matrix) {
        int[] sums = new int[matrix[0].length];
        for (int[] row : matrix) for (int c = 0; c < row.length; c++) sums[c] += row[c];
        return sums;
    }
}
