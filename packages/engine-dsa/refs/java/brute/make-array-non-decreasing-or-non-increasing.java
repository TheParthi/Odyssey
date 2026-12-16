import java.util.*;

class Solution {
    private int[] vals;
    private long cost(int[] a, boolean rev) {
        int m = vals.length;
        long[] dp = new long[m];
        for (int i = 0; i < a.length; i++) {
            int x = rev ? a[a.length - 1 - i] : a[i];
            long best = Long.MAX_VALUE;
            long[] next = new long[m];
            for (int j = 0; j < m; j++) {
                best = Math.min(best, dp[j]);
                next[j] = best + Math.abs((long) x - vals[j]);
            }
            dp = next;
        }
        long res = Long.MAX_VALUE;
        for (long v : dp) res = Math.min(res, v);
        return m == 0 ? 0 : res;
    }
    public int solve(int[] nums) {
        vals = Arrays.stream(nums).distinct().sorted().toArray();
        return (int) Math.min(cost(nums, false), cost(nums, true));
    }
}
