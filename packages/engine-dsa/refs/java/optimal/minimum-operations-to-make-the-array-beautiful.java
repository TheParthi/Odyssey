class Solution {
    public int solve(int[] nums) {
        int max = 0;
        for (int x : nums) max = Math.max(max, x);
        int cap = 2 * max;
        int[] dp = new int[cap];
        java.util.Arrays.fill(dp, -1);
        dp[nums[0]] = 0;
        for (int i = 1; i < nums.length; i++) {
            int[] next = new int[cap];
            java.util.Arrays.fill(next, -1);
            for (int p = 1; p < cap; p++) {
                if (dp[p] < 0) continue;
                for (int v = p; v < cap; v += p) {
                    if (v < nums[i]) continue;
                    int cost = dp[p] + v - nums[i];
                    if (next[v] < 0 || cost < next[v]) next[v] = cost;
                }
            }
            dp = next;
        }
        int best = Integer.MAX_VALUE;
        for (int x : dp) if (x >= 0) best = Math.min(best, x);
        return best;
    }
}
