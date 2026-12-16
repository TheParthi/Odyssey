class Solution {
    public int solve(String[] grid, int d) {
        final long MOD = 1000000007;
        int n = grid.length, m = grid[0].length();
        int up = (int) Math.floor(Math.sqrt((double) d * d - 1));
        while ((long) (up + 1) * (up + 1) <= (long) d * d - 1) up++;
        while (up > 0 && (long) up * up > (long) d * d - 1) up--;
        long[] fresh = new long[m];
        for (int c = 0; c < m; c++) fresh[c] = grid[n - 1].charAt(c) == '.' ? 1 : 0;
        long[] any = new long[m];
        for (int r = n - 1; r >= 0; r--) {
            any = new long[m];
            for (int c = 0; c < m; c++) {
                long ways = fresh[c];
                for (int c2 = Math.max(0, c - d); c2 <= Math.min(m - 1, c + d); c2++)
                    if (c2 != c && grid[r].charAt(c) == '.') ways = (ways + fresh[c2]) % MOD;
                any[c] = ways;
            }
            if (r > 0) {
                fresh = new long[m];
                for (int c = 0; c < m; c++) {
                    long ways = 0;
                    for (int c2 = Math.max(0, c - up); c2 <= Math.min(m - 1, c + up); c2++) ways = (ways + any[c2]) % MOD;
                    fresh[c] = grid[r - 1].charAt(c) == '.' ? ways : 0;
                }
            }
        }
        long total = 0;
        for (int c = 0; c < m; c++) total = (total + any[c]) % MOD;
        return (int) total;
    }
}
