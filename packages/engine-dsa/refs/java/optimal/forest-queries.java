import java.util.*;

class Solution {
    public int[] solve(String[] forest, int[][] queries) {
        int n = forest.length;
        int[][] pre = new int[n + 1][n + 1];
        for (int r = 1; r <= n; r++) {
            for (int c = 1; c <= n; c++) {
                int tree = forest[r - 1].charAt(c - 1) == '*' ? 1 : 0;
                pre[r][c] = tree + pre[r - 1][c] + pre[r][c - 1] - pre[r - 1][c - 1];
            }
        }
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            int r1 = queries[i][0], c1 = queries[i][1], r2 = queries[i][2], c2 = queries[i][3];
            out[i] = pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1];
        }
        return out;
    }
}
