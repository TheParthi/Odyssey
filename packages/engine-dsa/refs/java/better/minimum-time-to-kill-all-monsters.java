import java.util.*;

class Solution {
    int[] p; int n; long[] memo;
    long fight(int mask, int gain) {
        if (gain == n + 1) return 0;
        if (memo[mask] != -1) return memo[mask];
        long best = -1;
        for (int i = 0; i < n; i++) {
            if (((mask >> i) & 1) == 0) {
                long total = (p[i] + gain - 1L) / gain + fight(mask | (1 << i), gain + 1);
                if (best == -1 || total < best) best = total;
            }
        }
        return memo[mask] = best;
    }
    public int solve(int[] power) { p = power; n = power.length; memo = new long[1 << n]; Arrays.fill(memo, -1); return (int) fight(0, 1); }
}
