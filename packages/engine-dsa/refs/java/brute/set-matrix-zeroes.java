import java.util.*;

class Solution {
    public int[][] solve(int[][] matrix) {
        int m = matrix.length, n = matrix[0].length;
        int[][] copy = new int[m][];
        for (int i = 0; i < m; i++) copy[i] = matrix[i].clone();
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (matrix[i][j] == 0) {
                    for (int c = 0; c < n; c++) copy[i][c] = 0;
                    for (int r = 0; r < m; r++) copy[r][j] = 0;
                }
        return copy;
    }
}
