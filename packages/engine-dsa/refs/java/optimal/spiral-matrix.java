import java.util.*;

class Solution {
    public int[] solve(int[][] matrix) {
        int[] out = new int[matrix.length * matrix[0].length];
        int len = 0;
        int top = 0, bottom = matrix.length - 1, left = 0, right = matrix[0].length - 1;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) out[len++] = matrix[top][j];
            top++;
            for (int i = top; i <= bottom; i++) out[len++] = matrix[i][right];
            right--;
            if (top <= bottom) {
                for (int j = right; j >= left; j--) out[len++] = matrix[bottom][j];
                bottom--;
            }
            if (left <= right) {
                for (int i = bottom; i >= top; i--) out[len++] = matrix[i][left];
                left++;
            }
        }
        return out;
    }
}
