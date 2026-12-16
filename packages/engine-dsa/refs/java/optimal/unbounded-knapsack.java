import java.util.*;

class Solution {
    public int solve(int[] wt, int[] val, int W) {
        int[] dp = new int[W + 1];
        for (int i = 0; i < wt.length; i++) {
            for (int cap = wt[i]; cap <= W; cap++) dp[cap] = Math.max(dp[cap], dp[cap - wt[i]] + val[i]);
        }
        return dp[W];
    }
}
