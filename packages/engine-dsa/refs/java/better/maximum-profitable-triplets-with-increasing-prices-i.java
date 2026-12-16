import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length;
        int best = -1;
        for (int j = 1; j < n - 1; j++) {
            int leftMax = 0, rightMax = 0;
            for (int i = 0; i < j; i++) if (prices[i] < prices[j]) leftMax = Math.max(leftMax, profits[i]);
            for (int k = j + 1; k < n; k++) if (prices[k] > prices[j]) rightMax = Math.max(rightMax, profits[k]);
            if (leftMax > 0 && rightMax > 0) best = Math.max(best, leftMax + profits[j] + rightMax);
        }
        return best;
    }
}
