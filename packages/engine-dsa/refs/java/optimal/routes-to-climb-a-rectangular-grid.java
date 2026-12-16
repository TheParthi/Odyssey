import java.util.*;

class Solution {
    public int solve(String[] grid, int d) {
        final long MOD = 1000000007L;
        int n = grid.length, m = grid[0].length();
        long sq = (long) d * d - 1;
        long up = (long) Math.sqrt((double) sq);
        while (up * up > sq) up--;
        while ((up + 1) * (up + 1) <= sq) up++;
        long[] fresh = new long[m];
        for (int c = 0; c < m; c++) fresh[c] = grid[n - 1].charAt(c) == '.' ? 1 : 0;
        long[] any = new long[m];
        long[] pre = new long[m + 1];
        for (int r = n - 1; r >= 0; r--) {
            pre[0] = 0;
            for (int c = 0; c < m; c++) pre[c + 1] = (pre[c] + fresh[c]) % MOD;
            any = new long[m];
            for (int c = 0; c < m; c++) {
                int lo = (int) Math.max(0, (long) c - d), hi = (int) Math.min(m - 1, (long) c + d);
                any[c] = grid[r].charAt(c) == '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0;
            }
            if (r > 0) {
                for (int c = 0; c < m; c++) pre[c + 1] = (pre[c] + any[c]) % MOD;
                fresh = new long[m];
                for (int c = 0; c < m; c++) {
                    int lo = (int) Math.max(0, c - up), hi = (int) Math.min(m - 1, c + up);
                    fresh[c] = grid[r - 1].charAt(c) == '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0;
                }
            }
        }
        long total = 0;
        for (int c = 0; c < m; c++) total = (total + any[c]) % MOD;
        return (int) total;
    }
}
