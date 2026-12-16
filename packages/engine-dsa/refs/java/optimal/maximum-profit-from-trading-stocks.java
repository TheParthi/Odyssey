import java.util.*;

class Solution {
    public int solve(int[] present, int[] future, int budget) {
        int[] dp = new int[budget + 1];
        for (int i = 0; i < present.length; i++) {
            int gain = future[i] - present[i];
            if (gain <= 0) continue;
            for (int j = budget; j >= present[i]; j--) dp[j] = Math.max(dp[j], dp[j - present[i]] + gain);
        }
        return dp[budget];
    }
}
