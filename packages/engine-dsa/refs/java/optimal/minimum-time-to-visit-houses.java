import java.util.*;

class Solution {
    public int solve(int[] forward, int[] backward, int[] queries) {
        int n = forward.length;
        long[] pf = new long[n + 1], pb = new long[n + 1];
        for (int i = 0; i < n; i++) {
            pf[i + 1] = pf[i] + forward[i];
            pb[i + 1] = pb[i] + backward[i];
        }
        long total = 0;
        int at = 0;
        for (int to : queries) {
            long ahead = pf[to] - pf[at];
            if (at > to) ahead += pf[n];
            long behind = pb[at + 1] - pb[to + 1];
            if (at < to) behind += pb[n];
            total += Math.min(ahead, behind);
            at = to;
        }
        return (int) total;
    }
}
