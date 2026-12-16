class Solution {
    public int[][] solve(int[][] matrix) {
        int n = matrix.length;
        final long INF = Long.MAX_VALUE / 4;
        long[][] d = new long[n][n];
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                d[i][j] = matrix[i][j] == -1 ? INF : matrix[i][j];
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
        int[][] out = new int[n][n];
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                out[i][j] = d[i][j] >= INF ? -1 : (int) d[i][j];
        return out;
    }
}
