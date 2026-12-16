class Solution {
    public int solve(int n) {
        int[] dp = new int[n + 1];
        for (int v = 1; v <= n; v++) {
            int best = Integer.MAX_VALUE, x = v;
            while (x > 0) {
                int d = x % 10;
                x /= 10;
                if (d > 0) best = Math.min(best, dp[v - d] + 1);
            }
            dp[v] = best;
        }
        return dp[n];
    }
}
