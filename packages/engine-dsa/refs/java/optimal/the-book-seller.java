class Solution {
    public int solve(int x, int[] prices, int[] pages) {
        int[] dp = new int[x + 1];
        for (int i = 0; i < prices.length; i++)
            for (int b = x; b >= prices[i]; b--)
                dp[b] = Math.max(dp[b], dp[b - prices[i]] + pages[i]);
        return dp[x];
    }
}
