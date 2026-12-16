import java.util.*;

class Solution {
    public int[][] solve(int[] seq) {
        int n = seq.length;
        List<int[]> framed = new ArrayList<>();
        for (int L = 0; L < n; L++) {
            int lo = seq[L], hi = seq[L];
            for (int R = L + 1; R < n; R++) {
                lo = Math.min(lo, seq[R]);
                hi = Math.max(hi, seq[R]);
                if (lo == seq[L] && hi == seq[R] && hi - lo == R - L) {
                    framed.add(new int[] { L, R });
                }
            }
        }
        List<int[]> result = new ArrayList<>();
        for (int[] f : framed) {
            boolean minimal = true;
            for (int[] g : framed) {
                if (f[0] <= g[0] && g[1] <= f[1] && g[1] - g[0] < f[1] - f[0]) minimal = false;
            }
            if (minimal) result.add(new int[] { f[0] + 1, f[1] + 1 });
        }
        return result.toArray(new int[0][]);
    }
}
