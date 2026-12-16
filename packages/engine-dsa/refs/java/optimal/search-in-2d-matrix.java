import java.util.*;

class Solution {
    public boolean solve(int[][] matrix, int x) {
        for (int[] row : matrix) for (int v : row) if (v == x) return true;
        return false;
    }
}
