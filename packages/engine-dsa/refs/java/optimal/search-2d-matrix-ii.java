import java.util.*;

class Solution {
    public boolean solve(int[][] matrix, int target) {
        int i = 0, j = matrix[0].length - 1;
        while (i < matrix.length && j >= 0) {
            int value = matrix[i][j];
            if (value == target) return true;
            if (value > target) j--;
            else i++;
        }
        return false;
    }
}
