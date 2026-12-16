import java.util.*;

class Solution {
    public int solve(int[] blocks, int split) {
        int n = blocks.length;
        int full = (1 << n) - 1;
        long[] best = new long[1 << n];
        Arrays.fill(best, Long.MAX_VALUE);
        for (int i = 0; i < n; i++) best[1 << i] = blocks[i];
        for (int mask = 1; mask <= full; mask++) {
            for (int part = (mask - 1) & mask; part > 0; part = (part - 1) & mask) {
                long t = split + Math.max(best[part], best[mask ^ part]);
                if (t < best[mask]) best[mask] = t;
            }
        }
        return (int) best[full];
    }
}
