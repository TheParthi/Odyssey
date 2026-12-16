import java.util.*;

class Solution {
    public double solve(double[] prob, int target) {
        double[] dp = new double[target + 1];
        dp[0] = 1;
        for (int i = 0; i < prob.length; i++) {
            for (int j = Math.min(i + 1, target); j >= 1; j--) dp[j] = dp[j] * (1 - prob[i]) + dp[j - 1] * prob[i];
            dp[0] = dp[0] * (1 - prob[i]);
        }
        return dp[target];
    }
}
