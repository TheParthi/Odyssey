import java.util.*;

class Solution {
    int[] h;
    boolean[] used;
    long tour(long from, int left) {
        if (left == 0) return 0;
        long best = 0;
        for (int i = 0; i < h.length; i++) {
            if (used[i]) continue;
            used[i] = true;
            long gain = (from - h[i]) * (from - h[i]) + tour(h[i], left - 1);
            used[i] = false;
            best = Math.max(best, gain);
        }
        return best;
    }
    public int solve(int[] heights) {
        h = heights;
        used = new boolean[h.length];
        return (int) tour(0, h.length);
    }
}
