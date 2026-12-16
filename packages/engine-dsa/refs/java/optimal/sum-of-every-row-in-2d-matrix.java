import java.util.*;

class Solution {
    public int[] solve(int[][] matrix) {
        int[] sums = new int[matrix.length];
        for (int r = 0; r < matrix.length; r++) for (int v : matrix[r]) sums[r] += v;
        return sums;
    }
}
