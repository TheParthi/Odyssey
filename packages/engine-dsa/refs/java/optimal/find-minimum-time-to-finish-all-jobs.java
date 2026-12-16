import java.util.*;

class Solution {
    public int solve(int[] jobs, int k) {
        int n = jobs.length, full = (1 << n) - 1;
        int[] sum = new int[full + 1];
        for (int mask = 1; mask <= full; mask++) {
            int low = mask & -mask;
            sum[mask] = sum[mask ^ low] + jobs[Integer.numberOfTrailingZeros(low)];
        }
        int[] prev = sum.clone();
        for (int w = 2; w <= k; w++) {
            int[] cur = new int[full + 1];
            for (int mask = 1; mask <= full; mask++) {
                cur[mask] = prev[mask];
                for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
                    int cand = Math.max(prev[mask ^ sub], sum[sub]);
                    if (cand < cur[mask]) cur[mask] = cand;
                }
            }
            prev = cur;
        }
        return prev[full];
    }
}
