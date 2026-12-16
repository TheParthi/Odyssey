import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        if (n > 26) return -1;
        final long INF = Long.MAX_VALUE / 4;
        long best = INF;
        for (int c = 0; c < 26; c++) {
            int[] xs = new int[n];
            for (int i = 0; i < n; i++) xs[i] = ((s.charAt(i) - 'a') - c + 26) % 26;
            Arrays.sort(xs);
            long[] row = new long[27];
            for (int i = 0; i < n; i++) {
                long[] cand = new long[26];
                for (int t = 0; t < 26; t++) cand[t] = row[t] >= INF ? INF : row[t] + Math.abs(xs[i] - t);
                long[] nr = new long[27];
                nr[0] = INF;
                for (int t = 0; t < 26; t++) {
                    long mn = INF;
                    for (int u = 0; u <= t; u++) mn = Math.min(mn, cand[u]);
                    nr[t + 1] = mn;
                }
                row = nr;
            }
            best = Math.min(best, row[26]);
        }
        return (int) best;
    }
}
