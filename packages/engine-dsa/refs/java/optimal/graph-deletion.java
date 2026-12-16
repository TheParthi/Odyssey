class Solution {
    public int[] solve(int[][] matrix, int[] queries) {
        int n = matrix.length;
        int[][] d = new int[n][];
        for (int i = 0; i < n; i++) d[i] = matrix[i].clone();
        int[] added = new int[n];
        int cnt = 0;
        int[] ans = new int[n];
        for (int s = n - 1; s >= 0; s--) {
            int m = queries[s];
            added[cnt++] = m;
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
            int sum = 0;
            for (int x = 0; x < cnt; x++) for (int y = 0; y < cnt; y++) sum += d[added[x]][added[y]];
            ans[s] = sum;
        }
        return ans;
    }
}
