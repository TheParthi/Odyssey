import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length;
        int answer = -1;
        for (int j = 0; j < n; j++) {
            int left = 0, right = 0;
            for (int i = 0; i < j; i++) if (prices[i] < prices[j]) left = Math.max(left, profits[i]);
            for (int k = j + 1; k < n; k++) if (prices[k] > prices[j]) right = Math.max(right, profits[k]);
            if (left > 0 && right > 0) answer = Math.max(answer, left + profits[j] + right);
        }
        return answer;
    }
}
