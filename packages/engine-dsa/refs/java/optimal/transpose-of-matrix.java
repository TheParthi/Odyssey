import java.util.*;

class Solution {
    public int[][] solve(int[][] mat) {
        int n = mat.length, m = mat[0].length;
        int[][] res = new int[m][n];
        for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) res[j][i] = mat[i][j];
        return res;
    }
}
