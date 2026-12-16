import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int n = nums.length;
        int full = (1 << n) - 1;
        long INF = Long.MAX_VALUE;
        long[] dp = new long[full + 1];
        int[] cnt = new int[full + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int mask = 0; mask < full; mask++) {
            if (dp[mask] == INF) continue;
            int i = cnt[mask];
            for (int v = Math.max(0, i - k); v <= Math.min(n - 1, i + k); v++) {
                if (((mask >> v) & 1) != 0) continue;
                int next = mask | (1 << v);
                cnt[next] = i + 1;
                dp[next] = Math.min(dp[next], dp[mask] + Math.abs(nums[i] - v));
            }
        }
        return (int) dp[full];
    }
}
