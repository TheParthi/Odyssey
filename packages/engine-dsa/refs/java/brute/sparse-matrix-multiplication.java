import java.util.*;

class Solution {
    public int[][] solve(int[][] mat1, int[][] mat2) {
        int m = mat1.length, k = mat2.length, n = mat2[0].length;
        int[][] ans = new int[m][n];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                for (int p = 0; p < k; p++) ans[i][j] += mat1[i][p] * mat2[p][j];
        return ans;
    }
}
