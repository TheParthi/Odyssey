import java.util.*;

class Solution {
    public int solve(int[] y) {
        int best = 0;
        for (int v : y) {
            for (long h = 2L * v; h <= 2L * v + 1; h++) {
                int hits = 0;
                for (int i = 0; i < y.length; i++) if (2L * y[i] == h) hits++;
                for (int i = 0; i + 1 < y.length; i++) {
                    long lo = 2L * Math.min(y[i], y[i + 1]);
                    long hi = 2L * Math.max(y[i], y[i + 1]);
                    if (lo < h && h < hi) hits++;
                }
                if (hits > best) best = hits;
            }
        }
        return best;
    }
}
