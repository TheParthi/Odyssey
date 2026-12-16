class Solution {
    public int solve(int n, int m, int k, int[] source, int[] dest) {
        final long MOD = 1000000007L;
        long[][] cur = new long[n][m];
        cur[source[0] - 1][source[1] - 1] = 1;
        for (int step = 0; step < k; step++) {
            long[] rowSum = new long[n], colSum = new long[m];
            for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) { rowSum[r] = (rowSum[r] + cur[r][c]) % MOD; colSum[c] = (colSum[c] + cur[r][c]) % MOD; }
            long[][] next = new long[n][m];
            for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) next[r][c] = (rowSum[r] + colSum[c] + 2 * (MOD - cur[r][c])) % MOD;
            cur = next;
        }
        return (int) cur[dest[0] - 1][dest[1] - 1];
    }
}
