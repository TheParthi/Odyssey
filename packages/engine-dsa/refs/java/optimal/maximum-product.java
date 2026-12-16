import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long[] hi = new long[6], lo = new long[6];
        boolean[] has = new boolean[6];
        hi[0] = lo[0] = 1; has[0] = true;
        for (int x : nums) {
            for (int c = 5; c >= 1; c--) {
                if (!has[c - 1]) continue;
                long a = hi[c - 1] * x, b = lo[c - 1] * x;
                if (!has[c]) { hi[c] = Math.max(a, b); lo[c] = Math.min(a, b); has[c] = true; }
                else { hi[c] = Math.max(hi[c], Math.max(a, b)); lo[c] = Math.min(lo[c], Math.min(a, b)); }
            }
        }
        return (int) hi[5];
    }
}
