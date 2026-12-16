class Solution {
    public int[][] solve(int[][] mat) {
        int n = mat.length, m = mat[0].length;
        int[][] res = new int[m][n];
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++)
                for (int i = 0; i < n; i++)
                    for (int j = 0; j < m; j++)
                        if (i == c && j == r) res[r][c] = mat[i][j];
        return res;
    }
}
